# Carmen — attentive listening V5 (2026-12-25 Toronto)

Owner explicitly accepted the latest breathing take at 15:53 Toronto: "Подходит заноси на сайт" (message Sentinel_5dd3597c93048191988603b2402a46b6). This replaces the rejected, accelerated/square earlier iterations; it is visual approval only, not proof of production playback.

- HeyGen Video 1 native generation 3c7f0f56ac444dceae733ae55d112e4d, using the same approved start/end anchor c48f20d03ea94e9aa45592ae527587ea; 15 included plan credits, no additional payment.
- Native silent master cd2cede89daf94422c83c59dd899b58e93052e0e9b5d01b434a6ac15a51eca07; 243 frames at 24 fps, 10.125 seconds. Audio removed; fixed portrait crop 630×840, matching the existing Carmen portrait. No temporal retiming, speech animation or new camera admission.
- Accepted published candidate carmen-listening-1ec6ffe2-v2.mp4 SHA256 1ec6ffe273bfdbce9d29e75bccad7329ca3e6de89f92d4e4eb8083bebec9b1ca; poster SHA256 41a80b8533a970227a079603f649901e4a9cb905e1dcc77cee4b49864e90b482. Silence, decode, dimensions, duration and anchor measured. Old → new 2.37/255 MAE, new → old 2.52, self 2.12 at 210×280.
- Stable two-layer stage preloads both clips; outgoing remains moving until a requested incoming anchor has decoded. Late frames and stale phase requests cannot cause a mid-expression cut. 180 ms overlap; same framing. Reduced motion, offscreen, camera locks and protected hold stay respected. Voice never waits for the video.
- Local controller and asset/source checks passed 10/10. Browser bundle built, but the environment's Chromium executable was unavailable, so browser and actual mobile acceptance remain pending. Normal protected CI and publication required. No independent merge bypass or production probe.
