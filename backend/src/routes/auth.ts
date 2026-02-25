import { Router, Request, Response } from 'express';
import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import { prisma } from '../db';
import { config } from '../config';
import { sendSuccess, sendError } from '../utils/response';
import { validateBody } from '../middleware/validate';
import { signupSchema, loginSchema } from '../utils/validation';
import type { SignupInput, LoginInput } from '../utils/validation';

const router = Router();

router.post(
  '/signup',
  validateBody(signupSchema),
  async (req: Request, res: Response) => {
    const { name, email, password, role } = req.validated as SignupInput;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return sendError(res, 'Conflict', ['Email already registered'], 409);
    }
    const hashedPassword = await argon2.hash(password);
    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword, role },
      select: { id: true, name: true, email: true, role: true },
    });
    return sendSuccess(res, 'Account created', user, 201);
  }
);

router.post(
  '/login',
  validateBody(loginSchema),
  async (req: Request, res: Response) => {
    const { email, password } = req.validated as LoginInput;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await argon2.verify(user.password, password))) {
      return sendError(res, 'Unauthorized', ['Invalid email or password'], 401);
    }
    const token = jwt.sign(
      { sub: user.id, role: user.role },
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn } as jwt.SignOptions
    );
    return sendSuccess(res, 'Login successful', { token });
  }
);

export default router;
