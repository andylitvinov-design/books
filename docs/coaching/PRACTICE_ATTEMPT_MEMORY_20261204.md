# Package 05 — Practice Memory / versioned attempt lifecycle
2026-12-04. Independent pure state contract, not another database, provider, consent store or entitlement system. This module is intentionally not connected to production writes while #6176/#6148 own the registry, dialogue and canonical native journal paths.

The trusted owner-scoped session runtime must resolve the real eligible resource and independently verify safety and access before constructing an attempt. It generates exact session/attempt/decision/event IDs, pins resource version and maximum duration. The journal's existing encrypted, revisioned CAS/write/readback remains authoritative; this module cannot prove a browser's self-reported event, provider permission or owner access.

The reducer rejects missing/mismatched scope, unsupported transitions, invalid duration, raw transcript fields, duplicate event ID with different content, stale revisions and different rating targets. Recommendation is not execution. Interruption preserves elapsed duration and requires explicit fresh readiness/permission before resumed practice; a different practice gets a new attempt, not a mutation of resource ID. Acknowledged event ID retries are idempotent. Completion/feedback are separate. Outcomes are subjective and cannot award course credit.

The adaptive evidence projection deduplicates same-attempt revisions, rejects divergent histories, separates versions and never promotes partial history into a positive recommendation. Discomfort/decline excludes automatic repeat; no clinical efficacy inference. Only owner-confirmed self-report. No raw data or history to Gemini Free.

## Integration remaining
- Add the structured event list into the existing versioned owner journal format through the current canonical serializer/reader and CAS, preserving old journal versions; do not create duplicate separate notes. Do not modify canonical native serializers while another PR owns them.
- Bind selected resource and explicit consent to the actual Director's event sequence, stage and timer. Only project static neutral instructions to Free. Other transports must use the same contract.
- Test saved readback, page reload/resume, stopped/declined outcomes, cross-account isolation and actual mobile device. Feed authorized complete history to the existing Practice Intelligence selector and Daybook (no duplicate selector).
- The full test suite and hosted acceptance remain required. Source-only component tests do not establish deployed persistence.

Preflight: protected base f173a64189491bfc8ad934642622aa4bc8ca281f; unique new branch; independent new source/test/docs paths; no new paid providers, schema, workflow or Vercel deployment. No edit to active #6176, #6148, #6171. Existing protected one-publish and hourly release policy applies.
