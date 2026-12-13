import { rateLimit } from "express-rate-limit";

const limiter = (limit: number, message: string) => rateLimit({
    windowMs: 60 * 1000,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { message },
});

// public routes anyone can hit without logging in
export const publicLimiter = limiter(60, "Too many requests, please try again later");
export const previewLimiter = limiter(60, "Too many preview requests, please try again later");
// state-changing share-link routes
export const shareLimiter = limiter(20, "Too many share requests, please try again later");
