import request from 'supertest';
import bcrypt from 'bcrypt';
import app from '../../src/app.js';
import User from '../../src/models/User.js';
import Category from '../../src/models/Category.js';
import { ROLES } from '../../src/constants/roles.js';
import { EVENT_STATUS } from '../../src/constants/statuses.js';
import { clearTestDb, setupTestDb, teardownTestDb } from '../setup/testDb.js';

describe('Event Management API', () => {
  let organizerOneToken;
  let organizerTwoToken;
  let customerToken;
  let adminToken;
  let musicCategory;
  let techCategory;

  const futureDate = (daysFromNow, hours = 10) => {
    const d = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
    d.setUTCHours(hours, 0, 0, 0);
    return d.toISOString();
  };

  const pastDate = (daysAgo) => {
    return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
  };

  beforeAll(async () => {
    await setupTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
    const passHash = await bcrypt.hash('TestPass!123', 10);

    await User.create([
      {
        name: 'Organizer One',
        email: 'org1@eventify.test',
        passwordHash: passHash,
        role: ROLES.ORGANIZER,
        organizationName: 'Org One Live',
        isEmailVerified: true
      },
      {
        name: 'Organizer Two',
        email: 'org2@eventify.test',
        passwordHash: passHash,
        role: ROLES.ORGANIZER,
        organizationName: 'Org Two Productions',
        isEmailVerified: true
      },
      {
        name: 'Admin User',
        email: 'admin@eventify.test',
        passwordHash: passHash,
        role: ROLES.ADMIN,
        isEmailVerified: true
      },
      {
        name: 'Customer User',
        email: 'cust@eventify.test',
        passwordHash: passHash,
        role: ROLES.CUSTOMER,
        isEmailVerified: true
      }
    ]);

    const [org1Login, org2Login, adminLogin, custLogin] = await Promise.all([
      request(app).post('/api/auth/login').send({ email: 'org1@eventify.test', password: 'TestPass!123' }),
      request(app).post('/api/auth/login').send({ email: 'org2@eventify.test', password: 'TestPass!123' }),
      request(app).post('/api/auth/login').send({ email: 'admin@eventify.test', password: 'TestPass!123' }),
      request(app).post('/api/auth/login').send({ email: 'cust@eventify.test', password: 'TestPass!123' })
    ]);

    organizerOneToken = org1Login.body.data.accessToken;
    organizerTwoToken = org2Login.body.data.accessToken;
    adminToken = adminLogin.body.data.accessToken;
    customerToken = custLogin.body.data.accessToken;

    musicCategory = await Category.create({ name: 'Music', description: 'Concerts & Festivals' });
    techCategory = await Category.create({ name: 'Technology', description: 'Tech Conferences' });
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  const buildEventPayload = (overrides = {}) => ({
    eventCode: 'EVT-TECH-2027',
    title: 'Global Cloud Summit 2027',
    description: 'Enterprise architecture, distributed systems, and cloud engineering conference.',
    category: techCategory._id.toString(),
    venueName: 'Jio World Convention Centre',
    venueAddress: 'G Block BKC, Bandra East',
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    latitude: 19.065,
    longitude: 72.867,
    startDate: futureDate(15, 9),
    endDate: futureDate(15, 18),
    ticketPrice: 1499,
    totalCapacity: 200,
    bannerUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87',
    status: EVENT_STATUS.PUBLISHED,
    ...overrides
  });

  it('creates an event as organizer and blocks customer creation', async () => {
    const custRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(buildEventPayload());
    expect(custRes.status).toBe(403);

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${organizerOneToken}`)
      .send(buildEventPayload());

    expect(res.status).toBe(201);
    expect(res.body.data.eventCode).toBe('EVT-TECH-2027');
    expect(res.body.data.availableSeats).toBe(200);
  });

  it('rejects duplicate event code on create', async () => {
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${organizerOneToken}`)
      .send(buildEventPayload());

    const dupRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${organizerTwoToken}`)
      .send(buildEventPayload({ title: 'Another Summit' }));

    expect(dupRes.status).toBe(409);
    expect(dupRes.body.code).toBe('DUPLICATE_EVENT_CODE');
  });

  it('updates own event, rejects duplicate code on update, and blocks other organizers', async () => {
    const ev1 = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${organizerOneToken}`)
      .send(buildEventPayload({ eventCode: 'EVT-ONE' }));

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${organizerTwoToken}`)
      .send(buildEventPayload({ eventCode: 'EVT-TWO', title: 'Second Event' }));

    // Organizer 2 cannot update Organizer 1's event
    const forbiddenUpdate = await request(app)
      .put(`/api/events/${ev1.body.data._id}`)
      .set('Authorization', `Bearer ${organizerTwoToken}`)
      .send({ title: 'Hijacked Title' });
    expect(forbiddenUpdate.status).toBe(403);

    // Duplicate eventCode during update rejected
    const dupCodeUpdate = await request(app)
      .put(`/api/events/${ev1.body.data._id}`)
      .set('Authorization', `Bearer ${organizerOneToken}`)
      .send({ eventCode: 'EVT-TWO' });
    expect(dupCodeUpdate.status).toBe(409);

    // Valid update by owner succeeds
    const validUpdate = await request(app)
      .put(`/api/events/${ev1.body.data._id}`)
      .set('Authorization', `Bearer ${organizerOneToken}`)
      .send({ title: 'Updated Cloud Summit' });
    expect(validUpdate.status).toBe(200);
    expect(validUpdate.body.data.title).toBe('Updated Cloud Summit');

    // Admin can update any event
    const adminUpdate = await request(app)
      .put(`/api/events/${ev1.body.data._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isFeatured: true });
    expect(adminUpdate.status).toBe(200);
    expect(adminUpdate.body.data.isFeatured).toBe(true);
  });

  it('deletes event when owner or admin requests and adds seats atomically', async () => {
    const ev = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${organizerOneToken}`)
      .send(buildEventPayload({ eventCode: 'EVT-SEATS', totalCapacity: 50 }));

    const addSeatsRes = await request(app)
      .post(`/api/events/${ev.body.data._id}/add-seats`)
      .set('Authorization', `Bearer ${organizerOneToken}`)
      .send({ seats: 25 });
    expect(addSeatsRes.status).toBe(200);
    expect(addSeatsRes.body.data.totalCapacity).toBe(75);
    expect(addSeatsRes.body.data.availableSeats).toBe(75);

    const forbiddenDelete = await request(app)
      .delete(`/api/events/${ev.body.data._id}`)
      .set('Authorization', `Bearer ${organizerTwoToken}`);
    expect(forbiddenDelete.status).toBe(403);

    const deleteRes = await request(app)
      .delete(`/api/events/${ev.body.data._id}`)
      .set('Authorization', `Bearer ${organizerOneToken}`);
    expect(deleteRes.status).toBe(200);
  });

  it('supports search by name, venue, category, date range, price range, and upcoming events only', async () => {
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${organizerOneToken}`)
      .send(
        buildEventPayload({
          eventCode: 'EVT-MUSIC-1',
          title: 'Indie Acoustic Night',
          category: musicCategory._id.toString(),
          venueName: 'Royal Opera House',
          city: 'Mumbai',
          ticketPrice: 750,
          startDate: futureDate(5, 19),
          endDate: futureDate(5, 22)
        })
      );

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${organizerOneToken}`)
      .send(
        buildEventPayload({
          eventCode: 'EVT-TECH-2',
          title: 'AI Engineering Expo',
          category: techCategory._id.toString(),
          venueName: 'Bangalore International Centre',
          city: 'Bengaluru',
          ticketPrice: 3500,
          startDate: futureDate(25, 10),
          endDate: futureDate(25, 18)
        })
      );

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${organizerOneToken}`)
      .send(
        buildEventPayload({
          eventCode: 'EVT-PAST-1',
          title: 'Past Jazz Evening',
          category: musicCategory._id.toString(),
          venueName: 'Blue Frog',
          ticketPrice: 500,
          startDate: pastDate(5),
          endDate: pastDate(4)
        })
      );

    // Search by name (also validates /api/events/search is not shadowed by /:id)
    const byName = await request(app).get('/api/events/search?q=Acoustic');
    expect(byName.status).toBe(200);
    expect(byName.body.data).toHaveLength(1);
    expect(byName.body.data[0].eventCode).toBe('EVT-MUSIC-1');

    // Search by venue
    const byVenue = await request(app).get('/api/events/search?venue=Bangalore');
    expect(byVenue.status).toBe(200);
    expect(byVenue.body.data).toHaveLength(1);
    expect(byVenue.body.data[0].eventCode).toBe('EVT-TECH-2');

    // Search by category
    const byCategory = await request(app).get(
      `/api/events/search?category=${musicCategory._id.toString()}`
    );
    expect(byCategory.status).toBe(200);
    expect(byCategory.body.data).toHaveLength(1); // Past event excluded!

    // Search by date range
    const byDateRange = await request(app).get(
      `/api/events/search?startDate=${futureDate(20)}&endDate=${futureDate(30)}`
    );
    expect(byDateRange.status).toBe(200);
    expect(byDateRange.body.data).toHaveLength(1);
    expect(byDateRange.body.data[0].eventCode).toBe('EVT-TECH-2');

    // Search by price range
    const byPrice = await request(app).get('/api/events/search?minPrice=500&maxPrice=1000');
    expect(byPrice.status).toBe(200);
    expect(byPrice.body.data).toHaveLength(1);
    expect(byPrice.body.data[0].eventCode).toBe('EVT-MUSIC-1');

    // Upcoming events listing excludes past events
    const upcoming = await request(app).get('/api/events');
    expect(upcoming.status).toBe(200);
    expect(upcoming.body.data).toHaveLength(2);

    // Pricing filter (free vs paid) and public discovery stats
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${organizerOneToken}`)
      .send(
        buildEventPayload({
          eventCode: 'EVT-FREE-DEMO',
          title: 'Community Open Meetup',
          category: techCategory._id.toString(),
          city: 'Pune',
          ticketPrice: 0,
          startDate: futureDate(5, 18),
          endDate: futureDate(5, 20)
        })
      );

    const freeRes = await request(app).get('/api/events/search?pricing=free');
    expect(freeRes.status).toBe(200);
    expect(freeRes.body.data).toHaveLength(1);
    expect(freeRes.body.data[0].eventCode).toBe('EVT-FREE-DEMO');

    const paidRes = await request(app).get('/api/events/search?pricing=paid');
    expect(paidRes.status).toBe(200);
    expect(paidRes.body.data).toHaveLength(2);

    const statsRes = await request(app).get('/api/events/stats');
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.data.upcomingEvents).toBe(3);
    expect(statsRes.body.data.activeCategories).toBe(2);
    expect(statsRes.body.data.topCities.length).toBeGreaterThanOrEqual(2);

    const catRes = await request(app).get('/api/categories');
    expect(catRes.status).toBe(200);
    const techEntry = catRes.body.data.find((c) => c._id === techCategory._id.toString());
    expect(techEntry.eventCount).toBe(2);

    const newsletterRes = await request(app)
      .post('/api/newsletter/subscribe')
      .send({ email: 'subscriber@example.com' });
    expect(newsletterRes.status).toBe(201);
    expect(newsletterRes.body.data.subscribed).toBe(true);

    const newsletterDupRes = await request(app)
      .post('/api/newsletter/subscribe')
      .send({ email: 'subscriber@example.com' });
    expect(newsletterDupRes.status).toBe(200);
    expect(newsletterDupRes.body.data.alreadySubscribed).toBe(true);
  });
});
