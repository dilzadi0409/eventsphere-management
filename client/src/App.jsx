import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { SocketProvider } from './context/SocketContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import ExposPage from './pages/ExposPage';
import ExpoDetailPage from './pages/ExpoDetailPage';
import FeedbackPage from './pages/FeedbackPage';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminExpos from './pages/admin/AdminExpos';
import AdminFloorPlan from './pages/admin/AdminFloorPlan';
import AdminExhibitors from './pages/admin/AdminExhibitors';
import AdminSchedule from './pages/admin/AdminSchedule';
import AdminAnalytics from './pages/admin/AdminAnalytics';
import AdminMessages from './pages/admin/AdminMessages';
import AdminFeedback from './pages/admin/AdminFeedback';

import ExhibitorDashboard from './pages/exhibitor/ExhibitorDashboard';
import ExhibitorApply from './pages/exhibitor/ExhibitorApply';
import ExhibitorBooths from './pages/exhibitor/ExhibitorBooths';
import ExhibitorProfile from './pages/exhibitor/ExhibitorProfile';
import ExhibitorMessages from './pages/exhibitor/ExhibitorMessages';

import AttendeeDashboard from './pages/attendee/AttendeeDashboard';
import AttendeeSchedule from './pages/attendee/AttendeeSchedule';
import AttendeeExhibitors from './pages/attendee/AttendeeExhibitors';
import AttendeeMessages from './pages/attendee/AttendeeMessages';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <SocketProvider>
            <div className="min-h-screen flex flex-col bg-slate-50">
              <Navbar />
              <div className="flex-1">
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
                  <Route path="/expos" element={<ExposPage />} />
                  <Route path="/expos/:id" element={<ExpoDetailPage />} />
                  <Route
                    path="/feedback"
                    element={
                      <ProtectedRoute>
                        <FeedbackPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Admin Routes */}
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute roles={['admin']}>
                        <AdminDashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/expos"
                    element={
                      <ProtectedRoute roles={['admin']}>
                        <AdminExpos />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/floor-plan"
                    element={
                      <ProtectedRoute roles={['admin']}>
                        <AdminFloorPlan />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/exhibitors"
                    element={
                      <ProtectedRoute roles={['admin']}>
                        <AdminExhibitors />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/schedule"
                    element={
                      <ProtectedRoute roles={['admin']}>
                        <AdminSchedule />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/analytics"
                    element={
                      <ProtectedRoute roles={['admin']}>
                        <AdminAnalytics />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/messages"
                    element={
                      <ProtectedRoute roles={['admin']}>
                        <AdminMessages />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/feedback"
                    element={
                      <ProtectedRoute roles={['admin']}>
                        <AdminFeedback />
                      </ProtectedRoute>
                    }
                  />

                  {/* Exhibitor Routes */}
                  <Route
                    path="/exhibitor"
                    element={
                      <ProtectedRoute roles={['exhibitor']}>
                        <ExhibitorDashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/exhibitor/apply"
                    element={
                      <ProtectedRoute roles={['exhibitor']}>
                        <ExhibitorApply />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/exhibitor/booths"
                    element={
                      <ProtectedRoute roles={['exhibitor']}>
                        <ExhibitorBooths />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/exhibitor/profile"
                    element={
                      <ProtectedRoute roles={['exhibitor']}>
                        <ExhibitorProfile />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/exhibitor/messages"
                    element={
                      <ProtectedRoute roles={['exhibitor']}>
                        <ExhibitorMessages />
                      </ProtectedRoute>
                    }
                  />

                  {/* Attendee Routes */}
                  <Route
                    path="/attendee"
                    element={
                      <ProtectedRoute roles={['attendee', 'admin', 'exhibitor']}>
                        <AttendeeDashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/attendee/schedule"
                    element={
                      <ProtectedRoute roles={['attendee', 'admin', 'exhibitor']}>
                        <AttendeeSchedule />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/attendee/exhibitors"
                    element={
                      <ProtectedRoute roles={['attendee', 'admin', 'exhibitor']}>
                        <AttendeeExhibitors />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/attendee/messages"
                    element={
                      <ProtectedRoute roles={['attendee', 'admin', 'exhibitor']}>
                        <AttendeeMessages />
                      </ProtectedRoute>
                    }
                  />

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </div>
              <footer className="border-t border-slate-200 bg-white py-6 px-4 text-center text-xs text-slate-500">
                © {new Date().getFullYear()} EventSphere Management — Expo & Trade Show Operating System
              </footer>
            </div>
          </SocketProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
