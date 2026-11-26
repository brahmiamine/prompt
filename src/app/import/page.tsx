import { ImportForm } from "@/components/ImportForm";
import { requireUser } from "@/lib/auth";
import { listCategories } from "@/lib/data";

export const metadata = { title: "Importer" };

export default async function ImportPage() {
  const user = await requireUser();
  const categories = await listCategories(user.id);
  return <ImportForm user={user} categories={categories.map((c) => c.name)} />;
}
