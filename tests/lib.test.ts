import assert from "node:assert/strict";
import { test } from "node:test";
import { fileName, formatDoc, parseFile } from "../src/lib/files.ts";
import { zip } from "../src/lib/zip.ts";
import { hashPassword, verifyPassword } from "../src/lib/password.ts";
import { allowAttempt, clearAttempts } from "../src/lib/rate-limit.ts";
import { buildWhere, parseSearch, searchHref } from "../src/lib/search.ts";
import { parseEmail, parsePrompt, parseRegistration } from "../src/lib/validate.ts";

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [k, v] of Object.entries(values)) data.set(k, v);
  return data;
};

test("mot de passe : bon, mauvais, empreinte absente", () => {
  const stored = hashPassword("correct horse battery");
  assert.ok(!stored.includes("$"));
  assert.ok(verifyPassword("correct horse battery", stored));
  assert.ok(!verifyPassword("autre", stored));
  assert.ok(!verifyPassword("", ""));
});

test("limite de tentatives, puis remise à zéro", () => {
  for (let i = 0; i < 8; i++) assert.ok(allowAttempt("a", 8, 1000));
  assert.ok(!allowAttempt("a", 8, 1000));
  assert.ok(allowAttempt("b", 8, 1000));
  assert.ok(allowAttempt("a", 8, 1000 + 16 * 60 * 1000));
  clearAttempts("a");
  assert.ok(allowAttempt("a", 8, 1000));
});

test("recherche : valeurs inconnues ignorées", () => {
  const s = parseSearch({ in: ["title", "password"], category: "1 OR 1=1", sort: "toString", page: "-3" });
  assert.deepEqual([s.fields, s.category, s.sort, s.page], [["title"], "", "recent", 1]);
});

test("recherche : chaque mot est échappé et passé en paramètre", () => {
  const { where, values } = buildWhere(7, { q: "100% a_b'", fields: ["title", "content"], category: "4" });
  assert.equal(where, "WHERE p.user_id = ? AND (p.title LIKE ? OR p.content LIKE ?) AND (p.title LIKE ? OR p.content LIKE ?) AND p.category_id = ?");
  assert.deepEqual(values, [7, "%100\\%%", "%100\\%%", "%a\\_b'%", "%a\\_b'%", 4]);
});

test("recherche : l'adresse conserve les filtres", () => {
  const s = parseSearch({ q: "ui", in: "title", sort: "title" });
  assert.equal(searchHref(s, { page: 2 }), "/?q=ui&in=title&sort=title&page=2");
  assert.equal(searchHref(parseSearch({})), "/");
});

test("validation d'un prompt", () => {
  assert.ok("error" in parsePrompt(form({ title: " ", content: "x" })));
  assert.ok("error" in parsePrompt(form({ title: "t", content: "  " })));
  assert.ok("error" in parsePrompt(form({ title: "t".repeat(161), content: "x" })));
  assert.ok("error" in parsePrompt(form({ title: "t", content: "x", categoryId: "new", newCategory: "" })));
  assert.deepEqual(parsePrompt(form({ title: " T ", content: "a\r\nb", categoryId: "new", newCategory: "  Sécurité  " })), {
    data: { title: "T", content: "a\nb", categoryId: null, newCategory: "Sécurité" },
  });
});

test("recherche vide : reste limitée au propriétaire", () => {
  assert.deepEqual(buildWhere(3, parseSearch({})), { where: "WHERE p.user_id = ?", values: [3] });
});

test("e-mail et inscription", () => {
  assert.equal(parseEmail("  Jean@Exemple.FR "), "jean@exemple.fr");
  for (const bad of ["a@b", "a@b.fr,c@d.fr", "x <a@b.fr>", "a b@c.fr", 12]) assert.equal(parseEmail(bad), null);
  assert.ok("error" in parseRegistration(form({ name: "J", email: "j@x.fr", password: "court" })));
  assert.ok("data" in parseRegistration(form({ name: "J", email: "j@x.fr", password: "assez-long-123" })));
});

test("import : en-tête, titre « # », nom de fichier", () => {
  assert.deepEqual(parseFile("a.md", "---\ntitle: \"Audit\"\ncategory: Design\n---\n\n# Rôle\ntexte"), { title: "Audit", category: "Design", content: "# Rôle\ntexte" });
  assert.deepEqual(parseFile("a.MD", "\uFEFFintro\r\n# Mon titre\r\nsuite"), { title: "Mon titre", category: "", content: "intro\n# Mon titre\nsuite" });
  assert.deepEqual(parseFile("correction-bug.txt", "# pas un titre"), { title: "correction-bug", category: "", content: "# pas un titre" });
  assert.deepEqual(parseFile("s.md", "---\nune règle horizontale\n---\nfin"), { title: "s", category: "", content: "---\nune règle horizontale\n---\nfin" });
});

test("import : fichiers refusés", () => {
  for (const [name, text] of [["a.pdf", "x"], ["a.txt", "  \n"], ["a.txt", "a\u0000b"], ["a.md", "---\ntitle: T\n---\n"], ["a.md", "x".repeat(100_001)]]) {
    assert.ok("error" in parseFile(name, text), name);
  }
});

test("export puis import : aller-retour identique", () => {
  const doc = { title: "Revue : l’API « v2 »", category: "Sécurité", content: "# Rôle\n\nTexte" };
  for (const format of ["md", "txt"] as const) assert.deepEqual(parseFile(`x.${format}`, formatDoc(doc, format, true)), doc);
  assert.equal(formatDoc(doc, "md", false), "# Rôle\n\nTexte\n");
});

test("noms de fichiers sûrs et uniques, archive ZIP bien formée", () => {
  const used = new Set<string>();
  assert.equal(fileName("Optimisation UI/UX é", "md", used), "optimisation-ui-ux-e.md");
  assert.equal(fileName("Optimisation UI UX e", "md", used), "optimisation-ui-ux-e-2.md");
  assert.equal(fileName("../..", "txt"), "prompt.txt");
  const archive = zip([{ name: "a.md", data: Buffer.from("un") }, { name: "b.md", data: Buffer.from("deux") }]);
  assert.equal(archive.readUInt32LE(0), 0x04034b50);
  assert.equal(archive.readUInt16LE(archive.length - 12), 2);
});
