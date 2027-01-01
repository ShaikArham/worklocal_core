# Security and privacy

WorkLocal Core is a local data transformation library. The project accepts fixes against the current main branch. Use synthetic inputs for testing. Never attach credentials, customer records, candidate information, private links or original logs to GitHub issues or pull requests.

For a sensitive report, use **Report a vulnerability** in GitHub's Security tab if available. Otherwise send a short description to support@worklocal.ie with the subject **WorkLocal Core security**. Include the version and the behaviour you expected. Omit sensitive evidence until a safe way to share it has been agreed.

## Before displaying a feed

1. Confirm that your source permits your intended use. Keep the approved host list separate from feed input.
2. Parse plain JSON and pass only the documented fields. Keep applicant information and tracking data out of the input.
3. Set `allowedHosts` to an array of exact hostnames. Keep the list empty until sources are approved. The library never requests a URL, resolves DNS, checks redirects or proves that a listing is live.
4. Review rejected records privately. Contact checks cover common markers only. Names, telephone numbers, opaque identifiers and unexpected data can still appear in text. Use a separate publishing review.
5. Render text with `textContent` or equivalent escaping. For operational reporting, use `catalogueCounts` and avoid sharing small groups that could identify someone.

A passing test suite covers the documented examples. It cannot certify an upstream feed or confer publication rights.
