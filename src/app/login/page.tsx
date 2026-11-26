import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { isLoggedIn } from "@/lib/auth";

export const metadata = { title: "Connexion" };

export default async function Login() {
  if (await isLoggedIn()) redirect("/");
  return (
    <main className="center">
      <LoginForm />
    </main>
  );
}
