import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import {
  AUTH_COOKIE_NAME,
  getJwtSecret,
  type AuthRequest,
} from '../middleware/auth.ts';
import {
  createUser,
  findUserByEmail,
  updateUserProfile,
  type DbUser,
} from '../models/queries.ts';

const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(100, 'Full name is too long'),
    email: z.string().trim().email('Please enter a valid email address').max(255),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password is too long'),
    confirmPassword: z.string().optional(),
  })
  .refine(
    (data) => data.confirmPassword === undefined || data.password === data.confirmPassword,
    {
      message: 'Passwords do not match',
      path: ['confirmPassword'],
    },
  );

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional().default(true),
});

const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(1).max(100).optional(),
  currency: z.enum(['INR', 'USD', 'EUR', 'GBP']).optional(),
  themePreference: z.enum(['light', 'dark']).optional(),
});

function sanitizeUser(u: DbUser) {
  return {
    id: u.id,
    email: u.email,
    fullName: u.fullName,
    currency: u.currency,
    themePreference: u.themePreference,
    createdAt: u.createdAt,
  };
}

export async function register(req: Request, res: Response): Promise<void> {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Invalid registration details',
      });
      return;
    }

    const { fullName, email, password } = parsed.data;
    const normalizedEmail = email.toLowerCase();

    const existing = await findUserByEmail(normalizedEmail);
    if (existing) {
      res.status(409).json({
        error: 'An account with this email already exists. Please sign in instead.',
      });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const created = await createUser({
      fullName,
      email: normalizedEmail,
      passwordHash,
    });

    res.status(201).json({
      message: 'Account created successfully. Please sign in.',
      user: sanitizeUser(created),
    });
  } catch (err) {
    console.error('POST /api/auth/register:', err);
    res.status(500).json({ error: 'Unable to register account. Please try again.' });
  }
}

export async function login(req: Request, res: Response): Promise<void> {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Invalid login credentials',
      });
      return;
    }

    const { email, password, rememberMe } = parsed.data;
    const user = await findUserByEmail(email.toLowerCase());

    if (!user || !user.password) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const passwordValid = await bcrypt.compare(password, user.password);
    if (!passwordValid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const expiresIn = rememberMe ? '30d' : '1d';
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      getJwtSecret(),
      { expiresIn },
    );

    const isProd = process.env['NODE_ENV'] === 'production';
    res.cookie(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProd,
      path: '/',
      ...(rememberMe ? { maxAge: 30 * 24 * 60 * 60 * 1000 } : {}),
    });

    res.json({
      user: sanitizeUser(user),
    });
  } catch (err) {
    console.error('POST /api/auth/login:', err);
    res.status(500).json({ error: 'Unable to sign in. Please try again.' });
  }
}

export async function getProfile(req: AuthRequest, res: Response): Promise<void> {
  try {
    res.json({ user: sanitizeUser(req.dbUser!) });
  } catch (err) {
    console.error('GET /api/auth/profile:', err);
    res.status(500).json({ error: 'Unable to load profile.' });
  }
}

export async function updateProfile(req: AuthRequest, res: Response): Promise<void> {
  try {
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Invalid profile data',
      });
      return;
    }
    const updated = await updateUserProfile(req.dbUser!.id, parsed.data);
    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    console.error('PUT /api/auth/profile:', err);
    res.status(500).json({ error: 'Unable to update profile.' });
  }
}

export async function logout(_req: Request, res: Response): Promise<void> {
  const isProd = process.env['NODE_ENV'] === 'production';
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
  });
  res.json({ loggedOut: true });
}
