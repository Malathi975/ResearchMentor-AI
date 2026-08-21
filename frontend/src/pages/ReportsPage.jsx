import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { reportsAPI } from '../api/endpoints';
import { 
  FileText, 
  Copy, 
  Check, 
  Printer, 
  RefreshCw, 
  Layers, 
  Sparkles, 
  X, 
  Calendar, 
  Users, 
  CheckCircle2, 
  Bookmark, 
  Compass 
} from 'lucide-react';

export const ReportsPage = () => {
  const { activeWorkspace } = useAuth();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [activeModal, setActiveModal] = useState(null); // 'papers' | 'gaps' | null

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await reportsAPI.generate(activeWorkspace?.id);
      setReport(res.data);
    } catch (err) {
      console.error('Failed to generate report:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [activeWorkspace]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setActiveModal(null);
      }
    };
    if (activeModal) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeModal]);

  const copyToClipboard = () => {
    if (report?.report_markdown) {
      navigator.clipboard.writeText(report.report_markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const parseStructuredSummary = (summary) => {
    if (!summary) return {};
    if (typeof summary === 'string') {
      try {
        return JSON.parse(summary);
      } catch {
        return {};
      }
    }
    return summary;
  };

  const parseEvidence = (evidence) => {
    if (!evidence) return [];
    if (typeof evidence === 'string') {
      try {
        return JSON.parse(evidence);
      } catch {
        return [];
      }
    }
    return Array.isArray(evidence) ? evidence : [];
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 print:p-0 print:m-0 print:max-w-none">
      {/* Header - Hidden on Print */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print-hidden">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <FileText className="h-6 w-6 text-indigo-400" />
            <span>Comprehensive Research Dossier & Export</span>
          </h1>
          <p className="text-xs text-slate-400">
            Compile all extracted literature findings, side-by-side comparative matrices, evidence-backed research gaps, mentor guidance, and IEEE/APA citations into an exportable research report.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={copyToClipboard}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition shadow-sm"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied' : 'Copy MD'}</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition shadow-md shadow-indigo-500/20"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      {/* Report Summary Card - Hidden on Print */}
      {report && (
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-wrap items-center gap-6 text-xs text-slate-300 print-hidden">
          <div>
            <span className="text-slate-500">Workspace:</span> <strong className="text-white">{report.workspace_name}</strong>
          </div>
          <button
            type="button"
            onClick={() => setActiveModal('papers')}
            className="flex items-center gap-1 hover:text-white cursor-pointer transition focus:outline-none"
            title="Click to view analyzed paper details"
          >
            <Layers className="h-3.5 w-3.5 text-indigo-400" />
            <span>{report.paper_count} Analyzed Papers</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('gaps')}
            className="flex items-center gap-1 hover:text-white cursor-pointer transition focus:outline-none"
            title="Click to view grounded research gaps"
          >
            <Sparkles className="h-3.5 w-3.5 text-purple-400" />
            <span>{report.gap_count} Grounded Gaps</span>
          </button>
          <div className="text-[11px] text-slate-400 ml-auto">
            Ready for print or PDF export
          </div>
        </div>
      )}

      {/* Report Document Viewer & Printable Dossier */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-indigo-400 text-xs print-hidden">
          <RefreshCw className="h-5 w-5 animate-spin mr-2" />
          <span>Assembling comprehensive research dossier...</span>
        </div>
      ) : report && (
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 shadow-2xl p-6 sm:p-8 space-y-6 print:p-0 print:m-0 print:border-none print:shadow-none print:bg-transparent">
          <div className="printable-dossier p-6 rounded-xl bg-slate-950 font-mono text-xs text-slate-200 whitespace-pre-wrap leading-relaxed border border-slate-800/80 print:p-0 print:m-0 print:border-none print:shadow-none print:bg-white print:text-black print:font-sans print:text-[10pt] print:leading-normal print:overflow-visible">
            {report.report_markdown}
          </div>
        </div>
      )}

      {/* Analyzed Papers Details Modal */}
      {activeModal === 'papers' && report && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-sm print-hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div className="w-full max-w-4xl max-h-[85vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="p-4 sm:px-6 sm:py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                  <Layers className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white tracking-tight">
                    Analyzed Papers
                  </h2>
                  <p className="text-xs text-slate-400">
                    {report.papers?.length || 0} academic paper{report.papers?.length === 1 ? '' : 's'} analyzed in this workspace
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveModal(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
              {(!report.papers || report.papers.length === 0) ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  No analyzed papers found in this workspace.
                </div>
              ) : (
                report.papers.map((paper, idx) => {
                  const summary = parseStructuredSummary(paper.structured_summary);
                  const keyFindings = summary.key_findings
                    ? (Array.isArray(summary.key_findings) ? summary.key_findings : [summary.key_findings])
                    : [];

                  return (
                    <div
                      key={paper.id || idx}
                      className="p-5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-3.5"
                    >
                      {/* Paper Header Meta */}
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                          <span className="px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-300 font-semibold border border-indigo-500/30">
                            Paper {idx + 1}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3 text-slate-500" />
                            {paper.year || 2024}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <FileText className="h-3 w-3 text-slate-500" />
                            {paper.num_pages ? `${paper.num_pages} Pages Extracted` : 'Pages Extracted'}
                          </span>
                        </div>
                        <h3 className="text-sm sm:text-base font-bold text-white">
                          {paper.title}
                        </h3>
                        <p className="text-xs text-slate-300 flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          <span>{paper.authors || 'Academic Author(s)'}</span>
                        </p>
                      </div>

                      {/* Problem Statement */}
                      <div className="p-3.5 rounded-lg bg-slate-900/90 border border-slate-800/70 space-y-1">
                        <h4 className="text-[11px] font-semibold text-indigo-400 uppercase tracking-wider">
                          Problem Statement
                        </h4>
                        <p className="text-xs text-slate-200 leading-relaxed">
                          {summary.problem_statement || summary.problem_addressed || 'No problem statement recorded.'}
                        </p>
                      </div>

                      {/* Methodology */}
                      <div className="p-3.5 rounded-lg bg-slate-900/90 border border-slate-800/70 space-y-1">
                        <h4 className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">
                          Methodology
                        </h4>
                        <p className="text-xs text-slate-200 leading-relaxed">
                          {summary.methodology || summary.core_methodology || 'No methodology summary recorded.'}
                        </p>
                      </div>

                      {/* Key Findings */}
                      <div className="p-3.5 rounded-lg bg-slate-900/90 border border-slate-800/70 space-y-1.5">
                        <h4 className="text-[11px] font-semibold text-amber-400 uppercase tracking-wider">
                          Key Findings
                        </h4>
                        {keyFindings.length > 0 ? (
                          <ul className="space-y-1 text-xs text-slate-300">
                            {keyFindings.map((finding, fIdx) => (
                              <li key={fIdx} className="flex items-start gap-2">
                                <CheckCircle2 className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
                                <span>{finding}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-slate-400 italic">No key findings recorded.</p>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-3.5 sm:px-6 border-t border-slate-800 flex items-center justify-end bg-slate-950/60 shrink-0">
              <button
                onClick={() => setActiveModal(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Grounded Research Gaps Details Modal */}
      {activeModal === 'gaps' && report && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-sm print-hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div className="w-full max-w-4xl max-h-[85vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="p-4 sm:px-6 sm:py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white tracking-tight">
                    Grounded Research Gaps
                  </h2>
                  <p className="text-xs text-slate-400">
                    {report.gaps?.length || 0} evidence-backed research gap{report.gaps?.length === 1 ? '' : 's'} identified across workspace literature
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveModal(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
              {(!report.gaps || report.gaps.length === 0) ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  No grounded research gaps found in this workspace.
                </div>
              ) : (
                report.gaps.map((gap, idx) => {
                  const evidence = parseEvidence(gap.evidence_snippets || gap.evidence_json);
                  const relatedPaperTitles = [
                    ...new Set(
                      evidence
                        .map((e) => e.paper_title || e.paper)
                        .filter(Boolean)
                    ),
                  ];

                  return (
                    <div
                      key={gap.id || idx}
                      className="p-5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-3.5"
                    >
                      {/* Gap Header Meta */}
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[10px] font-semibold uppercase">
                            {gap.gap_type || 'Grounded Research Gap'}
                          </span>
                          {gap.confidence_score !== undefined && (
                            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
                              Evidence Confidence: {Math.round(gap.confidence_score * 100)}% ({gap.confidence_level || 'Grounded'})
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm sm:text-base font-bold text-white">
                          {gap.title}
                        </h3>
                      </div>

                      {/* Gap Description */}
                      <div className="p-3.5 rounded-lg bg-slate-900/90 border border-slate-800/70 space-y-1">
                        <h4 className="text-[11px] font-semibold text-purple-400 uppercase tracking-wider">
                          Gap Description
                        </h4>
                        <p className="text-xs text-slate-200 leading-relaxed">
                          {gap.gap_text || gap.description || 'No description provided.'}
                        </p>
                      </div>

                      {/* Why it is identified as a research gap */}
                      {(gap.why_gap_exists || gap.explanation) && (
                        <div className="p-3.5 rounded-lg bg-slate-900/90 border border-slate-800/70 space-y-1">
                          <h4 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                            Why it is identified as a research gap
                          </h4>
                          <p className="text-xs text-slate-300 leading-relaxed">
                            {gap.why_gap_exists || gap.explanation}
                          </p>
                        </div>
                      )}

                      {/* Related Paper(s) */}
                      {relatedPaperTitles.length > 0 && (
                        <div className="space-y-1">
                          <h4 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                            Related Paper(s)
                          </h4>
                          <div className="flex flex-wrap gap-1.5">
                            {relatedPaperTitles.map((title, pIdx) => (
                              <span
                                key={pIdx}
                                className="px-2.5 py-1 rounded-lg bg-slate-900 text-indigo-300 border border-slate-800 text-xs font-medium"
                              >
                                📄 {title}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Supporting Evidence */}
                      {evidence.length > 0 && (
                        <div className="space-y-2">
                          <h4 className="text-[11px] font-semibold text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                            <Bookmark className="h-3.5 w-3.5" />
                            <span>Supporting Evidence</span>
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            {evidence.map((ev, eIdx) => (
                              <div
                                key={eIdx}
                                className="p-3 rounded-lg bg-slate-900/80 border border-slate-800/80 text-xs space-y-1.5"
                              >
                                <div className="flex items-center justify-between text-[11px] text-indigo-400">
                                  <span className="font-semibold">
                                    Page {ev.page || 'N/A'}{ev.section ? ` • ${ev.section}` : ''}
                                  </span>
                                  {ev.score && (
                                    <span className="text-[10px] text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded">
                                      {Math.round(ev.score * 100)}% match
                                    </span>
                                  )}
                                </div>
                                {ev.paper_title && (
                                  <p className="text-[11px] text-slate-400 line-clamp-1">
                                    📄 {ev.paper_title}
                                  </p>
                                )}
                                <blockquote className="text-slate-300 italic border-l-2 border-indigo-500/50 pl-2 text-[11px] leading-relaxed">
                                  "{ev.quote}"
                                </blockquote>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Research Direction */}
                      {(gap.research_direction || gap.suggested_research_direction) && (
                        <div className="p-3.5 rounded-lg bg-indigo-950/20 border border-indigo-500/20 space-y-1">
                          <h4 className="text-[11px] font-semibold text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                            <Compass className="h-3.5 w-3.5" />
                            <span>Suggested Research Direction</span>
                          </h4>
                          <p className="text-xs text-indigo-200 leading-relaxed">
                            {gap.research_direction || gap.suggested_research_direction}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-3.5 sm:px-6 border-t border-slate-800 flex items-center justify-end bg-slate-950/60 shrink-0">
              <button
                onClick={() => setActiveModal(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition"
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


