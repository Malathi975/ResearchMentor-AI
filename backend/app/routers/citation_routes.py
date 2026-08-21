from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app import models, schemas
from app.auth import get_current_user
from app.services.citation_service import format_citations

router = APIRouter(prefix="/citations", tags=["Academic Citations"])

@router.post("/generate", response_model=schemas.CitationResponse)
def generate_citation(
    req: schemas.CitationRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    paper_dict = {}
    if req.paper_id:
        paper = db.query(models.Paper).filter(
            models.Paper.id == req.paper_id,
            models.Paper.user_id == current_user.id
        ).first()
        if not paper:
            raise HTTPException(status_code=404, detail="Paper not found")
        paper_dict = {
            "title": paper.title,
            "authors": paper.authors,
            "year": paper.year or 2024,
            "venue": paper.venue or "Academic Conference Proceedings",
            "doi": paper.doi or "10.1109/RM.2024.101"
        }
    elif req.raw_metadata:
        paper_dict = req.raw_metadata
    else:
        raise HTTPException(status_code=400, detail="Provide paper_id or raw_metadata.")

    citations = format_citations(paper_dict)

    # Save to citations history if paper_id is present
    if req.paper_id:
        existing_cite = db.query(models.Citation).filter(
            models.Citation.user_id == current_user.id,
            models.Citation.paper_id == req.paper_id,
            models.Citation.citation_style == "IEEE"
        ).first()
        if not existing_cite:
            c = models.Citation(
                user_id=current_user.id,
                paper_id=req.paper_id,
                citation_style="IEEE",
                citation_text=citations["ieee"],
                bibtex=citations["bibtex"]
            )
            db.add(c)
            db.commit()

    return {
        "paper_id": req.paper_id,
        "ieee": citations["ieee"],
        "apa": citations["apa"],
        "mla": citations["mla"],
        "bibtex": citations["bibtex"]
    }

@router.get("/saved")
def list_saved_citations(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    cites = db.query(models.Citation, models.Paper.title).join(
        models.Paper, models.Citation.paper_id == models.Paper.id
    ).filter(models.Citation.user_id == current_user.id).all()
    
    results = []
    for c, title in cites:
        results.append({
            "id": c.id,
            "paper_id": c.paper_id,
            "paper_title": title,
            "style": c.citation_style,
            "text": c.citation_text,
            "bibtex": c.bibtex,
            "created_at": c.created_at
        })
    return results
