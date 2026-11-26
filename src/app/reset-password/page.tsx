import { ResetForm } from "@/components/AuthForms";

export const metadata = { title: "Nouveau mot de passe" };

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token } = await searchParams;
  return (
    <main className="center">
      <ResetForm token={typeof token === "string" ? token : ""} />
    </main>
  );
}
