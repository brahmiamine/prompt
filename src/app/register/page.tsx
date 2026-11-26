import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/AuthForms";
import { currentUser } from "@/lib/auth";

export const metadata = { title: "Créer un compte" };

export default async function Page() {
  if (await currentUser()) redirect("/");
  return (
    <main className="center">
      <RegisterForm />
    </main>
  );
}
