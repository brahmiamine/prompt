"use client";

import { useActionState, useState } from "react";
import { saveCategory, type FormState } from "@/app/actions";
import { LIMITS } from "@/lib/validate";

export function CategoryForm({ category }: { category?: { id: number; name: string } }) {
  const [name, setName] = useState(category?.name ?? "");
  const [state, submit, pending] = useActionState(async (previous: FormState, form: FormData) => {
    const result = await saveCategory(previous, form);
    if (result.ok && !category) setName("");
    return result;
  }, {});

  return (
    <form action={submit} className="category-form">
      {category && <input type="hidden" name="id" value={category.id} />}
      <div>
        <input name="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={LIMITS.category} required aria-label={category ? `Renommer ${category.name}` : "Nom de la nouvelle catégorie"} placeholder="Design, Sécurité, Revue de code…" />
        <button className={category ? "btn" : "btn primary"} disabled={pending || (category && name === category.name)}>
          {category ? "Renommer" : "Ajouter"}
        </button>
      </div>
      {state.error && <p className="error" role="alert">{state.error}</p>}
    </form>
  );
}
