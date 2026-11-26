import "server-only";
import nodemailer from "nodemailer";

export async function sendMail(to: string, subject: string, text: string): Promise<void> {
  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASSWORD, SMTP_FROM } = process.env;
  const secure = SMTP_SECURE === "true";
  const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 587),
    secure,
    // Jamais d'identifiants en clair : STARTTLS obligatoire dès qu'on s'authentifie.
    requireTLS: !secure && Boolean(SMTP_USER),
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASSWORD } : undefined,
    connectionTimeout: 10_000,
    socketTimeout: 20_000,
  });
  await transport.sendMail({ from: SMTP_FROM || SMTP_USER, to: { name: "", address: to }, subject, text });
}
