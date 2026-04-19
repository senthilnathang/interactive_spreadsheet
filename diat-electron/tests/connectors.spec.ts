import { test, expect } from '@playwright/test';

test.describe('Data Connectors Tests', () => {
  test('Add event listener to debug', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.waitForTimeout(3000);
    
    // Add a listener to catch any errors during click
    const errors: string[] = [];
    page.on('pageerror', err => {
      errors.push(err.message);
    });
    
    // Add debug logging before click
    await page.evaluate(() => {
      const originalClick = HTMLButtonElement.prototype.click;
      HTMLButtonElement.prototype.click = function() {
        console.log('Button clicked:', this.textContent);
        return originalClick.apply(this);
      };
    });
    
    // Find the Connectors button
    const btn = page.locator('aside button').filter({ hasText: 'Connectors' });
    
    // Get the button element and add a listener
    await page.evaluate(() => {
      const buttons = document.querySelectorAll('aside button');
      buttons.forEach(btn => {
        if (btn.textContent?.includes('Connectors')) {
          btn.addEventListener('click', () => {
            console.log('CONNECTORS BUTTON CLICKED!');
          }, true);
        }
      });
    });
    
    console.log('Clicking Connectors button...');
    await btn.click();
    await page.waitForTimeout(3000);
    
    console.log('Errors after click:', errors);
    
    const body = await page.textContent('body');
    console.log('Has Data Connectors:', body?.includes('Data Connectors'));
    
    // Try keyboard navigation as alternative
    await page.keyboard.press('Tab');
    await page.waitForTimeout(500);
  });

  test('Check React state', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.waitForTimeout(3000);
    
    // Check the URL (in case React Router is used)
    const url = page.url();
    console.log('Current URL:', url);
    
    // Check if there's a main content area
    const mainContent = await page.locator('main').innerHTML();
    console.log('Main content length:', mainContent.length);
    console.log('Main content preview:', mainContent.substring(0, 500));
  });
});
