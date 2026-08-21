import React, { useState, useEffect, useRef } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { guidanceAPI, gapsAPI } from '../api/endpoints';
import { 
  Compass, 
  Target, 
  Code, 
  Database, 
  BarChart3, 
  Calendar, 
  CheckCircle2, 
  Sparkles, 
  ArrowRight,
  RefreshCw,
  HelpCircle,
  ChevronDown
} from 'lucide-react';

export const MentorGuidancePage = () => {
  const { activeWorkspace } = useAuth();
  const location = useLocation();
  const dropdownRef = useRef(null);

  const extractGapTopic = (gapData) => {
    if (!gapData) return null;
    if (typeof gapData === 'string') return gapData;
    return gapData.title || gapData.topic || gapData.gap_text || gapData.suggested_research_direction || null;
  };

  const getStoredGap = () => {
    try {
      const stored = sessionStorage.getItem('selected_research_gap') || localStorage.getItem('selected_research_gap');
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      const raw = sessionStorage.getItem('selected_research_gap') || localStorage.getItem('selected_research_gap');
      if (raw) return { title: raw };
    }
    return null;
  };

  const defaultTopic = 'Empirical Robustness and Domain Generalization in Foundation Models';
  const initialGap = location.state?.gap || getStoredGap();
  const initialTopic = extractGapTopic(initialGap) || defaultTopic;

  const [topic, setTopic] = useState(initialTopic);
  const [currentGap, setCurrentGap] = useState(initialGap);
  const [availableGaps, setAvailableGaps] = useState([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [guidance, setGuidance] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Fetch actual research gaps for the active workspace
  const fetchAvailableGaps = async () => {
    try {
      const res = await gapsAPI.list(activeWorkspace?.id);
      if (res.data && res.data.length > 0) {
        setAvailableGaps(res.data);
      } else {
        const stored = getStoredGap();
        setAvailableGaps(stored ? [stored] : []);
      }
    } catch (err) {
      const stored = getStoredGap();
      setAvailableGaps(stored ? [stored] : []);
    }
  };

  useEffect(() => {
    fetchAvailableGaps();
  }, [activeWorkspace]);

  // Handle outside click to close dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleGenerate = async (e, overrideTopic, overrideGapId) => {
    if (e) e.preventDefault();
    setIsDropdownOpen(false);
    setLoading(true);
    setError('');

    const targetTopic = typeof overrideTopic === 'string' ? overrideTopic : topic;
    const targetGapId = overrideGapId !== undefined ? overrideGapId : currentGap?.id;

    try {
      const res = await guidanceAPI.generate({
        gap_id: targetGapId,
        workspace_id: activeWorkspace?.id,
        custom_gap_topic: targetTopic
      });
      setGuidance(res.data);
    } catch (err) {
      setError('Failed to generate research guidance roadmap.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const gap = location.state?.gap || getStoredGap();
    if (gap) {
      setCurrentGap(gap);
      const gapTopic = extractGapTopic(gap);
      if (gapTopic) {
        setTopic(gapTopic);
        handleGenerate(null, gapTopic, gap?.id);
        return;
      }
    }
    handleGenerate(null, initialTopic, initialGap?.id);
  }, [location.state]);

  const handleSelectGapItem = (gapItem) => {
    const selectedTitle = extractGapTopic(gapItem) || gapItem.title || '';
    setTopic(selectedTitle);
    setCurrentGap(gapItem);
    setIsDropdownOpen(false);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
          <Compass className="h-6 w-6 text-sky-400" />
          <span>AI Research Mentor & Next-Step Guidance</span>
        </h1>
        <p className="text-xs text-slate-400">
          Transform potential research gaps into concrete, step-by-step academic roadmaps: Research Questions, Objectives, Proposed Architectures, and Milestone Timelines.
        </p>
      </div>

      {/* Target Research Direction Input */}
      <form onSubmit={handleGenerate} className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
        <label className="block text-xs font-semibold text-white uppercase tracking-wider">
          Target Research Topic / Gap Direction:
        </label>
        <div className="flex flex-col sm:flex-row gap-2 relative" ref={dropdownRef}>
          <div className="flex-1 relative">
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              onFocus={() => {
                setIsDropdownOpen(true);
                fetchAvailableGaps();
              }}
              onClick={() => {
                setIsDropdownOpen(true);
                fetchAvailableGaps();
              }}
              placeholder="Enter research topic or gap..."
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />

            {/* Dropdown displaying actual research gap detection topics */}
            {isDropdownOpen && (
              <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-slate-950 border border-slate-700 rounded-xl shadow-2xl max-h-60 overflow-y-auto">
                {availableGaps.length === 0 ? (
                  <div className="px-4 py-3 text-xs text-slate-400 italic">
                    No research gaps available
                  </div>
                ) : (
                  <div className="py-1">
                    {availableGaps.map((gapItem, idx) => {
                      const itemTitle = extractGapTopic(gapItem) || gapItem.title || 'Research Gap';
                      return (
                        <button
                          key={gapItem.id || idx}
                          type="button"
                          onClick={() => handleSelectGapItem(gapItem)}
                          className="w-full text-left px-4 py-2.5 text-xs text-slate-200 hover:bg-slate-800/90 hover:text-white transition border-b border-slate-800/40 last:border-b-0 flex items-center justify-between gap-2"
                        >
                          <span className="line-clamp-1">{itemTitle}</span>
                          {gapItem.confidence_score !== undefined && (
                            <span className="text-[10px] text-sky-400 shrink-0 font-mono bg-sky-500/10 px-1.5 py-0.5 rounded border border-sky-500/20">
                              {Math.round(gapItem.confidence_score * 100)}%
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs transition shadow-md shadow-sky-500/20 disabled:opacity-50 shrink-0"
          >
            {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            <span>{loading ? 'Synthesizing Roadmap...' : 'Generate Roadmap'}</span>
          </button>
        </div>
      </form>

      {/* Generated Roadmap Content */}
      {guidance && (
        <div className="space-y-6">
          {/* Top Banner: Research Direction */}
          <div className="p-6 rounded-2xl bg-gradient-to-r from-sky-950/50 via-slate-900 to-indigo-950/50 border border-sky-500/30 space-y-2">
            <span className="px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30 text-[10px] font-semibold uppercase">
              Recommended Research Direction
            </span>
            <h2 className="text-xl font-bold text-white">{guidance.research_direction}</h2>
            <p className="text-xs text-slate-300">{guidance.confidence_statement}</p>
          </div>

          {/* Research Questions & Objectives Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Research Questions */}
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
              <h3 className="text-xs font-semibold text-sky-400 uppercase tracking-wider flex items-center gap-2">
                <HelpCircle className="h-4 w-4" />
                <span>Formulated Research Questions</span>
              </h3>
              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                <p className="text-[11px] font-semibold text-indigo-400">Primary Question (RQ1):</p>
                <p className="text-xs text-white font-medium mt-0.5">{guidance.primary_research_question}</p>
              </div>
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-slate-400">Secondary Sub-Questions:</p>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {guidance.secondary_questions?.map((sq, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-sky-400 font-mono">RQ{i+2}:</span>
                      <span>{sq}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Research Objectives */}
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
              <h3 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                <Target className="h-4 w-4" />
                <span>Core Research Objectives</span>
              </h3>
              <ul className="space-y-2 text-xs text-slate-300">
                {guidance.research_objectives?.map((obj, i) => (
                  <li key={i} className="flex items-start gap-2 p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Methodology & Datasets */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Proposed Methodology */}
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
              <h3 className="text-xs font-semibold text-indigo-400 uppercase tracking-wider flex items-center gap-2">
                <Code className="h-4 w-4" />
                <span>Recommended Architectural Pipeline</span>
              </h3>
              <div className="space-y-2 text-xs text-slate-300">
                <p className="leading-relaxed">{guidance.proposed_methodology?.architecture_overview}</p>
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400">Algorithmic Innovation:</span>
                  <p className="text-slate-200">{guidance.proposed_methodology?.algorithmic_innovations}</p>
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-slate-400">Suggested Baseline Comparisons:</span>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {guidance.proposed_methodology?.baseline_models?.map((b, i) => (
                      <span key={i} className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] text-slate-300">
                        {b}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Benchmark Datasets & Metrics */}
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
              <h3 className="text-xs font-semibold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                <Database className="h-4 w-4" />
                <span>Recommended Benchmarks & Metrics</span>
              </h3>
              <div className="space-y-2">
                {guidance.recommended_datasets?.map((ds, i) => (
                  <div key={i} className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-xs space-y-0.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white">{ds.name}</span>
                      <span className="text-[10px] text-indigo-400">{ds.access}</span>
                    </div>
                    <p className="text-[11px] text-slate-400">{ds.description}</p>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-800 flex items-center gap-2 text-xs text-slate-400">
                <BarChart3 className="h-4 w-4 text-emerald-400" />
                <span>Primary Metrics: {guidance.evaluation_metrics_and_baselines?.primary_metrics?.join(', ')}</span>
              </div>
            </div>
          </div>

          {/* Step-by-Step 5-Phase Action Timeline */}
          <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider flex items-center gap-2">
              <Calendar className="h-4 w-4 text-indigo-400" />
              <span>Step-by-Step 5-Phase Implementation Roadmap</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              {guidance.step_by_step_action_plan?.map((step) => (
                <div key={step.step} className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2 flex flex-col justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-xs">
                        {step.step}
                      </span>
                      <span className="text-[10px] text-indigo-400 font-mono font-semibold">{step.timeline}</span>
                    </div>
                    <h4 className="text-xs font-semibold text-white pt-1">{step.phase}</h4>
                    <p className="text-[11px] text-slate-400 leading-relaxed">{step.action}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
