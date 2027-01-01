# Modular discovery courses

## Shared contract

Course catalogue -> versioned module / lesson tree -> stable activity placements -> typed methods -> reusable navigation and canonical assessment runner -> course-specific progress projection.

Existing Self Discovery V16 keeps its schema, 64 stable slots, 48 enabled tests, 398 questions and existing routes. Its compiler delegates to the common engine. Legacy V8/V13 entry paths and the V16 storage API remain unchanged.

The new registry provides a common catalogue and route: /{locale}/app/daybook/courses. A new course needs a catalogue with a unique course ID, release ID, localized titles, arbitrary modules and lessons, methods, slots, and a default immutable revision, then registration. The shared compiler validates order, retained slots and method kinds, including repeated methods with distinct placement IDs. The common editor function supports moving, enabling and disabling placements with optimistic revision checking.

Assessment methods must use exact canonical definition pins (ID, locale, version, translation/scoring versions, content hash, question count). The server verifies registry rights, published database rows and exact edition before allocating the existing canonical run. No silent locale fallback. Practice, reflection and coaching exercises use explicit self-confirmation; this is not proof of performance, and a coaching exercise is not an AI live coaching session.

## Business Effectiveness v1

Four modules, 16 lessons, 48 activities: 32 proposed assessments and 16 authored activities. 27 assessment positions have English canonical pins and 24 have Russian candidate pins. Five held methods lack approved source pins in this release. Candidate pin presence is not publication. The UI identifies unavailable editions; unavailable activities cannot count as complete. No employee-ranking, hiring or clinical inference. Results remain individual and private.

The code-defined source-pinned release is immutable. The owner editor at /admin/discovery-courses (protected by existing admin and verified owner authority) supports append-only placement revisions within a release. It cannot publish new test definitions or new source releases. Existing assignments store the exact curriculum revision in encrypted state v2; v1 assignments resolve the original default revision. New enrolments use the latest published revision under the same course-specific advisory lock. A release change requires retaining prior manifests and an explicit compatibility plan. The shared course passport projects verified native-scale measurements by assigned module, lesson and test. The modern course hub opens it on demand and after the final lesson. No unvalidated composite business grade or employee ranking is calculated. The legacy V16 module shape is supported by the pure projector, but the legacy hub retains its existing result UI.

## Storage / authorization

The authenticated API uses the existing account-scoped transaction and encrypted Daybook store. A namespaced server-derived UUID per account and course separates assignments. Generic journal create, read, update, delete, and list exclude/protect those internal records. Canonical results remain in their existing assessment tables. Course progress links exact completed runs; no duplicated scores or new data store. Cross-course links are explicit. The current assignment retains its original language; switching language requires a future explicit migration workflow.

## Release gate

The overview is previewable after deployment. Enrolment and writes fail closed unless HH_DISCOVERY_COURSE_RELEASES contains the exact release ID hh-business-efficiency-20261210-r1. Russian candidate definitions additionally require the existing V16 approval and published canonical edition checks. Do not enable until the relevant definition approvals, exact database publication, full CI, and authenticated mobile smoke tests pass. No production flag change or live DB migration in this PR. The candidate schema docs/assessments/discovery-course-revisions-schema-candidate.sql must be installed through the reviewed migration process before release. A missing table fails closed. Test read/insert privileges and owner publication in isolated DB before rollout.

Targeted checks:
node --test tests/discovery-course-engine.test.mjs tests/discovery-course-state.test.mjs tests/discovery-course-revisions.test.mjs tests/discovery-course-profile.test.mjs
Existing V16, canonical runner, journal access, assessment API, and app build checks must also pass.

## Production metadata audit — 2026-12-10

Read-only exact-ID/locale/version/scoring/translation/content-hash/question-count check of all 51 pinned editions against app.assessment_versions: 27/27 EN published exact metadata, 23/24 RU published exact metadata. The pinned RU ERQ is missing (c27075a1-7746-8b10-9c70-9a027ad34960). Three assessment positions have English-only pins and five have no admitted source pins. Metadata agreement is not a full registry or item-content acceptance check. The legacy sd_v16_course_revisions table exists; the new discovery_course_revisions table does not yet exist. No production records or flags changed.

## Shared result passport and interpretation audit — 2026-12-10

Private on-demand profile endpoint uses the existing account/session/release checks, exact assigned revision, canonical completed linked results, source edition pins and validated dimension shapes. Separate counts for measured tests, unavailable/unfinished tests and self-confirmed practices. Each displayed scale has native value and min/max; the neutral marker only locates that value within its own scale. No normative or weighted aggregation across unlike tests. Existing verified interpretation registry selects an approved DB record first, then exact-provenance code interpretation; unavailable interpretation is explicit. No English report fallback for ES. Retakes preserve the previous linked measurement until an exact new result exists. No new provider or DB result table.

Read-only production audit (current interpretation version 2026-10-17.v3, rules 2026-10-17.v13, same report language and exact definition hash): EN 27 published / 19 with matching interpretation rows; RU 23 published / 0 with matching interpretation rows. Row existence does not establish approved digest or full band coverage. EN missing rows: GSE-10, IPIP assertiveness, empathic concern, trust, dutifulness, achievement striving, self-discipline, cautiousness. RU ERQ remains unpublished and subject to commercial translation rights hold (#6579); do not create or release it without clearance. Existing assessment interpretation publisher owns seeding and digest approvals; do not invent ranges or write uncontrolled interpretations. No production data changed.

## Integrated release candidate

The profile and constructor are consolidated on the protected production base after #6596 (draft-first protocol browser check) and #6597 (exact range guidance and additive export). The regular app unit suite now includes the four modular-course test files. The existing loopback database fixture applies the candidate schema, and the App R1 integration suite exercises real consent, canonical test start/save/submit, owner isolation, profile projection, immutable assignments and revision publication permissions. These are required hosted checks, not claimed passes before CI. Production schema installation and release flag remain gated on successful CI and release review.
