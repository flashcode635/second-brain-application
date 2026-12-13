import mongoose from "mongoose";
import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import app from "../src/index.js";
import { ContentModel } from "../src/models/contentSchema.js";

const ORIGIN = "http://localhost:5173";
const alice = new mongoose.Types.ObjectId().toString();
const bob = new mongoose.Types.ObjectId().toString();

const sample = {
  link: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  type: "youtube",
  title: "A video",
  tags: ["Research"],
};

const as = (userId: string) => ({ "x-test-user": userId, Origin: ORIGIN });

// make sure the { userId, link } unique index exists before the duplicate tests run
beforeAll(() => ContentModel.init());

describe("POST /app/v1/content", () => {
  it("rejects anonymous requests", async () => {
    const res = await request(app).post("/app/v1/content").set("Origin", ORIGIN).send(sample);
    expect(res.status).toBe(401);
  });

  it("rejects requests from an unknown origin", async () => {
    const res = await request(app)
      .post("/app/v1/content")
      .set({ "x-test-user": alice, Origin: "https://evil.example" })
      .send(sample);
    expect(res.status).toBe(403);
  });

  it("creates content for the logged-in user", async () => {
    const res = await request(app).post("/app/v1/content").set(as(alice)).send(sample);
    expect(res.status).toBe(201);
    expect(res.body.content).toMatchObject({ ...sample, userId: alice });
    expect(res.body.content.createdAt).toBeDefined();
  });

  it("returns 400 with details on an invalid body", async () => {
    const res = await request(app)
      .post("/app/v1/content")
      .set(as(alice))
      .send({ link: "", type: "tiktok", title: "" });
    expect(res.status).toBe(400);
    expect(res.body.issues.map((issue: { path: string }) => issue.path)).toEqual(
      expect.arrayContaining(["link", "type", "title"])
    );
  });

  it("returns 400 on malformed JSON", async () => {
    const res = await request(app)
      .post("/app/v1/content")
      .set({ ...as(alice), "Content-Type": "application/json" })
      .send("{not json");
    expect(res.status).toBe(400);
  });

  it("rejects malformed content links", async () => {
    await request(app).post("/app/v1/content").set(as(alice)).send({ ...sample, link: "broken-url" }).expect(400);
  });

  it("returns 409 when the same user saves the same link twice", async () => {
    await request(app).post("/app/v1/content").set(as(alice)).send(sample).expect(201);
    const res = await request(app).post("/app/v1/content").set(as(alice)).send(sample);
    expect(res.status).toBe(409);
  });

  it("lets a different user save the same link", async () => {
    await request(app).post("/app/v1/content").set(as(alice)).send(sample).expect(201);
    await request(app).post("/app/v1/content").set(as(bob)).send(sample).expect(201);
  });
});

describe("GET /app/v1/content", () => {
  it("returns only the current user's content, newest first", async () => {
    await request(app).post("/app/v1/content").set(as(alice)).send({ ...sample, title: "first" }).expect(201);
    await request(app).post("/app/v1/content").set(as(alice)).send({ ...sample, link: "https://x.com/a/status/1", type: "twitter", title: "second" }).expect(201);
    await request(app).post("/app/v1/content").set(as(bob)).send({ ...sample, title: "bob's" }).expect(201);

    const res = await request(app).get("/app/v1/content").set(as(alice));
    expect(res.status).toBe(200);
    expect(res.body.content.map((item: { title: string }) => item.title)).toEqual(["second", "first"]);
  });

  it("rejects anonymous requests", async () => {
    await request(app).get("/app/v1/content").expect(401);
  });
});

describe("PATCH /app/v1/content", () => {
  it("updates only the provided fields", async () => {
    const created = await request(app).post("/app/v1/content").set(as(alice)).send(sample).expect(201);
    const res = await request(app)
      .patch("/app/v1/content")
      .set(as(alice))
      .send({ id: created.body.content._id, title: "Renamed" });
    expect(res.status).toBe(200);
    expect(res.body.content).toMatchObject({ title: "Renamed", link: sample.link, tags: ["Research"] });
  });

  it("cannot update another user's content", async () => {
    const created = await request(app).post("/app/v1/content").set(as(alice)).send(sample).expect(201);
    const res = await request(app)
      .patch("/app/v1/content")
      .set(as(bob))
      .send({ id: created.body.content._id, title: "Hijacked" });
    expect(res.status).toBe(404);
    expect((await ContentModel.findById(created.body.content._id))?.title).toBe(sample.title);
  });

  it("rejects an invalid id", async () => {
    const res = await request(app).patch("/app/v1/content").set(as(alice)).send({ id: "nope", title: "x" });
    expect(res.status).toBe(400);
  });

  it("rejects empty updates and returns 409 when an edited link conflicts", async () => {
    const first = await request(app).post("/app/v1/content").set(as(alice)).send(sample).expect(201);
    const second = await request(app).post("/app/v1/content").set(as(alice))
      .send({ ...sample, link: "https://www.youtube.com/watch?v=second" }).expect(201);
    const id = second.body.content._id;
    await request(app).patch("/app/v1/content").set(as(alice)).send({ id }).expect(400);
    await request(app).patch("/app/v1/content").set(as(alice)).send({ id, link: first.body.content.link }).expect(409);
    expect((await ContentModel.findById(id))?.link).toBe(second.body.content.link);
  });
});

describe("DELETE /app/v1/content", () => {
  it("deletes by id for the owner", async () => {
    const created = await request(app).post("/app/v1/content").set(as(alice)).send(sample).expect(201);
    await request(app).delete("/app/v1/content").set(as(alice)).send({ id: created.body.content._id }).expect(200);
    expect(await ContentModel.countDocuments()).toBe(0);
  });

  it("cannot delete another user's content", async () => {
    const created = await request(app).post("/app/v1/content").set(as(alice)).send(sample).expect(201);
    await request(app).delete("/app/v1/content").set(as(bob)).send({ id: created.body.content._id }).expect(404);
    expect(await ContentModel.countDocuments()).toBe(1);
  });

  it("rejects the old link-based payload", async () => {
    await request(app).post("/app/v1/content").set(as(alice)).send(sample).expect(201);
    await request(app).delete("/app/v1/content").set(as(alice)).send({ link: sample.link }).expect(400);
    expect(await ContentModel.countDocuments()).toBe(1);
  });
});
