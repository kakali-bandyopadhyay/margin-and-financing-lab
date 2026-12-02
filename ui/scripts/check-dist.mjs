import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const dist = path.join(root, "dist");
const publicData = path.join(root, "public", "data");
const resultsUrl = "https://github.com/kakali-bandyopadhyay/margin-and-financing-lab/blob/main/RESULTS.md";
const modelUrl = "https://github.com/kakali-bandyopadhyay/margin-and-financing-lab/blob/main/docs/MODEL_DOC.md";
const caseStudyUrl = "/case-studies/margin-and-financing-lab.html";
const portfolioUrl = "/?track=quant";
const faviconTags = [
  '<link rel="icon" href="/assets/favicon-32x32.png" sizes="32x32">',
  '<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">',
];

function fail(message) {
  console.error(`dist check failed: ${message}`);
  process.exitCode = 1;
}

async function filesUnder(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await filesUnder(fullPath));
    else if (entry.isFile()) files.push(fullPath);
  }
  return files;
}

try {
  const indexPath = path.join(dist, "index.html");
  const html = await readFile(indexPath, "utf8");
  for (const tag of faviconTags) {
    if (!html.includes(tag)) fail(`dist/index.html is missing exact favicon tag: ${tag}`);
  }

  const faviconHrefs = new Set([
    "/assets/favicon-32x32.png",
    "/assets/apple-touch-icon.png",
  ]);
  const assetAttrs = [...html.matchAll(/\b(src|href)="([^"]+)"/g)];
  for (const [, attribute, value] of assetAttrs) {
    if (attribute === "href" && faviconHrefs.has(value)) continue;
    if (!value.startsWith("./")) {
      fail(`dist/index.html ${attribute} must be relative (./…): ${value}`);
      continue;
    }
    const cleanValue = decodeURIComponent(value.split(/[?#]/, 1)[0]);
    const target = path.resolve(path.dirname(indexPath), cleanValue);
    if (target !== dist && !target.startsWith(`${dist}${path.sep}`)) {
      fail(`dist/index.html asset escapes dist/: ${value}`);
    } else {
      try {
        if (!(await stat(target)).isFile()) fail(`dist asset is not a file: ${value}`);
      } catch {
        fail(`dist asset does not exist: ${value}`);
      }
    }
  }

  const distDataDir = path.join(dist, "data");
  const sourceNames = (await readdir(publicData)).sort();
  const distNames = (await readdir(distDataDir)).sort();
  if (JSON.stringify(distNames) !== JSON.stringify(sourceNames)) {
    fail(`dist/data filenames differ from public/data (expected ${sourceNames.length}, found ${distNames.length})`);
  }
  for (const name of sourceNames) {
    const [source, built] = await Promise.all([
      readFile(path.join(publicData, name)),
      readFile(path.join(distDataDir, name)).catch(() => null),
    ]);
    if (!built || !source.equals(built)) fail(`dist/data/${name} differs from public/data/${name}`);
  }

  const allFiles = await filesUnder(dist);
  for (const file of allFiles) {
    if (file.toLowerCase().endsWith(".map")) fail(`source map is present: ${path.relative(dist, file)}`);
  }

  const jsFiles = allFiles.filter((file) => file.endsWith(".js"));
  const bundleText = (await Promise.all(jsFiles.map((file) => readFile(file, "utf8")))).join("\n");
  for (const url of [resultsUrl, modelUrl, caseStudyUrl, portfolioUrl]) {
    if (!bundleText.includes(url)) fail(`JavaScript bundle is missing footer URL: ${url}`);
  }

  const cssFiles = allFiles.filter((file) => file.endsWith(".css"));
  const cssText = (await Promise.all(cssFiles.map((file) => readFile(file, "utf8")))).join("\n");
  for (const color of ["#0a2e44", "#0f4c6e", "#1a6f9a"]) {
    if (!cssText.includes(color)) fail(`built CSS is missing hero gradient color: ${color}`);
  }

  for (const file of allFiles) {
    const content = await readFile(file);
    const text = content.toString("utf8").toLowerCase();
    if (/sk-[a-z0-9_-]{20,}/i.test(text)) fail(`${path.relative(dist, file)} contains a secret-key-shaped sk- token`);
    if (text.includes("api_key")) fail(`${path.relative(dist, file)} contains api_key`);
    if (text.includes(".env")) fail(`${path.relative(dist, file)} contains .env`);
    if (text.includes("803.36")) fail(`${path.relative(dist, file)} contains 803.36`);
    if (/\bvalidated\b/.test(text.replace(/\bnot validated\b/g, ""))) {
      fail(`${path.relative(dist, file)} contains validated outside the phrase not validated`);
    }
  }

  const calibStatusPath = path.join(distDataDir, "calib_status.json");
  const rows = JSON.parse(await readFile(calibStatusPath, "utf8"));
  const expectedKeys = [
    "status",
    "slack_capacity_usd",
    "slack_counterparty_usd",
    "slack_borrow_usd",
    "total_slack_usd",
  ].sort();
  if (!Array.isArray(rows) || rows.some((row) => JSON.stringify(Object.keys(row).sort()) !== JSON.stringify(expectedKeys))) {
    fail("dist/data/calib_status.json rows must have exactly the five allowlisted keys");
  }
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
}

if (process.exitCode) process.exit(process.exitCode);
console.log("dist check passed");
