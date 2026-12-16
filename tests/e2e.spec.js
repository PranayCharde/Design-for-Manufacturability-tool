import { expect, test } from '@playwright/test';

test('Full Customer & Manufacturer E2E Workflow', async ({ page }) => {
  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });

  // 1. Landing Page
  await page.goto('/');
  await expect(page.getByText('Turn 3D CAD Models into Verified DFM Reports')).toBeVisible();

  // 2. Customer Login
  await page.getByRole('link', { name: 'Sign In' }).first().click();
  await page.getByRole('button', { name: 'Customer' }).click();
  await page.getByRole('button', { name: 'Sign In' }).click();
  await expect(page).toHaveURL(/\/app\/dashboard/);

  // 3. New Quotation -> Load Sample STL via Web Worker
  await page.getByRole('link', { name: 'New Quotation' }).first().click();
  await expect(page).toHaveURL(/\/app\/new-quote/);
  await page.getByRole('button', { name: /CNC Mounting Bracket/i }).click();

  await expect(page.getByText('Extracted Geometry Metadata')).toBeVisible({ timeout: 25000 });
  await expect(page.getByText('Design for Manufacturability (DFM) Report')).toBeVisible();
  await expect(page.getByText(/Detailed Cost Breakdown/i)).toBeVisible();

  // 4. Material & Process Comparison Matrix
  await page.getByRole('link', { name: 'Compare All Options' }).click();
  await expect(page).toHaveURL(/\/app\/compare/);
  await expect(page.getByText('Material & Process Comparison Matrix')).toBeVisible();
  await expect(page.getByRole('cell', { name: 'CNC Milling' }).first()).toBeVisible({ timeout: 15000 });

  // 5. Submit Quotation & Verify PDF Quote Route
  await page.getByRole('link', { name: 'Back to Quote Builder' }).click();
  await expect(page.getByText(/Detailed Cost Breakdown/i)).toBeVisible({ timeout: 15000 });
  const submitBtn = page.getByRole('button', { name: /Submit Quotation Request/i });
  await expect(submitBtn).toBeEnabled();
  await submitBtn.click();
  await expect(page).toHaveURL(/\/app\/quotes\//, { timeout: 15000 });
  await expect(page.getByRole('button', { name: /Download PDF Quote/i })).toBeVisible();

  // 6. Sign Out -> Manufacturer Portal
  await page.getByRole('button', { name: 'Sign Out' }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.getByRole('button', { name: 'Manufacturer' }).click();
  await page.getByRole('button', { name: 'Sign In' }).click();
  await expect(page).toHaveURL(/\/manufacturer\/dashboard/);

  await page.getByRole('link', { name: 'Quote Requests' }).click();
  await expect(page).toHaveURL(/\/manufacturer\/requests/);
  await expect(page.getByText(/MXQ-/).first()).toBeVisible();

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});
