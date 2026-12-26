import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

if (process.env.VERCEL === "1") {
  const api = new URL(process.env.VITE_API_URL || "http://localhost");
  if (api.protocol !== "https:" || api.pathname !== "/" || api.search || api.hash ||
      api.username || api.password || !process.env.VITE_CLERK_PUBLISHABLE_KEY?.startsWith("pk_")) {
    throw new Error("Set VITE_API_URL to the HTTPS Render origin and VITE_CLERK_PUBLISHABLE_KEY in Vercel.");
  }
}

export default defineConfig({
  envPrefix: ["VITE_API_URL", "VITE_CLERK_PUBLISHABLE_KEY"],
  plugins: [
    react(),
    tailwindcss(),
  ],
});
