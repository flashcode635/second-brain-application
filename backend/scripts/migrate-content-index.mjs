import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI || process.env.MONGO_DB_URI;
if (!uri) throw new Error("Set MONGODB_URI or MONGO_DB_URI before running the migration");

const client = new MongoClient(uri);
try {
  const content = client.db("secondbrain").collection("contents");
  // Keep uniqueness enforced throughout the change. If creation fails, the old index stays in place.
  await content.createIndex({ userId: 1, link: 1 }, { unique: true });

  const indexes = await content.indexes();
  const legacyIndex = indexes.find(({ key, unique }) =>
    unique && key.link === 1 && Object.keys(key).length === 1
  );

  if (legacyIndex) {
    await content.dropIndex(legacyIndex.name);
    console.log(`Dropped legacy content index ${legacyIndex.name}.`);
  }
  console.log("Per-user content link uniqueness is in place.");
} finally {
  await client.close();
}
