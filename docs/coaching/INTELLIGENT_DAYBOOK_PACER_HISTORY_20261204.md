# Intelligent Daybook 04.3/04.4/04.7 · optional timing, audio and assigned history

Extends merged #6174 without changing the active #6182/#6178/#6173 branches. Existing owner-reviewed Express records, source IDs and journal CAS/readback remain authoritative. No new API, database, provider, quota or release workflow.

The user may start/pause a three-minute optional timer on a practice instruction. Only observed monotonic intervals are counted; tab hiding/suspension is excluded, time is bounded, never advances an instruction or proves completion. Checkpoints are saved through the existing journal on pause, step transitions and explicit stop, not on every tick. Hard close before acknowledgement can lose the last unsaved interval; the saved checkpoint is authoritative. Existing records without a timed portion remain unknown. This is the measured timer portion, not an inferred total wall-clock duration.

Optional authored instruction audio uses an explicitly chosen browser-reported local voice only. It does not use Gemini or remote TTS; if no local voice is available, text remains available. No autoplay, client reflection or private result is spoken.

My Practices is a read-only, explicit full-journal history across prior assigned Express sources with coach/status filters. It verifies the original reviewed source revision, deterministic owner/source ID, exact tags and saved attempt envelope. Stale, ambiguous or removed source records are not represented as verified; the original journal is untouched. Historical records do not launch a prior recommendation. Voice completion and independent practice remain distinct.

Local synthetic clock/domain checks and registered native tests; protected CI, device-local audio availability, authenticated WebKit/Chromium and LIVE remain to verify. Other course adapters and spoken Practice Review are not completed by this slice.
