# ResearchMentor AI — Frontend Client 🎓

> **React 18 + Vite Web Application for ResearchMentor AI 2.0**  
> *Academic Intelligence & Anti-Hallucination RAG UI*

---

## 🛠️ Tech Stack
- **Framework**: React 18 (SPA)
- **Build Tool**: Vite
- **Styling**: Tailwind CSS, Glassmorphic Design System, Custom Animations
- **Icons**: Lucide React
- **HTTP Client**: Axios with JWT Interceptors
- **Routing**: React Router v6

---

## 🚀 Quick Setup & Development

### 1. Install Dependencies
```bash
cd frontend
npm install
```

### 2. Environment Configuration (`frontend/.env`)
Create a `.env` file in the `frontend/` root:

```env
# Google OAuth 2.0 Client ID
VITE_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com

# Backend API Base URL
VITE_API_BASE_URL=http://127.0.0.1:8080/api
```

### 3. Start Development Server
```bash
npm run dev
```
Open **`http://localhost:5173`** in your browser.

### 4. Build for Production
```bash
npm run build
```
The optimized production bundle will be created in `frontend/dist/`.

---

## 📂 Frontend Architecture

```text
frontend/src/
├── api/
│   ├── client.js            # Axios client with Authorization header bearer token
│   └── endpoints.js         # API service definitions (auth, papers, rag, gaps, mentor, admin)
├── components/
│   ├── EvidenceCard.jsx     # Grounded evidence badge & citation card
│   ├── Navbar.jsx           # Global academic navigation bar
│   ├── ResearchParticleBackground.jsx # Canvas interactive background
│   └── WorkspaceSelector.jsx# Active workspace dropdown
├── context/
│   └── AuthContext.jsx      # Global user session & workspace state
├── pages/
│   ├── AdminDashboardPage.jsx # Admin management, user role promotion, system metrics
│   ├── CitationsPage.jsx    # IEEE, APA, MLA, BibTeX citation generator
│   ├── ComparisonPage.jsx   # Multi-paper comparative matrix (2-5 papers)
│   ├── DashboardPage.jsx    # Grounded RAG Q&A with exact page quotes
│   ├── GapDetectionPage.jsx # Evidence-backed research gap analysis
│   ├── LandingPage.jsx      # Hero landing page & feature overview
│   ├── LiteratureReviewPage.jsx # Literature review drafter
│   ├── LoginPage.jsx        # Google OAuth & email/phone login
│   ├── MentorGuidancePage.jsx # Next-step AI research mentor & timeline
│   ├── PaperDetailsPage.jsx # Deep-dive into extracted paper sections
│   ├── PaperSearchPage.jsx  # ArXiv live academic paper search
│   ├── RegisterPage.jsx     # New researcher registration
│   ├── ReportsPage.jsx      # Exportable research dossier
│   ├── UploadPapersPage.jsx # PDF dropzone (enforcing 5-paper limit)
│   └── WorkspacesPage.jsx   # Workspace creation and switching
├── App.jsx                  # Main router and route guards
├── index.css                # Global CSS tokens and glassmorphism styles
└── main.jsx                 # Application entrypoint
```
