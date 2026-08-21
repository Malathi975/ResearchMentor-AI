import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { papersAPI, feedbackAPI } from '../api/endpoints';
import { ConfidenceBadge } from '../components/ConfidenceBadge';
import { EvidenceCard } from '../components/EvidenceCard';
import { 
  FileText, 
  Send, 
  Sparkles, 
  Bookmark, 
  AlertCircle, 
  CheckCircle2, 
  Layers, 
  Calendar, 
  Users, 
  Quote, 
  ArrowLeft,
  Star,
  RefreshCw
} from 'lucide-react';

export const PaperDetailsPage = () => {
  const { id } = useParams();
  const [paper, setPaper] = useState(null);
  const [summary, setSummary] = useState(null);
  const [question, setQuestion] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [loadingPaper, setLoadingPaper] = useState(true);
  const [asking, setAsking] = useState(false);
  const [activeTab, setActiveTab] = useState('summary');
  const [feedbackGiven, setFeedbackGiven] = useState({});

  useEffect(() => {
    const fetchDetails = async () => {
      setLoadingPaper(true);
      try {
        const [paperRes, summaryRes] = await Promise.all([
          papersAPI.get(id),
          papersAPI.getSummary(id)
        ]);
        setPaper(paperRes.data);
        setSummary(summaryRes.data);
      } catch (err) {
        console.error('Failed to load paper details:', err);
      } finally {
        setLoadingPaper(false);
      }
    };
    fetchDetails();
  }, [id]);

  const handleAskQuestion = async (e) => {
    e.preventDefault();
    if (!question.trim() || asking) return;

    const userQ = question.trim();
    setQuestion('');
    setAsking(true);

    try {
      const res = await papersAPI.askQuestion(id, userQ);
      setChatHistory((prev) => [
        ...prev,
        {
          id: Date.now(),
          question: userQ,
          response: res.data
        }
      ]);
    } catch (err) {
      setChatHistory((prev) => [
        ...prev,
        {
          id: Date.now(),
          question: userQ,
          response: {
            answer: 'An error occurred while analyzing the document chunks.',
            confidence_score: 0.1,
            confidence_level: 'Error',
            evidence: [],
            is_grounded: false
          }
        }
      ]);
    } finally {
      setAsking(false);
    }
  };

  const handleRating = async (chatId, rating) => {
    try {
      await feedbackAPI.submit({
        feature_type: 'qa',
        item_id: String(chatId),
        rating,
        comment: `User rated Q&A response ${rating} stars`
      });
      setFeedbackGiven((prev) => ({ ...prev, [chatId]: rating }));
    } catch (err) {
      console.error('Failed to submit rating:', err);
    }
  };

  if (loadingPaper) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] text-indigo-400 text-sm">
        <RefreshCw className="h-5 w-5 animate-spin mr-2" />
        <span>Loading Paper Analysis & Vector Index...</span>
      </div>
    );
  }

  if (!paper) {
    return (
      <div className="p-6 text-center text-slate-400 space-y-3">
        <AlertCircle className="h-8 w-8 mx-auto text-red-400" />
        <p>Paper not found.</p>
        <Link to="/upload" className="text-xs text-indigo-400 underline">Return to Library</Link>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Top Breadcrumb & Actions */}
      <div className="flex items-center justify-between">
        <Link to="/upload" className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition">
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Library</span>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            to={`/citations?paper_id=${paper.id}`}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
          >
            <Quote className="h-3.5 w-3.5 text-indigo-400" />
            <span>Generate Citation</span>
          </Link>
        </div>
      </div>

      {/* Paper Header Banner */}
      <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-semibold">
            {paper.status}
          </span>
          <span className="text-slate-400 flex items-center gap-1">
            <Calendar className="h-3 w-3" /> {paper.year || 2024}
          </span>
          <span className="text-slate-400">• {paper.num_pages || 10} Pages Extracted</span>
          {paper.doi && <span className="text-slate-500 font-mono text-[10px]">• DOI: {paper.doi}</span>}
        </div>

        <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
          {paper.title}
        </h1>

        <p className="text-xs text-slate-300 flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          <span>{paper.authors || 'Academic Author'}</span>
        </p>
      </div>

      {/* Navigation Tabs (Summary vs Grounded Q&A Chat) */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('summary')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition ${
            activeTab === 'summary' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <FileText className="h-4 w-4" />
          <span>Structured Academic Summary</span>
        </button>

        <button
          onClick={() => setActiveTab('qa')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition ${
            activeTab === 'qa' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <Sparkles className="h-4 w-4" />
          <span>Grounded Paper Q&A Chat</span>
        </button>
      </div>

      {/* Tab 1: Structured Summary Breakdown */}
      {activeTab === 'summary' && summary && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            {/* Problem & Objective */}
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
              <h3 className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">Problem Statement</h3>
              <p className="text-xs text-slate-200 leading-relaxed">{summary.problem_statement}</p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
              <h3 className="text-xs font-semibold text-sky-400 uppercase tracking-wider">Research Objective</h3>
              <p className="text-xs text-slate-200 leading-relaxed">{summary.research_objective}</p>
            </div>

            {/* Methodology & Datasets */}
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
              <h3 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">Core Methodology</h3>
              <p className="text-xs text-slate-200 leading-relaxed">{summary.methodology}</p>
              <div className="mt-2 pt-2 border-t border-slate-800">
                <span className="text-[11px] font-semibold text-slate-400">Evaluated Datasets & Benchmarks:</span>
                <p className="text-xs text-slate-300 mt-0.5">{summary.dataset_and_benchmarks}</p>
              </div>
            </div>

            {/* Key Findings */}
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
              <h3 className="text-xs font-semibold text-amber-400 uppercase tracking-wider">Key Findings & Results</h3>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {summary.key_findings?.map((f, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Conclusion */}
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Conclusion</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{summary.conclusion}</p>
            </div>
          </div>

          {/* Right Sidebar: Declared Limitations & Future Directions */}
          <div className="space-y-4">
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-amber-500/20 space-y-3">
              <div className="flex items-center gap-2 text-amber-400">
                <AlertCircle className="h-4 w-4" />
                <h3 className="text-xs font-semibold uppercase tracking-wider">Declared Limitations</h3>
              </div>
              <p className="text-[11px] text-slate-400">
                Explicit constraints stated by the authors in the paper:
              </p>
              <ul className="space-y-2 text-xs text-slate-300">
                {summary.limitations?.map((l, i) => (
                  <li key={i} className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
                    {l}
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/80 border border-indigo-500/20 space-y-3">
              <div className="flex items-center gap-2 text-indigo-400">
                <Bookmark className="h-4 w-4" />
                <h3 className="text-xs font-semibold uppercase tracking-wider">Future Work Directions</h3>
              </div>
              <ul className="space-y-2 text-xs text-slate-300">
                {summary.future_work?.map((fw, i) => (
                  <li key={i} className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
                    {fw}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Strict Grounded RAG Q&A Chat */}
      {activeTab === 'qa' && (
        <div className="space-y-6">
          {/* Anti-Hallucination Notice */}
          <div className="p-3.5 rounded-xl bg-emerald-950/30 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
            <Sparkles className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              <strong>Strict Grounding Active:</strong> Answers are constructed strictly from retrieved page chunks. If the paper doesn't contain the information, the system will explicitly indicate it is unavailable rather than hallucinating.
            </span>
          </div>

          {/* Chat Messages */}
          <div className="space-y-4">
            {chatHistory.length === 0 ? (
              <div className="text-center py-12 rounded-2xl bg-slate-900/40 border border-dashed border-slate-800 space-y-3">
                <Sparkles className="h-8 w-8 text-indigo-400 mx-auto" />
                <h3 className="text-sm font-semibold text-white">Ask anything about this research paper</h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Try asking: "What benchmark datasets were evaluated?", "What were the primary baseline comparisons?", or "What are the computational limitations?"
                </p>
              </div>
            ) : (
              chatHistory.map((item) => (
                <div key={item.id} className="space-y-3 p-5 rounded-2xl bg-slate-900/80 border border-slate-800">
                  {/* User Question */}
                  <div className="flex items-start gap-2 text-xs font-semibold text-white">
                    <span className="px-2 py-0.5 rounded bg-indigo-600 text-white text-[10px]">YOU</span>
                    <span>{item.question}</span>
                  </div>

                  {/* Grounded Answer */}
                  <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <ConfidenceBadge
                        score={item.response.confidence_score}
                        level={item.response.confidence_level}
                      />
                      {item.response.is_grounded && (
                        <span className="text-[10px] text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" /> Grounded in PDF
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
                      {item.response.answer}
                    </p>

                    {/* Supporting Evidence Excerpts */}
                    {item.response.evidence && item.response.evidence.length > 0 && (
                      <div className="pt-3 border-t border-slate-800/80 space-y-2">
                        <p className="text-[11px] font-semibold text-slate-400">Supporting Page Quotes:</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {item.response.evidence.map((ev, i) => (
                            <EvidenceCard
                              key={i}
                              page={ev.page}
                              section={ev.section}
                              quote={ev.quote}
                              score={ev.score}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    {/* User Rating Controls */}
                    <div className="flex items-center justify-between pt-2 border-t border-slate-900 text-[11px] text-slate-500">
                      <span>Rate answer accuracy:</span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            onClick={() => handleRating(item.id, star)}
                            className="p-1 hover:text-amber-400 transition"
                          >
                            <Star
                              className={`h-3.5 w-3.5 ${
                                feedbackGiven[item.id] >= star
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-600'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Ask Input Form */}
          <form onSubmit={handleAskQuestion} className="flex gap-2 sticky bottom-4">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask a grounded question about this paper (e.g. What dataset was used?)..."
              className="flex-1 px-4 py-3 rounded-2xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-xl"
            />
            <button
              type="submit"
              disabled={asking || !question.trim()}
              className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition shadow-md shadow-indigo-500/25 disabled:opacity-50 shrink-0"
            >
              {asking ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              <span>Ask RAG</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
