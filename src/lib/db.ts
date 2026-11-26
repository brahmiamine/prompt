import "server-only";
import mysql from "mysql2/promise";

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(60) NOT NULL,
    email VARCHAR(254) NOT NULL UNIQUE,
    password_hash VARCHAR(120) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS categories (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    name VARCHAR(60) NOT NULL,
    UNIQUE KEY (user_id, name),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS prompts (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    title VARCHAR(160) NOT NULL,
    content MEDIUMTEXT NOT NULL,
    category_id INT UNSIGNED NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX (user_id, updated_at),
    INDEX (user_id, title),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
  ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS user_sessions (
    sid_hash CHAR(64) PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    expires_at DATETIME NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS password_resets (
    token_hash CHAR(64) PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    expires_at DATETIME NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`,
];

/**
 * Passage de la version à mot de passe unique aux comptes. Les tables vides sont recréées ; les données existantes
 * sont rattachées au compte MIGRATION_OWNER_EMAIL, qui choisit son mot de passe via « Mot de passe oublié ».
 * Chaque table est convertie par une seule instruction : relancer après une interruption est sans risque.
 */
async function migrateSingleUser(pool: mysql.Pool): Promise<void> {
  const [columns] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT table_name AS t, column_name AS c FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name IN ('prompts', 'categories')",
  );
  const outdated = (table: string) => columns.some((x) => x.t === table) && !columns.some((x) => x.t === table && x.c === "user_id");
  if (!outdated("prompts") && !outdated("categories")) return;

  const [[rows]] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT (SELECT COUNT(*) FROM prompts) + (SELECT COUNT(*) FROM categories) AS total",
  );
  if (Number(rows.total) === 0) {
    await pool.query("DROP TABLE prompts, categories");
  } else {
    const email = process.env.MIGRATION_OWNER_EMAIL?.trim().toLowerCase();
    if (!email) throw new Error("Migration arrêtée : définir MIGRATION_OWNER_EMAIL pour attribuer les données existantes");
    await pool.query(SCHEMA[0]);
    // Empreinte invalide : aucune connexion possible avant la réinitialisation par e-mail.
    await pool.query("INSERT IGNORE INTO users (name, email, password_hash) VALUES (?, ?, 'a-definir')", [email.split("@")[0].slice(0, 60), email]);
    const [[owner]] = await pool.query<mysql.RowDataPacket[]>("SELECT id FROM users WHERE email = ?", [email]);
    const id = Number(owner.id);
    // DEFAULT remplit les lignes existantes sans modifier leur date de mise à jour.
    const addOwner = `ADD COLUMN user_id INT UNSIGNED NOT NULL DEFAULT ${id} AFTER id, ADD FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE`;
    if (outdated("categories")) await pool.query(`ALTER TABLE categories ${addOwner}, DROP INDEX name, ADD UNIQUE KEY (user_id, name)`);
    if (outdated("prompts")) await pool.query(`ALTER TABLE prompts ${addOwner}, ADD INDEX (user_id, updated_at), ADD INDEX (user_id, title)`);
    for (const table of ["categories", "prompts"]) await pool.query(`ALTER TABLE ${table} ALTER user_id DROP DEFAULT`);
  }
  await pool.query("DROP TABLE IF EXISTS sessions");
}

type Cache = { pool?: mysql.Pool; ready?: Promise<void> };
const cache = ((globalThis as { __db?: Cache }).__db ??= {});

export async function db(): Promise<mysql.Pool> {
  const pool = (cache.pool ??= mysql.createPool({
    socketPath: process.env.DB_SOCKET || undefined,
    host: process.env.DB_SOCKET ? undefined : process.env.DB_HOST,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    charset: "utf8mb4",
    connectionLimit: 5,
    connectTimeout: 5000,
  }));
  cache.ready ??= (async () => {
    await migrateSingleUser(pool);
    for (const statement of SCHEMA) await pool.query(statement);
  })().catch((error) => {
    cache.ready = undefined;
    throw error;
  });
  await cache.ready;
  return pool;
}
