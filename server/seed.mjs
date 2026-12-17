import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadSourceData } from "./data.mjs";
import { openDatabase, seedDatabase } from "./db.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export async function ensureSeeded(db, rootDir = root) {
  const count = db.prepare("SELECT COUNT(*) AS count FROM works").get().count;
  if (count > 0) return false;
  const data = await loadSourceData(rootDir);
  seedDatabase(db, data);
  return true;
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}` || process.argv[1]?.endsWith("seed.mjs")) {
  const dbPath = process.env.OLSC_DB || path.join(root, "data", "olsc.db");
  const db = openDatabase(dbPath);
  const data = await loadSourceData(root);
  seedDatabase(db, data);
  const works = db.prepare("SELECT COUNT(*) AS count FROM works").get().count;
  const collections = db.prepare("SELECT COUNT(*) AS count FROM collections").get().count;
  console.log(`Seeded ${works} works and ${collections} collections into ${dbPath}`);
  db.close();
}
