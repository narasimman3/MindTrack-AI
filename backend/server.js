const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const { initDatabase } = require('./config/database');
const { apiRateLimiter } = require('./middleware/rateLimitMiddleware');
const authRoutes = require('./routes/authRoutes');
const journalRoutes = require('./routes/journalRoutes');
const moodRoutes = require('./routes/moodRoutes');
const aiRoutes = require('./routes/aiRoutes');
const calendarRoutes = require('./routes/calendarRoutes');
const reportsRoutes = require('./routes/reportsRoutes');
const reminderRoutes = require('./routes/reminderRoutes');

const app = express();
const isProduction = process.env.NODE_ENV === 'production';

// Trust reverse proxy headers (required for accurate req.ip rate limiting behind HTTPS proxy)
if (isProduction) {
  app.set('trust proxy', 1);
}

// Security headers (sets X-Content-Type-Options, X-Frame-Options, removes X-Powered-By, etc.)
app.use(helmet());

// Configurable CORS allowlist (native mobile clients have no Origin header)
const configuredOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const LOCAL_DEV_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2)(:\d+)?$/i;

app.use(
  cors({
    origin(origin, callback) {
      // Allow requests without Origin (Android/iOS native apps, curl, Postman)
      if (!origin) return callback(null, true);
      if (configuredOrigins.includes(origin) || LOCAL_DEV_ORIGIN.test(origin)) {
        return callback(null, true);
      }
      if (configuredOrigins.length === 0 && process.env.NODE_ENV !== 'production') {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS policy.'));
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  })
);

// Tighten request body limit (max journal content is 60KB)
app.use(express.json({ limit: '256kb' }));

// Global rate limiter for all /api routes
app.use('/api', apiRateLimiter);

// Health check
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'MindTrack AI Backend Running Successfully!',
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'ok',
    service: 'mindtrack-ai-backend',
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/journals', journalRoutes);
app.use('/api/moods', moodRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/reminders', reminderRoutes);

// 404 handler for unknown API routes
app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found.',
  });
});

// Global error handler (never expose internal stack traces or secrets)
app.use((err, req, res, next) => {
  if (err?.message === 'Origin not allowed by CORS policy.') {
    return res.status(403).json({
      success: false,
      message: 'Origin not allowed.',
    });
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'Request payload is too large.',
    });
  }
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON request payload.',
    });
  }
  console.error('Unhandled server error:', err?.code || err?.name || 'ERROR');
  return res.status(500).json({
    success: false,
    message: 'Internal server error.',
  });
});

const PORT = Number(process.env.PORT) || 5000;
const HOST = '0.0.0.0';

async function startServer() {
  const requiredVars = ['DB_HOST', 'DB_USER', 'DB_NAME', 'JWT_SECRET'];
  const missingVars = requiredVars.filter((key) => !process.env[key]);
  if (missingVars.length > 0) {
    console.error(`Fatal: Missing required environment variable(s): ${missingVars.join(', ')}`);
    process.exit(1);
  }

  if (process.env.JWT_SECRET.length < 32) {
    if (isProduction) {
      console.error('Fatal: In production, JWT_SECRET must be at least 32 characters long.');
      process.exit(1);
    }
    console.warn('Security notice: JWT_SECRET is shorter than 32 characters. Use a longer random secret in production.');
  }

  if (isProduction && !process.env.DB_PASSWORD) {
    console.error('Fatal: DB_PASSWORD must be configured in production.');
    process.exit(1);
  }

  if (isProduction && configuredOrigins.length === 0) {
    console.warn('Notice: CORS_ORIGINS is not set; browser cross-origin requests outside localhost will be blocked.');
  }

  try {
    await initDatabase();
    app.listen(PORT, HOST, () => {
      if (isProduction) {
        console.log(`MindTrack AI Backend listening on port ${PORT} (production)`);
      } else {
        console.log(`Server running on http://${HOST}:${PORT}`);
      }
    });
  } catch (err) {
    console.error('Startup failed (database connection):', err.code || err.message);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
