import clientPromise, { getCollections } from "./index";

async function main() {
  const { admins, tokens } = await getCollections();
  await admins.createIndex({ email: 1 }, { unique: true });
  await tokens.createIndex({ code: 1 }, { unique: true });
  console.log("Indexes ensured.");

  const client = await clientPromise;
  await client.close();
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
