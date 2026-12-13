import request from "supertest";
import { expect, it } from "vitest";
import app from "../src/index.js";

it("rate-limits share requests and keeps a separate public read quota", async () => {
  for (let count = 0; count < 20; count++) {
    await request(app).post("/app/v1/brain/share").send({ share: true }).expect(401);
  }
  const response = await request(app).post("/app/v1/brain/share").send({ share: true }).expect(429);
  expect(response.headers["retry-after"]).toBeDefined();

  const read = await request(app).get("/app/v1/brain/missing").expect(404);
  expect(read.headers.ratelimit).toBeDefined();
});
