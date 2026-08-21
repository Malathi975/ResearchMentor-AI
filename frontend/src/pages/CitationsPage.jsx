import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { papersAPI, citationsAPI } from '../api/endpoints';
import { Quote, Copy, Check, BookOpen, RefreshCw, FileCode } from 'lucide-react';

export const CitationsPage = () => {
  const { activeWorkspace } = useAuth();
  const [searchParams] = useSearchParams();
  const preSelectedPaperId = searchParams.get('paper_id');

  const [papers, setPapers] = useState([]);
  const [selectedPaperId, setSelectedPaperId] = useState(preSelectedPaperId || '');
  const [citations, setCitations] = useState(null);
  const [loading, setLoading] = useState(false);
  const [copiedStyle, setCopiedStyle] = useState('');

  useEffect(() => {
    const fetchPapers = async () => {
      try {
        const res = await papersAPI.list(activeWorkspace?.id);
        setPapers(res.data);
        if (res.data.length > 0 && !selectedPaperId) {
          setSelectedPaperId(res.data[0].id);
        }
      } catch (err) {
        console.error('Failed to load papers:', err);
      }
    };
    fetchPapers();
  }, [activeWorkspace]);

  useEffect(() => {
    if (selectedPaperId) {
      handleGenerateCitation(selectedPaperId);
    }
  }, [selectedPaperId]);

  const handleGenerateCitation = async (paperId) => {
    setLoading(true);
    try {
      const res = await citationsAPI.generate({ paper_id: parseInt(paperId) });
      setCitations(res.data);
    } catch (err) {
      console.error('Failed to generate citations:', err);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text, style) => {
    navigator.clipboard.writeText(text);
    setCopiedStyle(style);
    setTimeout(() => setCopiedStyle(''), 2000);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
          <Quote className="h-6 w-6 text-amber-400" />
          <span>Academic Citation & Reference Formatter</span>
        </h1>
        <p className="text-xs text-slate-400">
          Instantly generate and export standardized citations in IEEE, APA 7th Edition, MLA 9th Edition, and BibTeX format for your research paper bibliography.
        </p>
      </div>

      {/* Select Paper Dropdown */}
      <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
        <label className="block text-xs font-semibold text-white uppercase tracking-wider">
          Select Academic Paper from Workspace:
        </label>
        <select
          value={selectedPaperId}
          onChange={(e) => setSelectedPaperId(e.target.value)}
          className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
        >
          {papers.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title} ({p.year || 2024}) — {p.authors || 'Academic Author'}
            </option>
          ))}
        </select>
      </div>

      {/* Citation Cards Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-16 text-amber-400 text-xs">
          <RefreshCw className="h-5 w-5 animate-spin mr-2" />
          <span>Formatting academic citations...</span>
        </div>
      ) : citations && (
        <div className="grid grid-cols-1 gap-4">
          {/* IEEE Format */}
          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-bold font-mono">
                  IEEE Style
                </span>
                <span className="text-xs text-slate-400">Engineering & Computer Science Standard</span>
              </div>
              <button
                onClick={() => copyToClipboard(citations.ieee, 'ieee')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition"
              >
                {copiedStyle === 'ieee' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedStyle === 'ieee' ? 'Copied' : 'Copy IEEE'}</span>
              </button>
            </div>
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-200 leading-relaxed font-serif">
              {citations.ieee}
            </div>
          </div>

          {/* APA 7th Format */}
          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30 text-xs font-bold font-mono">
                  APA 7th Edition
                </span>
                <span className="text-xs text-slate-400">Social Science & Multidisciplinary Standard</span>
              </div>
              <button
                onClick={() => copyToClipboard(citations.apa, 'apa')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition"
              >
                {copiedStyle === 'apa' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedStyle === 'apa' ? 'Copied' : 'Copy APA'}</span>
              </button>
            </div>
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-200 leading-relaxed font-serif">
              {citations.apa}
            </div>
          </div>

          {/* MLA 9th Format */}
          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 text-xs font-bold font-mono">
                  MLA 9th Edition
                </span>
              </div>
              <button
                onClick={() => copyToClipboard(citations.mla, 'mla')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition"
              >
                {copiedStyle === 'mla' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedStyle === 'mla' ? 'Copied' : 'Copy MLA'}</span>
              </button>
            </div>
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-200 leading-relaxed font-serif">
              {citations.mla}
            </div>
          </div>

          {/* BibTeX Entry */}
          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold font-mono">
                  BibTeX Entry
                </span>
                <span className="text-xs text-slate-400">For LaTeX and Overleaf Documents</span>
              </div>
              <button
                onClick={() => copyToClipboard(citations.bibtex, 'bibtex')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition"
              >
                {copiedStyle === 'bibtex' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedStyle === 'bibtex' ? 'Copied' : 'Copy BibTeX'}</span>
              </button>
            </div>
            <pre className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-emerald-300 font-mono overflow-x-auto">
              {citations.bibtex}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
