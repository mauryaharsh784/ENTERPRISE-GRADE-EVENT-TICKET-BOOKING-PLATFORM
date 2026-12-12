import { screen } from '@testing-library/react';
import { vi } from 'vitest';
import { AppRoutes } from '../App';
import { renderWithProviders } from './testUtils';

vi.mock('../api/services', async () => {
  const actual = await vi.importActual('../api/services');
  return {
    ...actual,
    categoriesApi: { ...actual.categoriesApi, list: vi.fn().mockResolvedValue({ data: [] }) },
    eventsApi: {
      ...actual.eventsApi,
      featured: vi.fn().mockResolvedValue({ data: [] }),
      trending: vi.fn().mockResolvedValue({ data: [] }),
      search: vi.fn().mockResolvedValue({ data: [] }),
      stats: vi.fn().mockResolvedValue({ data: null })
    }
  };
});

describe('App Homepage smoke test', () => {
  it('renders Eventify brand and hero search', async () => {
    renderWithProviders(<AppRoutes />, { route: '/' });
    expect(await screen.findByRole('heading', { name: /life happens live/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/search events/i)).toBeInTheDocument();
  });
});
