import { screen } from '@testing-library/react';
import { vi } from 'vitest';
import { EventCard } from '../components/events/EventCard';
import { AdminOverviewPage } from '../pages/admin/AdminOverviewPage';
import { OrganizerOverviewPage } from '../pages/organizer/OrganizerOverviewPage';
import { adminApi, organizerApi } from '../api/services';
import { formatCurrency, formatMoney } from '../utils/formatters';
import { renderWithProviders } from './testUtils';

vi.mock('../api/services', async () => {
  const actual = await vi.importActual('../api/services');
  return {
    ...actual,
    adminApi: {
      ...actual.adminApi,
      overview: vi.fn()
    },
    organizerApi: {
      ...actual.organizerApi,
      overview: vi.fn()
    }
  };
});

describe('Phase 1 Critical Fixes', () => {
  it('formats zero monetary metrics as ₹0 while keeping zero ticket prices as Free', () => {
    expect(formatMoney(0)).toBe('₹0');
    expect(formatMoney(2499)).toBe('₹2,499');
    expect(formatCurrency(0)).toBe('Free');
    expect(formatCurrency(1499)).toBe('₹1,499');
  });

  it('renders ₹0 instead of Free on AdminOverviewPage monetary KPIs', async () => {
    adminApi.overview.mockResolvedValue({
      data: {
        kpis: {
          totalUsers: 3,
          totalOrganizers: 1,
          totalEvents: 4,
          totalBookings: 0,
          confirmedTickets: 0,
          cancelledBookings: 0,
          grossBookingValue: 0,
          totalRefunds: 0
        },
        monthlyRevenue: [],
        popularEvents: []
      }
    });

    renderWithProviders(<AdminOverviewPage />);

    expect(await screen.findByText(/gross booking value/i)).toBeInTheDocument();
    expect(screen.getAllByText('₹0')).toHaveLength(2);
    expect(screen.queryByText('Free')).not.toBeInTheDocument();
  });

  it('renders ₹0 instead of Free on OrganizerOverviewPage Gross Revenue KPI', async () => {
    organizerApi.overview.mockResolvedValue({
      data: {
        kpis: {
          totalEvents: 2,
          upcomingEvents: 2,
          totalTicketsSold: 0,
          availableTickets: 200,
          totalRevenue: 0
        },
        bookingTrends: [],
        eventPerformance: []
      }
    });

    renderWithProviders(<OrganizerOverviewPage />);

    expect(await screen.findByText(/gross revenue/i)).toBeInTheDocument();
    expect(screen.getByText('₹0')).toBeInTheDocument();
    expect(screen.queryByText('Free')).not.toBeInTheDocument();
  });

  it('renders EventCard Featured badge with opaque high-contrast background and white text', () => {
    renderWithProviders(
      <EventCard
        event={{
          _id: 'ev1',
          eventCode: 'EVT-01',
          title: 'Design Workshop',
          venueName: 'Habitat',
          city: 'Delhi',
          startDate: new Date().toISOString(),
          ticketPrice: 0,
          availableSeats: 10,
          isFeatured: true,
          category: { name: 'Design' }
        }}
      />
    );

    const featuredBadge = screen.getByText('Featured');
    expect(featuredBadge.className).toContain('!bg-[#6D4AFF]');
    expect(featuredBadge.className).toContain('!text-white');
  });
});
