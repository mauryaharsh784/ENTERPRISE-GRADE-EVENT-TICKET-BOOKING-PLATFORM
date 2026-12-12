import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { AppRoutes } from '../App';
import { categoriesApi, eventsApi, newsletterApi } from '../api/services';
import { AdaptiveEventCollection, EventCard } from '../components/events/EventCard';
import { Footer } from '../components/layout/Footer';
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
      featured: vi.fn(),
      trending: vi.fn(),
      search: vi.fn(),
      stats: vi.fn(),
      getById: vi.fn(),
      similar: vi.fn(),
      reviews: vi.fn()
    },
    newsletterApi: {
      ...actual.newsletterApi,
      subscribe: vi.fn()
    }
  };
});

describe('Commercial 10/10 UI/UX Redesign Regression Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    categoriesApi.list.mockResolvedValue({
      success: true,
      data: [
        {
          _id: 'cat-tech',
          name: 'Technology & AI',
          slug: 'tech-ai-summits',
          description: 'Developer conferences, AI summits, and cloud architecture bootcamps.',
          icon: 'Cpu',
          eventCount: 5
        },
        {
          _id: 'cat-music',
          name: 'Music & Concerts',
          slug: 'music-concerts',
          description: 'Arena concerts, indie sessions, and electronic showcases.',
          icon: 'Music2',
          eventCount: 3
        }
      ]
    });
    const futureDate = new Date(Date.now() + 3 * 86400000).toISOString();
    const baseEvent = {
      _id: 'ev-demo-1',
      eventCode: 'EVT-DEMO-01',
      title: 'AI Engineering Summit Bengaluru',
      description: 'Deep technical talks and architecture sessions.',
      venueName: 'KTPO Convention Centre',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      startDate: futureDate,
      endDate: new Date(Date.now() + 3 * 86400000 + 7200000).toISOString(),
      ticketPrice: 1499,
      currency: 'INR',
      totalCapacity: 300,
      availableSeats: 42,
      status: 'PUBLISHED',
      isFeatured: true,
      category: { _id: 'cat-tech', name: 'Technology & AI', slug: 'tech-ai-summits' }
    };
    eventsApi.featured.mockResolvedValue({ success: true, data: [baseEvent] });
    eventsApi.trending.mockResolvedValue({ success: true, data: [baseEvent] });
    eventsApi.search.mockResolvedValue({
      success: true,
      data: [baseEvent],
      meta: { page: 1, limit: 12, total: 1, totalPages: 1 }
    });
    eventsApi.stats.mockResolvedValue({
      success: true,
      data: {
        upcomingEvents: 26,
        activeCategories: 10,
        citiesCount: 10,
        topCities: [{ city: 'Bengaluru', count: 5 }]
      }
    });
    eventsApi.getById.mockResolvedValue({ success: true, data: baseEvent });
    eventsApi.similar.mockResolvedValue({ success: true, data: [] });
    eventsApi.reviews.mockResolvedValue({
      success: true,
      data: { reviews: [], averageRating: 0, reviewCount: 0 }
    });
    newsletterApi.subscribe.mockResolvedValue({
      success: true,
      message: 'Subscribed! Weekly event highlights will arrive in your inbox.'
    });
  });

  it('hides technical event codes on public EventCards and renders customer-friendly CTAs across variants', () => {
    const futureDate = new Date(Date.now() + 86400000).toISOString();
    const { unmount } = renderWithProviders(
      <EventCard
        variant="standard"
        event={{
          _id: 'ev1',
          eventCode: 'EVT-LOW-1',
          title: 'Low Inventory Concert',
          venueName: 'NSCI Dome',
          city: 'Mumbai',
          startDate: futureDate,
          ticketPrice: 1999,
          totalCapacity: 100,
          availableSeats: 4,
          status: 'PUBLISHED',
          category: { name: 'Music & Concerts' }
        }}
      />
    );

    expect(screen.queryByText(/EVT-LOW-1/i)).not.toBeInTheDocument();
    expect(screen.getAllByText('₹1,999')).toHaveLength(1);
    expect(screen.getByText('Only 4 left')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /book now/i })).toHaveAttribute('href', '/events/ev1');

    unmount();
    const { unmount: unmountFree } = renderWithProviders(
      <EventCard
        variant="horizontal"
        event={{
          _id: 'ev-free',
          eventCode: 'EVT-FREE-1',
          title: 'Open Source Evening',
          venueName: '91springboard',
          city: 'Bengaluru',
          startDate: futureDate,
          ticketPrice: 0,
          totalCapacity: 60,
          availableSeats: 25,
          status: 'PUBLISHED'
        }}
      />
    );

    expect(screen.queryByText(/EVT-FREE-1/i)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /reserve free pass/i })).toHaveAttribute('href', '/events/ev-free');

    unmountFree();
    renderWithProviders(
      <EventCard
        event={{
          _id: 'ev2',
          eventCode: 'EVT-SOLD-1',
          title: 'Sold Out Show',
          venueName: 'NSCI Dome',
          city: 'Mumbai',
          startDate: futureDate,
          ticketPrice: 999,
          totalCapacity: 50,
          availableSeats: 0,
          status: 'PUBLISHED'
        }}
      />
    );

    const soldOutButtons = screen.getAllByRole('button', { name: /sold out/i });
    expect(soldOutButtons[soldOutButtons.length - 1]).toBeDisabled();
  });

  it('renders a single weekend/collection event as a full-width spotlight without empty grid gaps', () => {
    const futureDate = new Date(Date.now() + 86400000).toISOString();
    renderWithProviders(
      <AdaptiveEventCollection
        events={[
          {
            _id: 'ev-single',
            eventCode: 'EVT-SINGLE-1',
            title: 'Single Weekend Spotlight Show',
            description: 'Curated full-width editorial card test.',
            venueName: 'Prithvi Theatre',
            city: 'Mumbai',
            startDate: futureDate,
            ticketPrice: 799,
            availableSeats: 30,
            totalCapacity: 100,
            status: 'PUBLISHED'
          }
        ]}
      />
    );

    expect(screen.getByText('Single Weekend Spotlight Show')).toBeInTheDocument();
    expect(screen.getByText('Curated full-width editorial card test.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /get tickets/i })).toHaveAttribute('href', '/events/ev-single');
  });

  it('renders editorial HomePage hero, location-honest Upcoming section, and submits newsletter', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: '/' });

    expect(await screen.findByText(/life happens/i)).toBeInTheDocument();
    expect(screen.getByText(/discover experiences worth showing up for/i)).toBeInTheDocument();
    expect(screen.getByText(/upcoming events across india/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^mumbai$/i }));
    expect(await screen.findByText(/upcoming events in mumbai/i)).toBeInTheDocument();

    const emailInput = screen.getByLabelText(/newsletter email address/i);
    await user.type(emailInput, 'discover@eventify.com');
    await user.click(screen.getByRole('button', { name: /^subscribe$/i }));

    await waitFor(() => {
      expect(newsletterApi.subscribe).toHaveBeenCalledWith('discover@eventify.com');
    });
  });

  it('renders CategoriesPage with visual cards and real event counts instead of plain text initials', async () => {
    renderWithProviders(<AppRoutes />, { route: '/categories' });

    expect(await screen.findByText('5 events', {}, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getByText('3 events')).toBeInTheDocument();
    expect(screen.queryByText(/^TE$/)).not.toBeInTheDocument();
    expect(screen.queryByText(/^MU$/)).not.toBeInTheDocument();
  });

  it('triggers free, weekend, and drawer filters on ExploreEventsPage', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: '/events' });

    await screen.findAllByText('AI Engineering Summit Bengaluru', {}, { timeout: 5000 });
    await user.click(screen.getByRole('button', { name: /^free events$/i }));
    await user.click(screen.getByRole('button', { name: /this weekend/i }));
    await user.click(screen.getByRole('button', { name: /^filters(\s*\(\d+\))?$/i }));

    expect(screen.getByLabelText(/sort events/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(eventsApi.search).toHaveBeenCalledWith(
        expect.objectContaining({ pricing: 'free', weekend: 'true' })
      );
    });
  });

  it('renders EventDetailsPage without technical eventCode badge and displays Cancellation & FAQs', async () => {
    renderWithProviders(<AppRoutes />, { route: '/events/ev-demo-1' });

    expect(await screen.findByText(/flexible pre-event cancellation/i, {}, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getByText(/booking & event faqs/i)).toBeInTheDocument();
    expect(screen.queryByText('EVT-DEMO-01')).not.toBeInTheDocument();
  });

  it('renders valid policy and help links in Footer with no dead anchors or unverified emails', () => {
    renderWithProviders(<Footer />);

    const expectedPaths = [
      '/contact',
      '/help',
      '/faq',
      '/privacy',
      '/terms',
      '/cancellation-policy',
      '/refund-policy'
    ];
    for (const path of expectedPaths) {
      expect(document.querySelector(`a[href="${path}"]`)).toBeInTheDocument();
    }
    expect(document.querySelectorAll('a[href="#"]')).toHaveLength(0);
    expect(document.querySelectorAll('a[href^="mailto:support@"]')).toHaveLength(0);
  });
});
