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
    <div className="page">
      <Header user={user} title="Catégories">
        <CategoryForm />
      </Header>
      <main className="page-body">
        {categories.length === 0 ? (
          <p className="muted">Aucune catégorie pour l’instant.</p>
        ) : (
          <ul className="categories">
            {categories.map((c) => (
              <li key={c.id} className="card">
                <div className="item-head">
                  <h2>{c.name}</h2>
                  <span className="num">{c.total} prompt{c.total > 1 ? "s" : ""}</span>
                </div>
                <p className="muted">{c.latest ? `Dernier : ${c.latest}` : "Aucun prompt"}</p>
                <CategoryForm category={c} />
                <div className="actions between">
                  <Link href={`/?category=${c.id}`} className="btn">Voir</Link>
                  <ConfirmButton action={deleteCategory.bind(null, c.id)} message={`Supprimer la catégorie « ${c.name} » ? Ses prompts sont conservés, sans catégorie.`} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
