"use client";

import Form from "next/form";
import Link from "next/link";
import type { Search } from "@/lib/search";

type Props = { search: Search; categories: { id: number; name: string; total: number }[] };

const LABELS = { title: "Titre", content: "Description (prompt)", category: "Catégorie" } as const;

export function SearchForm({ search, categories }: Props) {
  const advanced = search.fields.length < 3 || search.sort !== "recent";
  return (
    // La clé réinitialise les champs quand l'adresse change (pastilles, retour arrière).
    <Form action="/" className="search" role="search" key={JSON.stringify(search)}>
      <div className="search-main">
        <input type="search" name="q" defaultValue={search.q} placeholder="Rechercher un prompt…" aria-label="Rechercher" maxLength={200} />
        <button className="btn primary">Rechercher</button>
      </div>
      <details open={advanced}>
        <summary>Recherche avancée</summary>
        <div className="advanced">
          <fieldset>
            <legend>Chercher dans</legend>
            {(Object.keys(LABELS) as (keyof typeof LABELS)[]).map((f) => (
              <label key={f} className="check">
                <input type="checkbox" name="in" value={f} defaultChecked={search.fields.includes(f)} /> {LABELS[f]}
              </label>
            ))}
          </fieldset>
          <label className="field">
            <span>Catégorie</span>
            <select name="category" defaultValue={search.category}>
              <option value="">Toutes</option>
              <option value="none">Sans catégorie</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.total})</option>)}
            </select>
          </label>
          <label className="field">
            <span>Trier par</span>
            <select name="sort" defaultValue={search.sort}>
              <option value="recent">Modifiés récemment</option>
              <option value="oldest">Plus anciens</option>
              <option value="title">Titre (A → Z)</option>
            </select>
          </label>
          <Link href="/" className="btn ghost">Réinitialiser</Link>
        </div>
      </details>
    </Form>
  );
}
