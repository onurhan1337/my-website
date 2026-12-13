/*
  After `next build`: put each page's Markdown twin next to the page, so
  /blog/kevi-app.md sits beside /blog/kevi-app. Next can't emit a dynamic
  route with a file extension, so the twins are built under /md/ and copied.
*/
import { cp, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const out = fileURLToPath(new URL("../out/", import.meta.url));
const md = join(out, "md");

try {
  await stat(md);
} catch {
  console.error("agent-files: out/md not found, skipping");
  process.exit(0);
}

await cp(md, out, { recursive: true, force: true });
console.log("agent-files: Markdown twins copied next to their pages");
