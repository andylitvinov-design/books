# Standard scenario runtime gap — 2026-12-13

Owner incident: Tarot Session (Caesar, Mira and other coaches) enters the thematic host and shows Offline instead of the established audio session. Applies to every standard module, not one persona.

## Root cause
- Standard registry currently projects catalog, thematic contract, protocol fields and release pins; it does not register a native audio runtime.
- Explicit Chat intent was discarded by the standard module entry handlers. This patch preserves intent, not consent.
- Generic MyCoachLiveDialogue expands the portrait and masks the existing protocol.
- /api/app/my-coach/engines explicitly reports gemini_live_free=false. Existing native voice relay dispatch and native scenario specs admit specific programs; a thematic ID cannot safely impersonate Clarity, Relax, acquaintance or Smart Start. Changing the flag alone would expose an unadmitted route. The current owner-native Free scope is nonpersonal RU/EN only.

## This patch
Shared compact session on new/resumed standard modules; explicit existing protocol action; correct course title; truthful unavailable state and explicit text fallback. No new provider, storage, quota or consent exception. This is a partial incident remediation, not restored audio.

## Required before claiming the voice incident fixed
- Register standard modules as a supported voice runtime from the canonical descriptor, with pinned release and exact scenario/coach/locale capability; reject unknown/unpublished modules.
- Route eligible Chat intent through an actually admitted shared native duplex player and approved server relay/token, with existing allowance, owner/account checks, consent, privacy, region, voice lock, stop and disconnect. For private client speech use an approved privacy-preserving transport; owner nonpersonal Free is not public private voice.
- Use the canonical prompt compiler/director and exact registry protocol in the same session; preserve draft and reviewed protocol, timer and resume/restart. Wire registry interactions (Tarot card picker) to the confirmed question in voice, without a second history store.
- Test actual provider audio and interruption, mobile iOS WebKit/Android, microphone grant/denial, new/restored history off/on, invalid/missing release, no private history sent to Free, all published coaches and RU/EN/ES with truthful capability gates. Verify end-to-end draft and final protocol fields with actual card choice. Existing #6717 deck/question work and #6699 publication gate remain separate; coordinate merge-first with #6736/#6738 on shared greeting host.
- Run protected checks and verify production release evidence. Do not mark LIVE or promote on the basis of these UI tests.

## Owner-native audio adapter (second revision)
Registered standard-module entries now use the existing owner-only Free relay, strict same-session recovery proof, exact hosted template, locked voice, shared allowance and existing MyCoachGeminiLive capture/player. Server segments are at most 600 seconds with the same protocol ID and conservative 1200-second cumulative allowance. Only new nonpersonal RU/EN sessions are admitted with the existing owner-native relay flag and Free approval; no private history goes to Google. Existing explicit first-party checkpoint review and restored private-draft protections are unchanged. The initial audio requires a trusted Play after asynchronous recovery; full public/private audio, restored private voice and end-to-end device acceptance remain release blockers. No extra deployment or credential is authorized.

## Continuity and regression revision
A started, admitted standard voice conversation remains on the existing deterministic transcript-review path through the core scenario rather than entering the separate text gate at the end of opening. Exact question, literal answer, echo and explicit assent are required; archive promotion independently validates the transcript-derived review. Already committed structured gates are not overwritten. The dedicated capability, pinned prompt/voice combinations and synthetic same-protocol socket journey are covered by focused CI. The standard owner nonpersonal relay has its own opt-in (`HH_MY_COACH_STANDARD_MODULE_LIVE_ENABLED`); it does not turn on the historical generic relay pilot. This standard flag is not configured in production at this revision. Actual provider/device/hosted DB, restored voice, public private and Spanish voice remain unverified or outside the admitted scope.
