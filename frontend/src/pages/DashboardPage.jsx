import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { papersAPI, gapsAPI, comparisonAPI } from '../api/endpoints';
import { PaperLimitBanner } from '../components/PaperLimitBanner';
import { 
  FileText, 
  Sparkles, 
  Layers, 
  Compass, 
  Search, 
  UploadCloud, 
  ArrowRight,
  BookOpen,
  Calendar,
  Eye
} from 'lucide-react';

export const DashboardPage = () => {
  const { user, activeWorkspace, updatePaperCount } = useAuth();
  const [papers, setPapers] = useState([]);
  const [gaps, setGaps] = useState([]);
  const [comparisons, setComparisons] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const wsId = activeWorkspace?.id;
        const [papersRes, gapsRes, compRes] = await Promise.all([
          papersAPI.list(wsId),
          gapsAPI.list(wsId),
          comparisonAPI.list(wsId)
        ]);
        setPapers(papersRes.data);
        setGaps(gapsRes.data);
        setComparisons(compRes.data);
        updatePaperCount(papersRes.data.length);
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, [activeWorkspace]);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Welcome Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-indigo-950/60 via-slate-900 to-sky-950/40 border border-indigo-500/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Welcome, {user?.name || 'Researcher'} 👋
          </h1>
          <p className="text-xs text-slate-300">
            Active Workspace: <span className="font-semibold text-indigo-400">{activeWorkspace?.name || 'Main Research Project'}</span> — Ready to analyze and detect evidence-grounded research gaps.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/search"
            className="flex items-center gap-2 text-xs font-semibold px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
          >
            <Search className="h-4 w-4" />
            <span>Search ArXiv</span>
          </Link>
          <Link
            to="/upload"
            className="flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-500/20 transition"
          >
            <UploadCloud className="h-4 w-4" />
            <span>Upload PDF</span>
          </Link>
        </div>
      </div>

      {/* 5-Paper Capacity Banner */}
      <PaperLimitBanner currentCount={papers.length} maxLimit={5} />

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Link to="/upload" className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition group space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs">Indexed Papers</span>
            <FileText className="h-4 w-4 text-indigo-400 group-hover:scale-110 transition" />
          </div>
          <p className="text-2xl font-bold text-white">{papers.length} / 5</p>
          <span className="text-[10px] text-slate-500">View Upload Library →</span>
        </Link>

        <Link to="/gaps" className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition group space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs">Detected Gaps</span>
            <Sparkles className="h-4 w-4 text-emerald-400 group-hover:scale-110 transition" />
          </div>
          <p className="text-2xl font-bold text-white">{gaps.length}</p>
          <span className="text-[10px] text-emerald-400">Evidence Grounded →</span>
        </Link>

        <Link to="/comparison" className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition group space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs">Comparisons</span>
            <Layers className="h-4 w-4 text-purple-400 group-hover:scale-110 transition" />
          </div>
          <p className="text-2xl font-bold text-white">{comparisons.length}</p>
          <span className="text-[10px] text-purple-300">2-5 Papers Matrix →</span>
        </Link>

        <Link to="/guidance" className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition group space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs">AI Mentor Roadmaps</span>
            <Compass className="h-4 w-4 text-sky-400 group-hover:scale-110 transition" />
          </div>
          <p className="text-2xl font-bold text-white">Active</p>
          <span className="text-[10px] text-sky-300">Step-by-Step Plans →</span>
        </Link>
      </div>

      {/* Main Content Sections: Recent Papers & Detected Gaps */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Workspace Papers */}
        <div className="lg:col-span-2 rounded-2xl bg-slate-900/80 border border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-indigo-400" />
              <h2 className="text-sm font-semibold text-white">Workspace Papers ({papers.length}/5)</h2>
            </div>
            <Link to="/upload" className="text-xs text-indigo-400 hover:text-indigo-300 font-medium">
              View All
            </Link>
          </div>

          {papers.length === 0 ? (
            <div className="text-center py-10 border border-dashed border-slate-800 rounded-xl space-y-2">
              <UploadCloud className="h-8 w-8 text-slate-600 mx-auto" />
              <p className="text-xs text-slate-400">No papers uploaded in this workspace yet.</p>
              <Link to="/upload" className="inline-block text-xs font-semibold text-indigo-400 hover:underline">
                Upload your first PDF
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {papers.map((p) => (
                <div
                  key={p.id}
                  className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 hover:border-slate-700 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 max-w-xl">
                    <Link to={`/papers/${p.id}`} className="font-semibold text-xs text-slate-200 hover:text-indigo-400 transition line-clamp-1">
                      {p.title}
                    </Link>
                    <p className="text-[11px] text-slate-400 line-clamp-1">
                      {p.authors || 'Academic Author'}
                    </p>
                    <div className="flex items-center gap-3 text-[10px] text-slate-500">
                      <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {p.year || 2024}</span>
                      <span>• {p.num_pages || 10} Pages</span>
                      <span className="px-1.5 py-0.2 rounded bg-emerald-950/40 text-emerald-400 border border-emerald-800/40">
                        {p.status}
                      </span>
                    </div>
                  </div>

                  <Link
                    to={`/papers/${p.id}`}
                    className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-indigo-300 transition self-end sm:self-center shrink-0"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Summary & Q&A</span>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right 1 Col: Quick Actions & Recent Gaps */}
        <div className="space-y-6">
          {/* Quick AI Triggers */}
          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-400" />
              <span>AI Research Triggers</span>
            </h3>
            <div className="space-y-2">
              <Link
                to="/comparison"
                className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-950/60 hover:bg-slate-950 border border-slate-800 text-xs text-slate-300 hover:text-white transition"
              >
                <span>Synthesize Multi-Paper Matrix</span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
              </Link>
              <Link
                to="/gaps"
                className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-950/60 hover:bg-slate-950 border border-slate-800 text-xs text-slate-300 hover:text-white transition"
              >
                <span>Run Gap Detection Engine</span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
              </Link>
              <Link
                to="/guidance"
                className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-950/60 hover:bg-slate-950 border border-slate-800 text-xs text-slate-300 hover:text-white transition"
              >
                <span>Formulate Next-Step Roadmap</span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
              </Link>
              <Link
                to="/reports"
                className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-950/60 hover:bg-slate-950 border border-slate-800 text-xs text-slate-300 hover:text-white transition"
              >
                <span>Export Research Dossier (.md)</span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
              </Link>
            </div>
          </div>

          {/* Recent Gaps Card */}
          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Active Research Gaps</h3>
              <Link to="/gaps" className="text-xs text-indigo-400 hover:underline">View</Link>
            </div>
            {gaps.length === 0 ? (
              <p className="text-xs text-slate-500">Run gap detection on your papers to populate.</p>
            ) : (
              <div className="space-y-2">
                {gaps.slice(0, 2).map((g, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
                    <p className="font-semibold text-xs text-slate-200">{g.title}</p>
                    <p className="text-[11px] text-slate-400 line-clamp-2">{g.gap_text}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
