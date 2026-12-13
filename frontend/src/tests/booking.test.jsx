import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { AppRoutes } from '../App';
import { clearAccessToken, setAccessToken } from '../api/client';
import { authApi, bookingsApi, eventsApi } from '../api/services';
import { renderWithProviders } from './testUtils';

vi.mock('../api/services', async () => {
  const actual = await vi.importActual('../api/services');
  return {
    ...actual,
    authApi: { ...actual.authApi, me: vi.fn() },
    eventsApi: {
      ...actual.eventsApi,
      getById: vi.fn(),
      similar: vi.fn(),
      reviews: vi.fn(),
      book: vi.fn()
    },
    bookingsApi: {
      ...actual.bookingsApi,
      mine: vi.fn(),
      cancel: vi.fn()
    },
    usersApi: { ...actual.usersApi, recordView: vi.fn().mockResolvedValue({}) },
    wishlistApi: { ...actual.wishlistApi, list: vi.fn().mockResolvedValue({ data: [] }) }
  };
});

describe('Ticket Quantity Selection, Booking Workflow & Cancellation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearAccessToken();
    setAccessToken('valid-token');
    authApi.me.mockResolvedValue({
      success: true,
      data: { user: { _id: 'u1', name: 'Rohan', email: 'rohan@test.com', role: 'CUSTOMER' } }
    });
  });

  it('updates ticket quantity and completes a free event booking', async () => {
    const user = userEvent.setup();
    eventsApi.getById.mockResolvedValue({
      data: {
        _id: 'ev1',
        eventCode: 'EVT-FREE-1',
        title: 'Open Source Builders Meetup',
        description: 'Community meetup',
        venueName: 'T-Hub',
        venueAddress: 'Raidurg',
        city: 'Hyderabad',
        state: 'Telangana',
        country: 'India',
        startDate: new Date(Date.now() + 5 * 86400000).toISOString(),
        endDate: new Date(Date.now() + 5 * 86400000 + 3600000).toISOString(),
        ticketPrice: 0,
        currency: 'INR',
        totalCapacity: 50,
        availableSeats: 10,
        status: 'PUBLISHED'
      }
    });
    eventsApi.similar.mockResolvedValue({ data: [] });
    eventsApi.reviews.mockResolvedValue({ data: { reviews: [], averageRating: 0, reviewCount: 0 } });
    eventsApi.book.mockResolvedValue({
      data: {
        _id: 'bk1',
        bookingReference: 'EVT-BK-20261212-ABC',
        quantity: 2,
        status: 'CONFIRMED'
      }
    });

    renderWithProviders(<AppRoutes />, { route: '/events/ev1' });

    expect(
      await screen.findByRole('heading', { name: 'Open Source Builders Meetup' })
    ).toBeInTheDocument();

    await user.click(screen.getByLabelText(/increase ticket quantity/i));
    expect(screen.getByTestId('ticket-quantity')).toHaveTextContent('2');

    await user.click(screen.getByRole('button', { name: /confirm free booking/i }));

    await waitFor(() => {
      expect(eventsApi.book).toHaveBeenCalledWith(
        'ev1',
        expect.objectContaining({ quantity: 2 })
      );
    });
    expect(await screen.findByText(/EVT-BK-20261212-ABC/)).toBeInTheDocument();
  });

  it('allows cancelling a booking through the confirmation modal', async () => {
    const user = userEvent.setup();
    bookingsApi.mine.mockResolvedValue({
      data: [
        {
          _id: 'bk1',
          bookingReference: 'EVT-BK-100',
          quantity: 2,
          totalAmount: 1000,
          status: 'CONFIRMED',
          event: {
            title: 'Indie Concert',
            city: 'Mumbai',
            startDate: new Date(Date.now() + 7 * 86400000).toISOString()
          }
        }
      ],
      meta: { page: 1, limit: 8, total: 1, totalPages: 1 }
    });
    bookingsApi.cancel.mockResolvedValue({ data: { _id: 'bk1', status: 'CANCELLED' } });

    renderWithProviders(<AppRoutes />, { route: '/dashboard/bookings' });

    expect(await screen.findByText('Indie Concert')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /cancel/i }));
    await user.click(screen.getByRole('button', { name: /confirm cancellation/i }));

    await waitFor(() => {
      expect(bookingsApi.cancel).toHaveBeenCalledWith('bk1', '');
    });
  });
});
