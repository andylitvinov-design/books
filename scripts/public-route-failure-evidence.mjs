import { readFileSync, readdirSync } from 'node:fs';

const processRoles = new Map([
  ['MiniBrowser', 'webkit-browser'], ['WPEWebProcess', 'webkit-renderer'], ['WebKitWebProces', 'webkit-renderer'],
  ['WPENetworkProce', 'webkit-network'], ['WebKitNetworkPr', 'webkit-network'],
  ['WPEGPUProcess', 'webkit-gpu'], ['WebKitGPUProces', 'webkit-gpu'],
]);

// A Playwright call log can contain DOM text, URLs and credentials. Keep the
// original first line and structured locator observations, never its DOM/stack.
export function publicRouteFailureSummary(failure, { origin, stage, time = Date.now() }) {
  const raw = String(failure?.error || '').slice(0, 1800);
  const message = raw.split(/\r?\n/, 1)[0]
    .replace(/\u001b\[[0-9;]*m/g, '')
    .replace(/\b(?:https?|wss?):\/\/[^\s"'<>()]+/gi, value => {
      try { const url = new URL(value); return (url.origin + url.pathname).slice(0, 512); }
      catch { return '[redacted URL]'; }
    })
    .replace(/\b(?:data|blob):[^\s"'<>]+/gi, '[redacted URL]')
    .replace(/(^|[\s"'(])(\/[^\s"'<>)]*)/g, (_, prefix, value) => prefix + value.split(/[?#]/, 1)[0])
    .replace(/\b(authorization|cookie|set-cookie|password|secret|token|api[-_]?key)\s*[:=]\s*.*$/gi, '$1=[redacted]')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted email]')
    .slice(0, 600);
  const names = ['Error', 'TimeoutError', 'AssertionError', 'TargetClosedError', 'TypeError', 'ReferenceError', 'SyntaxError', 'RangeError'];
  let pathname = null;
  try { pathname = new URL(failure?.path, origin).pathname.slice(0, 512); } catch { /* No arbitrary failure payload. */ }
  return {
    check: 'public-page', stage, time, pathname,
    error: { name: names.includes(failure?.errorName) ? failure.errorName : 'Error', message,
      waitingForNavigationReported: /waiting for navigation to finish/i.test(raw),
      hiddenElementReported: /locator resolved to hidden/i.test(raw),
      visibleElementReported: /locator resolved to visible/i.test(raw),
      locatorResolutionCount: Math.min(100, (raw.match(/locator resolved to /g) || []).length) },
  };
}

// Passive host evidence only. No browser RPC, environment, command line, network
// access or process control. RSS is a sum of per-process RSS, not physical/PSS.
export function publicAuditHostResources({ read = readFileSync, list = readdirSync,
  pid = process.pid, platform = process.platform } = {}) {
  const result = { platform, rootPid: pid, processes: [], sumRssKiB: null, processListTruncated: false, cgroup: null };
  if (platform !== 'linux') return result;
  const load = path => { try { return String(read(path, 'utf8')).slice(0, 16384); } catch { return null; } };
  let ids;
  try { ids = list('/proc').filter(value => /^\d+$/.test(String(value))).map(Number); }
  catch { return result; }
  // Read ancestry metadata only; emit at most 64 members of this Node process tree.
  const candidates = [...new Set([pid, ...ids])];
  const selected = candidates.slice(0, 512);
  result.processListTruncated = candidates.length > 512;
  const rows = selected.flatMap(id => {
    const source = load(`/proc/${id}/status`);
    if (!source) return [];
    const parent = source.match(/^PPid:\s*(\d+)/m);
    if (!parent) return [];
    const rss = source.match(/^VmRSS:\s*(\d+)\s+kB/m);
    const name = source.match(/^Name:\s*([^\r\n]+)/m)?.[1];
    // Emit a fixed role only; an arbitrary process name is never artifact text.
    const role = id === pid ? 'audit-node' : processRoles.get(name) || 'child';
    return [{ pid: id, ppid: Number(parent[1]), role, rssKiB: rss ? Number(rss[1]) : null }];
  });
  const owned = new Set([pid]);
  for (let depth = 0; depth < 16; depth += 1) {
    const before = owned.size;
    for (const row of rows) if (owned.has(row.ppid)) owned.add(row.pid);
    if (owned.size === before) break;
  }
  const ownRows = rows.filter(row => owned.has(row.pid));
  result.processListTruncated ||= ownRows.length > 64 || rows.some(row => owned.has(row.ppid) && !owned.has(row.pid));
  result.processes = ownRows.slice(0, 64).map(row => {
    const stat = load(`/proc/${row.pid}/stat`);
    const fields = stat?.slice(stat.lastIndexOf(')') + 2).trim().split(/\s+/);
    const numeric = value => /^\d+$/.test(value || '') ? Number(value) : null;
    return { ...row, state: fields && /^[RSDZTWtXIKP]$/.test(fields[0]) ? fields[0] : null,
      userTicks: numeric(fields?.[11]), systemTicks: numeric(fields?.[12]) };
  });
  if (result.processes.length && result.processes.every(row => row.rssKiB !== null)) {
    result.sumRssKiB = result.processes.reduce((sum, row) => sum + row.rssKiB, 0);
  }
  // cgroup v2 root plus the process's own nested group, when mounted that way.
  // Paths are never emitted; only recognized numeric memory/OOM fields leave.
  const group = load('/proc/self/cgroup')?.match(/^0::(\/[^\r\n]*)$/m)?.[1];
  const roots = ['/sys/fs/cgroup'];
  if (group && group !== '/' && !group.split('/').includes('..') && /^[A-Za-z0-9_./:-]+$/.test(group)) roots.unshift('/sys/fs/cgroup' + group);
  for (const root of roots) {
    const current = load(root + '/memory.current')?.trim();
    if (!/^\d+$/.test(current || '')) continue;
    const limit = load(root + '/memory.max')?.trim();
    const events = load(root + '/memory.events') || '';
    result.cgroup = { memoryCurrentBytes: Number(current), memoryMaxBytes: /^\d+$/.test(limit || '') ? Number(limit) : null,
      memoryMaxUnlimited: limit === 'max', events: {} };
    for (const name of ['low', 'high', 'max', 'oom', 'oom_kill', 'oom_group_kill']) {
      const value = events.match(new RegExp('^' + name + '\\s+(\\d+)$', 'm'));
      if (value) result.cgroup.events[name] = Number(value[1]);
    }
    break;
  }
  return result;
}
