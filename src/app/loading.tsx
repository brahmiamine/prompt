export default function Loading() {
  return (
    <main className="loading" aria-busy="true">
      <p className="sr-only" role="status">Chargement…</p>
      <div className="skeleton" />
      <div className="skeleton" />
      <div className="skeleton" />
    </main>
  );
}
