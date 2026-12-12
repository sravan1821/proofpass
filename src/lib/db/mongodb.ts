import { MongoClient, type Db } from "mongodb";

declare global {
  var __proofpassMongoClientPromise: Promise<MongoClient> | undefined;
}

function getDatabaseName(uri: string) {
  const explicitName = process.env.MONGODB_DB?.trim();
  if (explicitName) return explicitName;

  try {
    const parsed = new URL(uri);
    const dbName = parsed.pathname.replace(/^\//, "");
    return dbName || "proofpass";
  } catch {
    return "proofpass";
  }
}

export async function getMongoDb(): Promise<Db | null> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) return null;

  try {
    if (!global.__proofpassMongoClientPromise) {
      const client = new MongoClient(uri, {
        ignoreUndefined: true,
        serverSelectionTimeoutMS: 30000,
        connectTimeoutMS: 30000,
      });
      global.__proofpassMongoClientPromise = client.connect();
    }

    const client = await global.__proofpassMongoClientPromise;
    return client.db(getDatabaseName(uri));
  } catch (err) {
    global.__proofpassMongoClientPromise = undefined;
    throw err;
  }
}
