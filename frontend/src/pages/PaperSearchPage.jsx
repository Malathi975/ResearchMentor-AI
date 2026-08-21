import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { searchAPI } from '../api/endpoints';
import { 
  Search, 
  ExternalLink, 
  BookmarkPlus, 
  Check, 
  Loader2, 
  AlertCircle, 
  Sparkles, 
  CheckCircle2,
  FileText,
  Layers
} from 'lucide-react';
import { PaperLimitBanner } from '../components/PaperLimitBanner';

export const PaperSearchPage = () => {
  const { activeWorkspace, paperCount, loadWorkspaces } = useAuth();
  const [query, setQuery] = useState('retrieval augmented generation research gaps');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [savingId, setSavingId] = useState(null);
  const [savedPapers, setSavedPapers] = useState({});

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    const trimmedQuery = query.trim();
    
    if (!trimmedQuery) {
      setErrorMsg('Please enter a search keyword.');
      return;
    }

    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);
    setHasSearched(true);

    try {
      const response = await searchAPI.searchArxiv(trimmedQuery, 8);
      const data = response.data || [];
      setResults(data);
      if (data.length === 0) {
        setErrorMsg('No academic papers found for this query.');
      }
    } catch (err) {
      console.error('[PaperSearch] Search request failed:', err);
      setResults([]);
      setErrorMsg('Unable to search academic papers right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToWorkspace = async (paper, index) => {
    const paperKey = paper.arxiv_id || paper.doi || paper.title || index;
    if (savedPapers[paperKey]) return;

    if (paperCount >= 5) {
      setErrorMsg('Workspace limit reached: Maximum 5 papers allowed per workspace. Switch or manage workspaces to add more.');
      return;
    }

    setSavingId(paperKey);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      await searchAPI.importPaper(paper, activeWorkspace?.id);
      setSavedPapers(prev => ({ ...prev, [paperKey]: true }));
      setSuccessMsg(`"${paper.title.slice(0, 50)}..." successfully saved to workspace!`);
      if (loadWorkspaces) {
        await loadWorkspaces();
      }
    } catch (err) {
      console.error('[PaperSearch] Save paper error:', err);
      const msg = err.response?.data?.detail || 'Failed to save paper to workspace. Please try again.';
      setErrorMsg(msg);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Workspace Capacity Info */}
      <PaperLimitBanner currentCount={paperCount} maxLimit={5} />

      {/* Main Search Hero Card */}
      <div className="rounded-2xl bg-gradient-to-b from-slate-900 to-slate-900/90 border border-slate-800 p-6 sm:p-8 shadow-xl relative overflow-hidden">
        {/* Subtle decorative glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        
        <div className="relative z-10 space-y-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[11px] font-semibold tracking-wide uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              ARXIV ACADEMIC PAPER SEARCH
            </span>
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Search Literature & Pre-Prints
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
              Discover relevant research papers, inspect metadata, and import into your workspace.
            </p>
          </div>

          {/* Search Input Bar */}
          <form onSubmit={handleSearch} className="pt-2">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="e.g. retrieval augmented generation research gaps, transformer attention mechanism..."
                  className="w-full pl-11 pr-4 py-3.5 rounded-xl bg-slate-950/80 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition shadow-inner"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 disabled:opacity-60 text-white font-semibold text-sm transition shadow-lg shadow-indigo-600/30 cursor-pointer shrink-0"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Searching...</span>
                  </>
                ) : (
                  <>
                    <Search className="h-4 w-4" />
                    <span>Search</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Notifications / Alerts */}
      {errorMsg && (
        <div className="p-4 rounded-xl border border-red-500/30 bg-red-950/20 text-red-300 text-xs sm:text-sm flex items-start gap-3">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-400 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-950/20 text-emerald-300 text-xs sm:text-sm flex items-start gap-3">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="py-16 flex flex-col items-center justify-center text-center space-y-3 bg-slate-900/30 border border-slate-800 rounded-2xl">
          <Loader2 className="h-8 w-8 text-indigo-400 animate-spin" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-200">Searching academic literature...</p>
            <p className="text-xs text-slate-500">Querying arXiv index & synthesizing paper metadata</p>
          </div>
        </div>
      )}

      {/* Search Results Display */}
      {!loading && hasSearched && results.length > 0 && (
        <div className="space-y-4">
          {/* Results Summary Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
            <h2 className="text-xs sm:text-sm font-bold text-slate-300 tracking-wider uppercase">
              FOUND {results.length} ACADEMIC RESULTS
            </h2>
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <span>Source:</span>
              <span className="font-medium text-slate-300">arXiv / Academic Index</span>
            </div>
          </div>

          {/* Results List */}
          <div className="space-y-4">
            {results.map((paper, index) => {
              const paperKey = paper.arxiv_id || paper.doi || paper.title || index;
              const isSaved = !!savedPapers[paperKey];
              const isSaving = savingId === paperKey;
              const authorsText = Array.isArray(paper.authors) ? paper.authors.join(', ') : paper.authors;

              return (
                <div
                  key={`${paperKey}-${index}`}
                  className="rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700/80 p-5 sm:p-6 transition shadow-lg space-y-4"
                >
                  {/* Top Badges & Save Action */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[11px] font-semibold">
                        {paper.source || 'arXiv'}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 text-[11px] font-medium">
                        Published {paper.year || (paper.published_date ? paper.published_date.slice(0, 4) : 2025)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSaveToWorkspace(paper, index)}
                      disabled={isSaved || isSaving}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition shrink-0 ${
                        isSaved
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 cursor-default'
                          : 'bg-indigo-600/15 hover:bg-indigo-600/25 active:bg-indigo-600/30 text-indigo-300 hover:text-white border border-indigo-500/30 cursor-pointer shadow-sm'
                      }`}
                    >
                      {isSaving ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-400" />
                          <span>Saving...</span>
                        </>
                      ) : isSaved ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          <span>Saved to Workspace</span>
                        </>
                      ) : (
                        <>
                          <BookmarkPlus className="h-3.5 w-3.5 text-indigo-400" />
                          <span>Save to Workspace</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Paper Title */}
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-white tracking-tight leading-snug">
                      {paper.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 font-normal mt-1.5">
                      <span className="text-slate-400">Authors:</span> {authorsText || 'Academic Researcher'}
                    </p>
                  </div>

                  {/* Abstract Box */}
                  <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80 text-xs sm:text-[13px] text-slate-300 leading-relaxed font-normal">
                    <p>{paper.abstract || 'No abstract text available for this paper.'}</p>
                  </div>

                  {/* Bottom Footer: DOI / arXiv ID & Source Link */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-slate-800/60">
                    <div className="text-[11px] text-slate-400 font-mono">
                      {paper.doi ? (
                        <span>DOI: <span className="text-slate-300">{paper.doi}</span></span>
                      ) : paper.arxiv_id ? (
                        <span>arXiv ID: <span className="text-slate-300">{paper.arxiv_id}</span></span>
                      ) : (
                        <span>Index: <span className="text-slate-300">{paper.venue || 'ArXiv Academic'}</span></span>
                      )}
                    </div>

                    {(paper.pdf_url || paper.url) && (
                      <a
                        href={paper.pdf_url || paper.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 font-semibold transition self-start sm:self-auto"
                      >
                        <span>View Source PDF</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Initial Empty Guide (Before First Search) */}
      {!loading && !hasSearched && (
        <div className="rounded-2xl bg-slate-900/30 border border-dashed border-slate-800 p-8 sm:p-12 text-center space-y-4">
          <div className="h-12 w-12 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mx-auto">
            <Search className="h-6 w-6" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h3 className="text-sm font-semibold text-slate-200">Explore Academic Research Literature</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Enter research topics, concepts, or preprint titles above to query the arXiv academic index and import papers into your workspace.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {[
              'retrieval augmented generation research gaps',
              'transformer attention mechanism',
              'large language models',
              'RAG hallucination'
            ].map((suggestedQuery) => (
              <button
                key={suggestedQuery}
                type="button"
                onClick={() => {
                  setQuery(suggestedQuery);
                }}
                className="text-[11px] px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 text-slate-400 hover:text-indigo-300 border border-slate-700 transition"
              >
                {suggestedQuery}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
