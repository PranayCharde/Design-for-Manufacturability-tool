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

  // 1. Landing Page & Legal Links
  await page.goto('/');
  await expect(page.getByText('Turn 3D CAD Models into Verified DFM Reports')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Terms of Service' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'CAD IP & Privacy' })).toBeVisible();

  // 2. Customer Login
  await page.getByRole('link', { name: 'Sign In' }).first().click();
  await page.getByRole('button', { name: 'Customer' }).click();
  await page.getByRole('button', { name: 'Sign In' }).click();
  await expect(page).toHaveURL(/\/app\/dashboard/);

  // 3. Dedicated Material Library & Process Pages
  await page.getByRole('link', { name: 'Material Library' }).click();
  await expect(page).toHaveURL(/\/app\/materials/);
  await expect(page.getByRole('heading', { name: 'Engineering Material Library' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Aluminium 6061-T6' })).toBeVisible();

  await page.getByRole('link', { name: 'Processes' }).click();
  await expect(page).toHaveURL(/\/app\/processes/);
  await expect(page.getByRole('heading', { name: 'Manufacturing Processes & Capabilities' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'CNC Milling' })).toBeVisible();

  // 4. New Quotation -> Load Sample STL via Web Worker
  await page.getByRole('link', { name: 'New Quotation' }).first().click();
  await expect(page).toHaveURL(/\/app\/new-quote/);
  await page.getByRole('button', { name: /CNC Mounting Bracket/i }).click();

  await expect(page.getByText('Extracted Geometry Metadata')).toBeVisible({ timeout: 25000 });
  await expect(page.getByText('Design for Manufacturability (DFM) Report')).toBeVisible();
  await expect(page.getByText(/Detailed Cost Breakdown/i)).toBeVisible();

  // 5. Material & Process Comparison Matrix
  await page.getByRole('link', { name: 'Compare All Options' }).click();
  await expect(page).toHaveURL(/\/app\/compare/);
  await expect(page.getByText('Material & Process Comparison Matrix')).toBeVisible();
  await expect(page.getByRole('cell', { name: 'CNC Milling' }).first()).toBeVisible({ timeout: 15000 });

  // 6. Submit Quotation (uploads private CAD binary) & Verify Quotation Details + PDF + CAD Download
  await page.getByRole('link', { name: 'Back to Quote Builder' }).click();
  await expect(page.getByText(/Detailed Cost Breakdown/i)).toBeVisible({ timeout: 15000 });
  const submitBtn = page.getByRole('button', { name: /Submit Quotation Request/i });
  await expect(submitBtn).toBeEnabled();
  await submitBtn.click();
  await expect(page).toHaveURL(/\/app\/quotes\//, { timeout: 15000 });
  await expect(page.getByRole('button', { name: /Download PDF Quote/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /Download CAD/i })).toBeVisible();

  // 7. Dedicated DFM Reports Page
  await page.getByRole('link', { name: 'DFM Reports' }).click();
  await expect(page).toHaveURL(/\/app\/dfm/);
  await expect(page.getByText('cnc_mounting_bracket_90x60.stl').first()).toBeVisible();

  // 8. Sign Out -> Manufacturer Portal + CAD Inspection
  await page.getByRole('button', { name: 'Sign Out' }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.getByRole('button', { name: 'Manufacturer' }).click();
  await page.getByRole('button', { name: 'Sign In' }).click();
  await expect(page).toHaveURL(/\/manufacturer\/dashboard/);

  await page.getByRole('link', { name: 'Quote Requests' }).click();
  await expect(page).toHaveURL(/\/manufacturer\/requests/);
  await expect(page.getByText(/MXQ-/).first()).toBeVisible();
  await page.getByRole('button', { name: 'Inspect' }).first().click();
  await expect(page.getByRole('button', { name: '3D View' })).toBeVisible();

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});
