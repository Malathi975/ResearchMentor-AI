import json
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.database import SessionLocal
from app import models
import fitz

client = TestClient(app)

def test_evidence_grounding_complete_flow():
    print("\n=======================================================")
    print("  TESTING EVIDENCE & EVIDENCE GROUNDING FUNCTIONALITY  ")
    print("=======================================================\n")

    # 1. Register test user
    email = "evidence_tester@academic.org"
    db = SessionLocal()
    existing = db.query(models.User).filter(models.User.email == email).first()
    if existing:
        db.query(models.PaperChunk).filter(models.PaperChunk.paper.has(user_id=existing.id)).delete(synchronize_session=False)
        db.query(models.Paper).filter(models.Paper.user_id == existing.id).delete(synchronize_session=False)
        db.query(models.Workspace).filter(models.Workspace.user_id == existing.id).delete(synchronize_session=False)
        db.query(models.User).filter(models.User.id == existing.id).delete(synchronize_session=False)
        db.commit()
    db.close()

    res_reg = client.post("/api/auth/register", json={
        "name": "Evidence Tester",
        "email": email,
        "password": "TestPassword123!",
        "confirm_password": "TestPassword123!"
    })
    assert res_reg.status_code == 200
    token = res_reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Create workspace
    res_ws = client.post("/api/workspaces", headers=headers, json={
        "name": "Evidence Grounding Workspace",
        "description": "Validation workspace for strict evidence grounding."
    })
    assert res_ws.status_code == 200
    ws_id = res_ws.json()["id"]

    # 3. Create two multi-page PDF documents with distinct known facts, page numbers, and limitations
    # Paper A (2 pages)
    doc_a = fitz.open()
    p1 = doc_a.new_page()
    p1.insert_text((50, 72), "Title: Sparse Graph Attention Networks for Molecular Docking\nAuthors: Dr. Alice Green, Bob Martin\n\nAbstract: Graph neural networks suffer from quadratic scaling in dense molecular graphs. We introduce SparseDock, achieving 94.2% docking accuracy on the PDBbind 2020 benchmark with 3.5x speedup.\n\n1. Methodology\nSparseDock employs distance-calibrated sparse message passing over 3D coordinates.")
    
    p2 = doc_a.new_page()
    p2.insert_text((50, 72), "2. Results and Discussion\nOn the PDBbind benchmark, SparseDock outperforms standard baselines.\n\n3. Limitations & Future Work\nThe primary limitation of SparseDock is its sensitivity to conformational noise and high GPU memory footprint during dense pocket batching. Future work will investigate rotational invariance.")
    pdf_bytes_a = doc_a.tobytes()
    doc_a.close()

    # Paper B (2 pages)
    doc_b = fitz.open()
    p1 = doc_b.new_page()
    p1.insert_text((50, 72), "Title: Low-Bit Quantization for Edge Neural Accelerators\nAuthors: Carol White, Dave Miller\n\nAbstract: Edge AI requires aggressive model compression. We present EdgeBit, a 2-bit quantization framework evaluated on ImageNet achieving 76.8% top-1 accuracy.\n\n1. Proposed Architecture\nEdgeBit replaces standard matrix multipliers with hardware-friendly bitwise XOR and popcount operations.")
    
    p2 = doc_b.new_page()
    p2.insert_text((50, 72), "2. Experimental Setup\nEvaluations conducted on Xilinx Zynq FPGA accelerators.\n\n3. Declared Limitations\nEdgeBit exhibits severe accuracy degradation when applied to non-vision modalities and requires hardware-specific FPGA compiler toolchains. Future directions include transformer quantization.")
    pdf_bytes_b = doc_b.tobytes()
    doc_b.close()

    # Upload Paper A
    res_up_a = client.post(
        "/api/papers/upload",
        headers=headers,
        data={"workspace_id": ws_id, "title": "Sparse Graph Attention Networks for Molecular Docking"},
        files={"file": ("sparse_dock.pdf", pdf_bytes_a, "application/pdf")}
    )
    assert res_up_a.status_code == 200
    paper_a = res_up_a.json()
    assert paper_a["num_pages"] == 2
    assert paper_a["status"] == "Processed"

    # Upload Paper B
    res_up_b = client.post(
        "/api/papers/upload",
        headers=headers,
        data={"workspace_id": ws_id, "title": "Low-Bit Quantization for Edge Neural Accelerators"},
        files={"file": ("edge_bit.pdf", pdf_bytes_b, "application/pdf")}
    )
    assert res_up_b.status_code == 200
    paper_b = res_up_b.json()
    assert paper_b["num_pages"] == 2

    # Verify chunks are stored with exact page numbers
    db = SessionLocal()
    chunks_a = db.query(models.PaperChunk).filter(models.PaperChunk.paper_id == paper_a["id"]).all()
    assert len(chunks_a) >= 2
    pages_a = {c.page_number for c in chunks_a}
    assert 1 in pages_a and 2 in pages_a
    db.close()
    print("    [PASS] Verified PDF chunk storage and exact page number indexing (Pages 1 & 2).")

    # 4. Test Q&A Grounding: Positive Question (Answer exists in Paper A Page 1 / Page 2)
    res_qa_pos = client.post(
        f"/api/papers/{paper_a['id']}/ask",
        headers=headers,
        json={"question": "What benchmark was evaluated and what accuracy was achieved?"}
    )
    assert res_qa_pos.status_code == 200
    qa_pos = res_qa_pos.json()
    assert qa_pos["is_grounded"] is True
    assert qa_pos["confidence_score"] >= 0.45
    assert len(qa_pos["evidence"]) > 0
    # Verify evidence contains page number and excerpt
    top_ev = qa_pos["evidence"][0]
    assert "page" in top_ev
    assert "quote" in top_ev
    assert "PDBbind" in top_ev["quote"] or "SparseDock" in top_ev["quote"] or "accuracy" in top_ev["quote"]
    print(f"    [PASS] Positive Q&A retrieved grounded evidence on Page {top_ev['page']}: \"{top_ev['quote'][:60]}...\"")

    # 5. Test Strict Anti-Hallucination: Negative Question (Not in the paper)
    res_qa_neg = client.post(
        f"/api/papers/{paper_a['id']}/ask",
        headers=headers,
        json={"question": "What was the quantum entanglement fidelity and laser wavelength used in the telescope experiments?"}
    )
    assert res_qa_neg.status_code == 200
    qa_neg = res_qa_neg.json()
    assert qa_neg["is_grounded"] is False
    assert "Insufficient evidence found in the analyzed papers to support this claim." in qa_neg["answer"]
    assert qa_neg["confidence_score"] == 0.0
    print("    [PASS] Anti-hallucination verified: Non-existent facts returned exact required notice.")

    # 6. Test Multi-Paper Comparison
    res_comp = client.post(
        "/api/comparisons",
        headers=headers,
        json={
            "paper_ids": [paper_a["id"], paper_b["id"]],
            "workspace_id": ws_id,
            "title": "Comparison of SparseDock and EdgeBit"
        }
    )
    assert res_comp.status_code == 200
    comp_data = res_comp.json()
    assert len(comp_data["matrix"]) == 2
    # Verify each row has its own evidence sources
    for row in comp_data["matrix"]:
        assert len(row["evidence_sources"]) >= 1
        assert "page" in row["evidence_sources"][0]
        assert "quote" in row["evidence_sources"][0]
    print("    [PASS] Multi-paper comparative matrix generated with independent paper-level evidence.")

    # 7. Test Research Gap Detection (Grounded in actual limitation chunks of Paper A & Paper B)
    res_gaps = client.post(
        "/api/gaps/detect",
        headers=headers,
        json={"workspace_id": ws_id, "paper_ids": [paper_a["id"], paper_b["id"]]}
    )
    assert res_gaps.status_code == 200
    gaps = res_gaps.json()
    assert len(gaps) >= 1
    
    # Verify that every gap has supporting evidence from the actual papers
    for g in gaps:
        assert len(g["evidence_snippets"]) >= 1
        for snip in g["evidence_snippets"]:
            assert "paper_title" in snip
            assert "page" in snip
            assert "quote" in snip
            assert "reason" in snip
            assert len(snip["quote"]) > 10
    print(f"    [PASS] Gap detection derived {len(gaps)} grounded gaps with verifiable page evidence and reasons.")
    
    selected_gap = gaps[0]
    print(f"           - Selected Gap: \"{selected_gap['title']}\"")
    print(f"           - Supporting Snippets: {len(selected_gap['evidence_snippets'])}")
    for snip in selected_gap["evidence_snippets"]:
        print(f"             * [{snip['paper_title']} | Page {snip['page']}]: \"{snip['quote'][:50]}...\" (Reason: {snip['reason'][:50]}...)")

    # 8. Test AI Research Mentor Guidance (Grounded in selected gap & evidence)
    res_guide = client.post(
        "/api/guidance",
        headers=headers,
        json={"gap_id": selected_gap["id"], "workspace_id": ws_id}
    )
    assert res_guide.status_code == 200
    guide = res_guide.json()
    assert "primary_research_question" in guide
    assert "proposed_methodology" in guide
    assert "step_by_step_action_plan" in guide
    assert len(guide["step_by_step_action_plan"]) == 5
    print("    [PASS] AI Research Mentor formulated 5-phase roadmap grounded in gap evidence.")

    # 9. Test Literature Review Drafter
    res_review = client.post(
        "/api/literature-review/draft",
        headers=headers,
        json={"paper_ids": [paper_a["id"], paper_b["id"]], "workspace_id": ws_id, "focus_topic": "Efficient Graph and Quantized Neural Architectures"}
    )
    assert res_review.status_code == 200
    review_data = res_review.json()
    assert len(review_data["draft_markdown"]) > 200
    assert "Sparse Graph Attention Networks" in review_data["draft_markdown"] or "SparseDock" in review_data["draft_markdown"]
    print("    [PASS] Literature review draft synthesized from analyzed paper data.")

    # 10. Test Research Dossier Report Consistency
    res_rep = client.get(f"/api/reports/generate?workspace_id={ws_id}", headers=headers)
    assert res_rep.status_code == 200
    rep = res_rep.json()
    assert rep["paper_count"] == 2
    assert rep["gap_count"] >= 1
    assert "Sparse Graph Attention Networks" in rep["report_markdown"]
    assert "Supporting Paper Evidence" in rep["report_markdown"]
    print("    [PASS] Research dossier generated containing verified evidence and consistent paper findings.")

    print("\n=======================================================")
    print("  ALL EVIDENCE GROUNDING TESTS PASSED PERFECTLY! [100%]")
    print("=======================================================\n")

if __name__ == "__main__":
    test_evidence_grounding_complete_flow()
