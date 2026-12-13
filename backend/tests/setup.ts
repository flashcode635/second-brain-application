import mongoose from "mongoose";
import { afterAll, afterEach, beforeAll, vi } from "vitest";

// Better Auth is replaced by a header-driven session: send `x-test-user: <id>`
// to act as that user, omit it to be anonymous.
vi.mock("../src/auth.js", () => ({
  auth: {
    api: {
      getSession: async ({ headers }: { headers: Headers }) => {
        const userId = headers.get("x-test-user");
        return userId ? { user: { id: userId } } : null;
      },
    },
  },
}));

// handlers call connectDB() on every request; keep one mongoose connection to the memory server
vi.mock("../src/models/db.js", () => ({
  connectDB: async () => mongoose.connection,
}));

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI!, { dbName: "secondbrain-test" });
});

afterEach(async () => {
  const collections = await mongoose.connection.db!.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
});

afterAll(async () => {
  await mongoose.disconnect();
});
