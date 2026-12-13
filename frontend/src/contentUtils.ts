import { CONTENT_TYPE_OPTIONS, type CardProps } from "./config";

const domainMap = {
  twitter: ["x.com", "twitter.com"],
  linkedIn: ["linkedin.com", "lnkd.in"],
  youtube: ["youtube.com", "youtu.be"],
  instagram: ["instagram.com"],
  reddit: ["reddit.com"],
} as const;

export function resolveContentType(link: string): CardProps["type"] | null {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;

  const match = (Object.keys(domainMap) as Array<keyof typeof domainMap>).find((type) =>
    domainMap[type].some((domain) => url.hostname === domain || url.hostname.endsWith(`.${domain}`))
  );
  return match ?? "document";
}

type SearchableContent = Pick<CardProps, "type" | "description" | "tags"> & {
  title: string;
  link: string;
};

export function filterDashboardContent<Item extends SearchableContent>(
  content: Item[], searchQuery: string, selectedCategory: string, contentType: CardProps["type"] | "all"
): Item[] {
  const query = searchQuery.toLowerCase().split(/\s+/).filter(Boolean);
  const category = selectedCategory.toLowerCase();

  return content.filter((item) => {
    if (contentType !== "all" && item.type !== contentType) return false;
    const tags = (item.tags ?? []).map((tag) => tag.trim().toLowerCase());
    if (category !== "all" && !tags.includes(category)) return false;

    if (query.length === 0) return true;
    const haystack = [item.title, item.description, item.link, item.type, CONTENT_TYPE_OPTIONS[item.type], ...tags]
      .join(" ")
      .toLowerCase();
    return query.every((term) => haystack.includes(term));
  });
}

export function buildShareUrl(origin: string, hash: string): string {
  return new URL(`/brain/${encodeURIComponent(hash)}`, origin).href;
}
