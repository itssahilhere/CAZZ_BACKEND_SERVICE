import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { errorMiddleware } from './middlewares/error-middleware';
import apiRoutes from './routes';
import { ResponseUtil } from './utils/response-utils';

export const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(
  cors({
    origin: env.frontendOrigin,
    credentials: true,
    methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

app.get('/health', (_req, res) => {
  res.json(ResponseUtil.success('Service is healthy', { status: 'ok' }));
});
app.use('/api/v1', apiRoutes);
app.use((_req, res) => {
  res.status(404).json(ResponseUtil.error('CAZZ-40400', 'Route not found'));
});
app.use(errorMiddleware);
