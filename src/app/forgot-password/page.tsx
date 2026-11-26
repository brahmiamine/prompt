import { redirect } from "next/navigation";
import { ForgotForm } from "@/components/AuthForms";
import { currentUser } from "@/lib/auth";

export const metadata = { title: "Mot de passe oublié" };

export default async function Page() {
  if (await currentUser()) redirect("/");
  return (
    <main className="center">
      <ForgotForm />
    </main>
  );
}
