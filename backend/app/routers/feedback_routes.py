from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app import models, schemas
from app.auth import get_current_user

router = APIRouter(prefix="/feedback", tags=["User Feedback"])

@router.post("", response_model=schemas.FeedbackResponse)
def submit_feedback(
    fb_in: schemas.FeedbackCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    fb = models.Feedback(
        user_id=current_user.id,
        feature_type=fb_in.feature_type,
        item_id=fb_in.item_id,
        rating=fb_in.rating,
        comment=fb_in.comment
    )
    db.add(fb)
    db.commit()
    db.refresh(fb)
    return {
        "id": fb.id,
        "user_id": fb.user_id,
        "user_name": current_user.name,
        "user_email": current_user.email,
        "feature_type": fb.feature_type,
        "item_id": fb.item_id,
        "rating": fb.rating,
        "comment": fb.comment,
        "created_at": fb.created_at
    }

@router.get("/my", response_model=List[schemas.FeedbackResponse])
def get_user_feedback(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    feedbacks = db.query(models.Feedback).filter(models.Feedback.user_id == current_user.id).order_by(models.Feedback.created_at.desc()).all()
    results = []
    for f in feedbacks:
        results.append({
            "id": f.id,
            "user_id": f.user_id,
            "user_name": current_user.name,
            "user_email": current_user.email,
            "feature_type": f.feature_type,
            "item_id": f.item_id,
            "rating": f.rating,
            "comment": f.comment,
            "created_at": f.created_at
        })
    return results
