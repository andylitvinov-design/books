# Holistic House — Lucas: monthly video access

25.11.2026. **Local implementation package, not deployed.** Prepared for the protected production branch, separately from the owner-only pilot PR #5638. Existing owner-only pilot and privacy gates remain untouched. Do not copy this SQL directly to production. No new provider calls or paid services.

## Product contract / ТЗ

- P0: 300 seconds per registered Google account per calendar month; cumulative across sessions and devices. No minimum duration, no fixed number of calls. Proposed timezone America/Toronto, no rollover. The provider billing cycle is independent; use verified provider cycle, not calendar approximation.
- P0: verify existing Supabase session and Google identity on server; active customer profile, same-origin POST/CSRF, no user ID, quota, role, price or receipts from client input. Guest/non-Google cannot mint video token. Existing Google login/return path remains canonical. Do not weaken admin endpoint.
- P0: one global video channel shared by Lucas, coaches, owner tests and any other starts on this provider account. Reserve atomically before any provider call; refuse parallel calls (BUSY), even across devices. 2400 seconds customer budget plus 600 seconds reserve, absolute 3000 seconds and independently verified provider free remainder. Ten full 5-minute packages cannot be guaranteed with reserve. Deduct all provider usage including overhead and owner/coach calls; voice/text fallback separate. No paid fallback.
- P0: issue role-pinned, bounded, short-lived, non-replayable provider token only after reservation; vendor hard-stop duration plus connection delay must fit reservation and current periods. Use verified vendor start/stop/usage evidence (not browser clock). End on hangup, hidden tab, network loss or quota; uncertain provider stop holds the lease and reservation, pending trusted reconciliation. Idempotent settlement, actual provider cost separate from client video seconds. Provider overrun halts starts and requires audited operator reconciliation.
- P1: customer UI shows remaining mm:ss and reset date; busy notice RU/EN/ES and explicit Talk by voice / Try video later; show Video is available again only from fresh availability status, never auto-connect. 30-second warning; graceful same-chat voice fallback if available, otherwise text. Do not lose conversation context. Use existing compact header and Google login flow, do not create fake media. No automatic provider call on page mount.
- P1: admin controls and read-only counters for verified provider quota, customer/owner/coach usage, current lease (no client dialogue), uncertain stop and overrun. No cron/new paid infrastructure; use existing request/operational path and verified provider events. Keep all launch flags OFF until privacy/licence, free hard stop, reconciliation and actual video/audio acceptance are proven.

## Implemented locally

- `lib/coaching/lukas-video-quota.mjs`: deterministic quota policy, conservative settlement, RU/EN/ES messages.
- `lib/coaching/lukas-video-auth.mjs`: server helper using verified Supabase auth and linked Google identity (must be called by the future route, not a client).
- `lib/coaching/lukas-video-quota-store.mjs`: draft integration adapter to existing `transaction(config,actor,fn)`, transaction-scoped global advisory lock, ledger reservation and reconciliation, trusted provider evidence freshness and replay denial. Customer path only; shared owner/coach starts still need wiring before activation. `receipt.verified` is an internal trust contract, NOT a signature verifier. Never pass arbitrary HTTP payloads here.
- `supabase/migrations/20261130165814_hh_simli_video_reservations.sql` defines the private ledger, backend-only RLS policy and single-active-session unique index. Account erasure drops the actor association while retaining unresolved provider charges.
- `tests/*.test.mjs`: deterministic and mocked transaction checks. Run `node --test tests/*.test.mjs` from this directory. No real Postgres, Supabase, OAuth, Simli, browser, or full Next build test executed.

## Remaining integration and release acceptance

1. After exact HEAD CI and PR ownership gate: integrate with actual app auth/CRM account lifecycle, create project-native migration; isolated database tests with two transactions, rollback, cross-user and role access. The helper accepts a linked Google identity, not proof that the most recent login was specifically Google; verify the chosen product policy with the real auth callback.
2. Verify Simli actual free credits, customer-use licence and privacy conditions, token expiry/max duration, token replay prevention, per-session provider usage/termination and trustworthy server evidence. Implement server adapter and reconcile after logout/disconnect, including never-connected or lost-response allocations. If unavailable, do not expose customer video or refund unconfirmed minutes. A manual approval flag cannot replace the actual guard.
3. Wire all owner/coach/customer starts to the same lease and accounting; keep old owner pilot isolated until coordinated integration. Use verified provider cycle and available seconds, exact overhead, no unmetered paths. Bind token to canonical actor and reservation; rate-limit starts/status.
4. Add authenticated customer route (status/start/end); no public client activation until all launch checks; UI integration with existing Ali header and real audio/text modes, Google sign-in prompt, status and timer. Do not accept browser claims as receipts. Test direct API/CSRF and rejected token replay. Add admin controls without reducing security or changing paid services.
5. Full protected CI + isolated DB/OAuth and real device tests: 80+40+90 sec → 90 sec remaining; repeated login/device persists; two users/tabs only one obtains token; busy does not debit; voice preserves chat; end, loss and hidden tab do not leak resources; exhausted personal/global budget blocks mint; monthly boundary resets once; video truly moves and speaks; RU/EN/ES. Verify production deployment SHA after normal hourly release. No manual deploy or new expense.

Reference: https://github.com/andylitvinov-design/books/pull/5638 and approved concept https://docs.google.com/document/d/1nBALtPct_T0J7WzbjBf2CbhnLzRj4feerMAqwYat2ng/edit

## Follow-up: official provider status adapter
Added `lukas-simli-readiness.mjs` and nine tests. The provider channel read is GET /ratelimiter/sessions (`currentUsage`); history is GET /history/sessions with sessionAggregator, startTime, endTime, sessionTotalTime, endReason. For future token minting, POST /compose/token accepts sessionAggregator and maxSessionLength. Use an opaque unique reservation UUID as aggregator, never an email/customer identifier. A matching history record is returned as **unverified**, with raw time fields, until vendor units, finalization, single-use token/replay behavior, and billing cycle/credit semantics are validated. Zero active sessions alone does not authorize releasing a pending reservation. Both GETs are read-only with timeouts, no retries, no redirects, no provider mint. Source: https://docs.simli.com/api-reference/active-session-count ; https://docs.simli.com/api-reference/retrieve-session-history ; https://docs.simli.com/api-reference/endpoint/webrtc/startAudioToVideoSession . Provider calls mocked locally, no real account test. Customer runtime not wired or deployed. Free plan described as personal use and testing; public customer release still requires confirming entitlement and privacy safeguards (https://www.simli.com/pricing ; https://www.simli.com/legal/terms-of-service).

## Owner exception (approved follow-up)
Only the existing verified single-owner account (server `practitionerEmailAllowed` plus active `repository.isPractitioner`, with verified Google identity) is exempt from the personal 300-second ceiling and customer pool ceiling. It remains subject to the one-channel lease, verified provider billing-cycle balance, global 3000-second hard stop, privacy gates and no-new-spend policy. Owner usage is classified as `owner` and counted in total, not customer personal or customer pool. A generic admin role, mutable metadata, query flag or client JSON never grants this exemption. No live activation or real Google/provider verification in this package.

## Read-only application integration
`GET /api/holistic-agent/video-access` uses the existing server-side Supabase session, verified linked Google identity, active app account, adult/necessary onboarding, and existing single-owner check. It exposes only the authenticated caller's entitlement and ledger-derived personal balance when available. A missing ledger returns unknown balance (not 300 usable seconds); all states have `videoAvailable:false` until the separately verified provider mint/reconciliation integration is implemented. No provider or TTS requests, automatic video start, customer data transfer, or new costs. This safe foundation can merge independently of #5638.

The owner has `personalLimitSeconds:null`, not unlimited provider funds. The 300-second allowance applies only to ordinary Google-verified clients. One concurrent channel and the verified aggregate free plan balance always apply, including owner calls. All 48 local Node tests passed; this was prior to registration of the video migration. Follow-up: integrate the shared ledger migration (isolated DB verification), all token mint paths, trusted provider billing/end evidence, and the existing chat's explicit voice fallback. The earlier pilot's 55/60 second engineering test limits stay in effect until separately verified.


## Caesar app connection

The first-party POST endpoint checks the existing app session, same origin,
account eligibility and explicit Caesar video consent. A start uses Simli's
independent quota and the single global provider channel. It never reads,
reserves, settles or depends on the Gemini Live Free daily allowance. The
private `simli_video_free_approval` table ships empty. Its release operator
records the verified contract and current free cycle for the configured
credential. The application has read access. A missing, expired or mismatched
approval stops the request before any provider telemetry or token mint.

An end can stay pending until the token safety window has elapsed. A subsequent
eligible Caesar start checks the expired reservation before trying to acquire
the global channel. The server settles only the Simli video reservation using
matching final provider history. The check also works if the original client
logged out or deleted their account. An expired reservation whose mint was
never attempted can be released without a provider receipt. If a mint may have
happened and the final history is missing or ambiguous, the hold remains in
place for operator review.

The registered paired-window function can bind one verified video reservation
to the same account and a fresh coaching protocol, within the video deadline
and the 300-second maximum. It retains the one-time mint, stop, ownership and
Clarity/direct-window exclusion checks without a Gemini allowance dependency.
This database capability does not authorize a voice provider or supply a
reviewed audio producer. It is not wired into the disabled legacy private
`my-coach/live-token` endpoint.

The shared host accepts only an independently reviewed, non-identifying
assistant PCM source bound to the current account and protocol. Its default
`reviewedCaesarAudio` remains null until that real source is available. Generic
model PCM is never treated as approved audio, and a Simli grant never reopens
private Gemini Free admission. Native SQL/browser verification, current Simli
provider/privacy/free-cap approval and actual audiovisual acceptance remain
required before customer activation.


### Caesar Smart Start — provider contract review, 2026-12-26

Simli now publishes a [Gemini Live starter](https://docs.simli.com/api-reference/samples/gemini) and [browser SDK contract](https://docs.simli.com/api-reference/javascript). The starter's short-lived single-use statement refers to the separate **Gemini** ephemeral token, not the Simli Compose token. The [Compose endpoint](https://docs.simli.com/api-reference/compose-session-token) documents lifetime/idle controls and an opaque session aggregator, while the [raw streaming contract](https://docs.simli.com/api-reference/simli-webrtc) describes a five-minute token validity window and transport-level terminal messages. Neither establishes provider-enforced single usage or server revocation for a browser-held token. The SDK resolves start on its first video frame; this is a real-video acceptance signal rather than permission to allocate. Its recommended burst input is mono PCM16 at 16 kHz, with silence handling enabled and buffered speech clearable on interruption. Keep the existing approved voice, face, and reviewed assistant-only PCM boundary; never forward the user's microphone to the avatar provider. A legacy-face rejection is documented but has not been observed for Caesar in this audit.

The [session-history API](https://docs.simli.com/api-reference/retrieve-session-history) includes aggregate duration, end reason, startup metrics and an **estimated** billed-duration/cost object; account active count alone or browser stop cannot certify settlement. The current release gate remains fail-closed until exact units, finalization/replay/lease and free plan entitlement are independently evidenced. A first-party server-held stream broker is a design option, not an established no-cost production service. No provider requests or credential reads were performed. The [Google Gemini terms](https://ai.google.dev/gemini-api/terms), effective 2026-03-23, restrict unpaid sensitive/personal/confidential inputs and require paid services to serve users in the EEA, Switzerland and UK; the starter also warns about production gating. This does not authorize a model/voice change, paid tier, customer video entitlement, or public voice expansion. Smart Start remains a separate non-admitted video mode in current protected source; existing explicitly authorized owner-only pilot boundaries are unchanged.

## Caesar customer video · 2027-01-01 · Draft, release blocked

Smart Start runs in MyCoachSmartStart and MyCoachSmartGuide. Its selector and the standard modules, including Tarot, use the native server relay. The direct-window table by itself cannot authorize those sessions. Bind portrait access to the signed Caesar admission for the actual operation, protocol and account in coaching_free_allowance_leases. Recheck the lease before allocation, before connecting upstream and every 15 seconds thereafter. End locally on voice teardown, hidden portrait, page exit, cancellation or provider failure. Reconciliation keeps unconfirmed holds. The browser never receives a customer Compose token.

The owner selected approximate lip movement. The existing player is the only speaker. Its playback hook reduces the audio to one of four movement states per 80 ms. The broker accepts only a bounded movement code or interruption once the receive-only peer is connected. It creates fixed, synthetic, nonverbal PCM16 for Simli. No incoming microphone, model speech, conversation text or profile is used as renderer audio. A separate button, inline consent and signed voice admission are required. The control stays hidden without authenticated server readiness. Treat timing as data and disclose processing. A gesture is an approximation of mouth movement. It cannot establish accurate articulation or backend attestation of what the user heard.

A server-only approval variant requires a matching, independently reviewed isolation record for this transport, replay, forced stop, concurrency and synthetic-only use. It records vendor single use as false. Existing vendor single-use rules for all browser credentials, the Lukas admission, opt-out, free balance, billing, account history and settlement requirements remain in force. The operator-only approval row and deployment pin must agree. HH_CAESAR_MOTION_PREVIEW and HH_CAESAR_BROKER_REVIEW_SHA alone cannot enable the feature. No approval row, key, setting, provider call or production schema change was made here.

Wait for authoritative account capacity and billing, suitable production terms, an independent review and the existing release checks. The video lease covers one signed voice segment within 1,750 seconds. Standard voice currently grants at most 600 seconds per segment of a 1,200-second logical session. Continued voice segments cannot inherit video consent or an expired grant. Insufficient capacity rejects a full reservation. Separate owner starts and external account usage must be included in account evidence. Continuous production video across segments, actual Simli output, lip sync, iOS background/return and full mobile dialogue acceptance remain unverified.

Local tests used synthetic credentials and temporary PostgreSQL. Four concurrent starts from two accounts admitted one simulated provider allocation. The real consent component rendered in Chromium at 320, 390 and 430 CSS pixels. A local TURN/WebRTC peer presented advancing frames with muted sound, accepted five movement packets and detached on voice shutdown. This test did not use a real avatar. Keep this change in Draft.
