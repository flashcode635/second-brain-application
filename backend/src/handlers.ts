import { type RequestHandler } from 'express';
import { Types } from "mongoose";
import * as z from "zod";
import {connectDB } from './models/db.js';
import {UserModel} from './models/userSchema.js';
import { ContentModel } from './models/contentSchema.js';
import { generateShareHash } from './utils.js';
import LinkModel from './models/linkSchema.js';
import { SettingsModel } from './models/settings.js';
import { CreateContentBody, DeleteContentBody, ShareBrainBody, UpdateContentBody } from './schemas.js';

export const pingHandler:RequestHandler = (req, res) => {
  // Returns instantly. No DB calls, no heavy logging.
  res.status(200).send('OK');
}

export const CreateContentHandler: RequestHandler = async(req,res)=>{
  const body = CreateContentBody.parse(req.body);
  await connectDB();
  const newContent = await ContentModel.create({
    link: body.link,
    type: body.type,
    title: body.title,
    description: body.description,
    userId: req.userId,
    tags: body.tags ?? []
  });

  res.status(201).json({
    message: "Content added",
    content: newContent
  });
}

export const FindContentHandler: RequestHandler = async(req,res)=>{
  await connectDB();
  const content = await ContentModel.find({
    userId: req.userId
  }).sort({ createdAt: -1, _id: -1 }).populate("userId", "username");
  res.json({
    content
  });
}

export const UpdateContentHandler: RequestHandler = async(req,res)=>{
  const { id, ...fields } = UpdateContentBody.parse(req.body);
  await connectDB();

  const update = Object.fromEntries(
    Object.entries(fields).filter(([, value]) => value !== undefined)
  );

  const updated = await ContentModel.findOneAndUpdate(
    { _id: id, userId: req.userId },
    update,
    { returnDocument: "after", runValidators: true }
  );

  if (!updated) {
    return res.status(404).json({ message: "Content not found" });
  }

  return res.status(200).json({
    message: "Content updated",
    content: updated,
  });
}

export const DeleteContentHandler: RequestHandler = async(req,res)=>{
  const { id } = DeleteContentBody.parse(req.body);
  await connectDB();

  const deletedResult = await ContentModel.deleteOne({
    _id: id,
    userId: req.userId,
  });

  if (deletedResult.deletedCount === 0) {
    return res.status(404).json({ message: "Content not found" });
  }

  return res.status(200).json({
    message: "Content deleted",
  });
}

  export const GetSettingsHandler: RequestHandler = async (req, res) => {
    if (!req.userId) return res.status(401).json({ message: "You are not logged in" });
    await connectDB();
    const settings = await SettingsModel.findOne({ userId: req.userId });
    return res.status(200).json({
      theme: settings?.theme ?? "light",
      hasSavedTheme: settings?.hasSavedTheme ?? Boolean(settings),
      showContentTypeFilter: settings?.showContentTypeFilter ?? true,
    });
  };

  const SettingsUpdate = z.object({
    theme: z.enum(["light", "dark"]).optional(),
    showContentTypeFilter: z.boolean().optional(),
  }).refine(({ theme, showContentTypeFilter }) => theme !== undefined || showContentTypeFilter !== undefined, {
    message: "Invalid settings update",
  });

  export const UpdateSettingsHandler: RequestHandler = async (req, res) => {
    if (!req.userId) return res.status(401).json({ message: "You are not logged in" });
    const update = SettingsUpdate.parse(req.body);
    await connectDB();
    const settings = await SettingsModel.findOneAndUpdate(
      { userId: req.userId },
      update.theme === undefined
        ? { $set: update, $setOnInsert: { hasSavedTheme: false } }
        : { $set: { ...update, hasSavedTheme: true } },
      { upsert: true, returnDocument: "after", runValidators: true }
    );
    return res.status(200).json({ theme: settings.theme, showContentTypeFilter: settings.showContentTypeFilter });
  };

// linkedin Preview Specific API Endpint
const LINKEDIN_HOSTS = ["linkedin.com", "lnkd.in"];
const MAX_REDIRECTS = 5;
const FETCH_TIMEOUT_MS = 5000;

export function isAllowedLinkedInUrl(value: string): URL | null {
    let parsed: URL;
    try {
        parsed = new URL(value);
    } catch {
        return null;
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    if (parsed.username || parsed.password || parsed.port) return null;
    const host = parsed.hostname.toLowerCase();
    const allowed = LINKEDIN_HOSTS.some((allowedHost) => host === allowedHost || host.endsWith(`.${allowedHost}`));
    return allowed ? parsed : null;
}

// follows redirects manually so every hop stays on a LinkedIn host
async function resolveLinkedInLink(url: URL): Promise<string> {
    const signal = AbortSignal.timeout(FETCH_TIMEOUT_MS);
    let current = url;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
        // Full LinkedIn URLs already contain the post metadata we use.
        if (current.hostname !== "lnkd.in" && !current.hostname.endsWith(".lnkd.in")) return current.href;
        if (hop === MAX_REDIRECTS) break;

        const response = await fetch(current, {
            redirect: "manual",
            signal,
            headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36' }
        });
        const location = response.headers.get("location");
        await response.body?.cancel();
        if (response.status < 300 || response.status >= 400 || !location) return current.href;
        const next = isAllowedLinkedInUrl(new URL(location, current).href);
        if (!next) throw new Error("Redirected to a non-LinkedIn host");
        current = next;
    }
    throw new Error("Too many redirects");
}

function extractMetaFromUrl(fullUrl: string) {
    const idMatch = fullUrl.match(/(activity-|urn:li:activity:|urn:li:share:)(\d+)/);
    const postId = idMatch ? idMatch[2] : null;

    const slugMatch = fullUrl.match(/\/posts\/[^_]+_(.*)-activity-/i);
    let title = "LinkedIn Post";
    if (slugMatch!=null && slugMatch[1]) {
        title = slugMatch[1].replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    }

    const authorMatch = fullUrl.match(/\/posts\/([^_]+)_/);
    const author = authorMatch ? `@${authorMatch[1]}` : "Unknown Author";

    return {
        success: true,
        provider: "linkedin",
        postId,
        title,
        author,
        embedUrl: postId ? `https://www.linkedin.com/embed/feed/update/urn:li:activity:${postId}` : null,
        originalUrl: fullUrl
    };
}
export const LinkedInHandler: RequestHandler = async (req, res) => {
    const { url } = req.query;
    if (typeof url !== "string" || !url) return res.status(400).json({ message: "URL required" });
    const linkedInUrl = isAllowedLinkedInUrl(url);
    if (!linkedInUrl) return res.status(400).json({ message: "Only LinkedIn links are supported" });

    try {
        const resolvedUrl = await resolveLinkedInLink(linkedInUrl);
        return res.json(extractMetaFromUrl(resolvedUrl));
    } catch {
        return res.status(502).json({ message: "Failed to process link" });
    }
}

export const ShareBrainHandler: RequestHandler = async(req,res)=>{
  if (!req.userId) return res.status(401).json({ message: "You are not logged in" });
  const { share } = ShareBrainBody.parse(req.body); // true to create link, false to delete link
  const userId = new Types.ObjectId(req.userId);
  await connectDB();

  if (share) {
    const existingLink = await LinkModel.findOne({ userId }).sort({ _id: 1 });
    if (existingLink) {
      return res.json({
        message: "Link already exists",
        link: existingLink.hash
      });
    }

    // Use the owner's ID for new links so concurrent requests share one atomic upsert.
    const hash = generateShareHash();
    const link = await LinkModel.findOneAndUpdate(
      { _id: userId },
      { $setOnInsert: { hash, userId } },
      { upsert: true, returnDocument: "after" }
    );
    if (!link.userId.equals(userId)) throw new Error("Share link owner mismatch");
    return res.json({
      message: link.hash === hash ? "Link created" : "Link already exists",
      link: link.hash,
    });
  }

  await LinkModel.deleteMany({ userId });
  return res.json({
    message: "Link deleted"
  });
}

export const ViewSharedBrainHandler: RequestHandler = async(req,res)=>{
  res.set("Cache-Control", "no-store");
  await connectDB();
  const link = await LinkModel.findOne({ hash: req.params.sharelink });
  if (!link) {
    return res.status(404).json({ message: "Link not found" });
  }

  const [content, user] = await Promise.all([
    ContentModel.find({ userId: link.userId }).sort({ createdAt: -1, _id: -1 }),
    UserModel.findById(link.userId).select("username"),
  ]);

  return res.status(200).json({
    message: "Link found",
    content: content,
    loading: true,
    username: user?.username
  });
}
