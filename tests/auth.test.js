process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key';
process.env.MONGODB_URI = 'mongodb://localhost:27017/job_application_portal_test';
process.env.MAX_FILE_SIZE_MB = '5';

const request = require('supertest');
const bcrypt = require('bcryptjs');

jest.mock('../src/models/User', () => {
  const mockModel = {
    findOne: jest.fn(),
    findById: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    create: jest.fn(),
  };
  return mockModel;
});

const User = require('../src/models/User');
const app = require('../src/app');

describe('Auth & Health Endpoints', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('GET /api/v1/health returns API status', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
  });

  test('POST /api/v1/auth/register creates a candidate and returns JWT', async () => {
    User.findOne.mockResolvedValue(null);
    User.create.mockResolvedValue({
      _id: '507f1f77bcf86cd799439011',
      name: 'Sujal Patel',
      email: 'sujal@example.com',
      phone: '9876543210',
      resume: null,
      toJSON() {
        return {
          _id: this._id,
          name: this.name,
          email: this.email,
          phone: this.phone,
          resume: this.resume,
        };
      },
    });

    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Sujal Patel',
      email: 'sujal@example.com',
      password: 'Password123',
      phone: '9876543210',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.headers['set-cookie'][0]).toMatch(/^token=.*;.*HttpOnly/i);
    expect(res.body.data.user.email).toBe('sujal@example.com');
    expect(res.body.data.user.password).toBeUndefined();
  });

  test('POST /api/v1/auth/register returns 400 for invalid input', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors.length).toBeGreaterThanOrEqual(2);
  });

  test('POST /api/v1/auth/register returns 409 when email already exists', async () => {
    User.findOne.mockResolvedValue({ _id: '507f1f77bcf86cd799439011' });

    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Sujal Patel',
      email: 'sujal@example.com',
      password: 'Password123',
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/v1/auth/login authenticates valid credentials and rejects bad password', async () => {
    const passwordHash = await bcrypt.hash('Password123', 10);
    const mockUserDoc = {
      _id: '507f1f77bcf86cd799439011',
      name: 'Sujal Patel',
      email: 'sujal@example.com',
      password: passwordHash,
      comparePassword: (plain) => bcrypt.compare(plain, passwordHash),
      toJSON() {
        return {
          _id: this._id,
          name: this.name,
          email: this.email,
        };
      },
    };

    User.findOne.mockReturnValue({
      select: jest.fn().mockResolvedValue(mockUserDoc),
    });

    const okRes = await request(app).post('/api/v1/auth/login').send({
      email: 'sujal@example.com',
      password: 'Password123',
    });

    expect(okRes.status).toBe(200);
    expect(okRes.body.data.token).toBeDefined();
    expect(okRes.headers['set-cookie'][0]).toMatch(/^token=.*;.*HttpOnly/i);

    const badRes = await request(app).post('/api/v1/auth/login').send({
      email: 'sujal@example.com',
      password: 'WrongPassword',
    });

    expect(badRes.status).toBe(401);
  });

  test('GET /api/v1/auth/me authenticates via browser cookie without Bearer header', async () => {
    const unauthRes = await request(app).get('/api/v1/auth/me');
    expect(unauthRes.status).toBe(401);

    User.findOne.mockResolvedValue(null);
    User.create.mockResolvedValue({
      _id: '507f1f77bcf86cd799439011',
      name: 'Sujal Patel',
      email: 'sujal@example.com',
      toJSON() {
        return { _id: this._id, name: this.name, email: this.email };
      },
    });

    const registerRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Sujal Patel',
      email: 'sujal@example.com',
      password: 'Password123',
    });

    User.findById.mockResolvedValue({
      _id: '507f1f77bcf86cd799439011',
      name: 'Sujal Patel',
      email: 'sujal@example.com',
      toJSON() {
        return { _id: this._id, name: this.name, email: this.email };
      },
    });

    const cookieHeader = registerRes.headers['set-cookie'][0].split(';')[0];
    const meViaCookieRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', [cookieHeader]);

    expect(meViaCookieRes.status).toBe(200);
    expect(meViaCookieRes.body.data.user.email).toBe('sujal@example.com');

    const meViaBearerRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${registerRes.body.data.token}`);

    expect(meViaBearerRes.status).toBe(200);
  });

  test('POST /api/v1/auth/logout clears the auth cookie and revokes active tokens', async () => {
    User.findOne.mockResolvedValue(null);
    User.create.mockResolvedValue({
      _id: '507f1f77bcf86cd799439011',
      name: 'Sujal Patel',
      email: 'sujal@example.com',
      tokenVersion: 0,
      toJSON() {
        return { _id: this._id, name: this.name, email: this.email };
      },
    });

    const registerRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Sujal Patel',
      email: 'sujal@example.com',
      password: 'Password123',
    });

    const cookieHeader = registerRes.headers['set-cookie'][0].split(';')[0];
    User.findByIdAndUpdate.mockResolvedValue({ _id: '507f1f77bcf86cd799439011', tokenVersion: 1 });

    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', [cookieHeader]);

    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body.success).toBe(true);
    expect(logoutRes.headers['set-cookie'][0]).toMatch(/^token=;/);
    expect(User.findByIdAndUpdate).toHaveBeenCalledWith('507f1f77bcf86cd799439011', {
      $inc: { tokenVersion: 1 },
    });

    User.findById.mockResolvedValue({
      _id: '507f1f77bcf86cd799439011',
      name: 'Sujal Patel',
      email: 'sujal@example.com',
      tokenVersion: 1,
    });

    const afterLogoutRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${registerRes.body.data.token}`);

    expect(afterLogoutRes.status).toBe(401);
  });
});
