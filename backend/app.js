const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

const env = require('./config/env');
const { AppError } = require('./utils/errors');

// Import routes
const authRoutes = require('./routes/auth');
const businessOwnerRoutes = require('./routes/businessOwners');
const customerRoutes = require('./routes/customers');
const serviceRoutes = require('./routes/services');
const appointmentRoutes = require('./routes/appointments');
const categoryRoutes = require('./routes/categories');
const notificationRoutes = require('./routes/notifications');
const chatRoutes = require('./routes/chat');

const app = express();

// Security best practices
app.disable('x-powered-by');

// Security middleware
app.use(helmet());

// CORS configuration
const allowedOrigins = (env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const allowCredentials = env.CORS_ALLOW_CREDENTIALS === 'true';

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin) {
      return callback(null, true);
    }

    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    if (!allowCredentials && allowedOrigins.length === 0) {
      return callback(null, true);
    }

    return callback(new Error('Origin not allowed by CORS'));
  },
  credentials: allowCredentials,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use((req, res, next) => {
  cors(corsOptions)(req, res, (err) => {
    if (err) {
      console.warn(`🚫 CORS blocked request from origin: ${req.headers.origin || 'unknown'}`);
      return res.status(403).json({
        success: false,
        message: 'CORS policy does not permit this request'
      });
    }
    next();
  });
});

// Logging middleware
app.use(morgan('combined'));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static file serving for uploaded assets
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'BookNGo API is running',
    timestamp: new Date().toISOString(),
    environment: env.NODE_ENV || 'development'
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/business-owners', businessOwnerRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/chat', chatRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Welcome to BookNGo API',
    version: '1.0.0',
    documentation: '/api/docs',
    endpoints: {
      auth: '/api/auth',
      business_owners: '/api/business-owners',
      customers: '/api/customers',
      services: '/api/services',
      appointments: '/api/appointments',
      categories: '/api/categories',
      notifications: '/api/notifications'
    }
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found',
    path: req.originalUrl,
    method: req.method
  });
});

// Global error handler
app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  let statusCode;
  let message = error.message || 'Internal server error';
  let details;

  if (error instanceof AppError) {
    statusCode = error.statusCode;
    details = error.details;
  }

  if (error.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation error';
    details = error.details;
  }

  if (error.name === 'UnauthorizedError') {
    statusCode = 401;
    message = 'Unauthorized access';
  }

  if (!statusCode) {
    if (error.code === '23505') {
      statusCode = 400;
      message = 'Duplicate entry - resource already exists';
    } else if (error.code === '23503') {
      statusCode = 400;
      message = 'Referenced resource does not exist';
    } else if (error.status) {
      statusCode = error.status;
    } else {
      statusCode = 500;
    }
  }

  if (statusCode >= 500) {
    console.error('Global error handler:', error);
  }

  const responseBody = {
    success: false,
    message,
  };

  if (details) {
    responseBody.details = details;
  }

  if (env.NODE_ENV === 'development' && statusCode >= 500) {
    responseBody.stack = error.stack;
  }

  res.status(statusCode).json(responseBody);
});

module.exports = app;
