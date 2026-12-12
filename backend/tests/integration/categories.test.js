import request from 'supertest';
import bcrypt from 'bcrypt';
import app from '../../src/app.js';
import User from '../../src/models/User.js';
import { ROLES } from '../../src/constants/roles.js';
import { clearTestDb, setupTestDb, teardownTestDb } from '../setup/testDb.js';

describe('Categories API', () => {
  let adminToken;
  let customerToken;

  beforeAll(async () => {
    await setupTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();

    const adminPass = await bcrypt.hash('AdminPass!123', 10);
    await User.create({
      name: 'Admin User',
      email: 'admin@eventify.test',
      passwordHash: adminPass,
      role: ROLES.ADMIN,
      isEmailVerified: true
    });

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@eventify.test',
      password: 'AdminPass!123'
    });
    adminToken = adminLogin.body.data.accessToken;

    const custReg = await request(app).post('/api/auth/register').send({
      name: 'Customer User',
      email: 'customer@eventify.test',
      password: 'CustomerPass!123'
    });
    customerToken = custReg.body.data.accessToken;
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  it('allows admin to create, list, update, and delete categories while blocking customers', async () => {
    const forbiddenCreate = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ name: 'Music', description: 'Live concerts and festivals' });
    expect(forbiddenCreate.status).toBe(403);

    const createRes = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Music & Concerts', description: 'Live concerts and festivals' });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.slug).toBe('music-concerts');

    const listRes = await request(app).get('/api/categories');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);

    const updateRes = await request(app)
      .put(`/api/categories/${createRes.body.data._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Live Music', isActive: true });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.name).toBe('Live Music');

    const deleteRes = await request(app)
      .delete(`/api/categories/${createRes.body.data._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleteRes.status).toBe(200);
  });
});
