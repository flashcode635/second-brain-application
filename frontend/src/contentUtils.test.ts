import { describe, expect, it } from "vitest";
import { buildShareUrl, filterDashboardContent, resolveContentType } from "./contentUtils";

describe("resolveContentType", () => {
  it.each([
    ["https://www.youtube.com/watch?v=test", "youtube"],
    ["https://youtu.be/test", "youtube"],
    ["https://mobile.twitter.com/user/status/123", "twitter"],
    ["https://x.com/user/status/123", "twitter"],
    ["https://www.linkedin.com/posts/test", "linkedIn"],
    ["https://lnkd.in/test", "linkedIn"],
    ["https://www.instagram.com/p/test", "instagram"],
    ["https://old.reddit.com/r/test", "reddit"],
    ["https://example.com/article", "document"],
    ["https://youtube.com.example.org/video", "document"],
    ["https://notyoutube.com/video", "document"],
    ["not a URL", null],
    ["ftp://example.com/file", null],
  ])("classifies %s", (url, type) => {
    expect(resolveContentType(url)).toBe(type);
  });
});

describe("filterDashboardContent", () => {
  const video = {
    title: "Testing basics", link: "https://youtu.be/test", type: "youtube",
    tags: ["  research  ", "Automation"], description: "Vitest overview",
  } as const;
  const notes = { title: "Reference notes", link: "https://example.com/references", type: "document" } as const;
  const items = [{ ...video, tags: [...video.tags] }, notes];

  it("preserves item order and includes untagged items by default", () => {
    expect(filterDashboardContent(items, "   ", "All", "all")).toEqual(items);
  });

  it("combines case-insensitive search, category, and content type", () => {
    expect(filterDashboardContent(items, "VITEST   automation", "Research", "youtube")).toEqual([items[0]]);
    expect(filterDashboardContent(items, "testing", "Projects", "youtube")).toEqual([]);
    expect(filterDashboardContent(items, "testing", "Research", "document")).toEqual([]);
  });

  it("matches the content label and URL and requires every search term", () => {
    expect(filterDashboardContent(items, "documents example.com", "All", "all")).toEqual([notes]);
    expect(filterDashboardContent(items, "documents missing", "All", "all")).toEqual([]);
  });
});

describe("buildShareUrl", () => {
  it("uses the public frontend route with or without a trailing slash on the origin", () => {
    expect(buildShareUrl("https://brain.example.com", "abc123")).toBe("https://brain.example.com/brain/abc123");
    expect(buildShareUrl("https://brain.example.com/", "abc123")).toBe("https://brain.example.com/brain/abc123");
  });
});
