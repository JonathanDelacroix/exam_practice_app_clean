/**
 * @file Logger applicatif centralisé (Winston).
 *
 * Remplace les `console.log` : chaque log est horodaté, possède un niveau
 * (error, warn, info, http, debug) et est émis en JSON en production pour être
 * ingéré par un service centralisé (Loki, ELK, Azure Monitor, CloudWatch...).
 *
 * Variables d'environnement :
 * - `LOG_LEVEL` : niveau minimum (défaut `info`, `debug` en développement)
 * - `LOG_DIR`   : si défini, écrit aussi dans `error.log`, `combined.log` et `audit.log`
 * - `APP_ENV`   : nom de l'environnement (`preprod`, `production`...) ajouté à chaque log
 *
 * @module utils/logger
 */
const path = require('path');
const winston = require('winston');

const env = process.env.NODE_ENV || 'development';
const appEnv = process.env.APP_ENV || env;

/** Ne garde que les entrées du journal d'audit (category = "audit"). */
const auditOnly = winston.format((info) => (info.category === 'audit' ? info : false));
const isProd = env === 'production';

const transports = [
  new winston.transports.Console({
    format: isProd
      ? winston.format.json()
      : winston.format.combine(winston.format.colorize(), winston.format.simple()),
  }),
];

if (process.env.LOG_DIR) {
  transports.push(
    new winston.transports.File({
      filename: path.join(process.env.LOG_DIR, 'error.log'),
      level: 'error',
      maxsize: 10 * 1024 * 1024, // rotation à 10 Mo
      maxFiles: 5,
    }),
    new winston.transports.File({
      filename: path.join(process.env.LOG_DIR, 'combined.log'),
      maxsize: 10 * 1024 * 1024,
      maxFiles: 5,
    }),
    // Journal d'audit séparé : conservé plus longtemps, consulté en cas d'incident
    new winston.transports.File({
      filename: path.join(process.env.LOG_DIR, 'audit.log'),
      format: winston.format.combine(auditOnly(), winston.format.json()),
      maxsize: 10 * 1024 * 1024,
      maxFiles: 20,
    })
  );
}

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || (isProd ? 'info' : 'debug'),
  silent: env === 'test',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'task-api', env: appEnv },
  transports,
});

/** Flux utilisé par morgan pour envoyer les logs HTTP vers Winston. */
logger.stream = {
  write: (message) => logger.http(message.trim()),
};

/**
 * Journal d'audit : trace QUI a fait QUOI, QUAND et D'OÙ sur les actions
 * sensibles (connexions, inscriptions, suppressions). Écrit dans `audit.log`.
 *
 * @param {string} action identifiant de l'événement (ex. `auth.login.failure`)
 * @param {object} [details] contexte : userId, ip, ressource concernée...
 * @example logger.audit('task.delete', { userId, taskId, ip: req.ip });
 */
logger.audit = (action, details = {}) => logger.info(action, { category: 'audit', action, ...details });

module.exports = logger;
