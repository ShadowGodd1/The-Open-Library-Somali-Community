# OLSC governance

This document explains how the Open Library of Somali Community makes decisions, who is responsible for what, and how contributors can grow into maintainers. It is intentionally lightweight for a volunteer project, while keeping the rules that protect the library's openness, rights hygiene and community trust.

## 1. Mission and principles

OLSC exists to preserve and share Somali books, poetry, oral history, maps, photographs, audio, video and research in an open digital library.

Decisions should protect these principles:

1. **Open access:** every catalogue item is readable by anyone; no paywalls, tiers or registration walls.
2. **Somali-first, multilingual:** Soomaali is the default; English and Arabic (RTL) are equal alternatives; cultural and regional diversity is respected.
3. **Explicit rights and provenance:** only openly licensed or public-domain material; attribution and source fidelity are mandatory.
4. **Open source and open data:** code is AGPL-3.0; OLSC-produced catalogue metadata is CC0 1.0; original content keeps its stated licence.
5. **Community accountability:** transparent decisions, documented policies, no capture by a single sponsor or vendor.
6. **Frugality:** solutions should work on free or minimal-budget infrastructure whenever possible, without exploiting contributors or readers' data.
7. **Accessibility and low-bandwidth usability** for people on ordinary phones and slow connections.

## 2. Scope of governance

This process covers:

- Source code, architecture, releases and deployment conventions
- Catalogue inclusion, metadata standards, harvest sources and content policy
- Design system, brand, OLSC Osma font and public copy
- Documentation and translations
- Community spaces and conduct enforcement
- Shared accounts/infrastructure (repository, domains, hosting, font repository), if any funds or credentials exist

## 3. Roles

Roles are earned through contribution and trust, never purchased.

| Role | Responsibilities | How granted |
| --- | --- | --- |
| **Reader / reporter** | Uses the library; reports content errors, rights issues or bugs | Anyone |
| **Contributor** | Opens issues/PRs, fixes metadata, translates, designs, tests | Anyone who follows the Code of Conduct and contribution rules |
| **Content curator / librarian** | Reviews metadata, rights evidence, translations and sensitive content; can recommend inclusion/exclusion | Recognised by maintainers for consistent, careful content work, especially Somali-language/cultural expertise |
| **Reviewer / triager** | Reviews PRs, labels/triages issues, guides contributors, participates in RFC discussion | Invited by maintainers after sustained contributions |
| **Maintainer** | Merges to `main`, cuts releases, sets roadmap, enforces governance/CoC, safeguards principles; holds or coordinates keys/accounts | Consensus of existing maintainers (see section 6) |
| **Operator / admin** | Manages servers, domain/DNS, backups, certificates and deployment credentials; may be a maintainer | Appointed by maintainers with least-privilege access and documented recovery |

A person may hold more than one role. Roles are recorded in this file or a `MAINTAINERS.md` file when the team has more than one active maintainer.

### Current maintainer team

- **Interim maintainer:** `@ShadowGodd1` (OLSC founder). Additional maintainers and reviewers should be added here when they are appointed, with a short note of their areas of responsibility.

## 4. Decision making

OLSC works by **lazy consensus** with explicit escalation for significant decisions.

### Routine decisions

- Bug fixes, tests, docs, small UI/refactors and ordinary metadata corrections: decided in the PR/issue with normal review (one reviewer approval plus green CI; a maintainer merges).
- Corpus additions using existing configured sources and policies: a maintainer or curator confirms audit/provenance, then merges.

### Significant decisions — RFC required

These need a written proposal as a GitHub issue using the **RFC / governance proposal** template, labelled `rfc`, followed by a community comment period:

- Adding/removing a content source, harvesting practice, exclusion rule or licence policy
- Changes to rights/takedown process, privacy or user data handling
- Breaking API changes or major architecture/storage/deployment changes (e.g. moving off local SQLite, mobile framework/monorepo choice)
- New authentication mechanisms, admin roles or moderation powers
- Governance changes, funding/donations, sponsorships, paid tiers (not allowed), or use of project marks
- Any change that would create a recurring cost or dependency on a paid service

**Process:**

1. Open an issue with the template (problem, proposal, alternatives, impact on code/content/community/cost, legal/licence implications).
2. Keep it open for at least **7 days** for community and maintainer feedback (14 days for governance/rights changes) unless urgent security/legal issues require faster action.
3. Seek consensus among active maintainers. Reviewers and curators give advisory opinions; maintainers are accountable for the final decision.
4. If consensus cannot be reached, maintainers vote: one vote per active maintainer who has been active in the previous 6 months; simple majority wins, **two-thirds** required for governance, content-policy, funding and account-access changes.
5. Record the decision and rationale in the issue/RFC and update the relevant docs. Minor or time-sensitive security fixes can be handled privately and documented afterwards.

## 5. Content, rights and conflicts

- Editorial and corpus decisions follow `docs/DATA_POLICY.md`. Sponsors, donors and hosted-service operators cannot dictate what is included or excluded.
- **Takedown/rights complaints:** maintainers act in good faith: hide the item while verifying, record the decision, respond to the reporter, restore if the complaint is unfounded. The interim maintainer or a designated curator handles complaints; anyone involved with the item recuses themselves.
- **Conflicts of interest:** maintainers/reviewers disclose them when proposing or reviewing changes (e.g. a company offering hosting, or conflict over a content dispute). They may participate in discussion but must abstain from final votes on funding or vendor decisions where a material conflict exists.
- **Cultural sensitivity:** curators with relevant Somali regional/language expertise should be consulted before removing or reclassifying sensitive historical/cultural material. When evidence is uncertain, mark the metadata as sensitive and explain rather than silently deleting history.
- **Licensing:** individual contributions are accepted under the project licences (AGPL-3.0 for code, CC0 for OLSC metadata, original open licence for content). No contributor license agreement is required beyond the DCO sign-off.

## 6. Changing maintainers and access

### Adding maintainers/reviewers

1. Any active maintainer can nominate a contributor in a `governance` issue, noting contributions, reliability, collaboration and Code of Conduct record.
2. Community feedback is open for at least **7 days**.
3. Existing maintainers decide by consensus (two-thirds approval if a vote is needed).
4. New maintainers are added to the maintainer list, get `main` access, and are offered access to shared operational accounts when appropriate.

### Emeritus and returning

- Maintainers inactive for **6 months** (no reviews/merges/decisions) may move to emeritus status to keep voting quorate. Emeritus maintainers are honoured and may return by notifying maintainers.
- A maintainer can step down at any time.

### Removal for cause

- For serious Code of Conduct violations, abuse of access, repeated ignoring of rights/security policies, or breach of trust, maintainers may remove access by a **two-thirds vote** of active maintainers (excluding the subject, who may submit a written response). Urgent credential revocation can be done first by any operator/maintainer, then ratified within 7 days.
- Reports involving the interim maintainer can be sent to another maintainer or the project email; until another maintainer exists, external trusted advisors named by the maintainers may mediate.

### Account and key stewardship

- Shared accounts (GitHub org/repo, hosting, domain, font repo, any sponsored store accounts) use strong unique passwords, 2FA, and a maintainer password manager/emergency kit. Never store credentials in the repo.
- At least **two maintainers** should hold recovery access to critical accounts whenever possible. Until then, the interim maintainer must document recovery instructions and names of trusted successor contacts offline.
- Signing keys, store credentials and payment methods are never committed and require maintainer approval to add/change.
- Bus factor and continuity are reviewed at least yearly (or when someone steps down).

## 7. Translation and localization decisions

- Somali (`so`) is the default and source of truth for product tone; Arabic (`ar`) and English (`en`) must remain complete for UI changes.
- Native-speaker review is encouraged; terminology choices should be consistent across files. Disputes over phrasing are resolved by maintainers with input from curators/translators; they are not governance emergencies.

## 8. Funding, donations and sustainability

- The project should remain usable on $0 infrastructure. If donations or sponsorships are accepted in future, they are recorded transparently and used only for project needs (e.g. domain, Apple/Play fees, infrastructure, accessibility/translation support).
- No advertising, tracking or sale of user data. No paid access to catalogue items. Sponsors receive acknowledgement only, never editorial control or data.
- Anyone authorised to receive funds must be approved by maintainers; financial summaries are published at least annually once funds exist.

## 9. Amendments

- Changes to this document follow the RFC process with a **two-thirds** vote of active maintainers after the comment period.
- Typo/clarity edits that do not change meaning can be merged by a maintainer with a normal PR.
- Version history: v1.0 (2026) — initial governance adopted alongside project open-sourcing.

## 10. Security and conduct reports

- Security reports follow `SECURITY.md` (private handling, coordinated disclosure).
- Conduct reports follow `CODE_OF_CONDUCT.md` (confidential enforcement by uninvolved maintainers).
- Retaliation against good-faith reporters is itself a governance violation.
