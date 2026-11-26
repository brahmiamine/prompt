export const LIMITS = { title: 160, content: 100_000, category: 60 } as const;

export type PromptInput = { title: string; content: string; categoryId: number | null; newCategory: string };

const text = (form: FormData, name: string) => {
  const v = form.get(name);
  return typeof v === "string" ? v : "";
};

export const parseId = (value: unknown): number | null =>
  typeof value === "string" && /^[1-9]\d{0,9}$/.test(value) ? Number(value) : null;

export function parseCategoryName(raw: string): { name: string } | { error: string } {
  const name = raw.replace(/\s+/g, " ").trim();
  if (!name) return { error: "Le nom de la catégorie est obligatoire." };
  if (name.length > LIMITS.category) return { error: `Nom de catégorie trop long (${LIMITS.category} caractères maximum).` };
  return { name };
}

export function parsePrompt(form: FormData): { data: PromptInput } | { error: string } {
  const title = text(form, "title").trim();
  const content = text(form, "content").replace(/\r\n/g, "\n").trim();
  const choice = text(form, "categoryId");
  if (!title) return { error: "Le titre est obligatoire." };
  if (title.length > LIMITS.title) return { error: `Titre trop long (${LIMITS.title} caractères maximum).` };
  if (!content) return { error: "Le prompt est vide." };
  if (content.length > LIMITS.content) return { error: `Prompt trop long (${LIMITS.content} caractères maximum).` };
  let newCategory = "";
  if (choice === "new") {
    const parsed = parseCategoryName(text(form, "newCategory"));
    if ("error" in parsed) return parsed;
    newCategory = parsed.name;
  }
  return { data: { title, content, categoryId: parseId(choice), newCategory } };
}

export const PASSWORD = { min: 10, max: 200 } as const;

// Les caractères exclus permettraient de glisser plusieurs destinataires dans un e-mail.
const EMAIL = /^[^\s@<>(),;:"\\[\]]+@[^\s@<>(),;:"\\[\]]+\.[^\s@<>(),;:"\\[\]]+$/;

export function parseEmail(value: unknown): string | null {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  return email.length <= 254 && EMAIL.test(email) ? email : null;
}

export function parseNewPassword(value: unknown): { password: string } | { error: string } {
  if (typeof value !== "string" || value.length < PASSWORD.min) return { error: `Mot de passe trop court (${PASSWORD.min} caractères minimum).` };
  if (value.length > PASSWORD.max) return { error: "Mot de passe trop long." };
  return { password: value };
}

export function parseRegistration(form: FormData): { data: { name: string; email: string; password: string } } | { error: string } {
  const name = text(form, "name").replace(/\s+/g, " ").trim();
  if (!name || name.length > 60) return { error: "Indiquez un nom (60 caractères maximum)." };
  const email = parseEmail(form.get("email"));
  if (!email) return { error: "Adresse e-mail invalide." };
  const password = parseNewPassword(form.get("password"));
  if ("error" in password) return password;
  return { data: { name, email, password: password.password } };
}
