import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  clerkId: { type: String, required: true, unique: true },
  firstName: String,
  lastName: String,
  imageUrl: String,
  email: { type: String, trim: true, lowercase: true },
  profileVerified: { type: Boolean, default: false },
  authProviders: [String],
  role: { type: String, enum: ["user", "admin"], default: "user" },
  wishlist: [{ _id: false, movieId: Number, title: String, poster: String }],
}, { timestamps: true });

// A display email supplied by a browser must never reserve another user's identity.
userSchema.index({ email: 1, profileVerified: 1 }, {
  unique: true, partialFilterExpression: { profileVerified: true, email: { $type: "string" } },
});
export default mongoose.model("User", userSchema);
