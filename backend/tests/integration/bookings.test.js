import request from 'supertest';
import bcrypt from 'bcrypt';
import app from '../../src/app.js';
import User from '../../src/models/User.js';
import Category from '../../src/models/Category.js';
import Event from '../../src/models/Event.js';
import { ROLES } from '../../src/constants/roles.js';
import { BOOKING_STATUS, EVENT_STATUS } from '../../src/constants/statuses.js';
import { clearTestDb, setupTestDb, teardownTestDb } from '../setup/testDb.js';

describe('Booking & Cancellation Engine API', () => {
  let organizer;
  let customerOneToken;
  let customerTwoToken;
  let category;

  const futureDate = (daysFromNow) =>
    new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();

  beforeAll(async () => {
    await setupTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
    const passHash = await bcrypt.hash('TestPass!123', 10);

    const [orgUser] = await User.create([
      {
        name: 'Event Organizer',
        email: 'org@eventify.test',
        passwordHash: passHash,
        role: ROLES.ORGANIZER,
        isEmailVerified: true
      },
      {
        name: 'Customer One',
        email: 'c1@eventify.test',
        passwordHash: passHash,
        role: ROLES.CUSTOMER,
        isEmailVerified: true
      },
      {
        name: 'Customer Two',
        email: 'c2@eventify.test',
        passwordHash: passHash,
        role: ROLES.CUSTOMER,
        isEmailVerified: true
      }
    ]);
    organizer = orgUser;

    category = await Category.create({ name: 'Conferences' });

    const [c1Login, c2Login] = await Promise.all([
      request(app).post('/api/auth/login').send({ email: 'c1@eventify.test', password: 'TestPass!123' }),
      request(app).post('/api/auth/login').send({ email: 'c2@eventify.test', password: 'TestPass!123' })
    ]);

    customerOneToken = c1Login.body.data.accessToken;
    customerTwoToken = c2Login.body.data.accessToken;
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  const createSampleEvent = async (overrides = {}) => {
    return Event.create({
      eventCode: `EVT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      title: 'Enterprise Tech Summit',
      description: 'Deep dive into distributed systems and transactional booking.',
      category: category._id,
      organizer: organizer._id,
      venueName: 'Grand Auditorium',
      venueAddress: '100 Main Street',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      startDate: futureDate(10),
      endDate: futureDate(11),
      ticketPrice: 1200,
      totalCapacity: 10,
      availableSeats: 10,
      status: EVENT_STATUS.PUBLISHED,
      ...overrides
    });
  };

  describe('Booking Rules & Inventory Consistency', () => {
    it('books 1 ticket and multiple tickets, calculating server-side snapshot prices', async () => {
      const event = await createSampleEvent({ ticketPrice: 500, totalCapacity: 10, availableSeats: 10 });

      const oneTicketRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${customerOneToken}`)
        .send({ quantity: 1, ticketPrice: 1, totalAmount: 1 }); // tampered client price must be ignored

      expect(oneTicketRes.status).toBe(201);
      expect(oneTicketRes.body.data.quantity).toBe(1);
      expect(oneTicketRes.body.data.ticketPriceSnapshot).toBe(500);
      expect(oneTicketRes.body.data.totalAmount).toBe(500);

      const multiTicketRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${customerOneToken}`)
        .send({ quantity: 3 });

      expect(multiTicketRes.status).toBe(201);
      expect(multiTicketRes.body.data.quantity).toBe(3);
      expect(multiTicketRes.body.data.totalAmount).toBe(1500);

      const updatedEvent = await Event.findById(event._id);
      expect(updatedEvent.availableSeats).toBe(6);
    });

    it('rejects zero, negative, and decimal ticket quantities without changing inventory', async () => {
      const event = await createSampleEvent({ totalCapacity: 10, availableSeats: 10 });

      for (const badQty of [0, -2, 1.5, 'abc']) {
        const res = await request(app)
          .post(`/api/events/${event._id}/book`)
          .set('Authorization', `Bearer ${customerOneToken}`)
          .send({ quantity: badQty });
        expect(res.status).toBe(400);
      }

      const fresh = await Event.findById(event._id);
      expect(fresh.availableSeats).toBe(10);
    });

    it('rejects insufficient seats and sold-out events', async () => {
      const event = await createSampleEvent({ totalCapacity: 3, availableSeats: 3 });

      const tooManyRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${customerOneToken}`)
        .send({ quantity: 4 });
      expect(tooManyRes.status).toBe(409);

      // Book all 3 seats
      const exactRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${customerOneToken}`)
        .send({ quantity: 3 });
      expect(exactRes.status).toBe(201);

      // Next booking fails because event is sold out
      const soldOutRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${customerTwoToken}`)
        .send({ quantity: 1 });
      expect(soldOutRes.status).toBe(409);

      const fresh = await Event.findById(event._id);
      expect(fresh.availableSeats).toBe(0);
    });

    it('rejects booking for past events and cancelled events', async () => {
      const pastEvent = await createSampleEvent({
        startDate: new Date(Date.now() - 48 * 60 * 60 * 1000),
        endDate: new Date(Date.now() - 24 * 60 * 60 * 1000)
      });

      const pastRes = await request(app)
        .post(`/api/events/${pastEvent._id}/book`)
        .set('Authorization', `Bearer ${customerOneToken}`)
        .send({ quantity: 1 });
      expect([400, 409]).toContain(pastRes.status);

      const cancelledEvent = await createSampleEvent({ status: EVENT_STATUS.CANCELLED });
      const cancelRes = await request(app)
        .post(`/api/events/${cancelledEvent._id}/book`)
        .set('Authorization', `Bearer ${customerOneToken}`)
        .send({ quantity: 1 });
      expect([400, 409]).toContain(cancelRes.status);
    });

    it('prevents overbooking under concurrent booking requests', async () => {
      const event = await createSampleEvent({ totalCapacity: 5, availableSeats: 5 });

      // 5 concurrent requests each asking for 2 seats (10 requested vs 5 available)
      const attempts = Array.from({ length: 5 }).map((_, idx) =>
        request(app)
          .post(`/api/events/${event._id}/book`)
          .set('Authorization', `Bearer ${idx % 2 === 0 ? customerOneToken : customerTwoToken}`)
          .send({ quantity: 2 })
      );

      const results = await Promise.all(attempts);
      const successes = results.filter((r) => r.status === 201);
      const conflicts = results.filter((r) => r.status === 409);

      expect(successes.length).toBe(2);
      expect(conflicts.length).toBe(3);

      const fresh = await Event.findById(event._id);
      expect(fresh.availableSeats).toBe(1);
    });

    it('honors idempotencyKey to prevent duplicate booking on retry', async () => {
      const event = await createSampleEvent({ totalCapacity: 10, availableSeats: 10 });

      const first = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${customerOneToken}`)
        .send({ quantity: 2, idempotencyKey: 'idem-key-001' });

      const retry = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${customerOneToken}`)
        .send({ quantity: 2, idempotencyKey: 'idem-key-001' });

      expect(first.status).toBe(201);
      expect(retry.status).toBe(200);
      expect(retry.body.data._id).toBe(first.body.data._id);

      const fresh = await Event.findById(event._id);
      expect(fresh.availableSeats).toBe(8);
    });
  });

  describe('Booking Cancellation Rules', () => {
    it('allows owner to cancel before event starts, restores seats, and keeps price snapshot unchanged', async () => {
      const event = await createSampleEvent({ ticketPrice: 1000, totalCapacity: 10, availableSeats: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${customerOneToken}`)
        .send({ quantity: 4 });
      const bookingId = bookRes.body.data._id;

      // Price changes later on event
      await Event.findByIdAndUpdate(event._id, { ticketPrice: 2500 });

      // Unauthorized user cannot cancel
      const unauthCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${customerTwoToken}`)
        .send({ reason: 'Not my booking' });
      expect(unauthCancel.status).toBe(403);

      // Owner cancels
      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${customerOneToken}`)
        .send({ reason: 'Schedule conflict' });

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.status).toBe(BOOKING_STATUS.CANCELLED);
      expect(cancelRes.body.data.ticketPriceSnapshot).toBe(1000);
      expect(cancelRes.body.data.totalAmount).toBe(4000);

      const freshEvent = await Event.findById(event._id);
      expect(freshEvent.availableSeats).toBe(10);

      // Double cancellation rejected and does not over-restore seats
      const doubleCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${customerOneToken}`);
      expect(doubleCancel.status).toBe(409);

      const afterDouble = await Event.findById(event._id);
      expect(afterDouble.availableSeats).toBe(10);
    });

    it('rejects cancellation after event has already started', async () => {
      const event = await createSampleEvent({ totalCapacity: 10, availableSeats: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${customerOneToken}`)
        .send({ quantity: 2 });

      // Move event startDate to the past
      await Event.findByIdAndUpdate(event._id, {
        startDate: new Date(Date.now() - 60 * 60 * 1000)
      });

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookRes.body.data._id}/cancel`)
        .set('Authorization', `Bearer ${customerOneToken}`);

      expect([400, 409]).toContain(cancelRes.status);
    });
  });
});
