# Readings — approved mobile layout, 1 December 2026

Canonical existing route: /{en,ru,es}/academy/principles-of-energywork?section=readings. Guest public service selector; program query remains supported. No new page shell, API, provider, checkout, or deploy workflow.

Owner-approved mobile reference: 832×1806 screenshot; four program buttons (Main, Free, Master, Pro); four service buttons; Readings selected. Keep existing header, language and global dock. Hero spans the content area with scenic art and cream serif heading. One question field plus deliberate microphone, four stacked image-left cards, green rounded arrow targets, bottom personalized-reading action. At wide viewport cards become two columns. Art uses existing optimized site illustrations rather than reproducing the screenshot as a flattened UI. The mockup's estimated durations are not published as verified service terms.

Four working routes: existing I Ching, Taoist master, Tarot practitioner and business analysis. Input returns the existing local guidance helper, explicitly distinguished from a master reading, with no auto-send or storage. Dictation uses existing opt-in/browser disclosure. Business readings are symbolic support, not financial forecasts.

PR #6055 covers AI Taoist Advice separately; its exact changed filenames were checked and this patch does not change any of those files. Keep both fixes. First-party functional QA: all EN/RU/ES cards, 320/354/390/430 widths, Safari input/dictation permission, desktop 768/1440, dock non-overlap and existing consented request routes. Source contracts added; rendered visual overlay and full type/build/production acceptance remain required. No separate preview or extra Vercel deployment.

GLOBAL_PR_ONE_PUBLISH_V1: staged_before_open=yes; local_checks=partial; post_open_head_updates=0; extra_waves=none; cost_new_spend=NO_NEW_SERVICES.
