/**
 * @file Métriques Prometheus (prom-client).
 *
 * Expose sur `GET /metrics` :
 * - les métriques par défaut du process Node (CPU, mémoire, event loop...)
 * - `http_requests_total{method,route,status}` : compteur de requêtes
 * - `http_request_duration_seconds{method,route,status}` : histogramme de latence
 *
 * Ces séries alimentent les alertes définies dans `monitoring/alerts.yml`
 * (API down, latence p95 > 500 ms, taux d'erreur 5xx > 5 %).
 *
 * @module middleware/metrics
 */
const crypto = require('crypto');
const client = require('prom-client');

const register = new client.Registry();
// Chaque série porte l'environnement (preprod / production) : un même
// Prometheus ou Grafana peut ainsi distinguer et alerter différemment.
register.setDefaultLabels({ environment: process.env.APP_ENV || process.env.NODE_ENV || 'development' });
client.collectDefaultMetrics({ register });

const httpRequestsTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Nombre total de requêtes HTTP',
  labelNames: ['method', 'route', 'status'],
  registers: [register],
});

const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Durée des requêtes HTTP en secondes',
  labelNames: ['method', 'route', 'status'],
  buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
  registers: [register],
});

/**
 * Mesure chaque requête. Le label `route` utilise le motif de la route
 * (`/api/tasks/:id`) et non l'URL réelle, pour éviter l'explosion de cardinalité.
 */
function metricsMiddleware(req, res, next) {
  const end = httpRequestDuration.startTimer();
  res.on('finish', () => {
    // Requête rejetée avant d'atteindre une route (ex. 401 du middleware auth) :
    // on garde au moins le préfixe du routeur.
    const route = req.route ? `${req.baseUrl}${req.route.path}` : req.baseUrl || 'unmatched';
    const labels = { method: req.method, route, status: res.statusCode };
    httpRequestsTotal.inc(labels);
    end(labels);
  });
  next();
}

/** Handler de `GET /metrics` au format texte Prometheus. */
async function metricsHandler(req, res) {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
}

/**
 * Protège `/metrics` quand `METRICS_TOKEN` est défini. Répond 404 (et non 401)
 * pour ne pas signaler l'existence de la route. Comparaison à temps constant.
 */
function requireMetricsToken(req, res, next) {
  const expected = process.env.METRICS_TOKEN;
  if (!expected) return next();
  const given = (req.header('authorization') || '').replace(/^Bearer /, '');
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (a.length === b.length && crypto.timingSafeEqual(a, b)) return next();
  return res.status(404).json({ msg: 'Route introuvable' });
}

module.exports = { metricsMiddleware, metricsHandler, requireMetricsToken, register };
