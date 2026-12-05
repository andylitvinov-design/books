# New-course runtime checkpoint contract
All 35 unadmitted authored course scopes reuse the shared gate. This follow-up adds a deterministic event replay, original-language owner projection and exact optimistic CAS/readback adapter for a trusted encrypted store.
- Scope includes account, course run, protocol attempt, program, lesson, variant, template/scenario version, language and fixed coach.
- Only actual trusted transport events can be supplied by the future admitted server integration. The adapter deliberately exposes no public endpoint, no voice token, no entitlement or arbitrary client save acknowledgment.
- Replay starts with the exact authored template, validates bounded ordered events and reconstructs state; it never restores a supplied active field or accepted projection.
- A pending save is retried before resume. Other unfinished fields require fresh readiness; previous consent does not authorize a new practice. No clock alone verifies course completion.
- Reports show acknowledged values only, in the original locale; raw history and candidate text are not included in the owner projection.
- The CAS adapter requires the existing owner-bound encrypted store's real read/write functions; it is not an independent database, provider integration or evidence of LIVE.
- Remaining: actual run admission, authenticated transport event construction, encrypted repository integration, provider/private approval and physical mobile acceptance.
