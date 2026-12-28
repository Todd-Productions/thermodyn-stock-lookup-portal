import { MongoClient } from "mongodb";
import { Admin, COLLECTIONS, Notification, Token, TokenUsageLog } from "./schema";

const uri = process.env.MONGODB_URI!;

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

let clientPromise: Promise<MongoClient>;

if (process.env.NODE_ENV === "development") {
  if (!global._mongoClientPromise) {
    global._mongoClientPromise = new MongoClient(uri).connect();
  }
  clientPromise = global._mongoClientPromise;
} else {
  clientPromise = new MongoClient(uri).connect();
}

export default clientPromise;

export async function getCollections() {
  const client = await clientPromise;
  const db = client.db();
  return {
    admins: db.collection<Admin>(COLLECTIONS.admins),
    tokens: db.collection<Token>(COLLECTIONS.tokens),
    tokenUsageLog: db.collection<TokenUsageLog>(COLLECTIONS.tokenUsageLog),
    notifications: db.collection<Notification>(COLLECTIONS.notifications),
  };
}
