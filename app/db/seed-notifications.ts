import { ObjectId } from "mongodb";
import clientPromise, { getCollections } from "./index";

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
  const { tokens, notifications } = await getCollections();
  const allTokens = await tokens.find({}).toArray();
  if (allTokens.length === 0) {
    console.log("No tokens found — run `npm run db:seed` first.");
    const client = await clientPromise;
    await client.close();
    return;
  }

  const rows = LOCATIONS.map((location, i) => {
    const token = allTokens[i % allTokens.length];
    const ip = fakeIp();
    const previousIp = fakeIp();
    const hoursAgo = i * 3;
    const createdAt = new Date(Date.now() - hoursAgo * 60 * 60 * 1000);
    const previousLocation = LOCATIONS[(i + 1) % LOCATIONS.length];
    const previousAt = new Date(createdAt.getTime() - (Math.floor(Math.random() * 55) + 1) * 60 * 1000);
    return {
      _id: new ObjectId(),
      type: "multi_ip",
      message: `"${token.name}" was used from a new location (${location}) — ${ip}.`,
      tokenId: token._id,
      newIp: ip,
      previousIp,
      location,
      previousLocation,
      previousAt,
      readAt: null,
      createdAt,
    };
  });

  await notifications.insertMany(rows);
  console.log(`Inserted ${rows.length} fake notifications.`);

  const client = await clientPromise;
  await client.close();
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
