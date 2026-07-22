# StoreReady Developer Guidelines

When working on the 10-Minute Store Launch Wizard and related catalog features, ensure the following constraints and design decisions are strictly followed:

1. **Skip Option in Setup Wizard**:
   - Provide a prominent, functional "Skip Setup" or "Skip Wizard" button on both the template selection screen and the preview screen.
   - Bypassing the wizard should redirect the user immediately to `/dashboard`.

2. **Separate Template/Catalog Files**:
   - Do not combine all templates, categories, and products into a single monolithic file.
   - Maintain separate modules under `frontend/lib/catalog/`:
     - `categories.ts` for distinct category types.
     - `templates.ts` for store templates and metadata mapping.
     - `products.ts` for realistic product libraries and dataset generators.

3. **50+ Store Templates**:
   - Define a library of at least 50 distinct retail store templates, each with descriptive details, a representative icon, and mapped category lists.

4. **Realistic Product Datasets**:
   - Programmatically generate/populate realistic product lists (50-120 items per template) with actual names, descriptions, realistic stock counts, and prices in the default currency.

5. **Dashboard Empty-State Experience**:
   - When a tenant has exactly 0 products, the dashboard must render a prominent launch call-to-action (CTA) card prompting them to configure their store using the setup wizard.
   - Hide the setup wizard card once products > 0.

6. **StoreReady v1.0 Foundation Architecture Baseline**:
   - Every new module from Milestone 9 onward must plug into the established v1.0 Foundation architecture. Do not introduce competing layout or storage patterns.
   - **Shared Components**: Re-use the unified UI components from `components/ui/` (PageHeader, SectionCard, EmptyState, ErrorPanel, StatCard, StatusBadge, Toast, Skeleton, ConfirmDialog).
   - **Global Constants**: Maintain unified colors, status colors, date ranges, and navigation routing paths under `lib/constants/`.
   - **Types Integrity**: Put common or domain types inside the `types/` directory instead of duplicating interfaces across components.
   - **LocalStorage Versioning**: All client-side storage keys must be declared and version-tagged inside `lib/storage-keys.ts` (e.g. following the `storeready_*_v1` pattern).
   - **Custom Hooks**: Put reusable interface/state helpers (localStorage tracking, search debouncing, sorting, pagination, toast handling) under `hooks/`.

