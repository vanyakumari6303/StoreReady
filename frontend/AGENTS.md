<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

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

