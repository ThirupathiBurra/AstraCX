const puppeteer = require('puppeteer');

const ROUTES = [
  '/',
  '/demo',
  '/dashboard',
  '/dashboard/executive',
  '/dashboard/sessions',
  '/dashboard/settings'
];

const VIEWPORTS = [
  { width: 1440, height: 900, label: 'Desktop' },
  { width: 768, height: 1024, label: 'Tablet' },
  { width: 390, height: 844, label: 'Mobile' }
];

async function runQA() {
  console.log('--- STARTING PRE-LAUNCH QA AUDIT ---');
  const browser = await puppeteer.launch({ headless: 'new' });
  let criticalIssues = 0;
  
  for (const route of ROUTES) {
    const url = `http://localhost:3000${route}`;
    console.log(`\n\nTesting Route: ${url}`);
    
    for (const vp of VIEWPORTS) {
      console.log(`\nViewport: ${vp.label} (${vp.width}x${vp.height})`);
      const context = await browser.createIncognitoBrowserContext();
      const page = await context.newPage();
      await page.setViewport({ width: vp.width, height: vp.height });
      
      const errors = [];
      const warnings = [];
      
      page.on('console', msg => {
        if (msg.type() === 'error') errors.push(msg.text());
        if (msg.type() === 'warning') warnings.push(msg.text());
      });
      
      page.on('pageerror', error => {
        errors.push(error.message);
      });
      
      page.on('response', response => {
        if (!response.ok()) {
          warnings.push(`Network Error: ${response.status()} ${response.url()}`);
        }
      });

      try {
        await page.goto(url, { waitUntil: 'networkidle2', timeout: 15000 });
        
        // Let React hydrate fully
        await new Promise(r => setTimeout(r, 2000));
        
        // Random clicks for Judge Abuse Test (only on desktop to save time)
        if (vp.label === 'Desktop') {
            const buttons = await page.$$('button, a');
            for (let i = 0; i < Math.min(buttons.length, 5); i++) {
                try {
                    await buttons[i].click();
                    await new Promise(r => setTimeout(r, 200));
                } catch(e) {}
            }
        }

        if (errors.length > 0) {
          console.log(`❌ FAILED: ${errors.length} errors detected`);
          errors.forEach(e => console.log('   [ERROR]', e));
          criticalIssues += errors.length;
        } else if (warnings.length > 0) {
          console.log(`⚠️ WARNING: ${warnings.length} warnings detected`);
          warnings.forEach(w => console.log('   [WARN]', w));
        } else {
          console.log(`✅ PASSED: No console errors or hydration mismatches.`);
        }
      } catch (err) {
        console.log(`❌ CRASH: Failed to load route - ${err.message}`);
        criticalIssues++;
      } finally {
        await page.close();
        await context.close();
      }
    }
  }

  await browser.close();
  console.log(`\n\n--- QA AUDIT COMPLETE ---`);
  console.log(`Total Critical Issues: ${criticalIssues}`);
  process.exit(criticalIssues > 0 ? 1 : 0);
}

runQA();
