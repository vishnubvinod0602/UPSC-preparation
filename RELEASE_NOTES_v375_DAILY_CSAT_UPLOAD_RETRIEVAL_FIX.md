# v375 — Daily CSAT upload/retrieval reliability

- Added a canonical date-based key for manually uploaded 16-question compact CSAT banks.
- Student retrieval now checks the generated full-bank key first and then the canonical compact-bank key for the same practice date.
- Kept the existing generated 40-question CSAT pool-key scheme unchanged to avoid orphaning previously published generated banks.
- Manual upload revision metadata now uses the practice date, not the uploader's current date.
- Added regression coverage for upload/retrieval key consistency and service-worker cache rotation.
