import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { gapsAPI } from '../api/endpoints';
import { ConfidenceBadge } from '../components/ConfidenceBadge';
import { EvidenceCard } from '../components/EvidenceCard';
import { 
  Sparkles, 
  Compass, 
  ArrowRight, 
  CheckCircle2, 
  AlertTriangle, 
  RefreshCw,
  Bookmark,
  ShieldCheck
} from 'lucide-react';

export const GapDetectionPage = () => {
  const { activeWorkspace } = useAuth();
  const [gaps, setGaps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detecting, setDetecting] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const fetchGaps = async () => {
    setLoading(true);
    try {
      const res = await gapsAPI.list(activeWorkspace?.id);
      setGaps(res.data);
    } catch (err) {
      console.error('Failed to load gaps:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGaps();
  }, [activeWorkspace]);

  const handleRunDetection = async () => {
    setDetecting(true);
    setError('');
    try {
      const res = await gapsAPI.detect({
        workspace_id: activeWorkspace?.id
      });
      setGaps(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to detect research gaps. Make sure you have uploaded papers in this workspace.');
    } finally {
      setDetecting(false);
    }
  };

  const handleSelectGap = (gap) => {
    try {
      sessionStorage.setItem('selected_research_gap', JSON.stringify(gap));
      localStorage.setItem('selected_research_gap', JSON.stringify(gap));
    } catch (e) {
      console.error('Failed to store selected gap:', e);
    }
  };

  const handleGetGuidance = (gap) => {
    handleSelectGap(gap);
    navigate('/guidance', { state: { gap } });
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-purple-400" />
            <span>Evidence-Based Research Gap Detection</span>
          </h1>
          <p className="text-xs text-slate-400">
            Synthesizes declared limitations across your workspace papers to discover unaddressed research opportunities backed by page evidence.
          </p>
        </div>

        <button
          onClick={handleRunDetection}
          disabled={detecting}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold transition shadow-md shadow-purple-500/20 disabled:opacity-50 shrink-0"
        >
          {detecting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          <span>{detecting ? 'Analyzing Evidence...' : 'Detect Research Gaps'}</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Confidence Scoring & Anti-Hallucination Labeling Notice */}
      <div className="p-4 rounded-2xl bg-indigo-950/20 border border-indigo-500/30 text-xs text-slate-300 flex items-start gap-3">
        <ShieldCheck className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-semibold text-white">Estimated AI Confidence Calibration</p>
          <p className="text-[11px] text-slate-400">
            Confidence scores represent estimated semantic alignment and multi-paper consensus over explicit limitations. All findings are labeled as <em>Potential Research Gaps</em> with direct page citations.
          </p>
        </div>
      </div>

      {/* Gaps List */}
      {loading ? (
        <div className="flex items-center justify-center py-16 text-indigo-400 text-xs">
          <RefreshCw className="h-5 w-5 animate-spin mr-2" />
          <span>Loading identified research gaps...</span>
        </div>
      ) : gaps.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-slate-900/40 border border-dashed border-slate-800 space-y-3">
          <Sparkles className="h-8 w-8 text-purple-400 mx-auto" />
          <h3 className="text-sm font-semibold text-white">No research gaps detected yet</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Click "Detect Research Gaps" to analyze the uploaded papers in this workspace and extract unaddressed research questions.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {gaps.map((gap, idx) => (
            <div
              key={gap.id || idx}
              onClick={() => handleSelectGap(gap)}
              className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition space-y-4 shadow-lg cursor-pointer"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[10px] font-semibold uppercase">
                      {gap.gap_type || 'Grounded Research Gap'}
                    </span>
                    <ConfidenceBadge
                      score={gap.confidence_score}
                      level={gap.confidence_level}
                    />
                  </div>
                  <h2 className="text-base font-bold text-white tracking-tight">{gap.title}</h2>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleGetGuidance(gap);
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition shadow-md shadow-indigo-500/20 shrink-0 self-start"
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>Get Mentor Roadmap</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Identified Gap Description */}
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1.5">
                <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Identified Academic Gap:</h3>
                <p className="text-xs text-slate-200 leading-relaxed">{gap.gap_text}</p>
              </div>

              {/* Root Cause Justification */}
              <div className="space-y-1">
                <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Why this gap exists in current literature:</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{gap.why_gap_exists}</p>
              </div>

              {/* Supporting Evidence Snippets from Papers */}
              {gap.evidence_snippets && gap.evidence_snippets.length > 0 && (
                <div className="pt-2 border-t border-slate-800 space-y-2">
                  <h3 className="text-[11px] font-semibold text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Bookmark className="h-3.5 w-3.5" />
                    <span>Supporting Paper Excerpts & Evidence Quotes:</span>
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {gap.evidence_snippets.map((ev, i) => (
                      <EvidenceCard
                        key={i}
                        page={ev.page}
                        section={ev.section}
                        quote={ev.quote}
                        paperTitle={ev.paper_title}
                        score={ev.score || gap.confidence_score}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
