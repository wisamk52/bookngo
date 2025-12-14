const http = require('http');
const app = require('./app');
const env = require('./config/env');
const pool = require('./config/database');
const initializeChatSockets = require('./sockets/chat');

const PORT = env.PORT || 3000;

// Test database connection
const testDatabaseConnection = async () => {
  try {
    const client = await pool.connect();
    console.log('✅ Database connected successfully');
    client.release();
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    console.log('📝 Make sure PostgreSQL is running and the database exists');
    console.log('📝 Check your environment variables in .env file');
    process.exit(1);
  }
};

// Start server
const startServer = async () => {
  try {
    // Test database connection first
    await testDatabaseConnection();

    // Start the HTTP server and wire Socket.IO
    const server = http.createServer(app);
    const io = initializeChatSockets(server);
    app.set('io', io);

    server.listen(PORT, '0.0.0.0', () => {
      console.log('🚀 BookNGo API Server Started');
      console.log(`📍 Server running on http://0.0.0.0:${PORT}`);
      console.log(`🌍 Environment: ${env.NODE_ENV || 'development'}`);
      console.log(`📊 Health check: http://0.0.0.0:${PORT}/health`);
      console.log(`📚 API Documentation: http://0.0.0.0:${PORT}/`);
      console.log('');
      console.log('Available endpoints:');
      console.log('  🔐 Authentication: /api/auth');
      console.log('  🏢 Business Owners: /api/business-owners');
      console.log('  👤 Customers: /api/customers');
      console.log('  🛍️  Services: /api/services');
      console.log('  📅 Appointments: /api/appointments');
      console.log('  📂 Categories: /api/categories');
      console.log('  🔔 Notifications: /api/notifications');
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

let shuttingDown = false;
const shutdown = async (exitCode = 0) => {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;
  try {
    await pool.end();
    console.log('📊 Database pool closed');
  } catch (err) {
    console.error('⚠️  Error while closing database pool:', err);
  } finally {
    process.exit(exitCode);
  }
};

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('🛑 SIGTERM received, shutting down gracefully');
    shutdown(0);
  });

process.on('SIGINT', () => {
  console.log('🛑 SIGINT received, shutting down gracefully');
  shutdown(0);
});

process.on('unhandledRejection', (reason) => {
  console.error('💥 Unhandled Rejection detected:', reason);
  shutdown(1);
});

process.on('uncaughtException', (error) => {
  console.error('💥 Uncaught Exception detected:', error);
  shutdown(1);
});

// Start the server
startServer();
