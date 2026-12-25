// Builds the site into _site/.
import { cp, rm } from "node:fs/promises";

const out = "_site";
await rm(out, { recursive: true, force: true });
// The editor puts this file inside each export, so it stays readable.
const embed = await Bun.build({
  entrypoints: ["src/eyes/embed.ts"],
  outdir: out,
  format: "iife",
  target: "browser",
});
const site = await Bun.build({
  entrypoints: ["src/index.html"],
  outdir: out,
  minify: true,
  target: "browser",
});
if (!embed.success || !site.success) throw new Error("The build failed.");
const script = await Bun.file(`${out}/embed.js`).text();
if (/<\/script|<!--/i.test(script)) {
  throw new Error("embed.js holds text that would end its <script> early.");
}
await cp("src/_headers", `${out}/_headers`);
