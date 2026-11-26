import { ExportForm } from "@/components/ExportForm";
import { requireUser } from "@/lib/auth";
import { listTitles } from "@/lib/data";
import { parseId } from "@/lib/validate";

export const metadata = { title: "Exporter" };

export default async function ExportPage({ searchParams }: { searchParams: Promise<{ id?: string | string[] }> }) {
  const user = await requireUser();
  const prompts = await listTitles(user.id);
  const asked = parseId((await searchParams).id);
  return <ExportForm user={user} prompts={prompts} initial={prompts.filter((p) => p.id === asked).map((p) => p.id)} />;
}
