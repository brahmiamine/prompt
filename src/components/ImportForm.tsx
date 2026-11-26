"use client";

import Link from "next/link";
import { useState } from "react";
import { importPrompt } from "@/app/actions";
import type { User } from "@/lib/auth";
import { EXTENSIONS, MAX_FILE_BYTES, MAX_FILES, parseFile, type Doc } from "@/lib/files";
import { LIMITS } from "@/lib/validate";
import { Header } from "./Header";

type Row = Doc & { key: number; file: string; error?: string; done?: boolean };
let nextKey = 0;

export function ImportForm({ user, categories }: { user: User; categories: string[] }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [over, setOver] = useState(false);
  const ready = rows.filter((r) => !r.done && r.content && r.title.trim());

  async function add(list: FileList | null) {
    const files = Array.from(list ?? []);
    const room = Math.max(0, MAX_FILES - rows.length);
    setNotice(files.length > room ? `${MAX_FILES} fichiers maximum à la fois.` : "");
    const parsed = await Promise.all(files.slice(0, room).map(async (file): Promise<Row> => {
      const result = file.size > MAX_FILE_BYTES ? { error: "Fichier trop volumineux." } : parseFile(file.name, await file.text());
      const base = { key: nextKey++, file: file.name };
      return "error" in result ? { ...base, title: "", category: "", content: "", error: result.error } : { ...base, ...result };
    }));
    setRows((current) => [...current, ...parsed]);
  }

  const patch = (key: number, changes: Partial<Row>) => setRows((current) => current.map((r) => (r.key === key ? { ...r, ...changes } : r)));

  async function run() {
    setBusy(true);
    for (const row of ready) {
      const form = new FormData();
      form.set("title", row.title);
      form.set("content", row.content);
      form.set("categoryId", row.category.trim() ? "new" : "");
      form.set("newCategory", row.category);
      try {
        const result = await importPrompt(form);
        patch(row.key, result.error ? { error: result.error } : { done: true, error: undefined });
      } catch {
        patch(row.key, { error: "Envoi impossible. Réessayez." });
      }
    }
    setBusy(false);
  }

  const imported = rows.filter((r) => r.done).length;

  return (
    <div className="page">
      <Header user={user} title="Importer des prompts">
        {imported > 0 && <Link href="/" className="btn">Voir la bibliothèque</Link>}
        <button type="button" className="btn primary" disabled={busy || ready.length === 0} onClick={run}>
          {busy ? "Import…" : `Importer ${ready.length} prompt${ready.length > 1 ? "s" : ""}`}
        </button>
      </Header>
      <main className="page-body two-columns">
        <div className="stack">
          <label
            className={over ? "dropzone over" : "dropzone"}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); if (!busy) add(e.dataTransfer.files); }}
          >
            <strong>Déposez vos fichiers ici</strong>
            <span className="muted">.md et .txt, plusieurs à la fois</span>
            <span className="btn" aria-hidden>Parcourir…</span>
            <input type="file" className="sr-only" multiple accept={EXTENSIONS.join(",")} disabled={busy} aria-label="Choisir des fichiers .md ou .txt" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
          </label>
          <section className="card">
            <h2>Comment le fichier est lu</h2>
            <p className="muted"><b>Titre</b> : champ title de l’en-tête, sinon premier titre # (Markdown), sinon nom du fichier.</p>
            <p className="muted"><b>Catégorie</b> : champ category de l’en-tête, créée si besoin.</p>
            <p className="muted"><b>Prompt</b> : le reste du texte, tel quel.</p>
          </section>
        </div>
        <section className="card flush" aria-label="Fichiers analysés">
          {notice && <p className="error banner" role="alert">{notice}</p>}
          {rows.length === 0 ? (
            <p className="empty muted">Les fichiers choisis apparaîtront ici pour vérification.</p>
          ) : (
            <table>
              <thead><tr><th>Fichier</th><th>Titre détecté</th><th>Catégorie</th><th>État</th><th><span className="sr-only">Retirer</span></th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.key}>
                    <td className="mono">{r.file}</td>
                    <td><input value={r.title} aria-label={`Titre de ${r.file}`} maxLength={LIMITS.title} disabled={!r.content || r.done || busy} onChange={(e) => patch(r.key, { title: e.target.value })} /></td>
                    <td><input value={r.category} aria-label={`Catégorie de ${r.file}`} maxLength={LIMITS.category} list="categories" placeholder="Sans catégorie" disabled={!r.content || r.done || busy} onChange={(e) => patch(r.key, { category: e.target.value })} /></td>
                    <td className={r.error ? "error" : "state"}>{r.error ?? (r.done ? "Importé ✓" : "Prêt")}</td>
                    <td>{!r.done && <button type="button" className="btn" disabled={busy} aria-label={`Retirer ${r.file}`} onClick={() => setRows((c) => c.filter((x) => x.key !== r.key))}>×</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <datalist id="categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        </section>
      </main>
    </div>
  );
}
