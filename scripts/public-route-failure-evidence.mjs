import { readFileSync, readdirSync } from 'node:fs';
import { sanitizeCspRequest } from './csp-request-telemetry.mjs';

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


const cspFailurePhases = new Set(['initial', 'back-from-tantra', 'back-to-resource-service',
  'back-to-support', 'back-to-public-home', 'back-to-private', 'forward-to-public-home',
  'forward-to-support', 'forward-to-resource-service', 'forward-to-public', 'forward-to-tantra',
  'anonymous-private-account']);

// Console projection of observations already retained in the full artifact.
// It cannot classify, accept, retry or change a failed navigation.
export function publicCspFailureSummary({ engine, width, readiness, phase, origin,
  lifecycleTrace = [], requestTelemetry = [], fetchTelemetry = [], cspErrors = [],
  failedRequests = [], nativeHistoryCancellations = [], interruptedDocumentProbe } = {}) {
  const array = value => Array.isArray(value) ? value : [];
  const rows = value => array(value).slice(-512).filter(row => row && typeof row === 'object');
  const finite = value => typeof value === 'number' && Number.isFinite(value) ? value : null;
  const boolean = value => typeof value === 'boolean' ? value : null;
  const oneOf = (value, allowed) => allowed.includes(value) ? value : null;
  const phaseName = value => cspFailurePhases.has(value) ? value : null;
  const path = value => sanitizeCspRequest(value, origin)?.path ?? null;
  const errors = rows(cspErrors);
  const isError = row => row && ['window-error', 'unhandled-rejection'].includes(row.type);
  const first = array(lifecycleTrace).find(isError) || array(cspErrors).find(row => row && typeof row === 'object') || null;
  const anchor = finite(first?.time);
  const relative = value => anchor !== null && finite(value) !== null
    ? Math.round((value - anchor) * 10) / 10 : null;
  const nearest = (values, limit) => rows(values).filter(row => finite(row.time) !== null)
    .sort((a, b) => Math.abs(a.time - (anchor ?? 0)) - Math.abs(b.time - (anchor ?? 0)))
    .slice(0, limit).sort((a, b) => a.time - b.time);
  const peer = anchor === null ? null : errors.filter(row => finite(row.time) !== null && Math.abs(row.time - anchor) <= 1000)
    .sort((a, b) => Math.abs(a.time - anchor) - Math.abs(b.time - anchor))[0];
  const ids = () => {
    const values = new Map();
    return value => {
      if (typeof value !== 'string' || !value || value.length > 512) return null;
      if (!values.has(value)) { if (values.size >= 64) return null; values.set(value, values.size + 1); }
      return values.get(value);
    };
  };
  // Only within-summary ordinals leave; never raw document/history/request IDs.
  const documentId = ids(), entryId = ids(), requestId = ids();
  const safeError = publicRouteFailureSummary({ errorName: first?.errorName,
    error: typeof first?.message === 'string' ? first.message : '' },
  { origin, stage: 'csp-navigation', time: anchor ?? 0 }).error;
  const connectionClosed = /^(?:Uncaught )?(?:Error: )?Connection closed\.$/.test(safeError.message);
  const sourceLines = [first?.filename, ...String(peer?.stack || '').slice(0, 4096).split('\n').slice(0, 8)];
  let sourceChunk = null;
  for (const line of sourceLines) {
    if (typeof line !== 'string') continue;
    const safe = publicRouteFailureSummary({ error: line }, { origin, stage: 'csp-navigation' }).error.message;
    sourceChunk = safe.match(/\/_next\/static\/chunks\/(?:\d+|[a-f0-9]{8,32}|webpack|main-app|main|framework|polyfills)-[a-f0-9]{8,64}\.js\b/i)?.[0] || null;
    if (sourceChunk) break;
  }
  const lifecycleRow = row => ({
    type: oneOf(row.type, ['init', 'pageshow', 'pagehide', 'popstate', 'currententrychange', 'load',
      'domcontentloaded', 'visibilitychange', 'navigate', 'window-error', 'unhandled-rejection', 'policy-violation', 'resource-error']),
    atMs: relative(row.time), path: path(row.url), document: documentId(row.documentProbe),
    entry: entryId(row.navigationEntryKey), ownsEntry: boolean(row.ownsHistoryEntry),
    ready: oneOf(row.readyState, ['loading', 'interactive', 'complete']),
    visibility: oneOf(row.visibilityState, ['visible', 'hidden']),
    policy: oneOf(row.documentClass, ['private', 'public-video', 'tantra-media']),
    persisted: boolean(row.persisted), navigation: oneOf(row.navigationType, ['push', 'replace', 'reload', 'traverse']),
    sameDocument: boolean(row.sameDocument), destination: path(row.destination),
  });
  const summary = {
    schema: 'HH_CSP_FAILURE_SUMMARY_V1', engine: oneOf(engine, ['chromium', 'webkit']),
    width: oneOf(width, [390, 1365]), readiness: oneOf(readiness, ['rapid-history', 'loaded-history']),
    failurePhase: phaseName(phase),
    firstError: first ? { ...lifecycleRow(first), nearbyPageErrorPhase: phaseName(peer?.phase || first.phase),
      name: safeError.name, kind: connectionClosed ? 'connection-closed' : 'other-runtime-error',
      message: connectionClosed ? 'Connection closed.' : 'Runtime error; full detail retained in artifact',
      sourceChunk, line: Number.isInteger(first.line) && first.line >= 0 && first.line <= 1000000 ? first.line : null,
      fromInterruptedDocument: typeof first.documentProbe === 'string' && typeof interruptedDocumentProbe === 'string'
        ? first.documentProbe === interruptedDocumentProbe : null } : null,
    counts: { lifecycle: array(lifecycleTrace).length, requests: array(requestTelemetry).length,
      fetches: array(fetchTelemetry).length, pageErrors: array(cspErrors).length,
      failedRequests: array(failedRequests).length, nativeCancellations: array(nativeHistoryCancellations).length },
    truncated: [lifecycleTrace, requestTelemetry, fetchTelemetry, cspErrors, failedRequests, nativeHistoryCancellations]
      .some(value => array(value).length > 512),
    lifecycle: nearest(lifecycleTrace, 12).map(lifecycleRow),
    requests: nearest(requestTelemetry, 16).filter(row => path(row.path)).map(row => ({
      type: oneOf(row.type, ['request-start', 'request-response', 'request-failed', 'request-finished']),
      atMs: relative(row.time), path: path(row.path), rsc: boolean(row.rsc), request: requestId(row.id),
      status: Number.isInteger(row.status) && row.status >= 100 && row.status <= 599 ? row.status : null,
    })),
    fetches: nearest(fetchTelemetry, 8).filter(row => path(row.path)).map(row => ({
      type: oneOf(row.type, ['fetch-start', 'target-ready']), atMs: relative(row.time),
      path: path(row.path), rsc: boolean(row.rsc), document: documentId(row.documentProbe),
    })),
    failedRequests: rows(failedRequests).slice(-6).flatMap(row => {
      const safe = sanitizeCspRequest(row.url, origin); if (!safe) return [];
      const raw = typeof row.error === 'string' ? row.error.slice(0, 256) : '';
      const reason = /ERR_ABORTED|NS_BINDING_ABORTED|Load request cancelled/i.test(raw) ? 'aborted'
        : /ERR_CONNECTION_CLOSED/i.test(raw) ? 'connection-closed' : 'other-network-error';
      return [{ phase: phaseName(row.phase), path: safe.path, rsc: safe.rsc,
        method: oneOf(row.method, ['GET', 'HEAD']), reason }];
    }),
    nativeCancellations: rows(nativeHistoryCancellations).slice(-4).map(row => ({
      kind: oneOf(row.kind, ['native-history-read-detached-before-traversal', 'native-history-waiter-cancelled-after-proven-arrival']),
      phase: phaseName(row.phase), method: oneOf(row.method, ['goBack', 'goForward']),
      from: path(row.from), target: path(row.target),
    })),
  };
  summary.truncated ||= summary.lifecycle.length < summary.counts.lifecycle || summary.requests.length < summary.counts.requests
    || summary.fetches.length < summary.counts.fetches || summary.failedRequests.length < summary.counts.failedRequests
    || summary.nativeCancellations.length < summary.counts.nativeCancellations;
  // All emitted strings are fixed enums, allowlisted paths or public chunk IDs.
  // Keep the first failure even if the surrounding event sample must shrink.
  const lists = ['lifecycle', 'requests', 'fetches', 'failedRequests', 'nativeCancellations'];
  while (JSON.stringify(summary).length > 8192) {
    const key = lists.reduce((chosen, name) => summary[name].length > summary[chosen].length ? name : chosen, lists[0]);
    if (!summary[key].length) break;
    summary[key].pop(); summary.truncated = true;
  }
  return summary;
}
