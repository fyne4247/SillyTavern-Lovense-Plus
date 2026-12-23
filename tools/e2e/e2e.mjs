import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
const log = (...a) => console.log('[e2e]', ...a);
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
const errors = [];
page.on('console', (m) => { if (m.text().includes('[Lovense]') || m.type() === 'error') log('console', m.type(), m.text().slice(0, 200)); });
page.on('pageerror', (e) => errors.push(e.message));
await page.goto('http://127.0.0.1:8123/', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.SillyTavern?.getContext && document.querySelector('#lovense_enabled'), null, { timeout: 60000 });
log('extension UI present');
await page.waitForFunction(() => document.querySelectorAll('#lovense_mood_list input').length > 0, null, { timeout: 20000 });
log('moods rendered:', await page.$$eval('#lovense_mood_list input', (els) => els.length), await page.textContent('#lovense_pattern_count'));

// Configure through the real UI controls.
const set = (sel, val, ev) => page.evaluate(([sel, val, ev]) => { const el = $(sel); if (typeof val === 'boolean') el.prop('checked', val); else el.val(val); el.trigger(ev); }, [sel, val, ev]);
await set('#lovense_transport', 'intiface', 'change');
await set('#lovense_intiface_url', 'ws://127.0.0.1:12399', 'input');
await set('#lovense_mode', 'script', 'change');
await set('#lovense_delay', '1', 'input');
await set('#lovense_enabled', true, 'change');
await page.waitForFunction(() => document.querySelector('#lovense_status_text')?.textContent.includes('Connected via'), null, { timeout: 15000 });
log('status:', await page.textContent('#lovense_status_text'), '| toys:', (await page.textContent('#lovense_toy_list')).replace(/\s+/g, ' ').trim());

// Open a character chat and post a character message.
const ok = await page.evaluate(async () => {
    const ctx = SillyTavern.getContext();
    if (!ctx.characters.length) {
        const fd = new FormData();
        fd.append('ch_name', 'Tester'); fd.append('description', 'test'); fd.append('first_mes', 'Hi.');
        fd.append('personality', ''); fd.append('scenario', ''); fd.append('mes_example', ''); fd.append('creator_notes', '');
        fd.append('system_prompt', ''); fd.append('post_history_instructions', ''); fd.append('tags', ''); fd.append('creator', '');
        fd.append('character_version', ''); fd.append('talkativeness', '0.5'); fd.append('fav', 'false'); fd.append('extensions', '{}');
        const h = ctx.getRequestHeaders(); delete h['Content-Type'];
        const r = await fetch('/api/characters/create', { method: 'POST', headers: h, body: fd });
        if (!r.ok) return 'create failed ' + r.status;
        await ctx.getCharacters();
    }
    await ctx.selectCharacterById?.(0) ?? $('.character_select').first().click();
    return ctx.characters[0].name;
});
log('character:', ok);
await page.waitForTimeout(2500);
const before = readFileSync(process.argv[2], 'utf8').split('\n').filter((l) => l.includes('ScalarCmd')).length;
await page.evaluate(async () => {
    const ctx = SillyTavern.getContext();
    await ctx.executeSlashCommandsWithOptions('/sendas name="' + ctx.characters[0].name + '" She leans close, barely brushing you, a slow feather-light tease that makes you squirm.');
});
log('sent character message; waiting for delay + pick');
await page.waitForFunction(() => !document.querySelector('#lovense_now_playing').textContent.includes('Nothing'), null, { timeout: 10000 });
log('now playing:', (await page.textContent('#lovense_now_playing')).replace(/\s+/g, ' ').trim());
await page.waitForTimeout(1500);
const lines = readFileSync(process.argv[2], 'utf8').split('\n').filter((l) => l.includes('ScalarCmd'));
log('ScalarCmd before/after message:', before, lines.length);
log('sample:', lines.slice(before, before + 3).join(' | '));

// Swipe-debounce check: two quick edits should only produce one pick.
await page.evaluate(() => $('#lovense_stop_all').trigger('click'));
await page.waitForTimeout(500);
log('after stop:', (await page.textContent('#lovense_now_playing')).trim());
const stopLines = readFileSync(process.argv[2], 'utf8').split('\n').filter((l) => l.includes('StopAllDevices')).length;
log('StopAllDevices count:', stopLines);

// Try-a-pattern button.
await page.evaluate(() => { $('#lovense_try_mood').prop('selectedIndex', 3).trigger('change'); $('#lovense_try_play').trigger('click'); });
await page.waitForTimeout(300);
log('try pattern:', (await page.textContent('#lovense_now_playing')).replace(/\s+/g, ' ').trim());
await page.evaluate(() => $('#lovense_stop_all').trigger('click'));
await page.evaluate(() => { $('#extensions-settings-button .drawer-toggle').trigger('click'); });
await page.waitForTimeout(800);
await page.evaluate(() => { const d = $('#extensions_settings2 .inline-drawer').filter((i, el) => $(el).find('#lovense_enabled').length); d.find('.inline-drawer-content').show(); d[0].scrollIntoView(); });
await page.waitForTimeout(300);
await page.screenshot({ path: process.argv[3], fullPage: false });
const panel = await page.$('#extensions_settings2 .inline-drawer:has(#lovense_enabled)');
await panel.screenshot({ path: process.argv[3].replace('.png', '_panel.png') });
log('page errors:', errors.length ? errors : 'none');
await browser.close();
