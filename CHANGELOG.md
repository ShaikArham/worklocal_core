# Changelog

## 0.2.0

- Added exact hostname restrictions and counts-only reports for local integrations.
- Added TypeScript declarations and a restricted list of files for the npm archive.
- Rejected ambiguous query keys, local hostnames, literal IP addresses, contact markers and non-plain input rows. Sparse input slots produce explicit rejections.
- Removed the ambiguous `sid` and `mid` query keys. Review `rejected` before updating an existing catalogue. A rejected observation can leave an earlier observation as the latest valid record.

## 0.1.0

- Initial library, offline demo, schedule filters, time zone handling, expiry checks and conservative grouping.
