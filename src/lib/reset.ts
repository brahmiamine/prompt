import "server-only";
import { randomBytes } from "node:crypto";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { sha256 } from "./auth";
import { db } from "./db";
import { sendMail } from "./mail";
import { hashPassword } from "./password";

const MINUTES = 60;

export async function startPasswordReset(email: string): Promise<void> {
  const pool = await db();
  const [rows] = await pool.query<RowDataPacket[]>("SELECT id FROM users WHERE email = ?", [email]);
  if (!rows.length) return;
  const token = randomBytes(32).toString("base64url");
  await pool.query("DELETE FROM password_resets WHERE user_id = ? OR expires_at <= UTC_TIMESTAMP()", [rows[0].id]);
  await pool.query("INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, UTC_TIMESTAMP() + INTERVAL ? MINUTE)", [sha256(token), rows[0].id, MINUTES]);
  // L'adresse du lien vient de la configuration, jamais des en-têtes de la requête.
  const link = new URL(`/reset-password?token=${token}`, process.env.NEXTAUTH_URL).href;
  await sendMail(
    email,
    "Réinitialisation de votre mot de passe",
    `Bonjour,\n\nPour choisir un nouveau mot de passe, ouvrez ce lien (valable ${MINUTES} minutes, utilisable une fois) :\n${link}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez ce message.\n`,
  );
}

/** Consomme le lien, change le mot de passe et ferme toutes les sessions. */
export async function finishPasswordReset(token: string, password: string): Promise<boolean> {
  const connection = await (await db()).getConnection();
  try {
    await connection.beginTransaction();
    const hash = sha256(token);
    const [rows] = await connection.query<RowDataPacket[]>(
      "SELECT user_id FROM password_resets WHERE token_hash = ? AND expires_at > UTC_TIMESTAMP() FOR UPDATE",
      [hash],
    );
    const [removed] = await connection.query<ResultSetHeader>("DELETE FROM password_resets WHERE token_hash = ?", [hash]);
    if (!rows.length || removed.affectedRows !== 1) {
      await connection.rollback();
      return false;
    }
    const userId = rows[0].user_id;
    await connection.query("UPDATE users SET password_hash = ? WHERE id = ?", [hashPassword(password), userId]);
    await connection.query("DELETE FROM user_sessions WHERE user_id = ?", [userId]);
    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
