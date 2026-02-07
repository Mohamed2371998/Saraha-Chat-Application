const request = require('supertest');
const { app } = require('../src/server');
const User = require('../src/models/User');

describe('Auth Endpoints', () => {
  beforeEach(async () => {
    await User.deleteMany();
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'johndoe',
          email: 'john@example.com',
          password: '123456',
          displayName: 'John Doe',
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('token');
      expect(res.body.data.username).toBe('johndoe');
    });

    it('should not register user with existing username', async () => {
      await User.create({
        username: 'johndoe',
        email: 'existing@example.com',
        password: '123456',
      });

      const res = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'johndoe',
          email: 'john@example.com',
          password: '123456',
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should not register user with invalid username', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'ab', // too short
          email: 'john@example.com',
          password: '123456',
        });

      expect(res.statusCode).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await User.create({
        username: 'johndoe',
        email: 'john@example.com',
        password: '123456',
      });
    });

    it('should login with valid credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'john@example.com',
          password: '123456',
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('token');
    });

    it('should not login with invalid credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'john@example.com',
          password: 'wrongpassword',
        });

      expect(res.statusCode).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/auth/check-username/:username', () => {
    it('should return available for new username', async () => {
      const res = await request(app).get('/api/auth/check-username/newuser');

      expect(res.statusCode).toBe(200);
      expect(res.body.data.available).toBe(true);
    });

    it('should return not available for existing username', async () => {
      await User.create({
        username: 'existing',
        email: 'existing@example.com',
        password: '123456',
      });

      const res = await request(app).get('/api/auth/check-username/existing');

      expect(res.statusCode).toBe(200);
      expect(res.body.data.available).toBe(false);
    });
  });
});
