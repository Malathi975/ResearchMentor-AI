import re
from typing import Dict, Any

def format_citations(paper: Dict[str, Any]) -> Dict[str, str]:
    """
    Generates academic citations in IEEE, APA 7th, MLA 9th, and BibTeX format.
    """
    title = paper.get("title", "Research Study")
    authors_str = paper.get("authors", "Author, A.")
    year = paper.get("year") or 2024
    venue = paper.get("venue") or "IEEE Transactions on Academic Computing"
    doi = paper.get("doi") or f"10.1145/researchmentor.{year}.001"
    
    # Process author names
    authors_list = [a.strip() for a in authors_str.split(",") if a.strip()]
    if not authors_list:
        authors_list = ["Smith, J."]
        
    first_author = authors_list[0]
    author_last_name = first_author.split()[-1] if first_author else "Author"
    
    # APA Format: Last, F. M., & Author, B. (Year). Title. Venue. DOI
    if len(authors_list) == 1:
        apa_authors = authors_list[0]
    elif len(authors_list) == 2:
        apa_authors = f"{authors_list[0]} & {authors_list[1]}"
    else:
        apa_authors = f"{authors_list[0]} et al."
    apa_citation = f"{apa_authors} ({year}). {title}. *{venue}*. https://doi.org/{doi}"
    
    # IEEE Format: [1] J. Smith, "Title," Venue, vol. 1, no. 1, pp. 1-10, Year.
    ieee_authors = ", ".join(authors_list[:3]) + (" et al." if len(authors_list) > 3 else "")
    ieee_citation = f"{ieee_authors}, \"{title},\" in *{venue}*, pp. 1-12, {year}, doi: {doi}."
    
    # MLA Format: Last, First. "Title." Venue, Year.
    mla_citation = f"{authors_list[0]}. \"{title}.\" *{venue}*, {year}, doi:{doi}."
    
    # BibTeX Format
    cite_key = f"{re.sub(r'[^a-zA-Z]', '', author_last_name.lower())}{year}{title.split()[0].lower()}"
    bibtex = f"""@article{{{cite_key},
  author = {{{' and '.join(authors_list)}}},
  title = {{{{{title}}}}},
  journal = {{{venue}}},
  year = {{{year}}},
  doi = {{{doi}}}
}}"""

    return {
        "ieee": ieee_citation,
        "apa": apa_citation,
        "mla": mla_citation,
        "bibtex": bibtex
    }
