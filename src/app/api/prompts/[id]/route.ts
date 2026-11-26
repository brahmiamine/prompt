import { currentUser } from "@/lib/auth";
import { getPrompt } from "@/lib/data";
import { parseId } from "@/lib/validate";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "non connecté" }, { status: 401 });
  const id = parseId((await params).id);
  const prompt = id ? await getPrompt(user.id, id) : null;
  if (!prompt) return Response.json({ error: "introuvable" }, { status: 404 });
  return Response.json({ title: prompt.title, category: prompt.category ?? "", content: prompt.content }, { headers: { "Cache-Control": "no-store" } });
}
