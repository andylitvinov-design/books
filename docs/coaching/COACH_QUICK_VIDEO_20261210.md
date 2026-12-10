# Quick coach editorial video — owner workflow (10 Dec 2026)

No Higgsfield subscription, no GPU rental, no new public API, no customer billing or production configuration change. Keep merged #6549 I2V/S2V and draft #6550 client commerce separate. Wan Animate is mapped to Mix/Replace (keeps scene), Wan Motion to Move (keeps target portrait and transfers motion). Kling 2.5 Turbo uses the existing official Kling adapter. Wan is direct Alibaba Singapore standard mode, no fal.ai dependency (fal announces removal of both Wan Animate endpoints on 2027-01-04).

Node 22 + ffmpeg/ffprobe on an owner workstation. Approved public site PNG/JPEG; Wan also needs an approved 2–5 s MP4 at a stable public HTTPS URL on our site or an explicit owner-controlled host in HH_COACH_VIDEO_REFERENCE_HOSTS (comma-separated). No signed or client media. Verify identity and rights to both sources before transmission. No real customer or session footage. Set DASHSCOPE_API_KEY (and optionally DASHSCOPE_WORKSPACE_ID for Singapore) / existing KLING_API_KEY locally through secret manager. Do not paste keys into chat, commit, command history or browser. No provisioning or purchase done here.

```
node scripts/coach-quick-video.mjs check
node scripts/coach-quick-video.mjs plan <unique-run> wan-motion <public-coach-image> <public-reference-mp4>
node scripts/coach-quick-video.mjs plan <unique-run> wan-animate <public-coach-image> <public-reference-mp4>
node scripts/coach-quick-video.mjs plan <unique-run> kling-turbo <public-coach-image> "Natural warm smile, fixed camera."
```

Plan checks actual Wan input length and displays current published Singapore standard indicative estimate ($0.60 Move, $0.90 Mix for five seconds); Kling cost must be independently checked in the existing official account (not inferred from fal). Provider output duration may differ; estimate not a hard cap. Review actual account price and budget before explicit single submission. To submit set HH_COACH_QUICK_VIDEO_SPEND_APPROVED=true locally, change plan to submit and append --approve. Turn flag off after submission. Then:

```
node scripts/coach-quick-video.mjs wait <unique-run>
```

Polls the same job every 15s, at most 40 times; status is a single read. A run directory cannot be reused for submit; if uncertain reconcile in provider dashboard, not retry. Kling can recover by external ID. Only allowlisted provider output hosts, HTTPS, bounded MP4 and FFmpeg full decode; unknown Kling CDN requires owner-confirmed HH_COACH_VIDEO_OUTPUT_HOSTS or download through existing official studio. Saves ~/hh-coach-quick-video/<run>/review.mp4 and local SHA, never publishes. Temporary output expires; review now, then use existing editorial ingestion for approved assets. No auto fallback or auto purchase; requires verified credentials and one separately approved live smoke. Existing /admin/videos#kling-scene-studio remains the browser workflow; no claim of an integrated browser Wan UI yet.

Sources: https://www.alibabacloud.com/help/en/model-studio/wan-animate-move-api ; https://www.alibabacloud.com/help/en/model-studio/wan-animate-mix-api ; https://www.alibabacloud.com/help/en/model-studio/wan2-2-animate-move ; https://www.alibabacloud.com/help/en/model-studio/wan2-2-animate-mix ; https://fal.ai/models/fal-ai/wan/v2.2-14b/animate/move/api .

Tests: node --test tests/coach-quick-video.test.mjs. No provider network in unit tests. Keep draft until exact-head tests and owner review. No CI/deploy bypass.
