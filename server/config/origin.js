export function clientOrigin() {
  const url = new URL(process.env.CLIENT_URL || "http://localhost:5173");
  if (url.pathname !== "/" || url.search || url.hash || url.username || url.password ||
      (process.env.NODE_ENV === "production" && url.protocol !== "https:")) {
    throw new Error("Set CLIENT_URL to the frontend origin without a path. Production requires HTTPS.");
  }
  return url.origin;
}
