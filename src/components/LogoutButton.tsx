"use client";

import { signOut } from "next-auth/react";

export function LogoutButton() {
  return (
    <button type="button" className="btn ghost" aria-label="Se déconnecter" onClick={() => signOut({ callbackUrl: "/login" })}>
      Quitter
    </button>
  );
}
