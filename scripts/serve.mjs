// Exercise both Pages prefixes against a single production build.
import { createServer } from "node:http";
import { readFileSync, readdirSync } from "node:fs";
const mime = {
  html: "text/html",
  css: "text/css",
  js: "text/javascript",
  svg: "image/svg+xml",
  png: "image/png",
  webp: "image/webp",
  webmanifest: "application/manifest+json",
};
const files = new Set(readdirSync("dist", { recursive: true }));
createServer((req, res) => {
  const name =
    req.url.replace(/^\/Dragongilt\/(pr\/\d+\/)?/, "") || "index.html";
  if (!files.has(name) || name === "assets" || name === "licenses") {
    res.writeHead(404);
    return res.end();
  }
  res.setHeader(
    "Content-Type",
    mime[name.split(".").pop()] || "application/octet-stream",
  );
  res.end(readFileSync("dist/" + name));
}).listen(4179, "127.0.0.1");
