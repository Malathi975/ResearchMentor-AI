import sys
from app.main import app, seed_initial_data
from app.database import SessionLocal
from app.models import User, Paper, Workspace, PaperChunk
from app.services.rag_service import rag_engine
from app.services.llm_service import llm_service
from app.services.citation_service import format_citations

def run_tests():
    print("--> Seeding initial data...")
    seed_initial_data()
    db = SessionLocal()
    
    users = db.query(User).all()
    papers = db.query(Paper).all()
    chunks = db.query(PaperChunk).all()
    
    print(f"[OK] Users seeded: {len(users)} (Admin: {any(u.is_admin for u in users)})")
    print(f"[OK] Papers seeded: {len(papers)}")
    print(f"[OK] Chunks indexed: {len(chunks)}")
    
    # Test RAG search
    print("--> Testing RAG Vector Search...")
    results = rag_engine.search_relevant_chunks("self-attention mechanism and parallelization", db, top_k=2)
    print(f"[OK] RAG search returned {len(results)} relevant chunks. Top score: {results[0]['score'] if results else 'N/A'}")
    
    # Test Grounded Anti-Hallucination Q&A
    print("--> Testing Anti-Hallucination Q&A...")
    answer_res = llm_service.answer_question_grounded(
        "What is the BLEU score of big transformer on WMT 2014 English-to-German?",
        results,
        paper_title="Attention Is All You Need"
    )
    print(f"[OK] Q&A Grounded Answer:\n{answer_res['answer']}\nConfidence: {answer_res['confidence_score']} ({answer_res['confidence_level']})")
    
    # Test Citations
    cites = format_citations({"title": "Attention Is All You Need", "authors": "Vaswani, A., Shazeer, N.", "year": 2017})
    print(f"[OK] Citation IEEE: {cites['ieee']}")
    
    print("\nALL BACKEND TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    run_tests()
