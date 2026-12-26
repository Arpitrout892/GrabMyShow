import dns from "node:dns";

// Optional process-local override for networks where Node cannot resolve Atlas SRV records.
export function configureMongoDns(uri, servers) {
  if (uri?.startsWith("mongodb+srv://") && servers?.trim()) {
    dns.setServers(servers.split(",").map(server => server.trim()));
  }
}
