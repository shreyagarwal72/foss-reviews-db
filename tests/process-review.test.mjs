import test from "node:test";
import assert from "node:assert/strict";

function parseIssueBody(body) {
  const sections = {};
  const parts = body.split(/^### /m).slice(1);
  for (const part of parts) {
    const [heading, ...rest] = part.split("\n");
    sections[heading.trim()] = rest.join("\n").trim();
  }
  return sections;
}

test("parseIssueBody extracts repository, rating, and title", () => {
  const sample = `### Repository (owner/repo)

shreyagarwal72/GitRate

### Rating (1-5)

5

### Review Title

Clean and fast`;

  const parsed = parseIssueBody(sample);
  assert.equal(parsed["Repository (owner/repo)"], "shreyagarwal72/GitRate");
  assert.equal(parsed["Rating (1-5)"], "5");
  assert.equal(parsed["Review Title"], "Clean and fast");
});
