import bcrypt from "bcryptjs";
import { db } from "./index";
import { admins } from "./schema";

const TEST_EMAIL = "admin@test.com";
const TEST_PASSWORD = "password";

async function main() {
  const passwordHash = await bcrypt.hash(TEST_PASSWORD, 10);

  const inserted = await db
    .insert(admins)
    .values({ email: TEST_EMAIL, passwordHash })
    .onConflictDoNothing({ target: admins.email })
    .returning({ email: admins.email });

  if (inserted.length === 0) {
    console.log(`No new admin inserted — ${TEST_EMAIL} already exists.`);
  } else {
    console.log(`Seeded test admin: ${TEST_EMAIL} / ${TEST_PASSWORD}`);
    console.log("This is a dev-only placeholder credential — change it before going to production.");
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
