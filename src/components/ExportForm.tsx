"use client";

import { useEffect, useState } from "react";
import type { User } from "@/lib/auth";
import { fileName, formatDoc, type Doc, type Format } from "@/lib/files";
import { CopyButton } from "./CopyButton";
import { Header } from "./Header";

type Props = { user: User; prompts: { id: number; title: string }[]; initial: number[] };

export function ExportForm({ user, prompts, initial }: Props) {
  const [format, setFormat] = useState<Format>("md");
  const [header, setHeader] = useState(true);
  const [selected, setSelected] = useState(() => new Set(initial));
  const [docs, setDocs] = useState<Record<number, Doc>>({});
  const [failed, setFailed] = useState(0);
  const ids = [...selected]; // ordre de sélection : chaque prompt coché s'ajoute à la suite
  const missing = ids.find((id) => !docs[id]);

  // Un seul chargement à la fois : l'effet se relance tant qu'il manque un prompt coché.
  useEffect(() => {
    if (!missing) return;
    const abort = new AbortController();
    fetch(`/api/prompts/${missing}`, { signal: abort.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error();
        const value = (await r.json()) as Doc;
        setDocs((d) => ({ ...d, [missing]: value }));
      })
      .catch(() => { if (!abort.signal.aborted) setFailed(missing); });
    return () => abort.abort();
  }, [missing]);

  const toggle = (id: number) => {
    const next = new Set(selected);
    if (!next.delete(id)) next.add(id);
    setSelected(next);
    setFailed(0);
  };
  const params = new URLSearchParams({ format, header: header ? "1" : "0" });
  for (const id of selected) params.append("id", String(id));
  const loaded = ids.filter((id) => docs[id]).map((id) => docs[id]);
  const preview = loaded.map((doc) => formatDoc(doc, format, header)).join(header ? "\n" : "\n---\n\n");
  const error = missing !== undefined && missing === failed;
  const title = ids.length > 1 ? `${ids.length} prompts` : loaded[0] && ids.length ? fileName(loaded[0].title, format) : "Aperçu";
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
            <p className="muted">L’aperçu réunit les prompts cochés et « Copier » les prend tous. Au téléchargement, plusieurs prompts donnent une archive .zip.</p>
          </section>
        </div>
        <section className="card flush" aria-label="Aperçu">
          <div className="file-name">
            <span className="mono">{title}</span>
            {ids.length > 0 && missing === undefined && <CopyButton text={preview} />}
          </div>
          {error && <p className="file-preview" role="alert">Impossible de charger un prompt. Décochez-le puis cochez-le à nouveau.</p>}
          <pre className="file-preview">{preview || (!ids.length ? "Choisissez un ou plusieurs prompts à gauche." : error ? "" : "Chargement…")}</pre>
          {preview && missing !== undefined && !error && <p className="file-preview muted" role="status">Chargement…</p>}
        </section>
      </main>
    </div>
  );
}
