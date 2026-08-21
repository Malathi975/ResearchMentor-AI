from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import PlainTextResponse
from sqlalchemy.orm import Session
from typing import Optional
import json
from app.database import get_db
from app import models, schemas
from app.auth import get_current_user
from app.services.report_service import build_research_dossier_markdown
from app.services.citation_service import format_citations

router = APIRouter(prefix="/reports", tags=["Research Reports"])

@router.get("/generate")
def generate_workspace_report(
    workspace_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    ws = None
    if workspace_id:
        ws = db.query(models.Workspace).filter(
            models.Workspace.id == workspace_id,
            models.Workspace.user_id == current_user.id
        ).first()
    if not ws:
        ws = db.query(models.Workspace).filter(models.Workspace.user_id == current_user.id).first()
        
    ws_name = ws.name if ws else "Default Research Project"
    ws_id = ws.id if ws else None

    # Gather papers
    papers_query = db.query(models.Paper).filter(models.Paper.user_id == current_user.id)
    if ws_id:
        papers_query = papers_query.filter(models.Paper.workspace_id == ws_id)
    papers = papers_query.all()

    papers_data = []
    citations_data = []
    for p in papers:
        summary_val = p.structured_summary
        if summary_val and isinstance(summary_val, str):
            try:
                summary_val = json.loads(summary_val)
            except Exception:
                pass
        papers_data.append({
            "id": p.id,
            "title": p.title,
            "authors": p.authors,
            "year": p.year or 2024,
            "num_pages": p.num_pages,
            "structured_summary": summary_val
        })
        citations_data.append(format_citations({
            "title": p.title,
            "authors": p.authors,
            "year": p.year or 2024,
            "venue": p.venue,
            "doi": p.doi
        }))

    # Gather comparisons
    comp_query = db.query(models.Comparison).filter(models.Comparison.user_id == current_user.id)
    if ws_id:
        comp_query = comp_query.filter(models.Comparison.workspace_id == ws_id)
    comparisons = comp_query.all()
    comparisons_data = []
    for c in comparisons:
        comparisons_data.append({
            "title": c.title,
            "comparison_matrix": json.loads(c.comparison_matrix_json) if c.comparison_matrix_json else {},
            "insights": json.loads(c.insights_json) if c.insights_json else {}
        })

    # Gather gaps
    gaps_query = db.query(models.ResearchGap).filter(models.ResearchGap.user_id == current_user.id)
    if ws_id:
        gaps_query = gaps_query.filter(models.ResearchGap.workspace_id == ws_id)
    gaps = gaps_query.all()
    gaps_data = []
    for g in gaps:
        ev = []
        if g.evidence_json:
            try:
                ev = json.loads(g.evidence_json) if isinstance(g.evidence_json, str) else g.evidence_json
            except Exception:
                ev = []
        
        res_dir = None
        if g.guidances and len(g.guidances) > 0:
            res_dir = g.guidances[0].research_direction

        gaps_data.append({
            "id": g.id,
            "title": g.title,
            "gap_type": getattr(g, "gap_type", "Grounded Research Gap") or "Grounded Research Gap",
            "gap_text": g.gap_text,
            "why_gap_exists": g.explanation,
            "explanation": g.explanation,
            "confidence_score": g.confidence_score,
            "confidence_level": g.confidence_level,
            "evidence_json": g.evidence_json,
            "evidence_snippets": ev,
            "research_direction": res_dir or "Explore novel robust methodology outlined in mentor guidance."
        })

    # Gather guidance
    guidance_query = db.query(models.ResearchGuidance).filter(models.ResearchGuidance.user_id == current_user.id)
    if ws_id:
        guidance_query = guidance_query.filter(models.ResearchGuidance.workspace_id == ws_id)
    guidance = guidance_query.all()
    guidance_data = []
    for gu in guidance:
        rqs = json.loads(gu.research_questions_json) if gu.research_questions_json else {}
        guidance_data.append({
            "research_direction": gu.research_direction,
            "primary_research_question": rqs.get("primary", "N/A") if isinstance(rqs, dict) else str(rqs),
            "secondary_questions": rqs.get("secondary", []) if isinstance(rqs, dict) else [],
            "objectives": json.loads(gu.objectives_json) if gu.objectives_json else [],
            "methodology": json.loads(gu.methodology_json) if gu.methodology_json else {},
            "datasets": json.loads(gu.datasets_json) if gu.datasets_json else [],
            "evaluation": json.loads(gu.evaluation_json) if gu.evaluation_json else {},
            "next_steps": json.loads(gu.next_steps_json) if gu.next_steps_json else []
        })

    # Gather literature reviews
    rev_query = db.query(models.LiteratureReview).filter(models.LiteratureReview.user_id == current_user.id)
    if ws_id:
        rev_query = rev_query.filter(models.LiteratureReview.workspace_id == ws_id)
    reviews = rev_query.all()
    reviews_data = [{
        "topic": r.topic,
        "draft_content": r.draft_content
    } for r in reviews]

    # Compile report markdown
    report_md = build_research_dossier_markdown(
        workspace_name=ws_name,
        papers=papers_data,
        comparisons=comparisons_data,
        gaps=gaps_data,
        guidance=guidance_data,
        reviews=reviews_data,
        citations=citations_data
    )

    return {
        "workspace_name": ws_name,
        "paper_count": len(papers),
        "gap_count": len(gaps),
        "comparison_count": len(comparisons),
        "report_markdown": report_md,
        "papers": papers_data,
        "gaps": gaps_data
    }

@router.get("/download", response_class=PlainTextResponse)
def download_workspace_report(
    workspace_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    rep = generate_workspace_report(workspace_id=workspace_id, db=db, current_user=current_user)
    return PlainTextResponse(
        content=rep["report_markdown"],
        headers={"Content-Disposition": f"attachment; filename=research_dossier_{current_user.id}.md"}
    )
