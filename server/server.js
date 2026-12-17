const express = require('express');
const cors = require('cors');
if (require.main === module) require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
const production = process.env.NODE_ENV === 'production';
const clientOrigin = process.env.CLIENT_ORIGIN?.trim();
const localOrigin = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/;
app.use(cors({
  origin: clientOrigin ? [clientOrigin] : (production ? false : localOrigin)
}));
app.use(express.json());

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'SubTrack server is running',
    timestamp: new Date().toISOString()
  });
});

// Import DB connection (starts server only after MongoDB connects)
const connectDB = require('./src/config/db');

// Import routes
const authRoutes = require('./src/routes/authRoutes');
const subscriptionRoutes = require('./src/routes/subscriptionRoutes');

// Use routes
app.use('/api/auth', authRoutes);
app.use('/api/subscriptions', subscriptionRoutes);

app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.status === 413) return res.status(413).json({ error: 'Payload too large' });
  if (err.status === 400 || ['ValidationError', 'CastError'].includes(err.name)) {
    return res.status(400).json({ error: 'Invalid request' });
  }
  res.status(500).json({ error: 'Internal server error' });
});

// Connect to MongoDB, then start server
const startServer = async () => {
  let stage = 'CLIENT_ORIGIN validation';

  try {
    if (
      production &&
      (
        !clientOrigin ||
        !clientOrigin.startsWith('https://') ||
        new URL(clientOrigin).origin !== clientOrigin
      )
    ) {
      throw new Error('Invalid CLIENT_ORIGIN');
    }

    console.log('CLIENT_ORIGIN validation passed');

    stage = 'JWT_SECRET validation';

    if (!process.env.JWT_SECRET?.trim()) {
      throw new Error('JWT_SECRET required');
    }

    console.log('JWT_SECRET validation passed');

    stage = 'MongoDB connection';

    if (!process.env.MONGO_URI?.trim()) {
      throw new Error('MONGO_URI required');
    }

    await connectDB();

    console.log('MongoDB connected successfully');

    stage = 'Server startup';

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on port ${PORT}`);
    });

  } catch (err) {
    console.error('Startup failed at:', stage);
    console.error('Error type:', err.name);
    console.error('Error code:', err.code || 'N/A');

    process.exit(1);
  }
};
if (require.main === module) startServer();

module.exports = app;
