"use client";

import { useEffect, useState } from "react";
import type { User } from "@/lib/auth";
import { fileName, formatDoc, type Doc, type Format } from "@/lib/files";
import { Header } from "./Header";

type Props = { user: User; prompts: { id: number; title: string }[]; initial: number[] };

export function ExportForm({ user, prompts, initial }: Props) {
  const [format, setFormat] = useState<Format>("md");
  const [header, setHeader] = useState(true);
  const [selected, setSelected] = useState(() => new Set(initial));
  const [doc, setDoc] = useState<(Doc & { id: number }) | null>(null);
  const first = prompts.find((p) => selected.has(p.id))?.id;

  useEffect(() => {
    if (!first) return;
    const abort = new AbortController();
    fetch(`/api/prompts/${first}`, { signal: abort.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((value) => value && setDoc({ ...value, id: first }))
      .catch(() => {});
    return () => abort.abort();
  }, [first]);

  const toggle = (id: number) => {
    const next = new Set(selected);
    if (!next.delete(id)) next.add(id);
    setSelected(next);
  };
  const params = new URLSearchParams({ format, header: header ? "1" : "0" });
  for (const id of selected) params.append("id", String(id));
  const shown = doc && doc.id === first ? doc : null;
  const label = selected.size > 1 ? `Télécharger le .zip (${selected.size})` : `Télécharger le .${format}`;

  return (
    <div className="page">
      <Header user={user} title="Exporter">
        {selected.size > 0
          ? <a className="btn primary" href={`/api/export?${params}`} download>{label}</a>
          : <button type="button" className="btn primary" disabled>Choisissez un prompt</button>}
      </Header>
      <main className="page-body two-columns">
        <div className="stack">
          <section className="card">
            <h2>Format</h2>
            <div className="choices" role="group" aria-label="Format">
              <button type="button" aria-pressed={format === "md"} onClick={() => setFormat("md")}>Markdown (.md)</button>
              <button type="button" aria-pressed={format === "txt"} onClick={() => setFormat("txt")}>Texte (.txt)</button>
            </div>
            <label className="check"><input type="checkbox" checked={header} onChange={() => setHeader(!header)} /> Inclure titre et catégorie en en-tête</label>
          </section>
          <section className="card">
            <h2>Prompts à exporter</h2>
            {prompts.length === 0 ? <p className="muted">Aucun prompt pour l’instant.</p> : (
              <>
                <label className="check all">
                  <input type="checkbox" checked={selected.size === prompts.length} onChange={() => setSelected(new Set(selected.size === prompts.length ? [] : prompts.map((p) => p.id)))} /> Tout sélectionner
                </label>
                <div className="pick-list">
                  {prompts.map((p) => (
                    <label key={p.id} className="check"><input type="checkbox" checked={selected.has(p.id)} onChange={() => toggle(p.id)} /> {p.title}</label>
                  ))}
                </div>
              </>
            )}
            <p className="muted">Un prompt donne un fichier. Plusieurs donnent une archive .zip, un fichier par prompt.</p>
          </section>
        </div>
        <section className="card flush" aria-label="Aperçu du fichier">
          <div className="file-name mono">{shown ? fileName(shown.title, format) : "Aperçu"}</div>
          <pre className="file-preview">{shown ? formatDoc(shown, format, header) : first ? "Chargement…" : "Choisissez un prompt à gauche."}</pre>
        </section>
      </main>
    </div>
  );
}
