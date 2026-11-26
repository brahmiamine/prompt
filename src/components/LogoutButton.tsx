"use client";

import { signOut } from "next-auth/react";

export function LogoutButton() {
  return (
    <button type="button" className="btn" onClick={() => signOut({ callbackUrl: "/login" })}>
      Se déconnecter
    </button>
  );
}
