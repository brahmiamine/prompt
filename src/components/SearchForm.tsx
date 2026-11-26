"use client";

import Form from "next/form";
import Link from "next/link";
import type { Search } from "@/lib/search";

const LABELS = { title: "Titre", content: "Description (prompt)", category: "Catégorie" } as const;

export function SearchForm({ search }: { search: Search }) {
  const filtered = search.fields.length < 3 || search.sort !== "recent";
  return (
    // La clé réinitialise les champs quand l'adresse change.
    <Form action="/" className="search" role="search" key={JSON.stringify(search)}>
      <input type="search" name="q" defaultValue={search.q} placeholder="Rechercher dans le titre, le prompt, la catégorie…" aria-label="Rechercher" maxLength={200} />
      {search.category && <input type="hidden" name="category" value={search.category} />}
      <details className="filters">
        <summary className="btn">{filtered ? "Filtres •" : "Filtres"}</summary>
        <div className="menu">
          <fieldset>
            <legend>Chercher dans</legend>
            {(Object.keys(LABELS) as (keyof typeof LABELS)[]).map((f) => (
              <label key={f} className="check">
                <input type="checkbox" name="in" value={f} defaultChecked={search.fields.includes(f)} /> {LABELS[f]}
              </label>
            ))}
          </fieldset>
          <label className="field">
            <span>Trier par</span>
            <select name="sort" defaultValue={search.sort}>
              <option value="recent">Modifiés récemment</option>
              <option value="oldest">Plus anciens</option>
              <option value="title">Titre (A → Z)</option>
            </select>
          </label>
          <button className="btn primary">Appliquer</button>
          <Link href="/" className="btn">Réinitialiser</Link>
        </div>
      </details>
      <button className="btn">Rechercher</button>
    </Form>
  );
}
