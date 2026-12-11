import fs from "node:fs";
import path from "node:path";

const { GITHUB_TOKEN, ISSUE_NUMBER, ISSUE_USER, ISSUE_BODY, GITHUB_OUTPUT } = process.env;

function setOutput(key, value) {
  if (GITHUB_OUTPUT) {
    fs.appendFileSync(GITHUB_OUTPUT, `${key}=${value}\n`);
  }
}

function fail(reason) {
  setOutput("valid", "false");
  setOutput("error", reason);
  console.error("Validation failed:", reason);
  process.exit(0);
}

function parseIssueBody(body) {
  const sections = {};
  const parts = body.split(/^### /m).slice(1);
  for (const part of parts) {
    const [heading, ...rest] = part.split("\n");
    sections[heading.trim()] = rest.join("\n").trim();
  }
  return sections;
}

async function checkAccountAge(username) {
  const res = await fetch(`https://api.github.com/users/${username}`, {
    headers: GITHUB_TOKEN ? { Authorization: `Bearer ${GITHUB_TOKEN}` } : {},
  });
  if (!res.ok) return true; // skip if rate-limited
  const user = await res.json();
  const created = new Date(user.created_at).getTime();
  const ageDays = (Date.now() - created) / (1000 * 60 * 60 * 24);
  return ageDays >= 14;
}

async function checkContributor(repo, username) {
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/commits?author=${username}&per_page=1`, {
      headers: GITHUB_TOKEN ? { Authorization: `Bearer ${GITHUB_TOKEN}` } : {},
    });
    if (!res.ok) return false;
    const commits = await res.json();
    return Array.isArray(commits) && commits.length > 0;
  } catch {
    return false;
  }
}

async function main() {
  if (!ISSUE_BODY || !ISSUE_USER) fail("Missing issue metadata.");

  const isOldEnough = await checkAccountAge(ISSUE_USER);
  if (!isOldEnough) {
    fail("GitHub account must be at least 14 days old to submit reviews.");
  }

  const sections = parseIssueBody(ISSUE_BODY);
  let repo = (sections["Repository (owner/repo)"] || "").trim();
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) {
    fail("Invalid repository format. Expected owner/repo.");
  }

  // Normalize owner/repo casing & verify repo exists on GitHub
  try {
    const repoRes = await fetch(`https://api.github.com/repos/${repo}`, {
      headers: GITHUB_TOKEN ? { Authorization: `Bearer ${GITHUB_TOKEN}` } : {},
    });
    if (repoRes.status === 404) {
      fail(`Repository "${repo}" was not found on GitHub.`);
    }
    if (repoRes.ok) {
      const repoJson = await repoRes.json();
      if (repoJson.full_name) repo = repoJson.full_name;
    }
  } catch {}

  const rating = Number.parseInt(sections["Rating (1-5)"], 10);
  if (Number.isNaN(rating) || rating < 1 || rating > 5) {
    fail("Rating must be between 1 and 5.");
  }

  const versionRaw = sections["App / Release Version (optional)"] || "";
  const version = versionRaw === "_No response_" ? "" : versionRaw.trim();

  const tagsRaw = sections["Quick Tags"] || "";
  const tags = tagsRaw
    .split("\n")
    .filter((line) => line.trim().startsWith("- [X]") || line.trim().startsWith("- [x]"))
    .map((line) => line.replace(/^- \[[xX]\]\s*/, "").trim());

  const title = (sections["Review Title"] || "").trim();
  const body = (sections["Review Details"] || "").trim();
  if (!title || !body || title === "_No response_" || body === "_No response_") {
    fail("Review title and details are required.");
  }

  const [owner, name] = repo.split("/");
  const reviewFile = path.join("reviews", owner, `${name}.json`);
  fs.mkdirSync(path.dirname(reviewFile), { recursive: true });

  let data = { repo, averageRating: 0, reviewCount: 0, reviews: [] };
  if (fs.existsSync(reviewFile)) {
    data = JSON.parse(fs.readFileSync(reviewFile, "utf8"));
  }

  const now = new Date().toISOString();
  const existingIdx = data.reviews.findIndex((r) => r.author.toLowerCase() === ISSUE_USER.toLowerCase());
  if (existingIdx >= 0) {
    fail(`@${ISSUE_USER} has already reviewed ${repo}. Multiple reviews for the same app are not allowed.`);
  }

  const platformRaw = sections["Platform"] || "";
  const platform = platformRaw === "_No response_" ? "" : platformRaw.trim();
  const recommendRaw = sections["Would you recommend this?"] || "";
  const recommended = recommendRaw === "Yes" ? true : recommendRaw === "No" ? false : undefined;

  const isContributor = await checkContributor(repo, ISSUE_USER);
  const entry = {
    id: `issue-${ISSUE_NUMBER}`,
    author: ISSUE_USER,
    contributor: isContributor || undefined,
    rating,
    platform: platform || undefined,
    recommended,
    version: version || undefined,
    tags,
    title,
    body,
    createdAt: now,
  };

  data.reviews.push(entry);

  const sum = data.reviews.reduce((acc, r) => acc + r.rating, 0);
  data.reviewCount = data.reviews.length;
  data.averageRating = Number((sum / data.reviewCount).toFixed(2));

  fs.writeFileSync(reviewFile, JSON.stringify(data, null, 2) + "\n");

  // Write GitRate UI-inspired Shields.io endpoint badge
  const badgeFile = path.join("badges", owner, `${name}.json`);
  fs.mkdirSync(path.dirname(badgeFile), { recursive: true });
  fs.writeFileSync(
    badgeFile,
    JSON.stringify({
      schemaVersion: 1,
      label: "gitrate",
      message: `★ ${data.averageRating}/5 (${data.reviewCount})`,
      labelColor: "0A0B0D",
      color: "D4FF3A",
      style: "flat-square",
    }) + "\n"
  );

  // Rebuild index.json
  const index = fs.existsSync("index.json")
    ? JSON.parse(fs.readFileSync("index.json", "utf8"))
    : { repos: [] };

  const idxEntry = {
    repo,
    averageRating: data.averageRating,
    reviewCount: data.reviewCount,
    updatedAt: now,
  };
  const pos = index.repos.findIndex((r) => r.repo === repo);
  if (pos >= 0) {
    index.repos[pos] = idxEntry;
  } else {
    index.repos.push(idxEntry);
  }
  index.repos.sort((a, b) => b.averageRating - a.averageRating || b.reviewCount - a.reviewCount);
  fs.writeFileSync("index.json", JSON.stringify(index, null, 2) + "\n");
  fs.writeFileSync("index-top.json", JSON.stringify({ repos: index.repos.slice(0, 100) }, null, 2) + "\n");

  // Generate RSS feed.xml
  const feedItems = index.repos.slice(0, 20).map((r) => `
    <item>
      <title>${r.repo} — ★ ${r.averageRating}/5 (${r.reviewCount} reviews)</title>
      <link>https://gitrate.pages.dev/?repo=${r.repo}</link>
      <guid>https://gitrate.pages.dev/?repo=${r.repo}#${r.updatedAt}</guid>
      <pubDate>${new Date(r.updatedAt).toUTCString()}</pubDate>
    </item>`).join("");
  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet type="text/xsl" href="https://gitrate.pages.dev/rss.xsl"?>
<rss version="2.0">
  <channel>
    <title>GitRate — Latest FOSS Reviews</title>
    <link>https://gitrate.pages.dev/</link>
    <description>Community-driven 1-5 star ratings for GitHub and F-Droid apps.</description>${feedItems}
  </channel>
</rss>\n`;
  fs.writeFileSync("feed.xml", rss);

  setOutput("valid", "true");
  setOutput("repo", repo);
  setOutput("rating", String(rating));
}

main();
