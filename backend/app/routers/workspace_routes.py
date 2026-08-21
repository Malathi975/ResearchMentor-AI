from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app import models, schemas
from app.auth import get_current_user
from app.config import settings

router = APIRouter(prefix="/workspaces", tags=["Research Workspaces"])

@router.get("", response_model=List[schemas.WorkspaceResponse])
def list_workspaces(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    workspaces = db.query(models.Workspace).filter(models.Workspace.user_id == current_user.id).all()
    results = []
    for ws in workspaces:
        paper_count = db.query(models.Paper).filter(models.Paper.workspace_id == ws.id).count()
        results.append({
            "id": ws.id,
            "name": ws.name,
            "description": ws.description,
            "user_id": ws.user_id,
            "paper_count": paper_count,
            "created_at": ws.created_at
        })
    return results

@router.post("", response_model=schemas.WorkspaceResponse)
def create_workspace(
    ws_in: schemas.WorkspaceCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    ws = models.Workspace(
        user_id=current_user.id,
        name=ws_in.name,
        description=ws_in.description
    )
    db.add(ws)
    db.commit()
    db.refresh(ws)
    return {
        "id": ws.id,
        "name": ws.name,
        "description": ws.description,
        "user_id": ws.user_id,
        "paper_count": 0,
        "created_at": ws.created_at
    }

@router.get("/{ws_id}", response_model=schemas.WorkspaceResponse)
def get_workspace(ws_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    ws = db.query(models.Workspace).filter(
        models.Workspace.id == ws_id,
        models.Workspace.user_id == current_user.id
    ).first()
    if not ws:
        raise HTTPException(status_code=404, detail="Workspace not found")
    paper_count = db.query(models.Paper).filter(models.Paper.workspace_id == ws.id).count()
    return {
        "id": ws.id,
        "name": ws.name,
        "description": ws.description,
        "user_id": ws.user_id,
        "paper_count": paper_count,
        "created_at": ws.created_at
    }

@router.delete("/{ws_id}")
def delete_workspace(ws_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    ws = db.query(models.Workspace).filter(
        models.Workspace.id == ws_id,
        models.Workspace.user_id == current_user.id
    ).first()
    if not ws:
        raise HTTPException(status_code=404, detail="Workspace not found")
    db.delete(ws)
    db.commit()
    return {"message": "Workspace deleted successfully"}
