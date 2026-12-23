import { chromium } from 'playwright-core';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1400, height: 2400 } });
await page.goto('http://127.0.0.1:8123/', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => document.querySelectorAll('#lovense_mood_list input').length > 0, null, { timeout: 60000 });
await page.evaluate(() => { $('#lovense_mode').val(process_mode()).trigger('change'); function process_mode() { return new URLSearchParams(location.search).get('m') || 'api'; } });
await page.evaluate(() => {
    const d = $('.inline-drawer:has(#lovense_enabled)');
    $('<div id="shotwrap"></div>').css({ position: 'absolute', top: 0, left: 0, width: '480px', zIndex: 99999, background: 'var(--SmartThemeBlurTintColor, #222)', padding: '8px' }).append(d).appendTo('body');
    d.find('.inline-drawer-content').show();
});
await page.waitForTimeout(500);
await page.locator('#shotwrap').screenshot({ path: process.argv[2] });
await browser.close();
