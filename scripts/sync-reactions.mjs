import fs from "node:fs";
import path from "node:path";

const { GITHUB_TOKEN, GITHUB_REPOSITORY } = process.env;
const headers = {
  Accept: "application/vnd.github+json",
  ...(GITHUB_TOKEN ? { Authorization: `Bearer ${GITHUB_TOKEN}` } : {}),
};

async function walk(dir) {
  const files = [];
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else if (entry.name.endsWith(".json")) files.push(full);
  }
  return files;
}

async function main() {
  const files = await walk("reviews");
  for (const file of files) {
    const data = JSON.parse(fs.readFileSync(file, "utf8"));
    const [owner] = data.repo.split("/");
    let changed = false;

    for (const rev of data.reviews || []) {
      const issueNum = rev.id?.replace("issue-", "");
      if (!issueNum || !GITHUB_REPOSITORY) continue;

      const issueRes = await fetch(`https://api.github.com/repos/${GITHUB_REPOSITORY}/issues/${issueNum}`, { headers });
      if (issueRes.ok) {
        const issue = await issueRes.json();
        const helpful = issue.reactions?.["+1"] || 0;
        if (rev.helpfulCount !== helpful) {
          rev.helpfulCount = helpful;
          changed = true;
        }
      }

      const commRes = await fetch(`https://api.github.com/repos/${GITHUB_REPOSITORY}/issues/${issueNum}/comments`, { headers });
      if (commRes.ok) {
        const comments = await commRes.json();
        const ownerReply = comments.find((c) => c.user?.login?.toLowerCase() === owner.toLowerCase());
        if (ownerReply && rev.maintainerReply?.body !== ownerReply.body) {
          rev.maintainerReply = { author: ownerReply.user.login, body: ownerReply.body, updatedAt: ownerReply.updated_at };
          changed = true;
        }
      }
    }

    if (changed) {
      fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
    }
  }
}

main();
