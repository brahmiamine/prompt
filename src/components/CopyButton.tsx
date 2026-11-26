"use client";

import { useState } from "react";

export function CopyButton({ text, id, className = "btn" }: { text?: string; id?: number; className?: string }) {
  const [state, setState] = useState<"idle" | "done" | "error">("idle");

  async function copy() {
    try {
      // La liste ne contient qu'un extrait : le texte complet est demandé au moment de copier.
      const source = text !== undefined
        ? Promise.resolve(text)
        : fetch(`/api/prompts/${id}`).then(async (r) => {
            if (!r.ok) throw new Error();
            return ((await r.json()) as { content: string }).content;
          });
      // ClipboardItem avec une promesse : Safari exige que l'écriture démarre pendant le clic.
      if (typeof ClipboardItem !== "undefined") {
        await navigator.clipboard.write([
          new ClipboardItem({ "text/plain": source.then((s) => new Blob([s], { type: "text/plain" })) }),
        ]);
      } else await navigator.clipboard.writeText(await source);
      setState("done");
    } catch {
      setState("error");
    }
    setTimeout(() => setState("idle"), 2000);
  }

  return (
    <button type="button" className={className} onClick={copy} aria-live="polite">
      {state === "done" ? "Copié ✓" : state === "error" ? "Échec" : "Copier"}
    </button>
  );
}
