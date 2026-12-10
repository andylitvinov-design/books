# Coach Module V1 — source contract (2026-12-09)

The shared Director, scenarios, client memory, protocol, Gemini Live transports and Supabase voice passports remain authoritative. The package engine is merged; individual character admission is evidence-gated. Public presentation is separate from authenticated session admission. No acceptance flags are changed by the readiness tooling.

## Fast onboarding workflow (source-owned packages)

1. Assign a stable unique ID and create `lib/coaching/coach-modules/<id>/` with the six required files below. Keep public and private runtime slices separate; use the existing character packages as references, never copy their media, voice acceptance flags, or fictional identity as actual evidence.
2. Author localized RU/EN/ES profile and passport, 49 reviewed skills, individual speech style, personal examples, dialogue, opening questions and optional practices. Configure only approved locale-specific voices and a versioned archived greeting; leave unapproved locale voices null.
3. Supply real first-party visual media and independently verify its bytes, full-speed mobile playback, acoustic quality and native diction. Keep unavailable evidence false; the shared admission registry is derived from the module, not manually extended.
4. Generate indexes once, then run the read-only diagnostic and the existing release suite:

```sh
node scripts/generate-coach-module-index.mjs
node scripts/check-coach-module-readiness.mjs --coach=<id>
npm run test:coaching:release
```

The diagnostic validates the five generated indexes, public and runtime package identities and authored core/dialogue/opening projections. It also checks the exact 49 canonical skill keys rather than just the number of scores. Its JSON separates structural readiness from source-owned admission and reports exact blocking gates and locale/voice versions; no provider calls, database writes, media generation, or automatic admissions. Omit `--coach` to list all modules. After real acceptance has been recorded, use `--coach=<id> --require-admitted` to fail with exit 1 if that character remains held. For a locale-specific voice release gate, use `--coach=<id> --require-admitted --locale=ru` (or `en`, `es`); exit 1 also means the selected locale has no explicitly registered admitted voice. This strict check does not infer legacy fallback voices. `--locale` requires both other options. Exit 2 indicates malformed arguments, missing package or invalid/stale source. The default report succeeds for a structurally valid held package. An established compatibility package is not re-admitted.

5. Complete actual authenticated session/media/locale/device acceptance, the protected exact-HEAD CI and merge. Verify the ordinary hourly production alias and functionality separately. Source readiness or admission alone is not a claim of a successful provider call or live acceptance. Never add a parallel scenario engine, storage schema, provider spend or release pipeline for an individual character.

New Cleopatra defaults and fictional dialogue/biography/practice extensions remain proposed editorial content for review. Her original Ruler/Magician/Lover/Sage profile, selected methods, 49 scores and Callirrhoe RU/EN voice selection remain intact. Existing characters and Carmen's original editorial rows are preserved.

## V1 package registration — follow-up to #6404
The source-owned module directory `lib/coaching/coach-modules/<id>/` now owns the character's public data, 49 scores, voice passports, media/admission evidence, core, dialogue and opening data. To add an original character, supply `public.mjs` (export `coachModule`), `skills.mjs`, `core.mjs`, `dialogue.mjs`, `opening.mjs`, and `runtime.mjs` (export `runtimePackage`). The last file simply composes the other runtime slices. Use `createFixedCoachModuleAudio` for a data-only fixed greeting and vocal delivery adapter. The packages for Carmen and Cleopatra are examples. Run `node scripts/generate-coach-module-index.mjs`; it discovers each directory, checks the required files, and generates five deterministic static indexes. The existing coaching specialist test checks stale/missing indexes; no runtime filesystem scanning or extra build workflow. A new persona must use a unique new ID, approved locale-specific voice passport and versioned greeting (v15 or later); real admission evidence still gates sessions. Existing fixed archive and TTS policy remain mandatory, no arbitrary-text synthesis.

Caesar is registered as an **established compatibility package**, not re-admitted by invented QA flags. His exact existing public profile, 49 scores, core, biography, editorial memory, speech, practices, opening wording, v5 voice profiles and greeting were extracted unchanged. His public position, legacy account preference keys, Simli/visual renderer, existing v5 archive and all scenario/consent/privacy controls remain unchanged. Archived November questions are referenced, not rewritten. The other legacy coaches can migrate the same way, with a reviewed compatibility adapter; new coaches use the new-package admission path.

### Media identity invariant
A source-owned module must use its own verified poster and two separate clips. The package index reserves exact paths and SHA-256 identities for every supplied motion manifest, including held characters. Reusing another character's asset, even under a different filename, fails registration. Registered public records are recursively immutable; the existing shared skill score identity remains unchanged. This is a structural guard, not a substitute for actual acoustic, visual, device or provider acceptance.

### Independent speech style
Every package includes a validated `speechStyle` triple (sentence flow, expressive emphasis, transition style). Caesar, Carmen and Cleopatra retain their exact released presets; the existing DB voice-passport metadata and release-pinned fallback remain authoritative. New modules require their own style. Live and turn TTS reject a sibling locale's voice even when that voice belongs to the same persona. Approved Spanish uses Spanish presentation continuity, not English. The existing natural continuous Gemini response and scenario/consent controls remain unchanged.
