# Declarative coach and standard scenario modules — V2

Goal: adding reviewed content does not require another edit of the engine, APIs, provider, protocol implementation, or picker.

## New coach

Author one source file `lib/coaching/coach-modules/<id>/module.json`. The existing six-file packages remain compatible; generated wrappers are not hand-authored. The source JSON contains:

- `id`, `version`, `presentationVersion` (v15+); stable unique identity.
- `publicContent`: existing persona, passport, characterV4 and compact projections, in RU/EN/ES.
- `skillScores` (all exact 49 canonical keys), `speechStyle`.
- `coreContent`, `dialogueContent`, `openingContent`: the existing authored content slices. Keep their actual reviewed identity, dialogue and method content; never copy a different coach's identity or client data.
- `voice`: localized `greetings`, `styles`, `directions` (coaching/therapy by locale) and `profiles` keyed only by configured locales. Each profile contains voiceName, register, coaching, therapy, output, acousticStatus. The generator derives profile keys, current presentation version, voice identities and the fixed greeting adapter.
- `media`: `motion` (null or exact reviewed poster/opening/listening assets) and optional `staticMedia` (poster/directory first-party assets and hashes).
- Optional `writtenChat`: localized lead, focus, second, method and one of the existing programme IDs; otherwise the shared chat welcome and persona-specific passport direction are derived without a per-coach chat switch.
- Optional reviewed `gates` and `archivedGreetingVoices`. All five admission flags default to false. Never infer real acoustic/device/provider acceptance from generated source, photos or a unit test.

Run `node scripts/generate-coach-module-index.mjs` once. It generates six wrappers, five coach indexes and the standard scenario projections. `--check` is read-only and fails for stale generated files. Existing authored folders must not be overwritten. Only public projection data goes into the public index; runtime banks stay separate.

Then run the existing coaching release checks and the source/media readiness command. Do not admit unapproved locales, substitute voice/face identities, remove accepted history, or create paid provider use. Real device/acoustic/provider checks and protected release remain mandatory.

## New standard coaching scenario

Author one JSON file `lib/coaching/scenario-modules/<slug>-v<edition>.json` with slug (lowercase ASCII/underscore), edition (positive integer), published (explicit editorial decision, false for a draft), title and description (en/ru/es), stages. Supported preset is the established 20-minute thematic coaching runtime, six shared stages and ordinary text checkpoints. The contact stage is supplied by the engine, not by the author. Supply five stages in order: situation, method, insight, support, integration. Each stage has id, localized label and 1–4 fields, each field key, localized label, localized question. Questions must be distinct in each language. No extra field kinds, custom JavaScript, arbitrary provider/model choices, clinical interventions or invented consent.

The generator derives immutable session IDs `module_<slug>_v<edition>`, scoped checkpoint IDs, existing timing windows and catalogue/public/runtime projections. The existing thematic entry route, compiler, stage navigation, protocol schema and normal template inventory consume them. The newest published edition is shown in the additional-session picker; older published editions remain executable for exact history/recovery. Append a new edition file to change a released body; retain earlier published files. The generator rejects changes/removal of earlier generated released bodies. Drafts never enter the runtime registry.

A fresh standard-module entry automatically derives its only canonical scenario pin, including an unset/null initial admission value. The default initial prompt carries that same pin and authored questions; explicit missing, null or wrong recovery pins remain rejected. No per-scenario version override is needed. The existing template seed/published-head procedure, protected CI and hourly production release still apply; no database write is performed by the generator. This is not proof of a hosted client journey. The standard preset deliberately does not auto-enable native meditation, timed audio cues, clinical/therapy paths, ratings, tests, new storage artifacts, purchases or course entitlements. Those require a reviewed adapter or an existing supported specialized format. The separate modular assessment-course constructor is unchanged.

No new CI workflow, provider, paid service, migration or manual production deployment. Existing registered coach and scenario releases retain their exact source and IDs.

## Reusable interactions and scoped publication

A standalone manifest or lesson may declare `interactions: [{"kind":"tarot-selection-v1","field":"cards"}]` (use its actual authored field key). The compiler validates a registered interaction kind and unique field and derives the edition-scoped checkpoint ID. Public/runtime projections agree. The same adapter is used by dialogue, gated checkpoint, reviewed result and saved archive for any module. A new kind requires one reviewed adapter; a new scenario using an existing kind requires no component edits. Existing literal answer, review and storage consent remain authoritative. Unknown kinds fail closed. No arbitrary executable imports, provider authority or automatic confirmation.

The protected release lane may run `node --conditions=react-server scripts/seed-protocol-templates.mjs --standard-modules` followed by the same command with `--verify-only`. This derives all published standard templates, inserts immutable versions and missing heads only, preserves Studio head edits, and verifies source and schema parity in the existing transactional CLI. No per-scenario SQL or new tables. The trusted release coordinator must invoke this lane from exact protected source before serving new entries. Never grant the web app the seed role or seed production from PR code. Until that lane is wired/executed and hosted acceptance verified, registration is not LIVE.

## Open-ended inventory contract

Approving a new coach or scenario approves its own immutable ID, version, content and applicable evidence, never a new global count or closed roster. Additive modules use the existing generated indexes and shared release lane. Existing legacy IDs and released editions are compatibility contracts, not a maximum inventory size. Do not update hard-coded totals to unblock legitimate additions: derive expected public identities from the admission registry, expected scenario editions from the generated source projection, and exercise every registered identity, applicable locale and protocol. Compare complete sets, reject duplicates and missing projections, and keep held coaches and drafts out. Fixed per-module schema requirements, historical recovery pins, voice evidence, consent, privacy, billing and protected CI remain mandatory. A stale generated index must be regenerated, not ignored; a failed individual module must not be admitted to make an inventory test pass.
