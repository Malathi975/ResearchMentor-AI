from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
import json
from datetime import datetime
from app.database import get_db
from app import models, schemas
from app.auth import get_current_user
from app.services.llm_service import llm_service

router = APIRouter(prefix="/literature-review", tags=["Literature Review Assistance"])

@router.post("/draft", response_model=schemas.LiteratureReviewResponse)
def draft_literature_review(
    req: schemas.LiteratureReviewRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    if not req.paper_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please select at least 1 paper to draft the literature review."
        )

    papers = db.query(models.Paper).filter(
        models.Paper.id.in_(req.paper_ids),
        models.Paper.user_id == current_user.id
    ).all()

    if not papers:
        raise HTTPException(status_code=404, detail="Selected papers not found")

    papers_data = []
    sources = []
    for p in papers:
        papers_data.append({
            "id": p.id,
            "title": p.title,
            "authors": p.authors,
            "year": p.year or 2024,
            "abstract": p.abstract,
            "summary": p.structured_summary
        })
        sources.append({
            "id": p.id,
            "title": p.title,
            "authors": p.authors,
            "year": p.year or 2024
        })

    topic = req.focus_topic or papers[0].title
    draft_md = llm_service.generate_literature_review_draft(papers_data, topic=topic)

    # Save literature review
    lit_rev = models.LiteratureReview(
        user_id=current_user.id,
        workspace_id=req.workspace_id or papers[0].workspace_id,
        topic=topic,
        draft_content=draft_md,
        sources_json=json.dumps(sources)
    )
    db.add(lit_rev)
    db.commit()
    db.refresh(lit_rev)

    return {
        "id": lit_rev.id,
        "topic": lit_rev.topic,
        "draft_markdown": lit_rev.draft_content,
        "source_papers": sources,
        "created_at": lit_rev.created_at
    }

@router.get("", response_model=List[schemas.LiteratureReviewResponse])
def list_literature_reviews(
    workspace_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    q = db.query(models.LiteratureReview).filter(models.LiteratureReview.user_id == current_user.id)
    if workspace_id:
        q = q.filter(models.LiteratureReview.workspace_id == workspace_id)
        
    reviews = q.order_by(models.LiteratureReview.created_at.desc()).all()
    results = []
    for r in reviews:
        results.append({
            "id": r.id,
            "topic": r.topic,
            "draft_markdown": r.draft_content,
            "source_papers": json.loads(r.sources_json) if r.sources_json else [],
            "created_at": r.created_at
        })
    return results
