# WorkLocal Core

A small JavaScript library for turning repeated vacancy observations into a searchable list. It keeps roles that offer both full-time and part-time hours in both filters. It handles date-only deadlines in the local time zone and sends conflicting observations to review.

**MIT licensed · No dependencies · ES modules · Node.js 20+ and modern browsers**

## Try it locally

Run these commands from the repository root with Node.js 20 or later. No install step or accounts are needed.

```sh
node --test
node examples/report.js
node examples/export.js
```

Open the generated `catalogue-demo.html` in your browser. Select **Part-time** to see two exclusively part-time roles and one mixed role. The exporter refuses to overwrite an existing file. Pass a new filename to export again.

The [fictional data](examples/listings.js) includes 11 observations. One opening appears twice. After grouping and validation, six roles are open, two are closed or expired, one needs review and one input has an impossible deadline.

![Local example with the part-time filter selected](examples/preview.png)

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
  timeZone: 'Europe/Dublin'
});
const partTime = filterJobs(snapshot.open, { location: 'Dublin', schedule: 'part-time' });
console.log(partTime.map(job => job.title)); // [ 'Studio assistant' ]
```

In Dublin, that snapshot is at 23:30 during summer time. The listing expires 30 minutes later. If the employer specifies an exact deadline, supply the timestamp with its UTC offset instead.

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

Returns a canonical URL or `null`. It removes common tracking parameters and simple anchors. Query keys for identifiers and languages are allowlisted in [fields.js](src/fields.js). Unsupported parameters, hash routes, custom ports and embedded credentials are rejected. URL parsing cannot establish who owns a host or whether a vacancy is live.

## Scope and privacy

WorkLocal Core processes records locally. It makes no network requests and contains no live job data, accounts, scraping logic or application workflow. Apply your own checks for source permissions, link safety, data freshness and redaction before use. Never put personal information or secrets in a field. A syntactically valid field can still contain sensitive information.

The package manifest disables accidental registry publication. The JavaScript source is available under the [MIT licence](LICENSE). See [Contributing](CONTRIBUTING.md) to add a test case or propose a change.
