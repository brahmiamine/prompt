export const FIELDS = ["title", "content", "category"] as const;
export type Field = (typeof FIELDS)[number];
export const SORTS = {
  recent: "p.updated_at DESC, p.id DESC",
  oldest: "p.updated_at ASC, p.id ASC",
  title: "p.title ASC, p.id ASC",
} as const;
export type Sort = keyof typeof SORTS;
export const PAGE_SIZE = 12;

export type Search = {
  q: string;
  fields: Field[];
  /** identifiant de catégorie, "none" (sans catégorie) ou "" (toutes) */
  category: string;
  sort: Sort;
  page: number;
};

type Params = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseSearch(params: Params): Search {
  const asked = ([] as string[]).concat(params.in ?? []);
  const fields = FIELDS.filter((f) => asked.includes(f));
  const category = first(params.category);
  const sort = first(params.sort);
  const page = Number(first(params.page));
  return {
    q: first(params.q).trim().slice(0, 200),
    fields: fields.length ? fields : [...FIELDS],
    category: category === "none" || /^[1-9]\d{0,9}$/.test(category) ? category : "",
    sort: sort in SORTS && Object.hasOwn(SORTS, sort) ? (sort as Sort) : "recent",
    page: Number.isInteger(page) && page > 0 && page < 100000 ? page : 1,
  };
}

const COLUMNS: Record<Field, string> = { title: "p.title", content: "p.content", category: "c.name" };

/** Chaque mot doit apparaître dans au moins un des champs choisis. Les valeurs passent toutes en paramètres. */
export function buildWhere(userId: number, search: Pick<Search, "q" | "fields" | "category">): { where: string; values: (string | number)[] } {
  const clauses: string[] = ["p.user_id = ?"];
  const values: (string | number)[] = [userId];
  for (const word of search.q.split(/\s+/).filter(Boolean).slice(0, 8)) {
    const like = `%${word.replace(/[\\%_]/g, "\\$&")}%`;
    clauses.push(`(${search.fields.map((f) => `${COLUMNS[f]} LIKE ?`).join(" OR ")})`);
    for (const _ of search.fields) values.push(like);
  }
  if (search.category === "none") clauses.push("p.category_id IS NULL");
  else if (search.category) {
    clauses.push("p.category_id = ?");
    values.push(Number(search.category));
  }
  return { where: `WHERE ${clauses.join(" AND ")}`, values };
}

/** Adresse de la liste pour une recherche donnée (les valeurs par défaut sont omises). */
export function searchHref(search: Search, changes: Partial<Search> = {}): string {
  const s = { ...search, ...changes };
  const p = new URLSearchParams();
  if (s.q) p.set("q", s.q);
  if (s.fields.length < FIELDS.length) for (const f of s.fields) p.append("in", f);
  if (s.category) p.set("category", s.category);
  if (s.sort !== "recent") p.set("sort", s.sort);
  if (s.page > 1) p.set("page", String(s.page));
  return p.size ? `/?${p}` : "/";
}
