#!/usr/bin/env bash
# Offline installer for a reviewed, existing, authorized Always Free VM only.
# Never provisions infrastructure, installs packages, starts a service or adds a timer.
set -euo pipefail
export PATH=/usr/sbin:/usr/bin:/sbin:/bin
umask 022
here=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
source_script="$here/../../scripts/ci-public-live-evidence.mjs"
source_unit="$here/hh-public-probe.service"
app=/opt/hh-cloud-worker
script="$app/scripts/ci-public-live-evidence.mjs"
unit=/etc/systemd/system/hh-public-probe.service
fail() { printf '%s\n' "$1" >&2; exit 1; }
mode=${1:---dry-run}
case "$mode" in
  --dry-run) [[ $# -le 1 ]] || fail 'INVALID_ARGUMENTS' ;;
  --install|--uninstall)
    [[ $# -eq 2 && ${2:-} == --owner-authorized-free-verified ]] || fail 'HOLD_OWNER_OR_FREE_ENTITLEMENT_UNVERIFIED'
    [[ $EUID -eq 0 ]] || fail 'ROOT_REQUIRED' ;;
  *) fail 'USAGE: install.sh [--dry-run | --install --owner-authorized-free-verified | --uninstall --owner-authorized-free-verified]' ;;
esac
# The acknowledgement is not a billing check. Only the authorized executor may
# use it after independent account-specific free eligibility and scope review.
[[ -f "$source_script" && -f "$source_unit" ]] || fail 'REVIEWED_SOURCE_MISSING'
# Require an exact reviewed checkout; the installer does not fetch remote code.
if [[ "$mode" == --dry-run ]]; then
  printf '%s\n' 'DRY_RUN_ONLY: no changes, no network, no start' "script=$script" "unit=$unit"
  printf 'source_sha256='; sha256sum "$source_script" | cut -d' ' -f1
  printf 'unit_sha256='; sha256sum "$source_unit" | cut -d' ' -f1
  if [[ -x /usr/bin/node ]] && /usr/bin/node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 22 ? 0 : 1)' && command -v curl >/dev/null && command -v systemctl >/dev/null; then
    printf '%s\n' 'LOCAL_PREREQUISITES_PRESENT; OCI entitlement and systemd runtime still require verification'
  else
    printf '%s\n' 'LOCAL_PREREQUISITES_MISSING; no package installation attempted'
    exit 3
  fi
  exit 0
fi
# Reject links, non-root-owned or writable existing destinations. Do not
# overwrite another service or a different version; use its reviewed uninstall.
for p in /opt "$app" "$app/scripts" /etc /etc/systemd /etc/systemd/system "$script" "$unit"; do
  [[ ! -L "$p" ]] || fail 'UNSAFE_DESTINATION_SYMLINK'
  if [[ -e "$p" ]]; then
    [[ $(stat -c '%u' -- "$p") == 0 ]] || fail 'UNSAFE_DESTINATION_OWNER'
    perms=$(stat -c '%a' -- "$p")
    (( (8#$perms & 0022) == 0 )) || fail 'UNSAFE_DESTINATION_PERMISSIONS'
  fi
done
for pair in "$script|$source_script" "$unit|$source_unit"; do
  dest=${pair%%|*}; src=${pair#*|}
  if [[ -e "$dest" ]]; then
    [[ -f "$dest" ]] && cmp -s -- "$dest" "$src" || fail 'EXISTING_VERSION_DIFFERS_REVIEW_REQUIRED'
  fi
done
if [[ "$mode" == --install ]]; then
  [[ -x /usr/bin/node ]] && /usr/bin/node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 22 ? 0 : 1)' || fail 'NODE_22_OR_NEWER_REQUIRED'
  command -v curl >/dev/null && command -v systemctl >/dev/null && command -v systemd-analyze >/dev/null || fail 'PREREQUISITES_MISSING'
  [[ -d /run/systemd/system ]] || fail 'SYSTEMD_RUNTIME_UNAVAILABLE'
  /usr/bin/node --check "$source_script"
  install -d -o root -g root -m 0755 "$app" "$app/scripts"
  install -o root -g root -m 0644 "$source_script" "$script"
  install -o root -g root -m 0644 "$source_unit" "$unit"
  systemd-analyze verify "$unit"
  systemctl daemon-reload
  printf '%s\n' 'INSTALLED_NOT_STARTED; no timer, enablement or queue authorization created'
else
  [[ -d /run/systemd/system ]] || fail 'SYSTEMD_RUNTIME_UNAVAILABLE'
  if [[ -e "$unit" ]]; then
    systemctl stop hh-public-probe.service
    rm -- "$unit"
  fi
  if [[ -e "$script" ]]; then rm -- "$script"; fi
  # Preserve directories, state, logs and unrelated files; never rm -rf.
  systemctl daemon-reload
  printf '%s\n' 'UNINSTALLED; state/evidence preserved'
fi
