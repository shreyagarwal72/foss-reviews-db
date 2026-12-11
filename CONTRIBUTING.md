# Contributing to foss-reviews-db

Thanks for helping keep **GitRate** accurate and spam-free.

## Submitting Reviews

- Use the [Review Issue Form](https://github.com/shreyagarwal72/foss-reviews-db/issues/new?template=submit-review.yml).
- Your GitHub account must be at least **14 days old**.
- **One review per user per repository:** Duplicate submissions for the same repo are automatically rejected.
- Target repositories must exist on GitHub (404s are rejected).

## Moderation & Reporting

- To flag spam, harassment, or off-topic reviews, open an issue with `[Report] owner/repo (issue-id)` in the title.
- Maintainers can reply directly on any review issue; their comment is synced as an official `maintainerReply`.

## Automation

- `scripts/process-review.mjs` — validates submissions, updates `reviews/`, `badges/`, `index.json`, and `feed.xml`.
- `scripts/sync-fdroid.mjs` — syncs `catalog.json` daily.
- `scripts/sync-reactions.mjs` — syncs `helpfulCount` and `maintainerReply` every 6 hours.
