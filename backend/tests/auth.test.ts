import request from 'supertest';
import express, { Express } from 'express';
import authRoutes from '../src/routes/auth';
import { prisma } from '../src/db';

jest.mock('../src/db', () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  },
}));

const argon2 = require('argon2');
jest.mock('argon2', () => ({
  hash: jest.fn((p: string) => Promise.resolve('hashed_' + p)),
  verify: jest.fn((hash: string, plain: string) => Promise.resolve(hash === 'hashed_' + plain)),
}));

process.env.JWT_SECRET = 'test-secret-at-least-32-characters-long';

function app(): Express {
  const e = express();
  e.use(express.json());
  e.use('/auth', authRoutes);
  return e;
}

describe('POST /auth/signup', () => {
  it('returns 409 when email already exists', async () => {
    (prisma.user.findUnique as jest.Mock).mockResolvedValue({ id: '1', email: 'a@b.com' });
    const res = await request(app())
      .post('/auth/signup')
      .send({
        name: 'John Doe',
        email: 'a@b.com',
        password: 'Strong1!pass',
        role: 'reader',
      });
    expect(res.status).toBe(409);
    expect(res.body.Success).toBe(false);
    expect(res.body.Errors).toContainEqual(expect.stringContaining('already'));
  });

  it('creates user and returns 201 with valid input', async () => {
    (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
    (prisma.user.create as jest.Mock).mockResolvedValue({
      id: 'user-1',
      name: 'Jane',
      email: 'jane@b.com',
      role: 'author',
    });
    const res = await request(app())
      .post('/auth/signup')
      .send({
        name: 'Jane',
        email: 'jane@b.com',
        password: 'Strong1!pass',
        role: 'author',
      });
    expect(res.status).toBe(201);
    expect(res.body.Success).toBe(true);
    expect(res.body.Object).toMatchObject({ email: 'jane@b.com', role: 'author' });
  });

  it('returns 400 for weak password', async () => {
    const res = await request(app())
      .post('/auth/signup')
      .send({
        name: 'Jane',
        email: 'jane@b.com',
        password: 'weak',
        role: 'author',
      });
    expect(res.status).toBe(400);
    expect(res.body.Success).toBe(false);
  });
});

describe('POST /auth/login', () => {
  it('returns 401 for invalid credentials', async () => {
    (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
    const res = await request(app())
      .post('/auth/login')
      .send({ email: 'nope@b.com', password: 'Strong1!pass' });
    expect(res.status).toBe(401);
  });

  it('returns token when password matches', async () => {
    (prisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: 'u1',
      email: 'u@b.com',
      password: 'hashed_Strong1!pass',
      role: 'reader',
    });
    const res = await request(app())
      .post('/auth/login')
      .send({ email: 'u@b.com', password: 'Strong1!pass' });
    expect(res.status).toBe(200);
    expect(res.body.Object).toHaveProperty('token');
  });
});
