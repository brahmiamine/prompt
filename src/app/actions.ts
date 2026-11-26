"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ResultSetHeader } from "mysql2";
import type { PoolConnection } from "mysql2/promise";
import { createSession, destroySession, requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { allowAttempt, clearAttempts } from "@/lib/rate-limit";
import { parseCategoryName, parseId, parsePrompt, type PromptInput } from "@/lib/validate";

export type FormState = { error?: string; ok?: boolean };

const isDuplicate = (error: unknown) => (error as { code?: string }).code === "ER_DUP_ENTRY";
const isMissingReference = (error: unknown) => (error as { code?: string }).code === "ER_NO_REFERENCED_ROW_2";

export async function login(_: FormState, form: FormData): Promise<FormState> {
  // Dernière valeur de X-Forwarded-For : celle ajoutée par Caddy.
  const ip = (await headers()).get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "local";
  if (!allowAttempt(ip)) return { error: "Trop de tentatives. Réessayez dans 15 minutes." };
  const password = form.get("password");
  if (typeof password !== "string" || password.length > 200 || !verifyPassword(password, process.env.APP_PASSWORD_HASH ?? "")) {
    console.warn(`connexion refusée depuis ${ip}`);
    return { error: "Mot de passe incorrect." };
  }
  clearAttempts(ip);
  await createSession();
  redirect("/");
}

export async function logout(): Promise<void> {
  await destroySession();
  redirect("/login");
}

/** Renvoie la catégorie choisie, en la créant au besoin (ou en reprenant celle qui porte déjà ce nom). */
async function resolveCategory(connection: PoolConnection, input: PromptInput): Promise<number | null> {
  if (!input.newCategory) return input.categoryId;
  const [result] = await connection.query<ResultSetHeader>(
    "INSERT INTO categories (name) VALUES (?) ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)",
    [input.newCategory],
  );
  return result.insertId;
}

export async function savePrompt(id: number | null, _: FormState, form: FormData): Promise<FormState> {
  await requireAuth();
  if (id !== null && !Number.isInteger(id)) return { error: "Prompt invalide." };
  const parsed = parsePrompt(form);
  if ("error" in parsed) return parsed;
  const { title, content } = parsed.data;

  const connection = await (await db()).getConnection();
  let savedId = id;
  try {
    await connection.beginTransaction();
    const categoryId = await resolveCategory(connection, parsed.data);
    if (id === null) {
      const [result] = await connection.query<ResultSetHeader>(
        "INSERT INTO prompts (title, content, category_id) VALUES (?, ?, ?)",
        [title, content, categoryId],
      );
      savedId = result.insertId;
    } else {
      const [result] = await connection.query<ResultSetHeader>(
        "UPDATE prompts SET title = ?, content = ?, category_id = ? WHERE id = ?",
        [title, content, categoryId, id],
      );
      if (result.affectedRows === 0) {
        await connection.rollback();
        return { error: "Ce prompt n’existe plus." };
      }
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    if (isMissingReference(error)) return { error: "Cette catégorie n’existe plus. Choisissez-en une autre." };
    console.error("enregistrement du prompt impossible", (error as Error).message);
    return { error: "Enregistrement impossible. Réessayez." };
  } finally {
    connection.release();
  }
  revalidatePath("/", "layout");
  redirect(`/prompts/${savedId}`);
}

export async function deletePrompt(id: number): Promise<void> {
  await requireAuth();
  if (!Number.isInteger(id)) return;
  await (await db()).query("DELETE FROM prompts WHERE id = ?", [id]);
  revalidatePath("/", "layout");
  redirect("/");
}

/** Crée une catégorie, ou la renomme quand le formulaire porte un identifiant. */
export async function saveCategory(_: FormState, form: FormData): Promise<FormState> {
  await requireAuth();
  const parsed = parseCategoryName(String(form.get("name") ?? ""));
  if ("error" in parsed) return parsed;
  const id = parseId(form.get("id"));
  try {
    const pool = await db();
    if (id) await pool.query("UPDATE categories SET name = ? WHERE id = ?", [parsed.name, id]);
    else await pool.query("INSERT INTO categories (name) VALUES (?)", [parsed.name]);
  } catch (error) {
    if (isDuplicate(error)) return { error: "Cette catégorie existe déjà." };
    throw error;
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteCategory(id: number): Promise<void> {
  await requireAuth();
  if (!Number.isInteger(id)) return;
  await (await db()).query("DELETE FROM categories WHERE id = ?", [id]);
  revalidatePath("/", "layout");
}
