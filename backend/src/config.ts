import dotenv from 'dotenv';
dotenv.config();

export const frontend_url = (process.env.FRONTEND_URL || "http://localhost:5173")
	.trim()
	.replace(/\/$/, "");
// extra allowed origins (e.g. a LAN IP for testing on a phone), comma separated
const extra_frontend_urls = (process.env.EXTRA_FRONTEND_URLS || "")
	.split(",")
	.map((origin) => origin.trim().replace(/\/$/, ""))
	.filter(Boolean);
export const allowed_frontend_urls = [
	frontend_url,
	...extra_frontend_urls,
].filter((origin, index, origins) => origins.indexOf(origin) === index);

export const backend_url = (process.env.BETTER_AUTH_URL || "http://localhost:3001")
	.trim()
	.replace(/\/$/, "");

const fallbackSecret = "dev-only-change-me";
if (process.env.NODE_ENV === "production" && !process.env.BETTER_AUTH_SECRET) {
	throw new Error("BETTER_AUTH_SECRET is required in production");
}
export const better_auth_secret = process.env.BETTER_AUTH_SECRET || fallbackSecret;

export const google_client_id = process.env.GOOGLE_CLIENT_ID;
export const google_client_secret = process.env.GOOGLE_CLIENT_SECRET;
