'use strict';
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');
const yaml = require('js-yaml');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const logger = require('./shared/utils/logger');

const app = express();

// ─────────────────────────────────────────────────────────
// Security middleware
// ─────────────────────────────────────────────────────────
// Relax helmet's CSP for Swagger UI
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", 'cdn.jsdelivr.net'],
        styleSrc: ["'self'", "'unsafe-inline'", 'cdn.jsdelivr.net'],
        imgSrc: ["'self'", 'data:', 'cdn.jsdelivr.net'],
        connectSrc: ["'self'"],
      },
    },
  })
);

// ─────────────────────────────────────────────────────────
// CORS
// ─────────────────────────────────────────────────────────
const allowedOrigins = (process.env.ALLOWED_ORIGINS || process.env.CORS_ORIGIN || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      // In development — allow all origins (Swagger UI, Postman, curl, etc.)
      if (process.env.NODE_ENV === 'development') return callback(null, true);
      // In production — allow requests with no origin (mobile apps, curl) OR whitelisted origins
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      callback(new Error(`CORS policy: origin ${origin} not allowed`));
    },
    credentials: true,
  })
);

// ─────────────────────────────────────────────────────────
// Body parser
// ─────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ─────────────────────────────────────────────────────────
// Request logging
// ─────────────────────────────────────────────────────────
const requestLoggingMiddleware = require('./shared/middleware/requestLogger');
app.use(requestLoggingMiddleware);

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// ─────────────────────────────────────────────────────────
// Rate limiting
// ─────────────────────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests. Please try again later.',
  },
});

// Stricter limiter for auth routes (brute-force protection)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many auth requests. Please try again in 15 minutes.',
  },
});

// Rate limiting can be turned off (e.g. local dev) via DISABLE_RATE_LIMIT=true.
if (process.env.DISABLE_RATE_LIMIT === 'true') {
  logger.warn('SERVER', 'API rate limiting is DISABLED (DISABLE_RATE_LIMIT=true)');
} else {
  app.use('/api', globalLimiter);
  app.use(`/api/${process.env.API_VERSION || 'v1'}/auth`, authLimiter);
}

// ─────────────────────────────────────────────────────────
// Static file serving (local upload fallback when Cloudinary
// is not configured — files are written to /uploads on disk)
// ─────────────────────────────────────────────────────────
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

// ─────────────────────────────────────────────────────────
// Swagger UI
// ─────────────────────────────────────────────────────────
try {
  const { loadOpenApiSpec } = require('./config/swagger');
  const openapiDocument = loadOpenApiSpec();

  app.use(
    '/api-docs',
    swaggerUi.serve,
    swaggerUi.setup(openapiDocument, {
      customSiteTitle: 'HMS API Documentation',
      customCss: `
        .swagger-ui .topbar { background: linear-gradient(135deg, #1a3a6b 0%, #2563eb 100%); padding: 8px 0; }
        .swagger-ui .topbar-wrapper { display: flex; align-items: center; padding: 0 20px; }
        .swagger-ui .topbar-wrapper img { display: none; }
        .swagger-ui .topbar-wrapper .link::after {
          content: 'Hostel Management System - API Documentation';
          color: white; font-size: 18px; font-weight: 700;
        }
        .swagger-ui .info .title { color: #1e3a8a; }
        .swagger-ui .opblock-tag { font-size: 16px; font-weight: 600; }
        .swagger-ui .opblock.opblock-post .opblock-summary { border-color: #10b981; }
        .swagger-ui .opblock.opblock-get .opblock-summary { border-color: #3b82f6; }
        .swagger-ui .opblock.opblock-put .opblock-summary { border-color: #f59e0b; }
        .swagger-ui .opblock.opblock-delete .opblock-summary { border-color: #ef4444; }
      `,
      swaggerOptions: {
        persistAuthorization: true,
        displayRequestDuration: true,
        docExpansion: 'list',
        filter: true,
        showExtensions: true,
        tryItOutEnabled: true,
        requestSnippetsEnabled: true,
      },
    })
  );

  app.get('/api-docs.json', (req, res) => {
    res.json(openapiDocument);
  });

  logger.info('APP', 'API documentation initialized', { endpoint: '/api-docs' });
} catch (err) {
  logger.warn('APP', 'Could not load OpenAPI specification', { error: err.message });
}

// ─────────────────────────────────────────────────────────
// Health check
// ─────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    version: process.env.API_VERSION || 'v1',
  });
});

// ─────────────────────────────────────────────────────────
// API Routes
// ─────────────────────────────────────────────────────────
// Modules export their router from their `index.js` so app.js stays minimal
const authRoutes = require('./modules/auth');
const studentRoutes = require('./modules/student');
const roomRoutes = require('./modules/room');
const amenityRoutes = require('./modules/room/routes/amenity.routes');
const packageRoutes = require('./modules/room/routes/package.routes');
const allocationRoutes = require('./modules/allocation');
const feeRoutes = require('./modules/fee');
const supportRoutes = require('./modules/support');
const visitorRoutes = require('./modules/visitor');
const attendanceRoutes = require('./modules/attendance');
const messRoutes = require('./modules/mess');
const announcementRoutes = require('./modules/announcement');
const assetRoutes = require('./modules/asset');
const staffRoutes = require('./modules/staff');
const reportsRoutes = require('./modules/reports');
const publicRoutes = require('./modules/public');

app.use(`/api/${process.env.API_VERSION || 'v1'}/public`, publicRoutes);
app.use(`/api/${process.env.API_VERSION || 'v1'}/auth`, authRoutes);
app.use(`/api/${process.env.API_VERSION || 'v1'}/students`, studentRoutes);
// Packages mounted before /rooms so /rooms/packages is not captured by /rooms/:id
app.use(`/api/${process.env.API_VERSION || 'v1'}/rooms/packages`, packageRoutes);
app.use(`/api/${process.env.API_VERSION || 'v1'}/rooms`, roomRoutes);
app.use(`/api/${process.env.API_VERSION || 'v1'}/amenities`, amenityRoutes);
app.use(`/api/${process.env.API_VERSION || 'v1'}/allocations`, allocationRoutes);
app.use(`/api/${process.env.API_VERSION || 'v1'}/fees`, feeRoutes);
app.use(`/api/${process.env.API_VERSION || 'v1'}/support`, supportRoutes);
app.use(`/api/${process.env.API_VERSION || 'v1'}/visitors`, visitorRoutes);
app.use(`/api/${process.env.API_VERSION || 'v1'}`, attendanceRoutes);
app.use(`/api/${process.env.API_VERSION || 'v1'}/mess`, messRoutes);
app.use(`/api/${process.env.API_VERSION || 'v1'}/announcements`, announcementRoutes);
app.use(`/api/${process.env.API_VERSION || 'v1'}`, assetRoutes);
app.use(`/api/${process.env.API_VERSION || 'v1'}`, staffRoutes);
app.use(`/api/${process.env.API_VERSION || 'v1'}/reports`, reportsRoutes);

// 404 handler
app.use((req, res) => {
  logger.warn('ROUTE', 'Route not found', {
    method: req.method,
    path: req.path,
    ip: req.ip,
  });
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.path} not found`,
  });
});

// Global error handler
app.use((err, req, res, next) => {
  logger.error('ERROR_HANDLER', 'Unhandled server error', err);

  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

module.exports = app;
