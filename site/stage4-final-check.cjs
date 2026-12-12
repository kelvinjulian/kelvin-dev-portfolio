const { chromium } = require('C:/Users/kelvinjulian/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');

(async () => {
  const browser = await chromium.launch();
  const failures = [];
  for (const [width, height] of [[1536, 1024], [390, 844]]) {
    const context = await browser.newContext({ viewport: { width, height }, isMobile: width === 390, hasTouch: width === 390 });
    await context.route('**/*', route => route.request().url().startsWith('https://')
      ? route.fulfill({ status: 200, contentType: 'text/javascript', body: '' })
      : route.continue());
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.goto('http://127.0.0.1:5500', { waitUntil: 'domcontentloaded' });
    await page.evaluate(async () => {
      const sections = [...document.querySelectorAll('main section, .site-footer')];
      for (const section of sections) {
        section.scrollIntoView({ block: 'start', behavior: 'instant' });
        await new Promise(resolve => setTimeout(resolve, 120));
      }
      await new Promise(resolve => setTimeout(resolve, 300));
      for (const el of document.querySelectorAll('.reveal, .reveal-project, .site-footer')) el.classList.add('is-visible');
      document.querySelector('[data-contribution-grid]')?.scrollIntoView({ block: 'center', behavior: 'instant' });
      await new Promise(resolve => setTimeout(resolve, 120));
      document.querySelector('.tech-stack')?.scrollIntoView({ block: 'center', behavior: 'instant' });
      await new Promise(resolve => setTimeout(resolve, 120));
      const style = document.createElement('style');
      style.textContent = 'main section,.site-footer{content-visibility:visible!important}';
      document.head.append(style);
      scrollTo(0, 0);
    });
    await page.screenshot({ path: `site/screenshots/stage4-final-${width}x${height}.png`, fullPage: true, animations: 'disabled' });
    for (const section of ['services', 'work', 'approach', 'about', 'tech-stack', 'contact']) {
      const element = section === 'tech-stack' ? page.locator('.tech-stack') : page.locator(`#${section}`);
      if (await element.count()) {
        await element.evaluate(el => scrollTo({ top: el.getBoundingClientRect().top + scrollY - 80, behavior: 'instant' }));
        await page.waitForTimeout(section === 'tech-stack' ? 800 : 120);
        if (section === 'tech-stack') {
          await page.locator('.tools-title').scrollIntoViewIfNeeded();
          await page.waitForTimeout(800);
          const title = await page.locator('.tools-title').evaluate(el => ({ visible: el.classList.contains('is-visible'), opacity: getComputedStyle(el.querySelector('.tool-word>span')).opacity }));
          if (!title.visible || title.opacity !== '1') failures.push({ interaction: 'Tools title reveal did not finish', title });
        }
        await page.screenshot({ path: `site/screenshots/stage4-final-${section}-${width}.png`, animations: 'disabled' });
      }
    }
    const heatmap = page.locator('[data-contribution-grid]');
    await heatmap.evaluate(el => scrollTo({ top: el.getBoundingClientRect().top + scrollY - innerHeight * .55, behavior: 'instant' }));
    await page.waitForTimeout(120);
    await page.screenshot({ path: `site/screenshots/stage4-final-heatmap-${width}.png`, animations: 'disabled' });
    const state = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > innerWidth,
      workRows: document.querySelectorAll('.project-list.is-project-index .project').length,
      toolTiles: document.querySelectorAll('.tech-field [data-tech-item]').length,
      staticHeatmap: document.querySelector('[data-contribution-grid]').width > 0,
    }));
    if (state.overflow || state.workRows < 1 || state.toolTiles < 18 || !state.staticHeatmap || errors.length) failures.push({ width, state, errors });
    if (width === 1536) {
      const caseButton = page.locator('.project-case-open').first();
      if (await caseButton.count()) {
        await caseButton.click();
        const dialog = page.locator('.case-panel');
        if (!(await dialog.evaluate(el => el.open))) failures.push({ interaction: 'case panel did not open' });
        await page.keyboard.press('Escape');
        if (await dialog.evaluate(el => el.open)) failures.push({ interaction: 'Escape did not close case panel' });
      }
      await page.locator('.service-item').first().focus();
      if (!(await page.locator('.service-item').first().evaluate(el => el.matches(':focus-visible')))) failures.push({ interaction: 'service focus is not visible' });
    }
    await context.close();
  }
  const reducedContext = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await reducedContext.route('**/*', route => route.request().url().startsWith('https://')
    ? route.fulfill({ status: 200, contentType: 'text/javascript', body: '' })
    : route.continue());
  const reducedPage = await reducedContext.newPage();
  const reducedErrors = [];
  reducedPage.on('pageerror', error => reducedErrors.push(error.message));
  await reducedPage.goto('http://127.0.0.1:5500', { waitUntil: 'domcontentloaded' });
  const reducedState = await reducedPage.evaluate(() => ({
    toolsStatic: document.querySelector('.tech-field').classList.contains('is-static'),
    marqueeDuration: getComputedStyle(document.querySelector('.marquee-track')).animationDuration,
    heroTransform: getComputedStyle(document.querySelector('.line-mask>span')).transform,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
  }));
  if (!reducedState.toolsStatic || reducedState.marqueeDuration !== '0s' || !reducedState.reduced || reducedErrors.length) failures.push({ reducedState, reducedErrors });
  console.log(JSON.stringify({ failures, reducedState }, null, 2));
  await browser.close();
  if (failures.length) process.exitCode = 1;
})();
