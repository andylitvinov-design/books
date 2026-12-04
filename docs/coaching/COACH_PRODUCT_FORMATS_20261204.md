# My Coach — owner product format and authored curriculum
2026-12-04 · hh-coach-formats-v1

## Product and runtime separation
- Basic Anti-Stress (existing express-relax): 7 × 180 s, free. Seven existing coaches and their distinct practices. Preserve existing identity and history. Express runtime's ten-phase timing and no-survey changes are separately implemented in PR #6205; do not mark them live without verifying the exact deployed commit.
- Basic Coaching: 1 × 1200 s, free. Authored independent basic_coaching_01; do not silently bind this identity to historical clarity_day_1.
- Dreams Coaching: 6 × 1200 s, €10 intended full-course price. One selected coach for the run. Distinct dreams_01–06 IDs.
- Advanced Anti-Stress: 8 × 1200 s, €20; Relaxed Style: same 8 themes × 1800 s, €30. Variant and version belong to the run identity; one selected coach for the entire run. Relaxed gives more practice, silence, repetition if desired and integration, not additional obligatory questions.
- Personality Assessment: free, 4 modules × 4 independent self-reflection lessons. Editorial OPD-inspired eight-function map and Bodynamic-inspired development themes, not the validated OPD interview or a clinical diagnosis. Suggested 2 min observation + 5 min exercise + 3 min reflection per lesson, optional and not a deadline. No invented scores.

## Scenario authority
lib/coaching/coach-format-curriculum.mjs contains localized EN/RU/ES lesson perspectives, focus questions, exercises, outputs, fields, ten-phase scripts, exact time boundaries and assessment steps. Public offer list and course detail rows read the authored curriculum. New free pages label the existing working entry explicitly; paid programs remain previews. No payment SKU, entitlement, personal storage or voice provider changes.

## Timing
All times are active elapsed seconds, advisory phase targets, not automatic transitions. Each response must be heard. Consent, safety and comprehension override schedule; never hurry speech, manufacture an answer or initiate an exercise after a refusal.

| Phase | 180 s | 1200 s | 1800 s |
|---|---|---|---|
| Introduction and topic consent | 0–25 | 0–60 | 0–90 |
| Authorial view and response | 25–50 | 60–150 | 90–210 |
| Coach reaction | 50–55 | 150–180 | 210–255 |
| Current state | 55–70 | 180–270 | 255–390 |
| Emotional reflection | 70–80 | 270–330 | 390–480 |
| Focus | 80–95 | 330–420 | 480–600 |
| Same-target rating | 95–105 | 420–480 | 600–660 |
| Technique consent | 105–115 | 480–540 | 660–750 |
| Practice | 115–155 | 540–1020 | 750–1560 |
| Integration | 155–180 | 1020–1200 | 1560–1800 |

Free Express voice provider remains nonpersonal; private first-party ratings optional and never sent to public provider. Longer personal sessions require approved private processing and explicit consent; paid previews are not permission to collect sensitive information.

## Activation acceptance (outstanding)
1. Bind exact program + session + run + variant + version + locale + coach + authenticated owner in server-owned timebox and protocol schema; historical runs remain unchanged.
2. Issue scenario from server after verified entitlement and consent. Apply one open question per turn; use the actual client response to advance, not elapsed time.
3. Persist only confirmed relevant fields with transcript evidence and client review, optional ratings for identical target and scale, current phase and remaining active time. Pause, resume same run at confirmed phase, do not duplicate records. Unknown or skipped fields are never inferred; distinguish incomplete from complete. No cross-account retrieval.
4. Connect new session-specific exercises, Daybook and progress to exact session IDs. For assessment, map each topic to canonical existing eligible tests only after review of what each measures; no composite OPD/Bodynamic score or invented interpretation.
5. Test all locales, 20/30-minute real-device voice timing and pauses, interruptions, consent refusal, same-language transcript and protocol, resume, completion, wrong-account rejection, payment readiness and mobile layout. Use protected CI and normal publisher; verify production before claiming LIVE.
