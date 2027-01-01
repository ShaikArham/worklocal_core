import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCatalogue, canonicalJobUrl, classifySchedule, filterJobs } from '../src/index.js';
import { listings, asOf } from '../examples/listings.js';

const base = Object.freeze({ ...listings[1] });
const build = (rows, when = asOf, zone = 'Europe/Dublin') =>
  buildCatalogue(rows, { asOf: when, timeZone: zone });
const single = props => build([{ ...base, ...props }]);
const newer = props => ({ ...base, observedAt: '2027-07-12T11:00:00Z', ...props });

test('reproducible sample accounts for every observation', () => {
  const cat = build(listings);
  assert.deepEqual(Object.values(cat).map(xs => xs.length), [6, 2, 1, 1]);
  const kept = [...cat.open, ...cat.review, ...cat.closed];
  assert.equal(kept.reduce((n, r) => n + r.observations, cat.rejected.length), listings.length);
  assert.equal(filterJobs(cat.open, { schedule: 'part-time' }).length, 3);
  assert.equal(filterJobs(cat.open, { schedule: 'full-time' }).length, 3);
});
test('date-only deadline includes the full summer day in Dublin', () => {
  assert.equal(build([base], '2027-07-12T22:59:59Z').open.length, 1);
  assert.equal(build([base], '2027-07-12T23:00:00Z').closed[0].reason, 'expired');
  assert.equal(build([base], '2027-07-12T23:00:00Z', 'UTC').open.length, 1);
});
test('date-only deadline follows the winter offset', () => {
  const row = { ...base, deadline: '2027-12-10' };
  assert.equal(build([row], '2027-12-10T23:00:00Z').open.length, 1);
  assert.equal(build([row], '2027-12-11T00:00:00Z').closed.length, 1);
});
test('clocks changing on deadline day do not move local midnight', () => {
  const row = { ...base, observedAt: '2027-01-03T02:00:00Z' };
  for (const [deadline, cut] of [['2027-03-28', '2027-03-28T23:00:00Z'], ['2027-10-31', '2027-11-01T00:00:00Z']]) {
    const data = [{ ...row, deadline }];
    assert.equal(build(data, new Date(Date.parse(cut) - 1).toISOString()).open.length, 1);
    assert.equal(build(data, cut).closed.length, 1);
  }
});
test('a timed deadline closes at its precise instant', () => {
  assert.equal(single({ deadline: '2027-07-12T13:00:00+01:00' }).closed.length, 1);
  assert.equal(single({ deadline: '2027-07-12T13:00:00.001+01:00' }).open.length, 1);
});
test('invalid days, naive timestamps and prose deadlines are quarantined', () => {
  for (const deadline of ['2027-02-29', '2027-09-31', '2027-07-13T10:00', 'tomorrow', '2027-01-01T24:00:00Z']) {
    assert.equal(single({ deadline }).rejected[0].reason, 'invalid-deadline');
  }
  assert.equal(single({ deadline: '2028-02-29' }).open.length, 1);
});
test('invalid snapshot date and unknown time zone fail explicitly', () => {
  assert.throws(() => build([], '2027-02-30T12:00:00Z'), RangeError);
  assert.throws(() => build([], asOf, 'Nowhere/Moon'), RangeError);
  assert.throws(() => build(null), TypeError);
});
test('unverified observations are held back even with a future deadline', () => {
  assert.equal(single({ status: undefined }).review[0].reason, 'unconfirmed');
  assert.equal(single({ status: 'unknown' }).review.length, 1);
  assert.equal(single({ status: 'pending' }).rejected.length, 1);
  assert.equal(single({ observedAt: '2027-07-13T00:00:00Z' }).rejected.length, 1);
});
test('rejection does not echo the failed row or unknown fields', () => {
  const rows = [null, [], { ...base, internal: 'do not echo' }, { ...base, location: ' ' }];
  const cat = build(rows);
  assert.deepEqual(cat.rejected.map(r => r.index), [0, 1, 2, 3]);
  assert.ok(!JSON.stringify(cat).includes('do not echo'));
});
test('a tracked URL without a reference can attach to one unique vacancy', () => {
  const first = Object.freeze({ ...listings[0], requisition: null });
  const result = build([base, first]);
  assert.equal(result.open.length, 1);
  assert.equal(result.open[0].firstSeen, '2027-07-09T12:40:00.000Z');
  assert.equal(result.open[0].requisition, 'D01');
  assert.equal(first.requisition, null);
});
test('same employer, place and reference survive a title or link edit', () => {
  const updated = newer({ title: 'Studio helper', url: 'https://example.org/new' });
  assert.equal(build([base, updated]).open[0].title, 'Studio helper');
  assert.deepEqual(build([base, updated]), build([updated, base]));
});
test('distinct locations, employers and references remain distinct', () => {
  assert.equal(build([base, { ...base, location: 'Cork' }, { ...base, employer: 'Kite & Kiln' },
    { ...base, requisition: 'D99' }]).open.length, 4);
});
test('a URL shared by two references cannot absorb an ambiguous row', () => {
  const cat = build([base, { ...base, requisition: 'D02' }, { ...base, requisition: null }]);
  assert.equal(cat.open.length, 2);
  assert.equal(cat.review[0].reason, 'ambiguous-reference');
});
test('a later closure wins regardless of input order', () => {
  const cat = build([newer({ status: 'closed' }), base]);
  assert.equal(cat.closed[0].reason, 'closed');
  assert.equal(cat.open.length, 0);
});
test('ties with conflicting evidence require review', () => {
  for (const change of [{ status: 'closed' }, { schedule: 'Full time' }, { deadline: null }, { title: 'New title' }]) {
    assert.equal(build([base, { ...base, ...change }]).review[0].reason, 'conflicting-evidence');
  }
});
test('a possible reopening or lost deadline requires review', () => {
  assert.equal(build([{ ...base, status: 'closed' }, newer({})]).review[0].reason, 'possible-reopening');
  assert.equal(build([base, newer({ deadline: null })]).review[0].reason, 'missing-deadline');
});
test('link canonicalisation preserves routing and drops tracking', () => {
  const url = 'https://EXAMPLE.org/j?utm_medium=news&lang=en&fbclid=1&id=42#apply';
  assert.equal(canonicalJobUrl(url), 'https://example.org/j?id=42&lang=en');
  assert.notEqual(canonicalJobUrl('https://example.org/?id=1'), canonicalJobUrl('https://example.org/?id=2'));
});
test('unsupported links are rejected without navigating anywhere', () => {
  for (const url of ['http://example.org', 'javascript:void(0)', '//example.org', 'https://u:p@example.org',
    'https://example.org:8080', 'https://example.org/?signature=a', 'https://example.org/#/jobs/1', null]) {
    assert.equal(canonicalJobUrl(url), null);
    assert.equal(single({ url }).rejected[0].reason, 'invalid-url');
  }
});
test('schedule classifier recognises explicit labels and Unicode punctuation', () => {
  for (const s of ['Full-time or part-time', 'Full / part time', 'Part time & full time', 'Full and/or part-time', 'both']) {
    assert.equal(classifySchedule(s), 'both');
  }
  assert.equal(classifySchedule('Part‑Time'), 'part-time');
  assert.equal(classifySchedule('FULLTIME'), 'full-time');
  for (const s of ['permanent', '20 hours', 'no part-time roles', 'full-time preferred', null]) {
    assert.equal(classifySchedule(s), 'unknown');
  }
});
test('filter searches all terms, ignores accents and separates unspecified hours', () => {
  const jobs = build(listings).open;
  assert.equal(filterJobs(jobs, { query: 'index libráry', location: 'DUB', schedule: 'part-time' }).length, 1);
  assert.equal(filterJobs(jobs, { schedule: 'both' }).length, 1);
  assert.equal(filterJobs(jobs, { schedule: 'unknown' }).length, 1);
  assert.throws(() => filterJobs(jobs, { schedule: 'Part' }), RangeError);
});
