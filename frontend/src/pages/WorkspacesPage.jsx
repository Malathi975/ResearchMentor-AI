import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { workspacesAPI } from '../api/endpoints';
import { 
  FolderKanban, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Layers, 
  AlertCircle,
  FileText
} from 'lucide-react';

export const WorkspacesPage = () => {
  const { workspaces, activeWorkspace, selectWorkspace, loadWorkspaces } = useAuth();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);
  const [showModal, setShowModal] = useState(false);

  const handleCreateWorkspace = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    try {
      await workspacesAPI.create({ name: name.trim(), description: description.trim() });
      setName('');
      setDescription('');
      setShowModal(false);
      await loadWorkspaces();
    } catch (err) {
      alert('Failed to create workspace');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteWorkspace = async (id, wsName) => {
    if (workspaces.length <= 1) {
      alert('You must have at least one active workspace.');
      return;
    }
    if (!window.confirm(`Delete workspace "${wsName}" and all associated papers?`)) return;
    try {
      await workspacesAPI.delete(id);
      await loadWorkspaces();
    } catch (err) {
      alert('Failed to delete workspace');
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <FolderKanban className="h-6 w-6 text-indigo-400" />
            <span>Research Workspaces & Quotas</span>
          </h1>
          <p className="text-xs text-slate-400">
            Organize independent research topics, thesis chapters, and literature benchmarks. Each workspace maintains an isolated vector store for up to 5 papers.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition shadow-md shadow-indigo-500/20 shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>New Research Workspace</span>
        </button>
      </div>

      {/* Workspaces Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {workspaces.map((ws) => {
          const isActive = activeWorkspace?.id === ws.id;
          const count = ws.paper_count || 0;
          return (
            <div
              key={ws.id}
              className={`p-6 rounded-2xl border transition-all flex flex-col justify-between space-y-4 shadow-lg ${
                isActive
                  ? 'bg-slate-900/90 border-indigo-500/50 shadow-indigo-500/5 ring-1 ring-indigo-500/30'
                  : 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                    isActive ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' : 'bg-slate-800 text-slate-400'
                  }`}>
                    {isActive ? 'Active Workspace' : 'Workspace'}
                  </span>
                  <div className="flex items-center gap-1 text-xs">
                    <Layers className="h-3.5 w-3.5 text-indigo-400" />
                    <span className={`font-semibold ${count >= 5 ? 'text-amber-400' : 'text-slate-300'}`}>
                      {count} / 5 Papers
                    </span>
                  </div>
                </div>

                <h3 className="text-base font-bold text-white">{ws.name}</h3>
                <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                  {ws.description || 'No description provided.'}
                </p>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-800/80">
                {isActive ? (
                  <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Currently Active
                  </span>
                ) : (
                  <button
                    onClick={() => selectWorkspace(ws)}
                    className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition"
                  >
                    Switch to Workspace →
                  </button>
                )}

                {workspaces.length > 1 && (
                  <button
                    onClick={() => handleDeleteWorkspace(ws.id, ws.name)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition"
                    title="Delete Workspace"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* New Workspace Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-md p-6 rounded-2xl glass-panel-glow space-y-4">
            <h3 className="text-base font-bold text-white">Create New Research Workspace</h3>
            <form onSubmit={handleCreateWorkspace} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Workspace Title</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Healthcare NLP & Clinical Benchmarks"
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Research Scope Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Focus areas, key objectives, and domain..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-white transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition disabled:opacity-50"
                >
                  {creating ? 'Creating...' : 'Create Workspace'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
