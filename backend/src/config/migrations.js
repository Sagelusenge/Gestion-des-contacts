import { readFile } from 'node:fs/promises';
import { pool } from './db.js';

const migration007Path = new URL('../../../database/migrations/007_require-first-login-password-change.sql', import.meta.url);
const migrationLockName = 'cbca:007-require-first-login-password-change';

export async function runStartupMigrations() {
  const connection = await pool.getConnection();
  let lockAcquired = false;

  try {
    const [lockRows] = await connection.execute('SELECT GET_LOCK(?, 30) AS acquired', [migrationLockName]);
    lockAcquired = Number(lockRows[0]?.acquired) === 1;
    if (!lockAcquired) {
      throw new Error('Impossible d’obtenir le verrou des migrations après 30 secondes.');
    }

    const [tables] = await connection.execute(
      `SELECT COUNT(*) AS count
       FROM information_schema.tables
       WHERE table_schema = DATABASE() AND table_name = 'users'`
    );
    if (Number(tables[0]?.count) === 0) {
      throw new Error('La table users est absente. Appliquez database/schema.sql avant le démarrage de l’API.');
    }

    const [columns] = await connection.execute(
      `SELECT COUNT(*) AS count
       FROM information_schema.columns
       WHERE table_schema = DATABASE()
         AND table_name = 'users'
         AND column_name = 'must_change_password'`
    );

    if (Number(columns[0]?.count) > 0) {
      console.log('Migration 007 déjà appliquée.');
      return;
    }

    const migrationSql = await readFile(migration007Path, 'utf8');
    await connection.query(migrationSql);
    console.log('Migration 007 appliquée : changement du mot de passe à la première connexion.');
  } finally {
    if (lockAcquired) {
      await connection.execute('SELECT RELEASE_LOCK(?)', [migrationLockName]).catch(() => {});
    }
    connection.release();
  }
}
