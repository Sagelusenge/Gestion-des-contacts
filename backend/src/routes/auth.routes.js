import bcrypt from 'bcryptjs';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';

const router = Router();

function validUsername(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function normalizeProfileImage(value) {
  if (value === null || value === '') return null;
  const image = String(value || '');
  if (image.length > 1_500_000 || !/^data:image\/(?:png|jpeg|webp);base64,[\w+/]+=*$/i.test(image)) {
    throw httpError(400, 'Image invalide. Utilisez un fichier PNG, JPEG ou WebP de moins de 1 Mo.');
  }
  return image;
}

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const username = String(req.body.username || '').trim();
    const password = String(req.body.password || '');

    if (!username || !password) {
      throw httpError(400, 'Nom utilisateur et mot de passe requis.');
    }

    const [users] = await pool.execute(
      `SELECT id, username, password_hash, role, must_change_password, profile_image
       FROM users
       WHERE username = :username
       LIMIT 1`,
      { username }
    );

    const user = users[0];
    const isValidPassword = user
      ? await bcrypt.compare(password, user.password_hash)
      : false;

    if (!user || !isValidPassword) {
      throw httpError(401, 'Identifiants invalides.');
    }

    await pool.execute(
      `INSERT INTO audit_logs (user_id, actor_username, method, route, status_code)
       VALUES (:userId, :username, 'LOGIN', '/api/auth/login', 200)`,
      { userId: user.id, username: user.username }
    );

    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        role: user.role,
        mustChangePassword: Boolean(user.must_change_password)
      },
      env.jwt.secret,
      { expiresIn: env.jwt.expiresIn }
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        mustChangePassword: Boolean(user.must_change_password),
        profileImage: user.profile_image || null
      }
    });
  })
);

router.post(
  '/change-password',
  authenticate,
  asyncHandler(async (req, res) => {
    const currentPassword = String(req.body.currentPassword || '');
    const newPassword = String(req.body.newPassword || '');

    if (!currentPassword || !newPassword) {
      throw httpError(400, 'Mot de passe actuel et nouveau mot de passe requis.');
    }

    if (newPassword.length < 8) {
      throw httpError(400, 'Le nouveau mot de passe doit comporter au moins 8 caractères.');
    }

    const [users] = await pool.execute(
      `SELECT id, username, password_hash, role, profile_image
       FROM users
       WHERE id = :id
       LIMIT 1`,
      { id: req.user.id }
    );
    const user = users[0];

    if (!user || !(await bcrypt.compare(currentPassword, user.password_hash))) {
      throw httpError(401, 'Le mot de passe actuel est incorrect.');
    }

    if (currentPassword === newPassword) {
      throw httpError(400, 'Choisissez un nouveau mot de passe différent de l’actuel.');
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await pool.execute(
      `UPDATE users
       SET password_hash = :passwordHash, must_change_password = 0
       WHERE id = :id`,
      { passwordHash, id: user.id }
    );

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      env.jwt.secret,
      { expiresIn: env.jwt.expiresIn }
    );

    res.json({
      token,
      user: { id: user.id, username: user.username, role: user.role, mustChangePassword: false, profileImage: user.profile_image || null }
    });
  })
);

router.get('/me', authenticate, asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    'SELECT id, username, role, profile_image FROM users WHERE id = :id LIMIT 1',
    { id: req.user.id }
  );
  if (!rows[0]) throw httpError(404, 'Utilisateur non trouvé.');
  res.json({ user: { id: rows[0].id, username: rows[0].username, role: rows[0].role, profileImage: rows[0].profile_image || null } });
}));

router.patch('/me', authenticate, asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    'SELECT id, username, role, profile_image FROM users WHERE id = :id LIMIT 1',
    { id: req.user.id }
  );
  const currentUser = rows[0];
  if (!currentUser) throw httpError(404, 'Utilisateur non trouvé.');

  const username = req.body.username === undefined ? currentUser.username : String(req.body.username).trim().toLowerCase();
  const profileImage = req.body.profileImage === undefined ? currentUser.profile_image : normalizeProfileImage(req.body.profileImage);
  if (!validUsername(username)) throw httpError(400, 'Adresse email ou identifiant invalide.');

  try {
    await pool.execute(
      `UPDATE users SET username = :username, profile_image = :profileImage WHERE id = :id`,
      { id: currentUser.id, username, profileImage }
    );
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') throw httpError(409, 'Cet identifiant est déjà utilisé.');
    throw error;
  }

  const token = jwt.sign({ id: currentUser.id, username, role: currentUser.role }, env.jwt.secret, { expiresIn: env.jwt.expiresIn });
  res.json({ token, user: { id: currentUser.id, username, role: currentUser.role, profileImage } });
}));

router.get(
  '/users',
  authenticate,
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const [users] = await pool.execute(
      `SELECT id, username, role, must_change_password, profile_image, created_at, updated_at
       FROM users
       ORDER BY created_at DESC`
    );

    res.json({ data: users });
  })
);

router.post(
  '/users',
  authenticate,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const username = String(req.body.username || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const role = String(req.body.role || 'viewer').trim().toLowerCase();

    if (!username || !password) {
      throw httpError(400, 'Email et mot de passe requis.');
    }

    if (!validUsername(username)) {
      throw httpError(400, 'Email invalide.');
    }

    if (password.length < 6) {
      throw httpError(400, 'Le mot de passe doit avoir au moins 6 caracteres.');
    }

    if (role !== 'admin' && role !== 'viewer') {
      throw httpError(400, 'Role invalide. Les roles valides sont admin ou viewer.');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    try {
      const [result] = await pool.execute(
        `INSERT INTO users (username, password_hash, role, must_change_password)
         VALUES (:username, :passwordHash, :role, 1)`,
        { username, passwordHash, role }
      );

      const [rows] = await pool.execute(
        `SELECT id, username, role, must_change_password, profile_image, created_at, updated_at
         FROM users
         WHERE id = :id`,
        { id: result.insertId }
      );

      res.status(201).json({ data: rows[0] });
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw httpError(409, 'Cet email existe deja.');
      }

      throw error;
    }
  })
);

router.patch(
  '/users/:id',
  authenticate,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    const username = String(req.body.username || '').trim().toLowerCase();
    const role = String(req.body.role || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!Number.isInteger(id)) throw httpError(400, 'ID utilisateur invalide.');
    if (!validUsername(username)) throw httpError(400, 'Adresse email invalide.');
    if (!['admin', 'viewer'].includes(role)) throw httpError(400, 'Rôle invalide.');
    if (req.user.id === id && role !== 'admin') throw httpError(400, 'Vous ne pouvez pas retirer votre propre rôle admin.');
    if (password && password.length < 8) throw httpError(400, 'Le mot de passe provisoire doit comporter au moins 8 caractères.');

    try {
      const passwordHash = password ? await bcrypt.hash(password, 10) : null;
      await pool.execute(
        `UPDATE users
         SET username = :username,
             role = :role,
             password_hash = COALESCE(:passwordHash, password_hash),
             must_change_password = IF(:passwordHash IS NULL, must_change_password, 1)
         WHERE id = :id`,
        { id, username, role, passwordHash }
      );
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') throw httpError(409, 'Cet identifiant est déjà utilisé.');
      throw error;
    }

    const [rows] = await pool.execute(
      `SELECT id, username, role, must_change_password, profile_image, created_at, updated_at
       FROM users WHERE id = :id LIMIT 1`,
      { id }
    );
    if (!rows[0]) throw httpError(404, 'Utilisateur non trouvé.');
    res.json({ data: rows[0] });
  })
);

router.patch(
  '/users/:id/role',
  authenticate,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const role = String(req.body.role || '').trim().toLowerCase();

    if (isNaN(id)) {
      throw httpError(400, 'ID utilisateur invalide.');
    }

    if (role !== 'admin' && role !== 'viewer') {
      throw httpError(400, 'Role invalide. Les roles valides sont admin ou viewer.');
    }

    if (req.user.id === id && role !== 'admin') {
      throw httpError(400, 'Vous ne pouvez pas retirer votre propre role admin.');
    }

    const [result] = await pool.execute(
      `UPDATE users
       SET role = :role
       WHERE id = :id`,
      { role, id }
    );

    if (result.affectedRows === 0) {
      throw httpError(404, 'Utilisateur non trouve.');
    }

    const [rows] = await pool.execute(
      `SELECT id, username, role, created_at, updated_at
       FROM users
       WHERE id = :id`,
      { id }
    );

    res.json({ data: rows[0] });
  })
);

router.delete(
  '/users/:id',
  authenticate,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);

    if (isNaN(id)) {
      throw httpError(400, 'ID utilisateur invalide.');
    }

    if (req.user.id === id) {
      throw httpError(400, 'Vous ne pouvez pas supprimer votre propre compte.');
    }

    const [result] = await pool.execute(
      `DELETE FROM users
       WHERE id = :id`,
      { id }
    );

    if (result.affectedRows === 0) {
      throw httpError(404, 'Utilisateur non trouve.');
    }

    res.json({ message: 'Utilisateur supprime avec succes.' });
  })
);

router.get(
  '/audit',
  authenticate,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 70));
    const offset = (page - 1) * limit;
    const q = String(req.query.q || '').trim();
    const action = String(req.query.action || '').trim().toUpperCase();
    const from = String(req.query.from || '').trim();
    const to = String(req.query.to || '').trim();
    const filters = [];
    const filterParams = {};

    if (q) { filters.push('(actor_username LIKE :q OR route LIKE :q)'); filterParams.q = `%${q}%`; }
    if (action) { filters.push('method = :action'); filterParams.action = action; }
    if (from) { filters.push('created_at >= :fromDate'); filterParams.fromDate = `${from} 00:00:00`; }
    if (to) { filters.push('created_at < DATE_ADD(:toDate, INTERVAL 1 DAY)'); filterParams.toDate = `${to} 00:00:00`; }
    const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
    const pageParams = { ...filterParams, limit, offset };
    const [[countRows], [rows]] = await Promise.all([
      pool.execute(`SELECT COUNT(*) AS total FROM audit_logs ${where}`, filterParams),
      pool.execute(
        `SELECT id, user_id, actor_username, method, route, status_code, created_at
         FROM audit_logs ${where}
         ORDER BY created_at DESC, id DESC
         LIMIT :limit OFFSET :offset`,
        pageParams
      )
    ]);
    const total = Number(countRows[0]?.total || 0);
    res.json({ data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  })
);

export default router;
