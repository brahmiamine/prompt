import assert from "node:assert/strict";
import { test } from "node:test";
import { hashPassword, verifyPassword } from "../src/lib/password.ts";
import { allowAttempt, clearAttempts } from "../src/lib/rate-limit.ts";
import { buildWhere, parseSearch, searchHref } from "../src/lib/search.ts";
import { parsePrompt } from "../src/lib/validate.ts";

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
  for (let i = 0; i < 8; i++) assert.ok(allowAttempt("a", 1000));
  assert.ok(!allowAttempt("a", 1000));
  assert.ok(allowAttempt("b", 1000));
  assert.ok(allowAttempt("a", 1000 + 16 * 60 * 1000));
  clearAttempts("a");
  assert.ok(allowAttempt("a", 1000));
});

test("recherche : valeurs inconnues ignorées", () => {
  const s = parseSearch({ in: ["title", "password"], category: "1 OR 1=1", sort: "toString", page: "-3" });
  assert.deepEqual([s.fields, s.category, s.sort, s.page], [["title"], "", "recent", 1]);
});

test("recherche : chaque mot est échappé et passé en paramètre", () => {
  const { where, values } = buildWhere({ q: "100% a_b'", fields: ["title", "content"], category: "4" });
  assert.equal(where, "WHERE (p.title LIKE ? OR p.content LIKE ?) AND (p.title LIKE ? OR p.content LIKE ?) AND p.category_id = ?");
  assert.deepEqual(values, ["%100\\%%", "%100\\%%", "%a\\_b'%", "%a\\_b'%", 4]);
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
