import { buildCatalogue, filterJobs } from '../src/index.js';
import { listings, asOf } from './listings.js';

const result = buildCatalogue(listings, { asOf });
console.table(Object.entries(result).map(([outcome, rows]) => ({ outcome, count: rows.length })));
const matches = filterJobs(result.open, { schedule: 'part-time' });
console.table(matches.map(({ title, location, schedule }) => ({ title, location, schedule })));
