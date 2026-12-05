# Holistic House design

Design version **1** · Pilot **My Coach** · Source and production reference `37440fa69853f4c317adc608ca59a84d37a75518`.

This is a record of the shipped design. Use the existing components and their responsive rules. The [Holistic Light Design Bible](docs/design/HOLISTIC_LIGHT_DESIGN_BIBLE.md) defines shared conventions. Its semantic primitives are opt-in.

## Color and form

| Role | Source value | Source |
| --- | --- | --- |
| Shared warm canvas, surface, ink | `#fbf5e9`, `#fffcf7`, `#143d3a` | [Holistic Light tokens](app/holistic-light-tokens.css) |
| Shared action and focus | `#067a67`, `#176e6e` | [Holistic Light tokens](app/holistic-light-tokens.css) |
| Shared chip, control, card and hero radius | `14px`, `18px`, `22px`, `28px` | [Holistic Light tokens](app/holistic-light-tokens.css) |
| Public My Coach page canvas | `#f8f5ef` | [My Coach page CSS](app/%5Blocale%5D/my-coach/page.module.css) |
| My Coach catalog canvas and ink | `#faf6ef` with a `#f7f0e6` radial wash, `#123f34` | [Catalog CSS](components/my-coach-catalog.module.css) |
| My Coach landing hero | `#20392e` with a `#ddbd76` border, `28px` radius on desktop and `24px` on mobile | [Landing CSS](components/my-coach-mira-landing.module.css) |
| Hero action and programs link | Hero action ink `#fffdf4`. Programs surface `#fffaf2` with ink `#103e31`. Both use `999px` radius. | [Landing CSS](components/my-coach-mira-landing.module.css), [rendered baseline](docs/design/my-coach/v1/manifest.json) |
| Course comparison cards | `#fffcf7` and `#dfc69a` border in the shared card rule | [Program comparison CSS](components/my-coach-program-comparison.module.css) |

The landing uses the existing shell, full-width hero, separate programs action and horizontally scrollable coach portrait rail. The hero uses white copy and localized controls. The primary action is 14px at the 390px baseline and 19px at 1440px. The programs action is 12.48px and 15px respectively. Preserve the per-surface CSS and check longer RU and ES labels at the same viewport. Keep controls discoverable by role, name and keyboard, and keep horizontal scrolling confined to its intended region.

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

Version 1 records the public guest landing in EN/RU/ES at 390×844 and 1440×1000. The [versioned manifest and PNGs](docs/design/my-coach/v1/) capture production project `prj_4jAwcx6lrKyUKZ3R9vgC5xwwyC0b` at deployment `dpl_J9356iZT2AqjyWJGBAPLqbZWRdPE` under the [issue #6012 scope](https://github.com/andylitvinov-design/books/issues/6012). The guard checks approved computed styles, screenshot differences, document overflow, accessible names, selection semantics and keyboard focus. The raw screenshots preserve the rendered site styles. CI compares the paired `-fixture.png` images with the repository’s Noto Sans test font and 8px sampling to eliminate system-font wrapping differences between macOS and Linux. The CSS font family, color, radius and size are checked before the test font is applied. It masks moving video and the production-generated Samir poster and uses fresh guest contexts with synthetic signed-out API responses.

Run `node scripts/verify-my-coach-design.mjs --prove-regression` with Playwright 1.63.0 installed in the environment (`HH_PLAYWRIGHT_PACKAGE` if installed separately) and the candidate running at `HH_PUBLIC_QA_ORIGIN` (default `http://127.0.0.1:3100`). The mutation runs inside the browser and must be rejected. Candidate screenshots are written to `artifacts/my-coach-design/`.

For an intentional change, share same-state before and after screenshots and obtain explicit owner approval in the issue before publishing a baseline update. Capture candidates with `--capture` outside CI using the exact reference source SHA. Add a new version directory and stage it. Use `git write-tree` and `git rev-parse <staged-tree>:docs/design/my-coach/vN` to get its tree ID. The owner records `HH_DESIGN_APPROVED my-coach vN <tree-id>` on its own line in a GitHub issue comment. Set `version` and the numeric `approvalCommentId` from that comment in `current.json` and update DESIGN.md in the same PR. CI checks the exact approved tree and rejects edits to previously published snapshots. Keep previous version directories intact. Revert via a protected PR that restores the prior pointer and design documentation together with any UI changes necessary to pass the previous baseline. Run the guard before publication.

## Stitch

Use the pinned [Stitch Skills](https://github.com/google-labs-code/stitch-skills/tree/38ab6f9f2f0c46714256a1001a130765eb7ef3da) source extraction workflow. The project skill includes installation and MCP boundaries. Local design work and CI use repository source and Playwright.
