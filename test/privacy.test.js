import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCatalogue, canonicalJobUrl, catalogueCounts } from '../src/index.js';
import { listings, asOf } from '../examples/listings.js';

const row = listings[0];
const check = (rows, extra) => buildCatalogue(rows, { asOf, ...extra });
test('an exact host list rejects subdomains and suffix lookalikes', () => {
  const extra = { allowedHosts: ['EXAMPLE.org'] };
  const rows = [row, ...['jobs.example.org', 'example.org.invalid'].map(host =>
    ({ ...row, url: 'https://' + host + '/apply' }))];
  const result = check(rows, extra);
  assert.equal(result.open.length, 1);
  assert.deepEqual(result.rejected.map(r => r.reason), ['unapproved-host','unapproved-host']);
  assert.equal(check([row], { allowedHosts: [] }).open.length, 0);
});
test('invalid host configurations fail before processing any observations', () => {
  for (const allowedHosts of ['example.org', ['*.example.org'], ['example.org/'], [null], ['https://example.org'], Array(1)]) {
    assert.throws(() => check([], { allowedHosts }), TypeError);
  }
});
test('address literals, local destinations and ambiguous parameters are rejected', () => {
  for (const host of ['localhost','test.localhost','files.internal','home.local','127.0.0.1','[::1]','0x7f000001','127.1']) {
    assert.equal(canonicalJobUrl('https://' + host + '/opening'), null);
  }
  for (const query of ['job_id=1&jobId=2','id=1&id=1','sid=temporary','mid=temporary']) {
    assert.equal(canonicalJobUrl('https://example.org/jobs?' + query), null);
  }
});
test('a contact marker in a label or reference never passes through to output', () => {
  for (const key of ['employer','location','title','requisition']) {
    for (const marker of ['@','%40','%2540','＠','[at]','&#64;','\u200b@']) {
      const result = check([{ ...row, [key]: 'sentinel' + marker + 'example.invalid' }]);
      assert.equal(result.rejected[0].reason,'contact-marker');
      assert(!JSON.stringify(result).includes('sentinel'));
    }
  }
});
test('encoded contacts and path delimiters cannot become a public route', () => {
  for (const path of ['mail%40example.org','mail%2540example.org','%2F','%3F','%5C','%00','%23','%ef%bc%a0']) {
    assert.equal(canonicalJobUrl('https://example.org/' + path), null);
  }
  assert.equal(canonicalJobUrl('https://example.org/caf%C3%A9'), 'https://example.org/caf%C3%A9');
});
test('plain input excludes inherited fields, accessors and hidden extras', () => {
  const inherited = Object.create(row);
  const getter = { ...row, get title() { throw Error('A getter must never run'); } };
  const hidden = Object.defineProperty({ ...row },'extra',{ value:true });
  const clean = Object.assign(Object.create(null), row);
  const result = check([inherited,getter,hidden,clean]);
  assert.equal(result.open.length,1);
  assert.deepEqual(result.rejected.map(r => r.reason),['invalid-row','invalid-row','unexpected-field']);
});
test('sparse input retains the rejected index for each missing item', () => {
  const list = Array(3);
  list[1] = row;
  assert.deepEqual(check(list).rejected.map(r => r.index), [0,2]);
});
test('quality counters retain no labels, URLs, timestamps or references', () => {
  const counts = catalogueCounts(listings,{asOf,allowedHosts:['example.org']});
  assert.deepEqual(counts, {observations:11,open:6,closed:2,review:1,rejected:1,
    schedules:{'full-time':2,'part-time':2,both:1,unknown:1}});
  assert(!JSON.stringify(counts).includes('example.org'));
});
