import Link from "next/link";
import { deleteCategory } from "@/app/actions";
import { CategoryForm } from "@/components/CategoryForm";
import { ConfirmButton } from "@/components/ConfirmButton";
import { Header } from "@/components/Header";
import { requireUser } from "@/lib/auth";
import { listCategories } from "@/lib/data";

export const metadata = { title: "Catégories" };

export default async function Categories() {
  const user = await requireUser();
  const categories = await listCategories(user.id);
  return (
    <>
      <Header user={user} />
      <main className="container narrow">
        <h1>Catégories</h1>
        <div className="card"><CategoryForm /></div>
        {categories.length === 0 ? (
          <p className="muted">Aucune catégorie pour l’instant.</p>
        ) : (
          <ul className="categories">
            {categories.map((c) => (
              <li key={c.id} className="card">
                <CategoryForm category={c} />
                <div className="category-meta">
                  <Link href={`/?category=${c.id}`} className="muted">{c.total} prompt{c.total > 1 ? "s" : ""}</Link>
                  <ConfirmButton action={deleteCategory.bind(null, c.id)} message={`Supprimer la catégorie « ${c.name} » ? Ses prompts sont conservés, sans catégorie.`} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
