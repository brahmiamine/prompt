"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { after } from "next/server";
import { redirect } from "next/navigation";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import type { PoolConnection } from "mysql2/promise";
import { clientIp, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { finishPasswordReset, startPasswordReset } from "@/lib/reset";
import { allowAttempt } from "@/lib/rate-limit";
import { parseCategoryName, parseEmail, parseId, parseNewPassword, parsePrompt, parseRegistration, type PromptInput } from "@/lib/validate";

export type FormState = { error?: string; ok?: boolean };

const isDuplicate = (error: unknown) => (error as { code?: string }).code === "ER_DUP_ENTRY";
const TOO_MANY = "Trop de tentatives. Réessayez dans 15 minutes.";
const isMissingReference = (error: unknown) => (error as { code?: string }).code === "ER_NO_REFERENCED_ROW_2";

export async function register(_: FormState, form: FormData): Promise<FormState> {
  if (!allowAttempt(`register:${clientIp(await headers())}`, 5)) return { error: TOO_MANY };
  const parsed = parseRegistration(form);
  if ("error" in parsed) return parsed;
  const { name, email, password } = parsed.data;
  try {
    await (await db()).query("INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)", [name, email, hashPassword(password)]);
  } catch (error) {
    if (isDuplicate(error)) return { error: "Un compte existe déjà avec cette adresse." };
    throw error;
  }
  return { ok: true };
}

/** Réponse identique que le compte existe ou non. */
export async function requestPasswordReset(_: FormState, form: FormData): Promise<FormState> {
  const email = parseEmail(form.get("email"));
  if (!email) return { error: "Adresse e-mail invalide." };
  if (!allowAttempt(`forgot:${clientIp(await headers())}`, 5)) return { error: TOO_MANY };
  if (allowAttempt(`forgot-email:${email}`, 3)) {
    // Après la réponse : la durée d'envoi ne révèle pas l'existence du compte.
    after(() => startPasswordReset(email).catch((error) => console.error("e-mail de réinitialisation non envoyé :", (error as Error).message)));
  }
  return { ok: true };
}

export async function resetPassword(token: string, _: FormState, form: FormData): Promise<FormState> {
  if (!allowAttempt(`reset:${clientIp(await headers())}`, 10)) return { error: TOO_MANY };
  const parsed = parseNewPassword(form.get("password"));
  if ("error" in parsed) return parsed;
  if (parsed.password !== form.get("confirm")) return { error: "Les deux mots de passe sont différents." };
  if (!(await finishPasswordReset(String(token), parsed.password))) return { error: "Ce lien n’est plus valable. Faites une nouvelle demande." };
  return { ok: true };
}

/** Renvoie la catégorie choisie, en la créant au besoin (ou en reprenant celle qui porte déjà ce nom). */
async function resolveCategory(connection: PoolConnection, userId: number, input: PromptInput): Promise<number | null> {
  if (input.newCategory) {
    const [result] = await connection.query<ResultSetHeader>(
      "INSERT INTO categories (user_id, name) VALUES (?, ?) ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)",
      [userId, input.newCategory],
    );
    return result.insertId;
  }
  if (input.categoryId === null) return null;
  // La catégorie doit appartenir à la personne connectée.
  const [rows] = await connection.query<RowDataPacket[]>(
    "SELECT id FROM categories WHERE id = ? AND user_id = ? FOR UPDATE",
    [input.categoryId, userId],
  );
  if (!rows.length) throw Object.assign(new Error("catégorie introuvable"), { code: "ER_NO_REFERENCED_ROW_2" });
  return input.categoryId;
}

/** Crée (id null) ou modifie un prompt de l'utilisateur, catégorie comprise, en une transaction. */
async function writePrompt(userId: number, id: number | null, input: PromptInput): Promise<{ id: number } | { error: string }> {
  const { title, content } = input;
  const connection = await (await db()).getConnection();
  try {
    await connection.beginTransaction();
    const categoryId = await resolveCategory(connection, userId, input);
    let savedId = id;
    if (id === null) {
      const [result] = await connection.query<ResultSetHeader>(
        "INSERT INTO prompts (user_id, title, content, category_id) VALUES (?, ?, ?, ?)",
        [userId, title, content, categoryId],
      );
      savedId = result.insertId;
    } else {
      const [result] = await connection.query<ResultSetHeader>(
        "UPDATE prompts SET title = ?, content = ?, category_id = ? WHERE id = ? AND user_id = ?",
        [title, content, categoryId, id, userId],
      );
      if (result.affectedRows === 0) {
        await connection.rollback();
        return { error: "Ce prompt n’existe plus." };
      }
    }
    await connection.commit();
    return { id: savedId! };
  } catch (error) {
    await connection.rollback();
    if (isMissingReference(error)) return { error: "Cette catégorie n’existe plus. Choisissez-en une autre." };
    console.error("enregistrement du prompt impossible", (error as Error).message);
    return { error: "Enregistrement impossible. Réessayez." };
  } finally {
    connection.release();
  }
}

export async function savePrompt(id: number | null, _: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  if (id !== null && !Number.isInteger(id)) return { error: "Prompt invalide." };
  const parsed = parsePrompt(form);
  if ("error" in parsed) return parsed;
  const saved = await writePrompt(user.id, id, parsed.data);
  if ("error" in saved) return saved;
  revalidatePath("/", "layout");
  redirect(`/prompts/${saved.id}`);
}

/** Un fichier importé par appel : un refus n'empêche pas les autres. */
export async function importPrompt(form: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = parsePrompt(form);
  if ("error" in parsed) return parsed;
  const saved = await writePrompt(user.id, null, parsed.data);
  if ("error" in saved) return saved;
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deletePrompt(id: number): Promise<void> {
  const user = await requireUser();
  if (!Number.isInteger(id)) return;
  await (await db()).query("DELETE FROM prompts WHERE id = ? AND user_id = ?", [id, user.id]);
  revalidatePath("/", "layout");
  redirect("/");
}

/** Crée une catégorie, ou la renomme quand le formulaire porte un identifiant. */
export async function saveCategory(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = parseCategoryName(String(form.get("name") ?? ""));
  if ("error" in parsed) return parsed;
  const id = parseId(form.get("id"));
  try {
    const pool = await db();
    if (id) await pool.query("UPDATE categories SET name = ? WHERE id = ? AND user_id = ?", [parsed.name, id, user.id]);
    else await pool.query("INSERT INTO categories (user_id, name) VALUES (?, ?)", [user.id, parsed.name]);
  } catch (error) {
    if (isDuplicate(error)) return { error: "Cette catégorie existe déjà." };
    throw error;
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteCategory(id: number): Promise<void> {
  const user = await requireUser();
  if (!Number.isInteger(id)) return;
  await (await db()).query("DELETE FROM categories WHERE id = ? AND user_id = ?", [id, user.id]);
  revalidatePath("/", "layout");
}
