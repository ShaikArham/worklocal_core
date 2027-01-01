// Treat schedules as structured labels. Narrative text is too ambiguous.
const mixed = /^(?:full(?: time)? (?:or|and|and or|\/) part(?: time)?|part(?: time)? (?:or|and|and or|\/) full(?: time)?)$/;

export function classifySchedule(label) {
  if (typeof label !== 'string') return 'unknown';
  const s = label.normalize('NFKC').toLowerCase()
    .replace(/[‐‑‒–—−-]+/g, ' ')
    .replace(/(full|part)time\b/g, '$1 time')
    .replace(/\band\s*\/\s*or\b/g, ' and or ')
    .replace(/\//g, ' / ').replace(/&/g, ' and ')
    .replace(/\s+/g, ' ').trim();
  if (s === 'full time') return 'full-time';
  if (s === 'part time') return 'part-time';
  if (s === 'both' || (s.includes(' time') && mixed.test(s))) return 'both';
  return 'unknown';
}

const tracking = /^(utm_\w+|fbclid|gclid|msclkid|dclid|mc_cid|mc_eid)$/i;
const routing = /^(id|job_?id|gh_jid|jid|job|req_?id|requisition_?id|vacancy_?id|lang|language|locale)$/i;

// Screen obvious contact details, including nested URL escapes. Reject malformed
// paths conservatively. This is a guardrail, never a full redaction service.
export function contactMarker(text) {
  let s = text.normalize('NFKC');
  for (let depth = 0; depth < 4; depth++) {
    if (/[\u0000-\u001f\u007f@\u200b-\u200f\u202a-\u202e\u2066-\u2069]|mailto:|&(?:commat|#0*64|#x0*40);|\[at\]|\(at\)/i.test(s)) return true;
    if (!/%[0-9a-f]{2}/i.test(s)) return false;
    try { s = decodeURIComponent(s).normalize('NFKC'); } catch { return true; }
  }
  return true;
}

export function validHost(host) {
  return typeof host === 'string' && host.length <= 253 &&
    /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(host) &&
    !/\.(?:localhost|local|internal|home|lan|onion|arpa)$/i.test(host);
}

// Only support public HTTPS links with simple routing parameters. Do not fetch.
export function canonicalJobUrl(value) {
  if (typeof value !== 'string' || value.length > 2048 ||
      !/^https:\/\/[^/]/i.test(value) || /[\s\\\x00-\x1f\x7f]/.test(value)) return null;
  let url;
  try { url = new URL(value); } catch { return null; }
  if (!validHost(url.hostname) || contactMarker(url.pathname) ||
      /%(?:25|2f|5c|3f|23)/i.test(url.pathname) ||
      url.username || url.password || url.port ||
      !/^#[a-z0-9._-]*$/i.test(url.hash || '#')) return null;
  url.hash = '';
  const routes = new Set();
  for (const [key, val] of [...url.searchParams]) {
    if (tracking.test(key)) url.searchParams.delete(key);
    else {
      const field = key.toLowerCase().replaceAll('_', '');
      if (!routing.test(key) || routes.has(field) || !/^[\w.-]{1,128}$/.test(val)) return null;
      routes.add(field);
    }
  }
  url.searchParams.sort();
  return url.href;
}

export function validDay(value) {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === value;
}

export function instant(value) {
  if (typeof value !== 'string' || !validDay(value.slice(0, 10)) ||
    !/^.{10}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(value)) {
    return NaN;
  }
  return Date.parse(value);
}

export function calendarDay(ms, timeZone) {
  const format = new Intl.DateTimeFormat('en-GB', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit'
  });
  const parts = Object.fromEntries(format.formatToParts(ms).map(p => [p.type, p.value]));
  return [parts.year, parts.month, parts.day].join('-');
}
