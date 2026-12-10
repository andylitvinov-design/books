# My Coach: capture first, recheck separately

Owner request, 9 December 2026: retain the draft conversation before extracting,
checking or correcting the protocol. An incomplete review must not erase or
prevent the first saved copy. This updates earlier native guidance that limited
first-party persistence to approved neutral fields; provider restrictions and
explicit confirmation of those fields remain unchanged.

## Existing storage, separate meanings

The ordinary conversation continues to use the existing encrypted
`my_coach_protocol_drafts` record and its original identity, revision and release.
`draftReviewProcessing` records whether deterministic rechecking covers the
current raw source. Review failure retains that source and the prior internal
review, while withholding a stale review from the current verified projection.
Exact checkpoint retries, owner protocol page reads and explicit continuation
reprocess it. Preparing the start/continue choice derives the current review in
memory without changing encrypted source, revision or clocks. The first
confirmed continuation stores the review with that decision's new revision;
an exact replay returns the committed result without another write.

Native voice now keeps an additional raw layer in the existing encrypted Daybook
notes. Append-only `HH_NATIVE_DRAFT_V1` metadata and its rendered transcript must
match on every write and independent readback. Every part binds the original
attempt, course, edition, locale and actual coach. The original `native-practice`
note remains the separately approved protocol. No new database table, provider,
background service or release workflow is introduced.

Raw native notes are excluded from automatic coach memory and the explicit
Daybook provider excerpt. They do not prove permission, correctness, completion
or course credit. The start notice describes first-party draft persistence.
Existing RU/EN native voice admission and ES availability remain unchanged.

## Failure paths

| Failure | Recovery |
| --- | --- |
| A natural coach reply combines a short response with the exact authored question | Ordinary thematic review recognizes only the literal question suffix, then independently requires the original answer, exact echo and settled explicit assent. Ambiguous fields across languages, quoted or hypothetical questions, ratings and consent remain excluded. |
| A newer parser discovers an earlier field after a later field was acknowledged | Revalidate the stored source-bound review, preserve every acknowledged event and revision, then append newly recoverable fields. A later confirmed answer to the same field cannot be replaced by its earlier source. |
| An unfinished client answer passes through save, readback or review | Retain its immutable `interim` flag. Reload cannot turn partial source into a confirmed answer; a later finalized utterance remains a separate source turn. |
| An identical final Save is retried after the review parser changes | Carry only the exact already-archived review after validating the same scope and source. Retry cannot enrich or replace an immutable archive. Active drafts still receive deterministic rechecking. |
| Final microphone caption arrives before model completion | Stage final input immediately; lifecycle boundaries drain only explicit finalized input. |
| A final microphone caption and semantic rejection arrive in one completion packet | Retain the microphone-filtered literal input before semantic filters or a Director early return, then append the independent rejection status. |
| Stop, park, page departure, reconnect or transport error | Preserve final input before resetting observers; incomplete coach output stays marked interrupted. |
| A microphone hypothesis is unfinished when the turn or connection ends | Preserve the known filtered text with `inputIncomplete: true`; never treat it as a completed answer or permission. |
| A later upstream or language rejection invalidates an already buffered fragment | Keep the previously admitted words as incomplete raw text, then record rejection; exclude the new rejected packet's text. |
| An admitted microphone caption exceeds the recognition reducer's length limit | Retain the literal source in bounded incomplete fragments without expanding answer/consent recognition. |
| A final caption is subsequently rejected | Preserve its original text and an append-only rejection boundary; do not turn it into a field candidate. |
| Network request never resolves | Bound each write/readback; later revisions still stage independently. |
| Daybook rejects a write/readback with HTTP 429 | Keep the exact immutable operation and wait the full 60-second allowance window. New words and progress still stage locally, but cannot cancel the cooldown. Raw and reviewed writers retain three bounded automatic retries; the final cooldown alone sends nothing. Only an exact ACK retires a queued revision. |
| Browser closes after local staging | Same-owner encrypted IndexedDB operations replay in original revision order. |
| Server committed but its response was lost | Reuse the exact operation; authenticated readback may retire only an exact saved source prefix. |
| Ciphertext removal fails after acknowledgment | A later replay verifies the saved prefix instead of creating a new attempt. |
| Browser storage is unavailable | Attempt ordinary server persistence and show an unconfirmed error until actual acknowledgment; never claim local durability. |
| IndexedDB opens or transactions never finish | Bound the storage wait, abort a stalled transaction, close any late database handle and allow an independently acknowledged server save. |
| Account changes or authorization expires | Abort the old writer; retain ciphertext for its owner and recover through fresh authenticated requests. |
| User explicitly discards an ordinary draft while offline | Persist an encrypted id-only discard intent; replay deletion before any draft writes. |
| Server confirms deletion | Retire only the deleted identity; never recreate it from the pending queue. |
| One unrelated native draft has a conflict | Scope recovery to the selected practice/attempt; leave other drafts intact. |
| Native raw text exceeds a note's size | Rotate immutable numbered parts; reserve closing capacity before stopping new input. An unaccepted literal append remains available for retry and cannot be reported saved or safely transferred. |
| Native cursor says complete but required saved answers are missing | Resume at the first genuinely missing field using the original protocol and clock. |
| An opening reply was not recognized by the ordered scenario reducer | Independently recheck later informational answers against the shared authored/known-wording binding and existing validators, without restoring consent or moving the runtime cursor. |
| A different coach continues the same Clarity attempt | Keep a preceding complete answer in its original question context, then clear transient bindings. The new coach's first words cannot answer the previous coach's outstanding question without a newly delivered question. |
| An answer is followed by an independent reply without another question | Keep both literal replies; bind the observed question only once and leave the independent reply unassigned. |
| A correction cue is ready while the socket is busy or another cue takes priority | Retain the one-shot fixed background accent until successful idle delivery. New input, changed field evidence or lifecycle boundaries invalidate it. It never opens a model turn or blocks speech. |
| Late raw words follow a fully closed native protocol | Recheck before opening another call; show an inline review of the same closed note without microphone, token or extra session time. |
| A newer attempt hides an older raw conversation from latest-session discovery | The original Daybook raw card can recheck that exact attempt and all its parts, independently of newer sessions. |
| More than 1,000 newer diary entries precede the selected attempt | Follow checked pagination to the original attempt without a fixed page cutoff; retain only its bounded parts and resume the same page after a temporary rate limit. |
| A read for rechecking never returns | Bound and cancel the read, reject late results and show an unconfirmed retry state. |
| Final ASR is stored before an ordinary accepted turn completes | Keep it provisional; only an exact subsequent client completion can settle it for automatic informational saving. Stop, interruption, safety and Phase 0 drains cannot create that completion. |
| A later acknowledged recheck invalidates an automatically saved answer | Reconcile only the controller's current automatic ownership through the same canonical CAS queue; preserve all original raw words and manual/historical decisions. |
| The user manually confirms the same text that was previously saved automatically | Record the manual decision independently of text equality so later automatic correction cannot replace it. |
| A raw acknowledgement arrives after voice-session cleanup | Drain the captured, opted-in attempt through its original controller after raw storage and recheck. Never reopen the microphone or a historical controller. Account change, deletion and replacement cancel its authority; acknowledged history with missing earlier chunks stays manual-only and cannot block the next Start. |
| Private Profile V3 action commits but acknowledgment is lost | Replay an encrypted exact request ID receipt; never execute the structured transition twice. |
| Profile action never committed | Keep the exact submitted answer locally; only an explicit Continue with matching source/question may rebind its revision. |
| Preparing or retrying a start/continue choice encounters legacy or pending review metadata | Derive the preview without any persistent change. Reprocess once within the explicit decision CAS, bind it to the new revision, and keep exact decision replay byte-for-byte read-only. |
| A newly admitted coach module uses its own opening questions | Include its admitted question bank alongside historical questions, preserving early name evidence and preventing a short answer to another gate from granting permission. Held modules remain unavailable. |

## Recheck and confirmed answers

Native recheck runs locally over validated raw parts using the existing scenario
capture, shared scenario question binding and field validators. It creates candidates only.
A later invalid correction invalidates the earlier candidate for that same field;
the original and corrected words remain in the append-only source. It cannot set the
runtime cursor, readiness, practice permission or provider history. It runs after
capture, on returning to the page, after retry and when recovering the original
attempt. A closed-note review compares exact candidate values and revisions.
Neither device time nor the note's update time proves that a field was reviewed:
technical clock/cursor writes can advance the latter without confirming an answer.

The existing explicit answer-confirmation controls save accepted corrections to
the canonical reviewed note. A review-only writer cannot change Phase 0, elapsed
time, ratings, practice permission or turn a closed attempt into a resumed voice
session. Starting a new call keeps the old transcript; its review bypass is bound
to the freshly read canonical and raw revisions.

Uncertain recognition remains raw evidence even when an `unanswered` marker is
later absent. It cannot satisfy opening consent, a reviewed course field or a
batch confirmation. Existing privacy and safety gates remain in every transport.

## Validation and release evidence

The pinned Clarity scenario's `optional` and `P2` priorities survive the native
protocol projection. Optional informational points stay visible, capturable and
available for explicit correction, but do not hold the stage rail, recovery queue
or required-coverage completion open. Leaving one unanswered creates neither an
answer nor a skip. The persisted checkpoint remains intact for provenance;
the current recovery target selects unresolved required work. Voluntarily
answered optional points remain capturable and reviewable. Missing or unknown
priority and permission/readiness gates remain required. Authored release
bytes, field identities and the Relax consent/practice reducers are unchanged.

Deterministic regression tests cover a complete 60-second rate-limit window,
later locally staged answers and progress, ordered idempotent readback, bounded
retry exhaustion and account close. Separate actual pinned Clarity fixtures cover
Days 1–3, RU/EN, required gaps, omitted optional fields, cross-coach recovery and
late explicit review. These are synthetic checks; they do not establish that a
specific reported phone session hit a rate limit or prove microphone acceptance.

Regression coverage lives in the existing coaching/Core/Specialist suites:
ordinary encrypted queue and explicit discard; raw/native recheck and final
caption lifecycle; original-attempt and cross-coach recovery; Daybook contracts,
readback, export and provider privacy; Profile V3 receipts; closed-note review.
The existing Practice browser script and the actual App R1 Chromium/WebKit
runner also include a synthetic real IndexedDB/WebCrypto close/reopen fixture.
The latter executes in the existing network-isolated Playwright container;
source-only Practice checks do not count as browser execution.

PostgreSQL integration fixtures exercise actual encrypted writes, readback,
CAS, receipts, deletion and owner separation. Synthetic tests are not evidence of
a real microphone conversation, physical iPhone playback or production delivery.
The PR records the actual runs. LIVE requires protected merge, the existing
hourly production publisher, READY deployment and canonical release-evidence SHA.

## Owner clarification — distinct dialogue, draft and final layers

The encrypted append-only transcript is the source of truth. The profile's recheck
now exposes a separate field-grouped draft history (including rejected recognition,
unresolved and unassigned replies) and all saved transcript parts, alongside the
canonical reviewed entry. The field history is a deterministic projection of the
same durable source, not a second database or provider memory. A repeated paired
caption is shown once; every independent reply stays in its original order. An
observed authored question or a fixed, reviewed scenario wording variant binds a
field; ambiguous utterances remain
unassigned and interrupted questions cannot bind a reply. A candidate is not an
approved result. Account checks, encryption and CAS remain mandatory; permission,
ratings, disputed and historical corrections keep their separate approval gates.

The background Director forwards every recognized repair reason, not just special
permission/feedback/gap cases. It sends fixed public field IDs and reason-specific
advice at the existing idle boundary: respond to the person, clarify the same
point once if welcome, and leave it open if unclear. It never sends the raw answer
or starts a separate mandatory model turn; a voluntary further clarification is
captured and rechecked again. Stop, reflection, consent and practice boundaries
are preserved. No additional provider calls, schema or paid services.

## Automatic promotion after verified raw storage

A trusted voice start/continue enables the disclosed first-party automatic
informational save by default, with an in-session opt-out. Promotion runs only
after the raw writer's exact acknowledgement, complete current recheck and
settled input bound to the delivered authored/known-wording question. A provisional final ASR fragment (even
when it yields a provisional candidate), rejected recognition, ambiguous field,
permission, safety/readiness, rating, score, explicit skip or manual exclusion
cannot enter this automatic path. New ordinary fields use the existing canonical
reviewed saver; a newer independently captured correction to an automatically
promoted field may replace that field within the same runtime. Historical or
manual approved answers are never silently overwritten; their corrections stay
available for explicit approval. Closed historical attempts retain their existing
review-only guard. No new provider calls, data tables or consent bypass.

Automatic provenance belongs to the existing canonical controller for this
runtime. A manual confirmation takes ownership even if its text is identical to
the prior automatic value. A later raw recheck can withdraw only a value still
owned by that automatic path; it cannot manufacture a manual skip or erase a
manual/historical answer. Retraction and any eligible replacement share the
existing revision queue. Stale raw callbacks cannot restore an older value.

The raw-first recorder emits the original finalized input before semantic
filters. Only the normal accepted completion path may add its exact paired
client completion; an assistant-only record cannot settle recognition. Thus raw
retention survives an early return while automatic final saving remains tied to
the complete, acknowledged and currently validated source.
## Current answers, wording variants and display freshness

Live capture, raw replay and source-history projection share one question matcher.
Known informational wording is limited to the pinned Clarity and compact Relax
scenario tables and admitted languages. Its `wording_variant` provenance can
qualify for the existing automatic path only after every ordinary evidence gate
passes. Historical `paraphrase` and unknown binding kinds remain review-only.
Quoted, indirect and hypothetical question prefixes do not identify an answer
field, including when an otherwise valid question has a short listening coda.
Permission and rating questions retain their separate, stricter rules.

The latest valid paired reply owns the current candidate and source sequence.
A later failed or withdrawn clarification invalidates that current value without
removing original transcript words or historical/manual decisions. A full replay
updates displayed rows and answer history only when its event count matches the
current recorder. An attempts-only closed review attaches history without
replacing the separately selected canonical rows.

An explicit cancelled revisit restores its previous candidate and original
source sequence; it creates no new automatic authority. Unresolved fields show
no current captured/reviewed checkmarks and do not inflate the stage rail.
`pending` counts only displayed candidates that can be confirmed or excluded;
`unresolved` counts fields still needing clarification. Unresolved-only state
opens the protocol for review but cannot trap exit behind a nonexistent action.
Actual scoped pending writes and actionable candidates keep their save/review
gates. A restored historical value stays labelled as previously saved.

## Risk-based production synchronization

Reconciled the exact production base 14e240ccfe67b2984118cc9436088bcf455ab32f,
including Deep Rest, the newer voice/navigation changes and Coach Module V1.
The latter overlapped the shared opening code and required an actual base
integration. Module admission and activation holds remain intact; uncertain
recognition still cannot satisfy opening permission. Closed-attempt
review selects the exact prior or older scenario release; the separate Deep
Rest finish field is excluded from automatic informational promotion. The
existing completion and provider admission gates remain in force.

The subsequent production sync includes scenario-led natural speech (`154f58ad`)
and resumable transport (`ced5b764`). Ordinary transcript binding and normalization
share the same narrow literal question boundary while direct question receipts
remain strict. Native reconnect still drains available raw input before reset,
preserves the elapsed practice clock and keeps Phase 0 separate. The socket-handler
fixture uses the real resume-checkpoint helper introduced by that production base.


## Private Session Intelligence — phase 1 (2026-12-09)

No new vendor, model, API call, storage, audio recording or billing. The explicit
owner-scoped Daybook review now derives a clean transcript and a recap of the
exact stored canonical revision. The cleaned view collapses only adjacent,
exact provisional/completion pairs within a contiguous source and same coach.
It retains independently repeated and changed words, interrupted replies,
rejected and provisional recognition, sequence gaps and source note/revision
references. Raw entries remain untouched. The recap excludes unsaved candidates,
skips and empty answers. Exact settled same-field text matches are navigation
hints, not proof of when or how a historical answer was approved. Do not derive
clinical interpretations, consent, advice or commitments from these matches.
RU/EN/ES labels are provided; this does not change existing voice admission.
No projections enter provider prompts or automatic memory. Account/entry changes
hide previously loaded review data synchronously, before effect cleanup.
The UI is explicit review-time only, outside the live voice path.

Next gates, not claimed complete:
- P0: verify actual provider/data-use entitlement, purpose and regional terms,
  all routes (including direct browser WebSocket, Simli, telemetry), owner-only
  encryption/read/delete/retention and processor agreements. Existing Free Live
  route must not be treated as permitted for confidential or personal customer
  data merely because consent was collected. No paid upgrade or live admission
  changes in this phase. Until this audit passes, use synthetic data only for
  new provider/model evaluation. Do not send any transcript to Fireflies.
- P1: extend the same deterministic projections to ordinary dialogue using the
  existing encrypted draft/review contract; support customer-confirmed new
  fields and corrections through the existing schema/authority rather than
  a duplicate journal or unreviewed inference.
- P2: benchmark optional on-device multilingual extraction/summarization on
  synthetic RU/EN/ES fixtures, with no external inference or telemetry and a
  deterministic fallback. Do not download model weights in the foreground.
  No claims of free hosted inference, clinical accuracy, or guaranteed mobile
  compatibility. Preserve source citations and manual confirmation.
- Production release remains subject to existing CI, protected merge, READY
  deployment, release-evidence and authenticated browser/device acceptance.


## Private Session Intelligence — phase 2 / ordinary archive parity

The ordinary owner-scoped archive now presents a source-numbered transcript,
explicit uncertainty/interruption markers and an extractive recap from exact
confirmed canonical fields. A draft, pending review, missing pinned template,
wrong speaker, uncertain/unfinished caption or mismatched source cannot become
a confirmed recap. Every real repetition and every existing client speech
amendment remains separate because the ordinary archive lacks stable duplicate
provider event IDs. Do not guess duplicates from equal text. Existing client
goal, takeaway, next step and linked correction history remain authoritative.
The projections are read-only and never update the transcript, grant consent,
advance a course, send provider context, or add a call or storage record.
The separate native projection is retained; no model or library download.
RU/EN/ES copy. The new four unit tests run in the existing release suite.

Retain concurrent recovery CI fixes from b618b33c. Hosted verification is
required; no tests are skipped and no protection is relaxed.

Provider privacy audit (code and public terms, not account attestation):
- Production engines advertise ordinary gemini_live_free=false and gate native
  free voice by practitioner access. Free native prompts explicitly require
  nonpersonal scope. This is a test/pilot boundary, not approval to transmit
  actual personal coaching data. Account billing, region, contracts and real
  route admission still require independent verification. Consent alone is not
  a substitute for a permitted provider mode. Do not silently upgrade to paid.
- Simli's Privacy Policy v003 (2026-11-30) and DPA say real-time rendered audio
  and video are not retained after a session, and exclude real-time sessions
  from model training; avatar creation assets have distinct terms/opt-out.
  https://www.simli.com/legal/privacy-policy
  https://www.simli.com/legal/data-processing-agreement
  Do not treat this as a verified account DPA or expand current synthetic pilot
  eligibility. Synthetic AI speech can repeat sensitive client facts; it is
  not inherently safe. Actual customer avatar rendering remains an audit gate.
- Native/ordinary new reporting projections run locally in the authenticated
  UI, use existing encrypted record readback, no new endpoint, analytics,
  transcript uploads, provider calls, vendor credentials or subscription.
  Existing optional Groq quality review and voice routes are not changed or
  certified by this work.
- Chrome's built-in foundation-model APIs are desktop-only and do not list
  Russian among supported input/output languages as of this review.
  https://developer.chrome.com/docs/ai/get-started
  Do not silently ship this as a universal multilingual summarizer. The
  deterministic extractive recap is the supported fallback. True optional
  local semantic summarization still needs an independently audited licensed
  multilingual model, isolated offline inference, performance/device tests,
  evidence validation and explicit client review. No cloud fallback.
