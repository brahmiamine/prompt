"use client";

import { useFormStatus } from "react-dom";

function Submit({ label, message }: { label: string; message: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      className="btn danger"
      disabled={pending}
      onClick={(event) => {
        if (!confirm(message)) event.preventDefault();
      }}
    >
      {pending ? "…" : label}
    </button>
  );
}

export function ConfirmButton({ action, message, label = "Supprimer" }: { action: () => Promise<void>; message: string; label?: string }) {
  return (
    <form action={action}>
      <Submit label={label} message={message} />
    </form>
  );
}
