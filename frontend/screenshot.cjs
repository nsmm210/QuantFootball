const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({ headless: 'new' });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 1024 });
  await page.goto('http://localhost:4173/', { waitUntil: 'networkidle0' });
  
  // Click Methodology tab
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const methBtn = btns.find(b => b.innerText.includes('Methodology') || b.innerText.includes('Metodología'));
    if (methBtn) methBtn.click();
  });
  
  await new Promise(r => setTimeout(r, 1000));
  
  // Scroll down a bit to ensure math is visible
  await page.evaluate(() => {
    window.scrollTo(0, document.body.scrollHeight / 3);
  });
  
  await page.screenshot({ path: 'artifacts/katex_preview.png' });
  
  await browser.close();
})();
