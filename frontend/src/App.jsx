import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';

import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { PaperSearchPage } from './pages/PaperSearchPage';
import { UploadPapersPage } from './pages/UploadPapersPage';
import { PaperDetailsPage } from './pages/PaperDetailsPage';
import { ComparisonPage } from './pages/ComparisonPage';
import { GapDetectionPage } from './pages/GapDetectionPage';
import { MentorGuidancePage } from './pages/MentorGuidancePage';
import { LiteratureReviewPage } from './pages/LiteratureReviewPage';
import { CitationsPage } from './pages/CitationsPage';
import { WorkspacesPage } from './pages/WorkspacesPage';
import { ReportsPage } from './pages/ReportsPage';

const ProtectedLayout = () => {
  const { user, loading, isAdmin } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950 text-indigo-400 text-sm">
        <span>Authenticating session...</span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="h-screen bg-slate-950 flex flex-col overflow-hidden">
      <Navbar mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} />
      <div className="flex-1 flex overflow-hidden min-h-0 relative">
        <Sidebar mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} />
        <main className="flex-1 overflow-y-auto min-w-0 min-h-0">
          <Routes>
            <Route path="/dashboard" element={isAdmin ? <Navigate to="/admin" replace /> : <DashboardPage />} />
            <Route path="/admin" element={isAdmin ? <AdminDashboardPage /> : <Navigate to="/dashboard" replace />} />
            
            {/* Researcher specific routes - protected from admin */}
            <Route path="/search" element={isAdmin ? <Navigate to="/admin" replace /> : <PaperSearchPage />} />
            <Route path="/upload" element={isAdmin ? <Navigate to="/admin" replace /> : <UploadPapersPage />} />
            <Route path="/papers/:id" element={isAdmin ? <Navigate to="/admin" replace /> : <PaperDetailsPage />} />
            <Route path="/comparison" element={isAdmin ? <Navigate to="/admin" replace /> : <ComparisonPage />} />
            <Route path="/gaps" element={isAdmin ? <Navigate to="/admin" replace /> : <GapDetectionPage />} />
            <Route path="/guidance" element={isAdmin ? <Navigate to="/admin" replace /> : <MentorGuidancePage />} />
            <Route path="/literature-review" element={isAdmin ? <Navigate to="/admin" replace /> : <LiteratureReviewPage />} />
            <Route path="/citations" element={isAdmin ? <Navigate to="/admin" replace /> : <CitationsPage />} />
            <Route path="/workspaces" element={isAdmin ? <Navigate to="/admin" replace /> : <WorkspacesPage />} />
            <Route path="/reports" element={isAdmin ? <Navigate to="/admin" replace /> : <ReportsPage />} />
            
            {/* Redirect legacy/n8n routes to dashboard */}
            <Route path="/n8n" element={<Navigate to="/dashboard" replace />} />
            <Route path="/n8n-workflow" element={<Navigate to="/dashboard" replace />} />
            <Route path="/n8n-agentic-workflow" element={<Navigate to="/dashboard" replace />} />
            <Route path="/agentic-workflow" element={<Navigate to="/dashboard" replace />} />
            <Route path="/workflow" element={<Navigate to="/dashboard" replace />} />
            
            <Route path="*" element={<Navigate to={isAdmin ? "/admin" : "/dashboard"} replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

const PublicAuthRoute = ({ children }) => {
  const { user, loading, isAdmin } = useAuth();
  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950 text-indigo-400 text-sm">
        <span>Authenticating session...</span>
      </div>
    );
  }
  if (user) {
    return <Navigate to={isAdmin ? "/admin" : "/dashboard"} replace />;
  }
  return children;
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<PublicAuthRoute><LoginPage /></PublicAuthRoute>} />
          <Route path="/register" element={<PublicAuthRoute><RegisterPage /></PublicAuthRoute>} />
          <Route path="/*" element={<ProtectedLayout />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
