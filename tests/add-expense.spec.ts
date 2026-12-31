import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  // Skip the welcome screen, so every test starts on Home.
  await page.addInitScript(() => localStorage.setItem('dk-welcome', '1'));
  await page.goto('/');
  // Remove the sample entries, so every test starts with an empty app.
  await page.getByRole('button', { name: 'Clear sample and start fresh' }).click();
});

test('a new expense appears in History', async ({ page }) => {
  // Arrange: open the Add page
  await page.getByRole('link', { name: 'Add', exact: true }).click();

  // Act: fill in the form and save it.
  // We search inside the form because other pages also have "Amount" fields.
  const form = page.locator('#form');
  await form.getByLabel('Amount').fill('250');
  await form.getByLabel('Note').fill('Lunch with team');
  await form.getByRole('button', { name: 'Add expense' }).click();

  // Assert: the expense is listed in History with the right amount
  await page.getByRole('link', { name: 'History' }).click();
  const entry = page.locator('#hist .ent').filter({ hasText: 'Lunch with team' });
  await expect(entry).toHaveCount(1);
  await expect(entry).toContainText('250');
});

test('a deleted expense is removed from History', async ({ page }) => {
  // Arrange: add an expense, so there is something to delete
  await page.getByRole('link', { name: 'Add', exact: true }).click();
  const form = page.locator('#form');
  await form.getByLabel('Amount').fill('80');
  await form.getByLabel('Note').fill('Bus ticket');
  await form.getByRole('button', { name: 'Add expense' }).click();

  // Check it is in History first. Without this, the test could pass
  // even if the expense had never been added.
  await page.getByRole('link', { name: 'History' }).click();
  const entry = page.locator('#hist .ent').filter({ hasText: 'Bus ticket' });
  await expect(entry).toHaveCount(1);

  // Act: click the Delete button inside this entry
  await entry.getByRole('button', { name: 'Delete' }).click();

  // Assert: the entry is gone
  await expect(entry).toHaveCount(0);
});

test('an expense without an amount is not saved', async ({ page }) => {
  // Arrange: open the Add page
  await page.getByRole('link', { name: 'Add', exact: true }).click();

  // Act: fill in only the note, leave the amount empty, and try to save
  const form = page.locator('#form');
  await form.getByLabel('Note').fill('No amount');
  await form.getByRole('button', { name: 'Add expense' }).click();

  // Assert: History shows its empty message and has no entries
  await page.getByRole('link', { name: 'History' }).click();
  await expect(page.getByText('Nothing added in this month yet.')).toBeVisible();
  await expect(page.locator('#hist .ent')).toHaveCount(0);
});
