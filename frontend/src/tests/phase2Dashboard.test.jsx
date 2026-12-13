import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { clearAccessToken, setAccessToken } from '../api/client';
import { adminApi, authApi } from '../api/services';
import { Navbar } from '../components/layout/Navbar';
import { EmptyState } from '../components/ui/Primitives';
import { AdminEventsPage } from '../pages/admin/AdminDirectoryPages';
import { AdminOverviewPage } from '../pages/admin/AdminOverviewPage';
import { renderWithProviders } from './testUtils';

vi.mock('../api/services', async () => {
  const actual = await vi.importActual('../api/services');
  return {
    ...actual,
    authApi: { ...actual.authApi, me: vi.fn(), refresh: vi.fn().mockRejectedValue(new Error('Guest')), logout: vi.fn() },
    adminApi: {
      ...actual.adminApi,
      overview: vi.fn(),
      events: vi.fn()
    }
  };
});

describe('Phase 2 Dashboard, Navbar & Responsive Table Improvements', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearAccessToken();
    localStorage.clear();
  });

  it('renders compact workspace switcher dropdown for Admin in Navbar', async () => {
    const user = userEvent.setup();
    setAccessToken('admin-token');
    authApi.me.mockResolvedValue({
      data: {
        user: {
          _id: 'a1',
          name: 'Platform Administrator',
          email: 'admin@eventify.com',
          role: 'ADMIN'
        }
      }
    });

    renderWithProviders(<Navbar />);

    const trigger = await screen.findByRole('button', { name: /open workspace menu/i });
    expect(trigger).toBeInTheDocument();

    await user.click(trigger);

    expect(await screen.findByRole('menuitem', { name: /customer portal/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /organizer studio/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /admin console/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /sign out/i })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menuitem', { name: /admin console/i })).not.toBeInTheDocument();
  });

  it('renders embedded EmptyState without outer bordered Card wrapper', () => {
    const { container } = renderWithProviders(
      <EmptyState embedded title="No trend data yet" description="Waiting for bookings" />
    );
    expect(container.firstChild.className).not.toContain('border-[#E5E7EB]');
    expect(screen.getByText('No trend data yet')).toBeInTheDocument();
  });

  it('renders meaningful empty state on AdminOverviewPage when all events have 0 bookings', async () => {
    adminApi.overview.mockResolvedValue({
      data: {
        kpis: {
          totalUsers: 3,
          totalOrganizers: 1,
          totalEvents: 2,
          totalBookings: 0,
          confirmedTickets: 0,
          cancelledBookings: 0,
          grossBookingValue: 0,
          totalRefunds: 0
        },
        monthlyRevenue: [],
        popularEvents: [
          { _id: 'e1', eventCode: 'EVT-1', title: 'Event One', bookingCount: 0 }
        ]
      }
    });

    renderWithProviders(<AdminOverviewPage />);

    expect(await screen.findByText(/no ticket bookings recorded yet/i)).toBeInTheDocument();
  });

  it('renders both mobile cards and desktop table in AdminEventsPage', async () => {
    adminApi.events.mockResolvedValue({
      data: [
        {
          _id: 'e1',
          eventCode: 'EVT-CONF-1',
          title: 'Cloud Architecture Summit',
          organizer: { organizationName: 'Horizon Live' },
          availableSeats: 100,
          totalCapacity: 150,
          status: 'PUBLISHED',
          isFeatured: true
        }
      ],
      meta: { page: 1, limit: 15, total: 1, totalPages: 1 }
    });

    renderWithProviders(<AdminEventsPage />);

    expect(await screen.findAllByText('Cloud Architecture Summit')).toHaveLength(2);
    expect(screen.getByRole('table')).toBeInTheDocument();
  });
});
