# foss-reviews-db

Public Git-backed database and automation pipeline for **GitRate** (`https://shreyagarwal72.github.io/GitRate/`).

This repository stores review records, Shields.io badge endpoints, and the master repository index. The web frontend lives in [`shreyagarwal72/GitRate`](https://github.com/shreyagarwal72/GitRate).

---

## How It Works

1. Users submit or update a review via the [Review Issue Form](https://github.com/shreyagarwal72/foss-reviews-db/issues/new?template=submit-review.yml).
2. `.github/workflows/process-review.yml` validates account age (≥ 14 days), upserts one review per GitHub user per repository, and commits the updated JSON files.
3. `index.json` and `badges/<owner>/<repo>.json` are automatically regenerated on every valid submission.

## Embed a Rating Badge

Add a live Shields.io badge to any repository's `README.md` (replace `owner/repo`):

```markdown
![GitRate](https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/shreyagarwal72/foss-reviews-db/main/badges/owner/repo.json)
```

## Database Structure

```text
.
├── .github/
│   ├── ISSUE_TEMPLATE/submit-review.yml   # Structured review form
│   └── workflows/process-review.yml       # Issue-triggered automation
├── badges/<owner>/<repo>.json             # Shields.io endpoint data
├── reviews/<owner>/<repo>.json            # Per-repo review records
├── scripts/process-review.mjs             # Validation & index builder
└── index.json                             # Master repository index
```

## License

MIT
