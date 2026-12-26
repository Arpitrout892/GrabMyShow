import { clientOrigin } from "../config/origin.js";
import { createRemoteJWKSet, jwtVerify } from "jose";
import User from "../models/User.js";

export function sessionGuard(rawIssuer, keys) {
  const issuer = rawIssuer.trim().replace(/\/+$/, "");
  keys ??= createRemoteJWKSet(new URL(issuer + "/.well-known/jwks.json"));
  return async (req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    const token = req.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token) return res.status(401).json({ message: "Sign in to continue." });
    try {
      const { payload } = await jwtVerify(token, keys, {
        issuer, algorithms: ["RS256"], requiredClaims: ["sub", "sid", "exp", "iat", "azp"],
        clockTolerance: 5,
      });
      const origin = clientOrigin();
      if (payload.azp !== origin || payload.sts === "pending" ||
          typeof payload.sub !== "string" || !payload.sub.startsWith("user_")) {
        throw new Error("Invalid session");
      }
      req.clerkId = payload.sub;
      next();
    } catch (err) {
      console.warn("Session verification failed", err.code || err.name, err.claim || "");
      res.status(401).json({ message: "Session unavailable. Refresh and sign in again." });
    }
  };
}

export async function requireAdmin(req, res, next) {
  if (!await User.exists({ clerkId: req.clerkId, role: "admin" })) {
    return res.status(403).json({ message: "Administrator access required." });
  }
  next();
}
