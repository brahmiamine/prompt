import "server-only";
import mysql from "mysql2/promise";

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS categories (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(60) NOT NULL UNIQUE
  ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS prompts (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(160) NOT NULL,
    content MEDIUMTEXT NOT NULL,
    category_id INT UNSIGNED NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX (updated_at),
    INDEX (title),
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
  ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash CHAR(64) PRIMARY KEY,
    password_tag CHAR(64) NOT NULL,
    expires_at DATETIME NOT NULL
  )`,
];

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
    for (const statement of SCHEMA) await pool.query(statement);
  })().catch((error) => {
    cache.ready = undefined;
    throw error;
  });
  await cache.ready;
  return pool;
}
