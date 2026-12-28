import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { findUserById, type DbUser } from '../models/queries.ts';

export const AUTH_COOKIE_NAME = 'finwise_token';

export interface JwtPayload {
  userId: number;
  email: string;
}

export interface AuthRequest extends Request {
  userId?: number;
  dbUser?: DbUser;
}

export function getJwtSecret(): string {
  const secret = process.env['JWT_SECRET'];
  if (!secret) {
    if (process.env['NODE_ENV'] === 'production') {
      throw new Error('JWT_SECRET environment variable is required in production.');
    }
    return 'finwise_dev_jwt_secret_change_in_production';
  }
  return secret;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME] as string | undefined;
  const authHeader = req.headers.authorization;
  const bearerToken =
    authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.slice('Bearer '.length).trim()
      : undefined;

  const token = cookieToken || bearerToken;

  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Please sign in to continue.' });
    return;
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret()) as JwtPayload;
    if (!decoded || !Number.isInteger(decoded.userId)) {
      res.status(401).json({ error: 'Unauthorized: Invalid session token.' });
      return;
    }

    const user = await findUserById(decoded.userId);
    if (!user) {
      res.status(401).json({ error: 'Unauthorized: Account no longer exists.' });
      return;
    }

    req.userId = user.id;
    req.dbUser = user;
    next();
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('Database query failed')
    ) {
      res.status(503).json({ error: 'Database temporarily unavailable. Please retry.' });
      return;
    }
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }
};
