import express from "express";
import Contact from "../models/Contact.js";

const router = express.Router();
const limits = new Map();
const minute = 60000;
setInterval(() => {
  for (const [ip, entry] of limits) if (entry.until <= Date.now()) limits.delete(ip);
}, minute).unref();

router.post("/", async (req, res) => {
  const fields = {};
  for (const key of ["name", "email", "subject", "message"]) {
    const value = req.body?.[key];
    if (typeof value !== "string" || !value.trim() ||
        value.length > Contact.schema.path(key).options.maxlength) return res.sendStatus(400);
    fields[key] = value.trim();
  }
  if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(fields.email)) return res.sendStatus(400);
  const now = Date.now();
  let entry = limits.get(req.ip);
  if (!entry || entry.until <= now) {
    entry = { count: 0, until: now + minute };
    limits.set(req.ip, entry);
  }
  if (++entry.count > 5) return res.sendStatus(429);
  await Contact.create(fields);
  res.status(201).json({ received: true });
});

export default router;
