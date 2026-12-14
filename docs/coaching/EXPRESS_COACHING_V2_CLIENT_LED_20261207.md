# Express Coaching V2 — owner concept, 2026-12-07

Supersedes the 5–6 minute editorial estimate and questionnaire-first conversational order, not the existing privacy/admission gates, immutable historical protocols or Google Form identity. This is the target product contract; runtime implementation and acceptance are distinguished below.

## Product
Independent voice-led Express Coaching / personal intake for Andrey's optional written situation review. Normal duration 5–20 min, advisory only; no minimum, hard limit, time-driven transitions or forced completion. The client can stop, decline or return at any moment. The technical 720 s connection lease is not a session limit; reconnect must preserve the draft. No relaxation exercise, philosophy agreement, clinical diagnosis or promised treatment.

## Continuous professional behavior
Empathy is a characteristic of each coach throughout contact, free exploration, structured coverage, correction and closing. Use active listening, specific paraphrase, reflection of meaning and tentative feelings, validation, open clarification, summaries and relevant tentative hypotheses. Respond to actual questions, comments, feelings and corrections before the next topic. One question at a time, wait for the answer. A distinct response without a question is valid; avoid mechanical empathy, repeated acknowledgements, interrogation, unsolicited diagnosis and invented facts. Character and professional skills shape expression, not the protocol schema. Preserve consent and human escalation for urgent risk.

## Flow and checkpoints
1. Contact: brief greeting and purpose, open invitation, trust and listening.
2. Phase I: free client-led problem exploration. Follow the narrative, not the form order. Clarify the actual issue, feelings, needs and desired change when naturally relevant. Director observes and proposes evidence-backed field candidates; no compulsory additional questionnaire.
3. Transition: tentative summary of what was heard, invite correction; offer to clarify details for a useful review when the client is ready. Not a time or field-count gate.
4. Phase II: focused collection using the original questionnaire as a coverage map. Ask missing or ambiguous topics, respect refusal, continue empathy, use available confirmed answers without repeating them. Revisit earlier topics when requested.
5. Review: identify missing/unclear/conflicting values, ask one gentle clarification at a time; do not claim an unconfirmed fact. Client can replace or clarify any answer, old version retained in history. Mark refusals distinctly from factual answers. Separate incomplete coverage from explicit submission eligibility. Final summary and client review; optional authorized sharing to Andrey and optional drawing via official messenger. Personal close, no sales pressure.

## Canonical key fields (existing Google form mapping)
| ID | Meaning |
|---|---|
| request | main request |
| occupation | activity and relevant circumstances |
| biggestDifficulty | main problem or concern |
| concernDuration | duration |
| attempts | previous attempts |
| attemptsResult | outcomes of attempts |
| idealOutcome | desired change / goal |
| importance | personal importance / motivation |
| alreadyDone | starting point / existing achievements |
| resources | available resources and support |
| sessionOutcome | specific questions for the written analysis |
| priorityQuestion | main priority question |
| extraContext | additional background |

Use the existing questionnaire identifiers and review fields. Optional psychological context (current emotions, needs, values, fears, obstacles, contradictions, support, insight and client-agreed formulation) may be recorded only when actually volunteered and confirmed; do not introduce another mandatory questionnaire, invent diagnoses or store model hypotheses as facts. Reuse the existing encrypted protocol and approved optional fields. No schema migration in this prompt change.

## Director and memory target
For each field retain actual value, status (missing/collected/unclear/conflicting/confirmed/declined), evidence turn IDs and revision history. Save each final microphone-evidenced client/coach utterance, including unmatched comments, and keep exact question/answer associations where supported. Corrections supersede the current value, never silently destroy evidence. Use an evidence-backed semantic projection from already heard answers, not a new prompt that guesses missing data. Do not re-ask confirmed fields simply to match an anchor. Preserve the same authenticated attempt across coaches and reconnect, after explicit choice to continue or start fresh; send progress/next checkpoint only, not previous private transcript. Return to Phase I if the client needs it. Client can see restored values privately. Do not infer readiness from elapsed time.

## Gemini setup (implemented prompt update)
The private Express intake route calls analysisVoiceInstruction(personaId, locale, saved.protocol) once before the existing Gemini Live connection. It sends the selected character style, locale, continuous empathy instructions, two conversational phases, original localized questionnaire anchors and optional questions, progress-only resume guidance, repair, review and safety instructions. No stored private answers are included in the initial prompt. Voice/model/provider and consent gates are unchanged. Duration display RU/EN/ES is 5–20 min; existing 340 s editorial metadata is not a runtime gate.

## Remaining runtime acceptance
Current independent recorder uses recognized final question anchors and conservative answer attribution; freely phrased or multi-topic disclosures may remain unassigned in the transcript. It does not yet prove semantic multi-field extraction, persisted phase, field-level declined/conflict state or revision-aware replacement by voice; current review provides manual field correction. Current independent attempt scope is coach/language-bound; do not claim cross-coach intake recovery until explicitly integrated and tested. Current protocol has 100-turn / 20,000-character limits; long sessions require validated chunking/continuity within existing storage before claiming lossless 20+ minute conversations. Existing three required submission fields remain required by current handoff. Test RU/EN/ES, interruption, correction, refusals, privacy and mobile; actual private provider approval, approved voices, CRM and release verification remain gates. Do not enable paid resources or claim LIVE from a prompt or PR alone.
