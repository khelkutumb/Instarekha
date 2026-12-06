/* eslint-disable @typescript-eslint/no-require-imports */
/* global require, __dirname, process, console, Buffer */
const fs = require("node:fs");
const path = require("node:path");

const sourceDir = path.join(__dirname, "brand-icons");
const outputDir = path.resolve(process.cwd(), "dist");

if (!fs.existsSync(outputDir)) {
  throw new Error("Build output directory does not exist: " + outputDir);
}

if (!fs.existsSync(sourceDir)) {
  console.log("No generated brand PNG sources for this site; existing PNG assets are retained.");
  process.exit(0);
}

let written = 0;
for (const sourceName of fs.readdirSync(sourceDir).filter((name) => name.endsWith(".b64"))) {
  const outputName = sourceName.slice(0, -4);
  const encoded = fs.readFileSync(path.join(sourceDir, sourceName), "utf8").replace(/\s+/g, "");
  const image = Buffer.from(encoded, "base64");
  const signature = image.subarray(0, 8).toString("hex");
  if (signature !== "89504e470d0a1a0a") {
    throw new Error("Invalid PNG source: " + sourceName);
  }
  fs.writeFileSync(path.join(outputDir, outputName), image);
  written += 1;
}
console.log("Generated " + written + " Google-compatible PNG brand icon(s).");
