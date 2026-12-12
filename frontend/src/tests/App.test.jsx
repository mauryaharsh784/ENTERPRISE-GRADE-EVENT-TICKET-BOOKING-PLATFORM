import { screen } from '@testing-library/react';
import { vi } from 'vitest';
import { AppRoutes } from '../App';
import { categoriesApi, eventsApi } from '../api/services';
import { renderWithProviders } from './testUtils';

vi.mock('../api/services', async () => {
  const actual = await vi.importActual('../api/services');
  return {
    ...actual,
    categoriesApi: { ...actual.categoriesApi, list: vi.fn().mockResolvedValue({ data: [] }) },
    eventsApi: {
      ...actual.eventsApi,
      featured: vi.fn().mockResolvedValue({ data: [] }),
      trending: vi.fn().mockResolvedValue({ data: [] })
    }
  };
});

describe('App Homepage smoke test', () => {
  it('renders Eventify brand and hero search', async () => {
    renderWithProviders(<AppRoutes />, { route: '/' });
    expect(await screen.findByRole('heading', { name: /discover unforgettable live events/i })).toBeInTheDocument();
  });
});
