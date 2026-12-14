# Declarative program → scenario registry → menu → session
A new free nonclinical 20-minute program uses one source file
`lib/coaching/scenario-modules/program-<slug>-v<edition>.json`. Fields:
kind="program", slug, positive edition, published, title/description in en/ru/es,
access="free", sessions (1–24 ordered objects with slug, title, description and
the existing five authored standard stages). The contact stage is engine-owned.
Each lesson derives an immutable session ID and program edition, count and position.
Publish an updated program by appending a new edition; keep all released source files.
The shared generator compiles the entire program into its existing public/runtime
indexes and protocol template inventory. No per-program menu or router edits.
Run the existing generator once as part of the authoring commit. Existing protected
template seeding, CI, deployment and eligibility checks remain necessary.

The compact menu now appends current registered programs and standalone scenarios,
with localized details and selectable lessons. Only the newest published whole
program edition is visible in the menu. Older exact IDs remain recoverable.
A same-page trusted click starts the existing selected-session preparation, without
a repeated recorded greeting. The canonical route provides a direct start view.
An authenticated explicit selection with a verified none-history preview and
a matching real published template enters automatically without a duplicate start
click. Prior history, failed verification, authentication, microphone/provider
consent and voice eligibility retain their existing choices and gates.
No auto-start of a microphone from a URL or after lost browser activation.
No production test content or personal records are created by this change.

This is the existing standard nonclinical 20-minute preset, NOT admission for
arbitrary durations, paid programs, clinical or specialized meditation formats.
Unsupported paid manifests are rejected; never silently give away paid access.
Paid course soft entry and credit fulfillment remain separately tracked in #6608
and #2634. The remaining specialized adapters must be implemented and verified
before claiming universal program support.
