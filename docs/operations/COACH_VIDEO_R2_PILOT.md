# My Coach: R2 pilot for two public MP4s

This change moves delivery, not media ownership. It does not move any personal video,
client audio, transcript, session data, API, image, or model connection. No file was
re-encoded; Vercel remains a fallback, so this pilot targets **Fast Data Transfer**,
not removal of Deployment/Function Storage.

## Read-only staging check

Run `node scripts/verify-coach-video-r2.mjs --local`. The output gives exactly
two public source files under `public/`, byte lengths, SHA-256 digests and R2 object
keys. Never upload the rest of the repository or use the private client-delivery bucket.

## Cloudflare preparation (dedicated public bucket)

1. Verify the owner-approved Cloudflare account already has R2 Standard enabled, an
   existing DNS zone in the same account, and account-level free-tier headroom.
   If access, paid subscription or zone onboarding is required, stop before changing
   billing, nameservers or the main site's DNS.
2. Use a dedicated R2 Standard bucket containing only these already-public MP4s.
   Add an approved media-only custom HTTPS hostname (not the website hostname).
   Disable `r2.dev` public access. Do not route via a Worker or Vercel.
3. Upload the two byte-identical files under the exact keys printed by the verifier.
   Set `Content-Type: video/mp4` and
   `Cache-Control: public, max-age=31536000, immutable`. Do not overwrite a
   hash-versioned key. Leave first-party files in the Git deployment during
   the pilot. Configure caching only for the dedicated host's
   `/my-coach/reaction-v4/` paths, honor origin cache headers, and do not cache errors.
4. Bucket CORS: exact existing production website origin
   `https://holistichouse.vercel.app`, methods `GET, HEAD`, request header
   `Range`, expose `Accept-Ranges, Content-Range, Content-Length`. No credentials.
   Add another website origin only after that origin is separately approved and
   tested. If CORS changes after a cache fill, purge only those two CDN objects
   before revalidating.
5. Run `node scripts/verify-coach-video-r2.mjs https://<approved-media-host>`.
   Both objects must pass status/type/cache/CORS checks, byte-exact `206` and
   full SHA-256. A redirect is a failure. Check warmed `CF-Cache-Status` as well.

See [Cloudflare public buckets](https://developers.cloudflare.com/r2/buckets/public-buckets/),
[CORS](https://developers.cloudflare.com/r2/buckets/cors/), and
[R2 Standard pricing](https://developers.cloudflare.com/r2/pricing/).

## Ship and test

- Default: leave both `NEXT_PUBLIC_HH_COACH_VIDEO_R2_*` variables unset.
  The catalogue preserves the original introduction. The two pilot assets are
  held until a coach is selected; on a directly opened coach screen/session
  the existing viewport/visibility/motion gates activate playback.
- After the verified Cloudflare preflight, set
  `NEXT_PUBLIC_HH_COACH_VIDEO_R2_ORIGIN=https://<approved-media-host>` and
  `NEXT_PUBLIC_HH_COACH_VIDEO_R2_ENABLED=true` on the production environment
  for the next existing scheduled build. Values are build-time and contain
  no secrets. Do not trigger an extra deployment. The same gate adds the
  single host to the localized coach documents' `media-src` only. The existing
  navigation boundary opens a fresh document when crossing this policy (only
  while the flag is enabled). If a client navigation cannot obtain a fresh
  document, the player keeps the first-party source instead of violating CSP.
- Test EN/RU/ES in Chrome, WebKit and on a real iPhone. Check the catalogue before
  selection, then Mira and Samir, separate original/return/presence timing and
  session visual layers; check reduced motion, hidden tab, coach switch, silence
  and voice continuity. Include a cold navigation and a normal in-site navigation,
  because CSP belongs to the original HTML document, not a client route change.
- Capture a network trace: no pilot MP4 before opening, no Vercel pilot MP4 on
  healthy CDN, one application-level fallback when CDN is blocked, stable
  poster/last frame if both fail. Browser byte ranges are not app-level retries.
  Verify original appearance/geometry and no new console errors on those routes.
  No voice/microphone/session action should occur when video falls back.
- Rollback: set the build-time flag to `false` for the next **normal** release.
  Before the release, a failing CDN request already falls back for the affected
  clip. This is not an instant feature-flag change and does not delete assets.

## Measure impact before expanding

Record canonical serving SHA and the exact two legacy paths' Vercel outbound
bytes + requests, seven days before and seven days after. Use matching environment
filters and report totals and bytes per 100 actual eligible coach openings
(if opening counts aren't available, say so and do not claim normalized savings).
Separately record Cloudflare R2 bytes, operations, cache and cost, and actual
production fallback requests. Pilot target: >=90% lower Vercel bytes for the two
paths with no mobile/visual/audio regression. Savings are not confirmed before
this readback; do not project them to Function Storage or the entire invoice.

## Owner-authorized, expiring test upload in existing production build
The owner created the empty Standard bucket `holistichouse-media` and enabled its test-only r2.dev URL. Dashboard screenshot shows $0.00 billable usage, 86 bytes stored, 63 Class A and 36 Class B operations for the account (Nov 5–Dec 5). The owner requested upload of the two already-public files. Do not use the test hostname for production playback.
The uploader is invoked by the existing `scripts/prepare-my-coach-natural-mp4.mjs` at the end of the normal media prebuild, via `--production-build`. The package manifest and release-check policy are unchanged. It skips all non-Vercel/non-production/non-protected-branch builds and skips unless `HH_COACH_R2_UPLOAD_UNTIL` is a fresh future UTC time no more than 24 hours away. The protected release must pass CI before merge. Use existing server-only R2 keys only, never disclose them, restrict the code to the two exact SHA-versioned objects in the public bucket, no overwrite or private bucket changes. Failed upload/verification emits HOLD without breaking the existing site build. After the first verified upload, expire the config. No new services, workflows or separate deployments. Test URL is never a production media origin. Directed emotion playback retains first-party source validation.
