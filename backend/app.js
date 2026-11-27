/**
 * @file Construction de l'application Express (sans démarrage du serveur),
 * ce qui permet de la tester avec supertest sans ouvrir de port ni de base.
 * @module app
 */
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoose = require('mongoose');
const { rateLimit } = require('express-rate-limit');
const logger = require('./utils/logger');
const { metricsMiddleware, metricsHandler, requireMetricsToken } = require('./middleware/metrics');

const app = express();
const isTest = process.env.NODE_ENV === 'test';

// Derrière nginx / un load balancer : nécessaire pour que req.ip (rate limit,
// logs) soit l'IP réelle du client et non celle du proxy.
// TRUST_PROXY = nombre de proxys de confiance (1 = nginx, 2 = Caddy + nginx).
const trustedProxies = Number(process.env.TRUST_PROXY) || 0;
if (trustedProxies > 0) app.set('trust proxy', trustedProxies);
app.disable('x-powered-by');

// --- Sécurité ---------------------------------------------------------------
app.use(helmet()); // en-têtes HTTP de sécurité (HSTS, nosniff, frameguard, CSP...)

// CORS restreint aux origines déclarées (avant : cors() = toutes les origines).
const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
app.use(
  cors({
    origin: (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin)),
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-auth-token'],
  })
);

app.use(express.json({ limit: '10kb' })); // limite la taille des corps (anti-DoS)

// --- Observabilité ------------------------------------------------------------
if (!isTest) app.use(morgan('combined', { stream: logger.stream }));
app.use(metricsMiddleware);

/**
 * Sonde de santé pour Docker, le load balancer et Uptime Kuma.
 * @name GET /api/health
 * @returns {200} `{ status: "ok", db: "up" }` | {503} si MongoDB est injoignable
 */
app.get('/api/health', (req, res) => {
  const dbUp = mongoose.connection.readyState === 1;
  res.status(dbUp ? 200 : 503).json({
    status: dbUp ? 'ok' : 'degraded',
    db: dbUp ? 'up' : 'down',
    uptime: Math.round(process.uptime()),
  });
});

// Métriques Prometheus. Derrière nginx elles ne sont pas exposées (seul /api est
// proxifié). Sur un hébergeur où l'API est publique (Render), METRICS_TOKEN
// impose l'en-tête `Authorization: Bearer <token>` ; sans lui → 404.
app.get('/metrics', requireMetricsToken, metricsHandler);

// --- Routes -------------------------------------------------------------------
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20, // 20 tentatives ÉCHOUÉES / 15 min / IP sur login & register
  // Seuls les échecs (4xx/5xx) comptent : un utilisateur légitime qui se
  // connecte normalement n'est jamais bloqué, un brute force l'est.
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => isTest,
  message: { msg: 'Trop de tentatives, réessayez dans quelques minutes' },
});

app.use('/api/auth', authLimiter, require('./routes/auth'));
app.use('/api/tasks', require('./routes/tasks'));

// --- Erreurs ------------------------------------------------------------------
app.use((req, res) => res.status(404).json({ msg: 'Route introuvable' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ msg: 'JSON invalide' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ msg: 'Requête trop volumineuse' });
  }
  logger.error('Erreur non gérée', { error: err.message, stack: err.stack, path: req.originalUrl });
  // Aucun détail interne (stack, message Mongo) n'est renvoyé au client.
  return res.status(500).json({ msg: 'Erreur interne du serveur' });
});

module.exports = app;
