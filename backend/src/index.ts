import express ,{type Express}from 'express'
import cookieParser from 'cookie-parser';
import "./express-types.js";
import { errorMiddleware, originMiddleware, userMiddleware} from './midlleware.js';
import { previewLimiter, publicLimiter, shareLimiter } from './rateLimit.js';
import { auth } from './auth.js';
import { toNodeHandler } from 'better-auth/node';

import {pingHandler,
 GetSettingsHandler, UpdateSettingsHandler,
 CreateContentHandler,  ViewSharedBrainHandler,
 FindContentHandler, DeleteContentHandler, UpdateContentHandler,
 LinkedInHandler, ShareBrainHandler} from './handlers.js';

import cors from 'cors';
import { allowed_frontend_urls } from './config.js';

const app:Express = express();
// behind Vercel's proxy the real client IP comes from X-Forwarded-For (needed for rate limiting)
if (process.env.VERCEL) app.set("trust proxy", 1);
app.use(cors(
  {
  origin: allowed_frontend_urls,
   credentials: true, // needed because get-session relies on cookies
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
}
));

// Better Auth owns everything under /api/auth/* (sign-up, sign-in, Google
// OAuth, sessions, sign-out, user updates) — mount it before body parsing.
app.all("/api/auth/*splat", toNodeHandler(auth));

app.use(express.json());
app.use(cookieParser());

app.get('/ping', pingHandler);

// per-user settings (theme, etc.)
app.get("/app/v1/settings", userMiddleware, GetSettingsHandler);
app.patch("/app/v1/settings", userMiddleware, originMiddleware, UpdateSettingsHandler);

// content create krne ke liye
app.post("/app/v1/content", userMiddleware, originMiddleware, CreateContentHandler)

// content find krne ke liye
app.get("/app/v1/content", userMiddleware,FindContentHandler)

// update content (edit)
app.patch("/app/v1/content", userMiddleware, originMiddleware, UpdateContentHandler)

// delete content by id
app.delete("/app/v1/content", userMiddleware, originMiddleware, DeleteContentHandler)

// API ENDPOINT
app.get('/api/linkedinpreview', previewLimiter, userMiddleware, LinkedInHandler);

// share brain link create and delete
app.post("/app/v1/brain/share", shareLimiter, userMiddleware, originMiddleware, ShareBrainHandler)

// view shared brain
app.get("/app/v1/brain/:sharelink", publicLimiter, ViewSharedBrainHandler)

// must be registered after all routes
app.use(errorMiddleware);



// local dev ke liye hi listen karo, Vercel pe nahi
if (!process.env.VERCEL && process.env.NODE_ENV !== "test") {
  app.listen(3001, "0.0.0.0", () => {
    console.log("Server is running on http://localhost:3001");
  });
}

export default app;
