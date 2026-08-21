import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { papersAPI, comparisonAPI } from '../api/endpoints';
import { 
  Layers, 
  CheckSquare, 
  Square, 
  Sparkles, 
  AlertCircle, 
  CheckCircle2, 
  ArrowRight,
  RefreshCw,
  GitCompare,
  BookOpen,
  FileText,
  X,
  Target,
  Search,
  ExternalLink
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const ComparisonPage = () => {
  const { activeWorkspace } = useAuth();
  const [papers, setPapers] = useState([]);
  const [selectedPaperIds, setSelectedPaperIds] = useState([]);
  const [comparisonResult, setComparisonResult] = useState(null);
  const [loadingPapers, setLoadingPapers] = useState(true);
  const [comparing, setComparing] = useState(false);
  const [error, setError] = useState('');
  const [evidenceModalPaper, setEvidenceModalPaper] = useState(null);

  useEffect(() => {
    const fetchPapers = async () => {
      setLoadingPapers(true);
      try {
        const res = await papersAPI.list(activeWorkspace?.id);
        setPapers(res.data);
        // Pre-select first 2 papers if available
        if (res.data.length >= 2) {
          setSelectedPaperIds([res.data[0].id, res.data[1].id]);
        }
      } catch (err) {
        console.error('Failed to load papers for comparison:', err);
      } finally {
        setLoadingPapers(false);
      }
    };
    fetchPapers();
  }, [activeWorkspace]);

  const toggleSelectPaper = (id) => {
    if (selectedPaperIds.includes(id)) {
      setSelectedPaperIds(selectedPaperIds.filter((pId) => pId !== id));
    } else {
      if (selectedPaperIds.length >= 5) {
        alert('You can select a maximum of 5 papers for comparison.');
        return;
      }
      setSelectedPaperIds([...selectedPaperIds, id]);
    }
  };

  const handleRunComparison = async () => {
    if (selectedPaperIds.length < 2 || selectedPaperIds.length > 5) {
      setError('Please select between 2 and 5 papers to compare.');
      return;
    }
    setError('');
    setComparing(true);

    try {
      const res = await comparisonAPI.compare({
        paper_ids: selectedPaperIds,
        workspace_id: activeWorkspace?.id,
        title: `Comparison of ${selectedPaperIds.length} Literature Papers`
      });
      setComparisonResult(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to generate paper comparison matrix.');
    } finally {
      setComparing(false);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
          <Layers className="h-6 w-6 text-indigo-400" />
          <span>Multi-Paper Comparative Matrix (2–5 Papers)</span>
        </h1>
        <p className="text-xs text-slate-400">
          Select between 2 and 5 research papers to generate side-by-side matrices independently analyzing problem formulations, objectives, core methodologies, benchmarks, results, limitations, research gaps, and grounded citations.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Paper Selector Grid */}
      <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-white uppercase tracking-wider">
            Select Papers ({selectedPaperIds.length} / 5 Selected)
          </span>
          <button
            onClick={handleRunComparison}
            disabled={comparing || selectedPaperIds.length < 2}
            className="flex items-center gap-2 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition shadow-md shadow-indigo-500/20 disabled:opacity-50"
          >
            {comparing ? <RefreshCw className="h-4 w-4 animate-spin" /> : <GitCompare className="h-4 w-4" />}
            <span>{comparing ? 'Synthesizing...' : 'Generate Matrix'}</span>
          </button>
        </div>

        {papers.length < 2 ? (
          <div className="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-800 rounded-xl space-y-2">
            <p>You need at least 2 papers in this workspace to run a multi-paper comparison.</p>
            <Link to="/upload" className="text-indigo-400 underline inline-block">Upload more papers</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {papers.map((p) => {
              const isSelected = selectedPaperIds.includes(p.id);
              return (
                <div
                  key={p.id}
                  onClick={() => toggleSelectPaper(p.id)}
                  className={`p-3.5 rounded-xl border transition cursor-pointer flex items-start gap-3 ${
                    isSelected
                      ? 'bg-indigo-600/15 border-indigo-500/40 text-white'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="mt-0.5 text-indigo-400">
                    {isSelected ? <CheckSquare className="h-4 w-4" /> : <Square className="h-4 w-4" />}
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold line-clamp-1">{p.title}</p>
                    <p className="text-[11px] text-slate-400">{p.year || 2024} • {p.authors || 'Author'}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Comparison Results */}
      {comparisonResult && (
        <div className="space-y-6">
          {/* Comparative Matrix Table */}
          <div className="rounded-2xl bg-slate-900/80 border border-slate-800 overflow-hidden shadow-xl">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-white">Side-by-Side Comparison Matrix</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-indigo-500/20 text-indigo-300 font-mono">
                  {comparisonResult.matrix.length} Papers Analyzed Independently
                </span>
              </div>
              <span className="text-xs text-slate-400">Strict Evidence Grounding</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4 min-w-[170px]">Paper & Year</th>
                    <th className="py-3 px-4 min-w-[200px]">Problem Addressed</th>
                    <th className="py-3 px-4 min-w-[200px]">Research Objective</th>
                    <th className="py-3 px-4 min-w-[210px]">Core Methodology</th>
                    <th className="py-3 px-4 min-w-[170px]">Datasets / Benchmarks</th>
                    <th className="py-3 px-4 min-w-[190px]">Key Results</th>
                    <th className="py-3 px-4 min-w-[190px]">Declared Limitations</th>
                    <th className="py-3 px-4 min-w-[190px]">Research Gap</th>
                    <th className="py-3 px-4 min-w-[120px] text-center">Evidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {comparisonResult.matrix.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-800/40 transition">
                      <td className="py-3 px-4 font-semibold text-white align-top">
                        <p className="line-clamp-2">{row.paper_title}</p>
                        <span className="text-[10px] text-indigo-400 font-mono">({row.year || 2024})</span>
                      </td>
                      <td className="py-3 px-4 text-slate-300 align-top leading-relaxed">{row.problem_addressed}</td>
                      <td className="py-3 px-4 text-slate-300 align-top leading-relaxed text-indigo-200/90">{row.research_objective || 'Investigates core challenges formulated in paper.'}</td>
                      <td className="py-3 px-4 text-slate-300 align-top leading-relaxed">{row.core_methodology}</td>
                      <td className="py-3 px-4 text-slate-300 font-mono text-[11px] align-top">{row.datasets_used}</td>
                      <td className="py-3 px-4 text-emerald-300 align-top leading-relaxed">{row.key_metrics_and_results}</td>
                      <td className="py-3 px-4 text-amber-300/90 align-top leading-relaxed">{row.declared_limitations}</td>
                      <td className="py-3 px-4 text-purple-300/90 align-top leading-relaxed">{row.research_gap || row.future_directions}</td>
                      <td className="py-3 px-4 align-top text-center">
                        {row.evidence_sources && row.evidence_sources.length > 0 ? (
                          <button
                            onClick={() => setEvidenceModalPaper(row)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 text-[11px] font-medium border border-indigo-500/30 transition"
                            title="View grounded page citations & quotes"
                          >
                            <BookOpen className="h-3 w-3" />
                            <span>{row.evidence_sources.length} sources</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-500 italic">Abstract</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Comparative Insights Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
              <h3 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" />
                <span>Common Findings & Consensuses</span>
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {comparisonResult.insights.common_findings?.map((cf, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-emerald-400">•</span>
                    <span>{cf}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
              <h3 className="text-xs font-semibold text-indigo-400 uppercase tracking-wider flex items-center gap-2">
                <GitCompare className="h-4 w-4" />
                <span>Methodological Divergences</span>
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {comparisonResult.insights.methodological_divergences?.map((md, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-indigo-400">•</span>
                    <span>{md}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/80 border border-amber-500/30 space-y-2">
              <h3 className="text-xs font-semibold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                <span>Shared Limitations Across Literature</span>
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {comparisonResult.insights.shared_limitations?.map((sl, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-amber-400">•</span>
                    <span>{sl}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/80 border border-purple-500/30 space-y-2">
              <h3 className="text-xs font-semibold text-purple-300 uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="h-4 w-4" />
                <span>Unexplored Missing Areas</span>
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {comparisonResult.insights.unexplored_missing_areas?.map((uma, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-purple-400">•</span>
                    <span>{uma}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* CTA to Gap Detection */}
          <div className="p-5 rounded-2xl bg-gradient-to-r from-purple-950/40 to-indigo-950/40 border border-purple-500/30 flex items-center justify-between">
            <div className="space-y-0.5">
              <h4 className="text-xs font-semibold text-white">Ready for Evidence-Based Gap Detection?</h4>
              <p className="text-[11px] text-slate-400">Run the Research Gap engine to uncover opportunities with confidence scores.</p>
            </div>
            <Link
              to="/gaps"
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs transition"
            >
              <span>Detect Gaps</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* Grounded Evidence Modal */}
      {evidenceModalPaper && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-indigo-400" />
                  <h3 className="text-sm font-bold text-white">Grounded Paper Evidence & Citations</h3>
                </div>
                <p className="text-xs text-slate-300 font-semibold">{evidenceModalPaper.paper_title}</p>
              </div>
              <button
                onClick={() => setEvidenceModalPaper(null)}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
              {evidenceModalPaper.evidence_sources?.map((ev, i) => (
                <div key={i} className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono font-medium">
                      Page {ev.page || 'N/A'}
                    </span>
                    <span className="text-slate-400 font-medium">{ev.section || 'General'}</span>
                  </div>
                  <blockquote className="text-xs text-slate-200 italic border-l-2 border-indigo-500/50 pl-3 leading-relaxed">
                    "{ev.quote}"
                  </blockquote>
                </div>
              ))}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setEvidenceModalPaper(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
