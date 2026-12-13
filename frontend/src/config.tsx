//  interface for all embeddings- used in linkedinEmbedding and youtubeEmbedding.tsx
export const width =200;
export const height = 185;
export interface EmbeddingProps {
  url: string;
  description?: string;

}
// card props for content cards
export interface CardProps{
   // CHANGE: Added 'document' type to support all content types from backend
   // This allows CardComponent to accept document type in addition to social media types
  type: 'linkedIn' | 'youtube' | 'twitter' | 'instagram' | 'reddit' | 'document';
  id?: string,
    heading?: string,
  tags?: string[],
    url?: string
    description?: string,
    onDeleted?: () => void
    onEdit?: () => void
}

export const CONTENT_TYPE_OPTIONS = {
  document: "Documents",
  youtube: "YouTube",
  linkedIn: "LinkedIn",
  twitter: "X / Twitter",
  instagram: "Instagram",
  reddit: "Reddit",
} satisfies Record<CardProps["type"], string>;
// common className for input fields
export const className = "p-3 py-2.5 rounded-lg outline-none transition-all cursor-pointer w-fit"

// Use VITE_BACKEND_URL when configured; otherwise use relative URLs via the Vite proxy.
export const BACKEND_URL = (import.meta.env.VITE_BACKEND_URL || "").replace(/\/+$/, "");

const googleSignupFlag = import.meta.env.VITE_GOOGLE_SIGNUP_ENABLED ?? "false";
if (googleSignupFlag !== "true" && googleSignupFlag !== "false") {
  throw new Error("VITE_GOOGLE_SIGNUP_ENABLED must be either 'true' or 'false'.");
}
export const GOOGLE_SIGNUP_ENABLED = googleSignupFlag === "true";

export const CONTENT= "/app/v1/content"  // POST/PATCH/DELETE endpoint for content
export const SETTINGS = "/app/v1/settings"
export const SHARE_BRAIN = "/app/v1/brain/share"  // POST { share: boolean } -> { link?: hash }



// categories used by the sidebar "spaces" nav and the content category selector
export const CATEGORY_OPTIONS = ["Research", "Inspirations", "Personal", "Projects", "Reading List"] as const;
export const DASHBOARD_SPACES = ["All", ...CATEGORY_OPTIONS] as const;

export const MIN_SIDEBAR_WIDTH = 76;
export const MAX_SIDEBAR_WIDTH = 320;
export const DEFAULT_SIDEBAR_WIDTH = 280;
