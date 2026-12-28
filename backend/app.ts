import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Request, type Response } from 'express';
import authRoutes from './routes/authRoutes.ts';
import aiRoutes from './routes/aiRoutes.ts';
import financeRoutes from './routes/financeRoutes.ts';

const app = express();

const allowedOrigin = process.env['FRONTEND_URL'] || 'http://localhost:5173';

app.use(
  cors({
    origin: allowedOrigin,
    credentials: true,
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Root info
app.get('/', (_req: Request, res: Response) => {
  res.json({
    service: 'FinWise AI Backend API',
    frontend: allowedOrigin,
    health: '/api/health',
  });
});

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', database: 'mysql' });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api', financeRoutes);

export default app;
