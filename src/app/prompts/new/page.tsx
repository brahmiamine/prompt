import { savePrompt } from "@/app/actions";
import { Header } from "@/components/Header";
import { PromptForm } from "@/components/PromptForm";
import { requireUser } from "@/lib/auth";
import { listCategories } from "@/lib/data";

export const metadata = { title: "Nouveau prompt" };

export default async function NewPrompt() {
  const user = await requireUser();
  const categories = await listCategories(user.id);
  return (
    <>
      <Header user={user} />
      <main className="container narrow">
        <h1>Nouveau prompt</h1>
        <PromptForm action={savePrompt.bind(null, null)} categories={categories} cancelHref="/" />
      </main>
    </>
  );
}
