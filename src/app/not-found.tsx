import Link from "next/link";

export default function NotFound() {
  return (
    <main className="center">
      <div className="card empty">
        <h1>Introuvable</h1>
        <p className="muted">Cette page ou ce prompt n’existe pas.</p>
        <Link href="/" className="btn primary">Retour à l’accueil</Link>
      </div>
    </main>
  );
}
