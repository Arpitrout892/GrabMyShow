export function clientOrigin() {
  const configured = new URL(process.env.CLIENT_URL || "http://localhost:5173");
  // Older Render deployments can retain the initial placeholder during Blueprint sync.
  const url = process.env.NODE_ENV === "production" && configured.origin === "https://pending.invalid"
    ? new URL("https://grabmyshow-self.vercel.app")
    : configured;
  if (url.pathname !== "/" || url.search || url.hash || url.username || url.password ||
      (process.env.NODE_ENV === "production" && url.protocol !== "https:")) {
    throw new Error("Set CLIENT_URL to the frontend origin without a path. Production requires HTTPS.");
  }
  return url.origin;
}
