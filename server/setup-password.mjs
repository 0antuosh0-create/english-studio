import readline from "node:readline";
import { hashPassword } from "./authServer.mjs";

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
rl.question("Enter new Teacher password (min 12 chars recommended): ", (pw) => {
  rl.close();
  if (!pw || pw.trim().length < 8) {
    console.error("Password must be at least 8 characters.");
    process.exit(1);
  }
  const encoded = hashPassword(pw);
  console.log("\nGenerated Argon2id hash (store ONLY on your server env — NEVER commit to Git!):\n");
  console.log(`TEACHER_PASSWORD_HASH="${encoded}"\n`);
});
