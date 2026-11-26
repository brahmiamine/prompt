import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

// Format « scrypt:<sel>:<empreinte> » : pas de « $ », que Docker Compose interpréterait dans un .env.
export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  return `scrypt:${salt.toString("hex")}:${scryptSync(password, salt, 32).toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split(":");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  if (expected.length !== 32) return false;
  return timingSafeEqual(scryptSync(password, Buffer.from(salt, "hex"), 32), expected);
}
