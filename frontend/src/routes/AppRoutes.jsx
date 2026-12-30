import { Routes, Route, Navigate } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import StudentLayout from '../layouts/StudentLayout';
import AdminLayout from '../layouts/AdminLayout';
import ProtectedRoute from './ProtectedRoute';

import LandingPage from '../pages/LandingPage';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import NotFoundPage from '../pages/NotFoundPage';

import StudentDashboard from '../pages/student/StudentDashboard';
import OpportunityHubPage from '../pages/student/OpportunityHubPage';
import OpportunityDetailsPage from '../pages/student/OpportunityDetailsPage';
import BookmarksPage from '../pages/student/BookmarksPage';
import EventsPage from '../pages/student/EventsPage';
import EventDetailsPage from '../pages/student/EventDetailsPage';
import MyRegistrationsPage from '../pages/student/MyRegistrationsPage';
import AnnouncementsPage from '../pages/student/AnnouncementsPage';
import { StudentProfilePage } from '../pages/student/StudentPlaceholders';

import AdminDashboard from '../pages/admin/AdminDashboard';
import ManageOpportunitiesPage from '../pages/admin/ManageOpportunitiesPage';
import OpportunityFormPage from '../pages/admin/OpportunityFormPage';
import ManageEventsPage from '../pages/admin/ManageEventsPage';
import EventFormPage from '../pages/admin/EventFormPage';
import EventRegistrationsPage from '../pages/admin/EventRegistrationsPage';
import ManageAnnouncementsPage from '../pages/admin/ManageAnnouncementsPage';
import AnnouncementFormPage from '../pages/admin/AnnouncementFormPage';
import ManageStudentsPage from '../pages/admin/ManageStudentsPage';
import DataSourceStatusPage from '../pages/admin/DataSourceStatusPage';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public pages */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
      </Route>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Protected Student workspace */}
      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<StudentDashboard />} />
        <Route path="opportunities" element={<OpportunityHubPage />} />
        <Route path="opportunities/:id" element={<OpportunityDetailsPage />} />
        <Route path="events" element={<EventsPage />} />
        <Route path="events/:id" element={<EventDetailsPage />} />
        <Route path="bookmarks" element={<BookmarksPage />} />
        <Route path="registrations" element={<MyRegistrationsPage />} />
        <Route path="announcements" element={<AnnouncementsPage />} />
        <Route path="profile" element={<StudentProfilePage />} />
      </Route>

      {/* Protected Admin console */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="opportunities" element={<ManageOpportunitiesPage />} />
        <Route path="opportunities/new" element={<OpportunityFormPage />} />
        <Route path="opportunities/:id/edit" element={<OpportunityFormPage />} />
        <Route path="events" element={<ManageEventsPage />} />
        <Route path="events/new" element={<EventFormPage />} />
        <Route path="events/:id/edit" element={<EventFormPage />} />
        <Route path="registrations" element={<EventRegistrationsPage />} />
        <Route path="announcements" element={<ManageAnnouncementsPage />} />
        <Route path="announcements/new" element={<AnnouncementFormPage />} />
        <Route path="announcements/:id/edit" element={<AnnouncementFormPage />} />
        <Route path="students" element={<ManageStudentsPage />} />
        <Route path="data-sources" element={<DataSourceStatusPage />} />
      </Route>

      {/* 404 fallback */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
