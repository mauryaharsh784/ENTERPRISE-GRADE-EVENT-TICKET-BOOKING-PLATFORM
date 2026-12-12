import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  BarChart3,
  Bell,
  Boxes,
  Calendar,
  Clock,
  CreditCard,
  FileSpreadsheet,
  Heart,
  Layers,
  LayoutDashboard,
  PlusCircle,
  RefreshCw,
  Settings,
  Ticket,
  User,
  UserCheck,
  Users
} from 'lucide-react';
import { MotionConfig } from 'framer-motion';
import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { PublicLayout } from './components/layout/PublicLayout';
import { ScrollToTop } from './components/layout/ScrollHelpers';
import { Skeleton } from './components/ui/Primitives';
import { AuthProvider } from './context/AuthContext';
import { HomePage } from './pages/public/HomePage';

const lazyNamed = (loader, exportName) =>
  lazy(() => loader().then((mod) => ({ default: mod[exportName] })));

const ExploreEventsPage = lazyNamed(() => import('./pages/public/ExploreEventsPage'), 'ExploreEventsPage');
const EventDetailsPage = lazyNamed(() => import('./pages/public/EventDetailsPage'), 'EventDetailsPage');
const CategoriesPage = lazyNamed(() => import('./pages/public/CategoriesPage'), 'CategoriesPage');
const FeaturedEventsPage = lazyNamed(() => import('./pages/public/CollectionPages'), 'FeaturedEventsPage');
const TrendingEventsPage = lazyNamed(() => import('./pages/public/CollectionPages'), 'TrendingEventsPage');
const AboutPage = lazyNamed(() => import('./pages/public/CollectionPages'), 'AboutPage');
const ContactPage = lazyNamed(() => import('./pages/public/CollectionPages'), 'ContactPage');
const HelpCenterPage = lazyNamed(() => import('./pages/public/SupportLegalPages'), 'HelpCenterPage');
const FaqPage = lazyNamed(() => import('./pages/public/SupportLegalPages'), 'FaqPage');
const PrivacyPolicyPage = lazyNamed(() => import('./pages/public/SupportLegalPages'), 'PrivacyPolicyPage');
const TermsPage = lazyNamed(() => import('./pages/public/SupportLegalPages'), 'TermsPage');
const CancellationPolicyPage = lazyNamed(() => import('./pages/public/SupportLegalPages'), 'CancellationPolicyPage');
const RefundPolicyPage = lazyNamed(() => import('./pages/public/SupportLegalPages'), 'RefundPolicyPage');
const LoginPage = lazyNamed(() => import('./pages/public/AuthPages'), 'LoginPage');
const RegisterPage = lazyNamed(() => import('./pages/public/AuthPages'), 'RegisterPage');
const ForgotPasswordPage = lazyNamed(() => import('./pages/public/AuthPages'), 'ForgotPasswordPage');
const ResetPasswordPage = lazyNamed(() => import('./pages/public/AuthPages'), 'ResetPasswordPage');
const VerifyEmailPage = lazyNamed(() => import('./pages/public/AuthPages'), 'VerifyEmailPage');

const CustomerOverviewPage = lazyNamed(() => import('./pages/customer/CustomerOverviewPage'), 'CustomerOverviewPage');
const CustomerBookingsPage = lazyNamed(() => import('./pages/customer/CustomerBookingsPages'), 'CustomerBookingsPage');
const BookingDetailsPage = lazyNamed(() => import('./pages/customer/CustomerBookingsPages'), 'BookingDetailsPage');
const DigitalTicketsPage = lazyNamed(() => import('./pages/customer/CustomerBookingsPages'), 'DigitalTicketsPage');
const CustomerProfilePage = lazyNamed(() => import('./pages/customer/CustomerAccountPages'), 'CustomerProfilePage');
const WishlistPage = lazyNamed(() => import('./pages/customer/CustomerAccountPages'), 'WishlistPage');
const NotificationsPage = lazyNamed(() => import('./pages/customer/CustomerAccountPages'), 'NotificationsPage');
const RecentlyViewedPage = lazyNamed(() => import('./pages/customer/CustomerAccountPages'), 'RecentlyViewedPage');
const AccountSettingsPage = lazyNamed(() => import('./pages/customer/CustomerAccountPages'), 'AccountSettingsPage');

const OrganizerOverviewPage = lazyNamed(() => import('./pages/organizer/OrganizerOverviewPage'), 'OrganizerOverviewPage');
const OrganizerAnalyticsPage = lazyNamed(() => import('./pages/organizer/OrganizerOverviewPage'), 'OrganizerAnalyticsPage');
const OrganizerEventsPage = lazyNamed(() => import('./pages/organizer/OrganizerEventPages'), 'OrganizerEventsPage');
const OrganizerEventFormPage = lazyNamed(() => import('./pages/organizer/OrganizerEventPages'), 'OrganizerEventFormPage');
const OrganizerEventDetailsPage = lazyNamed(() => import('./pages/organizer/OrganizerEventPages'), 'OrganizerEventDetailsPage');
const OrganizerInventoryPage = lazyNamed(() => import('./pages/organizer/OrganizerEventPages'), 'OrganizerInventoryPage');
const OrganizerBookingsPage = lazyNamed(() => import('./pages/organizer/OrganizerOpsPages'), 'OrganizerBookingsPage');
const OrganizerAttendeesPage = lazyNamed(() => import('./pages/organizer/OrganizerOpsPages'), 'OrganizerAttendeesPage');
const OrganizerReportsPage = lazyNamed(() => import('./pages/organizer/OrganizerOpsPages'), 'OrganizerReportsPage');
const OrganizerProfilePage = lazyNamed(() => import('./pages/organizer/OrganizerOpsPages'), 'OrganizerProfilePage');

const AdminOverviewPage = lazyNamed(() => import('./pages/admin/AdminOverviewPage'), 'AdminOverviewPage');
const AdminUsersPage = lazyNamed(() => import('./pages/admin/AdminDirectoryPages'), 'AdminUsersPage');
const AdminOrganizersPage = lazyNamed(() => import('./pages/admin/AdminDirectoryPages'), 'AdminOrganizersPage');
const AdminEventsPage = lazyNamed(() => import('./pages/admin/AdminDirectoryPages'), 'AdminEventsPage');
const AdminBookingsPage = lazyNamed(() => import('./pages/admin/AdminDirectoryPages'), 'AdminBookingsPage');
const AdminCategoriesPage = lazyNamed(() => import('./pages/admin/AdminDirectoryPages'), 'AdminCategoriesPage');
const AdminPaymentsPage = lazyNamed(() => import('./pages/admin/AdminOperationsPages'), 'AdminPaymentsPage');
const AdminRefundsPage = lazyNamed(() => import('./pages/admin/AdminOperationsPages'), 'AdminRefundsPage');
const AdminNotificationsPage = lazyNamed(() => import('./pages/admin/AdminOperationsPages'), 'AdminNotificationsPage');
const AdminReportsPage = lazyNamed(() => import('./pages/admin/AdminOperationsPages'), 'AdminReportsPage');
const AdminSettingsPage = lazyNamed(() => import('./pages/admin/AdminOperationsPages'), 'AdminSettingsPage');

function RouteFallback() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-64 w-full rounded-2xl" />
    </div>
  );
}

const customerNav = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/bookings', label: 'My Bookings', icon: Calendar },
  { to: '/dashboard/tickets', label: 'Digital Tickets', icon: Ticket },
  { to: '/dashboard/wishlist', label: 'Wishlist', icon: Heart },
  { to: '/dashboard/notifications', label: 'Notifications', icon: Bell },
  { to: '/dashboard/recently-viewed', label: 'Recently Viewed', icon: Clock },
  { to: '/dashboard/profile', label: 'My Profile', icon: User },
  { to: '/dashboard/settings', label: 'Account Settings', icon: Settings }
];

const organizerNav = [
  { to: '/organizer', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/organizer/events', label: 'My Events', icon: Calendar },
  { to: '/organizer/events/new', label: 'Create Event', icon: PlusCircle },
  { to: '/organizer/inventory', label: 'Manage Inventory', icon: Boxes },
  { to: '/organizer/bookings', label: 'Manage Bookings', icon: Ticket },
  { to: '/organizer/attendees', label: 'Attendees', icon: Users },
  { to: '/organizer/analytics', label: 'Revenue Analytics', icon: BarChart3 },
  { to: '/organizer/reports', label: 'Export Reports', icon: FileSpreadsheet },
  { to: '/organizer/profile', label: 'Organizer Profile', icon: User }
];

const adminNav = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/organizers', label: 'Organizers', icon: UserCheck },
  { to: '/admin/events', label: 'Events', icon: Calendar },
  { to: '/admin/bookings', label: 'Bookings', icon: Ticket },
  { to: '/admin/categories', label: 'Categories', icon: Layers },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/admin/refunds', label: 'Refunds', icon: RefreshCw },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
  { to: '/admin/settings', label: 'Settings & Logs', icon: Settings }
];

export function AppRoutes() {
  return (
    <MotionConfig reducedMotion="user">
      <ScrollToTop />
      <Suspense fallback={<RouteFallback />}>
        <Routes>
        {/* Public Routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/events" element={<ExploreEventsPage />} />
          <Route path="/events/:id" element={<EventDetailsPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/featured" element={<FeaturedEventsPage />} />
          <Route path="/trending" element={<TrendingEventsPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/help" element={<HelpCenterPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/cancellation-policy" element={<CancellationPolicyPage />} />
          <Route path="/refund-policy" element={<RefundPolicyPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
        </Route>

        {/* Customer Dashboard */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardLayout
                title="Customer Portal"
                subtitle="Tickets & Reservations"
                navItems={customerNav}
              />
            </ProtectedRoute>
          }
        >
          <Route index element={<CustomerOverviewPage />} />
          <Route path="profile" element={<CustomerProfilePage />} />
          <Route path="bookings" element={<CustomerBookingsPage />} />
          <Route path="bookings/:id" element={<BookingDetailsPage />} />
          <Route path="tickets" element={<DigitalTicketsPage />} />
          <Route path="wishlist" element={<WishlistPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="recently-viewed" element={<RecentlyViewedPage />} />
          <Route path="settings" element={<AccountSettingsPage />} />
        </Route>

        {/* Organizer Dashboard */}
        <Route
          path="/organizer"
          element={
            <ProtectedRoute allowedRoles={['ORGANIZER', 'ADMIN']}>
              <DashboardLayout
                title="Organizer Studio"
                subtitle="Events & Revenue"
                navItems={organizerNav}
              />
            </ProtectedRoute>
          }
        >
          <Route index element={<OrganizerOverviewPage />} />
          <Route path="events" element={<OrganizerEventsPage />} />
          <Route path="events/new" element={<OrganizerEventFormPage />} />
          <Route path="events/:id" element={<OrganizerEventDetailsPage />} />
          <Route path="events/:id/edit" element={<OrganizerEventFormPage />} />
          <Route path="inventory" element={<OrganizerInventoryPage />} />
          <Route path="bookings" element={<OrganizerBookingsPage />} />
          <Route path="attendees" element={<OrganizerAttendeesPage />} />
          <Route path="analytics" element={<OrganizerAnalyticsPage />} />
          <Route path="reports" element={<OrganizerReportsPage />} />
          <Route path="profile" element={<OrganizerProfilePage />} />
        </Route>

        {/* Admin Dashboard */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <DashboardLayout
                title="Admin Console"
                subtitle="Platform Governance"
                navItems={adminNav}
              />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminOverviewPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="organizers" element={<AdminOrganizersPage />} />
          <Route path="events" element={<AdminEventsPage />} />
          <Route path="bookings" element={<AdminBookingsPage />} />
          <Route path="categories" element={<AdminCategoriesPage />} />
          <Route path="payments" element={<AdminPaymentsPage />} />
          <Route path="refunds" element={<AdminRefundsPage />} />
          <Route path="notifications" element={<AdminNotificationsPage />} />
          <Route path="reports" element={<AdminReportsPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>
    </MotionConfig>
  );
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30 * 1000
    }
  }
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
          <Toaster
            position="bottom-right"
            richColors
            closeButton
            toastOptions={{
              className: 'shadow-card border border-[#E5E7EB]'
            }}
          />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
