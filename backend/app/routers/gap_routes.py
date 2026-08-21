import os
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
import json
from app.database import get_db
from app import models, schemas
from app.auth import get_current_user
from app.services.llm_service import llm_service
from app.services.rag_service import rag_engine, chunk_text_by_pages
from app.services.pdf_service import extract_pdf_content

router = APIRouter(prefix="/gaps", tags=["Research Gap Detection"])

@router.post("/detect", response_model=List[schemas.ResearchGapItem])
def detect_gaps(
    req: schemas.DetectGapsRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    # Fetch papers by IDs or workspace
    if req.paper_ids:
        papers = db.query(models.Paper).filter(
            models.Paper.id.in_(req.paper_ids),
            models.Paper.user_id == current_user.id
        ).all()
    elif req.workspace_id:
        papers = db.query(models.Paper).filter(
            models.Paper.workspace_id == req.workspace_id,
            models.Paper.user_id == current_user.id
        ).all()
    else:
        papers = db.query(models.Paper).filter(models.Paper.user_id == current_user.id).limit(5).all()

    if not papers:
        raise HTTPException(
            status_code=400,
            detail="No uploaded papers found to detect research gaps. Please upload at least 1-2 papers."
        )

    papers_data = []
    for p in papers:
        # Fetch chunks strictly associated with THIS paper_id
        chunks = db.query(models.PaperChunk).filter(
            models.PaperChunk.paper_id == p.id
        ).order_by(models.PaperChunk.chunk_index.asc()).all()

        # If chunks are missing, try extracting from PDF if file exists
        if not chunks and p.file_path and os.path.exists(p.file_path):
            try:
                extracted = extract_pdf_content(p.file_path)
                if not p.abstract and extracted.get("abstract"):
                    p.abstract = extracted["abstract"]
                pdf_chunks = chunk_text_by_pages(extracted.get("pages", []))
                for c in pdf_chunks:
                    chunk_row = models.PaperChunk(
                        paper_id=p.id,
                        chunk_text=c["chunk_text"],
                        page_number=c["page_number"],
                        section_name=c["section_name"],
                        chunk_index=c["chunk_index"]
                    )
                    db.add(chunk_row)
                db.commit()
                chunks = db.query(models.PaperChunk).filter(
                    models.PaperChunk.paper_id == p.id
                ).order_by(models.PaperChunk.chunk_index.asc()).all()
            except Exception as e:
                print(f"[Gap Detection PDF Extract Fallback Error] {e}")

        # Retrieve limitation/gap specific chunks
        limitation_chunks = rag_engine.search_limitation_and_gap_chunks(
            db=db,
            paper_id=p.id,
            top_k=4
        )

        chunks_data = [
            {
                "id": c.id,
                "chunk_id": c.id,
                "chunk_text": c.chunk_text,
                "page_number": c.page_number,
                "section_name": c.section_name,
                "chunk_index": c.chunk_index
            }
            for c in chunks
        ]

        papers_data.append({
            "id": p.id,
            "title": p.title,
            "authors": p.authors,
            "year": p.year,
            "abstract": p.abstract,
            "summary": p.structured_summary,
            "chunks": chunks_data,
            "limitation_chunks": limitation_chunks
        })

    detected = llm_service.detect_research_gaps(papers_data)
    
    saved_items = []
    for gap in detected:
        gap_obj = models.ResearchGap(
            user_id=current_user.id,
            workspace_id=req.workspace_id or papers[0].workspace_id,
            comparison_id=req.comparison_id,
            title=gap["title"],
            gap_text=gap["gap_text"],
            explanation=gap["why_gap_exists"],
            confidence_score=gap["confidence_score"],
            confidence_level=gap["confidence_level"],
            evidence_json=json.dumps(gap["evidence_snippets"])
        )
        db.add(gap_obj)
        db.commit()
        db.refresh(gap_obj)
        
        gap["id"] = gap_obj.id
        saved_items.append(gap)

    return saved_items

@router.get("", response_model=List[schemas.ResearchGapItem])
def list_gaps(
    workspace_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    q = db.query(models.ResearchGap).filter(models.ResearchGap.user_id == current_user.id)
    if workspace_id:
        q = q.filter(models.ResearchGap.workspace_id == workspace_id)
        
    gaps = q.order_by(models.ResearchGap.created_at.desc()).all()
    results = []
    for g in gaps:
        evidence = json.loads(g.evidence_json) if g.evidence_json else []
        results.append({
            "id": g.id,
            "title": g.title,
            "gap_type": "Grounded Research Gap",
            "gap_text": g.gap_text,
            "why_gap_exists": g.explanation,
            "confidence_score": g.confidence_score,
            "confidence_level": g.confidence_level,
            "evidence_snippets": evidence,
            "suggested_research_direction": "Explore novel robust methodology outlined in mentor guidance."
        })
    return results

@router.get("/{gap_id}", response_model=schemas.ResearchGapItem)
def get_gap(gap_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    g = db.query(models.ResearchGap).filter(
        models.ResearchGap.id == gap_id,
        models.ResearchGap.user_id == current_user.id
    ).first()
    if not g:
        raise HTTPException(status_code=404, detail="Research gap not found")
        
    evidence = json.loads(g.evidence_json) if g.evidence_json else []
    return {
        "id": g.id,
        "title": g.title,
        "gap_type": "Grounded Research Gap",
        "gap_text": g.gap_text,
        "why_gap_exists": g.explanation,
        "confidence_score": g.confidence_score,
        "confidence_level": g.confidence_level,
        "evidence_snippets": evidence,
        "suggested_research_direction": "Explore novel robust methodology outlined in mentor guidance."
    }
