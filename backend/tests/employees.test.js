const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/config/db', () => ({ query: jest.fn() }));
process.env.JWT_ACCESS_SECRET = 'test-secret';

const { query } = require('../src/config/db');
const app = require('../src/app');

function tokenFor(role) {
  return jwt.sign({ sub: 'u1', orgId: 'o1', role }, process.env.JWT_ACCESS_SECRET, { expiresIn: '1h' });
}

describe('GET /api/v1/employees', () => {
  afterEach(() => jest.clearAllMocks());

  it('rejects requests with no access token (401)', async () => {
    const res = await request(app).get('/api/v1/employees');
    expect(res.status).toBe(401);
  });

  it('lists employees scoped to the caller org for an authenticated user', async () => {
    query.mockResolvedValueOnce({ rows: [{ id: 'e1', org_id: 'o1', full_name: 'Riley Rep' }] });
    const res = await request(app).get('/api/v1/employees').set('Authorization', `Bearer ${tokenFor('employee')}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
  });
});

describe('POST /api/v1/employees', () => {
  afterEach(() => jest.clearAllMocks());

  it('rejects creation by a plain employee role (403 - RBAC)', async () => {
    const res = await request(app)
      .post('/api/v1/employees')
      .set('Authorization', `Bearer ${tokenFor('employee')}`)
      .send({ employeeCode: 'EMP-099', fullName: 'New Person', email: 'new@test.com' });
    expect(res.status).toBe(403);
  });

  it('allows creation by hr_officer and returns 201', async () => {
    query.mockResolvedValueOnce({ rows: [{ id: 'e2', employee_code: 'EMP-099' }] });
    const res = await request(app)
      .post('/api/v1/employees')
      .set('Authorization', `Bearer ${tokenFor('hr_officer')}`)
      .send({ employeeCode: 'EMP-099', fullName: 'New Person', email: 'new@test.com' });
    expect(res.status).toBe(201);
  });
});
