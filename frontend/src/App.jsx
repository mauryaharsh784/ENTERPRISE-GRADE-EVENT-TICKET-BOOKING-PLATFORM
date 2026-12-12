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
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { PublicLayout } from './components/layout/PublicLayout';
import { AuthProvider } from './context/AuthContext';
import {
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
  VerifyEmailPage
} from './pages/public/AuthPages';
import { CategoriesPage } from './pages/public/CategoriesPage';
import {
  AboutPage,
  ContactPage,
  FeaturedEventsPage,
  TrendingEventsPage
} from './pages/public/CollectionPages';
import { EventDetailsPage } from './pages/public/EventDetailsPage';
import { ExploreEventsPage } from './pages/public/ExploreEventsPage';
import { HomePage } from './pages/public/HomePage';
import {
  AccountSettingsPage,
  CustomerProfilePage,
  NotificationsPage,
  RecentlyViewedPage,
  WishlistPage
} from './pages/customer/CustomerAccountPages';
import {
  BookingDetailsPage,
  CustomerBookingsPage,
  DigitalTicketsPage
} from './pages/customer/CustomerBookingsPages';
import { CustomerOverviewPage } from './pages/customer/CustomerOverviewPage';
import {
  OrganizerEventDetailsPage,
  OrganizerEventFormPage,
  OrganizerEventsPage,
  OrganizerInventoryPage
} from './pages/organizer/OrganizerEventPages';
import {
  OrganizerAttendeesPage,
  OrganizerBookingsPage,
  OrganizerProfilePage,
  OrganizerReportsPage
} from './pages/organizer/OrganizerOpsPages';
import {
  OrganizerAnalyticsPage,
  OrganizerOverviewPage
} from './pages/organizer/OrganizerOverviewPage';
import {
  AdminBookingsPage,
  AdminCategoriesPage,
  AdminEventsPage,
  AdminOrganizersPage,
  AdminUsersPage
} from './pages/admin/AdminDirectoryPages';
import {
  AdminNotificationsPage,
  AdminPaymentsPage,
  AdminRefundsPage,
  AdminReportsPage,
  AdminSettingsPage
} from './pages/admin/AdminOperationsPages';
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';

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
          <Toaster position="top-right" richColors />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
