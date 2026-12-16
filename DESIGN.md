# Holistic House design

Design version **4** · Pilot **My Coach** · Render source `0cf32688207e63e1eba83007a722df2d2af3cf12` · [Combined change #6466](https://github.com/andylitvinov-design/books/pull/6466).

This records the versioned design reference selected by `docs/design/my-coach/current.json`. A reference is distinct from deployment evidence; confirm the serving release through `/api/public/release-evidence`. Use the existing components and their responsive rules. The [Holistic Light Design Bible](docs/design/HOLISTIC_LIGHT_DESIGN_BIBLE.md) defines shared conventions. Its semantic primitives are opt-in.

## Color and form

| Role | Source value | Source |
| --- | --- | --- |
| Shared warm canvas, surface, ink | `#fbf5e9`, `#fffcf7`, `#143d3a` | [Holistic Light tokens](app/holistic-light-tokens.css) |
| Shared action and focus | `#067a67`, `#176e6e` | [Holistic Light tokens](app/holistic-light-tokens.css) |
| Shared chip, control, card and hero radius | `14px`, `18px`, `22px`, `28px` | [Holistic Light tokens](app/holistic-light-tokens.css) |
| Public My Coach page canvas | `#f8f5ef` | [My Coach page CSS](app/%5Blocale%5D/my-coach/page.module.css) |
| My Coach header, canvas and ink | Chocolate `#23170f`, cream `#f8efdd`, cream header ink `#fff5df`, green body ink `#123f34` | [Landing CSS](components/my-coach-mira-landing.module.css) |
| My Coach landing hero | `#20392e` with a `#e2c17a` border and cream frame, `28px` radius on desktop and `24px` on mobile | [Landing CSS](components/my-coach-mira-landing.module.css) |
| Hero action and course cards | Gold action gradient `#ffe999` → `#ffba25`, ink `#281d0b`, `999px` radius. Course surface `#fff5e3`, green border and ink, `12px` radius. | [Landing CSS](components/my-coach-mira-landing.module.css), [rendered baseline](docs/design/my-coach/v4/manifest.json) |
| Shared mobile dock | Emerald surface, cream single-line labels at least `10px`, gold border, seven existing destinations and raised Tests action | [Unified dock CSS](app/unified-mobile-dock.css) |
| Course comparison cards | `#fffcf7` and `#dfc69a` border in the shared card rule | [Program comparison CSS](components/my-coach-program-comparison.module.css) |

The landing uses the existing shell, four course directions, a full-width portrait with a separate 44px conversation action, two canonical course cards below it, and the horizontally scrollable coach rail. Six original portraits and names fit before the raised mobile dock; short phones reduce portrait height without shrinking the action targets. The primary action is 14.43px at the 390px baseline and 19px at 1440px. The mobile header retains the wordmark, language, iHelp and compact account menu, including balance and cabinet access. Preserve the per-surface CSS and check longer RU and ES labels at the same viewport. Keep controls discoverable by role, name and keyboard, and keep horizontal scrolling confined to its intended region.

## Routes and component ownership

All public paths below support `{locale}` = `en`, `ru` or `es`. Keep existing localized links and language selection.

| Surface | Route or entry | Component and behavior |
| --- | --- | --- |
| My Coach and AI Coach | `/{locale}/my-coach` | [MyCoachCatalog](components/my-coach-catalog.jsx) owns filters, hero and persona rail. [Persona registry](lib/coaching/persona-registry.mjs) owns labels and supported coaching methods. |
| Friend | Persona and supportive acquaintance inside the existing My Coach flow | The [acquaintance protocol](lib/coaching/coach-acquaintance.mjs) governs supportive first contact. The companion style stays within the existing fictional AI role and consent flow. |
| Therapist | `/{locale}/my-coach` via the human filter, with profile at `/{locale}/my-coach/real/{slug}` | The human practitioner card and [MyCoachHumanSpecialist](components/my-coach-human-specialist.tsx) keep human services distinct from AI coaching. The catalog filter is the source of truth for the human view. |
| Session UI | `/{locale}/coaching/sessions?coach={id}` and existing session launch routes | [Session entry](app/%5Blocale%5D/coaching/sessions/page.jsx) resolves selection. [MyCoachLiveDialogue](components/my-coach-live-dialogue.jsx) and [call dock CSS](components/my-coach-call-dock.module.css) own pre-start and in-session states. Keep existing microphone and provider consent. |
| Courses | `/{locale}/my-coach/programs` and `/{locale}/my-coach/programs/{program}` | [Comparison](components/my-coach-program-comparison.jsx) and existing launch pages keep course and persona context. |
| Tests | `/{locale}/tests` | [Public tests entry](app/%5Blocale%5D/tests/page.tsx) and [FreeEntryLanding](components/free-entry-landing.tsx). Assessment results and account data stay in their existing protected flow. |

## Design Guard and version history

Version 4 records the complete mobile reference and shared dock together, captured from the exact render source above in fresh EN/RU/ES guest sessions, with Mira and All selected. Its [six fixtures and manifest](docs/design/my-coach/v4/) retain the 4% threshold. The existing guard also verifies 320×568, 354×655, 390×680 and 430×740 geometry, the real compact account menu and direction changes. V1–V3 remain immutable. The precise owner approval is bound to the V4 subtree through `approvalCommentId`, never inferred from a previous dock-only candidate.

Version 1 records the public guest landing in EN/RU/ES at 390×844 and 1440×1000. The [versioned manifest and PNGs](docs/design/my-coach/v1/) capture production project `prj_4jAwcx6lrKyUKZ3R9vgC5xwwyC0b` at deployment `dpl_J9356iZT2AqjyWJGBAPLqbZWRdPE` under the [issue #6012 scope](https://github.com/andylitvinov-design/books/issues/6012). The guard checks approved computed styles, screenshot differences, document overflow, accessible names, selection semantics and keyboard focus. The raw screenshots preserve the rendered site styles. CI compares the paired `-fixture.png` images with the repository’s Noto Sans test font and 8px sampling to eliminate system-font wrapping differences between macOS and Linux. The CSS font family, color, radius and size are checked before the test font is applied. It masks moving video and the production-generated Samir poster and uses fresh guest contexts with synthetic signed-out API responses.

Run `node scripts/verify-my-coach-design.mjs --prove-regression` with Playwright 1.63.0 installed in the environment (`HH_PLAYWRIGHT_PACKAGE` if installed separately) and the candidate running at `HH_PUBLIC_QA_ORIGIN` (default `http://127.0.0.1:3100`). The mutation runs inside the browser and must be rejected. Candidate screenshots are written to `artifacts/my-coach-design/`.

For an intentional change, share same-state before and after screenshots and obtain explicit owner approval in the issue before publishing a baseline update. Capture candidates with `--capture` outside CI using the exact reference source SHA. Add a new version directory and stage it. Use `git write-tree` and `git rev-parse <staged-tree>:docs/design/my-coach/vN` to get its tree ID. The owner records `HH_DESIGN_APPROVED my-coach vN <tree-id>` on its own line in a GitHub issue comment. Set `version` and the numeric `approvalCommentId` from that comment in `current.json` and update DESIGN.md in the same PR. CI checks the exact approved tree and rejects edits to previously published snapshots. Keep previous version directories intact. Revert via a protected PR that restores the prior pointer and design documentation together with any UI changes necessary to pass the previous baseline. Run the guard before publication.

## Stitch

Use the pinned [Stitch Skills](https://github.com/google-labs-code/stitch-skills/tree/38ab6f9f2f0c46714256a1001a130765eb7ef3da) source extraction workflow. The project skill includes installation and MCP boundaries. Local design work and CI use repository source and Playwright.
