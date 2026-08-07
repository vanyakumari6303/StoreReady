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

7. **Automatic Product Image Resolution**:
   - Products listed or updated without an uploaded image must automatically trigger online image search (`search_product_image` / `getProductImage`) based on product name, category, and description.
   - Server startup must auto-remedy any existing database products that have missing or null `image_url` values.

8. **PWA & Development Server Protection**:
   - Service Worker registration (`sw.js`) must automatically unregister and bypass fetch interception in development mode on `localhost` or `127.0.0.1`.
   - `/sw.js` headers in `next.config.ts` must set `no-cache, no-store, must-revalidate` to prevent legacy dev cache loops.
9. **Next.js API Proxy Rewrites & Trailing Slash Protection**:
   - In the browser client, all API endpoints must resolve to relative paths (e.g. `/api/v1/*`) to utilize Next.js proxy rewrites, avoiding browser CORS policy violations and Windows loopback issues (`localhost:8000` vs `127.0.0.1:8000`).
   - The rewrite rules in `next.config.ts` must explicitly declare separate rules for trailing-slash path matching (`/api/v1/:path*/` to `http://127.0.0.1:8000/api/v1/:path*/`) and non-trailing-slash path matching (`/api/v1/:path*` to `http://127.0.0.1:8000/api/v1/:path*`) to preserve slashes.
   - Always set `skipTrailingSlashRedirect: true` in `next.config.ts` to prevent client-side redirects from stripping custom headers (such as `Authorization` or `X-Tenant-ID`) during proxy routing.
