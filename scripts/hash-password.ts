import { hashPassword } from "../src/lib/password.ts";

const password = process.argv[2];
if (!password || password.length < 10) {
  console.error("Usage: node scripts/hash-password.ts '<mot de passe d’au moins 10 caractères>'");
  process.exit(1);
}
console.log(hashPassword(password));
