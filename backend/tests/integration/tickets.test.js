import request from 'supertest';
import bcrypt from 'bcrypt';
import app from '../../src/app.js';
import User from '../../src/models/User.js';
import Category from '../../src/models/Category.js';
import Event from '../../src/models/Event.js';
import Ticket from '../../src/models/Ticket.js';
import { ROLES } from '../../src/constants/roles.js';
import { EVENT_STATUS, TICKET_STATUS } from '../../src/constants/statuses.js';
import { clearTestDb, setupTestDb, teardownTestDb } from '../setup/testDb.js';

describe('Digital Tickets, QR Verification & PDF Generation API', () => {
  let organizerToken;
  let otherOrganizerToken;
  let customerToken;
  let event;

  beforeAll(async () => {
    await setupTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
    const passHash = await bcrypt.hash('TestPass!123', 10);

    const [org1] = await User.create([
      {
        name: 'Org One',
        email: 'org1@eventify.test',
        passwordHash: passHash,
        role: ROLES.ORGANIZER,
        isEmailVerified: true
      },
      {
        name: 'Org Two',
        email: 'org2@eventify.test',
        passwordHash: passHash,
        role: ROLES.ORGANIZER,
        isEmailVerified: true
      },
      {
        name: 'Ticket Buyer',
        email: 'buyer@eventify.test',
        passwordHash: passHash,
        role: ROLES.CUSTOMER,
        isEmailVerified: true
      }
    ]);

    const category = await Category.create({ name: 'Workshops' });
    event = await Event.create({
      eventCode: 'EVT-TKT-01',
      title: 'Design Systems Masterclass',
      description: 'Hands-on workshop on scalable UI systems.',
      category: category._id,
      organizer: org1._id,
      venueName: 'Studio One',
      venueAddress: 'MG Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      startDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000 + 4 * 3600 * 1000),
      ticketPrice: 0, // free event immediately confirms and generates QR tickets
      totalCapacity: 30,
      availableSeats: 30,
      status: EVENT_STATUS.PUBLISHED
    });

    const [o1, o2, cust] = await Promise.all([
      request(app).post('/api/auth/login').send({ email: 'org1@eventify.test', password: 'TestPass!123' }),
      request(app).post('/api/auth/login').send({ email: 'org2@eventify.test', password: 'TestPass!123' }),
      request(app).post('/api/auth/login').send({ email: 'buyer@eventify.test', password: 'TestPass!123' })
    ]);

    organizerToken = o1.body.data.accessToken;
    otherOrganizerToken = o2.body.data.accessToken;
    customerToken = cust.body.data.accessToken;
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  it('issues non-sensitive QR tickets, serves QR data URL + PDF, and prevents duplicate redemption', async () => {
    const bookRes = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ quantity: 2 });
    expect(bookRes.status).toBe(201);

    const listRes = await request(app)
      .get('/api/tickets/me')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(2);

    const ticketId = listRes.body.data[0]._id;
    const detailRes = await request(app)
      .get(`/api/tickets/${ticketId}`)
      .set('Authorization', `Bearer ${customerToken}`);

    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.qrCodeDataUrl).toMatch(/^data:image\/png;base64,/);

    // Ensure QR payload never contains sensitive PII or secrets
    const dbTicket = await Ticket.findById(ticketId);
    expect(dbTicket.qrPayload).not.toContain('buyer@eventify.test');
    expect(dbTicket.qrPayload).not.toContain('TestPass');

    // Download PDF ticket
    const pdfRes = await request(app)
      .get(`/api/tickets/${ticketId}/pdf`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');
    expect(Buffer.from(pdfRes.body).toString('utf8', 0, 5)).toBe('%PDF-');

    // Other organizer cannot verify/redeem another organizer's ticket
    const forbiddenVerify = await request(app)
      .post('/api/tickets/verify')
      .set('Authorization', `Bearer ${otherOrganizerToken}`)
      .send({ ticketCode: dbTicket.ticketCode, qrSignature: dbTicket.qrSignature, redeem: true });
    expect(forbiddenVerify.status).toBe(403);

    // Owner organizer verifies & redeems ticket
    const redeemRes = await request(app)
      .post('/api/tickets/verify')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({ ticketCode: dbTicket.ticketCode, qrSignature: dbTicket.qrSignature, redeem: true });
    expect(redeemRes.status).toBe(200);
    expect(redeemRes.body.data.ticket.status).toBe(TICKET_STATUS.USED);

    // Duplicate redemption must be blocked
    const dupRedeem = await request(app)
      .post('/api/tickets/verify')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({ ticketCode: dbTicket.ticketCode, qrSignature: dbTicket.qrSignature, redeem: true });
    expect(dupRedeem.status).toBe(409);
    expect(dupRedeem.body.code).toBe('TICKET_ALREADY_USED');
  });
});
