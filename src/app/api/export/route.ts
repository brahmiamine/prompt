import { currentUser } from "@/lib/auth";
import { exportPrompts, MAX_EXPORT } from "@/lib/data";
import { fileName, formatDoc, type Format } from "@/lib/files";
import { parseId } from "@/lib/validate";
import { zip } from "@/lib/zip";

export async function GET(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "non connecté" }, { status: 401 });
  const params = new URL(request.url).searchParams;
  const format: Format = params.get("format") === "txt" ? "txt" : "md";
  const header = params.get("header") !== "0";
  const ids = [...new Set(params.getAll("id").map(parseId).filter((id) => id !== null))].slice(0, MAX_EXPORT);
  const docs = ids.length ? await exportPrompts(user.id, ids) : [];
  if (!docs.length) return Response.json({ error: "aucun prompt à exporter" }, { status: 404 });

  const used = new Set<string>();
  const files = docs.map((doc) => ({ name: fileName(doc.title, format, used), data: Buffer.from(formatDoc(doc, format, header), "utf8") }));
  const [body, name, type] = files.length === 1
    ? [files[0].data, files[0].name, format === "md" ? "text/markdown; charset=utf-8" : "text/plain; charset=utf-8"]
    : [zip(files), "prompts.zip", "application/zip"];
  return new Response(new Uint8Array(body), {
    headers: { "Content-Type": type, "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" },
  });
}
