import bcrypt from "bcryptjs";
import clientPromise, { getCollections } from "./index";

async function main() {
  const [, , email, password] = process.argv;

  if (!email || !password) {
    console.error("Usage: npm run db:add-admin -- <email> <password>");
    process.exit(1);
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (password.length < 8) {
    console.error("Password must be at least 8 characters.");
    process.exit(1);
  }

  const { admins } = await getCollections();
  const passwordHash = await bcrypt.hash(password, 10);

  const result = await admins.updateOne(
    { email: normalizedEmail },
    {
      $set: { passwordHash },
      $setOnInsert: { email: normalizedEmail, createdAt: new Date() },
    },
    { upsert: true }
  );

  if (result.upsertedCount > 0) {
    console.log(`Created admin: ${normalizedEmail}`);
  } else {
    console.log(`Updated password for existing admin: ${normalizedEmail}`);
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
