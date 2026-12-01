# Memory & Adaptive Protocol Engine

## v4.0 implementation and acceptance · 30 November 2026

The functional specification and release checklist are maintained in [#6010](https://github.com/andylitvinov-design/books/issues/6010). [#6005](https://github.com/andylitvinov-design/books/issues/6005) remains the requirements authority. The checkpoints below supersede the earlier baseline for the named paths.

| Phase | Implementation boundary | Verification or outstanding work |
| --- | --- | --- |
| F0 · Reconcile | Production and the READY site alias were at `497f6e9b`. Combined owner-memory/S00 source `7490806b` exists in the repository. Preserve #6015 Wave/Telegram changes when incorporating it. | Use the existing #6015 release writer, #5824 for owner memory and #6022 for shared quota. The downstream My Ground/registry/Rail integration has a separately rehearsed checkout under #6026. |
| F1 · Identity and time | `queryClarityResumeBindings` resolves an owner's logical protocol and course day from encrypted run storage. The archived duration uses the same run clock. `resumeCoachDraftInTransaction` rechecks run, release, scenario, target coach and revision. | PostgreSQL recovered 420 s used / 780 s left even when the saved client duration read 1 s. A different owner cannot read the saved record. Other timed programs require their registered clock and separate acceptance. |
| F2 · Recovery | `coachDraftRecoveryContext` projects the last eligible pending question, confirmed source turns, previous coach and dated meeting. `resumeCoachDraft` binds the prepare/confirm exchange to the current consent revision. The recovery component localizes the signed-in user's recap in EN/RU/ES. | New login, altered consent and changed revision covered. A missing trusted meeting time remains unknown. Persona-specific private voice needs an eligible deployed transport. |
| F3 · Choice and Director | Bound, paused Clarity restarts under its original ID and release with a fresh traversal. Existing evidence remains encrypted. A new traversal omits the preceding discussion from active context. Ordinary My Coach and Personal Coaching keep their logical sessions and acknowledge identical retries. Specialized writers protect their existing question and evidence when a traversal restart is unavailable. | Verify the pending question and author on Continue, clean opening on Restart and an unchanged clock in both cases. Validate specialized profile/thematic writers and all other entry points before claiming universal coverage. |
| F4 · Shared memory | Keep #5824's existing owner-controlled confirmed records, purpose-specific grants, RLS, correction and revocation. The S00 transport decision is rechecked against the consent revision. | Tested isolated PostgreSQL using two accounts. A fresh first-party review remains available after consent changes. The Free Live compatibility response returns an empty note even for previously granted tickets. The model loader rechecks the actual provider before reading persisted memory. Confirm deployed export/erase and recipient boundaries at release. |
| F5 · Results and Daybook | `saveMyCoachProtocolInTransaction` validates the final draft and run as one owner operation. Daybook projects the archived protocol with both original coach/visit IDs. | Two concurrent final saves yield one archive and one acknowledged retry. Acceptance still requires the authenticated Cabinet and PDF on the release candidate. |
| F6 · Release | Run the exact merged tree through protected Core, Specialist and `hh-merge-check`. Use reviewed additive migrations and the existing hourly release. | Report deployed SHA and READY deployment ID. Exercise two device sessions with an authorized synthetic account and an eligible private voice transport. Preserve public release gates while this evidence is outstanding. |

### Reproducible acceptance

Use disposable accounts and the existing PostgreSQL integration suites. The Clarity fixture is in `tests/helpers/clarity-recovery-postgres.mjs`, called by `tests/client-memory-postgres.integration.mjs`. It creates synthetic relay observations and uses the production encryption, owner transaction, revision checks and archive writers. The fixture applies the registered dormant run-storage migration `20261128124824` inside its empty disposable database. Applying DDL and activating private voice are distinct release decisions. The locally rendered S00 component also passed on Chromium and WebKit in EN/RU/ES at 320, 375, 390 and 430 px. It used a device-speech test double. The hosted API, production schema and actual microphone are separate checks.

1. Record Mira's confirmed client quote followed by an unanswered authored question. Accumulate 420 seconds of accounted connection time, disconnect, and close the first database connection.
2. Open the same owner's account with a different authentication session the following day. Prepare for Max and verify the original run, day, scenario, release, protocol, quote, pending question, and 780 remaining seconds. Reject a different owner and a mismatched day.
3. Confirm Continue. Exercise Restart separately under the same logical protocol, preserve the old traversal and verify that retrying the same decision cannot duplicate it. Reject a revoked or stale grant.
4. Complete the remaining 780 seconds. Check 1,200 total, 0 remaining, one immutable archive, both coach visit IDs and a finalized draft. Verify the Cabinet, PDF and Daybook using the deployed version before declaring LIVE.


F0 baseline for [#6010](https://github.com/andylitvinov-design/books/issues/6010) and [#6005](https://github.com/andylitvinov-design/books/issues/6005), 2026-11-29.

- Production source `771ba47df1854023cc373f1e74b2f01b94da22de` includes #5972, #5989 and #6007. GitHub classic protection and active ruleset 26269892 require `hh-merge-check`.
- [Canonical site](https://holistichouse.vercel.app) served READY production deployment [dpl_7LiAhocmDom66Z1TzkhDoUkadjNj](https://vercel.com/super10/codex-public-book-library/dpl_7LiAhocmDom66Z1TzkhDoUkadjNj), SHA `e5204e5eabf355af2f83291fa9efe985117bcf36`. The public sessions page returned HTTP 200. Authenticated dialogue was outside that probe.
- No matching open #6010/#6005 PR found. #6006 overlaps native acquaintance transport. #5824 overlaps owner-controlled memory lifecycle. Coordinate before changing either integration surface. Existing production gates and hourly batch apply. Source preparation is isolated at the production HEAD.

| Requirement | Status | Existing code and next boundary |
| --- | --- | --- |
| M01 Scenario contract | Partial | `lib/coaching/coach-course-protocol-schema.mjs` resolves pinned courses after #6004/#6007. `lib/coaching/coach-acquaintance.mjs` has 20 legacy field/question pairs and time windows. Register the v5 contract with separate stable stage, topic and variant IDs. Keep storage keys and persisted question IDs readable. |
| M02 S00 | Missing universally | `lib/coaching/session-authority.mjs` signs optional text/stream method state. `app/api/app/[...path]/route.js` has separate session, turn, stream, live-token, live-checkpoint and acquaintance branches. Bind consent revision, actor, run/session, protocol revision and deadline before opening any substantive transport. Check emergency handling before rejecting ordinary turns. |
| M03 Hydration | Partial | `lib/app/my-coach-protocol-drafts.js`, `lib/personal-coaching/private-draft-resume.mjs` and `app/api/app/my-coach/draft/route.js` provide private recovery. `lib/app/my-coach-acquaintance.js` projects the authorized active encounter and profile. Expose authorized topic statuses and pending position through the same recovery contract, with loading, denied and unavailable distinguished. |
| M04 Restart/Continue | Missing | `startMyCoachAcquaintance` currently creates a deadline and issues the first substantive question in the same transaction as start. Split prepare and choice in the existing record; enforce consent/revision, idempotency, history and paid-run entry invariants. |
| M05 Adaptive Director | Partial | `lib/coaching/coach-session-director.mjs` and acquaintance `eligibleQuestions` enforce current checkpoints and some exclusions. Pending and partial/stale eligibility must use authoritative topic evidence. Mandatory exercises must remain ordered obligations. |
| M06 Evidence and updates | Partial | Acquaintance `volunteeredFacts`, `parseReply`, `reviewMyCoachAcquaintance`, and `lib/app/my-coach-acquaintance-codec.mjs` provide candidate extraction, review, revisions and encrypted storage. Verify all-topic evidence in both private and guided paths and extend existing versioned writes. |
| M07 Acquaintance v5 | Partial / provider acceptance pending | `lib/coaching/coach-acquaintance.mjs` enforces 180s / review at 145s. `components/my-coach-acquaintance-panel.jsx` and `components/my-coach-acquaintance-voice.jsx` still provide a dedicated flow. `privateAcquaintanceGeminiConfig` requires a private eligible runtime and keeps authored free prompts separate. #5972 records the owner approval and spend blocker; current provider eligibility requires authoritative readback. |
| M08 Cross-coach | Partial | `lib/app/my-coach-model-memory.js` and `readMyCoachAcquaintanceCoachProjection` already support scoped shared facts. Preserve provider authorization, prior coach provenance, and continuity on coach switch without remapping across independent course runs. |
| M09 My Page | Partial | `components/app/my-page-acquaintance-profile.jsx` already handles reviewed fields, history and deletion. Drive displayed progress and continuation from the same snapshot. |
| M10 Entry integration | Partial | `components/my-coach-greeting-gate.jsx`, `components/my-coach-express-start.jsx`, `components/my-coach-live-dialogue.jsx`, `app/[locale]/my-coach/programs/[program]/page.jsx` and `lib/coaching/coach-program-topics.mjs` cover My Coach program selection. Check direct relay/context/checkpoint, `app/api/app/coaching/voice/turn/route.js`, Daybook `app/api/app/daybook-coach/route.js`, and `components/simli-dialogue-pilot.jsx` through their own authority and consent. Verify which Friend, Therapist, Coach and Holistic Support pilot paths accept substantive turns before applying adapters. |
| M11 Acceptance | Pending | At exact baseline 34/35 focused tests passed. The continuity wiring assertion expects a guard without the existing `voicePauseRef.current` check at `components/my-coach-live-dialogue.jsx:1729`. Full CI, authenticated DB/RLS, device/locale/transport acceptance and production smoke remain release requirements. |

## Implementation order

1. Validate the authored v5 definition in the session resolver. Map legacy fields by meaning and provenance. Keep ambiguous legacy evidence readable without assigning new coverage. T03 requires separate treatment of language, address form and conversational style.
2. Extend the existing authenticated protocol/draft and acquaintance transaction boundaries with S00. Persist confirmed choice, protocol revision and consent revision, then verify these on every substantive route and provider opening. Verify two-account isolation, stale revision, revocation, reconnect and direct requests.
3. Hydrate the existing UI, bind the Director to that state, and apply source-validated evidence in one atomic reviewed update. Keep the current deadline for Continue, use a fresh traversal for Restart and preserve earlier runs.
4. Enable the validated questionnaire through the existing player, prove compatibility against real stored versions and integrate remaining confirmed entrypoints, My Page and agent instructions.
5. Run full source preflight, exact-HEAD CI, authorized scenario and provider acceptance and mobile Safari checks. Confirm the scheduled production deployment and successful authenticated end-to-end flows on its public alias.

## Local checkpoint

- `resolveSessionContract` now exposes the versioned v5 definition in RU/EN/ES through `acquaintance-v5-scenario.mjs` and validates stable IDs, extraction targets, time ranges and question variants through `coach-scenario-contract.mjs`.
- `hh-coach-acquaintance-v5-topics-v1` identifies this definition. Existing encounter records already carry `hh-coach-acquaintance-v5` for the 20-question runtime, so stored pins cannot select the new bank by accident.
- `acquaintance-v5-migration.mjs` maps all legacy keys as equivalent, partial or historical by evidence scope. Runtime application, revision-checked migration, actual progress and deleted-topic handling still belong to the recovery and persistence work.
- A 314-test local subset passed after updating the stale continuity assertion to require the existing pause ref. It exercises scenario contracts, acquaintance, Director, session protocol, continuity and preconsulting. It does not exercise an authenticated recovery or deploy.
- Acquaintance now uses the owner-bound `withMyCoachAcquaintance` transaction for S00. Prepare reads the authorized profile and exact pending checkpoint without starting the timer or calling a provider. A five-minute proof binds the account, locale, coach, provider policy, consent revision, protocol revision and current encounter. Explicit Start, Continue or Restart is recorded with the encounter. Text and voice opening enforce the recorded decision.
- Continue an active introduction preserves its encounter, provider policy, coach, protocol and deadline. Restart creates a fresh traversal under the shared profile. Prior encounters and confirmed facts remain in the account. The existing candidate review requirement still applies before archiving.
- The local PostgreSQL/RLS fixture passed with same-owner replay, another account's proof rejected, stale profile proof rejected, unchanged prepare state, exact Continue position and history retained on Restart. The selected Gemini transport uses synthetic frames in this fixture.
- New Acquaintance encounters now pin the 22-topic v5 contract in runtime. S00 and My Page project covered topics without rewriting the legacy profile. The question queue skips confirmed, issued, withheld and skipped topics, picks a stable variant per encounter, and supports separately reviewable facts from the same turn. Older encounters still resolve their original questions. The existing paid/private provider rules and authored-only free playback remain in force.
- Local acceptance covered 331 targeted tests, 6 disposable PostgreSQL/RLS tests, and syntax checking. The PostgreSQL fixture confirms the v5 provider checkpoint, recovery and cross-coach projection, and rejects a fact absent from the cited user turn. Model and voice frames were simulated.
- Saved My Coach drafts now use S00 in the existing owner transaction. A recovery preview contains the previous coach, recorded time, confirmed course facts and the pending structured question where available. The server binds Continue or Restart to the exact account, browser session, draft revision, coach, scenario and run. Continue and any ordinary coach handoff are committed atomically. Restart preserves the original draft. Clarity restart stays behind its existing fresh-run entry and access checks.
- The Clarity relay now requires a five-minute S00 confirmation inside the authenticated WebSocket entry, before run selection, quota reservation or provider traffic. It binds the browser login, coach, release, day, run, protocol and latest persisted connection. A coach switch additionally checks the owner-confirmed draft receipt. Fresh Play asks the existing app for confirmation before connecting the socket, and no proof is forwarded to Gemini.
- Clarity remains disabled by the existing transport and run-storage readiness vetoes. The new wire and authority checks used synthetic runs. The PostgreSQL fixture exercises draft review and handoff outside the disabled Clarity relay.
- Ordinary authenticated text, streaming, direct Gemini Live token and voice checkpoints now require a shared S00 proof bound to the owner, browser login, logical session, coach and scenario. My Coach and the older Ali Pro bridge use the same app endpoint and browser acknowledgment cache. The acknowledgment contains identifiers only. Text and streaming classify safety and stop boundaries locally before enforcing the proof.
- Direct proof checks passed 538 focused tests and 8 local PostgreSQL/RLS tests. One separate Ali layout assertion fails against elements already absent from the source baseline. No layout change was included.
- Private Acquaintance v5 now extracts eligible volunteered facts without a pending checkpoint through the same Gemini call. Each candidate cites the current human turn and requires its own approval. Topic duplicates, fabricated evidence, and cleared facts are rejected. Free authored playback still has no extraction tool.
- The final local run passed 540 focused tests and 8 disposable PostgreSQL/RLS checks. The freeform integration fixture retained only the fact explicitly approved by the client and then verified its deletion tombstone.
- Ordinary direct transports now require an expiring preparation challenge and a distinct confirmation before minting the transport proof. Continue and Restart from a saved draft bind that proof to the persisted choice and exact owner login. Provider entry rechecks the choice, so a replacement choice or discarded draft invalidates the earlier proof. Routine autosaves keep the owner decision intact. The no-draft and Ali Pro paths use the same preparation and confirmation steps.
- Fresh signed-in ordinary My Coach now displays an inline first-party S00 preview before the runtime starts. The existing greeting resolver sends a matching saved draft into Continue/Restart. Without accessible history, the user explicitly chooses a start without it. An updated recap invalidates the preparation challenge. A confirmed fresh session uses the existing Play control for voice activation after the asynchronous confirmation.
- The local run passed 586 targeted tests and 8 disposable PostgreSQL/RLS checks, including the UI decision handlers in a simulated browser environment and the refusal to mint transport access before the user confirms. This run did not cover physical iPhone, real microphone or the public deployment.
- Next boundaries are native acquaintance transport PR #6011 and Simli. The dry merge with #6011 at `67ab52fd71` had 11 overlapping files, including the removed acquaintance panel. Continue integration through the existing native player and review rather than restoring that panel. Voiced recovery, browser acceptance and LIVE remain unverified.
- GitHub merged native voice PR [#6011](https://github.com/andylitvinov-design/books/pull/6011) as `37440fa69853f4c317adc608ca59a84d37a75518`. The production-branch commit tree matches the reviewed PR head `67ab52fd7179b61688e3cd9629476f0f7bc0e76c`, which passed `hh-merge-check`. This is source evidence for #6011.
- The local #6010 candidate uses that native player and review. Native entry prepares S00 before opening a provider connection and requires an explicit decision. Continue retains the encounter and deadline for the same coach and locale. Restart begins another encounter under the shared profile. The native relay applies the v5 question director, accepts candidates grounded in the saved human turn, and keeps facts pending until owner review. My Page renders field labels for the saved scenario version.
- Open acceptance includes Simli and remaining program and session entry points, authoritative provider eligibility, and authenticated browser and physical iPhone verification on the deployed candidate. Local transport tests use synthetic provider frames. The #6011 merge alone does not establish a live #6010 deployment.
- The integrated native candidate passed 601 focused Node tests and nine disposable PostgreSQL/RLS checks, including login-bound native Continue, stale connection rejection, grounded extraction, exact authored question tracking and explicit skip.

### Remaining entry points

- Vercel resolves the canonical alias to READY [dpl_J9356iZT2AqjyWJGBAPLqbZWRdPE](https://vercel.com/super10/codex-public-book-library/dpl_J9356iZT2AqjyWJGBAPLqbZWRdPE) at `37440fa69853f4c317adc608ca59a84d37a75518`. The English My Coach, program catalog and coaching sessions pages returned HTTP 200. Authenticated microphone, consent and persisted recovery were outside this smoke check.
- Personal Coaching has a second substantive entry through the Brain POST and `coaching/voice/turn`. Both call `personalCoachingBrainTurn`, which checks the active owner session and routes to the existing Brain. Its private encrypted record already has the revision, authored answers, pending follow-up and history. Integrate S00 at that shared boundary and use the existing revision transaction for Continue and Restart. Ordinary Personal Coaching currently opens a saved active course immediately. Start returns the existing active or paused course, so Restart needs an explicit decision that archives the current traversal.
- Daybook Coach issues and resolves owner-selected journal or goal tickets. It contributes optional context after existing grant checks. The ticket path has no generation or conversational session. Its existing My Coach consumer enters through the My Coach transport gate.
- Simli accepts assistant audio from an existing coach or Ali reply through an admin-only, non-personal pilot. This renderer does not accept human dialogue or invoke the coaching director. The substantive coach and Ali calls remain the entry points for S00. No private history should be added to the pilot. Mandala voice studio and video composition use distinct tools rather than coaching sessions.
- 68 additional focused tests passed across Personal Coaching voice, Daybook tickets and consent, and the existing Simli and Ali video paths. Those tests cover current behavior and do not supply missing Personal Coaching S00 acceptance.

### Personal Coaching S00

- The Personal Coaching page displays existing progress and the authored pending question before Continue or Restart. The existing selection and context review serve the fresh entry. The same encrypted course store commits session choices. Continue retains the saved traversal and restores the paused course. Restart pins the existing program and archives the prior traversal while creating a fresh question queue.
- A short-lived challenge binds the exact private revision and browser login. The resulting grant binds the active course to that login. Authored mutations and both Brain transports enforce it. Safety and explicit model-free stop responses run before the Brain grant check. No new storage surface or inference call was added.
- Local PostgreSQL demonstrated rejected start and ordinary answer without a grant, safe crisis response without a model call, cross-login rejection, a preserved Continue, and Restart with archived answers and invalidation of the previous grant. The public deployment and real voice acceptance for #6010 are outstanding.
- Final local check for this change passed 663 focused tests, the disposable integrated coaching PostgreSQL suite, and JSX/JavaScript parsing.

### Adaptive method continuation

- Ordinary My Coach Continue now restores conversational evidence from the exact owner-approved draft into the existing authenticated method session. Only completed customer turns contribute. The method session binds the persisted recovery decision at registration and on text, stream, direct voice and voice checkpoints. Historical evidence can identify covered topics and a no-advice boundary. It cannot approve a new action, deadline, feasibility check or completed review.
- A receiving coach uses a method available to that persona. The encrypted protocol keeps its original method and speaker attribution. Restart keeps the old draft and opens a method session without its recovered evidence.
- The Director targets missing evidence within a partially covered step. In GROW and TGROW, an existing example with missing constraints directs the conversation to the barrier. The authored question selector and model prompt alternatives cannot fall back into a covered topic when the remaining options have already been asked. Direct Live initialization receives the restored method position and open topic identifiers without the old private transcript.
- Repository guidance now requires S00 on new coaching paths. Regression coverage checks that the shared scenario validator rejects definitions without S00.
- Local evidence includes 756 focused tests, nine isolated PostgreSQL/RLS checks, and syntax parsing. GitHub reported no matching open #6010 PR and production source remained at `37440fa69853f4c317adc608ca59a84d37a75518`. The native provider and iPhone acceptance for the #6010 candidate remain open, as does end-to-end coverage for all distinct program and modality gates.

### Structured program and profile entry

- The draft-backed thematic checkpoints and the private profile now enforce S00 in the same transaction that reads the authoritative draft and advances its revision. A new or restarted protocol is tied to the confirmed logical session when its first checkpoint is saved. Continue checks the exact saved choice and browser login. A historical Clarity checkpoint requires its persisted Continue choice, while the current Clarity release retains its native relay, run and practice gates.
- The shared thematic gate covers the eight Goal topics and the restored four-topic Business archive. The current eight-session Business Daybook is self-guided with a separate human consultant request. The Anti-Stress Daybook uses self-guided practices. The three Anti-Stress supervisor scenario IDs currently have criteria definitions without a dialogue route. These source distinctions are relevant to coverage and do not prove authored AI execution for those criteria.
- The local candidate passed 786 focused tests and ten PostgreSQL/RLS checks. The PostgreSQL fixture rejects missing S00, a mismatched protocol, a second grant minted for the same protocol, another login, and a fresh grant against a pre-existing legacy draft. It also verifies the thematic pending question survives Continue and that the previous grant can no longer advance it.

### Multiple topics in a thematic reply

- The first-party thematic gate keeps literal, unambiguous clauses from a client reply as provisional answers to other authored topics. It matches exact localized topic labels and conservative first-person cues that identify one topic. Conflicting, already handled, unsafe and practice-related items are excluded. Existing order and mandatory practice/consent gates still apply.
- When an eligible topic becomes current, the existing form can reuse its literal quote from the encrypted draft. The client submits that answer explicitly and confirms it through the regular field-bound echo before durable review progress advances. The source turn remains in the same protocol. The implementation adds no model call, table or provider transfer.
- The 788 focused tests include multiple topics, conflicting clauses, and RU/EN/ES. Ten isolated PostgreSQL/RLS checks include a provisional Goal answer surviving Continue and remaining unconfirmed after the client selects it for the next checkpoint.
- Canonical Vercel Production environment metadata was read with decryption disabled. It lists `HH_GEMINI_FREE_API_KEY` and names for two approval variables. It does not list `HH_GEMINI_API_KEY`, `HH_COACH_ACQUAINTANCE_ENABLED`, `HH_MY_COACH_GEMINI_LIVE_ENABLED` or `HH_MY_COACH_GEMINI_DIRECTOR_BRIDGE_VERIFIED` for the project. The native Acquaintance configuration requires those gates and a separate private key; the free credential is ineligible for client audio. No credentials or flags were changed. Real provider acceptance needs a provisioned and authorized private route with the existing cost approval.

### My Page recovery and progress

- The private My Page profile and native S00 use the same authorized projection for the 22 topic statuses, the outstanding question and remaining time. My Page shows confirmed, awaiting confirmation, awaiting answer, partial, skipped, private and open topics. Data hidden by account permissions is absent. The existing owner edit, remove, review and history controls remain in the same card.
- An eligible active introduction links to the previous persona and locale on the session page. The URL contains a public continuation intent and no protocol, account or encounter identifier. After authenticated loading, the session page prepares S00 and shows Continue or Restart. It cannot start a new encounter from an expired or ineligible continuation link. An active introduction with no authorized private voice route shows an unavailable state.
- Local evidence includes 791 targeted tests and 10 PostgreSQL/RLS checks. The PostgreSQL fixture compares My Page with S00 topic by topic, verifies the same pending question, checks the review state change and rejects a continuation link for another account. GitHub still reports no matching open #6010 PR. Production source is `37440fa69853f4c317adc608ca59a84d37a75518`; the candidate and its authorized browser and device checks remain outstanding on LIVE.

### Release candidate preflight

- The existing coaching release entry now runs S00, scenario validation and native Acquaintance wiring. The complete `npm run test:coaching:release` passed all 1,208 tests after materializing the tracked media and workflow fixtures in the isolated checkout. Changed-source ESLint was clean. The full source preflight passed syntax checks and TypeScript against production source `37440fa69853f4c317adc608ca59a84d37a75518`.
- Production branch protection currently requires `hh-merge-check` from GitHub Actions app 15368, enforces review-thread resolution and forbids force pushes/deletions. Ruleset 26269892 is active and scoped to that branch. GitHub repeated search found no matching open #6010 pull request or proposed task ref before publication.
- The candidate remains subject to all current protected checks and the hourly production publisher. Local checks establish source behavior. Real private Gemini eligibility, an authorized browser session and physical iPhone evidence are still required for F6. The shell's selected Google Cloud project is EzoHata and was not used for Holistic House.
- The real My Page React component rendered in local Chromium and WebKit at 390×844 with synthetic data. Both displayed 22 topics, the pending question and the S00 link and issued only the scoped read request. This browser probe did not exercise production authentication, CSS layout comparison, device audio or provider calls.
- The protected branch readback exposed a discrepancy. Classic protection requires `hh-merge-check` from GitHub Actions App 15368. Both the hosted ruleset read and effective branch rules for 26269892 return an empty required checks array. Routine releases do not change protection settings.

### Native acquaintance handoff

- Continue now permits the same active introduction to move to another authorized coach in the original locale. The same encrypted encounter ID, cumulative protocol ID, pending question and hard deadline remain authoritative. Changing the locale requires a fresh Restart decision.
- Switching coaches revokes the old relay binding immediately. Its lease marker gives the new connection the existing consent grace period. The prior transcript stays in the archive with its speaker attribution, and the receiving provider gets the pending question and reviewed context through the established consent gate. Approved facts retain their source coach.
- A regression reproduced the old same-locale handoff rejection on the published draft. The corrected candidate passed 1,215 release tests and 11 disposable PostgreSQL/RLS checks. The latter verifies the hard deadline, previous relay invalidation, and distinct attribution after final review.

### Reconfirming time-sensitive topics

- Acquaintance v5 marks previously confirmed feelings, concerns, challenges, needs and priorities as due for reconfirmation after 24 hours. The product brief does not set an interval. This implementation uses one day for those five current-state fields and preserves stable facts, explicit skips, private tombstones and the active question checkpoint.
- My Page keeps the saved historical value and shows its reconfirmation status. S00 and consented coach context omit the aged value. The authored question selector can ask about the topic again without an extra model call. The original protocol and review requirements still apply.
- The candidate passed 1,235 coaching release tests, 12 disposable PostgreSQL/RLS checks and changed-source ESLint. The integration test advances the server clock across the boundary and compares the owner view, S00 and the provider projection.

### Spoken S00 recap

- Returning native Acquaintance, saved My Coach drafts and Personal Coaching use the same inline controls to read the authorized recap before the user makes a recovery choice. Playback includes the exact next question when the existing recovery view identifies one. The Russian, English and Spanish prompts match the available actions. A bound Clarity run offers Continue alone. Personal Coaching derives its next question from the saved follow-up or the same saved answers used by Continue.
- The readback uses the existing local-device speech implementation. Playback begins only on an explicit tap. There is no remote voice fallback, microphone capture, provider call or change to the authorized session voice. Choosing Continue or Restart cancels the readback before invoking the existing recovery action. Text remains available when there is no matching local voice.
- Local Chromium and WebKit exercises with synthetic records and stubbed device voices covered all three locales, Continue-only, immediate cancellation on both choices, a missing local voice and zero network requests. The coaching release suite passed 1,236 tests. Audible playback on physical iPhone and authorized production acceptance remain outstanding.

### Stopping point in ordinary My Coach drafts

- The revision-bound S00 preview now shows one exact terminal question from the last saved coach turn in an ordinary draft. It recognizes English, Russian and Spanish sentence boundaries. Questions from interrupted, private-context, safety or stop turns are excluded, as are multiple questions and drafts with a later user turn. Authored course and profile checkpoints retain priority.
- This readback is visible only in the existing private S00 preview and can be read aloud on the device. It does not create an authored checkpoint, move the method forward, or add previous dialogue to provider context. Continue still restores the same transcript and revision for the local dialogue to use.
- The release suite passed 1,265 tests. Twelve disposable PostgreSQL/RLS checks include the exact question in cross-coach S00, rejection for another account, and preservation after Restart. Changed-source ESLint passed.

### Explicit skips across Acquaintance traversals

- A saved skip stays excluded after Restart and a coach change even when the owner has only encounter-level consent or starts without profile reuse. An authorized unreviewed encounter carries its exclusions into a replacement traversal. Older confirmed facts remain in the private profile and do not count toward the restarted traversal.
- The question queue still checks deleted profile entries independently of fact reuse. Both provider response paths reject volunteered proposals for skipped topics. An explicit owner edit can clear a skip. Removing that edited value restores the deleted-topic exclusion.
- The PostgreSQL regression reproduced the skipped name question being asked again after a cross-coach Restart. The corrected candidate passed all 12 PostgreSQL/RLS checks, including rejection of a volunteered candidate, explicit owner reopening and a later deletion. The release suite passed 1,265 tests and changed-source ESLint passed.

### Removing an active Acquaintance question

- Deleting a profile field in My Page now retires its pending question and any linked in-flight turn within the same account transaction. Guided text receives the next authored eligible question or closes for review. A native relay is reauthorized with a fresh connection binding before it continues. Continue retains the original encounter and deadline.
- The owner keeps the private transcript. New provider context excludes the transcript prefix that can contain the removed data, including on native reconnect. The relay's existing consent grace period and the account's consent checks still apply.
- PostgreSQL reproduced the retired question resurfacing in both native and guided sessions. The corrected candidate passed all 13 PostgreSQL/RLS checks, including exact deadline preservation, revoked old relay, no old history on reconnect and successful answer to the replacement question. The release suite passed 1,265 tests and changed-source ESLint passed.

### Explicit text and local voice commands for S00

- Returning users can confirm the currently offered Continue or Restart choice using a localized command as well as the existing buttons. The command is matched in memory by exact phrase and only the allowed choice identifier reaches the existing revision-bound confirmation. Negated, ambiguous and unavailable commands keep the S00 screen open.
- Voice input is offered only when Web Speech confirms an installed on-device recognizer for the current locale. A user gesture starts a short, one-shot capture. The choice is accepted only after recognition ends, and no audio or transcript is sent by the app. Browsers without that capability retain the field and buttons. No language model download is initiated.
- Chromium and WebKit exercised the real S00 controls with synthetic text and stubbed recognizers, including no remote fallback, low-confidence and ambiguous results, cancellation and no network activity. Real microphone behavior on the physical iPhone remains part of F6.

### Whole-turn evidence in private Acquaintance

- Native Live and checked text or audio now take the maximum from the authored v5 topic count. The older pins retain their original payload limits. A newer turn can propose one literal fact per eligible topic within the existing turn and frame bounds. Candidate validation, consent and owner review still govern durable writes.
- An unclear answer to the current question can leave that question in clarification while distinct, independently grounded facts from the same source turn enter review. This selection adds no generation, quota reservation, or storage surface. The model-free guided text path still handles its issued question through its existing local logic.
- The relay regression accepts all 22 distinct topic slots and rejects a batch of 23. PostgreSQL exercises five real quote matches plus an invented quote on both native and checked text paths, preserves one unresolved checkpoint while retaining an independent candidate, and saves only the owner's selected field. The release suite passed 1,268 tests and PostgreSQL/RLS passed all 15 checks.

### Whole-turn evidence without a model

- Guided text uses the same literal clause matcher as thematic checkpoints. The v5 adapter recognizes all 22 authored topic labels in Russian, English and Spanish. Explicit first-person cues can bind additional statements about work, feelings, goals, priorities and other supported fields in ordinary prose. Exact source quotes are retained. A compound response without an isolated answer keeps its current question open.
- The question queue still applies skips, tombstones and existing coverage. Observing a protected label helps isolate the current answer and never creates a candidate for the protected field. Conflicting values remain unresolved. Each eligible candidate links to the original human turn and reaches the existing owner review. The guided path reserves no model quota and opens no provider connection.
- Disposable PostgreSQL/RLS passed 16 checks, including all three locales, five facts from one response, rejection of a deleted field and conflicting values, exact transcript retention and persistence of only the selected occupation.

### Authorized next question before native Live speech

- For v5 human turns, the existing fact tool now obtains its next authored question from the owner-bound server state before replying to Gemini. The selector applies the same literal-evidence rules as the atomic transcript commit in a read transaction. It carries the current revision and never writes facts or advances stored progress. An exact pending question stays assigned until the user answers or skips it.
- The provider sends input transcription independently of other frames. The relay allows up to 250 ms for captured text. A missing transcript, an interrupted or superseded tool call, or the start of final review prevents a new question from being authorized. Older scenario pins keep the existing cue flow. The existing PCM path and quota reservations remain in use.
- Local relay tests cover tool-before-transcript ordering, timeout and cancellation. PostgreSQL covers skipping two exact covered fields, ignoring a forged quote, reading without writes, the consent-bound revision and the review cutover. The public release and real provider timing remain to be validated in F6.

### Saving a native reply with delayed input transcription

- When the relay has evidence of human speech but Gemini completes its reply before the committed input text arrives, Acquaintance v5 holds the archive write for up to 250 ms. A final transcript within that window joins the coach reply and its literal fact proposals in the existing revision-bound transaction. Audio still streams immediately.
- New voice activity, model output for the next turn, or explicit Stop ends that wait. Without committed user text the relay saves only the coach reply and drops unsupported proposals. A late spoken stop within the window takes the usual stop path and clears the corresponding coach reply from the record.
- Local regressions use synthetic provider frames. Provider signal availability, real transcription timing and physical playback remain part of F6.

### Method-session start and Wave entry points

- The ordinary My Coach method-session endpoint now requires the already confirmed S00 proof before allocating a method cookie. Fresh Start, Restart and Continue use the same coach, course and scenario binding as subsequent dialogue. Continue restores method history only from the authorized draft. The browser sends it with the existing handshake, and a direct request without it cannot start the method.
- The Wave audit found substantive branches in `app/api/holistic-agent/turn/route.js` and `components/holistic-agent-chat.tsx`. Signed-in Friend and the selected goal, consultation and therapy journeys can answer without S00 using the rules engine and the submitted history. Guest Friend and the optional preliminary interview also have browser-local paths. The preliminary interview's separate opt-in does not restore a protocol. These paths still need F5 acceptance, including clear memoryless start for guests and owner-bound recovery for compatible saved sessions. The public informational assistant and urgent safety replies use separate eligibility.

### Wave recovery before selected Ali conversations

- Web Ali Friend and the selected support, consultation and goal journeys now prepare S00 before the first authored question. Signed-in rules turns require a grant for the exact authenticated login and journey. A guest explicitly starts without saved history on the device. The safety branch runs before grant enforcement, including during the browser-only preliminary interview prompt.
- The encrypted Wave archive has no scenario identifier on older pairs. Continue is available only when the latest consented pair exactly matches an authored opening or goal checkpoint for the selected journey. That pair is returned after confirmation, and its question is available in the recap. Restart clears the working transcript and leaves the archive available. An unclassified archive, including legacy Friend turns, offers a memoryless Start. An erased or replaced history grant immediately invalidates continued server dialogue.
- The change uses the existing S00 signer, private archive, rules engine and localized recovery controls. Confirm sends only the chosen action and challenge. It adds no model call, migration, or retention. Durable Wave protocol IDs and thematic evidence beyond legacy checkpoint recovery remain open, as does authenticated browser and production acceptance.

### Resuming verified Ali conversations

- A verified Friend, support, consultation or goal reply can now travel through the existing opted-in archive with a short-lived receipt. The archive validates the exact pair, turn, signed-in browser, protocol and current consent revision under the existing account lock before encrypting the additional metadata. An ordinary untagged pair never creates verified scenario progress.
- Continue restores up to six recent pairs from the same saved protocol and uses the original protocol ID. Restart starts a fresh protocol and preserves the older archive. The first verified exchange records the mode and time of the choice. The standard archive view continues to show only conversation text. Existing expiry, consent, erasure, idempotency and size limits apply.
- The source supports legacy exact checkpoints where available. Older Friend transcripts without server-issued metadata still use a memoryless Start. The same-project production history switches, broader Wave topic extraction and authenticated production and device acceptance remain open.
- Disposable PostgreSQL verified encryption, rejection across accounts or after changing a signed reply, idempotent append, same-protocol recovery, and invalidation after withdrawal and re-enabling consent.

### Recovering the selected Ali goal stage

- The signed goal choice carries the current authored stage and its topic independently of the six-pair display window. Recognized replies from the goal route update that checkpoint and preserve the original authorization expiry. The opted-in archive encrypts the checkpoint with its verified pair.
- Continue shows the recovered stage and outstanding question before restoring the same protocol. Later turns use that stage when recent text omits its original marker. An explicit stage selection still takes precedence. Restart clears the checkpoint, and a new goal menu clears a finished stage selection without dropping the private archive.

### Retaining the client's advice and question boundaries

- Signed-in Friend, support, consultation and goal conversations keep the explicit advice and question preferences in the same signed session state and encrypted Wave checkpoint. The currently verified human message may change these preferences. A browser flag or old turn within the transport's text window cannot erase a saved restriction.
- Continue restores the preferences independently of the recovered text window. Restart begins without previous restrictions. Earlier archives can recover explicit preferences that still appear in their authorized reply pairs. Urgent safety handling remains ahead of this check.

### Preserving which goal questions were asked

- The signed checkpoint remembers authored follow-up slots across all seven stages of the current Ali goal topic. Only the exact question sent by the server marks a slot. Switching locale or revisiting a stage during the same pass retains the previous slots after the transcript window rolls forward.
- Continue restores the slots from the encrypted checkpoint. Restart and opening a fresh goal menu clear them. An exhausted stage offers a pause or another stage without adding a question. Asked slots are distinct from answers and do not certify topic completion.

### Applying S00 to inferred web continuations

- The existing native web fallback may recognize a supported journey from earlier dialogue when a request does not identify one. It now verifies the exact lane before producing any scoped reply and rebuilds the answer with the signed stage and conversation preferences. Public informational answers retain their existing flow.
- If S00 is needed, the server includes the permitted journey identifier. The browser opens the existing recovery controls and retains the unsent draft. Its generic local fallback cannot start a journey independently. The dormant legacy Ali Pro selector was confirmed to have no activation in the current interface.

### Scoped S00 in Telegram

- After the bot's existing chat consent, an inferred goal, support or consultation journey requires an explicit choice in the same encrypted Telegram session. The displayed one-use command binds the chosen mode to the current offer for five minutes. Existing sender, update, consent, safety and post-commit delivery checks still run.
- Continue preserves the current protocol and restores the recent question, goal stage and preferences when available. Start and Restart open a different protocol. Older tagged replies remain inside the existing bounded transcript and are filtered out of the new scenario. Legacy untagged history is eligible only when its last reply matches an authored entry for that lane.
- The worker uses the same S00 path after consented voice transcription. The choice itself uses a typed Telegram command. Public information and urgent help retain their independent routes. No live Telegram message was sent during verification.
- The encrypted offer can hold the text that triggered S00. The bot replies to that text and records the pair in the chosen protocol after confirmation. Menu selections still open their authored menu. Expired offers cannot replay the text.
- For voice, the held text is the existing transcription. Confirmation checks current voice consent, and turning voice off clears the held offer. This path makes no second transcription request.

### Coverage from a Wave goal reply

- One reply can supply a first action, obstacle, resource, progress signal or observed progress. Clearly identified self-reports mark the matching authored questions as covered. Questions about other aspects remain eligible. Conflicting or undecided statements leave their field open. Quoted speech and requests to repeat are excluded.
- The web receipt and Telegram context carry the same coverage in the existing goal checkpoint. Continue restores it independently of the transcript window. Restart or changing the goal topic clears it. The checkpoint adds coverage indicators only. The original words stay in the existing private transcript.

### Browser preliminary interview

- The optional browser interview opens the existing S00 controls for signed-in users and guests. This browser-only interview offers Start without history. After that choice the separate interview consent appears. The first authored topic question follows only after consent.
- A new interview clears prior local-only turns before collecting answers and uses only temporary browser memory. The existing local safety response can still be shown while either choice is pending. No account history or provider request is needed.

### Telegram preliminary interview

- After purpose-specific consent, the bot offers S00 before the first authored question. Reopening an active interview keeps the current encrypted progress until the client chooses Continue or Restart. Continue restores the current topic and pending authored question. Restart opens a fresh protocol and resets the unsubmitted draft.
- The offer uses the existing one-use Telegram choice in the same verified session. It contains the authored question and choice only. Incoming answers wait for confirmation. Urgent help, STOP and voice withdrawal retain their existing checks. Reopening a prepared summary returns to its existing review. Sending it still requires a separate decision.

### Multi-topic preliminary answers

- The browser and Telegram use the same existing literal evidence matcher as guided programs. The preliminary interview separates situation, aim, barrier, impact, attempts and requested support when they are explicitly stated in one turn. It records only the client's words in the existing draft fields and asks one question about the first unresolved topic.
- Conflicting or uncertain statements leave the affected topic open. Commands, quoted speech and client questions do not become draft facts. Telegram continues with the same encrypted coverage after S00. The browser keeps its existing session-only scope, and review and send consent remain separate.

### Telegram chat and support quiz entry

- Chat with Ali and the conversational paths from the support quiz use the existing S00 choice after chat consent. The first exact opening question follows Start. Reopening the same entry preserves the current encrypted protocol until explicit Continue or Restart. A different quiz selection opens its own consent flow.
- Ordinary replies, including catalogue and fallback replies, carry the current protocol ID in the existing encrypted history. Continue filters to that history, while Restart starts fresh. An expired or suspended protocol provides no transcript to the worker until the next choice. Voice withdrawal, end-chat and urgent help retain their paths while the offer is pending.

### Telegram free diagnostic

- Purpose-specific consent opens S00 before the first free diagnostic question. Continue restores the current draft, the authored question and any retry state. If a legacy draft reached review with missing required answers, Continue returns to the first missing required field. Restart replaces the interview draft and keeps the existing owner-notice deduplication.
- Reopening a case in the drawing, questionnaire, review or submitted phase returns to the existing package flow. The recorded media and form receipts and consent to send stay attached to the same case. A stale chat choice cannot replace committed progress.
