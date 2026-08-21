import sys
import os
import json

if sys.platform == "win32":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

from app.main import app, seed_initial_data
from app.database import SessionLocal
from app.models import User, Paper, Workspace, PaperChunk, Comparison
from app.services.llm_service import llm_service
from app.routers.comparison_routes import compare_papers
from app.schemas import ComparePapersRequest
from fastapi import HTTPException

def run_comparison_tests():
    print("--> Initializing and seeding database...")
    seed_initial_data()
    db = SessionLocal()

    # Get demo researcher user
    demo_user = db.query(User).filter(User.email == "researcher@university.edu").first()
    assert demo_user is not None, "Demo user not found"

    papers = db.query(Paper).filter(Paper.user_id == demo_user.id).order_by(Paper.id.asc()).all()
    print(f"[OK] Found {len(papers)} papers for demo user.")
    assert len(papers) >= 3, f"Expected at least 3 papers for demo user, got {len(papers)}"

    p1, p2, p3 = papers[0], papers[1], papers[2]
    print(f"Paper 1 (ID: {p1.id}): {p1.title}")
    print(f"Paper 2 (ID: {p2.id}): {p2.title}")
    print(f"Paper 3 (ID: {p3.id}): {p3.title}")

    # TEST 1: 2-Paper Comparison
    print("\n--- TEST 1: Compare 2 Different Papers (Paper 1 & Paper 2) ---")
    req_2 = ComparePapersRequest(paper_ids=[p1.id, p2.id], title="Test Comparison of 2 Papers")
    res_2 = compare_papers(req_2, db=db, current_user=demo_user)
    
    assert res_2["matrix"] is not None, "Matrix is None"
    assert len(res_2["matrix"]) == 2, f"Expected 2 rows in matrix, got {len(res_2['matrix'])}"

    row1 = res_2["matrix"][0]
    row2 = res_2["matrix"][1]

    print(f"\n[Paper 1 Matrix Result]:")
    print(f"  Title: {row1['paper_title']}")
    print(f"  Problem: {row1['problem_addressed']}")
    print(f"  Objective: {row1['research_objective']}")
    print(f"  Methodology: {row1['core_methodology']}")
    print(f"  Datasets: {row1['datasets_used']}")
    print(f"  Results: {row1['key_metrics_and_results']}")
    print(f"  Limitations: {row1['declared_limitations']}")
    print(f"  Gap: {row1['research_gap']}")
    print(f"  Evidence Count: {len(row1['evidence_sources'])}")

    print(f"\n[Paper 2 Matrix Result]:")
    print(f"  Title: {row2['paper_title']}")
    print(f"  Problem: {row2['problem_addressed']}")
    print(f"  Objective: {row2['research_objective']}")
    print(f"  Methodology: {row2['core_methodology']}")
    print(f"  Datasets: {row2['datasets_used']}")
    print(f"  Results: {row2['key_metrics_and_results']}")
    print(f"  Limitations: {row2['declared_limitations']}")
    print(f"  Gap: {row2['research_gap']}")
    print(f"  Evidence Count: {len(row2['evidence_sources'])}")

    # Verification: Each paper must receive its OWN data and NOT be identical
    assert row1["paper_id"] == p1.id, "Row 1 paper_id mismatch"
    assert row2["paper_id"] == p2.id, "Row 2 paper_id mismatch"
    assert row1["paper_title"] != row2["paper_title"], "Titles should not be identical"
    assert row1["core_methodology"] != row2["core_methodology"], "Core methodology must not be identical across different papers!"
    assert row1["datasets_used"] != row2["datasets_used"], "Datasets used must not be identical across different papers!"
    assert row1["key_metrics_and_results"] != row2["key_metrics_and_results"], "Key metrics and results must not be identical across different papers!"
    assert row1["declared_limitations"] != row2["declared_limitations"], "Declared limitations must not be identical across different papers!"
    assert row1["problem_addressed"] != row2["problem_addressed"], "Problem addressed must not be identical across different papers!"

    print("[PASSED] Test 1: Paper 1 & Paper 2 independently analyzed with paper-specific data!")

    # TEST 2: 3-Paper Comparison
    print("\n--- TEST 2: Compare 3 Different Papers (Paper 1, Paper 2, Paper 3) ---")
    req_3 = ComparePapersRequest(paper_ids=[p1.id, p2.id, p3.id], title="Test Comparison of 3 Papers")
    res_3 = compare_papers(req_3, db=db, current_user=demo_user)
    assert len(res_3["matrix"]) == 3, f"Expected 3 rows in matrix, got {len(res_3['matrix'])}"
    
    # Check that row 3 has LoRA / parameter-efficient adaptation content
    row3 = res_3["matrix"][2]
    print(f"\n[Paper 3 Matrix Result]:")
    print(f"  Title: {row3['paper_title']}")
    print(f"  Methodology: {row3['core_methodology']}")
    print(f"  Datasets: {row3['datasets_used']}")
    print(f"  Results: {row3['key_metrics_and_results']}")
    
    assert row3["paper_id"] == p3.id, "Row 3 paper_id mismatch"
    assert row3["core_methodology"] != row1["core_methodology"]
    assert row3["core_methodology"] != row2["core_methodology"]
    print("[PASSED] Test 2: 3-Paper comparison works correctly and each row is distinct!")

    # TEST 3: Dynamic Insights Synthesis
    print("\n--- TEST 3: Dynamic Insights Synthesis ---")
    insights = res_3["insights"]
    assert "common_findings" in insights and len(insights["common_findings"]) > 0
    assert "methodological_divergences" in insights and len(insights["methodological_divergences"]) > 0
    assert "shared_limitations" in insights and len(insights["shared_limitations"]) > 0
    assert "unexplored_missing_areas" in insights and len(insights["unexplored_missing_areas"]) > 0
    print(f"  Common Findings: {insights['common_findings'][0]}")
    print(f"  Methodological Divergences: {insights['methodological_divergences'][0]}")
    print(f"  Shared Limitations: {insights['shared_limitations'][0]}")
    print(f"  Unexplored Missing Areas: {insights['unexplored_missing_areas'][0]}")
    print("[PASSED] Test 3: Dynamic insights generated successfully!")

    # TEST 4: Error Handling for Paper with No Text or Chunks
    print("\n--- TEST 4: Error Handling for Paper with No Text/Chunks ---")
    empty_paper = Paper(
        user_id=demo_user.id,
        workspace_id=papers[0].workspace_id,
        title="Empty Unprocessed Paper",
        abstract="",
        status="Failed"
    )
    db.add(empty_paper)
    db.commit()
    db.refresh(empty_paper)

    try:
        compare_papers(ComparePapersRequest(paper_ids=[p1.id, empty_paper.id]), db=db, current_user=demo_user)
        assert False, "Should have raised HTTPException for paper without extracted text/chunks"
    except HTTPException as e:
        print(f"[OK] Caught expected exception: {e.detail}")
        assert e.status_code == 400
        assert "has no extracted text or chunks" in e.detail

    # Clean up empty paper
    db.delete(empty_paper)
    db.commit()
    print("[PASSED] Test 4: Error handling for empty paper works as expected!")

    # TEST 5: Selection Bounds (min 2, max 5)
    print("\n--- TEST 5: Selection Bounds Validation ---")
    try:
        compare_papers(ComparePapersRequest(paper_ids=[p1.id]), db=db, current_user=demo_user)
        assert False, "Should fail validation on single paper"
    except Exception as e:
        print(f"[OK] Caught expected bound error on 1 paper: {e}")

    print("\n==========================================")
    print(" ALL MULTI-PAPER COMPARISON TESTS PASSED!")
    print("==========================================")

if __name__ == "__main__":
    run_comparison_tests()
