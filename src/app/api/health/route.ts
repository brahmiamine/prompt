import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await (await db()).query("SELECT 1");
    // Sans mot de passe configuré, personne ne peut se connecter : le déploiement doit échouer.
    if (!process.env.APP_PASSWORD_HASH) throw new Error("APP_PASSWORD_HASH manquant");
    return Response.json({ ok: true });
  } catch (error) {
    console.error("santé :", (error as Error).message);
    return Response.json({ ok: false }, { status: 503 });
  }
}
