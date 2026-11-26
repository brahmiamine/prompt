"use client";

import Link from "next/link";
import { startTransition, useActionState, useRef, useState } from "react";
import type { FormState } from "@/app/actions";
import { LIMITS } from "@/lib/validate";
import { Markdown } from "./Markdown";

type Props = {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  categories: { id: number; name: string }[];
  initial?: { title: string; content: string; categoryId: number | null };
  cancelHref: string;
};

const TOOLS = [
  { label: "Titre", icon: "H", before: "## ", after: "", line: true },
  { label: "Gras", icon: "B", before: "**", after: "**" },
  { label: "Italique", icon: "I", before: "_", after: "_" },
  { label: "Liste", icon: "•", before: "- ", after: "", line: true },
  { label: "Liste numérotée", icon: "1.", before: "1. ", after: "", line: true },
  { label: "Code", icon: "</>", before: "`", after: "`" },
  { label: "Bloc de code", icon: "{ }", before: "```\n", after: "\n```" },
];

export function PromptForm({ action, categories, initial, cancelHref }: Props) {
  const [state, submit, pending] = useActionState(action, {});
  // Champs contrôlés : React vide un formulaire après chaque action, on ne veut rien perdre en cas d'erreur.
  const [title, setTitle] = useState(initial?.title ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [category, setCategory] = useState(String(initial?.categoryId ?? ""));
  const [newCategory, setNewCategory] = useState("");
  const [preview, setPreview] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);

  function format(tool: (typeof TOOLS)[number]) {
    const el = area.current;
    if (!el) return;
    let start = el.selectionStart;
    const end = el.selectionEnd;
    if (tool.line) start = content.lastIndexOf("\n", start - 1) + 1;
    const selected = content.slice(start, end);
    const body = tool.line ? selected.split("\n").map((l) => tool.before + l).join("\n") : tool.before + selected + tool.after;
    setContent(content.slice(0, start) + body + content.slice(end));
    requestAnimationFrame(() => {
      el.focus();
      const caret = start + body.length - tool.after.length;
      el.setSelectionRange(caret, caret);
    });
  }

  return (
    <form
      className="card form"
      onSubmit={(event) => {
        // Soumission manuelle pour que React ne réinitialise pas les champs.
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => submit(data));
      }}
    >
      <label className="field">
        <span>Titre</span>
        <input name="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={LIMITS.title} required placeholder="Optimisation UI/UX" />
      </label>

      <div className="row">
        <label className="field">
          <span>Catégorie</span>
          <select name="categoryId" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Sans catégorie</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            <option value="new">+ Nouvelle catégorie…</option>
          </select>
        </label>
        {category === "new" && (
          <label className="field">
            <span>Nom de la catégorie</span>
            <input name="newCategory" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} maxLength={LIMITS.category} required autoFocus placeholder="Sécurité" />
          </label>
        )}
      </div>

      <div className="field">
        <label htmlFor="content">Prompt (Markdown)</label>
        <div className="editor">
          <div className="editor-bar">
            <div className="tabs" role="group" aria-label="Mode de l’éditeur">
              <button type="button" aria-pressed={!preview} onClick={() => setPreview(false)}>Écrire</button>
              <button type="button" aria-pressed={preview} onClick={() => setPreview(true)}>Aperçu</button>
            </div>
            {!preview && (
              <div className="tools">
                {TOOLS.map((t) => (
                  <button key={t.label} type="button" title={t.label} aria-label={t.label} onClick={() => format(t)}>{t.icon}</button>
                ))}
              </div>
            )}
          </div>
          {/* La zone de saisie reste montée pendant l'aperçu pour être envoyée avec le formulaire. */}
          <textarea id="content" name="content" ref={area} hidden={preview} value={content} onChange={(e) => setContent(e.target.value)} maxLength={LIMITS.content} rows={18} placeholder={"# Rôle\nTu es un expert UI/UX…\n\n## Tâche\n- Analyse l’interface…"} />
          {preview && <div className="preview">{content.trim() ? <Markdown>{content}</Markdown> : <p className="muted">Rien à afficher.</p>}</div>}
        </div>
        <small className="muted">{content.length.toLocaleString("fr-FR")} caractères</small>
      </div>

      {state.error && <p className="error" role="alert">{state.error}</p>}
      <div className="actions">
        <Link href={cancelHref} className="btn ghost">Annuler</Link>
        <button className="btn primary" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer"}</button>
      </div>
    </form>
  );
}
