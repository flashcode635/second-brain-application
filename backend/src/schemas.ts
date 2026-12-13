import * as z from "zod";
import mongoose from "mongoose";

export const contentTypes = ["twitter", "youtube", "linkedIn", "instagram", "reddit", "document"] as const;

const objectId = z.string().trim().refine(mongoose.isObjectIdOrHexString, "Invalid id");
const tags = z.array(z.string().trim().min(1).max(50)).max(20);
const link = z.string().trim().min(1).max(2048).pipe(z.url({ protocol: /^https?$/ }));

export const CreateContentBody = z.object({
  link,
  type: z.enum(contentTypes),
  title: z.string().trim().min(1).max(200),
  description: z.string().max(2000).optional(),
  tags: tags.optional(),
});

export const UpdateContentBody = z.object({
  id: objectId,
  link: link.optional(),
  type: z.enum(contentTypes).optional(),
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  tags: tags.optional(),
}).refine(({ id: _id, ...fields }) => Object.values(fields).some((value) => value !== undefined), {
  message: "Provide at least one field to update",
});

export const DeleteContentBody = z.object({
  id: objectId,
});

export const ShareBrainBody = z.object({
  share: z.boolean(),
});
