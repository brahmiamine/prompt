import "server-only";
import type { RowDataPacket } from "mysql2";
import { db } from "./db";
import { buildWhere, PAGE_SIZE, SORTS, type Search } from "./search";

export type Category = { id: number; name: string; total: number; latest: string | null };
export const MAX_EXPORT = 500;
export type PromptSummary = { id: number; title: string; excerpt: string; category: string | null; updatedAt: Date };
export type Prompt = { id: number; title: string; content: string; categoryId: number | null; category: string | null; updatedAt: Date };

export async function listCategories(userId: number): Promise<Category[]> {
  const [rows] = await (await db()).query<RowDataPacket[]>(
    `SELECT c.id, c.name, COUNT(p.id) AS total,
       (SELECT title FROM prompts WHERE category_id = c.id ORDER BY updated_at DESC, id DESC LIMIT 1) AS latest
     FROM categories c
     LEFT JOIN prompts p ON p.category_id = c.id WHERE c.user_id = ? GROUP BY c.id, c.name ORDER BY c.name`,
    [userId],
  );
  return rows as Category[];
}

export async function searchPrompts(userId: number, search: Search): Promise<{ items: PromptSummary[]; total: number; page: number; pages: number }> {
  const pool = await db();
  const { where, values } = buildWhere(userId, search);
  const from = "FROM prompts p LEFT JOIN categories c ON c.id = p.category_id";
  const [[count]] = await pool.query<RowDataPacket[]>(`SELECT COUNT(*) AS total ${from} ${where}`, values);
  const total = Number(count.total);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(search.page, pages);
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT p.id, p.title, LEFT(p.content, 280) AS excerpt, c.name AS category, p.updated_at AS updatedAt
     ${from} ${where} ORDER BY ${SORTS[search.sort]} LIMIT ? OFFSET ?`,
    [...values, PAGE_SIZE, (page - 1) * PAGE_SIZE],
  );
  return { items: rows as PromptSummary[], total, page, pages };
}

export async function getPrompt(userId: number, id: number): Promise<Prompt | null> {
  const [rows] = await (await db()).query<RowDataPacket[]>(
    `SELECT p.id, p.title, p.content, p.category_id AS categoryId, c.name AS category, p.updated_at AS updatedAt
     FROM prompts p LEFT JOIN categories c ON c.id = p.category_id WHERE p.id = ? AND p.user_id = ?`,
    [id, userId],
  );
  return (rows[0] as Prompt | undefined) ?? null;
}

/** Titres seuls, pour choisir quoi exporter. */
export async function listTitles(userId: number): Promise<{ id: number; title: string }[]> {
  const [rows] = await (await db()).query<RowDataPacket[]>(
    "SELECT id, title FROM prompts WHERE user_id = ? ORDER BY updated_at DESC, id DESC LIMIT ?",
    [userId, MAX_EXPORT],
  );
  return rows as { id: number; title: string }[];
}

export async function exportPrompts(userId: number, ids: number[]): Promise<{ title: string; category: string; content: string }[]> {
  const [rows] = await (await db()).query<RowDataPacket[]>(
    `SELECT p.title, COALESCE(c.name, '') AS category, p.content FROM prompts p
     LEFT JOIN categories c ON c.id = p.category_id WHERE p.user_id = ? AND p.id IN (?) ORDER BY p.title, p.id`,
    [userId, ids],
  );
  return rows as { title: string; category: string; content: string }[];
}
