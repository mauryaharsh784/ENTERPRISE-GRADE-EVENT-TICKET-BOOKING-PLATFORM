import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { AppRoutes } from '../App';
import { setAccessToken } from '../api/client';
import { authApi, categoriesApi, eventsApi, ticketsApi } from '../api/services';
import { renderWithProviders } from './testUtils';

vi.mock('../api/services', async () => {
  const actual = await vi.importActual('../api/services');
  return {
    ...actual,
    authApi: { ...actual.authApi, me: vi.fn() },
    categoriesApi: { ...actual.categoriesApi, list: vi.fn() },
    eventsApi: {
      ...actual.eventsApi,
      search: vi.fn(),
      getById: vi.fn(),
      similar: vi.fn(),
      reviews: vi.fn()
    },
    ticketsApi: {
      ...actual.ticketsApi,
      mine: vi.fn(),
      getById: vi.fn(),
      downloadPdf: vi.fn()
    },
    wishlistApi: { ...actual.wishlistApi, list: vi.fn().mockResolvedValue({ data: [] }) }
  };
});

describe('Phase 3 Commercial UI Polish', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('displays explicit filter labels, result count, and dismissible active filter chips on /events', async () => {
    const user = userEvent.setup();
    categoriesApi.list.mockResolvedValue({
      data: [{ _id: 'cat1', name: 'Technology', slug: 'technology' }]
    });
    eventsApi.search.mockResolvedValue({
      data: [
        {
          _id: 'ev1',
          eventCode: 'EVT-CLOUD-2027',
          title: 'Cloud Summit',
          venueName: 'BIEC',
          city: 'Bengaluru',
          startDate: new Date(Date.now() + 86400000).toISOString(),
          ticketPrice: 1499,
          availableSeats: 50,
          totalCapacity: 100,
          category: { name: 'Technology' }
        }
      ],
      meta: { page: 1, limit: 12, total: 1, totalPages: 1 }
    });

    renderWithProviders(<AppRoutes />, { route: '/events?q=Cloud' });

    expect(await screen.findByTestId('events-result-count')).toHaveTextContent(
      'Showing 1 of 1 upcoming events'
    );
    expect(screen.getByLabelText(/from date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/to date/i)).toBeInTheDocument();

    const chip = screen.getByRole('button', { name: /keyword: cloud/i });
    expect(chip).toBeInTheDocument();

    await user.click(chip);
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /keyword: cloud/i })).not.toBeInTheDocument();
    });
  });

  it('renders breadcrumb navigation and review empty state on EventDetailsPage', async () => {
    eventsApi.getById.mockResolvedValue({
      data: {
        _id: 'ev1',
        eventCode: 'EVT-CLOUD-2027',
        title: 'Cloud Summit',
        description: 'Cloud engineering event',
        category: { _id: 'cat1', name: 'Technology' },
        venueName: 'BIEC',
        venueAddress: 'Tumkur Rd',
        city: 'Bengaluru',
        state: 'Karnataka',
        country: 'India',
        startDate: new Date(Date.now() + 86400000).toISOString(),
        endDate: new Date(Date.now() + 90000000).toISOString(),
        ticketPrice: 0,
        currency: 'INR',
        totalCapacity: 50,
        availableSeats: 50,
        status: 'PUBLISHED'
      }
    });
    eventsApi.similar.mockResolvedValue({ data: [] });
    eventsApi.reviews.mockResolvedValue({ data: { reviews: [], averageRating: 0, reviewCount: 0 } });

    renderWithProviders(<AppRoutes />, { route: '/events/ev1' });

    const breadcrumb = await screen.findByRole('navigation', { name: /breadcrumb/i });
    expect(breadcrumb).toHaveTextContent('Home');
    expect(breadcrumb).toHaveTextContent('Explore Events');
    expect(breadcrumb).toHaveTextContent('Technology');
    expect(await screen.findByText(/no reviews yet/i)).toBeInTheDocument();
  });

  it('renders redesigned perforated Eventify Pass cards and opens QR preview modal', async () => {
    const user = userEvent.setup();
    setAccessToken('cust-token');
    authApi.me.mockResolvedValue({
      data: { user: { _id: 'u1', name: 'Rohan', email: 'rohan@test.com', role: 'CUSTOMER' } }
    });
    ticketsApi.mine.mockResolvedValue({
      data: [
        {
          _id: 't1',
          ticketCode: 'TKT-PASS-01',
          attendeeName: 'Rohan Kapoor',
          status: 'VALID',
          booking: { bookingReference: 'EVT-BK-999' },
          event: {
            title: 'Open Source Builders Meetup',
            venueName: 'T-Hub',
            city: 'Hyderabad',
            startDate: new Date(Date.now() + 86400000).toISOString()
          }
        }
      ]
    });
    ticketsApi.getById.mockResolvedValue({
      data: {
        ticket: {
          _id: 't1',
          ticketCode: 'TKT-PASS-01',
          attendeeName: 'Rohan Kapoor',
          status: 'VALID',
          event: { title: 'Open Source Builders Meetup' }
        },
        qrCodeDataUrl: 'data:image/png;base64,iVBORw0KGgo='
      }
    });

    renderWithProviders(<AppRoutes />, { route: '/dashboard/tickets' });

    expect(await screen.findByText(/eventify pass/i)).toBeInTheDocument();
    expect(screen.getByText('TKT-PASS-01')).toBeInTheDocument();
    expect(screen.getByText(/T-Hub, Hyderabad/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /view qr/i }));
    expect(await screen.findByAltText(/ticket qr code/i)).toBeInTheDocument();
  });

  it('renders consistent leading icons across all registration form inputs', async () => {
    renderWithProviders(<AppRoutes />, { route: '/register' });

    expect((await screen.findByLabelText(/full name/i, {}, { timeout: 5000 })).className).toContain('pl-9');
    expect(screen.getByLabelText(/email address/i).className).toContain('pl-9');
    expect(screen.getByLabelText(/phone/i).className).toContain('pl-9');
    expect(screen.getByLabelText(/^password$/i).className).toContain('pl-9');
  });
});
