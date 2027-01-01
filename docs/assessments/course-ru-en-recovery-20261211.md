# Course assessment recovery / Восстановление тестов RU/EN — 2026-12-11

Scope: exact pinned editions in the mandatory course catalogs, not every assessment in the library. Live database audit against `data/assessments/v16-ru-edition-release.mjs` and `data/discovery/business-efficiency-v1.mjs` on `codex/public-book-library`. Checked published status, UUID, locale, content hash and item count; this is not browser admission or LIVE acceptance.

| Course | Slots | Published EN | Published RU | Missing EN | Missing RU |
| --- | ---: | ---: | ---: | ---: | ---: |
| Self-discovery V16 | 48 | 48 | 43 | 0 | 5 |
| Business efficiency V1 | 32 | 27 | 23 | 5 | 9 |

V16 contains 398 item positions, 326 currently covered by exact RU pins. Interpretation rows exist for all 91 exact found locale editions; not a new proof of every interpretation band. The 16 disabled reserves are outside this mandatory-slot count and require separate audit before enabling. Business V2 is a different instrument registry, not a denominator for V1.

The counts below describe the 11 December database snapshot. [#6613](https://github.com/andylitvinov-design/books/pull/6613) subsequently merged the V16 Russian admission code in `041c3e7a`. A new registry readback is required to update the published counts and confirm which versions the runner admits.

## Recovery queue at the time of the audit (13 distinct missing method keys; ERQ shared)

| Key | Course | Missing locale | Recovery and release gates |
| --- | --- | --- | --- |
| erq | both | RU | Existing English source and held RU draft; [Stanford original/translation](https://spl.stanford.edu/resources); academic permission is not commercial digital permission. Obtain written rights for intended use and the exact Russian edition. |
| mhc-sf | V16 | RU | Existing EN + held RU draft; [Keyes overview](https://peplab.web.unc.edu/wp-content/uploads/sites/18901/2018/11/MHC-SFoverview.pdf); verify exact version and reuse/translation terms and review score categories. |
| scs-sf | V16 | RU | Existing EN + held RU draft; [author information/translation guidelines](https://self-compassion.org/self-compassion-scales-for-researchers/); compare authorized adaptation or review independent forward/back translation; do not claim equivalence to the 26-item instrument. |
| brief-maia-2 | V16 | RU | Existing EN + held 24-item RU draft; [UCSF official source and terms](https://osher.ucsf.edu/research/maia); compare exact brief form, not full 37-item MAIA-2, send translated/modified form for records as required. |
| mspss | V16 | RU | Existing EN + held RU draft; [Russian adaptation source index](https://psytests.org.ru/coping/mspss.html); verify publication and exact Russian wording/permissions, retain family/friends/significant-other subscales. |
| cbi-work | business | RU | 7 items already in private registry, source-linked EN; [NFA CBI](https://nfa.dk/media/a4wheblj/cbi-scales.pdf); verify exact authorized wording and anchors. Item 7 reverse, 0–100 mean, source minimum 4 answered, current runner all items. |
| cbi-client | business | RU | 6 items already in private registry, source-linked EN; NFA CBI; 0–100 mean, no reverse, source minimum 3 answered, current runner all items. |
| ipip-via-r-leadership-4 | business | RU | Recovered existing four-item draft from #6591 and staged it in private registry on 2026-12-11. [Public domain](https://ipip.ori.org/newPermission.htm); exact EN pin and score parity verified for all 625 answer vectors; reverse 03 and 04, mean 1–5. Independent linguistic review and admission required. |
| uwes-9 | business | EN/RU | Existing private rights hold. [Author site](https://www.wilmarschaufeli.nl/downloads/); confirm commercial agreement; do not transmit employee results to author/vendor. |
| mwms | business | EN/RU | Existing private hold uses mwms-19; explicit alias needed in recovery mapping (not a new test). [Official multilingual packet](https://selfdeterminationtheory.org/multidimensional-work-motivation-scale/); EN and RU source exist; verify commercial permission and scoring. |
| edmondson-team-psychological-safety | business | EN/RU | New private metadata records for seven-item source [DOI](https://doi.org/10.2307/2666999). Confirm commercial digital permission and exact authorized wording. Organizational aggregate only; no employee ratings. |
| copsoq-iii | business | EN/RU | Existing private edition hold. [Network guidelines](https://www.copsoq-network.org/licence-guidelines-and-questionnaire): coordinate national/locale team, identify authorized edition, no charge for questionnaire itself, distinguish consulting fees; do not assemble a fictitious CORE-only test. |
| riasec-interest-profile | business | EN/RU | Proposed O*NET Mini-IP 2.0 (30 items), source-only EN/RU records staged. [Official resource](https://www.onetcenter.org/IP.html), [API questions](https://services.onetcenter.org/reference/mnm/ip/ip_questions_30), [license](https://www.onetcenter.org/license_tools.html), [Developer License](https://www.onetcenter.org/license_toolsdev.html). Verbatim English redistribution under CC BY-ND with attribution; translation is an adaptation requiring validation and modification notice before release. Exact full item file and API score version not yet obtained. External original self-directed career exploration is possible, not a completed HH test. |

Additional Business V2 candidates IWPQ-18 and REQ-16 are held; HSE-35 EN/RU stored, not equivalent to Edmondson or COPSOQ. Existing HH work check-ins, recovery, motivation and work-conditions tools can cover themes during the licensing stage, but must keep separate IDs and scoring, and cannot be counted as the missing validated instruments.

## Verified DB writes in this session

Private `app_private.business_effectiveness_instrument_registry` grew from 98 to 104 records, 40 to 43 method keys. All six additions are non-released. Existing records untouched; no canonical assessment version or interpretation changed.
- ipip-via-r-leadership-4/en/linked-canonical-v1 — existing source ID cff96f74-e0b3-5ccb-a648-cb004d993ec7, hash sha256:0e35d422e46f0067da10b8cfd2be5e799f89c772b923887e304976118df54171
- ipip-via-r-leadership-4/ru/hh-ru-leadership-review-v1 — 4 translated items from #6591 candidate blob 8444c71723633bff611460ad40a8443c9776eefb
- edmondson-team-psychological-safety/en and ru/source-review-v1 — rights hold, no text
- riasec-interest-profile/en and ru/onet-mini-ip-v2-source-review — edition hold, no text

Readback:
```sql
select instrument_key,instrument_locale,edition,content_status,release_enabled,
 jsonb_array_length(questions) as stored_questions
from app_private.business_effectiveness_instrument_registry
where instrument_key in ('ipip-via-r-leadership-4','edmondson-team-psychological-safety','riasec-interest-profile')
order by 1,2,3;
```

## Release sequence and acceptance

1. Use merged #6613 as the V16 admission reference. Coordinate remaining library translations with #6591 and reuse exact drafts to avoid duplicate versions. #6617 is interpretation work, not proof of translation admission.
2. Secure source rights / authorized edition evidence; independent bilingual review; preserve IDs, anchors, missing-answer rules, reverse keys, weights and subscales. Label translations not validated when applicable. First priority IPIP Leadership and CBI work/client; SCS-SF and MSPSS source review; then brief MAIA-2 and MHC-SF; commercial rights items separately.
3. Register immutable canonical RU/EN versions with content hashes and matched interpretation rows. Preserve prior result history. Update course pins only after registry and scorer checks; no silent EN fallback.
4. Test min/max, all reverse items, partial responses and language equivalence. Run protected CI; verify both routes and results against exact live deployment; do not set release flag based only on metadata.
5. No individual psychometric responses or scores for hiring, promotion or employer ranking. Separate individual self-development from voluntary, threshold-protected organizational aggregate reporting.

Remaining blockers at the time of the audit: 5 missing canonical RU V16, 9 missing canonical RU and 5 missing canonical EN Business V1. No new canonical publication, merge, deployment, author permission obtained, or live UI acceptance in this session. No new licensed paid services purchased.
