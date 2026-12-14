# Holistic House Social Publisher · Instagram Login

Status: first commissioning increment. Reuses existing Growth Studio and issue [#1214](https://github.com/andylitvinov-design/books/issues/1214). Neither this PR nor an OAuth connection authorizes a test post. Native publication is not enabled by this increment; report production and Meta receipts separately.

## Reuse, not a second publisher

- Owner entry: `/admin/growth-studio#social-publisher`. Existing verified admin sessions, editorial drafts, manual calendar and audit receipts remain canonical. Preserve the existing Facebook Login/Page adapter and its current target identity; do not copy its token into the Instagram Login namespace.
- Existing authorized targets: work `@wizards.secrets`, personal `@andy.therapist`. Add Carmen, Cleopatra and other project/locale routing only after the owner pins the intended exact professional handles. Content language is not authority to guess a destination. No conversion of consumer accounts or edit to an existing Meta production login without separate intent.
- Existing Supabase owner identity is reused by the admin guard. Existing editorial Redis remains source of truth for approval/CAS and this isolated encrypted credential lane. Do not add another queue, copy tokens to client-visible Supabase tables, or write a production migration merely to introduce a duplicate source of truth.
- Media: first-party Cloudflare versioned references only; do not allow arbitrary URL/redirect, media upload to Vercel, signed/private archive URL, or catalog feed credentials. Keep exact SHA, type, bytes, size/duration and approval evidence for each registered object. Stable assets should remain fetchable by Meta without cookies.

## Meta commissioning (owner's own professional accounts)

1. Look at [Meta Apps](https://developers.facebook.com/apps/) after owner login. Reuse an eligible app/product first; do not remove or alter a distinct Facebook Login integration. If none exists, create **Holistic House Social Publisher** in the verified entity; no paid services.
2. Configure [Instagram API with Instagram Login](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login); add each managed Instagram professional account to the dashboard as appropriate. Standard Access applies to owned/managed professional accounts added to the dashboard; Advanced Access/App Review/business verification when required by the actual target/access state. Do not promise enablement until dashboard and grant readback.
3. Exact redirect URI: `https://holistichouse.vercel.app/api/admin/growth-studio/instagram-login/callback`. Set separate server-only `META_INSTAGRAM_APP_ID` (Instagram App ID), `META_INSTAGRAM_APP_SECRET`, `META_INSTAGRAM_REDIRECT_URI`, and pin `META_GRAPH_API_VERSION` to the supported reviewed version (v27.0 per current project). Reuse configured encrypted token key `META_TOKEN_ENCRYPTION_KEY` and Redis connection only if present; do not expose any value in code, chat, URL logs, status, or repo.
4. For each account, owner clicks Connect and grants `instagram_business_basic,instagram_business_content_publish`. State is sealed, one-use and owner-session-bound. The callback exchanges the code server-side, verifies the canonical professional ID and username, and writes only encrypted credentials. Inspect binding separately per account. `configured_unverified` from stored status is not a fresh provider test. Monitor expiry; the independent `HH_GROWTH_INSTAGRAM_TOKEN_REFRESH_ENABLED` flag is OFF until commission. Long-lived token refresh uses the existing authenticated five-minute tick and never rotates the old ciphertext if it was disconnected or replaced.
5. Configure Meta's required policy, deauthorization and data deletion from the existing reviewed legal policies and routes before any broader rollout. Operator validates actual Meta Developer Dashboard requirements. The current disconnect deletes only the local adapter credential; owner can revoke the grant in Instagram. Direct insights scope `instagram_business_manage_insights` is a separate future authorization and is not yet requested by these routes.

## Build/acceptance contract for the production queue

One approved immutable envelope per destination: editorial record revision, project/locale, professional ID, format, ordered asset digests, caption/hashtags, cover digest, native AI disclosure selection, schedule in UTC with user timezone, and explicit approval receipt. A change invalidates the approval. One per-destination idempotency key; retries use the same key. Cancellation and pause are atomic before dispatch. Never silently replay a delivered or uncertain item.

Use the existing owner calendar/editorial records, add bounded scheduling fields and indexed due lookup only once, and share the existing protected five-minute hook after existing work. No new paid scheduler. Recheck owner/route/account approval, quotas, asset eligibility and current hold immediately before the non-repeatable send. Separate `queued -> container_pending -> ready -> publish_intent -> receipt_pending -> verified`, with paused/cancelled, bounded retry, authorization-required and manual-unknown terminals. Persist the provider container ID and durable publish intent before calling `media_publish`. If transport fails after intent, query that container only; never create another from an ambiguous `PUBLISHED` or retry a timed-out publish blindly. Save provider media ID and independent readback, including permalink when supported, or short-lived Stories receipt. Publish attempt, Vercel readiness and verified public media are separate evidence.

[Meta format contract](https://developers.facebook.com/documentation/instagram-platform/content-publishing): JPEG Feed, Reels, 2–10 approved carousel items with ordered child containers, and verified-capable Business Stories only. Query actual publishing allowance and enforce a smaller local policy cap. Poll existing container status across ticks; do not wait in a build/HTTP request or manufacture new containers. On top-level AI media pass `is_ai_generated`, never on carousel children. Verify the tag in the provider response/UI during commissioning; caption disclosure alone is not substitute when native disclosure is required. Protect raw unpublished media and credentials; do not expose either through MCP.

### Workflow and integration gates

1. HeyGen/Higgsfield renders enter the existing media library as drafts; actual new paid credits are not authorized by this request. QA includes decoded video/audio, rights, version and target language.
2. Owner approves exact media; ChatGPT prepares copy, hashtags and cover draft for EN/RU/ES. Owner can approve a batch of exact proposed items and destinations in one action. Write backend intents only from a verified owner session/scope and approved envelope.
3. MVP pilot: opt-in one owned test destination and one expressly approved Reel; verify native disclosure, visible account/post, canonical link and delivered stat snapshot. Inject timeout after publish in an isolated mock and prove no duplicate. Exercise per-account cancellation, failed auth, incompatible Story and timezone/DST before a batch.
4. Existing admin capability remains the only write interface until private MCP can be published with authenticated identity and least-privilege scopes. Any ChatGPT/Dot connector needs a private, audited binding with read-calendar/status and explicit write policy; no reusable service-role key in clients or tools. If unavailable, keep web admin usable and report the connector boundary.
5. Existing Vercel Cost Guard applies. Exact-HEAD CI, review, protected merge, hourly publisher, serving production SHA and successful real publish/readback are all separately required. Pending code or fake test credentials are not LIVE.

Source references: [Meta app setup](https://developers.facebook.com/documentation/instagram-platform/create-an-instagram-app), [Instagram Login quick start](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/get-started), [Media insights](https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights).


## Second increment: guarded queue primitives and refresh isolation

This increment does not add a Vercel build trigger, cron, HTTP endpoint, publish toggle, third-party service or Redis instance. The queue core and Redis command interface are dependencies for a later owner-approved end-to-end commissioning. The production Refresh flag is not changed. No existing editorial draft or service is migrated.

- A failed refresh quarantines only that ciphertext. A revoked or invalid account is marked for reconnection; transient errors back off for 15 minutes. Later ticks keep the same one-provider-call limit and can reach another account. A reconnect creates a new ciphertext and is not shadowed by the old hold.
- The native queue uses the existing editorial store for atomic approved-revision checks plus a bounded due index in the same Redis service. The owner approval caller must independently verify the pinned Meta account ID, registered Cloudflare media digests, cover, AI disclosure and scheduling window before sealing. A payload hash checks integrity; it is not proof of human approval. No route may accept a client-computed hash as authorization.
- A delivery key is retained after publish, cancellation or uncertainty. A differing approval for the same media and destination is a conflict, not a second send. A crash or timeout after durable publish intent never causes a second provider publish. A clear connection or editorial pause stops new writes but does not turn an uncertain send into a cancellation. Provider receipt and independently verified account/format/link remain distinct from container readiness.
- Current local tests use fake Redis command and Meta responses. Real Redis Lua, the signed admin UI path, actual provider capabilities (including readback of any required native disclosure), Cloudflare asset attestation and Instagram delivery have not been commissioned. No native content publication or private MCP is enabled. Use approved exact destination/media and a no-spend scope for the first real publication; a website-approved video is not an Instagram approval.

### Schedule precision and format receipts

The approved timestamp is the earliest public send. A prepared container can wait; no external publish happens during up to 70 minutes of preparation. That lead is a provisional budget for a single ten-asset carousel with one skipped five-minute tick, not a promise of timing or shared scheduler capacity. An unstarted or prepared entry more than 30 minutes late pauses without sending. An already attempted send still goes through receipt reconciliation. Confirm real schedule frequency, runtime and headroom before attaching any worker to the shared route; leave it unwired until then.

Receipts require exact provider ID/account, provider timestamp, expected media shape and a matching Instagram surface. A Reel needs a Reel permalink; an IMAGE or CAROUSEL_ALBUM needs a post permalink. A Story needs independently verified membership in that account's Story listing; an expired or unobservable Story must not be counted as verified. Verify AI disclosure through returned supported evidence if required. Instagram Login does not use the Facebook Login-only media_product_type field; an unmatched or unsupported receipt remains unresolved. Remove URL tracking from stored links. Use a separately approved real pilot to verify actual account, timing, format, disclosure and presentation.

## Unified Login (owner approved December 13, 2026)

Meta Developers confirmed Holistic House Messenger is the only existing app in
this portfolio and shows Unified Login rather than legacy Instagram Login for
this addition. The Instagram use case is additive; leave WhatsApp and the older
direct and Page-linked connections unchanged. A separate manual configuration
was saved as Holistic House Social Publish; Meta marked it Instagram-compatible.
It uses a 60-day business integration system user token and only Instagram
accounts. The four permissions are instagram_basic, instagram_content_publish,
instagram_manage_insights, and Meta's required instagram_manage_messages. No
ads, Facebook Page or WhatsApp assets are selected. **Never use the Direct
permission or subscribe to Direct webhooks in Social Publisher.**

- Fixed registered callback:
  `https://holistichouse.vercel.app/api/admin/growth-studio/instagram-unified/callback`
  (do not send a user there until this route and the admin Connect button are
  deployed and configured).
- Owner-only settings: `HH_GROWTH_INSTAGRAM_UNIFIED_ENABLED` defaults off.
  Set `META_UNIFIED_APP_ID`, `META_UNIFIED_APP_SECRET`, `META_UNIFIED_CONFIG_ID`,
  `META_UNIFIED_BUSINESS_ID`, `META_UNIFIED_REDIRECT_URI`. Use the **Meta app**
  secret in protected server configuration, never chat, source, query logs or
  client state. Reuses the existing encrypted Redis store with separate
  provider keys. The direct adapter and its refresh logic must not read BISU tokens.
- The server verifies token/app/scopes, expected portfolio and exact account
  username; it compares an existing stored account ID before replacement.
  Extra grants, expired/permanent tokens, unconfirmed IDs, and unknown pagination
  fail closed; only the selected target is stored. Local disconnect is not Meta
  revocation. Do not share or inspect unrelated media or account data.
- This phase only tests the connection behind a flag. It does **not** enable
  publishing, queue delivery, token rotation, webhook subscriptions, or spend.
  Add tested BISU token management (not `refresh_access_token`), safe reconnect,
  queue adapter and a separately approved end-to-end test before enabling any
  scheduler. Reuse the existing publisher and deployment window.
- Official contract: [Meta Unified Login](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started)
  and [token handling](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/authentication).

### Unified publishing pilot and least privilege

The Unified provider is fixed to Graph v27.0 and binds the exact approved
destination and media digests. It is callable only behind the independent
`HH_GROWTH_INSTAGRAM_UNIFIED_PUBLISH_ENABLED` flag and a trusted per-write
authorization callback, never an HTTP action accepting a browser media URL.
It requires exact HTTPS Cloudflare hostnames in `META_UNIFIED_MEDIA_HOSTS`
and immutable digest-to-URL evidence from the editorial registry. No redirect
is followed. It applies a conservative cap of 10 writes per 24h and pauses if
provider quota cannot be verified. The draft tests images/Reels/carousels
through the queue primitives; Stories remain uncommissioned until their live
capability and receipts are proven. Do not infer owner identity, AI disclosure,
or delivery from the intended values. When a write is ambiguous, reconcile
rather than retry. Keep this path disabled until real test evidence and all
protected checks exist; no separate schedule has been installed.

Meta's [BISU token management](https://developers.facebook.com/documentation/facebook-login/facebook-login-for-business#bisu-token-api)
requires `business_management`, which was not approved or requested. The
60-day pilot with narrow scopes must use deliberate reauthorization before
expiry, not the old Instagram token refresh endpoint or a perpetual token.
Surface expiring connection state, keep pending jobs blocked safely, and make
no expansion to portfolio permissions without specific owner approval.

The queue checks the provider quota before writing its no-repeat publish
intent. A quota failure leaves a definitely-unsent container awaiting
preflight. If policy changes between the intent and POST, a trusted local
no-dispatch result pauses the item. Any timeout or ambiguity after the
provider call remains reconcile-only. Never interpret a provider error body
as proof that no POST was sent.

Reapproval/reschedule compares the stored revision and the newly approved
editorial revision atomically. Only a paused or cancelled, definitely-unsent
item may be replaced. The new approval must keep the exact delivery key,
editorial item, locale and account, and set a new future time. A prior
publish intent, pending receipt, or verified publication is never replaced;
existing unused containers expire on their own.

### Carmen language commissioning

Use the server-only production configuration `META_UNIFIED_CARMEN_RU_ACCOUNT_ID` to pin the existing Holistic House portfolio's Russian professional Instagram asset. Store no numeric account identifiers or credentials in source. Both the OAuth exchange and encrypted readback must match the verified native ID as well as the exact current handle. Reels use exact versioned Cloudflare digest and AI disclosure; no browser-provided media URLs. English media is prepared but remains unassigned until a separate English professional account is verified. No fallback to personal or Russian profiles and no posting just from connecting an account.

### Owner-confirmed routing

| Destination | Project | Locale | Publication |
| --- | --- | --- | --- |
| @mylife.aicoach | `mylife` | EN | Only individually approved general coaching media |
| @carmen.aicoach | `carmen` | EN | Only the approved English rendition from the Carmen media registry |
| @carmen.freelife | `carmen` | RU | Only approved Russian renditions from the Carmen media registry |

The owner reports both English accounts already exist. This is not an OAuth grant or proof of their numeric Meta IDs. Never create duplicate profiles, bind by handle alone, transfer an attached ad account, or cross-publish. Commission separately: verify each professional account in the approved Meta portfolio, pin each unique numeric ID in the server configuration, authorize each target through the existing owner-only flow, and read back the exact identity and expiry. Provider publication remains disabled until the existing editorial/worker path and exact asset authorization are verified; record the first real permalink and owning account after publish. Do not use any personal profile as a fallback.

### Owner-only editorial commissioning

The Reel editor accepts only server-registered Carmen variants and matches their language to the exact Instagram destination. It saves a draft, then the owner approves that revision in the editorial list. A dry run checks the verified connection and the queue envelope without enqueuing or publishing. The existing direct Page-auth button cannot dispatch these drafts. MyLife has an account destination, but no media is admitted until a separate MyLife asset is approved and registered. The first publishing pilot still requires production connection readback, a bounded queue integration, actual owner delivery approval, and a returned Instagram permalink.
