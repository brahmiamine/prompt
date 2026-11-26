import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { RowDataPacket } from "mysql2";
import { db } from "./db";

const COOKIE = "session";
const DAYS = 30;
const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
// Changer le mot de passe invalide toutes les sessions ouvertes.
const passwordTag = () => sha256(process.env.APP_PASSWORD_HASH ?? "");

export const isLoggedIn = cache(async (): Promise<boolean> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return false;
  const [rows] = await (await db()).query<RowDataPacket[]>(
    "SELECT 1 FROM sessions WHERE token_hash = ? AND password_tag = ? AND expires_at > UTC_TIMESTAMP()",
    [sha256(token), passwordTag()],
  );
  return rows.length === 1;
});

/** À appeler dans chaque page et chaque action protégée. */
export async function requireAuth(): Promise<void> {
  if (!(await isLoggedIn())) redirect("/login");
}

export async function createSession(): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const pool = await db();
  await pool.query("DELETE FROM sessions WHERE expires_at <= UTC_TIMESTAMP()");
  await pool.query(
    "INSERT INTO sessions (token_hash, password_tag, expires_at) VALUES (?, ?, UTC_TIMESTAMP() + INTERVAL ? DAY)",
    [sha256(token), passwordTag(), DAYS],
  );
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DAYS * 86400,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await (await db()).query("DELETE FROM sessions WHERE token_hash = ?", [sha256(token)]);
  jar.delete(COOKIE);
}
