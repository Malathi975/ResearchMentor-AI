import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Search,
  UploadCloud,
  Layers,
  Sparkles,
  Compass,
  BookOpen,
  Quote,
  FolderKanban,
  FileText,
  ShieldCheck,
  ArrowRight,
  Users,
  Database,
  Activity,
  Settings,
  LogOut,
  UserCheck,
  BarChart3
} from 'lucide-react';

export const Sidebar = ({ mobileMenuOpen, setMobileMenuOpen }) => {
  const { user, isAdmin, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const searchParams = new URLSearchParams(location.search);
  const currentTab = searchParams.get('tab') || 'overview';

  const userNavItems = [
    { to: '/dashboard', label: 'Research Dashboard', icon: LayoutDashboard },
    { to: '/search', label: 'Paper Search (arXiv)', icon: Search },
    { to: '/upload', label: 'Upload PDF Paper & Q&A', icon: UploadCloud },
    { to: '/comparison', label: 'Multi-Paper Matrix', icon: Layers },
    { to: '/gaps', label: 'Research Gap Detection', icon: Sparkles },
    { to: '/guidance', label: 'AI Research Mentor', icon: Compass },
    { to: '/literature-review', label: 'Literature Review', icon: BookOpen },
    { to: '/citations', label: 'Citations (IEEE/APA)', icon: Quote },
    { to: '/workspaces', label: 'Workspace & History', icon: FolderKanban },
    { to: '/reports', label: 'Reports & Feedback', icon: FileText },
  ];

  const adminNavItems = [
    { to: '/admin', tab: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
    { to: '/admin?tab=users', tab: 'users', label: 'User Accounts', icon: Users },
    { to: '/admin?tab=papers', tab: 'papers', label: 'Research Papers', icon: FileText },
    { to: '/admin?tab=queries', tab: 'queries', label: 'Search Activity', icon: Activity },
    { to: '/admin?tab=stats', tab: 'stats', label: 'System Statistics', icon: BarChart3 },
    { to: '/admin?tab=profile', tab: 'profile', label: 'Admin Profile', icon: UserCheck },
    { to: '/admin?tab=config', tab: 'config', label: 'System Settings', icon: Settings },
  ];

  const handleNavClick = () => {
    if (setMobileMenuOpen) {
      setMobileMenuOpen(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const renderContent = () => (
    <>
      <div className="p-4 space-y-5 flex-1 overflow-y-auto custom-scrollbar">
        {!isAdmin ? (
          <div>
            <p className="px-3 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              CORE WORKFLOWS
            </p>
            <nav className="mt-2.5 space-y-1">
              {userNavItems.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={`${item.to}-${item.label}-${idx}`}
                    to={item.to}
                    onClick={handleNavClick}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                        isActive
                          ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 shadow-sm shadow-indigo-500/10 font-semibold'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/80 border border-transparent'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        ) : (
          /* Administration Navigation */
          <div>
            <div className="px-3 py-1 flex items-center justify-between">
              <p className="text-[11px] font-bold tracking-wider text-amber-400 uppercase">
                ADMIN CONSOLE
              </p>
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono border border-amber-500/30">
                ROLE: ADMIN
              </span>
            </div>
            <nav className="mt-2.5 space-y-1">
              {adminNavItems.map((item, idx) => {
                const Icon = item.icon;
                const isTabActive = location.pathname === '/admin' && currentTab === item.tab;
                return (
                  <NavLink
                    key={`${item.to}-${item.label}-${idx}`}
                    to={item.to}
                    onClick={handleNavClick}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                      isTabActive
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm shadow-amber-500/10 font-semibold'
                        : 'text-slate-400 hover:text-amber-200 hover:bg-slate-900/80 border border-transparent'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${isTabActive ? 'text-amber-400' : 'text-slate-400'}`} />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        )}
      </div>

      {/* Bottom Panel */}
      <div className="p-4 border-t border-slate-900 shrink-0 space-y-3">
        {!isAdmin ? (
          <div className="rounded-xl p-3.5 bg-slate-900/70 border border-slate-800 text-[11px] text-slate-400 space-y-2">
            <div className="flex items-center justify-between text-slate-200 font-semibold">
              <span>Research Journey</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono">
                v1.0
              </span>
            </div>
            <p className="text-[11px] text-indigo-300 font-medium flex items-center gap-1.5">
              <span>Papers</span>
              <ArrowRight className="h-3 w-3 text-slate-500" />
              <span>Gaps</span>
              <ArrowRight className="h-3 w-3 text-slate-500" />
              <span>Mentorship</span>
            </p>
            <p className="text-[10px] text-slate-500">Max 5 papers per workspace to maintain strict evidence density.</p>
          </div>
        ) : (
          <div className="rounded-xl p-3 bg-amber-950/20 border border-amber-500/20 text-[11px] text-slate-300 space-y-2">
            <div className="flex items-center gap-2 text-amber-300 font-medium">
              <ShieldCheck className="h-4 w-4 text-amber-400" />
              <span>Super Administrator</span>
            </div>
            <p className="text-[10px] text-slate-400 truncate">
              {user?.email || 'malathimalu@admin.com'}
            </p>
          </div>
        )}

        {/* Global Logout Button */}
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-slate-900/80 hover:bg-red-500/10 hover:text-red-400 text-slate-400 border border-slate-800 hover:border-red-500/30 text-xs font-medium transition cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Logout Session</span>
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="w-64 border-r border-slate-800/80 bg-slate-950 flex flex-col justify-between shrink-0 h-full overflow-y-auto hidden md:flex select-none">
        {renderContent()}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileMenuOpen?.(false)}
          />

          {/* Drawer Panel */}
          <aside className="relative w-64 max-w-[80vw] bg-slate-950 border-r border-slate-800 flex flex-col justify-between h-full overflow-y-auto shadow-2xl z-10">
            {renderContent()}
          </aside>
        </div>
      )}
    </>
  );
};

export default Sidebar;


