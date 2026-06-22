import express from 'express';
import cors from 'cors';
import { requestId } from './middleware/requestId';
import { errorHandler } from './middleware/errorHandler';
import { AppError } from './utils/errors';

const app = express();

app.use(requestId);
app.use(cors());
app.use(express.json());

// Basic health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: 'OK',
      service: 'gateway-service',
      timestamp: new Date().toISOString()
    }
  });
});

// Gateway routing description/meta endpoint
app.get('/api/v1', (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      name: 'BusKaro API Gateway',
      version: '1.0.0',
      description: 'API gateway entry point routing requests to individual microservices.'
    }
  });
});

// Catch-all route for unknown routes
app.use((req, res, next) => {
  next(new AppError(404, 'NOT_FOUND', `Route ${req.method} ${req.path} not found`));
});

// Global error handler must be the last middleware registered
app.use(errorHandler);

export default app;
