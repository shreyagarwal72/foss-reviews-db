import fs from "node:fs";

const { TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID } = process.env;

async function main() {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
    console.log("Telegram secrets not configured; skipping.");
    return;
  }
  const index = fs.existsSync("index.json")
    ? JSON.parse(fs.readFileSync("index.json", "utf8"))
    : { repos: [] };

  const top = (index.repos || []).slice(0, 5);
  if (!top.length) {
    console.log("No repos in index.json yet.");
    return;
  }

  const lines = top.map((r, i) => `${i + 1}. ${r.repo} — ★ ${r.averageRating}/5 (${r.reviewCount})`);
  const text = `★ GitRate Weekly Top Repos\n\n${lines.join("\n")}\n\nhttps://gitrate.pages.dev/leaderboard.html`;

  const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text }),
  });
  if (!res.ok) throw new Error(`Telegram API error: ${res.status}`);
  console.log("Weekly digest sent.");
}

main();
