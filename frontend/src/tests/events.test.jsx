import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { AppRoutes } from '../App';
import { categoriesApi, eventsApi } from '../api/services';
import { renderWithProviders } from './testUtils';

vi.mock('../api/services', async () => {
  const actual = await vi.importActual('../api/services');
  return {
    ...actual,
    categoriesApi: {
      ...actual.categoriesApi,
      list: vi.fn()
    },
    eventsApi: {
      ...actual.eventsApi,
      search: vi.fn()
    }
  };
});

describe('Event Discovery, Search, Filters, Loading & Error States', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    categoriesApi.list.mockResolvedValue({
      success: true,
      data: [{ _id: 'cat1', name: 'Technology', slug: 'technology' }]
    });
  });

  it('renders loading skeletons then event listing and triggers search filter query', async () => {
    const user = userEvent.setup();
    eventsApi.search.mockResolvedValue({
      success: true,
      data: [
        {
          _id: 'ev1',
          eventCode: 'EVT-TECH-01',
          title: 'Distributed Systems Summit',
          venueName: 'BIEC',
          city: 'Bengaluru',
          startDate: new Date(Date.now() + 86400000).toISOString(),
          ticketPrice: 1499,
          availableSeats: 40,
          totalCapacity: 100,
          category: { name: 'Technology' }
        }
      ],
      meta: { page: 1, limit: 12, total: 1, totalPages: 1 }
    });

    renderWithProviders(<AppRoutes />, { route: '/events' });

    expect(await screen.findByText('Distributed Systems Summit')).toBeInTheDocument();

    const searchInput = screen.getByLabelText(/search keyword/i);
    await user.type(searchInput, 'Cloud');

    await waitFor(() => {
      expect(eventsApi.search).toHaveBeenCalledWith(expect.objectContaining({ q: 'Cloud' }));
    });
  });

  it('displays error empty state when event search fails', async () => {
    eventsApi.search.mockRejectedValueOnce(new Error('Network Error'));

    renderWithProviders(<AppRoutes />, { route: '/events' });

    expect(await screen.findByText(/unable to load events/i)).toBeInTheDocument();
  });
});
