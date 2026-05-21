const request = require('supertest');
const app = require('../src/app');

process.env.JWT_SECRET = 'test_jwt_secret_at_least_32_chars_long';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_at_least_32_chars';
process.env.ALLOWED_ORIGINS = 'http://localhost:3000';

describe('Property Routes', () => {
  let agentToken;
  let adminToken;
  let createdPropertyId;

  const agentUser = {
    firstName: 'Sarah', lastName: 'Agent',
    email: `agent.${Date.now()}@upscale.com`,
    password: 'AgentPass@123', role: 'agent',
  };
  const adminUser = {
    firstName: 'Admin', lastName: 'User',
    email: `admin.${Date.now()}@upscale.com`,
    password: 'AdminPass@123', role: 'admin',
  };

  const validProperty = {
    title: 'Test Property', type: 'residential',
    status: 'for_sale', price: 500000,
    description: 'A test property listing',
    address: { street: '123 Test St', city: 'Houston', state: 'TX', zipCode: '77001' },
    bedrooms: 3, bathrooms: 2, squareFeet: 1500,
  };

  beforeAll(async () => {
    // Register and login agent
    const agentRes = await request(app).post('/api/v1/auth/register').send(agentUser);
    agentToken = agentRes.body.accessToken;

    // Register and login admin
    const adminRes = await request(app).post('/api/v1/auth/register').send(adminUser);
    adminToken = adminRes.body.accessToken;
  });

  describe('GET /api/v1/properties', () => {
    it('should return list of properties (public)', async () => {
      const res = await request(app).get('/api/v1/properties');
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('data');
      expect(res.body).toHaveProperty('meta');
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('should filter by type', async () => {
      const res = await request(app).get('/api/v1/properties?type=residential');
      expect(res.statusCode).toBe(200);
      res.body.data.forEach(p => expect(p.type).toBe('residential'));
    });

    it('should filter by status', async () => {
      const res = await request(app).get('/api/v1/properties?status=for_sale');
      expect(res.statusCode).toBe(200);
    });

    it('should support pagination', async () => {
      const res = await request(app).get('/api/v1/properties?page=1&limit=5');
      expect(res.statusCode).toBe(200);
      expect(res.body.meta.limit).toBe(5);
    });
  });

  describe('POST /api/v1/properties', () => {
    it('should create a property when authenticated as agent', async () => {
      const res = await request(app)
        .post('/api/v1/properties')
        .set('Authorization', `Bearer ${agentToken}`)
        .send(validProperty);

      expect(res.statusCode).toBe(201);
      expect(res.body.data.title).toBe(validProperty.title);
      expect(res.body.data).toHaveProperty('id');
      createdPropertyId = res.body.data.id;
    });

    it('should return 401 without auth token', async () => {
      const res = await request(app).post('/api/v1/properties').send(validProperty);
      expect(res.statusCode).toBe(401);
    });

    it('should return 400 for missing required fields', async () => {
      const res = await request(app)
        .post('/api/v1/properties')
        .set('Authorization', `Bearer ${agentToken}`)
        .send({ title: 'Incomplete' });

      expect(res.statusCode).toBe(400);
    });
  });

  describe('GET /api/v1/properties/:id', () => {
    it('should return a property by ID', async () => {
      const res = await request(app).get(`/api/v1/properties/${createdPropertyId}`);
      expect(res.statusCode).toBe(200);
      expect(res.body.data.id).toBe(createdPropertyId);
    });

    it('should return 404 for non-existent property', async () => {
      const res = await request(app).get('/api/v1/properties/non-existent-id-123');
      expect(res.statusCode).toBe(404);
    });
  });

  describe('DELETE /api/v1/properties/:id', () => {
    it('should return 403 if agent tries to delete', async () => {
      const res = await request(app)
        .delete(`/api/v1/properties/${createdPropertyId}`)
        .set('Authorization', `Bearer ${agentToken}`);
      expect(res.statusCode).toBe(403);
    });

    it('should delete property when authenticated as admin', async () => {
      const res = await request(app)
        .delete(`/api/v1/properties/${createdPropertyId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.statusCode).toBe(200);
    });
  });
});
