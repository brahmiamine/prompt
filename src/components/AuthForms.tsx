"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { startTransition, useActionState, useState } from "react";
import { register, requestPasswordReset, resetPassword, type FormState } from "@/app/actions";
import { PASSWORD } from "@/lib/validate";
import { ThemeToggle } from "./ThemeToggle";

/** Envoi sans la réinitialisation automatique des champs par React. */
const keepValues = (submit: (data: FormData) => void) => (event: React.FormEvent<HTMLFormElement>) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  startTransition(() => submit(data));
};

async function openSession(email: string, password: string): Promise<string | null> {
  const result = await signIn("credentials", { email, password, redirect: false });
  if (result?.ok && !result.error) {
    window.location.assign("/");
    return null;
  }
  return result?.error === "RATE_LIMIT" ? "Trop de tentatives. Réessayez dans 15 minutes."
    : result?.error === "CredentialsSignin" ? "E-mail ou mot de passe incorrect."
    : "Connexion impossible. Réessayez.";
}

function Shell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="auth">
      <aside className="auth-aside">
        <span className="auth-brand">&gt;_ Prompts</span>
        <div>
          <p className="auth-claim">Vos prompts,<br />prêts à copier.</p>
          <p>Rangez, retrouvez et réutilisez les consignes que vous donnez à vos agents IA.</p>
        </div>
        <pre aria-hidden>{"# Rôle\nTu es un relecteur exigeant.\n## Tâche\n- Signale les bugs avant le style."}</pre>
      </aside>
      <main className="auth-main">
        <ThemeToggle />
        <div className="auth-box">
          <h1>{title}</h1>
          <p className="muted">{subtitle}</p>
          {children}
        </div>
      </main>
    </div>
  );
}

const Email = () => (
  <label className="field">
    <span>E-mail</span>
    <input type="email" name="email" autoComplete="username" maxLength={254} required autoFocus />
  </label>
);

const Password = ({ name = "password", label = "Mot de passe", fresh = false }) => (
  <label className="field">
    <span>{label}</span>
    <input type="password" name={name} autoComplete={fresh ? "new-password" : "current-password"} minLength={fresh ? PASSWORD.min : undefined} maxLength={PASSWORD.max} required />
  </label>
);

export function LoginForm() {
  const [error, submit, pending] = useActionState(
    async (_: string | null, data: FormData) => openSession(String(data.get("email")), String(data.get("password"))),
    null,
  );
  return (
    <Shell title="Connexion" subtitle="Votre bibliothèque de prompts pour agents IA.">
      <form className="form" method="post" onSubmit={keepValues(submit)}>
        <Email />
        <Password />
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary" disabled={pending}>{pending ? "Connexion…" : "Se connecter"}</button>
      </form>
      <p className="links">
        <Link href="/forgot-password">Mot de passe oublié ?</Link>
        <Link href="/register">Créer un compte</Link>
      </p>
    </Shell>
  );
}

export function RegisterForm() {
  const [state, submit, pending] = useActionState(async (previous: FormState, data: FormData): Promise<FormState> => {
    const result = await register(previous, data);
    if (!result.ok) return result;
    const error = await openSession(String(data.get("email")), String(data.get("password")));
    return error ? { error } : result;
  }, {});
  return (
    <Shell title="Créer un compte" subtitle="Vos prompts restent privés.">
      <form className="form" method="post" onSubmit={keepValues(submit)}>
        <label className="field">
          <span>Nom</span>
          <input name="name" autoComplete="name" maxLength={60} required />
        </label>
        <Email />
        <Password fresh label={`Mot de passe (${PASSWORD.min} caractères minimum)`} />
        {state.error && <p className="error" role="alert">{state.error}</p>}
        <button className="btn primary" disabled={pending || state.ok}>{pending || state.ok ? "Création…" : "Créer mon compte"}</button>
      </form>
      <p className="links"><Link href="/login">J’ai déjà un compte</Link></p>
    </Shell>
  );
}

export function ForgotForm() {
  const [state, submit, pending] = useActionState(requestPasswordReset, {});
  const [sent, setSent] = useState(false);
  if (state.ok && !sent) setSent(true);
  return (
    <Shell title="Mot de passe oublié" subtitle="Recevez un lien de réinitialisation.">
      {sent ? (
        <p role="status">Si un compte existe pour cette adresse, un e-mail vient d’être envoyé. Pensez à vérifier les indésirables.</p>
      ) : (
        <form className="form" method="post" onSubmit={keepValues(submit)}>
          <Email />
          {state.error && <p className="error" role="alert">{state.error}</p>}
          <button className="btn primary" disabled={pending}>{pending ? "Envoi…" : "Envoyer le lien"}</button>
        </form>
      )}
      <p className="links"><Link href="/login">Retour à la connexion</Link></p>
    </Shell>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, submit, pending] = useActionState(resetPassword.bind(null, token), {});
  return (
    <Shell title="Nouveau mot de passe" subtitle="Toutes vos sessions seront fermées.">
      {state.ok ? (
        <p role="status">Mot de passe modifié. Vous pouvez vous connecter.</p>
      ) : (
        <form className="form" method="post" onSubmit={keepValues(submit)}>
          <Password fresh label="Nouveau mot de passe" />
          <Password fresh name="confirm" label="Confirmation" />
          {state.error && <p className="error" role="alert">{state.error}</p>}
          <button className="btn primary" disabled={pending}>{pending ? "Enregistrement…" : "Changer le mot de passe"}</button>
        </form>
      )}
      <p className="links">
        <Link href="/login">Se connecter</Link>
        {!state.ok && <Link href="/forgot-password">Nouveau lien</Link>}
      </p>
    </Shell>
  );
}
