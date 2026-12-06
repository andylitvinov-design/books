# Full assessment library EN/RU audit — 2026-12-06

Scope: all 236 published form versions, 151 distinct canonical instruments, 2,561 question records; not merely the Personality V13 course. No participant data read or changed.

## Actual Supabase changes
- Add localization_en to four existing private review tables, preserving all Russian guidance, numeric keys, boundaries, access and release gates. English is an authored editorial translation, not clinical approval or validation of the questionnaire language.
- 341 scale guidance rows, 89 method guidance rows, 140 profile-domain guidance rows, 32 separate band rows now have complete RU/EN text and source fingerprint. The 341 includes two additional library-only IPIP rows; 87 course instrument keys and 92 course positions unchanged. Also 47 embedded bands translated in 15 scale sets, exact numeric and source fields unchanged.
- Two existing canonical IPIP instruments outside the course (emotion-based decision-making 9, responsive joy 10): source form and reverse-key mapping compared to exact code and public-domain IPIP key https://ipip.ori.org/newEmotionalIntelligenceKey.htm . Added two linked review contracts, 19 weights, two dimension and method guidance rows, four EN/RU report drafts and four exact-score-domain candidate payloads. No new questionnaire version or course placement.
- All 236 published versions now have EN and RU interpretation material (472 version/language pairs). 460 are approved v3 DB records for 230 versions; 12 are review-only candidates for six versions, not approved runtime rows: Brief MAIA-2, IPIP-IPC-32, IPIP empathic concern, responsive distress, emotion decision-making and responsive joy. Existing approved historical payloads and digests unchanged.
- 156 EN source versions / 80 RU source versions; all 151 methods have an EN form, 75 also have RU forms. For remaining 76 methods a bilingual report is not a validated Russian questionnaire. No fabricated translations or license overrides.

## Verification
- 236/236 consistent version identities, question arrays, contentHash columns and scorer IDs. 2,561 unique per-form item IDs/nonempty text and valid response ranges; 437 explicit dimension definitions, no missing item or invalid reverse reference; 432 linear dimensions have matching calculated endpoints. Special scorer IDs recognized and existing dedicated paths preserved.
- 1,380 stored interpretation rows have matching canonical JSON and hash; 460/460 current-v3 digests match allowlist at 78f2d82d6c611e220229d4c9b5237d10d1a4068f. 1,220 localized dimension records and 33,100 attainable score/language cases checked; no missing or overlapping variant cases. 12 candidate locale pairs pass exact content-hash and payload checks; remain review-only.
- 341/341, 89/89, 140/140, 32/32 localization rows read back without blank text or source fingerprint defect. 47 embedded bands match source bounds exactly. Nine private tables have RLS enabled and neither anon nor authenticated has SELECT.
- 124 review score contracts, 341 scale rows, 2,614 weights; every nonempty dimension contract has English/Russian guidance and weights. All review contracts stay disabled. PROMIS SexFS still has profile-specific gaps; pending source forms and rights not considered runnable.

## Reproduce
- whole-assessment-library-bilingual-audit.sql: read-only exact coverage and key structural checks.
- whole-assessment-library-bilingual-schema.sql: applied schema addition.
- whole-assessment-library-bilingual-seed.sql: exact id/source-guarded translations, applied in the shared database, requires corresponding private review rows to already exist. No participant data. New library-only exact version links have been inserted and verified in Supabase; candidate snapshot records their provenance.
- whole-assessment-library-missing-approved-reports.json: readback of the six version-pinned candidate pairs for review. Never insert these drafts into app.assessment_interpretation_versions as approved runtime records. The existing proof/export, independent parity and digest release pipeline is still required for approval of these twelve payloads.
