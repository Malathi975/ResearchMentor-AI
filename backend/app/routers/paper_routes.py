import os
import shutil
import json
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session
from app.database import get_db
from app import models, schemas
from app.auth import get_current_user
from app.config import settings
from app.services.pdf_service import extract_pdf_content
from app.services.rag_service import chunk_text_by_pages, rag_engine
from app.services.llm_service import llm_service

router = APIRouter(prefix="/papers", tags=["Papers & PDF Processing"])

@router.get("", response_model=List[schemas.PaperResponse])
def list_papers(
    workspace_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    query = db.query(models.Paper).filter(models.Paper.user_id == current_user.id)
    if workspace_id:
        query = query.filter(models.Paper.workspace_id == workspace_id)
    return query.order_by(models.Paper.created_at.desc()).all()

@router.post("/upload", response_model=schemas.PaperResponse)
async def upload_paper(
    file: UploadFile = File(...),
    workspace_id: Optional[int] = Form(None),
    title: Optional[str] = Form(None),
    authors: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    # Enforce 5-paper maximum limit per workspace
    if not workspace_id:
        ws = db.query(models.Workspace).filter(models.Workspace.user_id == current_user.id).first()
        if not ws:
            ws = models.Workspace(user_id=current_user.id, name="Default Research Workspace")
            db.add(ws)
            db.commit()
            db.refresh(ws)
        workspace_id = ws.id

    existing_papers_count = db.query(models.Paper).filter(
        models.Paper.user_id == current_user.id,
        models.Paper.workspace_id == workspace_id
    ).count()

    if existing_papers_count >= settings.MAX_PAPERS_PER_WORKSPACE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Workspace limit reached: You can upload a maximum of {settings.MAX_PAPERS_PER_WORKSPACE} papers per workspace. Please delete an existing paper or create a new workspace."
        )

    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF files are supported for paper extraction."
        )

    # Save PDF file to storage
    user_upload_dir = os.path.join(settings.UPLOAD_DIR, f"user_{current_user.id}")
    os.makedirs(user_upload_dir, exist_ok=True)
    
    clean_filename = f"{int(os.times().elapsed * 1000)}_{file.filename.replace(' ', '_')}"
    file_save_path = os.path.join(user_upload_dir, clean_filename)
    
    with open(file_save_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    file_size = os.path.getsize(file_save_path)

    # Initial paper entry in database
    paper = models.Paper(
        user_id=current_user.id,
        workspace_id=workspace_id,
        title=title or file.filename.replace(".pdf", ""),
        authors=authors or "Academic Researcher",
        file_path=file_save_path,
        file_size_bytes=file_size,
        status="Processing"
    )
    db.add(paper)
    db.commit()
    db.refresh(paper)

    # Extract text with PyMuPDF
    try:
        extracted = extract_pdf_content(file_save_path)
        paper.title = title or extracted["title"] or paper.title
        paper.authors = authors or extracted["authors"] or paper.authors
        paper.abstract = extracted["abstract"]
        paper.num_pages = extracted["num_pages"]

        # Chunk and save chunks
        chunks = chunk_text_by_pages(extracted["pages"])
        for c in chunks:
            chunk_row = models.PaperChunk(
                paper_id=paper.id,
                chunk_text=c["chunk_text"],
                page_number=c["page_number"],
                section_name=c["section_name"],
                chunk_index=c["chunk_index"]
            )
            db.add(chunk_row)

        # Generate structured summary
        extracted["id"] = paper.id
        summary = llm_service.generate_structured_summary(extracted)
        paper.structured_summary = json.dumps(summary)
        paper.status = "Processed"
        db.commit()
        db.refresh(paper)

    except Exception as e:
        paper.status = "Failed"
        db.commit()
        print(f"[PDF Extract Error] {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to process PDF: {str(e)}"
        )

    return paper

@router.get("/{paper_id}", response_model=schemas.PaperResponse)
def get_paper(paper_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    paper = db.query(models.Paper).filter(models.Paper.id == paper_id, models.Paper.user_id == current_user.id).first()
    if not paper:
        raise HTTPException(status_code=404, detail="Paper not found")
    return paper

@router.delete("/{paper_id}")
def delete_paper(paper_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    paper = db.query(models.Paper).filter(models.Paper.id == paper_id, models.Paper.user_id == current_user.id).first()
    if not paper:
        raise HTTPException(status_code=404, detail="Paper not found")
        
    if paper.file_path and os.path.exists(paper.file_path):
        try:
            os.remove(paper.file_path)
        except Exception:
            pass
            
    db.delete(paper)
    db.commit()
    return {"message": "Paper and vector chunks deleted successfully"}

@router.post("/{paper_id}/summary", response_model=schemas.PaperSummaryResponse)
def get_or_generate_summary(paper_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    paper = db.query(models.Paper).filter(models.Paper.id == paper_id, models.Paper.user_id == current_user.id).first()
    if not paper:
        raise HTTPException(status_code=404, detail="Paper not found")
        
    if paper.structured_summary:
        try:
            return json.loads(paper.structured_summary)
        except Exception:
            pass
            
    # Extract & regenerate
    extracted = extract_pdf_content(paper.file_path) if paper.file_path else {"title": paper.title, "abstract": paper.abstract, "pages": []}
    extracted["id"] = paper.id
    summary = llm_service.generate_structured_summary(extracted)
    paper.structured_summary = json.dumps(summary)
    db.commit()
    return summary

@router.get("/{paper_id}/exact_summary")
def get_exact_summary(paper_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    paper = db.query(models.Paper).filter(models.Paper.id == paper_id, models.Paper.user_id == current_user.id).first()
    if not paper:
        raise HTTPException(status_code=404, detail="Paper not found")
        
    extracted = extract_pdf_content(paper.file_path) if paper.file_path and os.path.exists(paper.file_path) else {"title": paper.title, "abstract": paper.abstract, "full_text": ""}
    
    summary_text = llm_service.generate_exact_full_summary(extracted)
    return {"paper_id": paper_id, "title": paper.title, "exact_summary": summary_text}

@router.post("/{paper_id}/ask", response_model=schemas.AskQuestionResponse)
def ask_paper_question(
    paper_id: int,
    request: schemas.AskQuestionRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    paper = db.query(models.Paper).filter(models.Paper.id == paper_id, models.Paper.user_id == current_user.id).first()
    if not paper:
        raise HTTPException(status_code=404, detail="Paper not found")

    # Search relevant chunks using RAG Vector Engine
    relevant_chunks = rag_engine.search_relevant_chunks(
        query=request.question,
        db=db,
        paper_id=paper_id,
        top_k=4
    )

    # Perform strictly grounded anti-hallucination Q&A
    answer_result = llm_service.answer_question_grounded(
        question=request.question,
        context_chunks=relevant_chunks,
        paper_title=paper.title
    )

    # Store query history
    query_log = models.Query(
        user_id=current_user.id,
        workspace_id=paper.workspace_id,
        paper_id=paper.id,
        question=request.question,
        answer=answer_result["answer"],
        confidence_score=answer_result["confidence_score"],
        evidence_json=json.dumps(answer_result["evidence"])
    )
    db.add(query_log)
    db.commit()

    return answer_result
