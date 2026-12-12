import request from 'supertest';
import bcrypt from 'bcrypt';
import app from '../../src/app.js';
import User from '../../src/models/User.js';
import Category from '../../src/models/Category.js';
import Event from '../../src/models/Event.js';
import { ROLES, USER_STATUS } from '../../src/constants/roles.js';
import { EVENT_STATUS } from '../../src/constants/statuses.js';
import { clearTestDb, setupTestDb, teardownTestDb } from '../setup/testDb.js';

describe('Platform, Organizer, Admin & Engagement APIs', () => {
  let adminToken;
  let organizerToken;
  let otherOrganizerToken;
  let customerToken;
  let customerUser;
  let event;

  beforeAll(async () => {
    await setupTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
    const passHash = await bcrypt.hash('TestPass!123', 10);

    const [org1, , , cust] = await User.create([
      {
        name: 'Org Alpha',
        email: 'org1@eventify.test',
        passwordHash: passHash,
        role: ROLES.ORGANIZER,
        organizationName: 'Alpha Events',
        isEmailVerified: true
      },
      {
        name: 'Org Beta',
        email: 'org2@eventify.test',
        passwordHash: passHash,
        role: ROLES.ORGANIZER,
        organizationName: 'Beta Events',
        isEmailVerified: true
      },
      {
        name: 'Super Admin',
        email: 'admin@eventify.test',
        passwordHash: passHash,
        role: ROLES.ADMIN,
        isEmailVerified: true
      },
      {
        name: 'Regular Customer',
        email: 'cust@eventify.test',
        passwordHash: passHash,
        role: ROLES.CUSTOMER,
        isEmailVerified: true
      }
    ]);
    customerUser = cust;

    const category = await Category.create({ name: 'Tech & Innovation' });
    event = await Event.create({
      eventCode: 'EVT-PLAT-01',
      title: 'Platform Engineering Conf',
      description: 'Architecture, observability, and reliability talks.',
      category: category._id,
      organizer: org1._id,
      venueName: 'Convention Hub',
      venueAddress: 'Tech Park Road',
      city: 'Pune',
      state: 'Maharashtra',
      country: 'India',
      startDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
      endDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000 + 8 * 3600 * 1000),
      ticketPrice: 1000,
      totalCapacity: 50,
      availableSeats: 50,
      status: EVENT_STATUS.PUBLISHED
    });

    const [o1, o2, adm, cLogin] = await Promise.all([
      request(app).post('/api/auth/login').send({ email: 'org1@eventify.test', password: 'TestPass!123' }),
      request(app).post('/api/auth/login').send({ email: 'org2@eventify.test', password: 'TestPass!123' }),
      request(app).post('/api/auth/login').send({ email: 'admin@eventify.test', password: 'TestPass!123' }),
      request(app).post('/api/auth/login').send({ email: 'cust@eventify.test', password: 'TestPass!123' })
    ]);

    organizerToken = o1.body.data.accessToken;
    otherOrganizerToken = o2.body.data.accessToken;
    adminToken = adm.body.data.accessToken;
    customerToken = cLogin.body.data.accessToken;
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  it('supports profile updates, recently viewed events, wishlist, reviews, and notifications', async () => {
    const profileRes = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ name: 'Updated Customer', phone: '+919876543210', bio: 'Live event enthusiast' });
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.data.name).toBe('Updated Customer');

    const rvParallel = await Promise.all([
      request(app)
        .post(`/api/users/recently-viewed/${event._id}`)
        .set('Authorization', `Bearer ${customerToken}`),
      request(app)
        .post(`/api/users/recently-viewed/${event._id}`)
        .set('Authorization', `Bearer ${customerToken}`)
    ]);
    expect(rvParallel.every((res) => res.status === 200)).toBe(true);

    const rvRes = await request(app)
      .get('/api/users/recently-viewed')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(rvRes.status).toBe(200);
    expect(rvRes.body.data).toHaveLength(1);

    const wishAdd = await request(app)
      .post(`/api/wishlist/${event._id}`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(wishAdd.status).toBe(200);
    expect(wishAdd.body.data.wishlisted).toBe(true);

    const wishList = await request(app)
      .get('/api/wishlist')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(wishList.body.data).toHaveLength(1);

    const reviewRes = await request(app)
      .post(`/api/events/${event._id}/reviews`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ rating: 5, title: 'Outstanding lineup', comment: 'Well organized conference!' });
    expect(reviewRes.status).toBe(201);

    const reviewsGet = await request(app).get(`/api/events/${event._id}/reviews`);
    expect(reviewsGet.status).toBe(200);
    expect(reviewsGet.body.data.reviews).toHaveLength(1);
    expect(reviewsGet.body.data.averageRating).toBe(5);
  });

  it('handles controlled organizer application and admin approval with audit logging', async () => {
    const applyRes = await request(app)
      .post('/api/users/organizer-application')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        organizationName: 'Summit Makers',
        businessEmail: 'hello@summitmakers.test',
        phone: '+919988776655',
        description: 'We organize engineering and product conferences across India.'
      });
    expect(applyRes.status).toBe(201);

    const listApps = await request(app)
      .get('/api/admin/organizer-applications')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(listApps.status).toBe(200);
    expect(listApps.body.data).toHaveLength(1);

    const approveRes = await request(app)
      .patch(`/api/admin/organizer-applications/${applyRes.body.data._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'APPROVED' });
    expect(approveRes.status).toBe(200);

    const updatedUser = await User.findById(customerUser._id);
    expect(updatedUser.role).toBe(ROLES.ORGANIZER);

    const auditRes = await request(app)
      .get('/api/admin/audit-logs')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('enforces organizer dashboard analytics, attendee CSV export, and cross-organizer isolation', async () => {
    // Book a free coupon or standard booking for attendee visibility
    await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ quantity: 2 });

    const overviewRes = await request(app)
      .get('/api/organizer/overview')
      .set('Authorization', `Bearer ${organizerToken}`);
    expect(overviewRes.status).toBe(200);
    expect(overviewRes.body.data.kpis.totalEvents).toBe(1);

    // Other organizer cannot view attendees or export CSV for Org Alpha's event
    const forbiddenAttendees = await request(app)
      .get(`/api/organizer/events/${event._id}/attendees`)
      .set('Authorization', `Bearer ${otherOrganizerToken}`);
    expect(forbiddenAttendees.status).toBe(403);

    const attendeesRes = await request(app)
      .get(`/api/organizer/events/${event._id}/attendees`)
      .set('Authorization', `Bearer ${organizerToken}`);
    expect(attendeesRes.status).toBe(200);
    expect(attendeesRes.body.data).toHaveLength(1);

    const csvRes = await request(app)
      .get(`/api/organizer/events/${event._id}/attendees/export`)
      .set('Authorization', `Bearer ${organizerToken}`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers['content-type']).toContain('text/csv');
    expect(csvRes.text).toContain('Booking Reference');
  });

  it('supports admin KPIs, user suspension, platform settings, and broadcast notifications', async () => {
    const overview = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(overview.status).toBe(200);
    expect(overview.body.data.kpis.totalUsers).toBeGreaterThanOrEqual(4);

    const suspendRes = await request(app)
      .patch(`/api/admin/users/${customerUser._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: USER_STATUS.SUSPENDED });
    expect(suspendRes.status).toBe(200);
    expect(suspendRes.body.data.status).toBe(USER_STATUS.SUSPENDED);

    const settingsRes = await request(app)
      .put('/api/admin/settings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ platformName: 'Eventify Enterprise', bookingReservationMinutes: 20 });
    expect(settingsRes.status).toBe(200);
    expect(settingsRes.body.data.bookingReservationMinutes).toBe(20);

    // Re-activate customer before broadcast so active user receives notification
    await request(app)
      .patch(`/api/admin/users/${customerUser._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: USER_STATUS.ACTIVE });

    const broadcastRes = await request(app)
      .post('/api/admin/notifications/broadcast')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'System Maintenance', message: 'Scheduled maintenance window tonight.' });
    expect(broadcastRes.status).toBe(201);
    expect(broadcastRes.body.data.sentCount).toBeGreaterThanOrEqual(4);

    const newLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'cust@eventify.test', password: 'TestPass!123' });

    const notifRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${newLogin.body.data.accessToken}`);
    expect(notifRes.status).toBe(200);
    expect(notifRes.body.data.notifications.length).toBeGreaterThanOrEqual(1);
  });
});
