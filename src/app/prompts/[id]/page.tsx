import Link from "next/link";
import { notFound } from "next/navigation";
import { deletePrompt } from "@/app/actions";
import { ConfirmButton } from "@/components/ConfirmButton";
import { CopyButton } from "@/components/CopyButton";
import { Header } from "@/components/Header";
import { Markdown } from "@/components/Markdown";
import { requireUser } from "@/lib/auth";
import { getPrompt } from "@/lib/data";
import { parseId } from "@/lib/validate";

export default async function PromptPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const id = parseId((await params).id);
  const prompt = id ? await getPrompt(user.id, id) : null;
  if (!prompt) notFound();

  return (
    <>
      <Header user={user} />
      <main className="container narrow">
        <Link href="/" className="back">← Tous les prompts</Link>
        <span className={prompt.category ? "badge" : "badge none"}>{prompt.category ?? "Sans catégorie"}</span>
        <h1>{prompt.title}</h1>
        <div className="actions start">
          <CopyButton text={prompt.content} className="btn primary" />
          <Link href={`/prompts/${prompt.id}/edit`} className="btn">Modifier</Link>
          <ConfirmButton action={deletePrompt.bind(null, prompt.id)} message={`Supprimer définitivement « ${prompt.title} » ?`} />
        </div>
        <article className="card"><Markdown>{prompt.content}</Markdown></article>
      </main>
    </>
  );
}
