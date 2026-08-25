import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../api/endpoints';
import { 
  GraduationCap, 
  Lock, 
  Mail, 
  ArrowRight, 
  ShieldCheck, 
  Eye, 
  EyeOff, 
  CheckCircle2, 
  X, 
  KeyRound 
} from 'lucide-react';
import { ResearchParticleBackground } from '../components/ResearchParticleBackground';

export const LoginPage = () => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  // Admin login states
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleStatus, setGoogleStatus] = useState('idle'); // 'idle' | 'signing_in'
  
  // Forgot password modal state
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSubmitted, setForgotSubmitted] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);

  const { user, login, adminLogin, loginWithToken, googleLogin } = useAuth();
  const navigate = useNavigate();

  const isGoogleProcessing = googleStatus === 'signing_in';

  // Handle URL redirect query parameters (from OAuth callback)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const errParam = params.get('error');
    const tokenParam = params.get('token');

    if (errParam) {
      if (errParam === 'cancelled' || errParam === 'access_denied') {
        setError('Google authentication was cancelled.');
      } else if (errParam === 'not_configured' || errParam === 'oauth_config_missing') {
        console.warn(
          '[Google OAuth Configuration Required] To enable Google Sign-In, set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend/.env'
        );
        setError('Google OAuth configuration is missing on the server. Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend/.env, or sign in with university credentials or demo accounts.');
      } else if (errParam === 'state_mismatch') {
        setError('Security validation failed (OAuth session expired or CSRF mismatch). Please try again.');
      } else if (errParam === 'token_exchange_failed') {
        setError('Google authentication failed during token exchange. Please verify backend Google OAuth credentials.');
      } else if (errParam === 'email_not_verified') {
        setError('Google account does not have a verified email address.');
      } else if (errParam === 'server_error' || errParam === 'auth_failed') {
        setError('A server error occurred while completing Google authentication. Please try again.');
      } else {
        setError('Google authentication failed. Please try again.');
      }
      setGoogleStatus('idle');
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (tokenParam) {
      setGoogleStatus('signing_in');
      loginWithToken(tokenParam)
        .then((userData) => {
          window.history.replaceState({}, document.title, window.location.pathname);
          if (userData?.is_admin || userData?.role?.toLowerCase() === 'admin') {
            navigate('/admin', { replace: true });
          } else {
            navigate('/dashboard', { replace: true });
          }
        })
        .catch((err) => {
          console.error('Session init with token error:', err);
          setError('Google authentication failed. Please try again.');
          setGoogleStatus('idle');
          window.history.replaceState({}, document.title, window.location.pathname);
        });
    }
  }, [loginWithToken, navigate]);

  // If already authenticated, redirect immediately
  useEffect(() => {
    if (user) {
      if (user.is_admin || user.role?.toLowerCase() === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } else {
      // Explicitly wipe all login fields on return/logout
      setAdminEmail('');
      setAdminPassword('');
      setIdentifier('');
      setPassword('');
      setError('');
      setShowPassword(false);
      setShowAdminPassword(false);
    }
  }, [user, navigate]);

  // Clean form state on initial component mount
  useEffect(() => {
    setAdminEmail('');
    setAdminPassword('');
    setIdentifier('');
    setPassword('');
    setError('');
  }, []);

  const toggleAdminMode = (toAdmin) => {
    setIsAdminMode(toAdmin);
    setAdminEmail('');
    setAdminPassword('');
    setIdentifier('');
    setPassword('');
    setError('');
    setShowPassword(false);
    setShowAdminPassword(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const loggedUser = await login(identifier, password);
      // Clean inputs immediately upon authentication
      setIdentifier('');
      setPassword('');
      if (loggedUser.is_admin || loggedUser.role?.toLowerCase() === 'admin') {
        navigate('/admin');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid email/phone number or password. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!adminEmail.trim() || !adminPassword) {
      setError('Please enter both admin email and password.');
      return;
    }
    setLoading(true);
    try {
      const loggedAdmin = await adminLogin(adminEmail.trim(), adminPassword);
      // Wipe credentials from local React state immediately on successful login
      setAdminEmail('');
      setAdminPassword('');
      if (loggedAdmin.is_admin || loggedAdmin.role?.toLowerCase() === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid admin credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    setError('');
    setGoogleStatus('signing_in');

    const isLocalHost = typeof window !== 'undefined' && (
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1' ||
      window.location.hostname === '0.0.0.0'
    );
    const defaultBase = isLocalHost ? 'http://127.0.0.1:8080/api' : 'https://researchmentor-ai-2-0.onrender.com/api';
    const rawApiBase = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || defaultBase;
    const apiBase = rawApiBase.endsWith('/api') ? rawApiBase : `${rawApiBase.replace(/\/+$/, '')}/api`;
    
    // Redirect browser to FastAPI Google OAuth entrypoint
    window.location.href = `${apiBase}/auth/google`;
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    if (!forgotEmail) return;
    setForgotLoading(true);
    try {
      await authAPI.forgotPassword({ identifier: forgotEmail });
      setForgotSubmitted(true);
    } catch (err) {
      setForgotSubmitted(true);
    } finally {
      setForgotLoading(false);
    }
  };

  const closeForgotModal = () => {
    setShowForgotModal(false);
    setForgotEmail('');
    setForgotSubmitted(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8 relative overflow-hidden selection:bg-indigo-500 selection:text-white">
      {/* 1. Academic Research Particle Background Layer (Behind Card) */}
      <ResearchParticleBackground />

      {/* 2. Top Academic Status Pill */}
      <div className="relative z-10 sm:mx-auto sm:w-full sm:max-w-md text-center mb-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/90 border border-indigo-500/20 text-[11px] font-medium text-indigo-300 shadow-sm backdrop-blur-md">
          <span className={`flex h-2 w-2 rounded-full ${isAdminMode ? 'bg-amber-400' : 'bg-emerald-400'} animate-pulse`} />
          <span>{isAdminMode ? 'System Administration & Security Portal' : 'IEEE & ArXiv Grounded Anti-Hallucination Engine'}</span>
        </div>
      </div>

      {/* 3. Header & Branding */}
      <div className="relative z-10 sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex items-center gap-2.5 group">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-sky-400 shadow-lg shadow-indigo-500/25 group-hover:scale-105 transition-transform">
            <GraduationCap className="h-6 w-6 text-white" />
          </div>
          <div className="text-left">
            <span className="font-bold text-xl text-white tracking-tight flex items-center gap-1.5">
              ResearchMentor 
              <span className="text-indigo-300 font-extrabold text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-indigo-500/20 border border-indigo-500/30">
                AI 2.0
              </span>
            </span>
            <p className="text-[10px] text-slate-400 font-mono tracking-wide">Academic Intelligence & RAG</p>
          </div>
        </Link>
        <h2 className="mt-4 text-2xl font-bold tracking-tight text-white">
          {isAdminMode ? 'System Administrator Sign In' : 'Sign in to your Research Workspace'}
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          {isAdminMode ? 'Authenticate with your administrator credentials to access the management panel' : 'Access your academic papers, research gaps, and mentor guidance'}
        </p>
      </div>

      {/* 4. Main Glassmorphic Login Card */}
      <div className="relative z-10 mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="glass-panel-glow p-6 sm:p-8 rounded-2xl shadow-2xl space-y-5 border border-slate-700/60 bg-slate-900/85 backdrop-blur-xl">
          
          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-start gap-2 animate-in fade-in duration-200">
              <span className="font-bold">Error:</span>
              <span>{error}</span>
            </div>
          )}

          {!isAdminMode ? (
            <>
              {/* Continue with Google */}
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={isGoogleProcessing || loading}
                aria-label="Continue with Google"
                className="w-full flex items-center justify-center gap-3 py-2.5 px-4 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700 hover:border-slate-600 text-slate-200 font-medium text-xs transition duration-150 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-indigo-500/50 cursor-pointer group"
              >
                {isGoogleProcessing ? (
                  <>
                    <span className="inline-block h-4 w-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
                    <span>Signing in with Google...</span>
                  </>
                ) : (
                  <>
                    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#EA4335"
                        d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.8 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.9C6.2 7.3 8.9 5 12 5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.3 14.7c-.2-.7-.4-1.5-.4-2.7s.1-2 .4-2.7L1.6 6.4C.6 8.4 0 10.6 0 13s.6 4.6 1.6 6.6l3.7-4.9z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.3-6.7-5.3L1.6 16c1.9 3.8 5.8 7 10.4 7z"
                      />
                    </svg>
                    <span>Continue with Google</span>
                  </>
                )}
              </button>

              <div className="relative flex items-center justify-center">
                <div className="border-t border-slate-800 w-full" />
                <span className="bg-slate-900 px-3 text-[11px] font-medium text-slate-500 uppercase tracking-wider absolute">
                  or university credentials
                </span>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5 flex items-center justify-between">
                    <span>Email or Phone Number</span>
                    <span className="text-[10px] text-slate-500">Student / Faculty ID</span>
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-slate-500 absolute left-3 top-3" />
                    <input
                      type="text"
                      name="rm_user_identifier_auth"
                      id="rm_user_identifier_auth"
                      required
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck="false"
                      data-lpignore="true"
                      data-form-type="other"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="researcher@university.edu or phone"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950/70 border border-slate-700/80 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-medium text-slate-300">Password</label>
                    <button
                      type="button"
                      onClick={() => setShowForgotModal(true)}
                      className="text-[11px] font-medium text-indigo-400 hover:text-indigo-300 transition cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-slate-500 absolute left-3 top-3" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="rm_user_password_auth"
                      id="rm_user_password_auth"
                      required
                      autoComplete="new-password"
                      data-lpignore="true"
                      data-form-type="other"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-slate-950/70 border border-slate-700/80 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300 p-0.5 rounded transition cursor-pointer"
                      title={showPassword ? 'Hide password' : 'Show password'}
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || isGoogleProcessing}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-semibold text-xs transition shadow-lg shadow-indigo-500/25 disabled:opacity-50 active:scale-[0.99] cursor-pointer"
                >
                  {loading ? (
                    <>
                      <span className="h-4 w-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                      <span>Authenticating Scholar...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In to Workspace</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="flex flex-col gap-2.5 pt-3 border-t border-slate-800/80 text-center">
                <p className="text-xs text-slate-400">
                  Don't have an academic account?{' '}
                  <Link to="/register" className="font-semibold text-indigo-400 hover:text-indigo-300 transition">
                    Create an account
                  </Link>
                </p>

                {/* Admin Login Toggle Option */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => toggleAdminMode(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-amber-300 transition-colors py-1.5 px-3 rounded-lg hover:bg-amber-500/10 border border-transparent hover:border-amber-500/20 cursor-pointer"
                  >
                    <ShieldCheck className="h-4 w-4 text-amber-400" />
                    <span>Admin Login</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            /* Admin Login Form */
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-medium">
                <ShieldCheck className="h-4 w-4 shrink-0 text-amber-400" />
                <span>Privileged Access: System Administrator Verification</span>
              </div>

              <form onSubmit={handleAdminSubmit} autoComplete="off" className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5 flex items-center justify-between">
                    <span>Admin Email</span>
                    <span className="text-[10px] text-amber-400/80">Authorized Personnel</span>
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-slate-500 absolute left-3 top-3" />
                    <input
                      type="email"
                      name="rm_adm_email_field"
                      id="rm_adm_email_field"
                      required
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck="false"
                      data-lpignore="true"
                      data-form-type="other"
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      placeholder="admin@domain.com"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950/70 border border-slate-700/80 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Admin Password</label>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-slate-500 absolute left-3 top-3" />
                    <input
                      type={showAdminPassword ? 'text' : 'password'}
                      name="rm_adm_secret_field"
                      id="rm_adm_secret_field"
                      required
                      autoComplete="new-password"
                      data-lpignore="true"
                      data-form-type="other"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-slate-950/70 border border-slate-700/80 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAdminPassword(!showAdminPassword)}
                      className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300 p-0.5 rounded transition cursor-pointer"
                      title={showAdminPassword ? 'Hide password' : 'Show password'}
                      aria-label="Toggle admin password visibility"
                    >
                      {showAdminPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-600 via-amber-500 to-indigo-600 hover:from-amber-500 hover:to-indigo-500 text-white font-semibold text-xs transition shadow-lg shadow-amber-500/20 disabled:opacity-50 active:scale-[0.99] cursor-pointer"
                >
                  {loading ? (
                    <>
                      <span className="h-4 w-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                      <span>Verifying Admin Credentials...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" />
                      <span>Sign In as Administrator</span>
                    </>
                  )}
                </button>
              </form>

              <div className="pt-2 text-center border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={() => toggleAdminMode(false)}
                  className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition cursor-pointer py-1 px-2 rounded-lg hover:bg-slate-800/60"
                >
                  <span>&larr;</span>
                  <span>Back to User Login</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 5. Academic Footer Citation Tag */}
      <div className="relative z-10 sm:mx-auto sm:w-full sm:max-w-md text-center mt-6">
        <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
          <span>Protected with Role-Based JWT & PyMuPDF Page-Level Extraction</span>
        </p>
      </div>

      {/* 6. Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="glass-panel-glow w-full max-w-md p-6 rounded-2xl border border-slate-700 shadow-2xl bg-slate-900 relative">
            <button
              onClick={closeForgotModal}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
              aria-label="Close modal"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="h-10 w-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Reset Academic Credentials</h3>
                <p className="text-xs text-slate-400">Password recovery link for verified accounts</p>
              </div>
            </div>

            {forgotSubmitted ? (
              <div className="space-y-4 py-2">
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-sm mb-1">Reset Instructions Dispatched</p>
                    <p className="text-emerald-300/90 text-xs">
                      If an account exists for <span className="font-mono text-white">{forgotEmail}</span>, a secure recovery link and token have been sent.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeForgotModal}
                  className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition"
                >
                  Return to Sign In
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <p className="text-xs text-slate-300 leading-relaxed">
                  Enter your registered institutional email address or phone number. We'll send you a password reset token.
                </p>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Institutional Email or Phone</label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-slate-500 absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="scholar@university.edu"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={closeForgotModal}
                    className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading || !forgotEmail}
                    className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition shadow-md shadow-indigo-500/25 disabled:opacity-50"
                  >
                    {forgotLoading ? 'Sending Token...' : 'Send Reset Link'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default LoginPage;
