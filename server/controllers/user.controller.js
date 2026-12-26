import { Webhook } from "svix";
import User from "../models/User.js";

function clerkProfile(data) {
  const primary = data.email_addresses.find(e => e.id === data.primary_email_address_id);
  return {
    firstName: data.first_name, lastName: data.last_name, imageUrl: data.image_url,
    email: primary?.email_address || null,
    profileVerified: primary?.verification?.status === "verified",
    authProviders: [...new Set([
      ...(data.password_enabled ? ["password"] : []),
      ...(data.external_accounts || []).map(a => a.provider.replace(/^oauth_/, "")),
    ])],
  };
}

async function saveProfile(clerkId, profile) {
  const user = await User.findOneAndUpdate({ clerkId }, { $set: profile },
    { upsert: true, returnDocument: "after", runValidators: true });
  return user;
}

export async function syncUser(req, res) {
  let profile;
  if (process.env.CLERK_SECRET_KEY) {
    const response = await fetch("https://api.clerk.com/v1/users/" + encodeURIComponent(req.clerkId), {
      headers: { Authorization: "Bearer " + process.env.CLERK_SECRET_KEY.trim() },
      signal: AbortSignal.timeout(8000),
    }).catch(() => null);
    if (!response || response.status === 429 || response.status >= 500) {
      const saved = await User.findOne({ clerkId: req.clerkId, profileVerified: true });
      if (saved) return res.json(saved);
      return res.status(503).json({ message: "Clerk is temporarily unavailable. Please retry." });
    }
    if (!response.ok) {
      console.warn("Clerk user lookup failed", response.status);
      return res.status(502).json({ message: "The server could not retrieve your Clerk profile." });
    }
    profile = clerkProfile(await response.json());
  } else {
    // Display metadata only. Session signature determines ownership, never email or provider.
    const existing = await User.findOne({ clerkId: req.clerkId, profileVerified: true });
    if (existing) return res.json(existing);
    const text = key => typeof req.body?.[key] === "string" ? req.body[key].slice(0, 512) : "";
    profile = {
      firstName: text("firstName"), lastName: text("lastName"), imageUrl: text("imageUrl"),
      email: text("email"), profileVerified: false,
      authProviders: ["google", "password"].filter(p => Array.isArray(req.body?.authProviders) && req.body.authProviders.includes(p)),
    };
  }
  res.json(await saveProfile(req.clerkId, profile));
}

export async function clerkWebhook(req, res) {
  if (!process.env.WEBHOOK_SECRET) return res.sendStatus(503);
  let event;
  try {
    event = new Webhook(process.env.WEBHOOK_SECRET).verify(req.body, req.headers);
  } catch {
    return res.sendStatus(400);
  }
  const { type, data } = event;
  if (type === "user.deleted") await User.deleteOne({ clerkId: data.id });
  if (type === "user.created" || type === "user.updated") {
    await saveProfile(data.id, clerkProfile(data));
  }
  res.sendStatus(204);
}
