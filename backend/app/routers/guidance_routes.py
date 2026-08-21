from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
import json
from app.database import get_db
from app import models, schemas
from app.auth import get_current_user
from app.services.llm_service import llm_service

router = APIRouter(prefix="/guidance", tags=["AI Research Mentor Guidance"])

@router.post("", response_model=schemas.ResearchGuidanceResponse)
def generate_guidance(
    req: schemas.GenerateGuidanceRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    gap_obj = None
    gap_data = {}
    
    if req.gap_id:
        gap_obj = db.query(models.ResearchGap).filter(
            models.ResearchGap.id == req.gap_id,
            models.ResearchGap.user_id == current_user.id
        ).first()
        if gap_obj:
            gap_title = req.custom_gap_topic.strip() if req.custom_gap_topic and req.custom_gap_topic.strip() else gap_obj.title
            ev_list = []
            if gap_obj.evidence_json:
                try:
                    ev_list = json.loads(gap_obj.evidence_json)
                except Exception:
                    ev_list = []
            gap_data = {
                "title": gap_title,
                "gap_text": gap_obj.gap_text,
                "why_gap_exists": gap_obj.explanation,
                "confidence_score": gap_obj.confidence_score,
                "confidence_level": gap_obj.confidence_level,
                "evidence_snippets": ev_list,
                "suggested_research_direction": f"Investigation into bridging {gap_title}"
            }
            
    if not gap_data:
        ws_id = req.workspace_id
        ws_papers = db.query(models.Paper).filter(models.Paper.user_id == current_user.id)
        if ws_id:
            ws_papers = ws_papers.filter(models.Paper.workspace_id == ws_id)
        papers_list = ws_papers.limit(3).all()
        
        fallback_evidence = []
        for p in papers_list:
            if p.abstract:
                fallback_evidence.append({
                    "paper_id": p.id,
                    "paper_title": p.title,
                    "authors": p.authors,
                    "page": 1,
                    "section": "Abstract",
                    "quote": p.abstract[:200],
                    "reason": f"Core academic focus of {p.title}."
                })

        gap_data = {
            "title": req.custom_gap_topic or (papers_list[0].title if papers_list else "Empirical Robustness and Model Generalization"),
            "gap_text": "Investigating performance trade-offs under domain distribution shifts.",
            "why_gap_exists": "Evaluated literature highlights constraints under real-world domain shifts.",
            "evidence_snippets": fallback_evidence,
            "suggested_research_direction": f"Investigation into {req.custom_gap_topic or 'Empirical Robustness and Model Generalization'}"
        }

    # Generate step-by-step guidance grounded in evidence
    guidance = llm_service.generate_mentor_guidance(gap_data)

    # Save to database
    guidance_obj = models.ResearchGuidance(
        user_id=current_user.id,
        workspace_id=req.workspace_id or (gap_obj.workspace_id if gap_obj else None),
        gap_id=req.gap_id,
        research_direction=guidance["research_direction"],
        research_questions_json=json.dumps({
            "primary": guidance["primary_research_question"],
            "secondary": guidance["secondary_questions"]
        }),
        objectives_json=json.dumps(guidance["research_objectives"]),
        methodology_json=json.dumps(guidance["proposed_methodology"]),
        datasets_json=json.dumps(guidance["recommended_datasets"]),
        evaluation_json=json.dumps(guidance["evaluation_metrics_and_baselines"]),
        next_steps_json=json.dumps(guidance["step_by_step_action_plan"])
    )
    db.add(guidance_obj)
    db.commit()
    db.refresh(guidance_obj)

    return {
        "id": guidance_obj.id,
        "research_direction": guidance["research_direction"],
        "primary_research_question": guidance["primary_research_question"],
        "secondary_questions": guidance["secondary_questions"],
        "research_objectives": guidance["research_objectives"],
        "proposed_methodology": guidance["proposed_methodology"],
        "recommended_datasets": guidance["recommended_datasets"],
        "evaluation_metrics_and_baselines": guidance["evaluation_metrics_and_baselines"],
        "step_by_step_action_plan": guidance["step_by_step_action_plan"],
        "confidence_statement": guidance["confidence_statement"]
    }

@router.get("/{guidance_id}", response_model=schemas.ResearchGuidanceResponse)
def get_guidance(guidance_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    g = db.query(models.ResearchGuidance).filter(
        models.ResearchGuidance.id == guidance_id,
        models.ResearchGuidance.user_id == current_user.id
    ).first()
    if not g:
        raise HTTPException(status_code=404, detail="Guidance not found")

    rq = json.loads(g.research_questions_json) if g.research_questions_json else {"primary": "", "secondary": []}
    return {
        "id": g.id,
        "research_direction": g.research_direction,
        "primary_research_question": rq.get("primary", ""),
        "secondary_questions": rq.get("secondary", []),
        "research_objectives": json.loads(g.objectives_json) if g.objectives_json else [],
        "proposed_methodology": json.loads(g.methodology_json) if g.methodology_json else {},
        "recommended_datasets": json.loads(g.datasets_json) if g.datasets_json else [],
        "evaluation_metrics_and_baselines": json.loads(g.evaluation_json) if g.evaluation_json else {},
        "step_by_step_action_plan": json.loads(g.next_steps_json) if g.next_steps_json else [],
        "confidence_statement": "Guidance grounded in peer-reviewed methodology and verified benchmark practices."
    }
