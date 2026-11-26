import { LIMITS } from "./validate.ts";

export const EXTENSIONS = [".md", ".markdown", ".txt"] as const;
export const MAX_FILE_BYTES = 400_000;
export const MAX_FILES = 50;
export type Format = "md" | "txt";
export type Doc = { title: string; category: string; content: string };

const unquote = (v: string) => v.trim().replace(/^"(.*)"$/, "$1").trim();
const clip = (v: string, max: number) => v.replace(/\s+/g, " ").trim().slice(0, max);

/**
 * Titre : en-tête, sinon premier titre « # » (Markdown), sinon nom du fichier.
 * Le reste du texte est conservé tel quel.
 */
export function parseFile(name: string, text: string): Doc | { error: string } {
  const extension = EXTENSIONS.find((e) => name.toLowerCase().endsWith(e));
  if (!extension) return { error: "Format non pris en charge (.md ou .txt)." };
  if (text.includes("\u0000") || text.includes("�")) return { error: "Fichier illisible : enregistrez-le en UTF-8." };
  let content = text.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  let title = "";
  let category = "";

  const front = content.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
  const plain = extension === ".txt" ? content.match(/^Titre : (.*)\n(?:Catégorie : (.*)\n)?\n/) : null;
  if (front && /^(title|category):/m.test(front[1])) {
    title = unquote(front[1].match(/^title:(.*)$/m)?.[1] ?? "");
    category = unquote(front[1].match(/^category:(.*)$/m)?.[1] ?? "");
    content = content.slice(front[0].length);
  } else if (plain) {
    title = plain[1];
    category = plain[2] ?? "";
    content = content.slice(plain[0].length);
  }

  content = content.trim();
  if (!content) return { error: "Le fichier est vide." };
  if (content.length > LIMITS.content) return { error: "Fichier trop long (100 000 caractères maximum)." };
  if (!title && extension !== ".txt") title = content.match(/^#[ \t]+(.+)$/m)?.[1] ?? "";
  if (!title) title = name.slice(0, -extension.length);
  return { title: clip(title, LIMITS.title) || "Sans titre", category: clip(category, LIMITS.category), content };
}

export function formatDoc(doc: Doc, format: Format, header: boolean): string {
  const lines = !header ? ""
    : format === "md" ? `---\ntitle: ${doc.title}\n${doc.category ? `category: ${doc.category}\n` : ""}---\n\n`
    : `Titre : ${doc.title}\n${doc.category ? `Catégorie : ${doc.category}\n` : ""}\n`;
  return `${lines}${doc.content}\n`;
}

/** Nom de fichier sûr, sans accents ; les doublons reçoivent un numéro. */
export function fileName(title: string, format: Format, used = new Set<string>()): string {
  const base = title.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "prompt";
  let name = `${base}.${format}`;
  for (let n = 2; used.has(name); n++) name = `${base}-${n}.${format}`;
  used.add(name);
  return name;
}
