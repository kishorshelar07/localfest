import { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import useAuthStore from './store/authStore';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import PageLoader from './components/common/PageLoader';

// Lazy pages
const LandingPage      = lazy(() => import('./pages/LandingPage'));
const EventsPage       = lazy(() => import('./pages/EventsPage'));
const EventDetailPage  = lazy(() => import('./pages/EventDetailPage'));
const SearchPage       = lazy(() => import('./pages/SearchPage'));

const LoginPage          = lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage       = lazy(() => import('./pages/auth/RegisterPage'));
const VerifyEmailPage    = lazy(() => import('./pages/auth/VerifyEmailPage'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage'));
const ResetPasswordPage  = lazy(() => import('./pages/auth/ResetPasswordPage'));

const AttendeeLayout     = lazy(() => import('./pages/attendee/AttendeeLayout'));
const AttendeeDashboard  = lazy(() => import('./pages/attendee/Dashboard'));
const AttendeeBookings   = lazy(() => import('./pages/attendee/Bookings'));
const BookingDetail      = lazy(() => import('./pages/attendee/BookingDetail'));
const SavedEvents        = lazy(() => import('./pages/attendee/SavedEvents'));
const AttendeeProfile    = lazy(() => import('./pages/attendee/Profile'));
const Notifications      = lazy(() => import('./pages/attendee/Notifications'));
const BecomeOrganizer    = lazy(() => import('./pages/attendee/BecomeOrganizer'));

const OrganizerLayout    = lazy(() => import('./pages/organizer/OrganizerLayout'));
const OrganizerDashboard = lazy(() => import('./pages/organizer/Dashboard'));
const OrganizerEvents    = lazy(() => import('./pages/organizer/Events'));
const CreateEvent        = lazy(() => import('./pages/organizer/CreateEvent'));
const EventAnalytics     = lazy(() => import('./pages/organizer/EventAnalytics'));
const Attendees          = lazy(() => import('./pages/organizer/Attendees'));
const CheckIn            = lazy(() => import('./pages/organizer/CheckIn'));
const OrganizerPayouts   = lazy(() => import('./pages/organizer/Payouts'));

const AdminLayout        = lazy(() => import('./pages/admin/AdminLayout'));
const AdminDashboard     = lazy(() => import('./pages/admin/Dashboard'));
const AdminUsers         = lazy(() => import('./pages/admin/Users'));
const AdminApplications  = lazy(() => import('./pages/admin/Applications'));
const AdminEvents        = lazy(() => import('./pages/admin/Events'));
const AdminPayouts       = lazy(() => import('./pages/admin/Payouts'));
const AdminReviews       = lazy(() => import('./pages/admin/Reviews'));

// ─── Protected Route ──────────────────────────────────────────
const ProtectedRoute = ({ children, roles }) => {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (roles && user && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
};

// ─── Public Layout (Navbar + Footer) ─────────────────────────
const PublicLayout = ({ children }) => (
  <>
    <Navbar />
    <main>{children}</main>
    <Footer />
  </>
);

// ─── Query Client ─────────────────────────────────────────────
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 5 * 60 * 1000,
      refetchOnWindowFocus: false,
    },
  },
});

// ─── App with auth init ───────────────────────────────────────
function AppRoutes() {
  const { fetchMe } = useAuthStore();
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      // Silently validate existing token
      fetchMe().finally(() => setAuthChecked(true));
    } else {
      // No token — skip fetch entirely
      setAuthChecked(true);
    }
  }, []);

  // Show full-screen loader ONLY while checking existing token
  if (!authChecked) return <PageLoader />;

  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* ── Public ───────────────────────────── */}
          <Route path="/"        element={<PublicLayout><LandingPage /></PublicLayout>} />
          <Route path="/events"  element={<PublicLayout><EventsPage /></PublicLayout>} />
          <Route path="/events/:slug" element={<PublicLayout><EventDetailPage /></PublicLayout>} />
          <Route path="/search"  element={<PublicLayout><SearchPage /></PublicLayout>} />

          {/* ── Auth ─────────────────────────────── */}
          <Route path="/login"                element={<LoginPage />} />
          <Route path="/register"             element={<RegisterPage />} />
          <Route path="/verify-email"         element={<VerifyEmailPage />} />
          <Route path="/forgot-password"      element={<ForgotPasswordPage />} />
          <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

          {/* ── Attendee Dashboard ────────────────── */}
          <Route path="/dashboard" element={<ProtectedRoute><AttendeeLayout /></ProtectedRoute>}>
            <Route index                   element={<AttendeeDashboard />} />
            <Route path="bookings"         element={<AttendeeBookings />} />
            <Route path="bookings/:bookingId" element={<BookingDetail />} />
            <Route path="saved"            element={<SavedEvents />} />
            <Route path="notifications"    element={<Notifications />} />
            <Route path="profile"          element={<AttendeeProfile />} />
            <Route path="become-organizer" element={<BecomeOrganizer />} />
          </Route>

          {/* ── Organizer Dashboard ───────────────── */}
          <Route path="/organizer-dashboard"
            element={<ProtectedRoute roles={['organizer','admin']}><OrganizerLayout /></ProtectedRoute>}>
            <Route index                       element={<OrganizerDashboard />} />
            <Route path="events"               element={<OrganizerEvents />} />
            <Route path="events/new"           element={<CreateEvent />} />
            <Route path="events/:id/analytics" element={<EventAnalytics />} />
            <Route path="events/:id/attendees" element={<Attendees />} />
            <Route path="check-in"             element={<CheckIn />} />
            <Route path="payouts"              element={<OrganizerPayouts />} />
          </Route>

          {/* ── Admin Dashboard ───────────────────── */}
          <Route path="/admin"
            element={<ProtectedRoute roles={['admin']}><AdminLayout /></ProtectedRoute>}>
            <Route index                         element={<AdminDashboard />} />
            <Route path="users"                  element={<AdminUsers />} />
            <Route path="organizer-applications" element={<AdminApplications />} />
            <Route path="events"                 element={<AdminEvents />} />
            <Route path="payouts"                element={<AdminPayouts />} />
            <Route path="reviews"                element={<AdminReviews />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            background: '#1A1A2E',
            color: '#fff',
            borderRadius: '14px',
            fontSize: '13px',
            fontWeight: '600',
            padding: '14px 18px',
            border: '1px solid rgba(255,255,255,0.08)',
            boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
          },
          success: { iconTheme: { primary: '#22C55E', secondary: '#fff' } },
          error:   { iconTheme: { primary: '#EF4444', secondary: '#fff' } },
        }}
      />
    </BrowserRouter>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppRoutes />
    </QueryClientProvider>
  );
}