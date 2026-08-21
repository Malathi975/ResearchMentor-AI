import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { papersAPI } from '../api/endpoints';
import { PaperLimitBanner } from '../components/PaperLimitBanner';
import { 
  UploadCloud, 
  FileText, 
  Trash2, 
  Eye, 
  CheckCircle2, 
  AlertTriangle, 
  RefreshCw,
  File,
  Layers
} from 'lucide-react';

export const UploadPapersPage = () => {
  const { activeWorkspace, updatePaperCount } = useAuth();
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const fileInputRef = useRef(null);

  const fetchPapers = async () => {
    setLoading(true);
    try {
      const res = await papersAPI.list(activeWorkspace?.id);
      setPapers(res.data);
      updatePaperCount(res.data.length);
    } catch (err) {
      console.error('Failed to load papers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPapers();
  }, [activeWorkspace]);

  const handleFileUpload = async (file) => {
    if (!file) return;
    if (papers.length >= 5) {
      setMsg({
        type: 'error',
        text: 'Maximum 5 papers limit reached for this workspace. Please remove a paper or create a new workspace.'
      });
      return;
    }
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setMsg({ type: 'error', text: 'Only PDF research paper files are supported.' });
      return;
    }

    setUploading(true);
    setMsg({ type: '', text: '' });

    const formData = new FormData();
    formData.append('file', file);
    if (activeWorkspace?.id) {
      formData.append('workspace_id', activeWorkspace.id);
    }

    try {
      const res = await papersAPI.upload(formData);
      setMsg({ type: 'success', text: `"${res.data.title}" processed, chunked, and indexed successfully with PyMuPDF!` });
      fetchPapers();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.detail || 'Failed to process PDF file.' });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeletePaper = async (id, title) => {
    if (!window.confirm(`Delete paper "${title}" and remove its vector index?`)) return;
    try {
      await papersAPI.delete(id);
      setMsg({ type: 'success', text: `Paper "${title}" deleted.` });
      fetchPapers();
    } catch (err) {
      setMsg({ type: 'error', text: 'Failed to delete paper.' });
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
          <UploadCloud className="h-6 w-6 text-indigo-400" />
          <span>Research Paper Upload & Library</span>
        </h1>
        <p className="text-xs text-slate-400">
          Upload PDF academic papers. PyMuPDF extracts text, maps sections, generates embeddings, and creates structured summaries.
        </p>
      </div>

      <PaperLimitBanner 
        currentCount={papers.length} 
        maxLimit={5} 
        onAddNewClick={() => fileInputRef.current?.click()} 
      />

      {msg.text && (
        <div className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
          msg.type === 'error' 
            ? 'bg-red-500/10 border-red-500/30 text-red-400' 
            : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
        }`}>
          {msg.type === 'error' ? <AlertTriangle className="h-4 w-4 shrink-0" /> : <CheckCircle2 className="h-4 w-4 shrink-0" />}
          <span>{msg.text}</span>
        </div>
      )}

      {/* PDF Dropzone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFileUpload(e.dataTransfer.files[0]);
          }
        }}
        onClick={() => {
          if (papers.length < 5 && !uploading) fileInputRef.current?.click();
        }}
        className={`p-10 rounded-2xl border-2 border-dashed text-center transition-all cursor-pointer ${
          dragOver 
            ? 'border-indigo-500 bg-indigo-950/20' 
            : papers.length >= 5
              ? 'border-slate-800 bg-slate-950/40 opacity-60 cursor-not-allowed'
              : 'border-slate-800 hover:border-indigo-500/50 bg-slate-900/40 hover:bg-slate-900/60'
        }`}
      >
        <input
          type="file"
          ref={fileInputRef}
          accept=".pdf"
          disabled={papers.length >= 5 || uploading}
          onChange={(e) => {
            if (e.target.files && e.target.files[0]) {
              handleFileUpload(e.target.files[0]);
            }
          }}
          className="hidden"
        />

        {uploading ? (
          <div className="flex flex-col items-center gap-3">
            <RefreshCw className="h-10 w-10 text-indigo-400 animate-spin" />
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-white">Extracting & Vectorizing Document...</h3>
              <p className="text-xs text-slate-400">PyMuPDF page parsing and RAG embedding generation in progress</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <div className="p-4 rounded-2xl bg-indigo-500/10 text-indigo-400">
              <UploadCloud className="h-8 w-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-white">
                {papers.length >= 5 
                  ? 'Workspace Full (5/5 Papers Uploaded)' 
                  : 'Click or Drag & Drop PDF Paper Here'}
              </h3>
              <p className="text-xs text-slate-400">
                Supports academic PDF documents up to 50MB. Max 5 papers per workspace.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Uploaded Papers Table */}
      <div className="rounded-2xl bg-slate-900/80 border border-slate-800 overflow-hidden shadow-lg space-y-4 p-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <Layers className="h-4 w-4 text-indigo-400" />
            <span>Uploaded Papers in Current Workspace ({papers.length}/5)</span>
          </h2>
          <span className="text-xs text-slate-400 font-mono">Status: Vector Synced</span>
        </div>

        {papers.length === 0 ? (
          <div className="text-center py-10 text-slate-500 text-xs">
            No papers in this workspace yet. Upload a PDF or import from Academic Search.
          </div>
        ) : (
          <div className="space-y-3">
            {papers.map((p) => (
              <div
                key={p.id}
                className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-slate-700 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-indigo-400 shrink-0">
                    <File className="h-5 w-5" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-xs font-semibold text-white line-clamp-1">{p.title}</h3>
                    <p className="text-[11px] text-slate-400">{p.authors || 'Academic Author'}</p>
                    <div className="flex items-center gap-3 text-[10px] text-slate-500">
                      <span>Pages: {p.num_pages || 10}</span>
                      <span>• Year: {p.year || 2024}</span>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-950/40 text-emerald-400 border border-emerald-800/40">
                        {p.status}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  <Link
                    to={`/papers/${p.id}`}
                    className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition shadow-sm"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Summary & Q&A</span>
                  </Link>
                  <button
                    onClick={() => handleDeletePaper(p.id, p.title)}
                    className="p-2 rounded-xl text-slate-500 hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition"
                    title="Delete Paper"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
