import crypto from 'node:crypto';
import request from 'supertest';
import bcrypt from 'bcrypt';
import app from '../../src/app.js';
import User from '../../src/models/User.js';
import Category from '../../src/models/Category.js';
import Event from '../../src/models/Event.js';
import Ticket from '../../src/models/Ticket.js';
import Refund from '../../src/models/Refund.js';
import { env } from '../../src/config/env.js';
import { ROLES } from '../../src/constants/roles.js';
import { BOOKING_STATUS, EVENT_STATUS, PAYMENT_STATUS, REFUND_STATUS } from '../../src/constants/statuses.js';
import { clearTestDb, setupTestDb, teardownTestDb } from '../setup/testDb.js';

describe('Razorpay Payment & Refund Lifecycle API', () => {
  let organizer;
  let customerToken;
  let adminToken;
  let event;

  beforeAll(async () => {
    await setupTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
    const passHash = await bcrypt.hash('TestPass!123', 10);

    const [orgUser] = await User.create([
      {
        name: 'Organizer',
        email: 'org@eventify.test',
        passwordHash: passHash,
        role: ROLES.ORGANIZER,
        isEmailVerified: true
      },
      {
        name: 'Customer',
        email: 'cust@eventify.test',
        passwordHash: passHash,
        role: ROLES.CUSTOMER,
        isEmailVerified: true
      },
      {
        name: 'Admin',
        email: 'admin@eventify.test',
        passwordHash: passHash,
        role: ROLES.ADMIN,
        isEmailVerified: true
      }
    ]);
    organizer = orgUser;

    const category = await Category.create({ name: 'Music' });
    event = await Event.create({
      eventCode: 'EVT-PAY-01',
      title: 'Symphony Live 2027',
      description: 'Orchestral concert in Mumbai.',
      category: category._id,
      organizer: organizer._id,
      venueName: 'NCPA',
      venueAddress: 'Nariman Point',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      startDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      endDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000 + 3 * 3600 * 1000),
      ticketPrice: 1500,
      totalCapacity: 20,
      availableSeats: 20,
      status: EVENT_STATUS.PUBLISHED
    });

    const [custLogin, adminLogin] = await Promise.all([
      request(app).post('/api/auth/login').send({ email: 'cust@eventify.test', password: 'TestPass!123' }),
      request(app).post('/api/auth/login').send({ email: 'admin@eventify.test', password: 'TestPass!123' })
    ]);

    customerToken = custLogin.body.data.accessToken;
    adminToken = adminLogin.body.data.accessToken;
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  const signRazorpay = (orderId, paymentId) =>
    crypto
      .createHmac('sha256', env.razorpayKeySecret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

  it('creates a Razorpay order without exposing secret keys', async () => {
    const bookRes = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ quantity: 2 });

    const orderRes = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ bookingId: bookRes.body.data._id });

    expect(orderRes.status).toBe(201);
    expect(orderRes.body.data.razorpayOrderId).toBeDefined();
    expect(orderRes.body.data.amountInPaise).toBe(300000);
    expect(orderRes.body.data.keySecret).toBeUndefined();
    expect(JSON.stringify(orderRes.body)).not.toContain(env.razorpayKeySecret);
  });

  it('rejects invalid payment signature and does not confirm booking', async () => {
    const bookRes = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ quantity: 2 });
    const bookingId = bookRes.body.data._id;

    const orderRes = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ bookingId });

    const verifyRes = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        bookingId,
        razorpay_order_id: orderRes.body.data.razorpayOrderId,
        razorpay_payment_id: 'pay_test_invalid_123',
        razorpay_signature: 'tampered_signature_value'
      });

    expect(verifyRes.status).toBe(400);
    expect(verifyRes.body.code).toBe('PAYMENT_SIGNATURE_INVALID');

    const bookingDetails = await request(app)
      .get(`/api/bookings/${bookingId}`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(bookingDetails.body.data.booking.status).toBe(BOOKING_STATUS.PENDING_PAYMENT);
  });

  it('verifies valid signature, issues tickets, and handles duplicate callbacks idempotently', async () => {
    const bookRes = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ quantity: 2 });
    const bookingId = bookRes.body.data._id;

    const orderRes = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ bookingId });
    const orderId = orderRes.body.data.razorpayOrderId;
    const paymentId = 'pay_test_valid_001';
    const signature = signRazorpay(orderId, paymentId);

    const verifyRes = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        bookingId,
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: signature
      });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.booking.status).toBe(BOOKING_STATUS.CONFIRMED);
    expect(verifyRes.body.data.booking.paymentStatus).toBe(PAYMENT_STATUS.PAID);

    // Duplicate callback must remain idempotent
    const dupVerifyRes = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        bookingId,
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: signature
      });
    expect(dupVerifyRes.status).toBe(200);

    const tickets = await Ticket.find({ booking: bookingId });
    expect(tickets).toHaveLength(2);

    const updatedEvent = await Event.findById(event._id);
    expect(updatedEvent.bookingCount).toBe(2);
    expect(updatedEvent.availableSeats).toBe(18);
  });

  it('releases reserved seats when payment fails', async () => {
    const bookRes = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ quantity: 3 });
    const bookingId = bookRes.body.data._id;

    const orderRes = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ bookingId });

    const failRes = await request(app)
      .post('/api/payments/failure')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        bookingId,
        razorpay_order_id: orderRes.body.data.razorpayOrderId,
        reason: 'Card declined by issuer'
      });

    expect(failRes.status).toBe(200);
    expect(failRes.body.data.status).toBe(BOOKING_STATUS.PAYMENT_FAILED);

    const freshEvent = await Event.findById(event._id);
    expect(freshEvent.availableSeats).toBe(20);
  });

  it('transitions paid booking through REFUND_PENDING -> REFUNDED on cancellation and admin refund processing', async () => {
    const bookRes = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ quantity: 2 });
    const bookingId = bookRes.body.data._id;

    const orderRes = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ bookingId });
    const orderId = orderRes.body.data.razorpayOrderId;
    const paymentId = 'pay_test_refund_001';

    await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        bookingId,
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: signRazorpay(orderId, paymentId)
      });

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ reason: 'Unable to attend' });

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.status).toBe(BOOKING_STATUS.REFUND_PENDING);

    const refundDoc = await Refund.findOne({ booking: bookingId });
    expect(refundDoc).not.toBeNull();
    expect(refundDoc.status).toBe(REFUND_STATUS.PENDING);

    const processRes = await request(app)
      .patch(`/api/admin/refunds/${refundDoc._id}/process`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: REFUND_STATUS.PROCESSED });

    expect(processRes.status).toBe(200);
    expect(processRes.body.data.refund.status).toBe(REFUND_STATUS.PROCESSED);
    expect(processRes.body.data.booking.status).toBe(BOOKING_STATUS.REFUNDED);
  });
});
