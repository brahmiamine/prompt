export default function Loading() {
  return (
    <main className="container" aria-busy="true">
      <p className="sr-only" role="status">Chargement…</p>
      <div className="skeleton bar" />
      <div className="grid">{Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton block" />)}</div>
    </main>
  );
}
