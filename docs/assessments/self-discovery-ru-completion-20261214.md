# Self Discovery: four missing Russian editions

This release completes the Russian questionnaire content, exact course pins and
registration path for K6, MSPSS, SCS-SF and Brief MAIA-2 in the current V14.1
course. It reuses the existing assessment runner, account storage and journal.
The separate V16 course is not activated or relabelled.

| Method | Questions | Report dimensions | Scoring |
| --- | ---: | ---: | --- |
| K6 | 6 | 1 | Sum 0–24; previous 30 days; no reverse items |
| MSPSS | 12 | 4 | Three four-item means and overall mean, each 1–7 |
| SCS-SF | 12 | 1 | Total mean 1–5; reverse 1, 4, 8, 9, 11, 12 |
| Brief MAIA-2 | 24 | 8 | Eight independent three-item sums 0–15; reverse 6, 9, 10, 11, 12, 15 |

All 54 Russian item texts are preserved from the existing project review.
The K6 text also matches the earlier #6591 draft. Release metadata and Russian
instructions have been reviewed against the exact registered English forms.
New IDs and `hh-ru-20261214-v1-unvalidated` distinguish this release from earlier
unregistered candidates. All original English definitions and saved results
retain their existing identities and bytes.

## Source evidence and interpretation

- Kessler's [author page](https://rckessler.scholars.harvard.edu/k10-and-k6-scales)
  permits free use and translations with citation and copyright attribution.
- Zimet's [MSPSS page](https://gzimet.wixsite.com/mspss) permits free use with
  citation. A separate research-only generic letter is not represented as a
  personal commercial licence. The existing account catalog omitted `free:true`,
  which prevented the course's localized entry resolver from offering MSPSS;
  the omission is corrected for this source-cleared planned course method.
- Neff's [signed SCS-SF sheet](https://self-compassion.org/wp-content/uploads/2021/03/SCS-SF-information.pdf)
  grants any-purpose use. Its final page and the
  [author FAQ](https://self-compassion.org/faqs-for-researchers/) describe ESEM as
  a recommendation for a validation study/publication, not prior approval for
  using a clearly labelled editorial translation. Only the total is reported;
  no unreliable short-form subscales or invented clinical cutoffs are added.
- [UCSF's MAIA terms](https://osher.ucsf.edu/sites/osher.ucsf.edu/files/inline-files/MAIA2%202018.05.27.pdf)
  permit free use and modifications without written permission, with attribution
  and disclosure. The request for a translation copy for records is recorded as
  unsent; no author email or approval is fabricated. The 24-item selection is
  from [Rogowska et al. 2023](https://doi.org/10.1038/s41598-023-48536-0).
  Item .09 matches the current author PDF; the English record is not rewritten.
  The 32-item Russian MAIA-R is a different form and supplies no norms here.

These are AI-assisted editorial translations, not independently validated Russian
adaptations. Existing descriptive interpretation paths are used without
transferring English clinical bands, Polish sample norms, or historical report
receipts onto the new editions. No overall MAIA score is introduced.

## Registration and verification

The additive seed `supabase/seeds/self-discovery-ru-completion-20261214.sql`
verifies the exact published English source, scoring, range, timeframe,
canonical payload hash, absence of a competing Russian release, and full row
equality. Reapplication is a no-op; conflicting bytes fail the transaction.
New attempts require the exact Russian edition to remain published.

The existing methodology suite imports the focused finite-domain scorer,
course/catalog, receipt, language and interpretation cases. The existing App
database suite invokes the real PostgreSQL helper, including corrupt-registration
rejection, idempotent seed, saved and resumed answers, separate EN/RU attempts,
private journal receipts, wrong-account denial and retired-edition rejection.
These isolated tests do not claim Supabase Auth or production browser acceptance.

The offline report exporter requires a real DB metadata snapshot and exact local
Git source proof. It generates eight report payloads (two report languages per
Russian edition) with finite-domain parity and separate additive digests.
Historical interpretation releases remain immutable. Source/CI, database
registration and the existing hourly production publication are separate stages.

Other planned methodologies remain distinct. ERQ has conflicting source
permission statements and is not silently cleared by this release. Native BRS
is owned by existing #6770 rather than duplicated here.
