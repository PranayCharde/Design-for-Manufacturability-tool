import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { env } from './config/env.js';
import { apiLimiter, errorHandler, sanitizeNoSql } from './middleware/security.js';
import authRoutes from './routes/authRoutes.js';
import cadRoutes from './routes/cadRoutes.js';
import materialRoutes from './routes/materialRoutes.js';
import { machineRouter, processRouter } from './routes/manufacturingRoutes.js';
import pricingRoutes from './routes/pricingRoutes.js';
import quotationRoutes from './routes/quotationRoutes.js';
import manufacturerRoutes from './routes/manufacturerRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.clientOrigin.split(',').map((s) => s.trim()),
      credentials: true,
    })
  );
  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }
  app.use(express.json({ limit: '5mb' }));
  app.use(cookieParser());
  app.use(sanitizeNoSql);
  app.use('/api/v1', apiLimiter);

  app.get('/api/v1/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'machinex-cad-api',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/cad', cadRoutes);
  app.use('/api/v1/materials', materialRoutes);
  app.use('/api/v1/processes', processRouter);
  app.use('/api/v1/machines', machineRouter);
  app.use('/api/v1/pricing', pricingRoutes);
  app.use('/api/v1/quotes', quotationRoutes);
  app.use('/api/v1/manufacturer', manufacturerRoutes);
  app.use('/api/v1/admin', adminRoutes);

  app.use((_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  app.use(errorHandler);
  return app;
}

