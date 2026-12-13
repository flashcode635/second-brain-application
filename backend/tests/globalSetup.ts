import { MongoMemoryServer } from "mongodb-memory-server";

// one in-memory mongod for the whole run; its URI is handed to the workers via env
let mongod: MongoMemoryServer | undefined;

export async function setup() {
  mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri();
  process.env.FRONTEND_URL = "http://localhost:5173";
  process.env.BETTER_AUTH_SECRET = "test-secret";
}

export async function teardown() {
  await mongod?.stop();
}
