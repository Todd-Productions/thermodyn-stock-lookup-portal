import { db } from "./index";
import { notifications, tokens } from "./schema";

const LOCATIONS = [
  "Dallas, TX, US",
  "Columbus, OH, US",
  "Miami, FL, US",
  "Chicago, IL, US",
  "Toronto, ON, CA",
  "Phoenix, AZ, US",
  "Denver, CO, US",
  "Atlanta, GA, US",
  "Seattle, WA, US",
  "London, England, GB",
];

function fakeIp() {
  return `${Math.floor(Math.random() * 223) + 1}.${Math.floor(Math.random() * 255)}.${Math.floor(
    Math.random() * 255
  )}.${Math.floor(Math.random() * 255)}`;
}

async function main() {
  const allTokens = await db.select().from(tokens);
  if (allTokens.length === 0) {
    console.log("No tokens found — run `npm run db:seed` first.");
    return;
  }

  const rows = LOCATIONS.map((location, i) => {
    const token = allTokens[i % allTokens.length];
    const ip = fakeIp();
    const previousIp = fakeIp();
    const hoursAgo = i * 3;
    const createdAt = new Date(Date.now() - hoursAgo * 60 * 60 * 1000);
    return {
      type: "multi_ip",
      message: `"${token.name}" was used from a new location (${location}) — ${ip}.`,
      tokenId: token.id,
      newIp: ip,
      previousIp,
      location,
      createdAt,
    };
  });

  await db.insert(notifications).values(rows);
  console.log(`Inserted ${rows.length} fake notifications.`);
}

main().then(() => process.exit(0));
