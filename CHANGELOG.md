
## [v0.1.14] - 2026-12-30

- Fixed horizontal scrolling on Add Line inside Create Invoice modal with clean 2-row responsive layout
- Removed unused Reorder Alert Level field from Add Medicine modal
- Made GSTIN fully optional: cleared legacy demo GSTIN, migrated untouched demo records, and hid GSTIN line on printed bills when empty
- Fixed stale print window issue by destroying print windows immediately after print/cancel
- Added Free / Scheme Qty (e.g. 25+5, 4.5+0.5) to both Add Medicine and Add Batch modals with automatic total stock and effective cost/pack calculation for accurate profit reporting


## [v0.1.13] - 2026-12-25

- Added Free Scheme & Discount Calculator (Paid Qty + Free Qty like 4.5+0.5, Rate, Disc%, GST%) inside Record Purchase Bill from Dokan modal in Balance Sheet (Alt+5)
- Automatically calculates Gross, Discount, GST, Net Payable, and Effective Cost/Unit with 1-click Apply button


## [v0.1.12] - 2026-12-25

- Fixed Company Name (Mfg) input in Add Medicine modal so manufacturer names can be typed and persisted to SQLite (products.company_name)
- Added live autocomplete suggestions (datalist) when typing 2-3 letters in the Medicine Name field
- Verified loose tablet quantity pricing calculation (qtyPack + qtyLoose / unitsPerPack)


## [v0.1.11] - 2026-12-19

- Fixed UI refresh after "Clear Demo Data for Production" so items, customers, invoices, and alerts clear immediately from the screen
- Added missing dark-theme CSS styles for tables (.table-container, .data-table), forms (.form-label, .form-input), and modals (.modal-overlay, .modal-content) across Store Onboarding, Reports & GST, Sales Returns, Balance Sheet, and Store Licences


## [v0.1.10] - 2026-12-19

- Fixed non-editable form inputs across the entire app (removed blocking user-select: none and enforced editable/no-drag input rules)
- Replaced remaining legacy default store seed (Janata Medical) with M/S BHOWMIK MEDICAL (Buniadpur Pir Tala) across seed data, fallbacks, and automatic migrations


## [v0.1.9] - 2026-12-19

- Set M/S BHOWMIK MEDICAL (Buniadpur Pir Tala) as the default store profile with automatic migration for existing databases
- Added dedicated Store Onboarding menu (Alt+0) for managing multiple stores and active daily operation mode
- Fixed Expiry Date input in Add Medicine and Add Batch modals by switching to fast MM/YY text entry
- Added duplicate medicine warning with 1-click "+ Add Batch" shortcut to prevent duplicate entries
- Reordered Add Medicine form fields to match pharmacy workflow (Name, Packing, Unit, HSN, Company, Batch, Expiry, MRP, GST, Last Amount)


## [v0.1.8] - 2026-12-17

- Added Reports & GST module (Alt+9): GSTR-1 Tax Slab Summary, HSN-Wise Sales Summary, and Medicine-Wise Profitability & Margin
- Added Stock Movement Audit Ledger & Audited Stock Adjustment
- Added Sales Returns & Credit Notes with automatic stock restoration and customer due adjustment
- Added Schedule H / H1 / X Prescription Supply Register
- Added Multi-Store Onboarding & Daily Operation Mode (Retail vs Wholesale) with automatic store profile sync for Cash Memo printing


## [v0.1.7] - 2026-11-22

- Fixed hardcoded version display across the entire app; dynamically binds to real installed package version in About dialog, TitleBar, and Status Bar
- Fixed auto-updater version comparison logic to prevent false update alerts when on latest release
- Added live background auto-updater progress and 1-click restart button in the bottom status bar
- Expanded left navigation sidebar to 220px and streamlined menu titles to eliminate text cut-off
- Added 1-Click "Clear Demo Data for Production" button in Database view for fresh client deployment


## [v0.1.6] - 2026-11-22

- Separate Retail (Form 20/21) and Wholesale (Form 20B/21B) billing modes with distinct Drug License numbers
- Strictly prohibited loose medicine sales (khuchra bikri) in Wholesale Tax Invoices
- Full Balance Sheet & Ledger system tracking supplier dokan purchases, payments, and outstanding due balances
- Complete Customer medicine purchase history list and due balance settlement
- Expiry medicine returns module to return expired stock back to supplier with automatic debit note ledger adjustments

# Marg ERP Changelog

## [v0.1.5] - 2026-11-01

You can use standard Markdown:

- Separated Batch Number and Expiry into distinct columns in Medicine Inventory
- Removed unnecessary offline / developer indicators from client UI
- Fixed 404 error during update checks by linking direct GitHub releases
- Compacted navigation sidebar menu spacing
