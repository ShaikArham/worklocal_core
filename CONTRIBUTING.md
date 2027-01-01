# Contributing to WorkLocal Core

A useful contribution starts with a small, reproducible example of a listing that ends up in the wrong bucket.

1. Reproduce the behaviour with a fictional employer and a URL under `example.org`. Use fixed timestamps with explicit offsets.
2. Add a test in `test/`. Include the expected bucket and reason or the exact filter result.
3. Run `node --test` and `node examples/report.js`. For a demo change, run `node examples/export.js preview.html` and check keyboard navigation and a narrow screen.
4. Explain which inputs change behaviour and how you avoided merging unrelated vacancies.

Please keep fixtures synthetic. Exclude real advertisements, applicant details, authentication data, private links, tracking identifiers and logs. Review the staged diff and commit identity before sharing.

Good first contributions include localised schedule labels with counterexamples, additional time-zone fixtures and regression cases for shared careers URLs. Keep the core dependency-free. Do not fetch job pages in tests.

Contributions are distributed under the project’s MIT licence.
