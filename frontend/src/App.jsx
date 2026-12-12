import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';

// Public Pages
import LandingPage from './pages/public/LandingPage';
import AboutPage from './pages/public/AboutPage';
import FeaturesPage from './pages/public/FeaturesPage';
import ContactPage from './pages/public/ContactPage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';
import ForgotPasswordPage from './pages/public/ForgotPasswordPage';

// Shared Protected Pages
import CaseDetailsPage from './pages/shared/CaseDetailsPage';
import NotificationsPage from './pages/shared/NotificationsPage';

// Student Pages
import StudentDashboard from './pages/student/StudentDashboard';
import CreateCasePage from './pages/student/CreateCasePage';
import MyCasesPage from './pages/student/MyCasesPage';
import CaseHistoryPage from './pages/student/CaseHistoryPage';
import StudentProfilePage from './pages/student/StudentProfilePage';
import StudentFeedbackPage from './pages/student/StudentFeedbackPage';

// Staff Pages
import StaffDashboard from './pages/staff/StaffDashboard';
import AssignedCasesPage from './pages/staff/AssignedCasesPage';
import CaseManagementPage from './pages/staff/CaseManagementPage';
import TeamCollaborationPage from './pages/staff/TeamCollaborationPage';
import FollowUpManagementPage from './pages/staff/FollowUpManagementPage';

// HOD Pages
import HodDashboard from './pages/hod/HodDashboard';
import DepartmentCasesPage from './pages/hod/DepartmentCasesPage';
import StaffAssignmentPage from './pages/hod/StaffAssignmentPage';
import DepartmentReportsPage from './pages/hod/DepartmentReportsPage';

// Administration Pages
import AdministrationDashboard from './pages/administration/AdministrationDashboard';
import AdministrativeRequestsPage from './pages/administration/AdministrativeRequestsPage';
import DocumentVerificationPage from './pages/administration/DocumentVerificationPage';

// Counsellor Pages
import CounsellorDashboard from './pages/counsellor/CounsellorDashboard';
import ConfidentialCasesPage from './pages/counsellor/ConfidentialCasesPage';
import CounsellorFollowUpsPage from './pages/counsellor/CounsellorFollowUpsPage';

// Principal & Admin Pages
import PrincipalDashboard from './pages/principal/PrincipalDashboard';
import InstitutionAnalyticsPage from './pages/principal/InstitutionAnalyticsPage';
import DepartmentPerformancePage from './pages/principal/DepartmentPerformancePage';
import EscalationMonitoringPage from './pages/principal/EscalationMonitoringPage';
import UserManagementPage from './pages/admin/UserManagementPage';
import DepartmentManagementPage from './pages/admin/DepartmentManagementPage';
import CategoryManagementPage from './pages/admin/CategoryManagementPage';
import SystemSettingsPage from './pages/admin/SystemSettingsPage';
import ReportsAnalyticsPage from './pages/admin/ReportsAnalyticsPage';

const STAFF_ROLES = ['FACULTY', 'HOD', 'ADMINISTRATION', 'COUNSELLOR', 'PRINCIPAL'];

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Pages */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<LandingPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/features" element={<FeaturesPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            </Route>

            {/* Shared Protected Pages */}
            <Route
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/cases/:id" element={<CaseDetailsPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
            </Route>

            {/* Student Routes */}
            <Route
              element={
                <ProtectedRoute allowedRoles={['STUDENT']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/student/dashboard" element={<StudentDashboard />} />
              <Route path="/student/cases/new" element={<CreateCasePage />} />
              <Route path="/student/cases" element={<MyCasesPage />} />
              <Route path="/student/cases/:id" element={<CaseDetailsPage />} />
              <Route path="/student/history" element={<CaseHistoryPage />} />
              <Route path="/student/profile" element={<StudentProfilePage />} />
              <Route path="/student/feedback" element={<StudentFeedbackPage />} />
            </Route>

            {/* Staff Routes */}
            <Route
              element={
                <ProtectedRoute allowedRoles={STAFF_ROLES}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/staff/dashboard" element={<StaffDashboard />} />
              <Route path="/staff/cases" element={<AssignedCasesPage />} />
              <Route path="/staff/manage" element={<CaseManagementPage />} />
              <Route path="/staff/cases/:id" element={<CaseDetailsPage />} />
              <Route path="/staff/collaboration" element={<TeamCollaborationPage />} />
              <Route path="/staff/followups" element={<FollowUpManagementPage />} />
            </Route>

            {/* HOD Routes */}
            <Route
              element={
                <ProtectedRoute allowedRoles={['HOD', 'PRINCIPAL']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/hod/dashboard" element={<HodDashboard />} />
              <Route path="/hod/cases" element={<DepartmentCasesPage />} />
              <Route path="/hod/assignments" element={<StaffAssignmentPage />} />
              <Route path="/hod/reports" element={<DepartmentReportsPage />} />
            </Route>

            {/* Administration Routes */}
            <Route
              element={
                <ProtectedRoute allowedRoles={['ADMINISTRATION', 'PRINCIPAL']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/administration/dashboard" element={<AdministrationDashboard />} />
              <Route path="/administration/requests" element={<AdministrativeRequestsPage />} />
              <Route path="/administration/documents" element={<DocumentVerificationPage />} />
            </Route>

            {/* Counsellor Routes */}
            <Route
              element={
                <ProtectedRoute allowedRoles={['COUNSELLOR']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/counsellor/dashboard" element={<CounsellorDashboard />} />
              <Route path="/counsellor/cases" element={<ConfidentialCasesPage />} />
              <Route path="/counsellor/followups" element={<CounsellorFollowUpsPage />} />
            </Route>

            {/* Principal & Super Admin Routes */}
            <Route
              element={
                <ProtectedRoute allowedRoles={['PRINCIPAL']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/principal/dashboard" element={<PrincipalDashboard />} />
              <Route path="/principal/analytics" element={<InstitutionAnalyticsPage />} />
              <Route path="/principal/departments" element={<DepartmentPerformancePage />} />
              <Route path="/principal/escalations" element={<EscalationMonitoringPage />} />
              <Route path="/admin/users" element={<UserManagementPage />} />
              <Route path="/admin/departments" element={<DepartmentManagementPage />} />
              <Route path="/admin/categories" element={<CategoryManagementPage />} />
              <Route path="/admin/settings" element={<SystemSettingsPage />} />
              <Route path="/admin/reports" element={<ReportsAnalyticsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
