# Self Discovery V16 — four personal passports, first read-only integration

The four existing V16 modules become four independent personal passports. The implementation uses the encrypted course assignment, exact canonical result links, source versions, and the existing server interpretation engine. It does not create a parallel results table, AI-generated score, clinical diagnosis, or developmental aggregate.

- New authenticated, no-store GET /api/app/self-discovery-v16/passports, using the existing V16 release/approval gate, verified account header, RLS transaction and rate-limit.
- RU route /ru/app/daybook/self-discovery/passports, entry from enrolled V16 overview only. Clear memory on account/session change. Original scores/ranges, exact source and interpretation limitations; retakes retain the saved verified result. Historical library measurements outside course, rights-held, in-progress and unverified records never count as completed.
- Interpretation is omitted if the canonical report is unavailable or its exact dimension score/range mismatches. No made-up text or cross-version normalization. The 48-ray developmental mapping, PDF, saved passport revisions and coaching handoff remain separate follow-ups; EN route requires the existing EN V16 release first.
- No DB writes, migrations, provider usage, environment changes, or direct deployment. Merge after the exact resume PR #6578; overview change is on its unchanged line. Keep #6597 canonical interpretation extension and #6592 shared engine compatible.
- Authoring isolate: 21 executed pure fixture assertions, exact branch readback and focused diff. Full Node tests (including real GAD-7 canonical scoring/report), Next, isolated DB, protected CI and signed-in mobile acceptance remain required.
