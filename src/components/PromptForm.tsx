"use client";

import Link from "next/link";
import { startTransition, useActionState, useRef, useState } from "react";
import type { FormState } from "@/app/actions";
import type { User } from "@/lib/auth";
import { EXTENSIONS, MAX_FILE_BYTES, parseFile } from "@/lib/files";
import { LIMITS } from "@/lib/validate";
import { Markdown } from "./Markdown";
import { ThemeToggle } from "./ThemeToggle";

type Props = {
  user: User;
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
  const [mode, setMode] = useState<"write" | "split" | "read">("split");
  const [fileError, setFileError] = useState("");

  /** Remplit l'éditeur depuis un fichier .md ou .txt. */
  async function load(file: File | undefined) {
    if (!file) return;
    const parsed = file.size > MAX_FILE_BYTES ? { error: "Fichier trop volumineux." } : parseFile(file.name, await file.text());
    if ("error" in parsed) return setFileError(parsed.error);
    if (content.trim() && !confirm("Remplacer le contenu actuel par celui du fichier ?")) return;
    setFileError("");
    setContent(parsed.content);
    if (!title.trim()) setTitle(parsed.title);
    if (parsed.category && !category) {
      const known = categories.find((c) => c.name.toLowerCase() === parsed.category.toLowerCase());
      setCategory(known ? String(known.id) : "new");
      if (!known) setNewCategory(parsed.category);
    }
  }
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
      className="app editor-page"
      onSubmit={(event) => {
        // Soumission manuelle pour que React ne réinitialise pas les champs.
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => submit(data));
      }}
    >
      <header className="topbar">
        <Link href={cancelHref} className="btn">Retour</Link>
        <input className="title-input" name="title" aria-label="Titre du prompt" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={LIMITS.title} required placeholder="Titre du prompt" />
        <label className="inline">
          <span className="muted">Catégorie</span>
          <select name="categoryId" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Sans catégorie</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            <option value="new">+ Nouvelle catégorie…</option>
          </select>
        </label>
        {category === "new" && (
          <input className="new-category" name="newCategory" aria-label="Nom de la catégorie" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} maxLength={LIMITS.category} required autoFocus placeholder="Nom de la catégorie" />
        )}
        <ThemeToggle />
        <label className="btn file-button">
          Importer un fichier
          <input type="file" className="sr-only" accept={EXTENSIONS.join(",")} onChange={(e) => { load(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        <button className="btn primary" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer"}</button>
      </header>

      <div className="toolbar">
        <div className="tools" role="toolbar" aria-label="Mise en forme Markdown">
          {mode !== "read" && TOOLS.map((t) => (
            <button key={t.label} type="button" title={t.label} aria-label={t.label} onClick={() => format(t)}>{t.icon}</button>
          ))}
        </div>
        <div className="segmented" role="group" aria-label="Affichage">
          {([["write", "Écrire"], ["split", "Côte à côte"], ["read", "Aperçu"]] as const).map(([value, label]) => (
            <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)}>{label}</button>
          ))}
        </div>
      </div>

      {(state.error || fileError) && <p className="error banner" role="alert">{state.error || fileError}</p>}

      <div className={mode === "split" ? "panes split" : "panes"}>
        {/* La zone de saisie reste montée en aperçu pour être envoyée avec le formulaire. */}
        <textarea
          name="content" ref={area} hidden={mode === "read"} value={content} aria-label="Prompt en Markdown"
          onChange={(e) => setContent(e.target.value)} maxLength={LIMITS.content}
          onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) e.preventDefault(); }}
          onDrop={(e) => { if (e.dataTransfer.files.length) { e.preventDefault(); load(e.dataTransfer.files[0]); } }}
          placeholder={"# Rôle\nTu es un expert UI/UX…\n\n## Tâche\n- Analyse l’interface…"}
        />
        {mode !== "write" && <div className="preview">{content.trim() ? <Markdown>{content}</Markdown> : <p className="muted">Rien à afficher.</p>}</div>}
      </div>

      <footer className="statusbar">
        <span>Markdown · {content.length.toLocaleString("fr-FR")} caractères</span>
        <span>Glissez un fichier .md ou .txt dans la zone de saisie pour l’importer</span>
      </footer>
    </form>
  );
}
