# My Coach personality catalogue v2

24 editorial style axes in five groups, 8 public personas × 24 baseline values (192), five behavior anchors per axis (120), 3 mode modifier profiles. Each integer score 1–10 maps to an explicit two-score behavior band; the numeric value also reaches the provider. These are preferences, not validated psychological traits.

The versioned source catalog is the sole editorial authority (no remote editable prompt text). Each account's explicit saved snapshot is persisted separately for persona and format in the existing encrypted private personal-coaching envelope. Save freezes all 24 effective scores, not just deltas; later baseline changes do not silently alter a saved snapshot. Scope and optimistic revision are checked; clearing a preset restores format defaults. No new database migration or plaintext table.

Native voice entry automatically loads a preset before starting, captures the chosen values once, and submits only bounded integer preferences through the existing verified token admission path. Gemini receives server-generated behavioral descriptions; no user-supplied prompt text. Existing rehearsal privacy, consent, language lock, safety, protocol verification and provider restrictions remain.

Remaining integration review: legacy text and non-native paid/business routes, provider prompt length and real dialogue behavior, mobile UX and cross-account integration tests. No production deployment is asserted.

2026-12-06: normalized four-table editorial projection deployed to Holistic House Supabase; 24/120/192/72 rows verified, RLS on, backend SELECT only, no anon or authenticated access. Server resolves the selected published profile and compares all scores and anchors against the immutable reviewed source; falls back to bundled catalogue on unavailability or drift. Native token path uses full anchors and private relay/text path uses bounded compact anchors. Saved personal data remains in encrypted account envelope. Text turns read current saved profile; native session captures current effective values. Private relay reconnect can read a newer saved preset. Live UX and exact-HEAD build still require verification.
