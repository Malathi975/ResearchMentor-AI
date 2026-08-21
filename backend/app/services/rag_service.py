import os
import re
import math
from typing import List, Dict, Any, Tuple
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np
from sqlalchemy.orm import Session
from app import models

def chunk_text_by_pages(pages_data: List[Dict[str, Any]], chunk_size_words: int = 250, overlap_words: int = 50) -> List[Dict[str, Any]]:
    """
    Chunks document text preserving exact page numbers and section contexts.
    """
    chunks = []
    chunk_index = 0
    
    for page in pages_data:
        page_num = page["page_number"]
        section = page.get("section", "General")
        text = page["text"]
        
        words = text.split()
        if not words:
            continue
            
        start = 0
        while start < len(words):
            end = min(start + chunk_size_words, len(words))
            chunk_words = words[start:end]
            chunk_str = " ".join(chunk_words)
            
            if len(chunk_str.strip()) > 30:
                chunks.append({
                    "chunk_text": chunk_str,
                    "page_number": page_num,
                    "section_name": section,
                    "chunk_index": chunk_index
                })
                chunk_index += 1
                
            if end == len(words):
                break
            start += (chunk_size_words - overlap_words)
            
    return chunks

class VectorStoreRAG:
    """
    Fast, reliable hybrid similarity search and evidence extraction engine over extracted paper chunks.
    Preserves exact page numbers, section titles, paper metadata, and direct quotes.
    """
    @staticmethod
    def extract_focused_quote(chunk_text: str, query: str = "") -> str:
        """
        Extracts the most relevant sentence or passage within a chunk.
        """
        if not chunk_text:
            return ""
            
        sentences = [s.strip() for s in re.split(r'(?<=[.!?])\s+', chunk_text) if len(s.strip()) > 15]
        if not sentences:
            return chunk_text[:300] + "..." if len(chunk_text) > 300 else chunk_text
            
        if not query:
            return " ".join(sentences[:2])
            
        q_words = set(re.findall(r'\w+', query.lower()))
        best_sentence = sentences[0]
        best_overlap = -1
        
        for s in sentences:
            s_words = set(re.findall(r'\w+', s.lower()))
            overlap = len(q_words.intersection(s_words))
            if overlap > best_overlap:
                best_overlap = overlap
                best_sentence = s
                
        # Return matched sentence plus neighboring context if short
        if len(best_sentence) < 120 and len(sentences) > 1:
            idx = sentences.index(best_sentence)
            if idx + 1 < len(sentences):
                return f"{best_sentence} {sentences[idx+1]}"
            elif idx > 0:
                return f"{sentences[idx-1]} {best_sentence}"
                
        return best_sentence

    @staticmethod
    def search_relevant_chunks(
        query: str,
        db: Session,
        paper_id: int = None,
        paper_ids: List[int] = None,
        top_k: int = 5,
        min_score_threshold: float = 0.04
    ) -> List[Dict[str, Any]]:
        # Fetch candidate chunks with paper metadata from DB
        q = db.query(models.PaperChunk, models.Paper.title, models.Paper.authors).join(
            models.Paper, models.PaperChunk.paper_id == models.Paper.id
        )
        
        if paper_id:
            q = q.filter(models.PaperChunk.paper_id == paper_id)
        elif paper_ids:
            q = q.filter(models.PaperChunk.paper_id.in_(paper_ids))
            
        chunk_rows = q.all()
        if not chunk_rows:
            return []
            
        corpus = [c[0].chunk_text for c in chunk_rows]
        
        # Fit TF-IDF on corpus
        vectorizer = TfidfVectorizer(
            stop_words="english",
            ngram_range=(1, 2),
            sublinear_tf=True
        )
        
        similarities = np.zeros(len(chunk_rows))
        try:
            tfidf_matrix = vectorizer.fit_transform(corpus)
            query_vec = vectorizer.transform([query])
            similarities = cosine_similarity(query_vec, tfidf_matrix).flatten()
        except Exception:
            pass
            
        # Add keyword and section boost
        q_tokens = [t.lower() for t in re.findall(r'\w+', query) if len(t) > 2]
        scored_candidates = []
        
        for idx, (chunk_obj, paper_title, paper_authors) in enumerate(chunk_rows):
            sim_score = float(similarities[idx]) if idx < len(similarities) else 0.0
            
            # Keyword matching bonus
            chunk_lower = chunk_obj.chunk_text.lower()
            sec_lower = (chunk_obj.section_name or "").lower()
            
            keyword_hits = sum(1 for tok in q_tokens if tok in chunk_lower)
            sec_hits = sum(1 for tok in q_tokens if tok in sec_lower)
            
            keyword_bonus = min(0.40, (keyword_hits * 0.08) + (sec_hits * 0.12))
            total_score = sim_score + keyword_bonus
            
            focused_quote = VectorStoreRAG.extract_focused_quote(chunk_obj.chunk_text, query)
            
            scored_candidates.append({
                "chunk_id": chunk_obj.id,
                "paper_id": chunk_obj.paper_id,
                "paper_title": paper_title,
                "authors": paper_authors or "Academic Researcher",
                "page_number": chunk_obj.page_number,
                "section": chunk_obj.section_name or "General",
                "chunk_text": chunk_obj.chunk_text,
                "quote": focused_quote,
                "score": round(total_score, 4)
            })
            
        # Sort by total score descending
        scored_candidates.sort(key=lambda x: x["score"], reverse=True)
        
        # Filter top results
        filtered = [c for c in scored_candidates if c["score"] >= min_score_threshold]
        if not filtered and scored_candidates:
            filtered = scored_candidates[:1]
            
        return filtered[:top_k]

    @staticmethod
    def search_limitation_and_gap_chunks(
        db: Session,
        paper_id: int = None,
        paper_ids: List[int] = None,
        top_k: int = 6
    ) -> List[Dict[str, Any]]:
        """
        Targeted retrieval of chunks containing declared limitations, bottlenecks, future directions, and threats to validity.
        """
        limitation_keywords = (
            "limitation limitations bottleneck drawbacks challenge challenges "
            "future work future directions computational cost latency memory trade-off "
            "domain shift out-of-distribution noise robustness scalability unaddressed open question"
        )
        return VectorStoreRAG.search_relevant_chunks(
            query=limitation_keywords,
            db=db,
            paper_id=paper_id,
            paper_ids=paper_ids,
            top_k=top_k,
            min_score_threshold=0.03
        )

rag_engine = VectorStoreRAG()

