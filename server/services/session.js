import { clientOrigin } from "../config/origin.js";
import { createRemoteJWKSet, customFetch, jwtVerify } from "jose";
import User from "../models/User.js";

// Clerk publishes the same instance keys through its backend and frontend APIs.
export function clerkKeys(issuer, secret) {
  const publicKeys = createRemoteJWKSet(new URL("/.well-known/jwks.json", issuer));
  if (!secret) return publicKeys;
  const backendKeys = createRemoteJWKSet(new URL("https://api.clerk.com/v1/jwks"), {
    [customFetch]: (url, options) => fetch(url, {
      ...options, redirect: "error", headers: { Authorization: "Bearer " + secret.trim() },
    }),
  });
  return async (header, token) => {
    try {
      return await backendKeys(header, token);
    } catch (error) {
      if (error.code === "ERR_JWKS_NO_MATCHING_KEY") throw error;
      return publicKeys(header, token);
    }
  };
}

export function sessionGuard(rawIssuer, keys) {
  const issuer = rawIssuer.trim().replace(/\/+$/, "");
  keys ??= clerkKeys(issuer, process.env.CLERK_SECRET_KEY);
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
      if (payload.azp !== origin) {
        return res.status(401).json({ message: "Sign in from " + origin + " to use this account." });
      }
      if (payload.sts === "pending") {
        return res.status(401).json({ message: "Finish setting up your Clerk account before continuing." });
      }
      if (typeof payload.sub !== "string" || !payload.sub.startsWith("user_")) {
        return res.status(401).json({ message: "Invalid account identity." });
      }
      req.clerkId = payload.sub;
      next();
    } catch (err) {
      console.warn("Session verification failed", err.code || err.name, err.claim || "");
      if (err.code === "ERR_JWKS_TIMEOUT" || err.code === "ERR_JOSE_GENERIC" || err instanceof TypeError) {
        return res.status(503).json({ message: "Clerk verification keys unavailable. Retry shortly." });
      }
      if (err.claim === "iss" || err.code === "ERR_JWKS_NO_MATCHING_KEY") {
        return res.status(401).json({ message: "Clerk app mismatch. Check the deployment’s Clerk settings." });
      }
      res.status(401).json({ message: "Session could not be verified. Please sign in again." });
    }
  };
}

export async function requireAdmin(req, res, next) {
  if (!await User.exists({ clerkId: req.clerkId, role: "admin" })) {
    return res.status(403).json({ message: "Administrator access required." });
  }
  next();
}
