# WorkLocal Core

A small JavaScript library for turning repeated vacancy observations into a searchable list. It keeps roles that offer both full-time and part-time hours in both filters. It handles date-only deadlines in the local time zone and sends conflicting observations to review.

**MIT licensed · No dependencies · ES modules · Node.js 20+ and modern browsers**

## Try it locally

Run the example with Node.js 20 or later. The source checkout works offline after cloning.

```sh
git clone --branch v0.2.0 --depth 1 https://github.com/ShaikArham/worklocal_core.git
cd worklocal_core
node --test
node examples/report.js
node examples/export.js
```

Open the generated `catalogue-demo.html` in your browser. Select **Part-time** to see two exclusively part-time roles and one mixed role. The exporter refuses to overwrite an existing file. Pass a new filename to export again.

The [fictional data](examples/listings.js) includes 11 observations. One opening appears twice. After grouping and validation, six roles are open, two are closed or expired, one needs review and one input has an impossible deadline.

![Local example with the part-time filter selected](examples/preview.png)

## Install from source

This project runs directly from GitHub with no build step. To use it in another Node.js project, clone this repository into a sibling directory, review the revision you want to use, then run these commands from your application.

```sh
npm install --ignore-scripts --no-audit --no-fund ../worklocal_core
node --input-type=module -e "import { classifySchedule } from '@shaikarham/worklocal-core'; console.log(classifySchedule('Part-time'))"
```

The example prints `part-time`. TypeScript declarations ship with the library. You can also use the project without npm by importing the source files directly.

## Use the library

Save the following as `try.mjs` next to this README and run `node try.mjs`.

```js
import { buildCatalogue, filterJobs } from './src/index.js';

const row = {
  employer: 'Linen Kite',
  title: 'Studio assistant',
  location: 'Dublin',
  url: 'https://example.org/jobs/D01?utm_source=bulletin',
  requisition: 'D01',
  observedAt: '2027-07-12T10:00:00Z',
  status: 'open',
  schedule: 'Full-time or part-time',
  deadline: '2027-07-12'
};
const snapshot = buildCatalogue([row], {
  asOf: '2027-07-12T22:30:00Z',
  timeZone: 'Europe/Dublin',
  allowedHosts: ['example.org']
});
const partTime = filterJobs(snapshot.open, { location: 'Dublin', schedule: 'part-time' });
console.log(partTime.map(job => job.title)); // [ 'Studio assistant' ]
```

In Dublin, that snapshot is at 23:30 during summer time. The listing expires 30 minutes later. If the employer specifies an exact deadline, supply the timestamp with its UTC offset instead.

## Report coverage without exporting listings

Save this example as `counts.mjs` next to the README. It reports one count for each unique opening, even when a mixed schedule appears in two filters.

```js
import { catalogueCounts } from './src/index.js';
import { listings, asOf } from './examples/listings.js';

const counts = catalogueCounts(listings, { asOf, allowedHosts: ['example.org'] });
console.log(counts.observations, counts.open, counts.schedules.both); // 11 6 1
```

`catalogueCounts(records, options)` returns observation, open, closed, review and rejection counts, plus the four mutually exclusive schedule counts for open roles. No listing values appear in that report. The three decision buckets count grouped vacancies. Rejections count individual observations.

## Input contract

Supply an array of plain records from sources you have permission to use. Each row represents one observation. Pass only the fields below. The library rejects extra fields to reduce accidental data sharing.

| Field | Rule |
| --- | --- |
| `employer`, `title`, `location` | Required nonempty strings, up to 240 characters each. Use a consistent employer name. |
| `url` | Required public HTTPS URL with no credentials. See supported routing parameters below. |
| `observedAt` | Required ISO timestamp with Z or numeric offset. Future observations are rejected. |
| `requisition` | Optional case-sensitive reference, scoped to employer and location. |
| `status` | `open`, `closed` or `unknown`. Missing status defaults to `unknown`. |
| `schedule` | Optional structured label such as `Full-time`, `Part-time` or `Full-time or part-time`. Unclear labels become `unknown`. |
| `deadline` | Optional calendar date, such as `2027-07-12`, or ISO timestamp with Z or offset. |

## API

### `buildCatalogue(records, options)`

For a publishing pipeline, supply `allowedHosts` as a trusted array of exact ASCII hostnames. Matching ignores case. An empty array refuses every destination. Omitting the option only enforces URL syntax and the built-in restrictions. A hostname match alone grants no permission to reuse a listing.

The default snapshot uses the current instant and the Europe/Dublin calendar. For reproducible results pass an explicit `asOf` timestamp and an IANA `timeZone`. Timestamps support minute, second or millisecond precision.

| Output | Meaning |
| --- | --- |
| `open` | The latest evidence explicitly says open and its deadline has not passed. |
| `closed` | A recorded closure or elapsed deadline. |
| `review` | An ambiguous reference, contradictory evidence at the latest timestamp, unknown status, possible reopening or lost deadline. |
| `rejected` | Zero-based input index and reason code only. |

Use the output bucket and `reason` for the decision. The `status` field retains the latest input status, so an expired record can still have an input status of `open`. For records in review, the displayed row is a representative observation.

The library matches an employer, location and requisition even after a URL or title edit. Without a reference it matches the canonical URL, employer, title and location together. If those fields point to two references, unnumbered rows go to review. Two different reference numbers stay separate. Only validated rows participate in grouping. Inspect rejections before replacing a live feed.

Each accepted group includes `firstSeen`, `observedAt` and `observations`. These describe the supplied observations only. An earlier publication date cannot be inferred. Pass earlier observations again if you want to preserve their history.

### `filterJobs(jobs, options)`

Use `query` to match all space-separated terms across title, employer and location. The separate `location` filter matches a substring. Both ignore case and accents. The `schedule` filter accepts `any`, `full-time`, `part-time`, `both` and `unknown`. Always pass the bucket you intend to display.

### `classifySchedule(label)`

Returns `full-time`, `part-time`, `both` or `unknown`. The classifier expects a structured English label. A permanent contract or a weekly hour count alone gives no reliable schedule.

### `canonicalJobUrl(value)`

Returns a canonical URL or `null`. It removes common tracking parameters and simple anchors. Query keys for identifiers and languages are allowlisted in [fields.js](src/fields.js). Unsupported or repeated routing parameters, hash routes, custom ports, local names, IP literals, encoded path delimiters and embedded credentials are rejected. URL parsing cannot establish who owns a host or whether a vacancy is live.

## Scope and privacy

WorkLocal Core processes records locally. It makes no network requests and contains no live job data, accounts, scraping logic or application workflow. Apply your own checks for source permissions, link safety, data freshness and redaction before use. Never put personal information or secrets in a field. A syntactically valid field can still contain sensitive information.

The package manifest disables accidental registry publication. The JavaScript source is available under the [MIT licence](LICENSE). See [Contributing](CONTRIBUTING.md) to add a test case or propose a change.

Read the [security and privacy guide](SECURITY.md) for reporting and integration precautions. The [changelog](CHANGELOG.md) covers stricter validation in 0.2.0.
