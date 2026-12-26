# My Coach Studio closed voice audition

Issue #6867 asks for owner-only coach and scenario audition, versioned publication, and RU/EN live acceptance. This change covers the saved Studio coach in the existing owner-only voice audition.

- Protected source reviewed at `b51e58318d0d28ed8130a79b83efe6ede45e1c89`. Reused the Studio editors from #6868, #6883, #6887 and #6889 and the protocol inventory from #6890/#6891. Concurrent draft #6893 covers a separate database constraint.
- A verified owner can open an RU/EN audition for a saved Studio revision. The server reads the owner's row and resolves its passport, portrait version, locale and voice before minting through the existing constrained, tool-free Gemini Live transport. The client verifies the returned binding. Recording samples, the audition and public voice admission are separate statuses.
- Local Source Preflight and TypeScript passed. 311 focused Node tests passed, including constrained token fixtures and existing PCM regression tests. Local anonymous page checks redirected to admin sign-in and verified the exact audition page's microphone and WebSocket headers. Local app credentials were absent, so the token endpoint failed closed.
- Branch `codex/studio-owner-audition-6867`. Protected CI, merge, ordinary production publication and owner real-audio acceptance were pending when this report was committed.
- #6699 detects and seeds changes in the source-controlled published standard roster. Its scoped CLI is present on protected source. Credential metadata returned HTTP 403, scoped database acceptance is pending and the draft review hold remains. This PR does not add a runtime registry entry, approve a voice for public use, size a public scenario rollout, or change production configuration.

Next action is protected CI and, once deployed, a signed-in owner RU/EN audition with a fictional example. Scenario launch, runtime scenario registration and managed public publication remain open under #6867.

CI repair on #6894: the original test harness predated the additional audition mode. The same one-tap/first-response test now exercises both Diana and Studio in RU/EN. The existing private microphone rule list is preserved, with a separate exact Studio document rule. Source Preflight with TypeScript, 125 focused tests and all 2,892 coaching release assertions passed locally.

Second CI repair covers two verified source assertions. Public cache policy remains unchanged, with Studio microphone permission using the existing exact-route header pattern. Relay assertions now distinguish both owner-only audition modes from direct navigation and ASR vocabulary negotiation. All 142 targeted assertions and 624 relay assertions passed. The existing registrar seeded eight exact standard templates twice in disposable PostgreSQL and independently verified parity without duplicate heads or versions. No hosted seeding or flag change was performed.
