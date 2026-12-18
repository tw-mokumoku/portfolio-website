// Copy the browser games from their own repos into public/<id>/ so they ship as static files.
// Run after a game changes:  node scripts/sync-games.mjs   (game repos are siblings of this repo)
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GAMES = ["kageeshi", "bokushu"];
const PARTS = ["css", "js", "assets/img"];

for (const id of GAMES) {
  const src = path.resolve(root, "..", id);
  const out = path.join(root, "public", id);
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  for (const p of PARTS) await cp(path.join(src, p), path.join(out, p), { recursive: true, force: true }).catch((e) => {
    if (e.code !== "ENOENT") throw e;
  });
  // Served at /<id> (no trailing slash), so pin relative URLs to the folder.
  const html = await readFile(path.join(src, "index.html"), "utf8");
  await writeFile(path.join(out, "index.html"), html.replace(/<head>/i, `<head>\n<base href="/${id}/">`));
  console.log(`synced ${id}`);
}
