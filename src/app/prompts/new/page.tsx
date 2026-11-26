import { savePrompt } from "@/app/actions";
import { PromptForm } from "@/components/PromptForm";
import { requireUser } from "@/lib/auth";
import { listCategories } from "@/lib/data";

export const metadata = { title: "Nouveau prompt" };

export default async function NewPrompt() {
  const user = await requireUser();
  const categories = await listCategories(user.id);
  return <PromptForm user={user} action={savePrompt.bind(null, null)} categories={categories} cancelHref="/" />;
}
