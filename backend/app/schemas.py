from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional, Dict, Any
from datetime import datetime

# --- User & Auth Schemas ---
class UserBase(BaseModel):
    name: str
    email: EmailStr
    phone_number: Optional[str] = None
    role: Optional[str] = "user"

class UserCreate(UserBase):
    password: str
    confirm_password: str

class UserLogin(BaseModel):
    identifier: str
    password: str

class ForgotPasswordRequest(BaseModel):
    identifier: str

class PasswordResetRequest(BaseModel):
    token: str
    new_password: str
    confirm_password: str

class GoogleAuthRequest(BaseModel):
    credential: Optional[str] = None
    id_token: Optional[str] = None
    access_token: Optional[str] = None
    code: Optional[str] = None
    email: Optional[str] = None
    name: Optional[str] = None

class UserResponse(UserBase):
    id: int
    is_admin: bool
    status: str
    avatar_url: Optional[str] = None
    google_id: Optional[str] = None
    login_method: Optional[str] = "email"
    last_login: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

class TokenData(BaseModel):
    email: Optional[str] = None
    user_id: Optional[int] = None
    is_admin: Optional[bool] = False
    role: Optional[str] = "user"

# --- Workspace Schemas ---
class WorkspaceBase(BaseModel):
    name: str
    description: Optional[str] = None

class WorkspaceCreate(WorkspaceBase):
    pass

class WorkspaceResponse(WorkspaceBase):
    id: int
    user_id: int
    paper_count: Optional[int] = 0
    created_at: datetime

    class Config:
        from_attributes = True

# --- Paper Schemas ---
class PaperBase(BaseModel):
    title: str
    authors: Optional[str] = None
    abstract: Optional[str] = None
    year: Optional[int] = None
    doi: Optional[str] = None
    venue: Optional[str] = None

class PaperCreate(PaperBase):
    workspace_id: Optional[int] = None

class PaperResponse(PaperBase):
    id: int
    user_id: int
    workspace_id: Optional[int] = None
    file_path: Optional[str] = None
    file_size_bytes: int = 0
    num_pages: int = 0
    status: str
    structured_summary: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class PaperSummaryResponse(BaseModel):
    paper_id: int
    title: str
    problem_statement: str
    research_objective: str
    methodology: str
    dataset_and_benchmarks: str
    key_findings: List[str]
    limitations: List[str]
    future_work: List[str]
    conclusion: str
    evidence_excerpts: Optional[List[Dict[str, Any]]] = None

# --- RAG & Q&A Schemas ---
class AskQuestionRequest(BaseModel):
    question: str
    paper_id: Optional[int] = None
    workspace_id: Optional[int] = None

class EvidenceItem(BaseModel):
    page: int
    section: Optional[str] = "General"
    quote: str
    score: Optional[float] = 0.0
    paper_id: Optional[int] = None
    paper_title: Optional[str] = None
    authors: Optional[str] = None
    chunk_id: Optional[int] = None
    reason: Optional[str] = None

class AskQuestionResponse(BaseModel):
    question: str
    answer: str
    confidence_score: float
    confidence_level: str  # High, Moderate, Low, or Insufficient Evidence
    evidence: List[EvidenceItem]
    is_grounded: bool
    notice: Optional[str] = None

# --- Academic Paper Search Schemas ---
class PaperSearchResult(BaseModel):
    title: str
    authors: List[str]
    year: Optional[int] = None
    published_date: Optional[str] = None
    venue: Optional[str] = None
    abstract: Optional[str] = None
    doi: Optional[str] = None
    arxiv_id: Optional[str] = None
    url: Optional[str] = None
    pdf_url: Optional[str] = None
    citation_count: Optional[int] = 0
    source: str = "arXiv"

# --- Multi-Paper Comparison Schemas ---
class ComparePapersRequest(BaseModel):
    paper_ids: List[int] = Field(..., min_length=2, max_length=5)
    workspace_id: Optional[int] = None
    title: Optional[str] = "Multi-Paper Literature Comparison"

class ComparisonMatrixItem(BaseModel):
    paper_id: int
    paper_title: str
    year: Optional[int] = None
    problem_addressed: str
    research_objective: Optional[str] = ""
    core_methodology: str
    datasets_used: str
    key_metrics_and_results: str
    declared_limitations: str
    research_gap: Optional[str] = ""
    future_directions: Optional[str] = ""
    evidence_sources: Optional[List[Dict[str, Any]]] = []

class ComparisonInsights(BaseModel):
    common_findings: List[str]
    methodological_divergences: List[str]
    shared_limitations: List[str]
    unexplored_missing_areas: List[str]

class ComparisonResponse(BaseModel):
    id: int
    title: str
    matrix: List[ComparisonMatrixItem]
    insights: ComparisonInsights
    created_at: datetime

# --- Research Gap Schemas ---
class DetectGapsRequest(BaseModel):
    paper_ids: Optional[List[int]] = None
    comparison_id: Optional[int] = None
    workspace_id: Optional[int] = None

class ResearchGapItem(BaseModel):
    id: Optional[int] = None
    title: str
    gap_type: str  # e.g., 'Methodological Gap', 'Dataset Limitation', 'Scalability Bottleneck'
    gap_text: str
    why_gap_exists: str
    confidence_score: float
    confidence_level: str
    evidence_snippets: List[Dict[str, Any]]
    suggested_research_direction: str

# --- Research Guidance Schemas ---
class GenerateGuidanceRequest(BaseModel):
    gap_id: Optional[int] = None
    workspace_id: Optional[int] = None
    custom_gap_topic: Optional[str] = None

class ResearchGuidanceResponse(BaseModel):
    id: Optional[int] = None
    research_direction: str
    primary_research_question: str
    secondary_questions: List[str]
    research_objectives: List[str]
    proposed_methodology: Dict[str, Any]
    recommended_datasets: List[Dict[str, str]]
    evaluation_metrics_and_baselines: Dict[str, Any]
    step_by_step_action_plan: List[Dict[str, Any]]
    confidence_statement: str

# --- Literature Review Schemas ---
class LiteratureReviewRequest(BaseModel):
    paper_ids: List[int]
    workspace_id: Optional[int] = None
    focus_topic: Optional[str] = None

class LiteratureReviewResponse(BaseModel):
    id: Optional[int] = None
    topic: str
    draft_markdown: str
    source_papers: List[Dict[str, Any]]
    created_at: datetime

# --- Citation Schemas ---
class CitationRequest(BaseModel):
    paper_id: Optional[int] = None
    raw_metadata: Optional[Dict[str, Any]] = None
    style: str = "ALL"  # IEEE, APA, MLA, BIBTEX, ALL

class CitationResponse(BaseModel):
    paper_id: Optional[int] = None
    ieee: str
    apa: str
    mla: str
    bibtex: str

# --- Feedback & Admin Schemas ---
class FeedbackCreate(BaseModel):
    feature_type: str
    item_id: Optional[str] = None
    rating: int = Field(..., ge=1, le=5)
    comment: Optional[str] = None

class FeedbackResponse(BaseModel):
    id: int
    user_id: int
    user_name: Optional[str] = None
    user_email: Optional[str] = None
    feature_type: str
    item_id: Optional[str] = None
    rating: int
    comment: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class AdminStatsResponse(BaseModel):
    total_users: int
    total_admins: int
    total_workspaces: int
    total_papers: int
    total_chunks: int
    total_queries: int
    total_gaps_detected: int
    total_comparisons: int
    storage_used_bytes: int
    faiss_index_status: str
    llm_status: str

class UserRoleUpdate(BaseModel):
    is_admin: bool
    role: Optional[str] = None
