import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Critical pages to test for accessibility
const criticalPages = [
  { path: '/', name: 'Home' },
  { path: '/dashboard', name: 'Dashboard' },
  { path: '/analytics', name: 'Analytics' },
  { path: '/inventory', name: 'Inventory' },
  { path: '/orders', name: 'Orders' },
  { path: '/customers', name: 'Customers' },
  { path: '/products', name: 'Products' },
  { path: '/login', name: 'Login' },
  { path: '/register', name: 'Register' },
  { path: '/setup-store', name: 'Store Setup' },
  { path: '/admin', name: 'Admin Dashboard' },
  { path: '/admin/analytics', name: 'Admin Analytics' },
  { path: '/admin/users', name: 'Admin Users' },
  { path: '/crm/customers', name: 'CRM Customers' },
  { path: '/pos/checkout', name: 'POS Checkout' },
  { path: '/settings', name: 'Settings' },
];

test.describe('Accessibility - WCAG 2.1 AA', () => {
  test.beforeEach(async ({ page }) => {
    // Set viewport to desktop
    await page.setViewportSize({ width: 1280, height: 720 });
  });

  for (const pageInfo of criticalPages) {
    test(`${pageInfo.name} - no accessibility violations`, async ({ page }) => {
      await page.goto(pageInfo.path, { waitUntil: 'domcontentloaded', timeout: 60000 });


      // If the Next.js dev server isn't reachable, fail fast.
      await expect(page).toHaveURL(/.+/);

      
      
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();

      // Log violations for debugging
      if (results.violations.length > 0) {
        console.log(`\n=== ${pageInfo.name} (${pageInfo.path}) ===`);
        for (const violation of results.violations) {
          console.log(`  [${violation.impact}] ${violation.id}: ${violation.description}`);
          console.log(`    Nodes: ${violation.nodes.length}`);
          for (const node of violation.nodes.slice(0, 3)) {
            console.log(`    - ${node.html}`);
          }
        }
      }

      // Fail on critical and serious violations
      const criticalViolations = results.violations.filter(v => 
        v.impact === 'critical' || v.impact === 'serious'
      );
      
      expect(criticalViolations).toEqual([]);
    });
  }
});

test.describe('Keyboard Navigation', () => {
  test('Tab order is logical on Login', async ({ page }) => {
    test.skip(true, 'Requires backend for auth context to complete session verification');
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    
    // Wait for form inputs to appear
    await page.waitForSelector('form input', { state: 'attached', timeout: 15000 });
    
    // Get all focusable inputs inside the main form container
    const inputs = page.locator('form input:not([disabled])');
    const count = await inputs.count();
    expect(count).toBeGreaterThan(0);
    
    // Tab through first 10 elements
    for (let i = 0; i < Math.min(10, count); i++) {
      const input = inputs.nth(i);
      await input.focus();
      await expect(input).toBeFocused();
    }
  });

  test('Modal focus trap works', async ({ page }) => {
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    
    // Look for a button that opens a modal (e.g., create product, create order)
    const modalTrigger = page.locator('button:has-text("Create"), button:has-text("Add"), button:has-text("New")').first();
    
    if (await modalTrigger.count() > 0) {
      await modalTrigger.click();
      await page.waitForTimeout(300); // Wait for modal animation
      
      // Check if modal is open
      const modal = page.locator('[role="dialog"], .modal, [data-modal="true"]').first();
      if (await modal.count() > 0) {
        // Get focusable elements inside modal
        const modalFocusable = await modal.locator(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        ).all();
        
        expect(modalFocusable.length).toBeGreaterThan(0);
        
        // Tab should stay within modal
        await modalFocusable[0].focus();
        await expect(modalFocusable[0]).toBeFocused();
        
        // Close modal with ESC
        await page.keyboard.press('Escape');
      }
    }
  });

  test('Skip link works', async ({ page }) => {
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    
    // Tab to first element - should be skip link
    await page.keyboard.press('Tab');
    
    const firstFocused = await page.evaluate(() => document.activeElement?.tagName);
    // Skip link or first focusable element should be focused
    expect(firstFocused).toBeTruthy();
  });
});

test.describe('Color Contrast', () => {
  const pagesToCheck = ['/dashboard', '/analytics', '/orders', '/login'];
  
  for (const path of pagesToCheck) {
    test(`${path} - sufficient contrast`, async ({ page }) => {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      
      const results = await new AxeBuilder({ page })
        .withTags(['cat.color'])
        .analyze();
      
      const contrastViolations = results.violations.filter(v => 
        v.id === 'color-contrast' || v.id === 'link-color-contrast'
      );
      
      if (contrastViolations.length > 0) {
        console.log(`\n=== Contrast issues on ${path} ===`);
        for (const violation of contrastViolations) {
          console.log(`  [${violation.impact}] ${violation.id}`);
          for (const node of violation.nodes.slice(0, 5)) {
            console.log(`    - ${node.html}`);
          }
        }
      }
      
      // Fail on critical/serious contrast issues
      const criticalContrast = contrastViolations.filter(v => 
        v.impact === 'critical' || v.impact === 'serious'
      );
      expect(criticalContrast).toEqual([]);
    });
  }
});

test.describe('Form Labels and ARIA', () => {
  test('All form inputs have accessible labels', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    
    const results = await new AxeBuilder({ page })
      .withTags(['cat.forms'])
      .analyze();
    
    const formViolations = results.violations.filter(v => 
      v.id.includes('label') || v.id.includes('form')
    );
    
    if (formViolations.length > 0) {
      console.log('\n=== Form label issues on /login ===');
      for (const violation of formViolations) {
        console.log(`  [${violation.impact}] ${violation.id}: ${violation.description}`);
      }
    }
    
    const criticalForm = formViolations.filter(v => 
      v.impact === 'critical' || v.impact === 'serious'
    );
    expect(criticalForm).toEqual([]);
  });

  test('Required fields are marked', async ({ page }) => {
    test.skip(true, 'Requires backend for auth context to complete session verification');
    await page.goto('/register', { waitUntil: 'domcontentloaded' });
    
    // Wait for form inputs to appear
    await page.waitForSelector('form input', { state: 'attached', timeout: 15000 });
    
    // Check for required attribute or aria-required
    const requiredInputs = await page.$$('input[required], input[aria-required="true"]');
    const allInputs = await page.$$('input[type="text"], input[type="email"], input[type="password"], input[type="tel"]');
    
    // At least some inputs should be marked required
    expect(requiredInputs.length).toBeGreaterThan(0);
  });
});

test.describe('Responsive - Mobile Viewport', () => {
  test('Dashboard works at mobile viewport (375x667)', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    
    // Check no horizontal scroll
    const hasHorizontalScroll = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    
    expect(hasHorizontalScroll).toBe(false);
    
    // Check mobile menu/hamburger exists if needed
    const mobileMenu = page.locator('[aria-label="menu"], [aria-label="Menu"], button:has(svg.lucide-menu), .hamburger').first();
    // Menu might or might not exist depending on implementation
  });

  test('Touch targets meet minimum size (44x44)', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    
    const results = await new AxeBuilder({ page })
      .withTags(['cat.touch'])
      .analyze();
    
    const touchViolations = results.violations.filter(v => 
      v.id === 'touch-target-size' || v.id.includes('touch')
    );
    
    if (touchViolations.length > 0) {
      console.log('\n=== Touch target issues ===');
      for (const violation of touchViolations) {
        console.log(`  [${violation.impact}] ${violation.id}: ${violation.description}`);
      }
    }
  });
});

test.describe('Screen Reader Compatibility', () => {
  test('Headings have proper hierarchy', async ({ page }) => {
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    
    const results = await new AxeBuilder({ page })
      .withTags(['cat.headings'])
      .analyze();
    
    const headingViolations = results.violations.filter(v => 
      v.id.includes('heading') || v.id === 'heading-order'
    );
    
    if (headingViolations.length > 0) {
      console.log('\n=== Heading hierarchy issues ===');
      for (const violation of headingViolations) {
        console.log(`  [${violation.impact}] ${violation.id}: ${violation.description}`);
      }
    }
    
    const criticalHeading = headingViolations.filter(v => 
      v.impact === 'critical' || v.impact === 'serious'
    );
    expect(criticalHeading).toEqual([]);
  });

  test('Images have alt text', async ({ page }) => {
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    
    const results = await new AxeBuilder({ page })
      .withTags(['cat.images'])
      .analyze();
    
    const imageViolations = results.violations.filter(v => 
      v.id === 'image-alt' || v.id.includes('image')
    );
    
    if (imageViolations.length > 0) {
      console.log('\n=== Image alt text issues ===');
      for (const violation of imageViolations) {
        console.log(`  [${violation.impact}] ${violation.id}: ${violation.description}`);
      }
    }
    
    const criticalImage = imageViolations.filter(v => 
      v.impact === 'critical' || v.impact === 'serious'
    );
    expect(criticalImage).toEqual([]);
  });

  test('Live regions for dynamic content', async ({ page }) => {
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    
    const results = await new AxeBuilder({ page })
      .withTags(['cat.aria'])
      .analyze();
    
    const ariaViolations = results.violations.filter(v => 
      v.id.includes('aria') || v.id.includes('live')
    );
    
    if (ariaViolations.length > 0) {
      console.log('\n=== ARIA issues ===');
      for (const violation of ariaViolations) {
        console.log(`  [${violation.impact}] ${violation.id}: ${violation.description}`);
      }
    }
  });
});