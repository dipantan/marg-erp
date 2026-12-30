# What's New in this Release

Write your release notes here before running `yarn release`:
- Fixed horizontal scrolling on Add Line inside Create Invoice modal with clean 2-row responsive layout
- Removed unused Reorder Alert Level field from Add Medicine modal
- Made GSTIN fully optional: cleared legacy demo GSTIN, migrated untouched demo records, and hid GSTIN line on printed bills when empty
- Fixed stale print window issue by destroying print windows immediately after print/cancel
- Added Free / Scheme Qty (e.g. 25+5, 4.5+0.5) to both Add Medicine and Add Batch modals with automatic total stock and effective cost/pack calculation for accurate profit reporting
