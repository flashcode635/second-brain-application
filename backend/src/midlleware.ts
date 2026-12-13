import type { ErrorRequestHandler, NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "./auth.js";
import { allowed_frontend_urls } from "./config.js";

export const userMiddleware = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
        if (!session?.user) {
            return res.status(401).json({ message: "You are not logged in" });
        }

        req.userId = session.user.id;
        req.user = { id: session.user.id };
        return next();
    } catch {
        return res.status(401).json({ message: "You are not logged in" });
    }
};

// Better Auth's own /api/auth/* routes validate the request origin against
// trustedOrigins already; this covers our own state-changing app routes.
export const originMiddleware = (req: Request, res: Response, next: NextFunction) => {
    const origin = req.get("origin");
    if (origin && !allowed_frontend_urls.includes(origin)) {
        return res.status(403).json({ message: "Origin is not allowed" });
    }
    return next();
};

// central error handler: validation -> 400, duplicate key -> 409, anything else -> 500
export const errorMiddleware: ErrorRequestHandler = (error, req, res, next) => {
    if (res.headersSent) return next(error);

    if (error instanceof ZodError) {
        return res.status(400).json({
            message: error.issues[0]?.message ?? "Invalid request",
            issues: error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
        });
    }
    if (error?.type === "entity.parse.failed") {
        return res.status(400).json({ message: "Invalid JSON body" });
    }
    if (error?.type === "entity.too.large") {
        return res.status(413).json({ message: "Request body is too large" });
    }
    if (error?.code === 11000 && error.keyPattern?.link) {
        return res.status(409).json({ message: "You already saved this link" });
    }
    if (error?.name === "CastError") {
        return res.status(400).json({ message: "Invalid id" });
    }

    console.error("Request failed", { method: req.method, route: req.route?.path, error: error?.name });
    return res.status(500).json({ message: "Something went wrong" });
};
