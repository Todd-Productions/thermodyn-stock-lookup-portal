import { db } from "./index";
import { tokens } from "./schema";

const DAY_MS = 24 * 60 * 60 * 1000;

async function main() {
  const now = Date.now();

  const inserted = await db
    .insert(tokens)
    .values([
      {
        name: "Test — Acme Rubber Co",
        code: "ACME-TEST-01",
        expiresAt: new Date(now + 7 * DAY_MS),
      },
      {
        name: "Test — Bolt Supply (expires tomorrow)",
        code: "BOLT-TEST-02",
        expiresAt: new Date(now + 1 * DAY_MS),
      },
      {
        name: "Test — Coastal Gaskets",
        code: "COAST-TEST-03",
        expiresAt: new Date(now + 30 * DAY_MS),
      },
    ])
    .onConflictDoNothing({ target: tokens.code })
    .returning({ name: tokens.name, code: tokens.code, expiresAt: tokens.expiresAt });

  if (inserted.length === 0) {
    console.log("No new tokens inserted — these codes already exist in the database.");
  } else {
    console.log(`Seeded ${inserted.length} token(s):`);
    for (const t of inserted) {
      console.log(`  ${t.code}  —  ${t.name}  (expires ${t.expiresAt ? t.expiresAt.toISOString() : "never"})`);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
