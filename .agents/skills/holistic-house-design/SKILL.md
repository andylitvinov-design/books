---
name: holistic-house-design
description: Use for Holistic House UI design, My Coach visual QA, design token extraction, or design baseline updates. Reuse shipped components and the versioned DESIGN.md.
---

1. Read [AGENTS.md](../../../AGENTS.md), [DESIGN.md](../../../DESIGN.md) and the relevant existing CSS and components. Match locale, viewport and guest/account state before using a screenshot.
2. Use the existing component and routing architecture. Preserve session consent, language selection, accessibility and private data boundaries. Use synthetic public fixtures for screenshot comparisons.
3. Run the Design Guard against the candidate. Keep a verified owner approval link with any new visual baseline. Preserve earlier versions in Git and follow the rollback procedure in DESIGN.md.

## Optional Stitch tooling

Use the official marketplace registration shape with the reviewed immutable commit in place of the moving `main` ref:

```sh
codex plugin marketplace add google-labs-code/stitch-skills --ref 38ab6f9f2f0c46714256a1001a130765eb7ef3da \
  --sparse .agents/plugins --sparse plugins/stitch-design --sparse plugins/stitch-build --sparse plugins/stitch-utilities
codex plugin add stitch-design@stitch-skills
codex plugin add stitch-build@stitch-skills
codex plugin add stitch-utilities@stitch-skills
```

Install in the authorized agent environment only. Use `stitch::extract-design-md` in source-code mode for the local workflow. For optional Stitch MCP, follow the [official setup](https://stitch.withgoogle.com/docs/mcp/setup/) with an existing authorized account. Verify read-only connection and available quota before any remote workflow. Use repository source and local Playwright if authentication or quota is unavailable. Keep billing disabled and credentials and client data outside Stitch and Git.
