import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { adminAPI } from '../api/endpoints';
import { 
  ShieldCheck, 
  Users, 
  FileText, 
  Database, 
  Sparkles, 
  Layers, 
  MessageSquare, 
  Settings, 
  Trash2, 
  CheckCircle2, 
  AlertCircle,
  Activity,
  Star,
  RefreshCw,
  LayoutDashboard,
  BarChart3,
  UserCheck,
  LogOut,
  Search,
  BookOpen,
  HardDrive,
  Cpu,
  Clock,
  ExternalLink
} from 'lucide-react';

export const AdminDashboardPage = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const searchParams = new URLSearchParams(location.search);
  const tabFromUrl = searchParams.get('tab') || 'overview';

  const [activeTab, setActiveTab] = useState(tabFromUrl);
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [papers, setPapers] = useState([]);
  const [queries, setQueries] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState('');

  // Keep state in sync with URL tab parameter from sidebar
  useEffect(() => {
    const tab = searchParams.get('tab') || 'overview';
    setActiveTab(tab);
  }, [location.search]);

  const handleTabChange = (tabKey) => {
    setActiveTab(tabKey);
    navigate(tabKey === 'overview' ? '/admin' : `/admin?tab=${tabKey}`, { replace: true });
  };

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, papersRes, queriesRes, fbRes, configRes] = await Promise.all([
        adminAPI.getStats().catch(() => ({ data: null })),
        adminAPI.getUsers().catch(() => ({ data: [] })),
        adminAPI.getPapers().catch(() => ({ data: [] })),
        adminAPI.getQueries().catch(() => ({ data: [] })),
        adminAPI.getFeedback().catch(() => ({ data: [] })),
        adminAPI.getConfig().catch(() => ({ data: null })),
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data || []);
      setPapers(papersRes.data || []);
      setQueries(queriesRes.data || []);
      setFeedback(fbRes.data || []);
      setConfig(configRes.data);
    } catch (err) {
      console.error('Failed to load admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleToggleAdmin = async (userId, currentIsAdmin) => {
    try {
      await adminAPI.updateUserRole(userId, { is_admin: !currentIsAdmin });
      setActionMsg(`Updated user #${userId} privileges successfully.`);
      fetchAdminData();
      setTimeout(() => setActionMsg(''), 4000);
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update user role');
    }
  };

  const handleDeleteUser = async (userId, userName) => {
    if (!window.confirm(`Are you sure you want to delete user "${userName}"? This will remove all their papers and research workspaces.`)) return;
    try {
      await adminAPI.deleteUser(userId);
      setActionMsg(`User "${userName}" deleted.`);
      fetchAdminData();
      setTimeout(() => setActionMsg(''), 4000);
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to delete user');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const formatBytes = (bytes, decimals = 2) => {
    if (!bytes || bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="flex items-center gap-3 text-indigo-400 text-sm">
          <RefreshCw className="h-5 w-5 animate-spin" />
          <span>Loading Administrative Dashboard...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-amber-950/40 via-slate-900 to-indigo-950/40 border border-amber-500/30">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-300">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
                System Administration Panel
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  Role: Admin
                </span>
              </h1>
            </div>
          </div>
          <p className="text-xs text-slate-300">
            Global monitoring of users, academic papers, research search activity, system storage, and RBAC governance.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchAdminData}
            className="flex items-center gap-2 text-xs font-semibold px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-xs font-semibold px-3.5 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/30 transition cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {actionMsg && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{actionMsg}</span>
        </div>
      )}

      {/* Tabs Bar */}
      <div className="flex items-center gap-1.5 border-b border-slate-800 pb-2 overflow-x-auto custom-scrollbar">
        <button
          onClick={() => handleTabChange('overview')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
            activeTab === 'overview' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm' : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <LayoutDashboard className="h-3.5 w-3.5" />
          <span>1. Dashboard Overview</span>
        </button>

        <button
          onClick={() => handleTabChange('users')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
            activeTab === 'users' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm' : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          <span>2. Users ({users.length})</span>
        </button>

        <button
          onClick={() => handleTabChange('papers')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
            activeTab === 'papers' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm' : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <FileText className="h-3.5 w-3.5" />
          <span>3. Research Papers ({papers.length || stats?.total_papers || 0})</span>
        </button>

        <button
          onClick={() => handleTabChange('queries')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
            activeTab === 'queries' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm' : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <Activity className="h-3.5 w-3.5" />
          <span>4. Search Activity ({queries.length || stats?.total_queries || 0})</span>
        </button>

        <button
          onClick={() => handleTabChange('stats')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
            activeTab === 'stats' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm' : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <BarChart3 className="h-3.5 w-3.5" />
          <span>5. System Statistics</span>
        </button>

        <button
          onClick={() => handleTabChange('profile')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
            activeTab === 'profile' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm' : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <UserCheck className="h-3.5 w-3.5" />
          <span>6. Admin Profile</span>
        </button>

        <button
          onClick={() => handleTabChange('config')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
            activeTab === 'config' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm' : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <Settings className="h-3.5 w-3.5" />
          <span>System Settings</span>
        </button>
      </div>

      {/* SECTION 1: DASHBOARD OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Key Metric Overview Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs">Total Users</span>
                <Users className="h-4 w-4 text-indigo-400" />
              </div>
              <p className="text-2xl font-bold text-white">{stats?.total_users || users.length || 0}</p>
              <span className="text-[10px] text-amber-400 font-medium">{stats?.total_admins || 1} Admins Active</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs">Research Papers</span>
                <FileText className="h-4 w-4 text-sky-400" />
              </div>
              <p className="text-2xl font-bold text-white">{stats?.total_papers || papers.length || 0}</p>
              <span className="text-[10px] text-slate-500">Processed across workspaces</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs">Vector Chunks</span>
                <Database className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="text-2xl font-bold text-white">{stats?.total_chunks || 0}</p>
              <span className="text-[10px] text-emerald-400 font-medium">Cosine / TF-IDF Vectorized</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs">Search & Q&A Queries</span>
                <Activity className="h-4 w-4 text-purple-400" />
              </div>
              <p className="text-2xl font-bold text-white">{stats?.total_queries || queries.length || 0}</p>
              <span className="text-[10px] text-purple-300 font-medium">{stats?.total_gaps_detected || 0} Gaps Detected</span>
            </div>
          </div>

          {/* Quick Activity Overview Panels */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Users */}
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Users className="h-4 w-4 text-indigo-400" />
                  <span>Recent User Accounts</span>
                </h3>
                <button
                  onClick={() => handleTabChange('users')}
                  className="text-xs text-indigo-400 hover:text-indigo-300 transition"
                >
                  View all ({users.length}) &rarr;
                </button>
              </div>
              <div className="space-y-2">
                {users.slice(0, 4).map((u) => (
                  <div key={u.id} className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="h-8 w-8 rounded-full bg-slate-800 flex items-center justify-center text-xs font-bold text-indigo-400">
                        {u.name?.charAt(0) || 'U'}
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-white">{u.name}</p>
                        <p className="text-[11px] text-slate-400 font-mono">{u.email}</p>
                      </div>
                    </div>
                    <div>
                      {u.is_admin ? (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-semibold">
                          Admin
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700 text-[10px]">
                          Researcher
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* System Health Summary */}
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <span>System Health & Anti-Hallucination Status</span>
              </h3>
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                  <span className="text-slate-400">Vector Indexing Pipeline</span>
                  <span className="text-emerald-400 font-medium">{stats?.faiss_index_status || 'Healthy'}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                  <span className="text-slate-400">LLM Grounding Mode</span>
                  <span className="text-indigo-300 font-medium">{stats?.llm_status || 'Active (Anti-Hallucination)'}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                  <span className="text-slate-400">Storage Used</span>
                  <span className="text-slate-200 font-mono">{formatBytes(stats?.storage_used_bytes || 0)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: USERS */}
      {activeTab === 'users' && (
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 overflow-hidden shadow-lg">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Registered Researchers & Admin Accounts</h3>
            <span className="text-xs text-slate-400">{users.length} Total Users</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 uppercase text-[10px]">
                <tr>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Academic Role</th>
                  <th className="py-3 px-4">Admin Status</th>
                  <th className="py-3 px-4">Registered Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3.5 px-4 font-semibold text-white flex items-center gap-2">
                      <div className="h-7 w-7 rounded-full bg-slate-800 flex items-center justify-center font-bold text-indigo-400">
                        {u.name?.charAt(0) || 'U'}
                      </div>
                      <span>{u.name}</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 font-mono text-[11px]">{u.email}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 text-[10px]">
                        {u.role || 'Researcher'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      {u.is_admin ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-semibold text-[10px]">
                          <ShieldCheck className="h-3 w-3" /> Admin
                        </span>
                      ) : (
                        <span className="text-slate-500 text-[11px]">Standard User</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                      {u.created_at ? new Date(u.created_at).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <button
                        onClick={() => handleToggleAdmin(u.id, u.is_admin)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                          u.is_admin
                            ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                            : 'bg-amber-500/10 border-amber-500/30 text-amber-300 hover:bg-amber-500/20'
                        }`}
                      >
                        {u.is_admin ? 'Demote to User' : 'Promote to Admin'}
                      </button>
                      <button
                        onClick={() => handleDeleteUser(u.id, u.name)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                        title="Delete User"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECTION 3: RESEARCH PAPERS */}
      {activeTab === 'papers' && (
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 overflow-hidden shadow-lg">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">All Indexed Academic Research Papers</h3>
            <span className="text-xs text-slate-400">{papers.length} Papers Total</span>
          </div>

          {papers.length === 0 ? (
            <div className="p-12 text-center text-slate-500 text-xs">
              No research papers indexed across workspaces yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Paper Title</th>
                    <th className="py-3 px-4">Authors / Year</th>
                    <th className="py-3 px-4">Owner Scholar</th>
                    <th className="py-3 px-4">Workspace</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Pages / Size</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {papers.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-800/40 transition">
                      <td className="py-3.5 px-4 font-semibold text-white max-w-xs truncate">
                        {p.title}
                      </td>
                      <td className="py-3.5 px-4 text-slate-400 max-w-xs truncate">
                        {p.authors || 'Unknown'} ({p.year || 'N/A'})
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="text-slate-300 font-medium">{p.owner_name}</span>
                        <p className="text-[10px] text-slate-500 font-mono">{p.owner_email}</p>
                      </td>
                      <td className="py-3.5 px-4 text-slate-400">
                        {p.workspace_name || 'Main Project'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-medium">
                          {p.status || 'Processed'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-400 text-[11px] font-mono">
                        {p.num_pages || 0} pages | {formatBytes(p.file_size_bytes)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SECTION 4: SEARCH ACTIVITY */}
      {activeTab === 'queries' && (
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 overflow-hidden shadow-lg p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Recent Scholar Search Queries & Q&A Operations</h3>
            <span className="text-xs text-slate-400">{queries.length} Logged Activities</span>
          </div>

          {queries.length === 0 ? (
            <div className="text-center py-10 text-slate-500 text-xs">
              No recent search queries or Q&A transactions logged yet.
            </div>
          ) : (
            <div className="space-y-3">
              {queries.map((q) => (
                <div key={q.id} className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-indigo-300">{q.user_name || q.user_email}</span>
                      <span className="text-[11px] text-slate-500">&bull; on {q.paper_title || 'General Corpus'}</span>
                    </div>
                    <span className="text-[10px] text-slate-500">
                      {q.created_at ? new Date(q.created_at).toLocaleString() : 'Recent'}
                    </span>
                  </div>
                  <p className="text-xs text-white font-medium">Q: {q.question}</p>
                  <p className="text-xs text-slate-300 bg-slate-900/70 p-2.5 rounded-lg border border-slate-800/80 leading-relaxed">
                    A: {q.answer?.slice(0, 300)}{q.answer?.length > 300 ? '...' : ''}
                  </p>
                  <div className="flex items-center gap-3 text-[10px]">
                    <span className="text-emerald-400 flex items-center gap-1 font-medium">
                      <CheckCircle2 className="h-3 w-3" /> Grounded in Evidence
                    </span>
                    <span className="text-slate-500">Confidence: {(q.confidence_score * 100).toFixed(0)}%</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SECTION 5: SYSTEM STATISTICS */}
      {activeTab === 'stats' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs">Storage Capacity & Usage</span>
                <HardDrive className="h-4 w-4 text-sky-400" />
              </div>
              <p className="text-2xl font-bold text-white font-mono">{formatBytes(stats?.storage_used_bytes || 0)}</p>
              <p className="text-[11px] text-slate-400">Local PDF upload repository</p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs">Vector Index Health</span>
                <Database className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="text-base font-bold text-emerald-400">{stats?.faiss_index_status || 'Cosine / TF-IDF Vectorized'}</p>
              <p className="text-[11px] text-slate-400">{stats?.total_chunks || 0} indexed passages</p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs">RAG Anti-Hallucination</span>
                <Cpu className="h-4 w-4 text-purple-400" />
              </div>
              <p className="text-base font-bold text-purple-300">{stats?.llm_status || 'Deterministic Grounding'}</p>
              <p className="text-[11px] text-slate-400">Temperature = {config?.llm_temperature || 0.1}</p>
            </div>
          </div>

          {/* AI Quality & User Feedback */}
          <div className="rounded-2xl bg-slate-900/80 border border-slate-800 overflow-hidden shadow-lg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-amber-400" />
                <span>User Accuracy & Satisfaction Feedback</span>
              </h3>
              <span className="text-xs text-slate-400">{feedback.length} Entries</span>
            </div>

            {feedback.length === 0 ? (
              <div className="text-center py-6 text-slate-500 text-xs">
                No feedback ratings collected yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {feedback.map((fb) => (
                  <div key={fb.id} className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-white">{fb.user_name || fb.user_email}</span>
                      <div className="flex items-center gap-1 text-amber-400">
                        {[...Array(fb.rating)].map((_, i) => (
                          <Star key={i} className="h-3 w-3 fill-amber-400 text-amber-400" />
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <span className="capitalize px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-indigo-400">
                        {fb.feature_type}
                      </span>
                      <span>{new Date(fb.created_at).toLocaleString()}</span>
                    </div>
                    {fb.comment && <p className="text-xs text-slate-300 italic">"{fb.comment}"</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 6: ADMIN PROFILE */}
      {activeTab === 'profile' && (
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-6 space-y-6">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-gradient-to-tr from-amber-600 to-indigo-600 flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-amber-500/20">
              {user?.name?.charAt(0) || 'A'}
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">{user?.name || 'System Administrator'}</h2>
              <p className="text-xs text-slate-400 font-mono">{user?.email || 'malathimalu@admin.com'}</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-semibold">
                  Role: Super Administrator
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[10px] font-semibold">
                  Status: Active
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
              <span className="text-slate-400">Authentication Protocol</span>
              <p className="text-slate-200 font-medium">Bcrypt / SHA-256 with JWT HS256 Bearer Token</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
              <span className="text-slate-400">Access Tier</span>
              <p className="text-amber-300 font-semibold">Full Administrative & RBAC Control</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
              <span className="text-slate-400">Credentials Security</span>
              <p className="text-emerald-400 font-medium">Protected by Backend Environment & Server Verification</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
              <span className="text-slate-400">Session Status</span>
              <p className="text-slate-200 font-mono">Role Verified via /api/admin/* Endpoints</p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-end">
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/30 text-xs font-semibold transition cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out of Administrator Session</span>
            </button>
          </div>
        </div>
      )}

      {/* SYSTEM CONFIG */}
      {activeTab === 'config' && (
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-6 space-y-6">
          <h3 className="text-sm font-semibold text-white">System Environment & Integrity Configuration</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
              <span className="text-slate-400">Strict Anti-Hallucination Temperature</span>
              <p className="font-mono text-emerald-400 text-sm font-semibold">{config?.llm_temperature || '0.1'} (Deterministic Grounding)</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
              <span className="text-slate-400">Maximum Upload Limit</span>
              <p className="font-mono text-indigo-400 text-sm font-semibold">{config?.max_papers_per_workspace || 5} Papers per Workspace</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
              <span className="text-slate-400">OpenAI API Key Status</span>
              <p className="text-slate-200 font-semibold flex items-center gap-1.5">
                {config?.openai_configured ? (
                  <span className="text-emerald-400 flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5" /> Configured</span>
                ) : (
                  <span className="text-slate-400 flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5 text-indigo-400" /> Offline / Grounded Deterministic Mode Active</span>
                )}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
              <span className="text-slate-400">Database & Vector Index</span>
              <p className="font-mono text-slate-300 text-xs font-semibold">{config?.database_type || 'SQLite / FAISS Vector Store'}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboardPage;
