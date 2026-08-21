import os
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
import json
from app.database import get_db
from app import models, schemas
from app.auth import get_current_user
from app.services.llm_service import llm_service
from app.services.rag_service import rag_engine, chunk_text_by_pages
from app.services.pdf_service import extract_pdf_content

router = APIRouter(prefix="/comparisons", tags=["Multi-Paper Comparison"])

@router.post("", response_model=schemas.ComparisonResponse)
def compare_papers(
    req: schemas.ComparePapersRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    if len(req.paper_ids) < 2 or len(req.paper_ids) > 5:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You must select between 2 and 5 papers for comparison."
        )

    # Fetch selected papers belonging to current user
    papers = db.query(models.Paper).filter(
        models.Paper.id.in_(req.paper_ids),
        models.Paper.user_id == current_user.id
    ).all()

    if len(papers) < len(req.paper_ids):
        raise HTTPException(status_code=404, detail="One or more selected papers not found.")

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
                print(f"[Comparison Extract Fallback Error] {e}")

        # Check whether paper has any extracted text or chunks
        has_text = bool(chunks) or bool(p.abstract and len(p.abstract.strip()) > 15)
        if not has_text:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Paper '{p.title}' (ID: {p.id}) has no extracted text or chunks. Please ensure the PDF was processed successfully before comparing."
            )

        # Retrieve paper-specific RAG chunks filtered strictly by paper_id
        rag_chunks = rag_engine.search_relevant_chunks(
            query="methodology architecture algorithm datasets benchmarks evaluation key results findings limitations",
            db=db,
            paper_id=p.id,
            top_k=5
        )

        chunks_data = [
            {
                "chunk_text": c.chunk_text,
                "page_number": c.page_number,
                "section_name": c.section_name,
                "chunk_index": c.chunk_index
            }
            for c in chunks
        ]

        # Merge any top scored RAG snippets if not already present
        for rc in rag_chunks:
            if not any(cd["chunk_text"] == rc["chunk_text"] for cd in chunks_data):
                chunks_data.append({
                    "chunk_text": rc["chunk_text"],
                    "page_number": rc["page_number"],
                    "section_name": rc["section"],
                    "chunk_index": len(chunks_data)
                })

        papers_data.append({
            "id": p.id,
            "title": p.title,
            "authors": p.authors,
            "year": p.year,
            "abstract": p.abstract,
            "summary": p.structured_summary,
            "chunks": chunks_data
        })

    # Generate independent comparative matrix and dynamic synthesis
    comparison_res = llm_service.compare_multiple_papers(papers_data)

    # Save to database
    comparison_obj = models.Comparison(
        user_id=current_user.id,
        workspace_id=req.workspace_id or papers[0].workspace_id,
        title=req.title or f"Comparison of {len(papers)} Papers",
        comparison_matrix_json=json.dumps(comparison_res["matrix"]),
        insights_json=json.dumps(comparison_res["insights"])
    )
    db.add(comparison_obj)
    db.commit()
    db.refresh(comparison_obj)

    return {
        "id": comparison_obj.id,
        "title": comparison_obj.title,
        "matrix": comparison_res["matrix"],
        "insights": comparison_res["insights"],
        "created_at": comparison_obj.created_at
    }

@router.get("/{comparison_id}", response_model=schemas.ComparisonResponse)
def get_comparison(comparison_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    comp = db.query(models.Comparison).filter(
        models.Comparison.id == comparison_id,
        models.Comparison.user_id == current_user.id
    ).first()
    if not comp:
        raise HTTPException(status_code=404, detail="Comparison not found")

    matrix = json.loads(comp.comparison_matrix_json) if comp.comparison_matrix_json else []
    insights = json.loads(comp.insights_json) if comp.insights_json else {}

    return {
        "id": comp.id,
        "title": comp.title,
        "matrix": matrix,
        "insights": insights,
        "created_at": comp.created_at
    }

@router.get("", response_model=List[schemas.ComparisonResponse])
def list_comparisons(
    workspace_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    q = db.query(models.Comparison).filter(models.Comparison.user_id == current_user.id)
    if workspace_id:
        q = q.filter(models.Comparison.workspace_id == workspace_id)
        
    comps = q.order_by(models.Comparison.created_at.desc()).all()
    results = []
    for comp in comps:
        results.append({
            "id": comp.id,
            "title": comp.title,
            "matrix": json.loads(comp.comparison_matrix_json) if comp.comparison_matrix_json else [],
            "insights": json.loads(comp.insights_json) if comp.insights_json else {},
            "created_at": comp.created_at
        })
    return results
