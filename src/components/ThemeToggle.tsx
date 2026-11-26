"use client";

export function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    const next = dark ? "light" : "dark";
    root.dataset.theme = next;
    document.cookie = `theme=${next}; path=/; max-age=31536000; samesite=lax`;
  }
  // Le libellé est choisi en CSS : le serveur ne connaît pas le réglage de l'appareil.
  return (
    <button type="button" className="btn theme-toggle" onClick={toggle}>
      <span className="to-dark">Mode sombre</span>
      <span className="to-light">Mode clair</span>
    </button>
  );
}
