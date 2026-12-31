import { readFile } from 'node:fs/promises';
import { pool } from './db.js';

const lockName = 'cbca:schema-migrations';
const migrationFiles = [
  { name: '007_require-first-login-password-change.sql', table: 'users', column: 'must_change_password' },
  { name: '008_create-audit-logs.sql', table: 'audit_logs' },
  { name: '009_add-user-profile-image.sql', table: 'users', column: 'profile_image' },
  { name: '010_add-pastor-birth-date.sql', table: 'pastors', column: 'date_naissance' }
];

async function migrationAlreadyApplied(connection, migration) {
  const metadata = migration.column ? 'columns' : 'tables';
  const nameColumn = migration.column ? 'column_name' : 'table_name';
  const nameValue = migration.column || migration.table;
  const [rows] = await connection.execute(
    `SELECT COUNT(*) AS count FROM information_schema.${metadata}
     WHERE table_schema = DATABASE() AND table_name = ? AND ${nameColumn} = ?`,
    [migration.table, nameValue]
  );
  return Number(rows[0]?.count) > 0;
}

export async function runStartupMigrations() {
  const connection = await pool.getConnection();
  let lockAcquired = false;

  try {
    const [lockRows] = await connection.execute('SELECT GET_LOCK(?, 30) AS acquired', [lockName]);
    lockAcquired = Number(lockRows[0]?.acquired) === 1;
    if (!lockAcquired) throw new Error('Impossible d’obtenir le verrou des migrations après 30 secondes.');

    const [users] = await connection.execute(
      `SELECT COUNT(*) AS count FROM information_schema.tables
       WHERE table_schema = DATABASE() AND table_name = 'users'`
    );
    if (Number(users[0]?.count) === 0) throw new Error('La table users est absente. Appliquez database/schema.sql avant le démarrage de l’API.');

    for (const migration of migrationFiles) {
      if (await migrationAlreadyApplied(connection, migration)) {
        console.log(`Migration ${migration.name} déjà appliquée.`);
        continue;
      }
      const path = new URL(`../../../database/migrations/${migration.name}`, import.meta.url);
      await connection.query(await readFile(path, 'utf8'));
      console.log(`Migration ${migration.name} appliquée.`);
    }
  } finally {
    if (lockAcquired) await connection.execute('SELECT RELEASE_LOCK(?)', [lockName]).catch(() => {});
    connection.release();
  }
}
