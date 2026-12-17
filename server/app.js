import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();

  // Required behind Railway / Nginx / Cloudflare reverse proxies for rate limiting & secure cookies
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'wasm-unsafe-eval'"],
          workerSrc: ["'self'", 'blob:'],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:'],
          connectSrc: ["'self'", 'blob:', 'data:', ...env.clientOrigin.split(',').map((s) => s.trim())],
        },
      },
    })
  );

  app.use(
    cors({
      origin: env.clientOrigin.split(',').map((s) => s.trim()),
      credentials: true,
    })
  );
  if (env.nodeEnv !== 'test') {
    app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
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

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  // Optionally serve the built Vite SPA in production (single-service Railway deploy)
  const clientDistDir = path.resolve(__dirname, '../client/dist');
  const clientIndexHtml = path.join(clientDistDir, 'index.html');
  if (env.serveClient && fs.existsSync(clientIndexHtml)) {
    app.use(
      express.static(clientDistDir, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.wasm')) {
            res.setHeader('Content-Type', 'application/wasm');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.sendFile(clientIndexHtml);
    });
  } else {
    app.use((_req, res) => {
      res.status(404).json({ error: 'Route not found.' });
    });
  }

  app.use(errorHandler);
  return app;
}
