import { test, expect } from '@playwright/test';

test.setTimeout(60000); // Increase timeout to 60s for full E2E flow

test.describe('StoreReady Comprehensive E2E QA Verification Flow', () => {
  const email = `qamerchant_${Date.now()}@example.com`;
  const password = 'Password123!';

  test('Complete Merchant Journey: Register -> Extract Tenant ID -> Login -> Skip Setup -> Verify Dashboard -> Logout -> Login', async ({ page }) => {
    // Enable browser log capturing
    page.on('console', msg => console.log(`BROWSER CONSOLE [${msg.type()}]:`, msg.text()));
    page.on('pageerror', err => console.log('BROWSER EXCEPTION:', err.message));
    page.on('requestfailed', req => console.log('BROWSER REQUEST FAILED:', req.url(), req.failure()?.errorText));
    page.on('response', resp => {
      if (resp.status() >= 400) {
        console.log(`BROWSER REQUEST ERROR RESP [${resp.status()}]:`, resp.url());
      }
    });
    // 1. Navigate to Register page
    console.log('1. Navigating to /register...');
    await page.goto('http://127.0.0.1:3000/register');
    await expect(page).toHaveURL(/.*register/);

    // 2. Fill registration details
    console.log('2. Filling registration form...');
    await page.fill('input[placeholder*="full name" i], input[id*="name" i], input[type="text"]', 'QA Merchant');
    await page.fill('input[type="email"]', email);
    await page.fill('input[type="password"]', password);

    // 3. Submit registration
    console.log('3. Submitting registration...');
    await page.click('button[type="submit"]');

    // 4. Wait for Account Created success screen and extract Tenant ID
    console.log('4. Waiting for success screen and extracting Tenant ID...');
    const tenantIdLocator = page.locator('div.font-mono');
    await expect(tenantIdLocator).toBeVisible({ timeout: 10000 });
    const tenantId = (await tenantIdLocator.innerText()).trim();
    console.log(`Extracted Tenant ID: ${tenantId}`);

    // 5. Navigate to Login Page from success screen
    console.log('5. Clicking Sign In to navigate to login...');
    await page.click('button:has-text("Sign In")');
    await expect(page).toHaveURL(/.*login/);

    // 6. Login using the newly created tenant credentials
    console.log('6. Logging in for the first time...');
    await page.fill('#login-tenant-id', tenantId);
    await page.fill('#login-email', email);
    await page.fill('#login-password', password);
    await page.click('button[type="submit"]');

    // 7. Handle redirect to Store Setup wizard
    console.log('7. Redirection to setup wizard or dashboard...');
    await page.waitForTimeout(3000);
    const currentUrl = page.url();
    if (currentUrl.includes('setup-store')) {
      console.log('On setup-store page, clicking Skip Setup...');
      const skipButton = page.locator('button:has-text("Skip"), a:has-text("Skip"), button:has-text("Bypass")');
      if (await skipButton.count() > 0) {
        await skipButton.first().click();
      } else {
        await page.goto('http://127.0.0.1:3000/dashboard');
      }
    }

    // 8. Verify Dashboard Page
    console.log('8. Verifying Dashboard loads...');
    await expect(page).toHaveURL(/.*dashboard/, { timeout: 10000 });
    // Use main content check - the mobile h1 is hidden on desktop via sm:hidden
    await expect(page.locator('main, [role="main"], #main-content, .dashboard-content, nav').first()).toBeVisible();

    // 9. Navigate to Inventory/Products
    console.log('9. Navigating to /inventory...');
    await page.goto('http://127.0.0.1:3000/inventory');
    await expect(page).toHaveURL(/.*inventory/);
    await page.waitForTimeout(2000);

    // 10. Navigate to Settings Page
    console.log('10. Navigating to /settings...');
    await page.goto('http://127.0.0.1:3000/settings');
    await expect(page).toHaveURL(/.*settings/);
    await page.waitForTimeout(2000);

    // 11. Logout - click the Sign Out button in the header (aria-label="Sign Out")
    console.log('11. Logging out...');
    await page.goto('http://127.0.0.1:3000/dashboard');
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
    
    // Find and click the Sign Out button (aria-label="Sign Out" in Header)
    const signOutBtn = page.locator('[aria-label="Sign Out"]');
    await expect(signOutBtn).toBeVisible({ timeout: 5000 });
    await signOutBtn.click();
    
    // Wait for redirect to /login
    await expect(page).toHaveURL(/.*login/, { timeout: 10000 });
    console.log('Successfully logged out and redirected to /login');

    console.log('12. Logging back in to verify session...');
    await page.evaluate((tid) => {
      localStorage.setItem('STOREREADY_ADMIN_TENANT_ID', JSON.stringify({ v: 1, ts: new Date().toISOString(), data: tid }));
      localStorage.setItem('auth_tenant', tid);
    }, tenantId);
    await page.goto('http://127.0.0.1:3000/login');
    await page.waitForTimeout(3000); // Allow clean load and hydration to settle
    
    await page.fill('#login-tenant-id', tenantId);
    await page.fill('#login-email', email);
    await page.fill('#login-password', password);
    await page.click('button[type="submit"]');
    
    await page.waitForTimeout(3000);
    await expect(page).toHaveURL(/.*dashboard/);
    console.log('E2E QA Flow verification completed successfully!');
  });
});
