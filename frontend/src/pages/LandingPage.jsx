import React from 'react';
import { Link } from 'react-router-dom';
import { 
  GraduationCap, 
  Sparkles, 
  Layers, 
  Compass, 
  FileText, 
  ShieldCheck, 
  ArrowRight,
  CheckCircle2,
  Quote,
  Search,
  BookOpen
} from 'lucide-react';
import { ResearchParticleBackground } from '../components/ResearchParticleBackground';

export const LandingPage = () => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-indigo-500 selection:text-white relative">
      <ResearchParticleBackground />
      {/* Header */}
      <nav className="border-b border-slate-800 bg-slate-950/70 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-sky-400 shadow-md shadow-indigo-500/20">
              <GraduationCap className="h-5 w-5 text-white" />
            </div>
            <span className="font-bold text-lg tracking-tight text-white flex items-center gap-1.5">
              ResearchMentor <span className="text-indigo-400 font-extrabold text-xs px-1.5 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20">AI</span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="text-xs font-semibold px-4 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-900 border border-slate-800 transition"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="text-xs font-semibold px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-500/25 transition"
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-20 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center overflow-hidden">
        {/* Glow backdrop */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-indigo-600/15 blur-[120px] rounded-full pointer-events-none" />

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 text-xs font-medium mb-6">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Strict Anti-Hallucination Academic RAG & Research Guidance</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-tight sm:leading-tight">
          From Reading Papers to Your Next <span className="gradient-text">Breakthrough Research Direction</span>
        </h1>

        <p className="mt-6 text-base sm:text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
          An AI mentor that goes beyond standard chatbots. Upload academic PDFs, synthesize multi-paper comparison matrices, detect evidence-grounded research gaps, and generate actionable research roadmaps.
        </p>

        <div className="mt-8 flex items-center justify-center">
          <Link
            to="/register"
            className="flex items-center gap-2 text-sm font-semibold px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/30 hover:scale-[1.02] transition"
          >
            <span>Start Free Research Session</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Core User Journey Flow */}
        <div className="mt-20 pt-10 border-t border-slate-800/80">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-6">
            The ResearchMentor AI Academic Journey
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-5xl mx-auto">
            <div className="p-4 rounded-2xl glass-panel text-left">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-sm mb-3">1</div>
              <h4 className="font-semibold text-sm text-white">Find & Upload</h4>
              <p className="text-xs text-slate-400 mt-1">Search ArXiv or upload up to 5 PDFs per workspace with page extraction.</p>
            </div>
            <div className="p-4 rounded-2xl glass-panel text-left">
              <div className="w-8 h-8 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center font-bold text-sm mb-3">2</div>
              <h4 className="font-semibold text-sm text-white">Understand & Compare</h4>
              <p className="text-xs text-slate-400 mt-1">Structured summary & multi-paper comparative matrix with zero hallucinations.</p>
            </div>
            <div className="p-4 rounded-2xl glass-panel text-left">
              <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold text-sm mb-3">3</div>
              <h4 className="font-semibold text-sm text-white">Detect Gaps</h4>
              <p className="text-xs text-slate-400 mt-1">Evidence-backed research gap detection with AI confidence score estimate.</p>
            </div>
            <div className="p-4 rounded-2xl glass-panel text-left">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-sm mb-3">4</div>
              <h4 className="font-semibold text-sm text-white">Mentor Roadmap</h4>
              <p className="text-xs text-slate-400 mt-1">Formulate RQs, objectives, methodology, datasets, and IEEE/APA citations.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Highlights Grid */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-white">Core Academic Capabilities</h2>
          <p className="text-sm text-slate-400 mt-2">Built specifically for students, postgraduates, and research scholars.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
            <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 w-fit">
              <Layers className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-white">Multi-Paper Comparison</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Compare 2 to 5 papers side-by-side on problem, methodology, dataset, results, limitations, and future work with synthesized findings.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 w-fit">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-white">Strict Anti-Hallucination RAG</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Every answer strictly references extracted PDF chunks with page numbers. If facts are absent, the system explicitly reports them as unavailable.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
            <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-400 w-fit">
              <Compass className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-white">AI Research Mentor</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Step-by-step guidance providing primary research questions, quantitative objectives, algorithm architectures, benchmarks, and a 5-step timeline.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
            <div className="p-2.5 rounded-xl bg-sky-500/10 text-sky-400 w-fit">
              <Search className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-white">Academic Search</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Search ArXiv preprints and peer-reviewed papers by topic, title, or authors and import them directly into your workspace.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 w-fit">
              <Quote className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-white">Citation Manager</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Instant generation and export for IEEE, APA 7th, MLA 9th, and BibTeX citations for your reference manager.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
            <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-400 w-fit">
              <FileText className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-white">Research Dossier Export</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Compile full literature reviews, comparative matrices, gaps, and citations into publication-ready Markdown or print reports.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-900 py-8 text-center text-xs text-slate-500">
        <p>© 2026 ResearchMentor AI — AI Research Assistant for Academic Papers. All rights reserved.</p>
      </footer>
    </div>
  );
};
