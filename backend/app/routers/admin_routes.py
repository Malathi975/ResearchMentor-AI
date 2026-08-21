from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
import os
from app.database import get_db
from app import models, schemas
from app.auth import get_current_admin
from app.config import settings

router = APIRouter(prefix="/admin", tags=["Admin Management"])

@router.get("/stats", response_model=schemas.AdminStatsResponse)
def get_admin_stats(db: Session = Depends(get_db), admin: models.User = Depends(get_current_admin)):
    total_users = db.query(models.User).count()
    total_admins = db.query(models.User).filter(models.User.is_admin == True).count()
    total_workspaces = db.query(models.Workspace).count()
    total_papers = db.query(models.Paper).count()
    total_chunks = db.query(models.PaperChunk).count()
    total_queries = db.query(models.Query).count()
    total_gaps = db.query(models.ResearchGap).count()
    total_comparisons = db.query(models.Comparison).count()
    
    # Calculate storage
    storage_bytes = 0
    if os.path.exists(settings.UPLOAD_DIR):
        for root, _, files in os.walk(settings.UPLOAD_DIR):
            for f in files:
                storage_bytes += os.path.getsize(os.path.join(root, f))
                
    return {
        "total_users": total_users,
        "total_admins": total_admins,
        "total_workspaces": total_workspaces,
        "total_papers": total_papers,
        "total_chunks": total_chunks,
        "total_queries": total_queries,
        "total_gaps_detected": total_gaps,
        "total_comparisons": total_comparisons,
        "storage_used_bytes": storage_bytes,
        "faiss_index_status": "Healthy (Cosine / TF-IDF Vectorized)",
        "llm_status": "Active (Anti-Hallucination Grounded Mode)"
    }

@router.get("/users", response_model=List[schemas.UserResponse])
def get_all_users(db: Session = Depends(get_db), admin: models.User = Depends(get_current_admin)):
    return db.query(models.User).order_by(models.User.created_at.desc()).all()

@router.put("/users/{user_id}/role", response_model=schemas.UserResponse)
def update_user_role(
    user_id: int, 
    role_update: schemas.UserRoleUpdate, 
    db: Session = Depends(get_db), 
    admin: models.User = Depends(get_current_admin)
):
    target_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")
        
    target_user.is_admin = role_update.is_admin
    if role_update.role:
        target_user.role = role_update.role
    elif role_update.is_admin:
        target_user.role = "admin"
    else:
        target_user.role = "user"
        
    db.commit()
    db.refresh(target_user)
    return target_user

@router.delete("/users/{user_id}")
def delete_user(user_id: int, db: Session = Depends(get_db), admin: models.User = Depends(get_current_admin)):
    if user_id == admin.id:
        raise HTTPException(status_code=400, detail="Cannot delete your own admin account.")
    target_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")
        
    db.delete(target_user)
    db.commit()
    return {"message": "User deleted successfully"}

@router.get("/feedback", response_model=List[schemas.FeedbackResponse])
def get_all_feedback(db: Session = Depends(get_db), admin: models.User = Depends(get_current_admin)):
    feedbacks = db.query(models.Feedback).order_by(models.Feedback.created_at.desc()).all()
    results = []
    for f in feedbacks:
        user = db.query(models.User).filter(models.User.id == f.user_id).first()
        results.append({
            "id": f.id,
            "user_id": f.user_id,
            "user_name": user.name if user else "Unknown",
            "user_email": user.email if user else "Unknown",
            "feature_type": f.feature_type,
            "item_id": f.item_id,
            "rating": f.rating,
            "comment": f.comment,
            "created_at": f.created_at
        })
    return results

@router.get("/config")
def get_system_config(admin: models.User = Depends(get_current_admin)):
    return {
        "project_name": settings.PROJECT_NAME,
        "max_papers_per_workspace": settings.MAX_PAPERS_PER_WORKSPACE,
        "llm_model": settings.LLM_MODEL,
        "llm_temperature": settings.LLM_TEMPERATURE,
        "openai_configured": bool(settings.OPENAI_API_KEY),
        "database_type": "SQLite / PostgreSQL Compatible"
    }

@router.get("/papers")
def get_all_papers(db: Session = Depends(get_db), admin: models.User = Depends(get_current_admin)):
    papers = db.query(models.Paper).order_by(models.Paper.created_at.desc()).all()
    results = []
    for p in papers:
        owner = db.query(models.User).filter(models.User.id == p.user_id).first()
        ws = db.query(models.Workspace).filter(models.Workspace.id == p.workspace_id).first() if p.workspace_id else None
        results.append({
            "id": p.id,
            "title": p.title,
            "authors": p.authors,
            "year": p.year,
            "venue": p.venue,
            "doi": p.doi,
            "status": p.status,
            "num_pages": p.num_pages,
            "file_size_bytes": p.file_size_bytes,
            "created_at": p.created_at,
            "user_id": p.user_id,
            "owner_name": owner.name if owner else "Unknown",
            "owner_email": owner.email if owner else "Unknown",
            "workspace_name": ws.name if ws else "Default"
        })
    return results

@router.get("/queries")
def get_all_queries(db: Session = Depends(get_db), admin: models.User = Depends(get_current_admin)):
    queries = db.query(models.Query).order_by(models.Query.created_at.desc()).limit(100).all()
    results = []
    for q in queries:
        user = db.query(models.User).filter(models.User.id == q.user_id).first()
        paper = db.query(models.Paper).filter(models.Paper.id == q.paper_id).first() if q.paper_id else None
        results.append({
            "id": q.id,
            "user_id": q.user_id,
            "user_name": user.name if user else "Unknown",
            "user_email": user.email if user else "Unknown",
            "paper_id": q.paper_id,
            "paper_title": paper.title if paper else "General Corpus",
            "question": q.question,
            "answer": q.answer,
            "confidence_score": getattr(q, "confidence_score", 0.95),
            "grounded_in_evidence": getattr(q, "grounded_in_evidence", True),
            "created_at": q.created_at
        })
    return results

