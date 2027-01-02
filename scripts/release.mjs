import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import assert from "node:assert/strict";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
const version = readFileSync("VERSION", "utf8").trim();
const base = "/LifeCost/",
  read = (p) => readFileSync("dist/" + p),
  write = (p, value) => writeFileSync("dist/" + p, value);
// Installers without SVG support get build artifacts only. Re-render on
// verification so a stale but correctly sized icon cannot enter the cache.
const vector = read("icon.svg");
assert.deepEqual(vector, readFileSync("public/icon.svg"));
assert(
  !/<(?:image|script|foreignObject)\b|href=|url\(/i.test(vector.toString()),
);
await initWasm(
  readFileSync(new URL(import.meta.resolve("@resvg/resvg-wasm/index_bg.wasm"))),
);
const icons = [{ src: "icon.svg", sizes: "any", type: "image/svg+xml" }];
for (const n of [192, 512]) {
  const src = "icon-" + n + ".png";
  const rendered = new Resvg(vector, {
    fitTo: { mode: "width", value: n },
  }).render();
  // Require transparent negative space as well as a transparent perimeter.
  const pixels = rendered.pixels;
  for (const [x, y] of [
    [0, 0],
    [63, 63],
    [24, 26],
    [35, 44],
  ]) {
    assert.equal(pixels[(n * ((n * y) / 64) + (n * x) / 64) * 4 + 3], 0);
  }
  const png = Buffer.from(rendered.asPng());
  assert.equal(png.readUInt32BE(16), n);
  assert.equal(png.readUInt32BE(20), n);
  if (!process.argv.includes("--verify")) write(src, png);
  assert.deepEqual(read(src), png);
  icons.push({ src, sizes: n + "x" + n, type: "image/png" });
}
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
      icons,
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
          'manifest.webmanifest"><link rel="apple-touch-icon" href="' +
          base +
          'icon-192.png"></head>',
      ),
  );
}
const html = read("index.html").toString(),
  manifest = JSON.parse(read("manifest.webmanifest"));
assert.equal(manifest.version, version);
assert.equal(manifest.scope, base);
assert.deepEqual(manifest.icons, icons);
assert(html.includes('rel="apple-touch-icon" href="' + base + 'icon-192.png"'));
assert(
  html.includes(
    'rel="icon" type="image/svg+xml" sizes="any" href="' + base + 'icon.svg"',
  ),
);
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
