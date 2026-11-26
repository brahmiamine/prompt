import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await (await db()).query("SELECT 1");
    // Sans ces réglages, la connexion ou les e-mails ne marchent pas : le déploiement doit échouer.
    const missing = ["NEXTAUTH_URL", "NEXTAUTH_SECRET", "SMTP_HOST"].filter((name) => !process.env[name]);
    if (missing.length) throw new Error(`variables manquantes : ${missing.join(", ")}`);
    return Response.json({ ok: true });
  } catch (error) {
    console.error("santé :", (error as Error).message);
    return Response.json({ ok: false }, { status: 503 });
  }
}
