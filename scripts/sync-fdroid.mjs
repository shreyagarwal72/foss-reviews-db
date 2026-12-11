import fs from "node:fs";

async function main() {
  const res = await fetch("https://f-droid.org/repo/index-v2.json");
  if (!res.ok) throw new Error(`F-Droid index fetch failed: ${res.status}`);
  const data = await res.json();
  const packages = data.packages || {};

  const apps = [];
  for (const [pkgId, pkg] of Object.entries(packages)) {
    const meta = pkg.metadata || {};
    const sourceCode = meta.sourceCode || "";
    const match = sourceCode.match(/github\.com\/([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)/i);
    if (!match) continue;

    const repo = match[1].replace(/\.git$/, "");
    const name = meta.name?.["en-US"] || Object.values(meta.name || {})[0] || pkgId;
    const summary = meta.summary?.["en-US"] || Object.values(meta.summary || {})[0] || "";
    apps.push({ pkgId, name, summary, repo });
  }

  fs.writeFileSync("catalog.json", JSON.stringify({ updatedAt: new Date().toISOString(), count: apps.length, apps }, null, 2) + "\n");
  console.log(`Synced ${apps.length} GitHub-hosted F-Droid apps.`);
}

main();
