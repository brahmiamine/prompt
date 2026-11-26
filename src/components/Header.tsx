import Link from "next/link";
import type { User } from "@/lib/auth";
import { LogoutButton } from "./LogoutButton";
import { ThemeToggle } from "./ThemeToggle";

type Props = { user: User; title?: string; children?: React.ReactNode };

/** Sans titre : en-tête de la bibliothèque. Avec titre : en-tête d'une page secondaire. */
export function Header({ user, title, children }: Props) {
  return (
    <header className="topbar">
      {title ? (
        <>
          <Link href="/" className="btn">Retour</Link>
          <h1 className="page-title">{title}</h1>
        </>
      ) : (
        <Link href="/" className="brand">
          <span className="brand-mark" aria-hidden>&gt;_</span>
          <span>Prompts</span>
        </Link>
      )}
      {children}
      <ThemeToggle />
      {!title && (
        <>
          <Link href="/import" className="btn">Importer</Link>
          <Link href="/prompts/new" className="btn primary">Nouveau prompt</Link>
        </>
      )}
      <details className="user">
        <summary aria-label={`Compte de ${user.name}`}>{user.name.slice(0, 1).toUpperCase()}</summary>
        <div className="menu">
          <strong>{user.name}</strong>
          <span className="muted">{user.email}</span>
          <LogoutButton />
        </div>
      </details>
    </header>
  );
}
