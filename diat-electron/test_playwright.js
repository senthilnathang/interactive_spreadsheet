const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false }); // visible browser
  const page = await browser.newPage();
  
  console.log('Opening keyboard test page...');
  await page.goto('http://localhost:5173/test-keyboard.html', { waitUntil: 'networkidle' });
  console.log('Page loaded');
  
  // Wait a moment
  await page.waitForTimeout(1000);
  
  // Get page content
  const content = await page.content();
  console.log('Page has input:', content.includes('id="testInput"'));
  
  // Try clicking and typing
  const input = await page.$('#testInput');
  if (input) {
    console.log('Found input, clicking...');
    await input.click();
    await page.waitForTimeout(500);
    
    console.log('Typing "hello"...');
    await page.keyboard.type('hello');
    await page.waitForTimeout(500);
    
    const value = await input.inputValue();
    console.log('Input value after typing:', value);
    
    if (value === 'hello') {
      console.log('SUCCESS: Keyboard input works in browser!');
    } else {
      console.log('FAIL: Keyboard input did not work');
    }
  }
  
  await browser.close();
})();
