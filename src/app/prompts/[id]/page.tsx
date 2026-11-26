import { notFound } from "next/navigation";
import { Library, type Params } from "@/components/Library";
import { requireUser } from "@/lib/auth";
import { parseId } from "@/lib/validate";

export default async function PromptPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Params> }) {
  const user = await requireUser();
  const id = parseId((await params).id);
  if (!id) notFound();
  return <Library user={user} params={await searchParams} selected={id} />;
}
