import { Library, type Params } from "@/components/Library";
import { requireUser } from "@/lib/auth";

export default async function Home({ searchParams }: { searchParams: Promise<Params> }) {
  const user = await requireUser();
  return <Library user={user} params={await searchParams} />;
}
