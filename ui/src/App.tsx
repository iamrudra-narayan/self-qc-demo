import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { PortalLayout } from './components/PortalLayout';
import { LandingPage } from './pages/LandingPage';
import { AuthLayout } from './pages/auth/AuthLayout';
import { SignInPage } from './pages/auth/SignInPage';
import { SignUpPage } from './pages/auth/SignUpPage';
import { VerifyEmailPage } from './pages/auth/VerifyEmailPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminChecklistsPage } from './pages/admin/AdminChecklistsPage';
import { AdminRunsPage } from './pages/admin/AdminRunsPage';
import { AdminAuditLogsPage } from './pages/admin/AdminAuditLogsPage';
import { AdminErrorLogsPage } from './pages/admin/AdminErrorLogsPage';
import { UserDashboard } from './pages/user/UserDashboard';
import { UserProjectsPage } from './pages/user/UserProjectsPage';
import { UserProjectDetailPage } from './pages/user/UserProjectDetailPage';
import { QcResultPage } from './pages/user/QcResultPage';
import { UserProfilePage } from './pages/user/UserProfilePage';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />

          <Route path="/auth" element={<AuthLayout />}>
            <Route path="signin" element={<SignInPage />} />
            <Route path="signup" element={<SignUpPage />} />
            <Route path="verify-email" element={<VerifyEmailPage />} />
            <Route path="forgot-password" element={<ForgotPasswordPage />} />
          </Route>

          <Route path="/admin" element={<PortalLayout mode="ADMIN" />}>
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
            <Route path="checklists" element={<AdminChecklistsPage />} />
            <Route path="runs" element={<AdminRunsPage />} />
            <Route path="audit-logs" element={<AdminAuditLogsPage />} />
            <Route path="error-logs" element={<AdminErrorLogsPage />} />
          </Route>

          <Route path="/app" element={<PortalLayout mode="USER" />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<UserDashboard />} />
            <Route path="projects" element={<UserProjectsPage />} />
            <Route path="projects/:projectId" element={<UserProjectDetailPage />} />
            <Route path="results/:runId" element={<QcResultPage />} />
            <Route path="profile" element={<UserProfilePage />} />
            <Route path="run-qc" element={<Navigate to="/app/projects" replace />} />
            <Route path="history" element={<Navigate to="/app/projects" replace />} />
            <Route path="checklists" element={<Navigate to="/app/projects" replace />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
