import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { papersAPI, reviewAPI } from '../api/endpoints';
import { 
  BookOpen, 
  Sparkles, 
  Copy, 
  Check, 
  RefreshCw, 
  AlertCircle,
  FileText
} from 'lucide-react';

export const LiteratureReviewPage = () => {
  const { activeWorkspace } = useAuth();
  const [papers, setPapers] = useState([]);
  const [selectedPaperIds, setSelectedPaperIds] = useState([]);
  const [focusTopic, setFocusTopic] = useState('Attention and Transformer Sequence Modeling');
  const [reviewDraft, setReviewDraft] = useState('');
  const [drafting, setDrafting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchPapers = async () => {
      try {
        const res = await papersAPI.list(activeWorkspace?.id);
        setPapers(res.data);
        if (res.data.length > 0) {
          setSelectedPaperIds(res.data.map((p) => p.id));
        }
      } catch (err) {
        console.error('Failed to load papers:', err);
      }
    };
    fetchPapers();
  }, [activeWorkspace]);

  const handleDraft = async (e) => {
    if (e) e.preventDefault();
    if (selectedPaperIds.length === 0) {
      setError('Please select at least 1 paper from your workspace.');
      return;
    }
    setError('');
    setDrafting(true);

    try {
      const res = await reviewAPI.draft({
        paper_ids: selectedPaperIds,
        workspace_id: activeWorkspace?.id,
        focus_topic: focusTopic
      });
      setReviewDraft(res.data.draft_markdown);
    } catch (err) {
      setError('Failed to generate literature review draft.');
    } finally {
      setDrafting(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(reviewDraft);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
          <BookOpen className="h-6 w-6 text-indigo-400" />
          <span>Literature Review Synthesis Drafter</span>
        </h1>
        <p className="text-xs text-slate-400">
          Synthesizes selected papers into a structured, publication-ready literature review draft with thematic sections and inline citations.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Settings Form */}
      <form onSubmit={handleDraft} className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
        <div>
          <label className="block text-xs font-semibold text-white uppercase tracking-wider mb-1">
            Literature Review Focus Topic:
          </label>
          <input
            type="text"
            value={focusTopic}
            onChange={(e) => setFocusTopic(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <span className="block text-xs font-semibold text-slate-300 mb-2">
            Included Papers in Synthesis ({selectedPaperIds.length} Selected):
          </span>
          <div className="flex flex-wrap gap-2">
            {papers.map((p) => {
              const isSelected = selectedPaperIds.includes(p.id);
              return (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => {
                    if (isSelected) {
                      setSelectedPaperIds(selectedPaperIds.filter((id) => id !== p.id));
                    } else {
                      setSelectedPaperIds([...selectedPaperIds, p.id]);
                    }
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
                    isSelected
                      ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/40'
                      : 'bg-slate-950 text-slate-500 border-slate-800'
                  }`}
                >
                  {p.title.slice(0, 35)}...
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          disabled={drafting || selectedPaperIds.length === 0}
          className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition shadow-md shadow-indigo-500/25 disabled:opacity-50"
        >
          {drafting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          <span>{drafting ? 'Drafting Literature Review...' : 'Generate Literature Review Draft'}</span>
        </button>
      </form>

      {/* Review Markdown Draft Output */}
      {drafting && !reviewDraft && (
        <div className="p-12 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col items-center justify-center space-y-4 shadow-xl text-center">
          <RefreshCw className="h-8 w-8 text-indigo-400 animate-spin" />
          <h3 className="text-sm font-semibold text-slate-300">Synthesizing Literature...</h3>
          <p className="text-xs text-slate-500 max-w-sm">
            Please wait while the AI analyzes the selected papers and constructs a comprehensive thematic review with citations.
          </p>
        </div>
      )}
      
      {reviewDraft && (
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 overflow-hidden shadow-xl space-y-4 p-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <FileText className="h-4 w-4 text-indigo-400" />
              <span>Generated Literature Review Draft (Markdown)</span>
            </h2>
            <button
              onClick={copyToClipboard}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied to Clipboard' : 'Copy Markdown'}</span>
            </button>
          </div>

          <div className="p-6 rounded-xl bg-slate-950/70 border border-slate-800 font-mono text-xs text-slate-300 whitespace-pre-wrap leading-relaxed">
            {reviewDraft}
          </div>
        </div>
      )}
    </div>
  );
};
