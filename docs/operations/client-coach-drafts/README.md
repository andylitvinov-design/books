# Private client coach authoring — staged slice (#7018)

This slice provides owner-only encrypted authoring, a private editor and photo, canonical voice/style/method parameters, exact-revision read/save/discard and a neutral, saved-tone-specific RU/EN preview **descriptor only**. It grants neither public catalogue access nor Gemini transport admission. The feature flag defaults off, and the route fails closed if the private table is absent. No live data migration or provider requests are made by this PR.

## Release holds

1. Run the isolated integration test against the CLI migration `supabase/migrations/20261226134229_hh_private_client_coach_drafts.sql` and require the auth/privacy/browser checks before rollout. Only an authorized migration operator may install the reviewed migration. Verify forced RLS and column privileges. Disable the editor flag first to roll back access and retain encrypted drafts. Discard and account deletion remain independent of new authoring.
2. Keep `HH_CLIENT_COACH_DRAFTS_ENABLED` off until schema deployment and the private mobile journey are reviewed. No existing public coach or session routing is altered.
3. Complete neutral audio audition using the already permitted transport. The current secondary TTS endpoint is explicitly disabled, and a stock recording of another coach does not meet the personal-voice promise. Do not re-enable the secondary route, send private photo/name/style text to an unapproved provider, or claim a preview descriptor is sound.
4. Prove the general private live module admission through the existing canonical registry/runtime, owner context, consent, free-tier limits, microphone start/response/interruption/end, and an independent two-way mobile acceptance. Catalogue sharing or publication is a separate explicitly authorized workflow.

## Local evidence

The candidate schema and actual store SQL ran in ephemeral PostgreSQL 17.5 (PGlite) with synthetic owner fixtures; RLS and direct anon/authenticated access, cross-owner write, CAS and replay, discard ciphertext erasure and account cascade were tested. Node unit tests cover exact voice names, command/receipt scope, local JPEG re-encoding, encrypted persistence and lost-response retry. No production data or credentials were used. The interactive browser acceptance remains open.
