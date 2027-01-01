# Native Brief Resilience Scale (BRS) — source review and exact registration, 2026-12-14

Lesson 2 uses the existing six-question account assessment runner, its scored report and exact course receipt. The English original and separately identified Russian/Spanish Holistic House translations are registered in source. Availability still requires a matching `published` database row: merely merging a catalog entry does not unlock a missing, retired or altered definition. Historical externally entered scores remain readable and never become native completion receipts.

## Source decision

The previous draft imposed an additional commercial-use letter requirement that is not present in the reviewed public protocol. That blanket hold is removed on the following stated basis:

- [PhenX protocol 251401](https://www.phenxtoolkit.org/protocols/view/251401), DOI 10.82568/phenx_toolkit/251401, explicitly marks this protocol as freely available with no permission required for use. It supplies the six original English statements, five anchors and scoring key. We rely on that affirmative protocol availability statement, rather than merely the absence of a prohibition.
- [PhenX guidance](https://www.phenxtoolkit.org/help/guidance) places its database and supporting documentation under CC BY 4.0 and distinguishes protocols that have limited availability. Attribution is retained. This is not represented as a personal author licence issued to Holistic House, nor as a blanket licence for all instruments appearing in the Toolkit.
- [Bruce W. Smith's author translation guide, hosted by Duke University](https://agingcenter.duke.edu/sites/default/files/2026-06/translation-guide-for-the-brs_2026.pdf), reproduces the English form and gives translation, back-translation and validation recommendations. Its internal version refers to translations known on June 24, 2020 despite the hosting path dated 2026. No prior-author-approval condition appears in that guide. Validation recommendations are not recast as an invented rights restriction.
- Original instrument citation: Smith, B. W., Dalen, J., Wiggins, K., Tooley, E., Christopher, P., & Bernard, J. (2008). The brief resilience scale: Assessing the ability to bounce back. *International Journal of Behavioral Medicine, 15*(3), 194–200. DOI 10.1080/10705500802222972.

RU and ES are independent HH forward translations, marked `hh-ru-v1-unvalidated` and `hh-es-v1-unvalidated`. They are not presented as published validated translations or as psychometrically equivalent to English. Each retains the exact original definition ID/hash as provenance. English wording, question count, order, anchors and reverse-key arithmetic are shared. No personal permission email to a different researcher is used as a licence for this service.

## Scoring and result contract

Six required integer answers range from 1 to 5. Reverse items 2, 4 and 6 as `6 − answer`, then average all six keyed answers. The result ranges from 1 to 5; higher scores describe greater self-reported ability to recover from stress. All-equal answers yield 3, not an extreme. No diagnosis, percentile, population mean or improvement claim is inferred.

The PhenX display includes an infeasible upper endpoint of 6 in its high-score guidance. We preserve the mathematically correct maximum of 5 and use a continuous descriptive report without importing that erroneous endpoint or treating guidance bands as clinical norms. BRS is distinct from the four-item BRCS; their definitions, scoring, history and dimensions remain separate.

## Immutable editions

| Locale | Definition ID | Content hash |
| --- | --- | --- |
| EN | `2a7b2c76-7b35-51e3-8f5b-bfb29489d0af` | `sha256:9eebcf14135b74abd5079968eea3565eef7678002598557057ed93eb993fae45` |
| RU | `63255559-19b7-5d1a-9630-40adb03835c9` | `sha256:9aeaec1e5c2ca512786954fb190c7a87328c9a4150c71f29042cdf5ba2650721` |
| ES | `f9500707-641b-5bf0-bfbe-734df32471d5` | `sha256:9a733bbdaebf380b4755604a5a5135f1c5706f805f08170891545472042c4b7d` |

These hashes supersede only the unpublished draft payloads from PR #6770. No stored definition or result is rewritten. The root coordinator's read-only production inspection on December 14 confirmed the existing `en/ru/es` constraint and no registered BRS definitions. Registration still rejects any conflicting identity or changed row encountered at application time.

## Publication and verification

`node scripts/export-brs-native-registration.mjs --check` verifies that the normal migration and review copy contain the exact source definitions. `--write` regenerates artifacts locally; neither command connects to a database. The insert-only transaction registers EN before its RU/ES translations and verifies every stored definition field, published status, source provenance, questions and numeric answer schema. Existing IDs are not overwritten; altered hashes, inactive rows, mismatched JSON or a competing edition fail the transaction.

Runtime account catalog and journal admission require exact canonical JSON, hash, ID and `published` status. Localized receipts require both the English source and the selected translation to be registered. The native form is account-only, free and explicitly selected; it does not enter guest/starter recommendations or create a second runner. The normal course continuation and current lesson IDs remain intact.

`tests/brs-native-admission.test.mjs` sends all 15,625 possible answer vectors for each language through the actual production `scoreAssessment` API (46,875 calls), against an independent fixed published-key formula. The test cannot be silently skipped behind a release flag. Additional cases cover extrema, invalid/missing answers, definition spoofing, source/translation provenance, catalog and receipt publication checks, language routing, continuous reports, native history, external history isolation and exact SQL artifacts. Focused integration and full source preflight results are recorded in the delivery report; these local checks do not claim protected CI, database application or deployed browser acceptance.

Source preparation is confined to the existing PR #6770. The normal protected merge and hourly production publisher remain the only release path; this change does not authorize a manual deployment or extra paid service.
