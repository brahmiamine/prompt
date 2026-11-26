"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="center">
      <div className="card empty" role="alert">
        <h1>Une erreur est survenue</h1>
        <p className="muted">Le service est peut-être momentanément indisponible.</p>
        <button className="btn primary" onClick={reset}>Réessayer</button>
      </div>
    </main>
  );
}
