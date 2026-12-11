# GitRate

Community-driven 1–5 star ratings and version-aware reviews for GitHub repositories and F-Droid apps, backed entirely by GitHub.

**Live Explorer:** https://shreyagarwal72.github.io/foss-reviews-db/

---

## Why GitRate

GitHub stars are a weak signal for end-user quality. People star repositories as bookmarks, out of hype, or years before a project goes unmaintained. GitRate provides structured ratings, version tags, and short reviews so users can see whether an app or tool actually works today.

## How It Works

1. **Submit or update a review** using the [Review Issue Form](https://github.com/shreyagarwal72/foss-reviews-db/issues/new?template=submit-review.yml).
2. **Automated validation:** A GitHub Action checks account age (minimum 14 days), validates the fields, and upserts one review per GitHub user per repository.
3. **Static data & badges:** The Action updates `reviews/<owner>/<repo>.json`, generates a Shields.io endpoint in `badges/<owner>/<repo>.json`, and rebuilds `index.json`.

If you review the same repository again, your previous review is updated rather than duplicated.

## Embed a Rating Badge

Any reviewed repository gets a live Shields.io endpoint JSON. Add this to your project's `README.md` (replace `owner/repo`):

```markdown
![GitRate](https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/shreyagarwal72/foss-reviews-db/main/badges/owner/repo.json)
```

## Repository Structure

```text
.
├── .github/
│   ├── ISSUE_TEMPLATE/submit-review.yml   # Structured review form
│   └── workflows/process-review.yml       # Issue-triggered automation
├── badges/<owner>/<repo>.json             # Shields.io endpoint data
├── docs/index.html                        # GitRate web explorer
├── reviews/<owner>/<repo>.json            # Per-repo review records
├── scripts/process-review.mjs             # Validation & index builder
└── index.json                             # Master repository index
```

## License

MIT
