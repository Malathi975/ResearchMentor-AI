import fitz  # PyMuPDF
import re
from typing import Dict, Any, List

def extract_pdf_content(file_path: str) -> Dict[str, Any]:
    """
    Extracts text, metadata, page-level mapping, and section headings from a PDF file using PyMuPDF.
    """
    doc = fitz.open(file_path)
    metadata = doc.metadata or {}
    
    pages_data = []
    full_text_list = []
    
    # Common academic section markers
    section_patterns = [
        r"^(abstract|introduction|background|related work|literature review|methodology|methods|system architecture|model architecture|dataset|experiments|experimental setup|results|discussion|limitations|future work|conclusion|references)",
        r"^\d+[\.\s]+(introduction|background|related work|methodology|methods|experiments|results|discussion|limitations|conclusion)"
    ]
    
    current_section = "Abstract / Header"
    
    for page_idx in range(len(doc)):
        page = doc[page_idx]
        page_num = page_idx + 1
        text = page.get_text("text")
        
        # Clean text
        cleaned_lines = []
        for line in text.split("\n"):
            line_str = line.strip()
            if not line_str:
                continue
            
            # Check for section title switch
            lower_line = line_str.lower()
            for pattern in section_patterns:
                if re.match(pattern, lower_line):
                    current_section = line_str.title()
                    break
            
            cleaned_lines.append(line_str)
            
        page_text = " ".join(cleaned_lines)
        if page_text:
            pages_data.append({
                "page_number": page_num,
                "text": page_text,
                "section": current_section
            })
            full_text_list.append(page_text)
            
    doc.close()
    
    combined_full_text = "\n\n".join(full_text_list)
    
    # Attempt to extract title and authors if not well defined in metadata
    title = metadata.get("title") or ""
    if not title or len(title.strip()) < 5:
        # Infer title from first page top text
        if pages_data:
            first_lines = pages_data[0]["text"][:300].split(". ")
            if first_lines:
                title = first_lines[0][:150].strip()
    
    authors = metadata.get("author") or ""
    
    # Extract abstract heuristic
    abstract = ""
    abstract_match = re.search(r"(?i)abstract[:\s\n]+(.*?)(?=(introduction|keywords|1\.|\n\n\d))", combined_full_text, re.DOTALL)
    if abstract_match:
        abstract = abstract_match.group(1).strip()[:1500]
    elif pages_data:
        abstract = pages_data[0]["text"][:800]
        
    return {
        "title": title or "Academic Research Paper",
        "authors": authors or "Identified from PDF",
        "abstract": abstract or "Abstract extracted from paper content.",
        "num_pages": len(pages_data),
        "pages": pages_data,
        "full_text": combined_full_text
    }
