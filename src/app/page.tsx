import Link from "next/link";
import { CopyButton } from "@/components/CopyButton";
import { Header } from "@/components/Header";
import { SearchForm } from "@/components/SearchForm";
import { requireUser } from "@/lib/auth";
import { listCategories, searchPrompts } from "@/lib/data";
import { parseSearch, searchHref } from "@/lib/search";

const date = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" });

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser();
  const search = parseSearch(await searchParams);
  const [categories, result] = await Promise.all([listCategories(user.id), searchPrompts(user.id, search)]);
  const filtered = Boolean(search.q || search.category);

  return (
    <>
      <Header user={user} />
      <main className="container">
        <h1 className="sr-only">Mes prompts</h1>
        <SearchForm search={search} categories={categories} />

        {categories.length > 0 && (
          <nav className="chips" aria-label="Filtrer par catégorie">
            <Link href={searchHref(search, { category: "", page: 1 })} aria-current={!search.category || undefined}>Toutes</Link>
            {categories.map((c) => (
              <Link key={c.id} href={searchHref(search, { category: String(c.id), page: 1 })} aria-current={search.category === String(c.id) || undefined}>
                {c.name} <span>{c.total}</span>
              </Link>
            ))}
          </nav>
        )}

        <p className="muted count" role="status">{result.total} prompt{result.total > 1 ? "s" : ""}</p>

        {result.items.length === 0 ? (
          <div className="card empty">
            <p>{filtered ? "Aucun prompt ne correspond à cette recherche." : "Votre bibliothèque est vide."}</p>
            {filtered
              ? <Link href="/" className="btn">Effacer la recherche</Link>
              : <Link href="/prompts/new" className="btn primary">Créer mon premier prompt</Link>}
          </div>
        ) : (
          <ul className="grid">
            {result.items.map((p) => (
              <li key={p.id} className="card item">
                <span className={p.category ? "badge" : "badge none"}>{p.category ?? "Sans catégorie"}</span>
                <h2><Link href={`/prompts/${p.id}`}>{p.title}</Link></h2>
                <p className="excerpt">{p.excerpt}</p>
                <footer>
                  <time className="muted" dateTime={p.updatedAt.toISOString()}>{date.format(p.updatedAt)}</time>
                  <div>
                    <Link href={`/prompts/${p.id}/edit`} className="btn small ghost">Modifier</Link>
                    <CopyButton id={p.id} className="btn small" />
                  </div>
                </footer>
              </li>
            ))}
          </ul>
        )}

        {result.pages > 1 && (
          <nav className="pagination" aria-label="Pages">
            {result.page > 1 ? <Link className="btn" href={searchHref(search, { page: result.page - 1 })}>← Précédent</Link> : <span />}
            <span className="muted">Page {result.page} / {result.pages}</span>
            {result.page < result.pages ? <Link className="btn" href={searchHref(search, { page: result.page + 1 })}>Suivant →</Link> : <span />}
          </nav>
        )}
      </main>
    </>
  );
}
