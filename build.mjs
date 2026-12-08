import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.dirname(fileURLToPath(import.meta.url));
const order = [
  "src/core.js",
  "src/panel.js",
  "src/clean.js",
  "src/revenue.js",
  "src/play.js",
  "src/danmaku.js",
  "src/windows.js",
  "src/interact.js",
  "src/games.js",
  "src/bet.js",
  "src/tasks.js",
  "src/about.js",
  "src/main.js"
];

const meta = fs.readFileSync(path.join(root, "src/meta.js"), "utf8").trim();
const version = (meta.match(/@version\s+(\S+)/) || [, "1.0.0"])[1];
const css = fs.readFileSync(path.join(root, "src/ui/theme.css"), "utf8");
const mpegts = fs.readFileSync(path.join(root, "vendor/mpegts.min.js"), "utf8").replace(/\n?\/\/# sourceMappingURL=\S+\s*$/, "");
const gameRoot = path.join(root, "vendor/games");
const gameFiles = {
  "baby-knight": path.join(gameRoot, "baby-knight.user.js"),
  "big-watermelon": path.join(gameRoot, "big-watermelon.user.js"),
  "feiyuniang": path.join(gameRoot, "feiyuniang.user.js")
};
const games = {};
Object.keys(gameFiles).forEach((id) => {
  const source = fs.readFileSync(gameFiles[id], "utf8");
  games[id] = source.replace(/^\/\/ ==UserScript==[\s\S]*?\/\/ ==\/UserScript==\s*/, "");
});
const body = order.map((file) => fs.readFileSync(path.join(root, file), "utf8")).join("\n");
const out = meta
  + "\nconst DYPRO_VERSION = " + JSON.stringify(version) + ";"
  + "\nconst DYPRO_CSS = " + JSON.stringify(css) + ";"
  + "\nconst DYPRO_MPEGTS = " + JSON.stringify(mpegts) + ";"
  + "\nconst DYPRO_GAMES = " + JSON.stringify(games) + ";\n"
  + body;
const distDir = path.join(root, "dist");
fs.mkdirSync(distDir, { recursive: true });
const outPath = path.join(distDir, "douyupro.user.js");
fs.writeFileSync(outPath, out);

const siteDir = path.join(root, "site");
if (fs.existsSync(siteDir)) {
  const author = (meta.match(/@author\s+(\S+)/) || [, "ZUOAJ"])[1];
  const bytes = Buffer.byteLength(out, "utf8");
  const sizeText = Math.round(bytes / 1024) + " KB";
  const hash = crypto.createHash("sha256").update(out, "utf8").digest("hex").slice(0, 8);
  const html = fs.readFileSync(path.join(siteDir, "index.html"), "utf8")
    .replace(/<!--VERSION-->[\s\S]*?<!--\/VERSION-->/g, version)
    .replace(/<!--AUTHOR-->[\s\S]*?<!--\/AUTHOR-->/g, author)
    .replace(/<!--SIZE-->[\s\S]*?<!--\/SIZE-->/g, sizeText)
    .replace(/<!--HASH-->[\s\S]*?<!--\/HASH-->/g, hash);
  fs.writeFileSync(path.join(distDir, "index.html"), html);
  for (const asset of ["style.css", "app.js", "_headers", "logo.svg"]) {
    const srcPath = path.join(siteDir, asset);
    if (fs.existsSync(srcPath)) fs.copyFileSync(srcPath, path.join(distDir, asset));
  }
  console.log("dist/index.html", version, sizeText, "sha256:" + hash);
}

console.log("dist/douyupro.user.js", out.length);
