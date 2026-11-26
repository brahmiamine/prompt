import Link from "next/link";
import { LogoutButton } from "./LogoutButton";

export function Header({ user }: { user: { name: string; email: string } }) {
  return (
    <header className="topbar">
      <div className="container topbar-inner">
        <Link href="/" className="brand">
          <span className="brand-mark" aria-hidden>&gt;_</span>
          <span>Prompts</span>
        </Link>
        <nav aria-label="Navigation principale">
          <span className="who muted" title={user.email}>{user.name}</span>
          <Link href="/categories" className="btn ghost">Catégories</Link>
          <LogoutButton />
          <Link href="/prompts/new" className="btn primary">+ Nouveau</Link>
        </nav>
      </div>
    </header>
  );
}
