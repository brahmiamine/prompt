import { redirect } from "next/navigation";
import { LoginForm } from "@/components/AuthForms";
import { currentUser } from "@/lib/auth";

export const metadata = { title: "Connexion" };

export default async function Page() {
  if (await currentUser()) redirect("/");
  return (
    <main className="center">
      <LoginForm />
    </main>
  );
}
