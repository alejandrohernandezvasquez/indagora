# Security

## Reporting a vulnerability

Please report it privately through GitHub: **Security → Report a vulnerability** on this repository. Do not open a public issue.

Useful details: the endpoint or file, the steps to reproduce, and what an attacker gains.

## In scope

- The Worker API under `/api/*` (`src/worker/`): session cookie, rate limits, request size limits.
- Spending caps: anything that lets a visitor make the server spend Meta Model API credit beyond the per-session, global or per-case caps, or call a model with no registered price.
- Evidence integrity: any way to make a citation, an evidence level (N0–N4) or an intervention appear without passing the checks in `src/nucleo/` (citation verifier, levels, guards).
- Practice mode: any way to get the planted cause of a simulated company before the reveal.
- Secrets or personal data committed to this repository.

## Out of scope

- Denial of service by volume against the live demo. It holds fictional data only and runs in `DEMO_MODE`, which replays recorded model calls. Practice mode is the exception: it always calls the model, under the spending caps listed above.
- Findings that need a stolen Cloudflare or Meta account.

## How secrets are handled

- `META_API_KEY` and `SESION_SECRETO` live in `.dev.vars` locally and in `wrangler secret` in production. Neither is ever committed.
- `scripts/revisar-publicable.mjs` blocks keys, machine paths, personal email addresses and private files. It runs as a pre-commit hook (`npm run hooks:instalar`) and in CI; gitleaks scans the full history in CI.
- Every case, person and company in this repository is fictional.
