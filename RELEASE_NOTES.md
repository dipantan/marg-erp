# What's New in this Release

Write your release notes here before running `yarn release`:
- Fixed Company Name (Mfg) input in Add Medicine modal so manufacturer names can be typed and persisted to SQLite (products.company_name)
- Added live autocomplete suggestions (datalist) when typing 2-3 letters in the Medicine Name field
- Verified loose tablet quantity pricing calculation (qtyPack + qtyLoose / unitsPerPack)
