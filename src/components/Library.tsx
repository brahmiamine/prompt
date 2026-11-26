import Link from "next/link";
import { notFound } from "next/navigation";
import { deletePrompt } from "@/app/actions";
import type { User } from "@/lib/auth";
import { getPrompt, listCategories, searchPrompts } from "@/lib/data";
import { parseSearch, searchHref, type Search } from "@/lib/search";
import { ConfirmButton } from "./ConfirmButton";
import { CopyButton } from "./CopyButton";
import { Header } from "./Header";
import { Markdown } from "./Markdown";
import { SearchForm } from "./SearchForm";

const date = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" });
const SORT_LABELS = { recent: "Modifiés récemment", oldest: "Plus anciens", title: "Par titre" } as const;
export type Params = Record<string, string | string[] | undefined>;

/** Trois colonnes : catégories, liste, prompt ouvert. */
export async function Library({ user, params, selected }: { user: User; params: Params; selected?: number }) {
  const search = parseSearch(params);
  const [categories, result] = await Promise.all([listCategories(user.id), searchPrompts(user.id, search)]);
  const openId = selected ?? result.items[0]?.id;
  const prompt = openId ? await getPrompt(user.id, openId) : null;
  if (selected && !prompt) notFound();

  // La recherche en cours suit la navigation entre les prompts.
  const query = (changes: Partial<Search> = {}) => searchHref(search, changes).slice(1);
  const filtered = Boolean(search.q || search.category);

  return (
    <div className="app">
      <Header user={user}>
        <SearchForm search={search} />
      </Header>
      <div className={selected ? "library has-selection" : "library"}>
        <nav className="sidebar" aria-label="Catégories">
          <span className="heading">Catégories</span>
          <Link href={searchHref(search, { category: "", page: 1 })} aria-current={!search.category || undefined}>Toutes</Link>
          {categories.map((c) => (
            <Link key={c.id} href={searchHref(search, { category: String(c.id), page: 1 })} aria-current={search.category === String(c.id) || undefined}>
              <span>{c.name}</span><span className="num">{c.total}</span>
            </Link>
          ))}
          <Link href={searchHref(search, { category: "none", page: 1 })} aria-current={search.category === "none" || undefined}>Sans catégorie</Link>
          <hr />
          <Link href="/categories">Gérer les catégories</Link>
          <Link href="/export">Exporter</Link>
        </nav>

        <section className="list" aria-label="Liste des prompts">
          <div className="list-head">
            <span role="status">{result.total} prompt{result.total > 1 ? "s" : ""}</span>
            <span>{SORT_LABELS[search.sort]}</span>
          </div>
          {result.items.length === 0 ? (
            <div className="empty">
              <p>{filtered ? "Aucun prompt ne correspond à cette recherche." : "Votre bibliothèque est vide."}</p>
              {filtered
                ? <Link href="/" className="btn">Effacer la recherche</Link>
                : <Link href="/prompts/new" className="btn primary">Créer mon premier prompt</Link>}
            </div>
          ) : (
            <ul>
              {result.items.map((p) => (
                <li key={p.id}>
                  <Link href={`/prompts/${p.id}${query()}`} className="item" aria-current={p.id === prompt?.id || undefined} scroll={false}>
                    <span className="item-head"><strong>{p.title}</strong><time dateTime={p.updatedAt.toISOString()}>{date.format(p.updatedAt)}</time></span>
                    <span className="excerpt">{p.excerpt}</span>
                    <span className="tag">{p.category ?? "Sans catégorie"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {result.pages > 1 && (
            <nav className="pagination" aria-label="Pages">
              {result.page > 1 ? <Link className="btn" href={searchHref(search, { page: result.page - 1 })}>Précédent</Link> : <span />}
              <span className="muted">{result.page} / {result.pages}</span>
              {result.page < result.pages ? <Link className="btn" href={searchHref(search, { page: result.page + 1 })}>Suivant</Link> : <span />}
            </nav>
          )}
        </section>

        <main className="reader">
          {prompt ? (
            <>
              <div className="reader-head">
                <Link href={`/${query()}`} className="btn back">Retour</Link>
                <div className="reader-title">
                  <h1>{prompt.title}</h1>
                  <span className="muted">{prompt.category ?? "Sans catégorie"} · modifié le {date.format(prompt.updatedAt)}</span>
                </div>
                <div className="actions">
                  <CopyButton key={prompt.id} text={prompt.content} className="btn solid" />
                  <Link href={`/prompts/${prompt.id}/edit`} className="btn">Modifier</Link>
                  <Link href={`/export?id=${prompt.id}`} className="btn">Exporter</Link>
                  <ConfirmButton action={deletePrompt.bind(null, prompt.id)} message={`Supprimer définitivement « ${prompt.title} » ?`} />
                </div>
              </div>
              <article><Markdown>{prompt.content}</Markdown></article>
            </>
          ) : (
            <div className="empty"><p className="muted">Aucun prompt à afficher.</p></div>
          )}
        </main>
      </div>
    </div>
  );
}
