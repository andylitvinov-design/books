# HH Cloud Worker: micro HTTP adapter candidate (#6052)

This is an optional execution mode of the existing #6051 public evidence engine,
not a new queue, GitHub runner, workflow, API, scheduler, or proof of OCI deployment.
The full mode remains the default for the existing GitHub public audit and uses the same bounded HTTP transport; no additional HTTP pass is introduced.

## Validation and invocation
Node.js 22, curl, supported Linux with systemd. Test with `node --test tests/ci-public-live-evidence.test.mjs`.
`node scripts/ci-public-live-evidence.mjs /path/to/receipt --http-only` runs two bounded observations of the canonical public routes (root + EN/RU/ES). It never invokes npx, Lighthouse, PSI or arbitrary URLs. Root redirects only to the exact known same-origin EN route. DNS/TLS readiness and TTFB are timings, not a full health or release gate. `HTTP_ONLY_*_PENDING_IDENTITY` must never be interpreted as full LIVE or proof of current served SHA. OCI resource and account-specific free quota must be confirmed before installation. No paid fallback.

For an already authorized running Oracle VM, place the reviewed exact script at `/opt/hh-cloud-worker/scripts/ci-public-live-evidence.mjs` (root-owned and not writable by the dynamic user), verify `/usr/bin/node` version and `curl`, review service path/limits, then install the service into `/etc/systemd/system` via an authorized admin and use `systemctl daemon-reload`. Only the existing signed execution route should invoke `systemctl start hh-public-probe.service` after its task lease and cost guard; do not create a timer, grant arbitrary shell, install a persistent PR runner or expose a port. `systemctl show hh-public-probe.service -p Result -p MemoryPeak -p CPUUsageNSec` and the state directory's evidence provide actual readback. Measure resource use on the VM. The service itself does not implement queue/lease admission or upload; reuse the existing authenticated dispatcher/store, never a new parallel database. On failure preserve the GitHub cloud-only route; uninstalling this optional service must not affect production.
