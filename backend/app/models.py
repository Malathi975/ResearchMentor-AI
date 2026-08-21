from sqlalchemy import Column, Integer, String, Text, Boolean, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    phone_number = Column(String(20), unique=True, index=True, nullable=True)
    password_hash = Column(String(255), nullable=True)
    google_id = Column(String(255), unique=True, index=True, nullable=True)
    avatar_url = Column(String(500), nullable=True)
    is_admin = Column(Boolean, default=False, nullable=False)
    role = Column(String(50), default="user")  # 'user', 'admin'
    status = Column(String(50), default="active")
    last_login = Column(DateTime, nullable=True)
    login_method = Column(String(50), default="email")
    reset_token = Column(String(255), nullable=True)
    reset_token_expires = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    workspaces = relationship("Workspace", back_populates="owner", cascade="all, delete-orphan")
    papers = relationship("Paper", back_populates="owner", cascade="all, delete-orphan")
    queries = relationship("Query", back_populates="user", cascade="all, delete-orphan")
    comparisons = relationship("Comparison", back_populates="user", cascade="all, delete-orphan")
    citations = relationship("Citation", back_populates="user", cascade="all, delete-orphan")
    feedback = relationship("Feedback", back_populates="user", cascade="all, delete-orphan")


class Workspace(Base):
    __tablename__ = "workspaces"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    owner = relationship("User", back_populates="workspaces")
    papers = relationship("Paper", back_populates="workspace", cascade="all, delete-orphan")
    queries = relationship("Query", back_populates="workspace", cascade="all, delete-orphan")
    comparisons = relationship("Comparison", back_populates="workspace", cascade="all, delete-orphan")
    gaps = relationship("ResearchGap", back_populates="workspace", cascade="all, delete-orphan")
    guidances = relationship("ResearchGuidance", back_populates="workspace", cascade="all, delete-orphan")


class Paper(Base):
    __tablename__ = "papers"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    workspace_id = Column(Integer, ForeignKey("workspaces.id"), nullable=True)
    title = Column(String(500), nullable=False)
    authors = Column(String(500), nullable=True)
    abstract = Column(Text, nullable=True)
    year = Column(Integer, nullable=True)
    doi = Column(String(150), nullable=True)
    venue = Column(String(255), nullable=True)
    file_path = Column(String(500), nullable=True)
    file_size_bytes = Column(Integer, default=0)
    num_pages = Column(Integer, default=0)
    status = Column(String(50), default="Uploaded")  # Uploaded, Processing, Processed, Failed
    structured_summary = Column(Text, nullable=True)  # JSON formatted summary
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    owner = relationship("User", back_populates="papers")
    workspace = relationship("Workspace", back_populates="papers")
    chunks = relationship("PaperChunk", back_populates="paper", cascade="all, delete-orphan")
    citations = relationship("Citation", back_populates="paper", cascade="all, delete-orphan")


class PaperChunk(Base):
    __tablename__ = "paper_chunks"

    id = Column(Integer, primary_key=True, index=True)
    paper_id = Column(Integer, ForeignKey("papers.id"), nullable=False)
    chunk_text = Column(Text, nullable=False)
    page_number = Column(Integer, nullable=False)
    section_name = Column(String(200), default="General")
    chunk_index = Column(Integer, nullable=False)

    # Relationships
    paper = relationship("Paper", back_populates="chunks")


class Query(Base):
    __tablename__ = "queries"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    workspace_id = Column(Integer, ForeignKey("workspaces.id"), nullable=True)
    paper_id = Column(Integer, ForeignKey("papers.id"), nullable=True)
    question = Column(Text, nullable=False)
    answer = Column(Text, nullable=False)
    confidence_score = Column(Float, default=0.0)
    evidence_json = Column(Text, nullable=True)  # List of {page, quote, section, score}
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="queries")
    workspace = relationship("Workspace", back_populates="queries")


class Comparison(Base):
    __tablename__ = "comparisons"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    workspace_id = Column(Integer, ForeignKey("workspaces.id"), nullable=True)
    title = Column(String(255), nullable=False)
    comparison_matrix_json = Column(Text, nullable=False)  # JSON table comparing problem, method, dataset, results, limitations
    insights_json = Column(Text, nullable=True)            # JSON {common_findings, major_differences, common_limitations, missing_areas}
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="comparisons")
    workspace = relationship("Workspace", back_populates="comparisons")
    gaps = relationship("ResearchGap", back_populates="comparison", cascade="all, delete-orphan")


class ResearchGap(Base):
    __tablename__ = "research_gaps"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    workspace_id = Column(Integer, ForeignKey("workspaces.id"), nullable=True)
    comparison_id = Column(Integer, ForeignKey("comparisons.id"), nullable=True)
    title = Column(String(300), nullable=False)
    gap_text = Column(Text, nullable=False)
    explanation = Column(Text, nullable=False)
    confidence_score = Column(Float, default=0.0)  # e.g., 0.88 (88%)
    confidence_level = Column(String(50), default="Moderate")  # High, Moderate, Low
    evidence_json = Column(Text, nullable=True)  # Supporting snippets with page numbers
    is_saved = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    workspace = relationship("Workspace", back_populates="gaps")
    comparison = relationship("Comparison", back_populates="gaps")
    guidances = relationship("ResearchGuidance", back_populates="gap", cascade="all, delete-orphan")


class ResearchGuidance(Base):
    __tablename__ = "research_guidance"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    workspace_id = Column(Integer, ForeignKey("workspaces.id"), nullable=True)
    gap_id = Column(Integer, ForeignKey("research_gaps.id"), nullable=True)
    research_direction = Column(String(300), nullable=False)
    research_questions_json = Column(Text, nullable=True)  # List of primary & secondary research questions
    objectives_json = Column(Text, nullable=True)          # List of specific research objectives
    methodology_json = Column(Text, nullable=True)         # Recommended architecture, algorithms, pipeline
    datasets_json = Column(Text, nullable=True)            # Recommended benchmark datasets
    evaluation_json = Column(Text, nullable=True)          # Recommended metrics and baselines
    next_steps_json = Column(Text, nullable=True)          # Actionable step-by-step roadmap
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    workspace = relationship("Workspace", back_populates="guidances")
    gap = relationship("ResearchGap", back_populates="guidances")


class LiteratureReview(Base):
    __tablename__ = "literature_reviews"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    workspace_id = Column(Integer, ForeignKey("workspaces.id"), nullable=True)
    topic = Column(String(300), nullable=False)
    draft_content = Column(Text, nullable=False)  # Formatted literature review draft
    sources_json = Column(Text, nullable=True)   # Mapped source papers
    created_at = Column(DateTime, default=datetime.utcnow)


class Citation(Base):
    __tablename__ = "citations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    paper_id = Column(Integer, ForeignKey("papers.id"), nullable=True)
    citation_style = Column(String(50), nullable=False)  # IEEE, APA, MLA, BibTeX
    citation_text = Column(Text, nullable=False)
    bibtex = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="citations")
    paper = relationship("Paper", back_populates="citations")


class Feedback(Base):
    __tablename__ = "feedback"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    feature_type = Column(String(50), nullable=False)  # 'qa', 'summary', 'gap', 'guidance', 'comparison'
    item_id = Column(String(100), nullable=True)
    rating = Column(Integer, nullable=False)  # 1 to 5 stars or 1/-1 thumbs
    comment = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="feedback")


class SystemLog(Base):
    __tablename__ = "system_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=True)
    user_email = Column(String(255), nullable=True)
    action = Column(String(100), nullable=False)
    details = Column(Text, nullable=True)
    status = Column(String(50), default="SUCCESS")
    timestamp = Column(DateTime, default=datetime.utcnow)
