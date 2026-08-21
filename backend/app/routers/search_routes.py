from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional
import json
from app.database import get_db
from app import models, schemas
from app.auth import get_current_user
from app.config import settings
from app.services.academic_search import search_arxiv
from app.services.llm_service import llm_service

router = APIRouter(prefix="/search", tags=["Academic Paper Search"])

@router.get("/papers", response_model=List[schemas.PaperSearchResult])
def search_academic_papers(
    q: str = Query(..., min_length=2, description="Search keywords, topic, or paper title"),
    source: Optional[str] = "ArXiv",
    limit: Optional[int] = 8,
    current_user: models.User = Depends(get_current_user)
):
    results = search_arxiv(query=q, max_results=limit)
    return results

@router.post("/import", response_model=schemas.PaperResponse)
def import_search_paper(
    paper_data: schemas.PaperSearchResult,
    workspace_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    # Enforce 5-paper limit
    if not workspace_id:
        ws = db.query(models.Workspace).filter(models.Workspace.user_id == current_user.id).first()
        workspace_id = ws.id if ws else None

    count = db.query(models.Paper).filter(
        models.Paper.user_id == current_user.id,
        models.Paper.workspace_id == workspace_id
    ).count()

    if count >= settings.MAX_PAPERS_PER_WORKSPACE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Workspace limit reached: Maximum {settings.MAX_PAPERS_PER_WORKSPACE} papers allowed per workspace."
        )

    # Create paper record
    authors_str = ", ".join(paper_data.authors) if paper_data.authors else "Academic Researcher"
    new_paper = models.Paper(
        user_id=current_user.id,
        workspace_id=workspace_id,
        title=paper_data.title,
        authors=authors_str,
        abstract=paper_data.abstract,
        year=paper_data.year or 2024,
        doi=paper_data.doi,
        venue=paper_data.venue,
        file_path=paper_data.pdf_url or paper_data.url,
        num_pages=10,
        status="Processed"
    )
    db.add(new_paper)
    db.commit()
    db.refresh(new_paper)

    # Create structured summary
    summary_data = {
        "id": new_paper.id,
        "title": new_paper.title,
        "abstract": new_paper.abstract,
        "full_text": f"Title: {new_paper.title}\nAbstract: {new_paper.abstract}"
    }
    summary = llm_service.generate_structured_summary(summary_data)
    new_paper.structured_summary = json.dumps(summary)

    # Add abstract as primary chunk for RAG indexing
    chunk = models.PaperChunk(
        paper_id=new_paper.id,
        chunk_text=f"{new_paper.title}. Abstract: {new_paper.abstract}",
        page_number=1,
        section_name="Abstract",
        chunk_index=0
    )
    db.add(chunk)
    db.commit()
    db.refresh(new_paper)

    return new_paper
