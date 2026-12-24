import React, { useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { ToastViewport } from './components/shared/ToastViewport';
import { ErrorBoundary } from './components/shared/ErrorBoundary';

// Public & Auth Pages (5)
import { HomePage } from './pages/public/HomePage';
import { AboutPage } from './pages/public/AboutPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';

// Citizen Pages (7)
import { CitizenDashboardPage } from './pages/citizen/CitizenDashboardPage';
import { ReportGarbagePage } from './pages/citizen/ReportGarbagePage';
import { MyReportsPage } from './pages/citizen/MyReportsPage';
import { ReportDetailsPage } from './pages/citizen/ReportDetailsPage';
import { HeatSafetyPage } from './pages/citizen/HeatSafetyPage';
import { NotificationsPage } from './pages/citizen/NotificationsPage';
import { CitizenProfilePage } from './pages/citizen/CitizenProfilePage';

// Volunteer Pages (6)
import { VolunteerDashboardPage } from './pages/volunteer/VolunteerDashboardPage';
import { AvailableTasksPage } from './pages/volunteer/AvailableTasksPage';
import { TaskDetailsPage } from './pages/volunteer/TaskDetailsPage';
import { MyTasksPage } from './pages/volunteer/MyTasksPage';
import { CompleteCleanupPage } from './pages/volunteer/CompleteCleanupPage';
import { VolunteerProfilePage } from './pages/volunteer/VolunteerProfilePage';

// Driver Page (1)
import { DriverDashboardPage } from './pages/driver/DriverDashboardPage';

// Admin Pages (8)
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { ManageReportsPage } from './pages/admin/ManageReportsPage';
import { ManageUsersPage } from './pages/admin/ManageUsersPage';
import { ManageLocationsPage } from './pages/admin/ManageLocationsPage';
import { ManageVolunteersPage } from './pages/admin/ManageVolunteersPage';
import { ManageTrucksPage } from './pages/admin/ManageTrucksPage';
import { ManageAreasPage } from './pages/admin/ManageAreasPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <HashRouter>
          <ScrollToTop />
          <Routes>
            {/* Public & Auth */}
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* Citizen Portal */}
            <Route path="/citizen/dashboard" element={<CitizenDashboardPage />} />
            <Route path="/citizen/report" element={<ReportGarbagePage />} />
            <Route path="/citizen/my-reports" element={<MyReportsPage />} />
            <Route path="/citizen/my-reports/:id" element={<ReportDetailsPage />} />
            <Route path="/citizen/heat-safety" element={<HeatSafetyPage />} />
            <Route path="/citizen/notifications" element={<NotificationsPage />} />
            <Route path="/citizen/profile" element={<CitizenProfilePage />} />

            {/* Volunteer Portal */}
            <Route path="/volunteer/dashboard" element={<VolunteerDashboardPage />} />
            <Route path="/volunteer/tasks" element={<AvailableTasksPage />} />
            <Route path="/volunteer/tasks/:id" element={<TaskDetailsPage />} />
            <Route path="/volunteer/tasks/:id/complete" element={<CompleteCleanupPage />} />
            <Route path="/volunteer/my-tasks" element={<MyTasksPage />} />
            <Route path="/volunteer/profile" element={<VolunteerProfilePage />} />

            {/* Driver Portal */}
            <Route path="/driver/dashboard" element={<DriverDashboardPage />} />

            {/* Admin Portal */}
            <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
            <Route path="/admin/reports" element={<ManageReportsPage />} />
            <Route path="/admin/users" element={<ManageUsersPage />} />
            <Route path="/admin/locations" element={<ManageLocationsPage />} />
            <Route path="/admin/volunteers" element={<ManageVolunteersPage />} />
            <Route path="/admin/trucks" element={<ManageTrucksPage />} />
            <Route path="/admin/areas" element={<ManageAreasPage />} />
            <Route path="/admin/settings" element={<AdminSettingsPage />} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <ToastViewport />
        </HashRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}
