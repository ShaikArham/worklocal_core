import { buildCatalogue, filterJobs } from '../src/index.js';
import { listings, asOf } from './listings.js';

const byId = id => document.getElementById(id);
function tag(name, text) {
  const part = document.createElement(name);
  if (text !== undefined) part.textContent = text;
  return part;
}

const catalogue = buildCatalogue(listings, { asOf });
const names = { open: 'Open', closed: 'Closed or expired', review: 'For review', rejected: 'Invalid input' };
const hours = { 'full-time': 'Full-time', 'part-time': 'Part-time', both: 'Full-time or part-time', unknown: 'Hours unspecified' };
for (const [bucket, list] of Object.entries(catalogue)) {
  const card = tag('div');
  card.append(tag('b', list.length), tag('span', names[bucket]));
  byId('counts').append(card);
}
for (const place of [...new Set(catalogue.open.map(r => r.location))].sort()) {
  byId('location').add(new Option(place, place));
}
for (const item of [...catalogue.closed, ...catalogue.review, ...catalogue.rejected]) {
  const name = item.title || 'Observation ' + (item.index + 1);
  byId('audit').append(tag('p', name + ' · ' + item.reason.replaceAll('-', ' ')));
}
function draw() {
  const result = filterJobs(catalogue.open, {
    query: byId('query').value, schedule: byId('hours').value, location: byId('location').value
  });
  const list = byId('results');
  byId('count').textContent = result.length + ' of ' + catalogue.open.length + ' open roles';
  list.replaceChildren();
  if (!result.length) list.append(tag('li', 'No matches. Try another location or schedule.'));
  for (const r of result) {
    const item = tag('li'), info = tag('div');
    info.append(tag('strong', r.title), tag('p', r.employer + ' · ' + r.location));
    item.append(info, tag('span', hours[r.schedule]));
    list.append(item);
  }
}
document.querySelector('.filters').addEventListener('input', draw);
draw();
