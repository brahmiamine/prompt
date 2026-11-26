import { notFound } from "next/navigation";
import { savePrompt } from "@/app/actions";
import { Header } from "@/components/Header";
import { PromptForm } from "@/components/PromptForm";
import { requireUser } from "@/lib/auth";
import { getPrompt, listCategories } from "@/lib/data";
import { parseId } from "@/lib/validate";

export const metadata = { title: "Modifier le prompt" };

export default async function EditPrompt({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const id = parseId((await params).id);
  const [prompt, categories] = await Promise.all([id ? getPrompt(user.id, id) : null, listCategories(user.id)]);
  if (!prompt) notFound();
  return (
    <>
      <Header user={user} />
      <main className="container narrow">
        <h1>Modifier le prompt</h1>
        <PromptForm action={savePrompt.bind(null, prompt.id)} categories={categories} initial={prompt} cancelHref={`/prompts/${prompt.id}`} />
      </main>
    </>
  );
}
