import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import assert from "node:assert/strict";
const version = readFileSync("VERSION", "utf8").trim();
const base = "/LifeCost/",
  read = (p) => readFileSync("dist/" + p),
  write = (p, value) => writeFileSync("dist/" + p, value);
if (!process.argv.includes("--verify")) {
  write(
    "manifest.webmanifest",
    JSON.stringify({
      name: "LifeCost",
      short_name: "LifeCost",
      version,
      start_url: base,
      scope: base,
      display: "standalone",
      theme_color: "#163c60",
      background_color: "#f5f7fa",
      icons: [192, 512].map((n) => ({
        src: "icon-" + n + ".png",
        sizes: n + "x" + n,
        type: "image/png",
      })),
    }),
  );
  write(
    "index.html",
    read("index.html")
      .toString()
      .replace(
        "</head>",
        '<meta name="version" content="' +
          version +
          '"><link rel="manifest" href="' +
          base +
          'manifest.webmanifest"></head>',
      ),
  );
}
const html = read("index.html").toString(),
  manifest = JSON.parse(read("manifest.webmanifest"));
assert.equal(manifest.version, version);
assert.equal(manifest.scope, base);
assert(html.includes('name="version" content="' + version + '"'));
const files = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => (f.parentPath + "/" + f.name).slice(5))
  .filter((f) => f !== "sw.js")
  .sort();
const inventory = {};
let js = 0,
  css = 0,
  raw = 0,
  gzip = 0;
for (const path of files) {
  const bytes = read(path),
    size = gzipSync(bytes).length;
  inventory[path] = createHash("sha256").update(bytes).digest("hex");
  assert(!/gallery/i.test(path) && !bytes.includes("Component Gallery"));
  if (path.endsWith(".js")) {
    js += size;
    assert(bytes.includes(version));
  }
  if (path.endsWith(".css")) css += size;
  raw += bytes.length;
  gzip += size;
}
for (const [, path] of html.matchAll(/(?:src|href)="([^"]+)"/g))
  assert(path.startsWith(base) && inventory[path.slice(base.length)], path);
for (const icon of manifest.icons) assert(inventory[icon.src]);
assert(js > 0 && js <= 150 * 1024 && css > 0);
const worker =
  "const VERSION=" +
  JSON.stringify(version) +
  ",inventory=" +
  JSON.stringify(inventory) +
  ";\n" +
  readFileSync("scripts/worker.js", "utf8");
if (!process.argv.includes("--verify")) write("sw.js", worker);
assert.equal(read("sw.js").toString(), worker);
console.log({ version, assets: files.length, js, css, raw, gzip });
