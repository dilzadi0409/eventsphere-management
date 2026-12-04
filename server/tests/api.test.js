process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key';

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');
const Expo = require('../src/models/Expo');
const Booth = require('../src/models/Booth');
const ExhibitorApplication = require('../src/models/ExhibitorApplication');
const Session = require('../src/models/Session');
const Registration = require('../src/models/Registration');
const Bookmark = require('../src/models/Bookmark');
const Message = require('../src/models/Message');
const Notification = require('../src/models/Notification');
const Feedback = require('../src/models/Feedback');

const TEST_MONGO_URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/eventsphere_test';

describe('EventSphere API Integration Tests', () => {
  let adminToken;
  let exhibitorToken;
  let attendeeToken;
  let expoId;
  let boothId;
  let applicationId;
  let sessionId;

  beforeAll(async () => {
    await connectDB(TEST_MONGO_URI);
    await Promise.all([
      User.deleteMany({}),
      Expo.deleteMany({}),
      Booth.deleteMany({}),
      ExhibitorApplication.deleteMany({}),
      Session.deleteMany({}),
      Registration.deleteMany({}),
      Bookmark.deleteMany({}),
      Message.deleteMany({}),
      Notification.deleteMany({}),
      Feedback.deleteMany({}),
    ]);
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  });

  test('GET /api/health returns 200 OK', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('Auth: registers admin, exhibitor, and attendee users', async () => {
    const adminRes = await request(app).post('/api/auth/register').send({
      name: 'Test Admin',
      email: 'admin@test.com',
      password: 'Password123!',
      role: 'admin',
    });
    expect(adminRes.statusCode).toBe(201);
    expect(adminRes.body.token).toBeDefined();
    adminToken = adminRes.body.token;

    const exRes = await request(app).post('/api/auth/register').send({
      name: 'Test Exhibitor',
      email: 'exhibitor@test.com',
      password: 'Password123!',
      role: 'exhibitor',
      companyName: 'TestCorp',
      category: 'AI',
    });
    expect(exRes.statusCode).toBe(201);
    exhibitorToken = exRes.body.token;

    const attRes = await request(app).post('/api/auth/register').send({
      name: 'Test Attendee',
      email: 'attendee@test.com',
      password: 'Password123!',
      role: 'attendee',
    });
    expect(attRes.statusCode).toBe(201);
    attendeeToken = attRes.body.token;
  });

  test('Auth: rejects duplicate email and invalid password on login', async () => {
    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Dup User',
      email: 'admin@test.com',
      password: 'Password123!',
      role: 'attendee',
    });
    expect(dupRes.statusCode).toBe(409);

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@test.com',
      password: 'WrongPassword',
    });
    expect(badLogin.statusCode).toBe(401);
  });

  test('Auth: forgot password and reset password flow works', async () => {
    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'attendee@test.com' });
    expect(forgotRes.statusCode).toBe(200);
    expect(forgotRes.body.resetToken).toBeDefined();

    const resetRes = await request(app)
      .post(`/api/auth/reset-password/${forgotRes.body.resetToken}`)
      .send({ password: 'NewPassword123!' });
    expect(resetRes.statusCode).toBe(200);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'attendee@test.com',
      password: 'NewPassword123!',
    });
    expect(loginRes.statusCode).toBe(200);
    attendeeToken = loginRes.body.token;
  });

  test('RBAC: blocks non-admin from admin endpoints', async () => {
    const res = await request(app)
      .post('/api/admin/expos')
      .set('Authorization', `Bearer ${attendeeToken}`)
      .send({
        title: 'Unauthorized Expo',
        description: 'Should fail',
        location: 'Nowhere',
        startDate: new Date().toISOString(),
        endDate: new Date().toISOString(),
      });
    expect(res.statusCode).toBe(403);
  });

  test('Admin: creates expo, booth, and session', async () => {
    const start = new Date(Date.now() + 86400000).toISOString();
    const end = new Date(Date.now() + 3 * 86400000).toISOString();

    const expoRes = await request(app)
      .post('/api/admin/expos')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Jest Tech Expo 2026',
        description: 'Automated test trade show',
        theme: 'Cloud & AI',
        location: 'Chicago Convention Center',
        startDate: start,
        endDate: end,
      });
    expect(expoRes.statusCode).toBe(201);
    expoId = expoRes.body.expo._id;

    const boothRes = await request(app)
      .post(`/api/admin/expos/${expoId}/booths`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        boothNumber: 'T101',
        size: 'medium',
        price: 1000,
        position: { row: 1, col: 1, zone: 'Main Hall' },
      });
    expect(boothRes.statusCode).toBe(201);
    boothId = boothRes.body.booth._id;

    const sessionRes = await request(app)
      .post(`/api/admin/expos/${expoId}/sessions`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'API Architecture Keynote',
        topic: 'Systems',
        speaker: { name: 'Dr. Test', title: 'CTO' },
        location: 'Hall A',
        startTime: start,
        endTime: new Date(Date.now() + 90000000).toISOString(),
        capacity: 50,
      });
    expect(sessionRes.statusCode).toBe(201);
    sessionId = sessionRes.body.session._id;
  });

  test('Exhibitor & Admin: apply for expo, approve, reserve & update booth', async () => {
    const appRes = await request(app)
      .post('/api/exhibitor/applications')
      .set('Authorization', `Bearer ${exhibitorToken}`)
      .send({
        expoId,
        companyName: 'TestCorp AI',
        category: 'AI',
        description: 'We build enterprise AI tools.',
        productsServices: 'Vision API, Edge Box',
        contactEmail: 'exhibitor@test.com',
      });
    expect(appRes.statusCode).toBe(201);
    applicationId = appRes.body.application._id;

    const reviewRes = await request(app)
      .put(`/api/admin/applications/${applicationId}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'approved', adminNotes: 'Welcome aboard' });
    expect(reviewRes.statusCode).toBe(200);
    expect(reviewRes.body.application.status).toBe('approved');

    const reserveRes = await request(app)
      .post(`/api/exhibitor/expos/${expoId}/booths/${boothId}/reserve`)
      .set('Authorization', `Bearer ${exhibitorToken}`);
    expect(reserveRes.statusCode).toBe(200);
    expect(reserveRes.body.booth.status).toBe('reserved');

    const updateBoothRes = await request(app)
      .put(`/api/exhibitor/booths/${boothId}`)
      .set('Authorization', `Bearer ${exhibitorToken}`)
      .send({
        productsShowcased: ['Vision API', 'Edge Box'],
        staffInfo: [{ name: 'Sam Lee', role: 'Engineer' }],
      });
    expect(updateBoothRes.statusCode).toBe(200);
    expect(updateBoothRes.body.booth.staffInfo).toHaveLength(1);
  });

  test('Attendee: registers for expo & session, bookmarks session, submits feedback', async () => {
    const regExpoRes = await request(app)
      .post(`/api/attendee/expos/${expoId}/register`)
      .set('Authorization', `Bearer ${attendeeToken}`);
    expect(regExpoRes.statusCode).toBe(201);

    const regSesRes = await request(app)
      .post(`/api/attendee/sessions/${sessionId}/register`)
      .set('Authorization', `Bearer ${attendeeToken}`);
    expect(regSesRes.statusCode).toBe(201);

    const bmRes = await request(app)
      .post(`/api/attendee/sessions/${sessionId}/bookmark`)
      .set('Authorization', `Bearer ${attendeeToken}`);
    expect(bmRes.statusCode).toBe(201);
    expect(bmRes.body.bookmarked).toBe(true);

    const fbRes = await request(app)
      .post('/api/feedback')
      .set('Authorization', `Bearer ${attendeeToken}`)
      .send({
        expoId,
        category: 'general',
        subject: 'Great event platform',
        message: 'Smooth registration flow!',
        rating: 5,
      });
    expect(fbRes.statusCode).toBe(201);
  });

  test('Analytics: admin retrieves overview metrics', async () => {
    const res = await request(app)
      .get('/api/analytics/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.kpis.totalExpos).toBe(1);
    expect(res.body.charts.sessionPopularity.length).toBeGreaterThan(0);
  });
});
