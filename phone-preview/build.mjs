import { cp, readFile, writeFile } from "node:fs/promises";

const site = new URL("./site/", import.meta.url);
const output = new URL("./dist/", import.meta.url);
const version = process.env.CF_PAGES_COMMIT_SHA ?? "local";

if (!/^[\w.-]+$/.test(version)) {
  throw new Error("Invalid preview version.");
}

await cp(site, output, { recursive: true });
const index = new URL("index.html", output);
const template = await readFile(index, "utf8");
await writeFile(index, template.replace("__PREVIEW_BUILD__", version));
await writeFile(new URL("version.json", output), JSON.stringify({ version }) + "\n");
