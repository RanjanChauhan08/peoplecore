const request = require('supertest');

jest.mock('../src/config/db', () => ({ query: jest.fn() }));
process.env.JWT_ACCESS_SECRET = 'test-secret';

const { query } = require('../src/config/db');
const app = require('../src/app');

describe('POST /api/v1/auth/login', () => {
  afterEach(() => jest.clearAllMocks());

  it('rejects malformed email with 400 (input validation)', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'not-an-email', password: 'x' });
    expect(res.status).toBe(400);
  });

  it('rejects unknown user with 401, no stack trace leaked', async () => {
    query.mockResolvedValueOnce({ rows: [] });
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'nouser@test.com', password: 'whatever1' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('invalid_credentials');
    expect(res.body.error.message).not.toMatch(/at Object|node_modules/);
  });

  it('issues tokens for a valid user + correct password', async () => {
    const bcrypt = require('bcryptjs');
    const hash = await bcrypt.hash('Passw0rd!', 4);
    query
      .mockResolvedValueOnce({ rows: [{ id: 'u1', org_id: 'o1', email: 'a@test.com', name: 'A', role: 'employee', password_hash: hash }] })
      .mockResolvedValueOnce({ rows: [] }); // refresh token insert
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'a@test.com', password: 'Passw0rd!' });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
  });
});

describe('GET /healthz', () => {
  it('returns ok', async () => {
    const res = await request(app).get('/healthz');
    expect(res.status).toBe(200);
  });
});
