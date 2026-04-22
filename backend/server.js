const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const noteRoutes = require('./routes/notes');
const connectDB = require('./db');

const app = express();
const isProduction = process.env.NODE_ENV === 'production';

// Rate limiting
const limiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: isProduction
    ? Number(process.env.RATE_LIMIT_MAX) || 100
    : Number(process.env.RATE_LIMIT_MAX_DEV) || 10000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' }
});

// CORS
// - Configure with comma-separated `CORS_ORIGINS` (preferred) or a single `FRONTEND_URL`
// - Supports exact origins: https://app.example.com
// - Supports wildcard subdomains: https://*.vercel.app
// - If an origin is provided without a scheme (e.g. app.example.com), it matches both http/https.
const corsOriginsFromEnv = (process.env.CORS_ORIGINS || process.env.FRONTEND_URL || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

// Dev convenience: if no env configured, allow any localhost/loopback origin (any port).
const allowAnyLocalhostInDev = !isProduction && corsOriginsFromEnv.length === 0;
const allowedOrigins = corsOriginsFromEnv.length > 0
  ? corsOriginsFromEnv
  : (isProduction ? [] : ['http://localhost:3000']);
const corsDebug = !isProduction || process.env.CORS_DEBUG === 'true';

if (isProduction && allowedOrigins.length === 0) {
  console.warn('[CORS] No allowed origins configured. Set CORS_ORIGINS or FRONTEND_URL.');
}

const isLoopbackHost = (hostname) => (
  hostname === 'localhost' ||
  hostname === '127.0.0.1' ||
  hostname === '::1'
);

const effectivePort = (url) => {
  if (url.port) return url.port;
  return url.protocol === 'https:' ? '443' : '80';
};

const parseWildcardRule = (rule) => {
  const cleaned = rule.replace(/\/+$/, '').trim();
  const [maybeScheme, rest] = cleaned.includes('://') ? cleaned.split('://') : [null, cleaned];
  const hostPart = rest.split('/')[0];
  const isWildcard = hostPart.startsWith('*.') && hostPart.length > 2;
  if (!isWildcard) return null;

  const suffixAndPort = hostPart.slice(2); // remove "*."
  const [suffix, port] = suffixAndPort.includes(':')
    ? [suffixAndPort.slice(0, suffixAndPort.lastIndexOf(':')), suffixAndPort.slice(suffixAndPort.lastIndexOf(':') + 1)]
    : [suffixAndPort, null];

  if (!suffix) return null;
  if (port && !/^\d+$/.test(port)) return null;

  return {
    scheme: maybeScheme ? `${maybeScheme.toLowerCase()}:` : null,
    suffix: suffix.toLowerCase(),
    port: port || null
  };
};

const isOriginAllowed = (origin) => {
  if (allowAnyLocalhostInDev && origin === 'null') return true;

  let originUrl;
  try {
    originUrl = new URL(origin);
  } catch {
    return false;
  }

  const originHostname = originUrl.hostname.toLowerCase();
  if (allowAnyLocalhostInDev && isLoopbackHost(originHostname)) return true;

  const originScheme = originUrl.protocol.toLowerCase();
  const originPort = effectivePort(originUrl);
  const normalizedOrigin = `${originScheme}//${originUrl.host}`.toLowerCase();

  for (const rule of allowedOrigins) {
    if (!rule) continue;
    const ruleTrimmed = rule.replace(/\/+$/, '').trim();
    if (!ruleTrimmed) continue;

    if (ruleTrimmed.includes('*')) {
      const wildcard = parseWildcardRule(ruleTrimmed);
      if (!wildcard) continue;
      if (wildcard.scheme && wildcard.scheme !== originScheme) continue;
      if (wildcard.port && wildcard.port !== originPort) continue;
      if (originHostname === wildcard.suffix) continue; // "*.example.com" should not match "example.com"
      if (originHostname.endsWith(`.${wildcard.suffix}`)) return true;
      continue;
    }

    // Exact origin match (scheme included)
    if (ruleTrimmed.includes('://')) {
      try {
        const ruleUrl = new URL(ruleTrimmed);
        const normalizedRule = `${ruleUrl.protocol.toLowerCase()}//${ruleUrl.host.toLowerCase()}`;
        if (normalizedOrigin === normalizedRule) return true;
      } catch {
        // ignore invalid rule
      }
      continue;
    }

    // Host-only rule (scheme-agnostic)
    const hostOnly = ruleTrimmed.split('/')[0].toLowerCase();
    const [hostNameOnly, hostPort] = hostOnly.includes(':')
      ? [hostOnly.slice(0, hostOnly.lastIndexOf(':')), hostOnly.slice(hostOnly.lastIndexOf(':') + 1)]
      : [hostOnly, null];

    if (hostPort && !/^\d+$/.test(hostPort)) continue;
    if (hostPort && hostPort !== originPort) continue;
    if (originHostname === hostNameOnly) return true;
  }

  return false;
};

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true); // allow same-origin / curl
    if (isOriginAllowed(origin)) return callback(null, true);
    if (corsDebug) {
      console.warn('[CORS] Blocked origin:', origin, '| Allowed:', allowedOrigins.join(', ') || '(none)');
    }
    const err = new Error('Not allowed by CORS');
    err.status = 403;
    return callback(err);
  },
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(morgan('dev'));
app.use('/api/', limiter);

// Ensure DB connection per request (cached across invocations)
app.use(async (req, res, next) => {
  try {
    await connectDB();
    return next();
  } catch (err) {
    console.error('❌ MongoDB connection error:', err);
    return res.status(500).json({ error: 'Database connection error' });
  }
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/notes', noteRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error'
  });
});

// Connect to MongoDB and (if not on Vercel) start server
const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    console.log('✅ MongoDB connected');
    if (!process.env.VERCEL) {
      app.listen(PORT, () => {
        console.log(`🚀 Server running on port ${PORT}`);
      });
    }
  })
  .catch(err => {
    console.error('❌ MongoDB connection error:', err);
    if (!process.env.VERCEL) process.exit(1);
  });

module.exports = app;
