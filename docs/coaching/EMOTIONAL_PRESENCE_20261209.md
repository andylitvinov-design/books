# Emotional Presence 3.0 — implementation slice, 2026-12-09

Owner plan: https://docs.google.com/document/d/1-viTqNEGrhUTjWBdv3ONaUdjTRcMKWTZyqaoFVJ2qT4/edit

This slice addresses FR-10/11/12 and part of FR-15/EP-07. It removes duplicated mechanical length constraints at the personality/empathy source, keeps Gemini speech continuous and scenario-led, permits natural emphasis within approved voice passports, and extends the existing independently reviewed QA rubric with an emotional_presence profile. No new provider, storage, customer audio capture, voice ID, authorization or clinical claim. No new per-turn Director message.

The emotional QA profile requires all seven criteria, independently reviewed audio, and separate safety, privacy, protocol, consent and evidence-integrity pass gates. Transcript-only observations cannot establish audio quality. Scores are not actual measured quality until a trusted reviewer supplies evidence. Existing coaching/therapy QA stays unchanged.

Dependencies: #6512 merged; #6507 recovery/observed-stage work still active; #6511 meditation screen lock; #6496 recovery; #6493 Caesar video entry. Do not duplicate or concurrently overwrite their leased source. Remaining: measured transport VAD/interruptions and noninterfering sideband behavior; semantic draft candidate binding and verified stage; persisted SpeechStyle integration with existing settings (inventory before migration); actual authorized memory, voice, avatar and mobile A/B tests; exact-head CI, merge and live release evidence. No LIVE claim from source alone.
