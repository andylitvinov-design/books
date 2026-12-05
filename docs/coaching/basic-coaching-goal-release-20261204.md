# Basic Coaching: goal clarification, 1 × 20 minutes
Owner request, 4 December 2026. Candidate release: `clarity-20261204-goal`.

## Runtime release
Basic Coaching currently opens the existing Clarity Day 1 entry, not an admitted standalone basic_coaching_01 runtime. This candidate therefore updates the real Clarity runtime contract and retains its six progress groups, eight canonical outer axes and immutable previous releases. No old journal, result, clock, consent or run identity is rewritten.

0–1:30 purpose, 1:30–6 wheel, 6–8 priority, 8–11 vision/goal, 11–14 paths, 14–16:30 people/resources/obstacles, 16:30–18:30 action/date, 18:30–20 confirmed summary and optional Dreams Coaching. Speak the purpose before asking the first question. One question at a time; wait and acknowledge. No claim of paid availability: the existing public Dreams Coaching offer remains preview-only until explicitly admitted.

## Release gate (not yet active)
- Verify the generated immutable archive with `node scripts/clarity-scenario-release.mjs verify`.
- Run the targeted new test plus existing Clarity, provider, protocol, and catalog regressions.
- Publish the candidate protocol-template head for each of the three Clarity release scopes in the existing protected database seed process: `node scripts/seed-protocol-templates.mjs --stage-release clarity-20261204-goal`, then `node scripts/seed-protocol-templates.mjs --verify-only --stage-release clarity-20261204-goal`. Use the existing privileged seed environment; do not retrieve or expose database secrets. Preserve all existing heads and exact pins. The active release pointer must not move until the candidate heads resolve to the correct template/schema versions and the six-group display, confirmed goal/first-step fields, resume and private save are verified.
- Test a real 20-minute private voice session in EN/RU/ES, including refusal/partial wheel, confirmed answers, interruptions, resume, saved profile, and the new first spoken line (including cached recording transport). Then activate via the established release command and deploy the reviewed commit to production; verify the actual production alias and first spoken line. The staged PR deliberately does not assert live readiness or activate an unseeded release.
- Dreams Coaching is not automatically enrolled and no private data are transferred without permission. Full standalone course admission/continuation is a separate runtime gate; no fake enrollment.
