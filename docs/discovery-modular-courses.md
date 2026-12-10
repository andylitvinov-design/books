# Modular discovery courses

## Shared contract

Course catalogue -> versioned module / lesson tree -> stable activity placements -> typed methods -> reusable navigation and canonical assessment runner -> course-specific progress projection.

Existing Self Discovery V16 keeps its schema, 64 stable slots, 48 enabled tests, 398 questions and existing routes. Its compiler delegates to the common engine. Legacy V8/V13 entry paths and the V16 storage API remain unchanged.

The new registry provides a common catalogue and route: /{locale}/app/daybook/courses. A new course needs a catalogue with a unique course ID, release ID, localized titles, arbitrary modules and lessons, methods, slots, and a default immutable revision, then registration. The shared compiler validates order, retained slots and method kinds, including repeated methods with distinct placement IDs. The common editor function supports moving, enabling and disabling placements with optimistic revision checking.

Assessment methods must use exact canonical definition pins (ID, locale, version, translation/scoring versions, content hash, question count). The server verifies registry rights, published database rows and exact edition before allocating the existing canonical run. No silent locale fallback. Practice, reflection and coaching exercises use explicit self-confirmation; this is not proof of performance, and a coaching exercise is not an AI live coaching session.

## Business Effectiveness v1

Four modules, 16 lessons, 48 activities: 32 proposed assessments and 16 authored activities. 27 assessment positions have English canonical pins and 24 have Russian candidate pins. Five held methods lack approved source pins in this release. Candidate pin presence is not publication. The UI identifies unavailable editions; unavailable activities cannot count as complete. No employee-ranking, hiring or clinical inference. Results remain individual and private.

The current programme is a code-defined immutable release; no admin publication UI or generic historical multi-revision registry is introduced in this first increment. Future revisions must retain prior release manifests and assignment resolution before enabling a new revision. The common editor is a pure function, not an administrative publication API. Four module-level psychometric passports are not implemented; progress and verified individual result links are.

## Storage / authorization

The authenticated API uses the existing account-scoped transaction and encrypted Daybook store. A namespaced server-derived UUID per account and course separates assignments. Generic journal create, read, update, delete, and list exclude/protect those internal records. Canonical results remain in their existing assessment tables. Course progress links exact completed runs; no duplicated scores or new data store. Cross-course links are explicit. The current assignment retains its original language; switching language requires a future explicit migration workflow.

## Release gate

The overview is previewable after deployment. Enrolment and writes fail closed unless HH_DISCOVERY_COURSE_RELEASES contains the exact release ID hh-business-efficiency-20261210-r1. Russian candidate definitions additionally require the existing V16 approval and published canonical edition checks. Do not enable until the relevant definition approvals, exact database publication, full CI, and authenticated mobile smoke tests pass. No production flag change or DB migration in this PR.

Targeted checks:
node --test tests/discovery-course-engine.test.mjs tests/discovery-course-state.test.mjs
Existing V16, canonical runner, journal access, assessment API, and app build checks must also pass.
