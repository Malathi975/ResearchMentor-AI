import os
import json
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database import Base, engine, SessionLocal
from app import models
from app.auth import get_password_hash
from app.routers import (
    auth_routes,
    admin_routes,
    paper_routes,
    search_routes,
    comparison_routes,
    gap_routes,
    guidance_routes,
    review_routes,
    citation_routes,
    workspace_routes,
    feedback_routes,
    report_routes
)

# Initialize database schema
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="AI Research Assistant for Academic Papers (RAG, Anti-Hallucination Grounding, Multi-Paper Comparison, Gap Detection, Guidance)",
    version="1.0.0"
)

# Configure CORS
allowed_origins = [
    "https://research-mentor-ai-six.vercel.app",
    "https://researchmentor-ai-2-0.onrender.com",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:8080",
    "http://127.0.0.1:8080"
]
if settings.FRONTEND_URL:
    for url in settings.FRONTEND_URL.split(","):
        clean_url = url.strip().rstrip("/")
        if clean_url:
            allowed_origins.append(clean_url)

allowed_origins = list(set([o for o in allowed_origins if o]))

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:[0-9]+)?$|^https://.*\.vercel\.app$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API Routers
app.include_router(auth_routes.router, prefix=settings.API_V1_STR)
app.include_router(admin_routes.router, prefix=settings.API_V1_STR)
app.include_router(paper_routes.router, prefix=settings.API_V1_STR)
app.include_router(search_routes.router, prefix=settings.API_V1_STR)
app.include_router(comparison_routes.router, prefix=settings.API_V1_STR)
app.include_router(gap_routes.router, prefix=settings.API_V1_STR)
app.include_router(guidance_routes.router, prefix=settings.API_V1_STR)
app.include_router(review_routes.router, prefix=settings.API_V1_STR)
app.include_router(citation_routes.router, prefix=settings.API_V1_STR)
app.include_router(workspace_routes.router, prefix=settings.API_V1_STR)
app.include_router(feedback_routes.router, prefix=settings.API_V1_STR)
app.include_router(report_routes.router, prefix=settings.API_V1_STR)

@app.get("/api/health")
def api_health():
    return {"status": "ok"}

@app.on_event("startup")
def seed_initial_data():
    """
    Ensures database columns exist and seeds initial Admin and Demo Researcher accounts with sample academic papers.
    """
    # Ensure any new columns exist in SQLite database
    try:
        import sqlite3
        db_file = os.path.join(settings.BASE_DIR, "researchmentor.db")
        if os.path.exists(db_file):
            conn = sqlite3.connect(db_file)
            cur = conn.cursor()
            existing_cols = [c[1] for c in cur.execute("PRAGMA table_info(users)").fetchall()]
            for col, col_type in [
                ("google_id", "VARCHAR(255)"),
                ("avatar_url", "VARCHAR(500)"),
                ("login_method", "VARCHAR(50) DEFAULT 'email'"),
                ("reset_token", "VARCHAR(255)"),
                ("reset_token_expires", "DATETIME")
            ]:
                if col not in existing_cols:
                    cur.execute(f"ALTER TABLE users ADD COLUMN {col} {col_type}")
            conn.commit()
            conn.close()
    except Exception as e:
        print(f"[DB Columns Check] {e}")

    db = SessionLocal()
    try:
        # Check Admin account
        admin_email = settings.ADMIN_EMAIL
        admin_pwd_hash = settings.ADMIN_PASSWORD_HASH if settings.ADMIN_PASSWORD_HASH else get_password_hash(settings.ADMIN_PASSWORD)
        admin_user = db.query(models.User).filter(models.User.email == admin_email).first()
        if not admin_user:
            admin_user = models.User(
                name="System Administrator",
                email=admin_email,
                password_hash=admin_pwd_hash,
                is_admin=True,
                role="admin"
            )
            db.add(admin_user)
            db.commit()
            db.refresh(admin_user)
            
            # Admin Workspace
            admin_ws = models.Workspace(
                user_id=admin_user.id,
                name="Global Academic Research Benchmarks",
                description="Administrative research workspace with foundational papers."
            )
            db.add(admin_ws)
            db.commit()
        else:
            # Ensure admin status and password are in sync
            admin_user.is_admin = True
            admin_user.role = "admin"
            admin_user.password_hash = admin_pwd_hash
            db.commit()

        # Check Demo Researcher account
        demo_user = db.query(models.User).filter(models.User.email == "researcher@university.edu").first()
        if not demo_user:
            demo_user = models.User(
                name="Dr. Alex Rivera",
                email="researcher@university.edu",
                password_hash=get_password_hash("researcher123"),
                is_admin=False,
                role="Researcher"
            )
            db.add(demo_user)
            db.commit()
            db.refresh(demo_user)

        # Ensure demo user has a workspace
        demo_ws = db.query(models.Workspace).filter(models.Workspace.user_id == demo_user.id).first()
        if not demo_ws:
            demo_ws = models.Workspace(
                user_id=demo_user.id,
                name="Multimodal AI & Domain Transfer",
                description="Workspace studying robust foundation models and out-of-distribution generalization."
            )
            db.add(demo_ws)
            db.commit()
            db.refresh(demo_ws)

        # Seed high-quality academic papers if not already present
        seed_papers = [
            {
                "title": "Attention Is All You Need: Foundations of Transformer Architectures",
                "authors": "Vaswani, A., Shazeer, N., Parmar, N., Uszkoreit, J., Jones, L.",
                "abstract": "The dominant sequence transduction models are based on complex recurrent or convolutional neural networks. We propose the Transformer, a model architecture eschewing recurrence and relying entirely on an attention mechanism to draw global dependencies.",
                "year": 2017,
                "venue": "Advances in Neural Information Processing Systems (NeurIPS)",
                "doi": "10.48550/arXiv.1706.03762",
                "num_pages": 11,
                "status": "Processed",
                "summary": {
                    "problem_statement": "Recurrent architectures introduce sequential computation bottlenecks that prevent parallelization during training across long sequences.",
                    "research_objective": "Replace recurrence entirely with multi-head self-attention mechanisms to achieve superior translation quality with massive parallelization.",
                    "methodology": "Self-attention mechanism with scaled dot-product attention, positional encodings, and multi-head representations.",
                    "dataset_and_benchmarks": "WMT 2014 English-to-German and WMT 2014 English-to-French translation benchmarks.",
                    "key_findings": [
                        "Achieved 28.4 BLEU score on English-to-German, outperforming existing ensembles.",
                        "Trained in significantly less time (3.5 days on 8 P100 GPUs) compared to recurrent baselines.",
                        "Demonstrated strong generalization to English constituency parsing."
                    ],
                    "limitations": [
                        "Quadratic computational complexity O(N^2) with respect to input sequence length.",
                        "Absence of inductive bias requiring larger datasets for effective training.",
                        "High memory footprint for ultra-long context horizons."
                    ],
                    "future_work": [
                        "Investigation of sparse attention patterns for long documents.",
                        "Application to multi-modal inputs including image, audio, and video."
                    ],
                    "conclusion": "The Transformer establishes attention as an effective, highly parallelizable alternative to recurrence for sequence modeling."
                },
                "chunks": [
                    {"page": 1, "section": "Abstract", "text": "We propose a new simple network architecture, the Transformer, based solely on attention mechanisms, dispensing with recurrence and convolutions entirely."},
                    {"page": 3, "section": "Model Architecture", "text": "An attention function can be described as mapping a query and a set of key-value pairs to an output, where the query, keys, values, and output are all vectors. Scaled Dot-Product Attention computes attention as softmax(QK^T / sqrt(d_k))V."},
                    {"page": 7, "section": "Results & Limitations", "text": "On the WMT 2014 English-to-German translation task, the big transformer model achieves 28.4 BLEU. However, computational complexity per layer scales quadratically with sequence length."}
                ]
            },
            {
                "title": "BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding",
                "authors": "Devlin, J., Chang, M. W., Lee, K., Toutanova, K.",
                "abstract": "We introduce BERT (Bidirectional Encoder Representations from Transformers). Unlike recent language representation models, BERT is designed to pre-train deep bidirectional representations from unlabeled text by jointly conditioning on both left and right context in all layers.",
                "year": 2018,
                "venue": "NAACL-HLT 2019",
                "doi": "10.48550/arXiv.1810.04805",
                "num_pages": 16,
                "status": "Processed",
                "summary": {
                    "problem_statement": "Standard language models are unidirectional, severely limiting the choice of architectures during pre-training and hurting token-level tasks like question answering.",
                    "research_objective": "Pre-train deep bidirectional representations using masked language modeling and next sentence prediction.",
                    "methodology": "Masked Language Model (MLM) and Next Sentence Prediction (NSP) pre-trained on BooksCorpus and English Wikipedia, fine-tuned with a single additional output layer.",
                    "dataset_and_benchmarks": "GLUE benchmark (9 tasks), SQuAD v1.1, SQuAD v2.0, and SWAG datasets.",
                    "key_findings": [
                        "Obtained new state-of-the-art results on 11 natural language processing tasks.",
                        "Achieved 80.5% on GLUE benchmark, an absolute 7.7% point improvement over prior best.",
                        "Outperformed human performance on SQuAD v1.1 reading comprehension with 93.2 F1."
                    ],
                    "limitations": [
                        "Mismatch between pre-training (with [MASK] tokens) and fine-tuning (without [MASK] tokens).",
                        "Substantial pre-training computational cost (64 TPU chips for 4 days).",
                        "NSP task was later shown in follow-up works to be suboptimal."
                    ],
                    "future_work": [
                        "Exploration of multi-task pre-training objectives.",
                        "Cross-lingual pre-training and model distillation for edge deployments."
                    ],
                    "conclusion": "Bidirectional pre-training significantly advances empirical NLP across sentence-level and token-level benchmarks."
                },
                "chunks": [
                    {"page": 1, "section": "Abstract", "text": "BERT is conceptually simple and empirically powerful. It obtains new state-of-the-art results on eleven natural language processing tasks, including pushing the GLUE score to 80.5%."},
                    {"page": 4, "section": "Pre-training BERT", "text": "We pre-train BERT using two unsupervised tasks: Task #1: Masked LM where 15% of tokens are masked at random, and Task #2: Next Sentence Prediction."},
                    {"page": 8, "section": "Limitations & Discussion", "text": "A notable limitation is the artificial [MASK] symbol which never appears during fine-tuning. Furthermore, fine-tuning requires significant GPU resources."}
                ]
            },
            {
                "title": "LoRA: Low-Rank Adaptation of Large Language Models",
                "authors": "Hu, E. J., Shen, Y., Wallis, P., Allen-Zhu, Z., Li, Y., Wang, S., Wang, L., Chen, W.",
                "abstract": "An important paradigm of natural language processing consists of large-scale pre-training followed by task-specific adaptation. LoRA freezes the pre-trained model weights and injects trainable rank decomposition matrices into each layer of the Transformer architecture.",
                "year": 2021,
                "venue": "International Conference on Learning Representations (ICLR)",
                "doi": "10.48550/arXiv.2106.09685",
                "num_pages": 26,
                "status": "Processed",
                "summary": {
                    "problem_statement": "Fine-tuning all parameters of massive language models is computationally prohibitive and storage-intensive when maintaining separate checkpoints for multiple downstream tasks.",
                    "research_objective": "Enable parameter-efficient adaptation by decomposing weight updates into low-rank intrinsic dimension matrices.",
                    "methodology": "Freeze base model weights W_0 and optimize rank decomposition matrices A and B such that W = W_0 + B*A with rank r << d.",
                    "dataset_and_benchmarks": "GPT-3 175B on WikiSQL and SAMSum, RoBERTa and DeBERTa on GLUE benchmark.",
                    "key_findings": [
                        "Reduces the number of trainable parameters by 10,000x and GPU memory requirement by 3x for GPT-3 175B.",
                        "Matches or exceeds full fine-tuning performance without adding any inference latency.",
                        "Allows quick task switching with minimal storage overhead."
                    ],
                    "limitations": [
                        "Cannot easily batch different tasks together when merging weights at inference.",
                        "May experience capacity degradation on extremely complex multi-task domain shifts when rank r is constrained too low."
                    ],
                    "future_work": [
                        "Combining LoRA with quantization (QLoRA) and sparse adapters.",
                        "Theoretical investigation into intrinsic dimension dynamics during fine-tuning."
                    ],
                    "conclusion": "Low-rank adaptation provides an efficient, latency-free solution for adapting foundation models to specialized tasks."
                },
                "chunks": [
                    {"page": 1, "section": "Abstract", "text": "LoRA freezes the pre-trained model weights and injects trainable rank decomposition matrices into each layer of the Transformer architecture, reducing trainable parameters by 10,000x."},
                    {"page": 3, "section": "Methodology", "text": "For a pre-trained weight matrix W_0 in R^{d x k}, we constrain its update by representing the latter with a low-rank decomposition W_0 + Delta W = W_0 + B A, where B in R^{d x r} and A in R^{r x k} with rank r << min(d, k)."},
                    {"page": 7, "section": "Results & Limitations", "text": "LoRA achieves comparable or better performance to full fine-tuning on GLUE while introducing zero additional inference latency when weights are merged."}
                ]
            }
        ]

        for sp in seed_papers:
            existing_p = db.query(models.Paper).filter(
                models.Paper.user_id == demo_user.id,
                models.Paper.title == sp["title"]
            ).first()
            if not existing_p:
                paper_obj = models.Paper(
                    user_id=demo_user.id,
                    workspace_id=demo_ws.id,
                    title=sp["title"],
                    authors=sp["authors"],
                    abstract=sp["abstract"],
                    year=sp["year"],
                    venue=sp["venue"],
                    doi=sp["doi"],
                    num_pages=sp["num_pages"],
                    status=sp["status"],
                    structured_summary=json.dumps(sp["summary"])
                )
                db.add(paper_obj)
                db.commit()
                db.refresh(paper_obj)

                for idx, ch in enumerate(sp["chunks"]):
                    c_obj = models.PaperChunk(
                        paper_id=paper_obj.id,
                        chunk_text=ch["text"],
                        page_number=ch["page"],
                        section_name=ch["section"],
                        chunk_index=idx
                    )
                    db.add(c_obj)
                db.commit()

    except Exception as e:
        print(f"[Seed Error] {e}")
    finally:
        db.close()

@app.get("/")
def root():
    return {
        "project": settings.PROJECT_NAME,
        "status": "online",
        "api_docs": "/docs",
        "max_papers_per_workspace": settings.MAX_PAPERS_PER_WORKSPACE,
        "anti_hallucination_mode": True
    }

@app.get("/health")
def health_check():
    return {"status": "ok"}

