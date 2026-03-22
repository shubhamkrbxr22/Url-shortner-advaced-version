require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const { connectRedis } = require('./config/redis');
const logger = require('./utils/logger');

const PORT = process.env.PORT || 3000;

async function startServer() {
  try {
    // Connect to MongoDB first (required)
    await connectDB();

    // Connect to Redis (optional)
    await connectRedis();

    // Start HTTP server
    app.listen(PORT, () => {
      logger.success(`🚀 Server is running at http://localhost:${PORT}`);
      logger.info(`📊 Environment: ${process.env.NODE_ENV}`);
      logger.info(`🔗 API base: http://localhost:${PORT}/api/v1`);
      logger.info(`🌐 Frontend: http://localhost:${PORT}/`);
    });
  } catch (err) {
    logger.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception:', err.message);
  process.exit(1);
});

process.on('unhandledRejection', (err) => {
  logger.error('Unhandled Rejection:', err?.message || err);
  process.exit(1);
});

startServer();
