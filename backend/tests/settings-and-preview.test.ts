import mongoose from "mongoose";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import app from "../src/index.js";
import { isAllowedLinkedInUrl } from "../src/handlers.js";

const ORIGIN = "http://localhost:5173";
const alice = new mongoose.Types.ObjectId().toString();
const as = (userId: string) => ({ "x-test-user": userId, Origin: ORIGIN });
afterEach(() => vi.unstubAllGlobals());

describe("/app/v1/settings", () => {
  it("returns defaults for a new user", async () => {
    const res = await request(app).get("/app/v1/settings").set(as(alice));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ theme: "light", hasSavedTheme: false, showContentTypeFilter: true });
  });

  it("saves the theme and reports it as saved", async () => {
    await request(app).patch("/app/v1/settings").set(as(alice)).send({ theme: "dark" }).expect(200);
    const res = await request(app).get("/app/v1/settings").set(as(alice));
    expect(res.body).toMatchObject({ theme: "dark", hasSavedTheme: true });
  });

  it("saving only the filter flag does not mark the theme as saved", async () => {
    await request(app).patch("/app/v1/settings").set(as(alice)).send({ showContentTypeFilter: false }).expect(200);
    const res = await request(app).get("/app/v1/settings").set(as(alice));
    expect(res.body).toMatchObject({ theme: "light", hasSavedTheme: false, showContentTypeFilter: false });
  });

  it("rejects invalid updates", async () => {
    await request(app).patch("/app/v1/settings").set(as(alice)).send({ theme: "blue" }).expect(400);
    await request(app).patch("/app/v1/settings").set(as(alice)).send({}).expect(400);
  });

  it("requires login", async () => {
    await request(app).get("/app/v1/settings").expect(401);
  });

  it("keeps account settings isolated", async () => {
    const bob = new mongoose.Types.ObjectId().toString();
    await request(app).patch("/app/v1/settings").set(as(alice)).send({ theme: "dark" }).expect(200);
    const response = await request(app).get("/app/v1/settings").set(as(bob)).expect(200);
    expect(response.body).toMatchObject({ theme: "light", hasSavedTheme: false });
  });
});

describe("GET /api/linkedinpreview", () => {
  it("requires a signed-in user", async () => {
    await request(app).get("/api/linkedinpreview").query({ url: "https://lnkd.in/test" }).expect(401);
  });

  it("requires a url", async () => {
    await request(app).get("/api/linkedinpreview").set(as(alice)).expect(400);
  });

  it("refuses non-LinkedIn hosts (no open proxy)", async () => {
    const res = await request(app).get("/api/linkedinpreview").set(as(alice)).query({ url: "https://example.com/article" });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/LinkedIn/);
  });

  it("allowlist accepts linkedin.com and lnkd.in only", () => {
    expect(isAllowedLinkedInUrl("https://www.linkedin.com/posts/x_y-activity-1")).not.toBeNull();
    expect(isAllowedLinkedInUrl("https://lnkd.in/abc")).not.toBeNull();
    expect(isAllowedLinkedInUrl("https://linkedin.com.evil.example/")).toBeNull();
    expect(isAllowedLinkedInUrl("https://evillinkedin.com/")).toBeNull();
    expect(isAllowedLinkedInUrl("ftp://www.linkedin.com/")).toBeNull();
    expect(isAllowedLinkedInUrl("https://lnkd.in:8080/test")).toBeNull();
    expect(isAllowedLinkedInUrl("not a url")).toBeNull();
  });

  it("resolves a LinkedIn short link with manual redirects and a timeout signal", async () => {
    const fetchLink = vi.fn(async () => new Response(null, {
      status: 302,
      headers: { location: "https://www.linkedin.com/posts/example_testing-activity-1234" },
    }));
    vi.stubGlobal("fetch", fetchLink);
    const response = await request(app).get("/api/linkedinpreview").set(as(alice))
      .query({ url: "https://lnkd.in/test" }).expect(200);
    expect(response.body).toMatchObject({ postId: "1234", author: "@example" });
    expect(fetchLink).toHaveBeenCalledExactlyOnceWith(new URL("https://lnkd.in/test"), expect.objectContaining({
      redirect: "manual", signal: expect.any(AbortSignal),
    }));
  });

  it("rejects a redirect outside the allowlist before making another request", async () => {
    const fetchLink = vi.fn(async () => new Response(null, {
      status: 302, headers: { location: "https://example.com/redirect" },
    }));
    vi.stubGlobal("fetch", fetchLink);
    await request(app).get("/api/linkedinpreview").set(as(alice)).query({ url: "https://lnkd.in/test" }).expect(502);
    expect(fetchLink).toHaveBeenCalledTimes(1);
  });
});
