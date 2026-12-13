import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { MongoClient, ObjectId } from "mongodb";
import { expect, it } from "vitest";

const runFile = promisify(execFile);

it("replaces legacy global uniqueness without deleting existing content and can be rerun", async () => {
  const client = new MongoClient(process.env.MONGODB_URI!);
  try {
    const content = client.db("secondbrain").collection("contents");
    const link = "https://example.com/notes";
    const userId = new ObjectId();
    await content.createIndex({ link: 1 }, { unique: true });
    const existing = await content.insertOne({ userId, link });

    await runFile(process.execPath, ["scripts/migrate-content-index.mjs"]);
    await runFile(process.execPath, ["scripts/migrate-content-index.mjs"]);

    expect(await content.findOne({ _id: existing.insertedId })).toMatchObject({ userId, link });
    await expect(content.insertOne({ userId: new ObjectId(), link })).resolves.toMatchObject({ acknowledged: true });
    await expect(content.insertOne({ userId, link })).rejects.toMatchObject({ code: 11000 });
    expect((await content.indexes()).map(({ name }) => name)).not.toContain("link_1");
  } finally {
    await client.close();
  }
});
