# ResearchMentor AI 🎓 2.0
> **AI-Powered Academic Research Assistant & Grounded RAG Platform**  
> *IEEE & ArXiv Grounded Anti-Hallucination Engine | Multi-Paper Comparative Matrix | Evidence-Backed Research Gap Detection | Next-Step AI Research Mentor | Admin Management Panel | Google OAuth 2.0*

---

## 📋 Table of Contents
- [Overview](#-overview)
- [Key Features](#-key-features)
- [Technology Stack](#-technology-stack)
- [Project Architecture & Directory Structure](#-project-architecture--directory-structure)
- [Prerequisites](#-prerequisites)
- [Quick Start Guide (1-Click Launch)](#-quick-start-guide-1-click-launch)
- [Backend Setup & Configuration](#-backend-setup--configuration)
- [Frontend Setup & Configuration](#-frontend-setup--configuration)
- [Google OAuth 2.0 Configuration Guide](#-google-oauth-20-configuration-guide)
- [Pre-Seeded Demo & Admin Accounts](#-pre-seeded-demo--admin-accounts)
- [API Endpoints Reference](#-api-endpoints-reference)
- [Testing & Verification](#-testing--verification)
- [Troubleshooting & FAQs](#-troubleshooting--faqs)

---

## 🌟 Overview

**ResearchMentor AI** is an academic intelligence and Retrieval-Augmented Generation (RAG) platform designed to assist researchers, graduate students, and academic institutions in analyzing literature, conducting multi-paper comparative syntheses, uncovering evidence-backed research gaps, drafting publication-grade literature reviews, and managing research workspaces.

---

## 🚀 Key Features

1. **Academic Authentication & Workspaces**:
   - **Google OAuth 2.0 / OpenID Connect** integration with CSRF state protection.
   - Standard Institutional Email/Phone login & registration with Bcrypt password hashing.
   - Multi-workspace project management with an enforced **5-Paper Limit per Workspace** to guarantee high evidence density, strict grounding, and zero token bloat.

2. **Admin Management Dashboard (`/admin`)**:
   - Live system metrics: Total registered researchers, uploaded papers, vector chunks indexed, FAISS health, and anti-hallucination mode.
   - User management table: Promote/demote users to Admin or standard Researcher, manage accounts.
   - User feedback & ratings monitor to track AI response quality.
   - System settings and LLM configuration inspector.

3. **Academic Paper Discovery & PDF Ingestion**:
   - Real-time **ArXiv preprint & academic search** with one-click direct import into active workspaces.
   - Drag-and-drop PDF dropzone with **PyMuPDF (`fitz`)** extraction preserving exact page numbers, section headers, and metadata.

4. **Strict Anti-Hallucination RAG & Q&A Engine**:
   - Sliding window chunking indexed with cosine vector similarity and semantic search.
   - **Anti-Hallucination Guarantee**: If requested information is absent in the uploaded papers, the system strictly reports: *"Based on the analyzed text from the uploaded papers, this information is not mentioned or available."*
   - Includes exact page quotes, section headers, relevance scores, and confidence badges (High / Moderate / Low).

5. **Multi-Paper Comparison Matrix (2–5 Papers)**:
   - Side-by-side comparative matrix detailing: *Problem Statement, Core Methodology, Evaluated Datasets, Key Results, and Declared Limitations*.
   - Synthesis reports: Shared findings, methodological divergences, and unexplored research vectors.

6. **Evidence-Backed Research Gap Detection**:
   - Analyzes explicit limitations and future work across ingested papers to formulate novel, grounded research gaps.
   - Directly links each research gap to page-level citations and quotes.

7. **AI Research Mentor & Next-Step Guidance**:
   - Formulates primary research questions ($RQ_1$), secondary sub-questions, concrete research objectives, proposed architectural pipelines, baseline comparisons, and a **5-Phase Action Timeline**.

8. **Literature Review Drafter & Academic Citations**:
   - Generates thematic literature review drafts with inline citations.
   - Formats citations in **IEEE**, **APA 7th Edition**, **MLA 9th Edition**, and **BibTeX** with one-click copy.
   - Export full research dossiers in Markdown (`.md`) or print format.

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS, Lucide Icons, Axios, React Router v6 |
| **Backend** | Python 3.10+, FastAPI, SQLAlchemy 2.0, Pydantic v2, Uvicorn |
| **PDF Extraction** | PyMuPDF (`fitz`) for page-level text and section extraction |
| **Vector Engine & RAG** | Scikit-Learn TF-IDF & Cosine Similarity / FAISS compatible vector index |
| **Authentication** | JWT (PyJWT), Passlib / Bcrypt, Google OAuth 2.0 / OpenID Connect |
| **Database** | SQLite (default out-of-the-box), PostgreSQL compatible |

---

## 📂 Project Architecture & Directory Structure

```text
ResearchMentor AI 1/
├── backend/
│   ├── app/
│   │   ├── routers/
│   │   │   ├── admin_routes.py      # Admin metrics, user management, and settings
│   │   │   ├── auth_routes.py       # JWT Auth, Google OAuth 2.0 callback, demo logins
│   │   │   ├── citation_routes.py   # IEEE, APA, MLA, BibTeX citation generation
│   │   │   ├── comparison_routes.py # Multi-paper comparative matrix engine
│   │   │   ├── feedback_routes.py   # User feedback and accuracy rating endpoints
│   │   │   ├── gap_routes.py        # Evidence-backed research gap detection
│   │   │   ├── mentor_routes.py     # AI research mentor and action roadmap
│   │   │   ├── paper_routes.py      # PDF upload, PyMuPDF extraction, ArXiv search
│   │   │   ├── rag_routes.py        # Anti-hallucination RAG Q&A query engine
│   │   │   └── workspace_routes.py  # Workspace CRUD and paper management
│   │   ├── auth.py                  # Password hashing & JWT token handling
│   │   ├── config.py                # Environment configuration & Settings
│   │   ├── database.py              # SQLAlchemy database session & engine
│   │   ├── models.py                # SQLAlchemy ORM database models
│   │   ├── rag_engine.py            # TF-IDF / Vector index search engine
│   │   ├── schemas.py               # Pydantic request/response schemas
│   │   └── main.py                  # FastAPI application entrypoint & CORS
│   ├── uploads/                     # Storage directory for uploaded PDF papers
│   ├── vector_indices/              # Persisted vector indexes for workspaces
│   ├── .env                         # Backend environment variables
│   ├── .env.example                 # Example backend environment variables
│   ├── requirements.txt             # Python dependencies
│   └── run.py                       # Backend server launcher script
├── frontend/
│   ├── public/                      # Static assets
│   ├── src/
│   │   ├── api/
│   │   │   ├── client.js            # Axios client with JWT interceptor
│   │   │   └── endpoints.js         # REST API service endpoints
│   │   ├── components/              # Reusable UI components (Navbar, EvidenceCard, etc.)
│   │   ├── context/
│   │   │   └── AuthContext.jsx      # Global authentication state provider
│   │   ├── pages/                   # Application page views
│   │   │   ├── AdminDashboardPage.jsx
│   │   │   ├── CitationsPage.jsx
│   │   │   ├── ComparisonPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── GapDetectionPage.jsx
│   │   │   ├── LandingPage.jsx
│   │   │   ├── LiteratureReviewPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── MentorGuidancePage.jsx
│   │   │   ├── PaperDetailsPage.jsx
│   │   │   ├── PaperSearchPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   ├── ReportsPage.jsx
│   │   │   ├── UploadPapersPage.jsx
│   │   │   └── WorkspacesPage.jsx
│   │   ├── App.jsx                  # Main application router
│   │   ├── index.css                # Tailwind CSS styling tokens
│   │   └── main.jsx                 # Vite application mount point
│   ├── .env                         # Frontend environment variables
│   ├── .env.example                 # Example frontend environment variables
│   ├── package.json                 # Node dependencies & scripts
│   └── vite.config.js               # Vite bundler configuration
├── start_project.bat                # 1-Click launcher for Windows
├── start_project.sh                 # 1-Click launcher for Linux/macOS
└── README.md                        # Master project documentation
```

---

## 💻 Prerequisites

Ensure you have the following installed on your machine:
- **Python**: Version `3.10` or higher ([Download Python](https://www.python.org/downloads/))
- **Node.js**: Version `18.0` or higher with `npm` ([Download Node.js](https://nodejs.org/))
- **Git**: ([Download Git](https://git-scm.com/))

---

## ⚡ Quick Start Guide (1-Click Launch)

### On Windows:
Double-click **`start_project.bat`** or run:
```cmd
start_project.bat
```

### On Linux / macOS:
```bash
chmod +x start_project.sh
./start_project.sh
```

- **Frontend URL**: `http://localhost:5173`
- **Backend API & Swagger Docs**: `http://127.0.0.1:8080/docs`

---

## ⚙️ Backend Setup & Configuration

### 1. Navigate to the backend directory:
```bash
cd backend
```

### 2. (Optional but recommended) Create and activate a virtual environment:
```bash
# Windows
python -m venv venv
venv\Scripts\activate

# Linux / macOS
python3 -m venv venv
source venv/bin/activate
```

### 3. Install dependencies:
```bash
pip install -r requirements.txt
```

### 4. Configure Environment Variables (`backend/.env`):
Create or edit `backend/.env` (refer to `backend/.env.example`):

```env
PROJECT_NAME="ResearchMentor AI"
SECRET_KEY="researchmentor-ai-super-secret-jwt-key-2026-secure-academic-token"
DATABASE_URL="sqlite:///./researchmentor.db"
MAX_PAPERS_PER_WORKSPACE=5

# Optional LLM API Keys (Falls back to offline extractive grounded engine if left empty)
OPENAI_API_KEY=""
GEMINI_API_KEY=""
LLM_MODEL="gpt-4o-mini"
LLM_TEMPERATURE=0.1

# Google OAuth 2.0 (Server-side)
GOOGLE_CLIENT_ID="your-google-client-id.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="your-google-client-secret"
GOOGLE_REDIRECT_URI="http://127.0.0.1:8080/api/auth/google/callback"
FRONTEND_URL="http://localhost:5173"
ADMIN_GOOGLE_EMAIL=""
```

### 5. Start the FastAPI backend server:
```bash
python run.py
```
> The API will be running at **`http://127.0.0.1:8080`**  
> Interactive OpenAPI Docs: **`http://127.0.0.1:8080/docs`**

---

## 🌐 Frontend Setup & Configuration

### 1. Navigate to the frontend directory:
```bash
cd frontend
```

### 2. Install dependencies:
```bash
npm install
```

### 3. Configure Environment Variables (`frontend/.env`):
Create or edit `frontend/.env` (refer to `frontend/.env.example`):

```env
# ResearchMentor AI Frontend Environment
VITE_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
VITE_API_BASE_URL=http://127.0.0.1:8080/api
```

### 4. Start the Vite development server:
```bash
npm run dev
```
> The application UI will be accessible at **`http://localhost:5173`**

---

## 🔑 Google OAuth 2.0 Configuration Guide

To enable the **"Continue with Google"** single sign-on:

1. Open the [Google Cloud Console](https://console.cloud.google.com/).
2. Navigate to **APIs & Services > Credentials**.
3. Click **Create Credentials > OAuth Client ID** (select **Web Application**).
4. Configure the following URIs:
   - **Authorized JavaScript origins:**
     - `http://localhost:5173`
     - `http://127.0.0.1:5173`
     - `http://localhost:8080`
     - `http://127.0.0.1:8080`
   - **Authorized redirect URIs:**
     - `http://127.0.0.1:8080/api/auth/google/callback`
     - `http://localhost:8080/api/auth/google/callback`
5. Click **Create** and copy your **Client ID** and **Client Secret**.
6. Paste the credentials into `backend/.env` (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`) and `frontend/.env` (`VITE_GOOGLE_CLIENT_ID`).
7. Restart your FastAPI backend server.

---

## 👥 Pre-Configured Accounts

The system comes pre-configured with the following default credentials:

| Role | Email / Identifier | Password | Access Level |
| :--- | :--- | :--- | :--- |
| **System Admin** | `malathimalu@admin.in` | `saranvijay8590` | Full access to Admin Panel (`/admin`), user management, and system metrics |
| **Researcher** | `researcher@university.edu` | `researcher123` | Standard research workspace access, Q&A, Gap Detection, Mentorship |

---

## 📡 API Endpoints Reference

### Authentication (`/api/auth`)
- `POST /api/auth/register` - Create new researcher account
- `POST /api/auth/login` - Sign in with email or phone identifier
- `GET  /api/auth/google` - Initiate Google OAuth 2.0 authorization
- `GET  /api/auth/google/callback` - Handle Google OAuth redirect and token exchange
- `POST /api/auth/google` - Authenticate via Google ID / Access Token
- `POST /api/auth/demo/researcher` - 1-Click Researcher Demo session
- `POST /api/auth/demo/admin` - 1-Click Admin Demo session
- `GET  /api/auth/me` - Get current authenticated user profile
- `POST /api/auth/forgot-password` - Request password reset token
- `POST /api/auth/reset-password` - Reset password with token

### Workspaces & Papers (`/api/workspaces`, `/api/papers`)
- `GET    /api/workspaces` - List user's research workspaces
- `POST   /api/workspaces` - Create a new research workspace
- `GET    /api/workspaces/{id}` - Get workspace details and papers
- `POST   /api/papers/upload` - Upload PDF and trigger PyMuPDF extraction (max 5 papers)
- `GET    /api/papers/search-arxiv` - Search real-time ArXiv preprints
- `POST   /api/papers/import-arxiv` - Download & index paper directly from ArXiv
- `DELETE /api/papers/{id}` - Delete paper from workspace

### Academic Intelligence & Analysis (`/api/rag`, `/api/comparison`, `/api/gaps`, `/api/mentor`, `/api/citations`)
- `POST /api/rag/query` - Anti-hallucination grounded RAG Q&A with page citations
- `POST /api/comparison/matrix` - Generate multi-paper comparison matrix
- `POST /api/gaps/detect` - Detect evidence-backed research gaps across workspace papers
- `POST /api/mentor/guidance` - Generate research objectives, methodologies & timeline
- `POST /api/citations/generate` - Generate formatted citations (IEEE, APA, MLA, BibTeX)
- `POST /api/feedback` - Submit answer feedback and accuracy ratings

### Admin Management (`/api/admin`)
- `GET /api/admin/metrics` - Real-time system performance & database metrics
- `GET /api/admin/users` - List all registered scholars and role statuses
- `PUT /api/admin/users/{id}/role` - Update user role (Admin / Researcher)
- `GET /api/admin/feedback` - Review researcher feedback and rating logs

---

## 🧪 Testing & Verification

Comprehensive automated test suites are included in `backend/`:

```bash
cd backend

# Run Google OAuth flow tests
python test_google_flow.py

# Run comprehensive E2E tests
python test_full_e2e.py

# Run backend API tests
python test_backend.py
```

---

## ❓ Troubleshooting & FAQs

#### 1. "127.0.0.1 refused to connect" on Google Sign-In
- **Cause**: The FastAPI backend server is not running.
- **Fix**: Open a terminal in `backend/` and run `python run.py` (or execute `start_project.bat`).

#### 2. "Error 400: redirect_uri_mismatch" from Google
- **Cause**: The redirect URI in Google Cloud Console does not match `http://127.0.0.1:8080/api/auth/google/callback`.
- **Fix**: Add both `http://127.0.0.1:8080/api/auth/google/callback` and `http://localhost:8080/api/auth/google/callback` to **Authorized redirect URIs** in your Google Cloud Console OAuth credentials.

#### 3. How to reset the SQLite database?
- Simply delete `backend/researchmentor.db` and start the server again (`python run.py`). All tables and demo users will be re-created automatically.

---

## 📄 License
Academic and Research Use License. Developed for **ResearchMentor AI 2.0**.
