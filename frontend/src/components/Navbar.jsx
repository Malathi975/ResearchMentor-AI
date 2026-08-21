import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  GraduationCap, 
  ShieldCheck, 
  LogOut, 
  FolderKanban, 
  Sparkles,
  Layers,
  Menu,
  X
} from 'lucide-react';

export const Navbar = ({ mobileMenuOpen, setMobileMenuOpen }) => {
  const { user, isAdmin, logout, workspaces, activeWorkspace, selectWorkspace, paperCount } = useAuth();
  const navigate = useNavigate();
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="shrink-0 h-16 w-full border-b border-slate-800 bg-slate-950/80 backdrop-blur-md z-40">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6">
        {/* Brand Logo & Mobile Toggle */}
        <div className="flex items-center gap-2 sm:gap-3">
          {setMobileMenuOpen && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900 transition border border-slate-800"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          )}

          <Link to={isAdmin ? "/admin" : "/dashboard"} className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-sky-400 shadow-md shadow-indigo-500/20 shrink-0">
              <GraduationCap className="h-5 w-5 text-white" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="font-bold text-base tracking-tight text-white flex items-center gap-1.5">
                  ResearchMentor <span className="text-indigo-400 font-extrabold text-xs px-1.5 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20">AI</span>
                </span>
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                  SRS V1.0
                </span>
              </div>
              <span className="text-[11px] text-slate-400 font-normal hidden lg:block leading-none mt-0.5">
                AI Research Assistant for Academic Papers
              </span>
            </div>
          </Link>

          {/* Active Workspace Switcher */}
          {workspaces.length > 0 && (
            <div className="hidden md:flex items-center ml-6 pl-6 border-l border-slate-800">
              <FolderKanban className="h-4 w-4 text-slate-400 mr-2" />
              <select
                value={activeWorkspace?.id || ''}
                onChange={(e) => {
                  const ws = workspaces.find((w) => w.id === parseInt(e.target.value));
                  if (ws) selectWorkspace(ws);
                }}
                className="bg-slate-900 border border-slate-700 text-xs text-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                {workspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name} ({ws.paper_count || 0}/5 Papers)
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Right Action Tools */}
        <div className="flex items-center gap-3 sm:gap-4">
          {/* Paper Limit Counter Pill */}
          <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs">
            <Layers className="h-3.5 w-3.5 text-indigo-400" />
            <span className="text-slate-400">Workspace Papers:</span>
            <span className={`font-semibold ${paperCount >= 5 ? 'text-amber-400' : 'text-emerald-400'}`}>
              {paperCount} / 5
            </span>
          </div>

          {/* Anti-Hallucination Indicator */}
          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/40 border border-emerald-800/40 text-[11px] text-emerald-400">
            <Sparkles className="h-3 w-3" />
            <span>Strict Evidence RAG</span>
          </div>

          {/* Admin Page Link if Admin */}
          {isAdmin && (
            <Link
              to="/admin"
              className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/30 hover:bg-amber-500/20 transition"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Admin Panel</span>
            </Link>
          )}

          {/* User Profile & Logout */}
          <div className="flex items-center gap-3 pl-2 sm:pl-3 border-l border-slate-800 relative">
            <button
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              className="flex items-center gap-2 text-left hover:bg-slate-900/50 p-1.5 rounded-lg transition"
            >
              <div className="hidden md:flex flex-col text-right">
                <span className="text-xs font-medium text-slate-200">{user?.name || 'Researcher'}</span>
                <span className="text-[10px] text-slate-400">{user?.role === 'admin' ? 'Administrator' : 'Researcher'}</span>
              </div>
              <div className="h-8 w-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-bold shadow-md">
                {(user?.name || 'R').charAt(0).toUpperCase()}
              </div>
            </button>
            
            {isProfileOpen && (
              <div className="absolute top-12 right-0 w-64 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl overflow-hidden z-50">
                <div className="p-4 border-b border-slate-800 bg-slate-800/30">
                  <p className="text-sm font-semibold text-white truncate">{user?.name || 'N/A'}</p>
                  <p className="text-xs text-slate-400 truncate">{user?.email || 'N/A'}</p>
                </div>
                <div className="p-3 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Role</span>
                    <span className="text-slate-200 font-medium">{user?.role === 'admin' ? 'Administrator' : 'Researcher'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Account Status</span>
                    <span className="text-emerald-400 font-medium capitalize">{user?.status || 'Active'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Registered Date</span>
                    <span className="text-slate-200">{user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Last Login</span>
                    <span className="text-slate-200">{user?.last_login ? new Date(user.last_login).toLocaleDateString() : 'Just now'}</span>
                  </div>
                </div>
                <div className="p-2 border-t border-slate-800 bg-slate-950/50">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center justify-center gap-2 p-2 rounded-lg text-slate-300 hover:text-red-400 hover:bg-slate-900 transition text-xs font-medium"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
