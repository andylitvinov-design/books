# Personality Assessment V13.1 — unified basic + advanced database reconciliation

Snapshot: 2026-12-05. Data source is the existing Supabase `app_private.pa_v13_*` review ledger, joined by exact immutable UUID/hash to `app.assessment_versions` and `app.assessment_interpretation_versions`. No parallel registry/database. No personal responses or results accessed. All release_enabled flags remain false.

## Scope and status

| Course | Distinct instrument keys | Exact linked instruments | Forms incl. review drafts | Numeric key + dimensional guidance present | Registered forms with EN/RU versioned interpretations |
|---|---:|---:|---:|---:|---:|
| basic | 34 | 22 | 25 | 34 | 18 |
| advanced | 56 | 14 | 19 | 55 | 14 |
| both | 85 | 33 | 41 | 84 | 29 |
| specialist | 2 | 0 | 0 | 2 | 0 |
| all | 87 | 33 | 41 | 86 | 29 |

Basic 16 lessons/34 positions; advanced 16 lessons/56 positions (select by indication); specialist 2 positions. Five basic/advanced shared instruments: CBI personal/work/client, ECR-RS and CSI-4. Never copy an existing definition simply because it occurs in both tiers. The 35 exact linked versions total 419 question records and 81 dimensions, including unscored required CFPB administration inputs. A metadata/key/guidance count is not source clearance or clinical validation; special lookup/context scorers must be individually reviewed. The linked interpretation check requires exact definition hash, both EN and RU, and every recorded dimension with a nonempty interpretation variant; it is not a claim that ES reports exist.

## Changes applied in the existing database

- Brief MAIA-2: verified all 24 text strings, source order, six reversals, options and eight scale item memberships against the other agent's existing draft. Linked existing UUID a4b6a1c9-78de-4c57-a98b-52dd2e9f8190 under course key maia-2-brief-24. Added 24 exact per-item weights and eight guidance rows to the linked sum contract. Original candidate averages 0–5 preserved, registered sums 0–15 preserved; conversion is sum/3 but versions must not be silently compared. Rights/locale/interpretation review HOLD remains.
- GSE: used the existing `gse-10` import row, staged three separate OpenScales EN/RU/ES editions (30 question strings, 30 weights, 3 scale guidance rows) under the previously prepared source SHA. Original ordinal candidate remains. Exact original author edition and translation/use-rights review remain; no production definition inserted.
- No course/customer records, published immutable scoring definitions, historical interpretations, grants or RLS changed.

## Website plan reconciliation

The old site manifest has 31 slots. The 34-position plan has three positions not in the old site crosswalk: cdc-healthy-days-symptoms → B02; cbi-work → B15; cbi-client → B15. Existing v13.1-l04:cdc-hrqol-4 → B16 differs in placement. Do not migrate saved progress by renumbering historic slot IDs. Keep old receipts and source identities; new release requires exact pinned planned positions and approved runtime integration. #6252 handles newly registered source forms; #6261 handles the user-approved UI. Do not overwrite their branches.

## Remaining blocks

- No full linked or draft form contract for 44 of 85 methods; see CSV. Some have candidate numeric keys and Russian guidance only. These are not answerable forms.
- Missing canonical EN/RU interpretation payloads: ipip-empathic-concern-10, ipip-ipc-32, ipip-responsive-distress-10, maia-2-brief-24. Do not attach old approval digests or fabricate published templates.
- No numeric form-specific contract for promis-sexfs-v2; choose the official applicable profile, response model and lookup, adult voluntary consent, permissions and safety gates first.
- Need full actual source text, per-item response choices, lawful digital administration/translation rights, exact dimensions and weights, verified scorer and report in each locale before admission. Existing numeric contracts with unresolved source rights remain candidates.
- ES is a candidate respondent language only in these staged rows, not an admitted canonical DB locale. Do not silently translate or merge language versions.
- Rerun the read-only SQL before using the snapshot; concurrent agents can add new source rows. It deliberately does not write client records or allow release.

## Shared files

- `personality-course-unified-inventory-20261205.json`: all 92 practice positions, stable tier/session IDs, crosswalk and all 87 instrument metadata rows; no questionnaire text duplication.
- `personality-course-unified-audit-20261205.csv`: every instrument and data-completeness status.
- `personality-course-unified-audit.sql`: repeatable read-only DB query.

All review/approval gates are retained. The application runtime has not been changed by this reconciliation.
