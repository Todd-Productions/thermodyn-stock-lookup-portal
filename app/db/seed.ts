import clientPromise, { getCollections } from "./index";

const DAY_MS = 24 * 60 * 60 * 1000;

async function main() {
  const now = Date.now();
  const { tokens } = await getCollections();

  const candidates = [
    { name: "Test — Acme Rubber Co", code: "ACME-TEST-01", expiresAt: new Date(now + 7 * DAY_MS) },
    { name: "Test — Bolt Supply (expires tomorrow)", code: "BOLT-TEST-02", expiresAt: new Date(now + 1 * DAY_MS) },
    { name: "Test — Coastal Gaskets", code: "COAST-TEST-03", expiresAt: new Date(now + 30 * DAY_MS) },
  ];

  const inserted: typeof candidates = [];
  for (const c of candidates) {
    const result = await tokens.updateOne(
      { code: c.code },
      {
        $setOnInsert: {
          name: c.name,
          code: c.code,
          expiresAt: c.expiresAt,
          revokedAt: null,
          createdBy: null,
          createdAt: new Date(),
        },
      },
      { upsert: true }
    );
    if (result.upsertedCount > 0) {
      inserted.push(c);
    }
  }

  if (inserted.length === 0) {
    console.log("No new tokens inserted — these codes already exist in the database.");
  } else {
    console.log(`Seeded ${inserted.length} token(s):`);
    for (const t of inserted) {
      console.log(`  ${t.code}  —  ${t.name}  (expires ${t.expiresAt.toISOString()})`);
    }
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
