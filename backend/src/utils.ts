import { randomBytes } from "node:crypto";

export function generateShareHash() {
    return randomBytes(16).toString("hex");
}
