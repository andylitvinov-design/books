# Local voice and mobile checks for #7034

Source base `6b2236fd84a1f2450f2c1a0b5ae9b6b01bda3945`. All probes use synthetic data. They neither call a speech service nor authorize voice. The mobile instrumentation runs inside the existing signed-out Playwright journey on loopback only. It adds no workflow or page navigation. The optional experiments below are separate local commands. They do not change the application lockfile.

## Mobile

Use the existing `scripts/verify-my-coach-design.mjs` against its isolated localhost fixture. For 320, 354, 390 and 430 px across EN, RU and ES it writes a signals JSON beside the existing screenshots, before style normalization or mutation. The signed-out fixture aborts media requests. A zero transfer there only proves the intercepted run. Verify unblocked first load separately before claiming a production result. LCP, FCP, TTFB and INP use ms, CLS is unitless. A null value is missing, including INP with no qualifying interaction. The axe findings are counts per rule and impact. Inspect them locally alongside the existing keyboard, 44 px and overflow checks. No DOM, URLs, query, cookies, IDs or metric objects are exported by this probe.

Use the existing lockfile and keep upstream notices in installed packages. The Next 15.5.21 compiled Web Vitals build is Apache-2.0 (7,914 bytes, SHA-256 `7c55a2162afe161306f72c45309efd4232c4827cb212e2ca64e36f3828b2f0ff`), axe-core 4.11.2 is MPL-2.0 (562,853 bytes minified, SHA-256 `75a700788807cdd9299675e50bae9f627a9f9f368e9296fea717f7123adecb1a`). Both are read from disk by the test only. No package code is copied. npm audit on the existing application lock reported 25 affected packages including Next, two critical. It did not list axe-core or web-vitals separately. This does not establish security of bundled code.

## Session model and VAD

Install only in a disposable directory outside the project. Use eSpeak NG 1.52.0 and FFmpeg from the local PATH. Both run as standalone programs, no binary or voice data is distributed. Only synthetic PCM goes through the pipes.

```sh
QA_DIR=$(mktemp -d)
npm install --prefix "$QA_DIR" --ignore-scripts --save-exact xstate@5.33.5 @ricky0123/vad-web@0.0.31 onnxruntime-web@1.31.1
npm audit --prefix "$QA_DIR"
HH_QA_XSTATE_PACKAGE="$QA_DIR/node_modules/xstate" node scripts/verify-coach-session-model.mjs
HH_VAD_QA_MODULES="$QA_DIR/node_modules" node scripts/compare-coach-local-vad.mjs
```

XState 5.33.5 (MIT, 2,322,626 unpacked bytes) is a test oracle only. It exercises the existing capture admission, scope fence and both relay clients with synthetic callbacks. The middle dialogue sequence is a model trace. Only an actual server can confirm a real reservation release.

Browser VAD 0.0.31 (ISC, 6,755,237 unpacked bytes) uses ONNX Runtime Web 1.31.1 (MIT, 150,622,959 unpacked bytes). Its dependencies include onnxruntime-common, long, platform, protobufjs, flatbuffers and guid-typescript. Retain their license and notice files in the isolated install. The script verifies the 2,327,524-byte model against the [Silero v5.1.2 weights](https://github.com/snakers4/silero-vad/tree/v5.1.2/src/silero_vad/data) (Silero Team, MIT). The isolated npm audit at measurement time reported zero advisories. No WASM or weights enter the web app.

With the default 400 ms minimum real speech threshold on 32 ms frames, Silero missed both short answers. It caught the quiet Russian fixture and avoided the noise trigger, but also detected both echo-only fixtures. Standalone RMS missed one of eight positive fixtures and fired on two of four negatives. Silero missed two positives and fired on two negatives. Neither detector alone can distinguish a loudspeaker from the caller. These measurements exclude the app's echo cancellation. Retain the current detector and acoustic guard. CPU time, process RSS delta and model initialization in Node/WASM are lab values. Repeat on admitted phones before considering a browser rollout.

## Studio

Run with a fresh disposable directory. Keep generated validators outside the site and use only the fixed local schema. The test renders the form in isolation for each source template and validates ten rejected edits per template twice, with a precompiled form validator and a separate strict Ajv instance. It then passes preview, duplicate edition and stage order to the existing Studio compiler. The draft format still requires RU, EN and ES and explicitly forbids publication. Rights, media, prices and runtime registration remain outside editable data. This check exercises neither product activation nor a production migration. The registry candidate is tracked in #7021.

```sh
QA_DIR=$(mktemp -d)
npm install --prefix "$QA_DIR" --ignore-scripts --save-exact @rjsf/core@6.11.1 @rjsf/utils@6.11.1 @rjsf/validator-ajv8@6.11.1 ajv@8.20.0 react@19.2.5 react-dom@19.2.5
npm audit --prefix "$QA_DIR"
HH_STUDIO_QA_DIR="$QA_DIR" node scripts/verify-coach-studio-schema.mjs
```

The three RJSF 6.11.1 packages are Apache-2.0 (installed trees of 2,620,420, 2,844,028 and 337,828 bytes respectively). Ajv 8.20.0 is MIT (1,274,698 bytes installed), React and React DOM 19.2.5 are MIT. Retain the upstream license files in the disposable installation. The isolated audit including transitive packages reported zero advisories at measurement time. The generated code and npm packages are never shipped to visitors.

## Reproducing the mobile defect

Prepare the approved offline posters with `node scripts/prepare-samir-motion-mp4.mjs` in a non-production checkout with ffmpeg-static installed. Run `node --test tests/my-coach-photographic-motion.test.mjs tests/english-home-alias.test.mjs`. Use the regular Design Guard with `--prove-regression` on the local build. The pre-fix guard measured one low-contrast brand on all 12 mobile samples and one unnamed filter on the six samples at 320 and 354 px. The fix uses the existing dark wordmark and localized filter name. The course chooser had three non-existent generic poster paths. It now uses the same module media as the catalogue, and the small approved Genie still (31,310 bytes in the offline fixture instead of 180,602). The large opening frame for the selected hero is unchanged.

## Default motion

The initial reduced-motion guest fixture missed an automatic download. The existing Lighthouse 13.6.0 mobile profile requested 380,276 bytes for the Mira MP4 on the signed-out local catalogue before selection. The common hero now waits for explicit selection of that coach, including on the course page. Load, elapsed time and a coach query parameter cannot start media. The approved first frame remains visible without JavaScript. The immersive greeting and admitted session keep their existing independent playback conditions.

The existing snapshot journey checks a decoded poster with zero media after the previous fallback deadline, then clicks the real Mira choice and checks the opening, return, presence and reduced-motion fallback. No new CI job. Lighthouse 13.6.0 (Apache-2.0, 117 packages, 175 MiB isolated installation, zero advisories in that install) is a local QA tool. No runtime dependency is added.
