import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { RowDataPacket } from "mysql2";
import { redirect } from "next/navigation";
import { getServerSession, type NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { cache } from "react";
import { db } from "./db";
import { hashPassword, verifyPassword } from "./password";
import { allowAttempt, clearAttempts } from "./rate-limit";
import { parseEmail, PASSWORD } from "./validate";

const DAYS = 30;
export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
// Comparaison factice pour un compte inconnu : la durée de réponse reste la même.
const DUMMY_HASH = hashPassword(randomBytes(16).toString("hex"));

/** Dernière valeur de X-Forwarded-For : celle ajoutée par Caddy. */
export function clientIp(headers: Headers | Record<string, unknown> | undefined): string {
  const raw = headers instanceof Headers ? headers.get("x-forwarded-for") : headers?.["x-forwarded-for"];
  return String(raw ?? "").split(",").at(-1)?.trim() || "local";
}

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt", maxAge: DAYS * 86400 },
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      credentials: { email: {}, password: {} },
      async authorize(credentials, request) {
        const ip = clientIp(request.headers);
        const email = parseEmail(credentials?.email);
        const password = credentials?.password ?? "";
        if (!allowAttempt(`login:${ip}`, 30) || !allowAttempt(`login:${ip}:${email}`)) throw new Error("RATE_LIMIT");
        if (!email || password.length > PASSWORD.max) return null;
        const [rows] = await (await db()).query<RowDataPacket[]>("SELECT id, name, email, password_hash FROM users WHERE email = ?", [email]);
        const user = rows[0];
        if (!verifyPassword(password, user?.password_hash ?? DUMMY_HASH) || !user) {
          console.warn(`connexion refusée depuis ${ip}`);
          return null;
        }
        clearAttempts(`login:${ip}:${email}`);
        return { id: String(user.id), name: user.name, email: user.email };
      },
    }),
  ],
  callbacks: {
    // La session est aussi enregistrée en base, pour pouvoir la révoquer (déconnexion, changement de mot de passe).
    async jwt({ token, user }) {
      if (user) {
        const sid = randomBytes(32).toString("base64url");
        const pool = await db();
        await pool.query("DELETE FROM user_sessions WHERE expires_at <= UTC_TIMESTAMP()");
        await pool.query("INSERT INTO user_sessions (sid_hash, user_id, expires_at) VALUES (?, ?, UTC_TIMESTAMP() + INTERVAL ? DAY)", [sha256(sid), Number(user.id), DAYS]);
        token.sid = sid;
      }
      return token;
    },
    async session({ session, token }) {
      session.sid = token.sid;
      return session;
    },
  },
  events: {
    async signOut({ token }) {
      if (token?.sid) await (await db()).query("DELETE FROM user_sessions WHERE sid_hash = ?", [sha256(token.sid)]);
    },
  },
};

export type User = { id: number; name: string; email: string };

export const currentUser = cache(async (): Promise<User | null> => {
  const sid = (await getServerSession(authOptions))?.sid;
  if (!sid) return null;
  const [rows] = await (await db()).query<RowDataPacket[]>(
    `SELECT u.id, u.name, u.email FROM user_sessions s JOIN users u ON u.id = s.user_id
     WHERE s.sid_hash = ? AND s.expires_at > UTC_TIMESTAMP()`,
    [sha256(sid)],
  );
  return (rows[0] as User | undefined) ?? null;
});

/** À appeler dans chaque page et chaque action protégée. */
export async function requireUser(): Promise<User> {
  return (await currentUser()) ?? redirect("/login");
}
