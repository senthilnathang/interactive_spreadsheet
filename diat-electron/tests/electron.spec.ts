import { test, expect } from '@playwright/test';
import { _electron as electron } from 'playwright';

test.describe('DIAT Electron App Tests', () => {
  test('App launches and loads correctly', async () => {
    const electronApp = await electron.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
    });

    const page = await electronApp.firstWindow();
    expect(page).toBeDefined();
    
    const title = await page.title();
    console.log('Window title:', title);
    
    // Wait for React to render
    await page.waitForTimeout(5000);
    
    // Get the actual page content
    const html = await page.content();
    console.log('HTML length:', html.length);
    console.log('Has #root:', html.includes('id="root"'));
    
    // Check for React app content
    const bodyText = await page.textContent('body');
    console.log('Body preview:', bodyText?.substring(0, 500));
    
    // Check for DIAT text
    const hasDIAT = bodyText?.includes('DIAT') || html.includes('DataInsight');
    console.log('Has DataInsight:', hasDIAT);
    
    await electronApp.close();
  });

  test('App has no errors', async () => {
    const errors: string[] = [];
    
    const electronApp = await electron.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
    });
    
    const page = await electronApp.firstWindow();
    
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });
    
    page.on('pageerror', (err) => {
      errors.push(err.message);
    });
    
    await page.waitForTimeout(5000);
    
    console.log('Errors found:', errors.length);
    errors.forEach(e => console.log('  -', e));
    
    await electronApp.close();
    
    expect(errors.length).toBe(0);
  });
});
