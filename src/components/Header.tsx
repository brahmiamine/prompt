import Link from "next/link";
import { logout } from "@/app/actions";

export function Header() {
  return (
    <header className="topbar">
      <div className="container topbar-inner">
        <Link href="/" className="brand">
          <span className="brand-mark" aria-hidden>&gt;_</span>
          <span>Prompts</span>
        </Link>
        <nav aria-label="Navigation principale">
          <Link href="/categories" className="btn ghost">Catégories</Link>
          <form action={logout}>
            <button className="btn ghost" aria-label="Se déconnecter">Quitter</button>
          </form>
          <Link href="/prompts/new" className="btn primary">+ Nouveau</Link>
        </nav>
      </div>
    </header>
  );
}
