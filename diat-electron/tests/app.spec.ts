import { test, expect } from '@playwright/test';

const TEST_FILE = '/opt/interactive_spreadsheet/diat-electron/test-data/sales_data.csv';

test.describe('DIAT Electron App Tests', () => {
  let app: { chromium: () => { launch: (options: object) => Promise<any> } };
  let browser: any;
  let page: any;

  test.beforeAll(async () => {
    const { chromium } = require('playwright');
    app = { chromium };
    browser = await chromium.launch({ 
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    page = await browser.newPage();
    
    page.on('console', msg => {
      if (msg.type() === 'error') {
        console.log('Console Error:', msg.text());
      }
    });
    
    page.on('pageerror', err => {
      console.log('Page Error:', err.message);
    });
  });

  test.afterAll(async () => {
    if (browser) await browser.close();
  });

  test('App launches and shows welcome screen', async () => {
    await page.goto('file:///opt/interactive_spreadsheet/diat-electron/dist/index.html');
    await page.waitForTimeout(2000);
    
    const title = await page.title();
    console.log('Page title:', title);
    
    const bodyText = await page.textContent('body');
    console.log('Body contains DIAT:', bodyText.includes('DIAT'));
  });

  test('Sidebar navigation items are present', async () => {
    await page.goto('file:///opt/interactive_spreadsheet/diat-electron/dist/index.html');
    await page.waitForTimeout(2000);
    
    const sidebar = await page.$('aside');
    expect(sidebar).not.toBeNull();
    
    const navButtons = await page.$$('aside button');
    console.log('Nav buttons found:', navButtons.length);
    expect(navButtons.length).toBeGreaterThan(5);
  });

  test('No console errors on load', async () => {
    const errors: string[] = [];
    
    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });
    
    await page.goto('file:///opt/interactive_spreadsheet/diat-electron/dist/index.html');
    await page.waitForTimeout(3000);
    
    console.log('Errors found:', errors.length);
    errors.forEach(e => console.log('  -', e));
    
    expect(errors.length).toBe(0);
  });
});
