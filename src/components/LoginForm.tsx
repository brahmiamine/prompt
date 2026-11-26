"use client";

import { useActionState } from "react";
import { login } from "@/app/actions";

export function LoginForm() {
  const [state, submit, pending] = useActionState(login, {});
  return (
    <form action={submit} className="card form login">
      <span className="brand-mark big" aria-hidden>&gt;_</span>
      <h1>Prompts</h1>
      <p className="muted">Votre bibliothèque de prompts pour agents IA.</p>
      {/* Champ identifiant pour les gestionnaires de mots de passe. */}
      <input type="text" name="username" autoComplete="username" defaultValue="admin" hidden readOnly />
      <label className="field">
        <span>Mot de passe</span>
        <input type="password" name="password" autoComplete="current-password" maxLength={200} required autoFocus />
      </label>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn primary" disabled={pending}>{pending ? "Connexion…" : "Se connecter"}</button>
    </form>
  );
}
