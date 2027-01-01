import { canonicalJobUrl, classifySchedule, validDay, instant, calendarDay, contactMarker, validHost } from './fields.js';
export { canonicalJobUrl, classifySchedule };

const allowed = new Set(['employer', 'title', 'location', 'url', 'observedAt',
  'requisition', 'status', 'schedule', 'deadline']);
const label = x => typeof x === 'string' && x.length <= 240 &&
  !/[\x00-\x1f\x7f]/.test(x) && x.trim() ? x.trim().replace(/\s+/g, ' ') : null;
const key = s => s.normalize('NFC').toLowerCase();

function validate(row, now, hosts) {
  if (!row || typeof row !== 'object' || Array.isArray(row)) return 'invalid-row';
  const proto = Object.getPrototypeOf(row);
  if (proto !== null && proto !== Object.prototype) return 'invalid-row';
  for (const field of Reflect.ownKeys(row)) {
    if (!allowed.has(field)) return 'unexpected-field';
    const descriptor = Object.getOwnPropertyDescriptor(row, field);
    if (!descriptor.enumerable || !('value' in descriptor)) return 'invalid-row';
  }
  row = Object.assign(Object.create(null), row);
  const employer = label(row.employer), title = label(row.title), location = label(row.location);
  if (!employer || !title || !location) return 'missing-label';
  const url = canonicalJobUrl(row.url);
  if (!url) return 'invalid-url';
  if (hosts && !hosts.has(new URL(url).hostname)) return 'unapproved-host';
  const time = instant(row.observedAt);
  if (!Number.isFinite(time) || time > now) return 'invalid-observation';
  const status = row.status ?? 'unknown';
  if (!['open', 'closed', 'unknown'].includes(status)) return 'invalid-status';
  const requisition = label(row.requisition);
  if (row.requisition != null && !requisition) return 'invalid-requisition';
  if ([employer, title, location, requisition].some(s => s && contactMarker(s))) return 'contact-marker';
  const deadline = row.deadline ?? null;
  if (deadline !== null && !validDay(deadline) && !Number.isFinite(instant(deadline))) {
    return 'invalid-deadline';
  }
  return { employer, title, location, url, requisition, status,
    schedule: classifySchedule(row.schedule), deadline, observedAt: new Date(time).toISOString() };
}

// Never infer identity from a title alone. A URL may serve several requisitions.
const routeKey = r => JSON.stringify([key(r.employer), key(r.location), key(r.title), r.url]);
const refKey = r => JSON.stringify([key(r.employer), key(r.location), r.requisition]);

function groupRows(rows) {
  const refs = new Map(), groups = new Map();
  for (const row of rows) {
    if (!row.requisition) continue;
    const route = routeKey(row);
    if (!refs.has(route)) refs.set(route, new Set());
    refs.get(route).add(row.requisition);
  }
  for (const row of rows) {
    const route = routeKey(row), matches = refs.get(route);
    const ambiguous = !row.requisition && matches?.size > 1;
    if (!row.requisition && matches?.size === 1) row.requisition = [...matches][0];
    const id = row.requisition ? refKey(row) : route;
    if (!groups.has(id)) groups.set(id, { rows: [], ambiguous });
    groups.get(id).rows.push(row);
  }
  return groups.values();
}

function resolve({ rows, ambiguous }, now, today) {
  rows.sort((a, b) => a.observedAt.localeCompare(b.observedAt) ||
    JSON.stringify(a).localeCompare(JSON.stringify(b), 'en'));
  const last = rows.at(-1);
  const recent = rows.filter(r => r.observedAt === last.observedAt);
  const conflict = recent.some(r => r.status !== last.status ||
    r.deadline !== last.deadline || r.schedule !== last.schedule || key(r.title) !== key(last.title));
  const expired = last.deadline !== null && (validDay(last.deadline)
    ? today > last.deadline : now >= instant(last.deadline));
  let reason;
  if (ambiguous) reason = 'ambiguous-reference';
  else if (conflict) reason = 'conflicting-evidence';
  else if (last.status === 'closed') reason = 'closed';
  else if (expired) reason = 'expired';
  else if (last.status !== 'open') reason = 'unconfirmed';
  else if (rows.some(r => r.status === 'closed')) reason = 'possible-reopening';
  else if (last.deadline === null && rows.some(r => r.deadline !== null)) reason = 'missing-deadline';
  else reason = 'open';
  return { ...last, firstSeen: rows[0].observedAt, observations: rows.length, reason };
}

/** Split a snapshot into open, closed, review and rejected lists without mutating input. */
export function buildCatalogue(records, {
  asOf = new Date().toISOString(), timeZone = 'Europe/Dublin', allowedHosts
} = {}) {
  if (!Array.isArray(records)) throw new TypeError('Expected an array of observations');
  if (allowedHosts !== undefined && (!Array.isArray(allowedHosts) ||
      !Array.from(allowedHosts).every(validHost))) {
    throw new TypeError('Expected an array of exact hostnames');
  }
  const hosts = allowedHosts && new Set(allowedHosts.map(h => h.toLowerCase()));
  const now = instant(asOf);
  if (!Number.isFinite(now)) throw new RangeError('asOf requires an ISO timestamp with an offset');
  const today = calendarDay(now, timeZone);
  const result = { open: [], closed: [], review: [], rejected: [] };
  const clean = [];
  for (let index = 0; index < records.length; index++) {
    const entry = validate(records[index], now, hosts);
    if (typeof entry === 'string') result.rejected.push({ index, reason: entry });
    else clean.push(entry);
  }
  for (const group of groupRows(clean)) {
    const item = resolve(group, now, today);
    if (item.reason === 'open') result.open.push(item);
    else if (['closed', 'expired'].includes(item.reason)) result.closed.push(item);
    else result.review.push(item);
  }
  return result;
}

const fold = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

/** Search a chosen list. Pass the open bucket when serving a job search. */
export function filterJobs(jobs, { query = '', location = '', schedule = 'any' } = {}) {
  if (!['any', 'full-time', 'part-time', 'both', 'unknown'].includes(schedule)) {
    throw new RangeError('Unknown schedule filter');
  }
  const words = fold(query).split(/\s+/), place = fold(location);
  return jobs.filter(job => {
    const text = fold([job.title, job.employer, job.location].join(' '));
    const fits = schedule === 'any' || job.schedule === schedule ||
      (job.schedule === 'both' && ['part-time', 'full-time'].includes(schedule));
    return fits && fold(job.location).includes(place) && words.every(word => text.includes(word));
  });
}

/** Count outcomes for a local quality report without copying any input strings. */
export function catalogueCounts(records, options) {
  const { open, closed, review, rejected } = buildCatalogue(records, options);
  const schedules = { 'full-time': 0, 'part-time': 0, both: 0, unknown: 0 };
  for (const item of open) schedules[item.schedule]++;
  return { observations: records.length, open: open.length, closed: closed.length,
    review: review.length, rejected: rejected.length, schedules };
}
