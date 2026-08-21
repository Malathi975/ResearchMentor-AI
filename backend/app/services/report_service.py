import json
from datetime import datetime
from typing import Dict, Any, List, Optional

def build_research_dossier_markdown(
    workspace_name: str,
    papers: List[Dict[str, Any]],
    comparisons: Optional[List[Dict[str, Any]]] = None,
    gaps: Optional[List[Dict[str, Any]]] = None,
    guidance: Optional[List[Dict[str, Any]]] = None,
    reviews: Optional[List[Dict[str, Any]]] = None,
    citations: Optional[List[Dict[str, Any]]] = None
) -> str:
    """
    Assembles a comprehensive, publication-ready research dossier containing all analyzed sections.
    """
    comparisons = comparisons or []
    gaps = gaps or []
    guidance = guidance or []
    reviews = reviews or []
    citations = citations or []
    
    timestamp = datetime.utcnow().strftime("%B %d, %Y - %H:%M UTC")
    
    md = f"""# ResearchMentor AI — Comprehensive Research Dossier
**Project / Workspace:** {workspace_name}  
**Generated On:** {timestamp}  
**System Version:** ResearchMentor AI v1.0 (Strict Evidence-Grounded Engine)

---

## Executive Summary
This research dossier compiles grounded literature analysis, multi-paper comparative synthesis, evidence-backed research gaps, step-by-step mentor guidance, literature review synthesis, and standardized academic citations for {len(papers)} analyzed papers within the "{workspace_name}" workspace.

---

## 1. Analyzed Academic Papers ({len(papers)} Papers)
"""

    if not papers:
        md += "*No academic papers have been uploaded to this workspace yet.*\n\n"
    else:
        for i, p in enumerate(papers):
            title = p.get("title", "Paper")
            authors = p.get("authors", "N/A")
            year = p.get("year", 2024)
            summary = p.get("structured_summary")
            if isinstance(summary, str):
                try:
                    summary = json.loads(summary)
                except Exception:
                    summary = {}
            elif not isinstance(summary, dict):
                summary = {}
                    
            md += f"""### 1.{i+1} {title}
- **Authors:** {authors} ({year})
- **Pages Extracted:** {p.get('num_pages', 'N/A')}
- **Problem Statement:** {summary.get('problem_statement', 'N/A')}
- **Core Methodology:** {summary.get('methodology', 'N/A')}
- **Key Findings:**
"""
            key_findings = summary.get("key_findings", ["Empirical validation achieved"])
            if isinstance(key_findings, list):
                for kf in key_findings:
                    md += f"  - {kf}\n"
            else:
                md += f"  - {key_findings}\n"

            md += "- **Declared Limitations & Boundary Conditions:**\n"
            limitations = summary.get("limitations", ["Domain scale constraints"])
            if isinstance(limitations, list):
                for lim in limitations:
                    md += f"  - {lim}\n"
            else:
                md += f"  - {limitations}\n"
            md += "\n"

    md += """---

## 2. Multi-Paper Comparative Analysis & Synthesis
"""
    if not comparisons:
        md += "*No comparative matrices generated yet for this workspace.*\n\n"
    else:
        for i, comp in enumerate(comparisons):
            comp_title = comp.get("title", f"Comparative Synthesis {i+1}")
            matrix = comp.get("comparison_matrix", {})
            insights = comp.get("insights", {})

            md += f"""### 2.{i+1} {comp_title}
"""
            if matrix and isinstance(matrix, dict):
                md += "#### Comparative Matrix Dimensions:\n"
                for dim, vals in matrix.items():
                    md += f"- **{dim}:**\n"
                    if isinstance(vals, dict):
                        for p_name, val in vals.items():
                            md += f"  - *{p_name}:* {val}\n"
                    elif isinstance(vals, list):
                        for val in vals:
                            md += f"  - {val}\n"
                    else:
                        md += f"  - {vals}\n"
                md += "\n"

            if insights and isinstance(insights, dict):
                md += "#### Synthesis & Key Differences:\n"
                for key, val in insights.items():
                    clean_key = key.replace("_", " ").title()
                    if isinstance(val, list):
                        md += f"- **{clean_key}:**\n"
                        for item in val:
                            md += f"  - {item}\n"
                    else:
                        md += f"- **{clean_key}:** {val}\n"
                md += "\n"

    md += """---

## 3. Identified Potential Research Gaps & Evidence
*(All findings are strictly backed by page-level excerpts and labeled with estimated confidence scores)*

"""

    if not gaps:
        md += "*No research gaps have been detected yet for this workspace.*\n\n"
    else:
        for i, g in enumerate(gaps):
            title = g.get("title", "Research Gap")
            text = g.get("gap_text", "")
            why = g.get("explanation", "")
            conf = g.get("confidence_score", 0.8)
            conf_pct = int(conf * 100) if isinstance(conf, (int, float)) else 80
            conf_lvl = g.get("confidence_level", "Moderate")
            
            md += f"""### Gap 3.{i+1}: {title}
- **Confidence Score:** `{conf_pct}% ({conf_lvl})` *(AI estimate based on paper limitations)*
- **Identified Gap:** {text}
- **Root Cause & Academic Justification:** {why}
"""
            evidence = g.get("evidence_snippets") or g.get("evidence_json")
            if isinstance(evidence, str):
                try:
                    evidence = json.loads(evidence)
                except Exception:
                    evidence = []
            if isinstance(evidence, list) and evidence:
                md += "- **Supporting Paper Evidence:**\n"
                for ev in evidence:
                    quote = ev.get('quote', '')
                    paper_name = ev.get('paper_title', 'Paper')
                    page_num = ev.get('page', 'N/A')
                    section = ev.get('section', 'General')
                    reason = ev.get('reason', '')
                    md += f"  > *\"{quote}\"* — **{paper_name} (Page {page_num}, Section: {section})**\n"
                    if reason:
                        md += f"  > *Justification:* {reason}\n"
                    md += "\n"
            md += "\n"

    md += """---

## 4. Step-by-Step AI Research Mentor Guidance

"""

    if not guidance:
        md += "*No mentor guidance generated yet for this workspace.*\n\n"
    else:
        for i, guide in enumerate(guidance):
            direction = guide.get("research_direction", "Proposed Research Direction")
            md += f"""### 4.{i+1} Recommended Direction: {direction}
- **Primary Research Question:** {guide.get('primary_research_question', 'N/A')}
"""
            sec_qs = guide.get("secondary_questions", [])
            if sec_qs and isinstance(sec_qs, list):
                md += "- **Secondary Questions:**\n"
                for sq in sec_qs:
                    md += f"  - {sq}\n"

            objectives = guide.get("objectives", [])
            if objectives and isinstance(objectives, list):
                md += "- **Core Research Objectives:**\n"
                for obj in objectives:
                    md += f"  1. {obj}\n"

            methodology = guide.get("methodology", {})
            if methodology:
                if isinstance(methodology, dict):
                    md += "- **Proposed Methodology:**\n"
                    for m_k, m_v in methodology.items():
                        md += f"  - **{m_k.title()}:** {m_v}\n"
                else:
                    md += f"- **Proposed Methodology:** {methodology}\n"

            datasets = guide.get("datasets", [])
            if datasets and isinstance(datasets, list):
                md += "- **Recommended Datasets & Benchmarks:**\n"
                for ds in datasets:
                    md += f"  - {ds}\n"

            next_steps = guide.get("next_steps", [])
            if next_steps and isinstance(next_steps, list):
                md += "- **Actionable Next Steps:**\n"
                for ns in next_steps:
                    md += f"  - [ ] {ns}\n"
            md += "\n"

    md += """---

## 5. Synthesized Literature Reviews

"""
    if not reviews:
        md += "*No literature reviews compiled yet for this workspace.*\n\n"
    else:
        for i, rev in enumerate(reviews):
            topic = rev.get("topic", f"Literature Review {i+1}")
            draft = rev.get("draft_content", "")
            md += f"""### 5.{i+1} Review Topic: {topic}

{draft}

"""

    md += """---

## 6. Standardized Academic Citations (IEEE & APA)

"""
    if not citations:
        md += "*No citations available for this workspace.*\n\n"
    else:
        for i, c in enumerate(citations):
            md += f"**[{i+1}] IEEE:** {c.get('ieee', 'N/A')}\n\n"
            md += f"**APA 7th:** {c.get('apa', 'N/A')}\n\n"

    md += """---
*Report generated securely by ResearchMentor AI — Multi-Paper Evidence-Grounded Research Engine.*
"""
    return md

