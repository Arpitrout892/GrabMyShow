import "dotenv/config";
import mongoose from "mongoose";
import User from "./models/User.js";

const [id, role] = process.argv.slice(2);
if (!/^user_[a-zA-Z0-9]+$/.test(id) || !["admin", "user"].includes(role)) {
  throw new Error("Usage: node set-role.js <Clerk user ID> <admin|user>");
}
await mongoose.connect(process.env.MONGODB_URI);
try {
  const result = await User.updateOne({ clerkId: id }, { $set: { role } });
  if (!result.matchedCount) throw new Error("Account not found. Sign in to GrabMyShow first.");
  console.log("Role updated. Refresh GrabMyShow.");
} finally {
  await mongoose.disconnect();
}
