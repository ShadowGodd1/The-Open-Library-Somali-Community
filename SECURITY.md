# Security policy

OLSC is a community-run open-source project and a prototype-to-production library. We welcome responsible security research and will work in good faith with reporters.

## Supported versions

Security fixes are made on the `main` branch and included in the latest release. There are currently no separately maintained long-term release branches; if that changes this file will list them.

| Version | Supported |
| --- | --- |
| `main` / latest 1.x | ✅ |
| Older snapshots / forks | ❌ |

## Reporting a vulnerability

**Do not open a public GitHub issue for a vulnerability or include exploit details in a public PR.**

Please use one of these private channels:

1. **GitHub private vulnerability reporting** (preferred): on the repository page, open **Security → Report a vulnerability** (GitHub Security Advisories).
2. **Email:** `hello@olsc.org` with the subject `OLSC security report`. Encrypt sensitive details if possible or keep the initial report minimal and we will arrange a safer channel.

Include:

- A short description of the issue and the affected component (web app, API route, archive pipeline, Docker/deployment config)
- Steps to reproduce or a proof-of-concept (against your own local instance, not production user data)
- Potential impact and any known mitigations
- Your name/contact for follow-up (optional; we will credit you unless you prefer otherwise)

### What to expect

OLSC is maintained by volunteers, so response times are best-effort:

- Acknowledgement: within **3 working days**
- Initial triage/severity assessment: within **10 working days**
- Fix and coordinated disclosure: typically **30–90 days** depending on severity and complexity; we will keep you updated and agree a disclosure date with you.

Please give us a reasonable opportunity to fix the issue before publishing details. We will credit reporters in release notes if desired.

## Scope

In scope:

- The React web app (XSS, injection, unsafe URL handling, CSP bypasses, auth/session flaws, privacy leaks)
- The Node HTTP API (`server/`), including OTP/auth flows, saved/progress sync, contributions/uploads, report/admin endpoints, rate limits, CORS and security headers
- `/api/pdf/:code` and `/api/download/:code` proxies (SSRF, arbitrary URL fetching, cache poisoning, path traversal, malformed file handling)
- Archive/harvest scripts and generated data integrity (e.g. a malicious source file breaking the build/reader)
- Dependency vulnerabilities with a realistic exploit path
- Deployment/config guidance that could cause data loss or account takeover

Out of scope or handled separately:

- **Content licensing, metadata errors or sensitive/harmful catalogue items** → use the content/rights issue template or email the maintainers; see `docs/DATA_POLICY.md`.
- Spam/abuse or moderation disputes → `CODE_OF_CONDUCT.md` / maintainers.
- Findings that require a compromised device, malicious browser extension, or physical access.
- Denial-of-service via volumetric traffic or destructive testing against public instances.
- Reports from automated scanners without a reproducible issue or realistic impact.

## Safe harbour

We support good-faith security research that:

- Stays within your own test instance or a small number of requests against public read-only endpoints
- Does not access, modify, delete or exfiltrate other people's data, uploads or accounts
- Does not degrade service availability or run destructive/automated high-volume attacks
- Gives us reasonable time to remediate and does not publicly disclose before a coordinated date

We will not pursue legal action against researchers who follow this policy.

## Known prototype limitations (not vulnerabilities by themselves)

The repository includes a working backend prototype. When exposing it publicly, operators must address these:

- **Sign-in is disabled:** `POST /api/auth/request-otp` and `POST /api/auth/verify` return `503 { "error": "auth_not_configured" }`. No OTP is generated, stored or returned, and there is no hard-coded demo/admin account. The saved page and staff console only show an explanatory notice; saved items and reading progress stay local. A real email/SMS provider must be wired before enabling accounts.
- **No simulated code flows:** do not add a development/demo OTP or fixed admin email for testing. Backend tests seed user/session fixtures directly in the temporary SQLite database. When real authentication is added, grant admin/reviewer/cataloguer roles through trusted administration, never a fixed email address.
- **Rate limiting** is in-memory, single-process and resets on restart; use edge/reverse-proxy rate limits in production.
- **Uploads** are size-capped but not virus-scanned; store them outside the web root and scan before public distribution.
- **No built-in TLS:** deploy behind an HTTPS reverse proxy/platform.
- **Local persistent storage:** SQLite/upload/cache directories need backups and appropriate file permissions; do not serve `data/` directly.
- **Dev server:** Vite/Node servers bind locally by default; do not expose them directly to the internet without a proxy and review.
- **Proxy scope:** PDF/download proxies are limited to URLs stored on catalogue records and validate `%PDF-`/reject HTML/oversized files. Report any bypass that allows arbitrary URLs, local file reads or memory exhaustion.

## Hardening resources

- `docs/DEPLOYMENT.md` — production checklist, env vars, free/hosted deployment cautions
- `docs/ARCHITECTURE.md` — API surface, security headers, data model, trust boundaries
- `SECURITY.md` (this file) and `.github/workflows/ci.yml` — automated typecheck, archive audit, build and tests on every PR

## Secrets

Never commit `.env` files, tokens, session data, uploads, keystores or credentials. If a secret is accidentally exposed, rotate/revoke it immediately and notify maintainers; removing it from git history alone is not enough once exposed.
