const { chromium } = require('playwright');

(async () => {
  console.log('Starting test...');
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await page.goto('http://localhost:5173', { waitUntil: 'networkidle' });
  console.log('Page loaded');
  
  // Click on Database button
  const dbButton = await page.$('button:has-text("Database")');
  if (dbButton) {
    await dbButton.click();
    console.log('Clicked Database');
    
    // Wait for modal
    await page.waitForTimeout(500);
    
    // Click on PostgreSQL
    const pgButton = await page.$('button:has-text("PostgreSQL")');
    if (pgButton) {
      await pgButton.click();
      console.log('Clicked PostgreSQL');
      
      await page.waitForTimeout(500);
      
      // Try to type in the first input
      const input = await page.$('input[placeholder="My Database"]');
      if (input) {
        await input.click();
        console.log('Clicked input field');
        
        // Try typing
        await page.keyboard.type('test123');
        console.log('Typed test123');
        
        const value = await input.inputValue();
        console.log('Input value:', value);
        
        if (value === 'test123') {
          console.log('SUCCESS: Keyboard input works!');
        } else {
          console.log('FAIL: Keyboard input did not work');
        }
      } else {
        console.log('FAIL: Could not find input field');
      }
    } else {
      console.log('FAIL: Could not find PostgreSQL button');
    }
  } else {
    console.log('FAIL: Could not find Database button');
  }
  
  if (errors.length > 0) {
    console.log('Console errors:', errors);
  }
  
  await browser.close();
})();
