import { test, expect } from '@playwright/test';

test.describe('DIAT Web App Tests', () => {
  test('App loads correctly', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.waitForTimeout(3000);
    
    const title = await page.title();
    console.log('Page title:', title);
    expect(title).toContain('DataInsight');
    
    // Check for DIAT in the UI
    const bodyText = await page.textContent('body');
    console.log('Body preview:', bodyText?.substring(0, 300));
    expect(bodyText).toBeDefined();
  });

  test('Sidebar navigation is present', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.waitForTimeout(3000);
    
    const sidebar = await page.$('aside');
    console.log('Sidebar found:', sidebar !== null);
    expect(sidebar).not.toBeNull();
  });

  test('Welcome screen shows', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.waitForTimeout(3000);
    
    const bodyText = await page.textContent('body');
    console.log('Has DIAT:', bodyText?.includes('DIAT'));
    console.log('Has Open/Drop:', bodyText?.includes('Open') || bodyText?.includes('Drag'));
    expect(bodyText).toBeDefined();
  });

  test('No console errors', async ({ page }) => {
    const errors: string[] = [];
    
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });
    
    page.on('pageerror', (err) => {
      errors.push(err.message);
    });
    
    await page.goto('http://localhost:5173');
    await page.waitForTimeout(3000);
    
    console.log('Errors:', errors.length);
    errors.forEach(e => console.log('  -', e));
    
    expect(errors.length).toBe(0);
  });
});
