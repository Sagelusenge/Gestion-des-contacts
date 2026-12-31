import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';

const ignoredRoutes = new Set(['/api/health', '/api/auth/login']);

export function auditRequests(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || ignoredRoutes.has(req.path)) return next();

  const [scheme, token] = String(req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return next();

  let actor;
  try {
    actor = jwt.verify(token, env.jwt.secret);
  } catch {
    return next();
  }

  const safeRoute = String(req.originalUrl || req.path).split('?')[0].slice(0, 255);
  res.once('finish', () => {
    if (res.statusCode < 200 || res.statusCode >= 400) return;
    pool.execute(
      `INSERT INTO audit_logs (user_id, actor_username, method, route, status_code)
       VALUES (:userId, :username, :method, :route, :statusCode)`,
      { userId: actor.id, username: actor.username, method: req.method, route: safeRoute, statusCode: res.statusCode }
    ).catch((error) => console.error('Impossible d’enregistrer le mouvement dans l’audit:', error.message));
  });
  return next();
}
