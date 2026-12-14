# My Coach performance repair — 14 December 2026

Owner request: measure production twice, remove the first-frame black area,
bound actual HTML to 150,000 UTF-8 bytes, preserve the approved design and
languages, inspect cache/asset retention, and do not enable auto-merge.

## Measured production baseline

The two mobile PageSpeed runs used the canonical `/en/my-coach` page:

- [15:42:37 EST](https://pagespeed.web.dev/analysis/https-holistichouse-vercel-app-en-my-coach/2j9s9ot4tvtpk6zw7d1cjt?form_factor=mobile): score 98, FCP 958 ms, LCP 2476 ms, TBT 10 ms, CLS 0.002315; unused JS 46,308 B.
- [15:42:56 EST](https://pagespeed.web.dev/analysis/https-holistichouse-vercel-app-en-my-coach/rfk9c2x614lty9x4elhue4?form_factor=mobile): score 98, FCP 934 ms, LCP 2476 ms, TBT 0 ms, CLS 0.002315; unused JS 20,701 B.

The canonical domain served release `3d4ee1afc237fe69cdd2778c7aea8dd3f1aed38b`
on Vercel deployment `dpl_441h27BDCTx11EbJ773qtHUQcUg5`. These are baseline
measurements, not a claim that the new candidate is published.

Two anonymous document GETs with `Accept: text/html` returned 274,238 decoded
HTML bytes, `X-HH-Public-HTML: build-static-v1`, and `X-Vercel-Cache: MISS`, then
`HIT` (Age 3). A generic `Accept: */*` request instead receives the intentionally
dynamic document (169,457 B for EN) and cannot establish the browser cache state.
The same two-request check also returned `MISS` then `HIT` for RU (282,175 B,
Age 8) and ES (274,787 B, Age 3). These transport timings are not an iPhone LCP
measurement.
Do not relax cookie, authorization, query, RSC or router-header exclusions to
make a cache probe pass. PRs [#5305](https://github.com/andylitvinov-design/books/pull/5305)
and [#5579](https://github.com/andylitvinov-design/books/pull/5579) are already merged.

The snapshot repeated 99,440 B of extracted CSS. The delivered HTML also repeated
client-boundary chunk references, catalog routes and SVG paths. Subtracting a
trace's LCP breakdown from Lighthouse's simulated LCP does not prove a splash
screen delay. This route has no intro overlay; the media background could obscure
the existing small image while its large poster was pending.

The source PNGs are 1,848,247 B (Mira) and 2,076,018 B (Andy), but neither was an
image request in the observed PageSpeed waterfall. Approved, prebuilt WebP assets
already serve the catalog: Mira 95,474 B and Andy 43,102/99,700 B. The root social
metadata now uses the existing 149,742 B Andy WebP. Source PNGs remain provenance
assets. No image optimizer service or new artwork is introduced.

## Candidate changes

- Existing PR [#6734](https://github.com/andylitvinov-design/books/pull/6734): keep
  the approved small hero image visible without route JavaScript, preload the
  selected hero and delay passive video loading; replace a navigation-only
  import of the full interactive scenario runtime with its generated ID index.
- Existing PR [#6765](https://github.com/andylitvinov-design/books/pull/6765): retain
  canonical catalog routes, prices, availability and null overrides while sharing
  repeated data; wrap the unchanged site providers in one Flight boundary;
  compact the prehydration script with an AST parity test; reuse exact local SVG
  paths; set an explicit modern browserslist including Safari/iOS 16.4+.
- Enforce the 150,000 B budget on the **complete secured snapshot**, including
  inline Flight, CSP and integrity attributes, for EN, RU and ES. A regression
  fails snapshot generation before any snapshot files are replaced.
- Keep original CSS bytes, cascade order, media, deployment query, nonce and
  React resource identity. At most 4 KiB of extracted CSS stays inline. Larger
  subsets use content-addressed static stylesheets; full original sheets remain
  deferred and critical fallback is removed only after all full sheets succeed.
  These external critical subsets are render-blocking. This tradeoff requires
  actual browser and post-release LCP verification; it is not an assertion that
  all critical CSS is inline or that unused CSS has disappeared.

## Old tabs and deployment retention

The existing retention controller was extended by merged
[#6630](https://github.com/andylitvinov-design/books/pull/6630): READY deployments
are kept at least two days, with six recent READY deployments retained. Do not
add a second cleanup controller or force reload an active coaching session.
Vercel Skew Protection's maximum age is a separate setting; retaining a deployment
alone does not prove that old `?dpl=` requests will remain routed to it. The project
API projection did not expose that setting and the dashboard required sign-in.
An actual tab spanning a production release remains a separate acceptance check.

## CTA product decision for this repair

Preserve the current human-coach action (`Message` / `Написать` / `Escribir`) and
its two messenger choices. Do not insert a booking price into an AI coach card
or change the approved catalog layout during a pixel-parity performance repair.
The absence of `Request a session` / `from €50` is recorded as a product choice
for this scope, not treated as a network/cache fault. This document does not
claim a separately verified historical approval to remove that wording.

## Release discipline and acceptance

Both existing PRs retain `hh:hold`, with native auto-merge disabled. One coherent
source update per PR follows local review and the required checks. There is no
direct Vercel deploy, promotion, manual production workflow or new paid resource.

The initial LCP threshold passed twice by only 24 ms. Production acceptance of
the repaired candidate still requires the approved release workflow, exact-SHA
CI, READY deployment and release-evidence, two consecutive post-release mobile
LCP results below 2.5 s, an actual iPhone below 3 s, an old-tab check, cache HIT,
unused JS at most 20 KiB and the visual comparison. Do not label these future
checks as completed based on a local build or a merged PR.

## Integrated local production build

The combined source of #6734 and #6765, on protected base
`bbc9ea747449c0391d68761040f7601d96cc7037`, completed the real Next 15.5.21
production build, full TypeScript validation, all 881 generated pages and all
nine public document snapshots. The ordinary prebuild suites also passed
(2790 coaching tests, 22 public discovery tests and 7 switchboard tests).

| Locale | Measured production HTML | Candidate secured HTML | Candidate Brotli body |
| --- | ---: | ---: | ---: |
| EN | 274,238 B | 132,652 B | 18,431 B |
| RU | 282,175 B | 138,818 B | 19,669 B |
| ES | 274,787 B | 133,038 B | 18,812 B |

All candidate documents pass the 150,000 B build gate, including the Russian
UTF-8 content. The new build has 3881 B of inline critical CSS and six external
critical subsets. Its 21 external script tags are not a measurement of unused
JavaScript; that Lighthouse acceptance remains separate.

The local environment required a 4096 MiB Node heap. Earlier attempts stopped
on memory limits (compiler at 2048 MiB, process termination with 6144 MiB, type
checking at 3072 MiB). No typing, rendering, security or browser protection was
disabled to obtain the successful build. These were local infrastructure
retries; no Vercel deployment or manual production workflow was started.

The integrated WebKit run completed all nine snapshot routes, wire encodings,
HEAD responses, CSP/integrity and isolation checks, no-JavaScript and blocked
chunk first frames, delayed media, real directory/category interactions and
RU/EN/ES CSS restoration. All these functional assertions passed. The full
run nevertheless returned **exit 1** on strict screenshot assertions: 516
pixels in the EN bottom navigation and 514 in the ES navigation differed by
one color-channel level between documents. Do not report this run as an
unqualified visual PASS.

The diagnostic controls found the same 516-pixel difference between two
unchanged full-CSS reference captures, while the new full-CSS reference was
exactly equal to the candidate. In the actual candidate document, critical-only
versus fully restored CSS produced **zero changed pixels in all three locales**;
all visible computed styles after restoration matched the full-CSS reference.
The linked critical assets also matched the same-byte inline control exactly.
These controls identify rendering variance without adding masks or tolerances.
Required CI keeps its strict pixel gates; no acceptance is waived. The local
runtime was Playwright 1.62.1/WebKit 26.5; the required workflow installs pinned
Playwright 1.63.0. This version difference is not itself proof of the cause.

## Local validation — catalog SVG reuse

WebKit 26.5 rendered the actual installed lucide-react 0.511.0 icons and their
replacement with the current catalog, hero and global CSS. All **146 cases**
(121 size/color/fill combinations and 25 styled controls) passed at
**320px/1x, 355px/1x, 390px/3x, 540px/1x, 768px/2x and 1280px/1x**.
Every full-image comparison and its unchanged-reference control reported
**0 changed pixels and 0 maximum channel difference**. The verifier replaces
only the SSR icon markup in the same parent DOM/CSS cascade; an independent
lucide-to-lucide control identified one-channel gradient noise when reloading
the whole document. No pixel tolerance or masks were added.

This review fixed two real rendering differences: the Relationships icon must
inherit its caller's `strokeWidth={1.8}`, and shared paths use `<g>` definitions
instead of a second `<symbol>` viewport, which changed two WebKit edge pixels
for the responsive, non-square Sparkles icon. Four focused semantic/SSR tests
pass. Nine representative coach cards (36 icons) shrink from **16,182 to 9,218
HTML bytes**, saving **6,964 bytes**, including the one-time 1,046-byte definitions.

Evidence: `scripts/verify-my-coach-catalog-icons.mjs --engine=webkit` and
`tests/my-coach-catalog-icons.test.mjs`. The JSON report explicitly records
`requestedEngines: ["webkit"]` and `fullBrowserMatrix: false`. WebKit uses real
Debian runtime libraries extracted into an owned QA directory, with host
validation enabled. The separate Chromium package was downloaded and checksum
verified, but this execution environment rejects its ProcessSingleton Unix
socket (`Operation not permitted`); Chromium pixel/coverage checks remain
blocked. These results establish local SVG parity, not physical-iPhone timing
or full-page production acceptance.

## Local validation — mobile shell, 320px and 430px

The completed production build in `books-verify` was tested with WebKit 26.5 at
**320 × 568 / 2x** and **430 × 932 / 3x**, for **EN, RU and ES**. All six public
My Coach scenarios passed with normal motion enabled: fresh guest, returning
guest after reload, and a guest with existing analytics/statistics opt-out
cookies. Each had zero horizontal overflow, a decoded and visible hero, no
unsolicited dialog, and seven accessible mobile-dock destinations verified by
actual hit tests. Real button clicks switched Business, Love and Magic, retained
the two canonical course destinations in each category, and changed the selected
coach. Selecting the Mira favorite and the local Express Relax course preference
survived reload in all six cases. No session CTA, private form, sign-in or provider
was submitted. No uncaught page errors, external requests or mutating browser
requests were observed; external origins and non-GET/HEAD requests were blocked.

Returning cookie-free documents exercised `x-hh-public-html: build-static-v1`.
Opt-out requests bypassed that snapshot and returned `private, no-cache, no-store`.
The `/privacy` opt-out appeared inline with the correct selected state, zero
overflow and no modal. Private `/app` requests and all subsequent portrait/locale
redirect documents returned `private, no-store` without a public snapshot. The
existing ES cabinet bridge still led to EN. All six private guest views had no
unsolicited dialog, no uncaught page error and no blocked dock destination. These
are local routing/privacy checks, not a Vercel cache HIT or production analytics
transport result.

A separate existing-page issue was recorded, without expanding this repair:
`/app/portrait` guest layout has **28px EN/ES and 30px RU overflow at 320px**, and
**27px EN/ES and 30px RU at 430px**. A bounded EN320 diagnostic confirmed it after
`load` and `document.fonts.ready`. Its `AppWorkspaceNavigator`,
`CabinetGuestOverview`, `MySpaceTopics`, associated CSS, portrait route, cabinet
CSS and global CSS are unchanged from protected base
`bbc9ea747449c0391d68761040f7601d96cc7037`. SiteShell adds no DOM wrapper and keeps
the tested component order/guards. The diagnostic observed the existing clipped
`CabinetGuestOverview.heroGlow` outside its parent bounds; this is not claimed
as the cause of the document overflow. The private layout finding remains an
explicit issue outside the My Coach performance change.

Evidence: `/tmp/hh-my-coach-mobile-320-430/acceptance-summary.json`,
`report.json`, `private-followup.json`, `private-overflow-diagnostic.json`, and
per-locale screenshots in that directory. The first raw report preserves a QA
measurement race on the established `/app` redirect. The private-only follow-up
resolved that race by waiting for `/app/portrait`; it retains the separate real
overflow failures instead of labelling the complete private layout matrix green.
No runtime, verification source, dependency manifest or build was changed for
this check. The local Next servers and browser contexts were closed in `finally`.
Physical-iPhone timing and the other viewport/browser checks remain separate.
