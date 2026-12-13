import mongoose from "mongoose";
import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../src/index.js";
import LinkModel from "../src/models/linkSchema.js";
import { UserModel } from "../src/models/userSchema.js";

const ORIGIN = "http://localhost:5173";
const alice = new mongoose.Types.ObjectId().toString();
const bob = new mongoose.Types.ObjectId().toString();
const as = (userId: string) => ({ "x-test-user": userId, Origin: ORIGIN });

const sample = { link: "https://x.com/a/status/1", type: "twitter", title: "Tweet" };

describe("POST /app/v1/brain/share", () => {
  it("returns just the hash, never a full URL", async () => {
    const res = await request(app).post("/app/v1/brain/share").set(as(alice)).send({ share: true });
    expect(res.status).toBe(200);
    expect(res.body.link).toMatch(/^[a-f0-9]{32}$/);
  });

  it("returns the same hash on repeated share requests", async () => {
    const first = await request(app).post("/app/v1/brain/share").set(as(alice)).send({ share: true });
    const second = await request(app).post("/app/v1/brain/share").set(as(alice)).send({ share: true });
    expect(second.body.link).toBe(first.body.link);
    expect(await LinkModel.countDocuments({ userId: alice })).toBe(1);
  });

  it("gives different users different hashes", async () => {
    const a = await request(app).post("/app/v1/brain/share").set(as(alice)).send({ share: true });
    const b = await request(app).post("/app/v1/brain/share").set(as(bob)).send({ share: true });
    expect(a.body.link).not.toBe(b.body.link);
  });

  it("creates just one link for concurrent share requests", async () => {
    const responses = await Promise.all(Array.from({ length: 4 }, () =>
      request(app).post("/app/v1/brain/share").set(as(alice)).send({ share: true }).expect(200)
    ));
    expect(new Set(responses.map((response) => response.body.link)).size).toBe(1);
    expect(await LinkModel.countDocuments({ userId: alice })).toBe(1);
  });

  it("revokes the link with share:false", async () => {
    const created = await request(app).post("/app/v1/brain/share").set(as(alice)).send({ share: true });
    await request(app).post("/app/v1/brain/share").set(as(alice)).send({ share: false }).expect(200);
    await request(app).get(`/app/v1/brain/${created.body.link}`).expect(404);
    const recreated = await request(app).post("/app/v1/brain/share").set(as(alice)).send({ share: true }).expect(200);
    expect(recreated.body.link).not.toBe(created.body.link);
  });

  it("keeps legacy hashes valid until the owner revokes all of them", async () => {
    await LinkModel.create([
      { userId: alice, hash: "legacy0001" },
      { userId: alice, hash: "legacy0002" },
      { userId: bob, hash: "legacy0003" },
    ]);
    const response = await request(app).post("/app/v1/brain/share").set(as(alice)).send({ share: true }).expect(200);
    expect(["legacy0001", "legacy0002"]).toContain(response.body.link);
    await request(app).get("/app/v1/brain/legacy0001").expect(200);
    await request(app).post("/app/v1/brain/share").set(as(alice)).send({ share: false }).expect(200);
    await request(app).get("/app/v1/brain/legacy0001").expect(404);
    await request(app).get("/app/v1/brain/legacy0002").expect(404);
    await request(app).get("/app/v1/brain/legacy0003").expect(200);
  });

  it("validates the body", async () => {
    await request(app).post("/app/v1/brain/share").set(as(alice)).send({ share: "yes" }).expect(400);
    await request(app).post("/app/v1/brain/share").set(as(alice)).send({}).expect(400);
  });

  it("requires login", async () => {
    await request(app).post("/app/v1/brain/share").set("Origin", ORIGIN).send({ share: true }).expect(401);
  });
});

describe("GET /app/v1/brain/:sharelink", () => {
  it("shows the owner's content and username without login", async () => {
    await UserModel.create({ _id: alice, username: "alice" });
    await request(app).post("/app/v1/content").set(as(alice)).send(sample).expect(201);
    await request(app).post("/app/v1/content").set(as(bob)).send({ ...sample, title: "Bob's tweet" }).expect(201);
    const share = await request(app).post("/app/v1/brain/share").set(as(alice)).send({ share: true });

    const res = await request(app).get(`/app/v1/brain/${share.body.link}`);
    expect(res.status).toBe(200);
    expect(res.headers["cache-control"]).toBe("no-store");
    expect(res.body.username).toBe("alice");
    expect(res.body.content).toHaveLength(1);
    expect(res.body.content[0].title).toBe("Tweet");
  });

  it("returns 404 for an unknown hash", async () => {
    await request(app).get("/app/v1/brain/doesnotexist1234").expect(404);
  });
});
