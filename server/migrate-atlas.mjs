// Run from server/ with the local backend idle. Copies only GrabMyShow data.
// Never prints connection strings, replaces records, drops data or runs the seed script.
import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { parseEnv, isDeepStrictEqual } from "node:util";
import mongoose from "mongoose";
import { configureMongoDns } from "./config/mongoDns.js";

const { MongoClient } = mongoose.mongo;
const env = readFileSync(".env", "utf8");
const { MONGODB_URI: source, ATLAS_URI: target } = parseEnv(env);
const options = { serverSelectionTimeoutMS: 12000, connectTimeoutMS: 10000 };
const clients = [];
let stage = "checking configuration";
const stop = message => { throw Object.assign(new Error(), { reason: message }); };
const snapshot = collection => collection.find().sort({ _id: 1 }).toArray();

try {
  if (source !== "mongodb://127.0.0.1:27019/grabmyshow") stop("Expected the original local database.");
  if (!target || !target.startsWith("mongodb+srv://") || /[<>]/.test(target)) {
    stop("Set ATLAS_URI in server/.env and fill in the database credentials.");
  }
  const url = new URL(target);
  if (!url.hostname.endsWith(".mongodb.net") || !url.username || !url.password ||
      /tlsinsecure|tlsallowinvalid|tls=false|ssl=false/i.test(url.search)) stop("Check the Atlas Drivers URI.");
  if (!["", "/", "/grabmyshow"].includes(url.pathname)) stop("Expected a blank database name or grabmyshow.");
  url.pathname = "/grabmyshow";
  const uri = url.toString();
  const local = new MongoClient(source, options);
  const atlas = new MongoClient(uri, options);
  clients.push(local, atlas);
  stage = "connecting to local MongoDB";
  await local.connect();
  const from = local.db("grabmyshow");
  const names = (await from.listCollections().toArray()).map(c => c.name);
  if (!["users", "theatres", "shows", "bookings"].every(n => names.includes(n))) stop("Incomplete local database.");
  if (names.some(n => !["users", "theatres", "shows", "bookings", "contacts"].includes(n))) stop("Unexpected local collection. Review before copying.");
  stage = "connecting to Atlas";
  configureMongoDns(uri, parseEnv(env).MONGO_DNS_SERVERS);
  await atlas.connect();
  const to = atlas.db("grabmyshow");
  await to.command({ ping: 1 });
  stage = "checking target";
  const existing = (await to.listCollections().toArray()).map(c => c.name);
  if (existing.some(n => !names.includes(n))) stop("Unexpected Atlas collection. Review before copying.");
  const plans = [];
  for (const name of names) {
    const src = from.collection(name), dest = to.collection(name);
    const docs = await snapshot(src);
    const indexes = (await src.indexes()).filter(i => i.name !== "_id_").map(i => {
      const { key, name, unique, partialFilterExpression } = i;
      return { key, name, ...(unique && { unique }), ...(partialFilterExpression && { partialFilterExpression }) };
    });
    const saved = existing.includes(name) ? await snapshot(dest) : [];
    const byId = new Map(docs.map(doc => [String(doc._id), doc]));
    if (saved.some(doc => !isDeepStrictEqual(byId.get(String(doc._id)), doc))) {
      stop("Atlas contains different data. Nothing overwritten.");
    }
    const present = new Set(saved.map(doc => String(doc._id)));
    plans.push({ name, src, dest, docs, indexes, missing: docs.filter(doc => !present.has(String(doc._id))) });
  }
  if (!process.argv.includes("--apply")) {
    console.log("Preflight passed. No writes.");
  } else {
    for (const { name, dest, indexes, missing } of plans) {
      stage = "copying " + name;
      if (!existing.includes(name)) await to.createCollection(name);
      if (indexes.length) await dest.createIndexes(indexes);
      if (missing.length) await dest.insertMany(missing);
    }
    for (const { name, src, dest, docs, indexes } of plans) {
      stage = "verifying " + name;
      const actual = await dest.indexes();
      if (!indexes.every(index => actual.some(i => i.name === index.name &&
        isDeepStrictEqual(index.key, i.key) && !!index.unique === !!i.unique &&
        isDeepStrictEqual(index.partialFilterExpression, i.partialFilterExpression)))) stop("Index mismatch.");
      if (!isDeepStrictEqual(docs, await snapshot(dest)) || !isDeepStrictEqual(docs, await snapshot(src))) stop("Document mismatch. Backend unchanged.");
      console.log(name, docs.length, "verified");
    }
    stage = "updating local configuration";
    if (env !== readFileSync(".env", "utf8")) stop("Configuration changed during migration.");
    const updated = env.replace(/^MONGODB_URI=.*$/m, () => "MONGODB_URI=" + uri)
      .replace(/^ATLAS_URI=.*$/m, () => "LOCAL_MONGODB_URI=" + source);
    if (parseEnv(updated).MONGODB_URI !== uri) stop("Could not update configuration.");
    writeFileSync(".env.local", updated, { flag: "wx", mode: 0o600 });
    renameSync(".env.local", ".env");
    console.log("Atlas verified. Restart the backend.");
  }
} catch (error) {
  console.error(stage, error.reason || error.name, error.code || "");
  process.exitCode = 1;
} finally {
  await Promise.all(clients.map(client => client.close()));
}
