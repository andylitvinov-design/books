# Wan 2.2 editorial video pilot — My Coach · 2026-12-10

Direct Replicate HTTP integration; no Higgsfield, GPU rental, SDK, public API, database migration, webhook, scheduled generation, or build-time provider request. Existing HeyGen and Simli stay unchanged. This is a reusable Node provider adapter plus owner-operated editorial pilot, not a released customer video feature.

## Setup (owner)

1. Sign into https://replicate.com/account/api-tokens and configure REPLICATE_API_TOKEN in a local secret environment, never in Git, chat, logs or NEXT_PUBLIC variables. Review billing and approve the single pilot call separately. No paid account creation or spend is implied by this source change.
2. With Node 22, ffmpeg and ffprobe, run:
   - node scripts/coach-wan-review.mjs check
   - node scripts/coach-wan-review.mjs plan mira-reaction-01 mira i2v
   - node scripts/coach-wan-review.mjs plan mira-speech-01 mira s2v /path/to/reviewed-five-second-coach-voice.wav
3. Only when explicitly approved, set HH_COACH_WAN_ENABLED=true and HH_COACH_WAN_SPEND_APPROVED=true in the owner environment and replace plan with submit for one unique run ID. S2V audio must be the existing coach's approved non-client editorial voice, between 1 and 5 seconds. The script does not establish speaker rights or semantic consent; the operator must confirm them.
4. Use node scripts/coach-wan-review.mjs status mira-reaction-01 to inspect the same job and archive an independently fetched completed MP4 in ~/hh-wan-review/<run>/review.mp4. Repeat only status, never resubmit on an uncertain POST. If the receipt has no ID, reconcile in the Replicate dashboard before any new spend. Turn off the two flags after the pilot; GET remains available. Never publish raw provider URLs.
5. Verify identity, clothing, frame/camera match, lips, no clipping, first/last frame, mobile playback, and actual billing. MP4 header, full FFmpeg decode, stream checks, maximum 10.2 seconds and local SHA-256 are technical checks, not artistic approval. Existing reviewed asset ingestion and reaction registry remain the only public publication path.

The image must match the existing registered V4 original anchor SHA-256; it is converted to a bounded JPEG data URL. No uploaded client photos, coaching transcript, test results, or private session data are accepted by this pilot. I2V uses the official fast model, 81 frames at 16 fps, 720p, no interpolation. S2V uses official audio-driven model with a fixed prompt; safety settings are not disabled. Price snapshot: I2V $0.11/clip; S2V $0.02/output second, approximately $0.10 for 5 seconds, not a guaranteed charge cap. No automatic retries or alternate paid model. Provider time limit 10 minutes. Local job receipt is written before submission; ambiguous network failure blocks reuse of the same run ID.

Sources: https://replicate.com/wan-video/wan-2.2-i2v-fast ; https://replicate.com/wan-video/wan-2.2-s2v/api ; https://replicate.com/docs/reference/http/ .

## Next release stage

After an approved real pilot, extend existing Coach Companion (#6532) with durable owner-scoped queue, consent, idempotency, server-enforced budget and private media archive using existing Supabase infrastructure. Use approved existing Gemini voices (RU/EN/ES), no full histories, explicit customer consent, and text fallback. Do not expose a client metered endpoint until rate/financial and deletion controls pass. No automatic publication, no change to live calls, no change to existing approved media. Exact-head CI and protected release gates remain mandatory.

Focused tests: node --test tests/coach-wan-provider.test.mjs (mocked; no provider spend).
