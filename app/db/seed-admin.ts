import bcrypt from "bcryptjs";
import clientPromise, { getCollections } from "./index";

const TEST_EMAIL = "admin@test.com";
const TEST_PASSWORD = "password";

async function main() {
  const { admins } = await getCollections();
  const passwordHash = await bcrypt.hash(TEST_PASSWORD, 10);

  const result = await admins.updateOne(
    { email: TEST_EMAIL },
    { $setOnInsert: { email: TEST_EMAIL, passwordHash, createdAt: new Date() } },
    { upsert: true }
  );

  if (result.upsertedCount === 0) {
    console.log(`No new admin inserted — ${TEST_EMAIL} already exists.`);
  } else {
    console.log(`Seeded test admin: ${TEST_EMAIL} / ${TEST_PASSWORD}`);
    console.log("This is a dev-only placeholder credential — change it before going to production.");
  }

  const client = await clientPromise;
  await client.close();
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
