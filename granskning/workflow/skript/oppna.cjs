// Öppnar det byggda spelet (/home/user/wf-spel/samhallssimulatorn.html) med Björns by.
// const { oppna } = require('/tmp/.../spel/oppna.cjs'); const { b, pg } = await oppna('dag' | 'natt', { mobil: false, morkt: false });
// Klockan står still (page.clock): flytta den med await pg.clock.runFor(ms). window.__byn ger s, ui, cam, layout, selectPerson.
const { chromium } = require('/home/user/wf-spel/node_modules/playwright');
const { readFileSync } = require('fs');
const SPEL = __dirname;
async function oppna(namn, opt = {}) {
  const { t, delar } = JSON.parse(readFileSync(`${SPEL}/${namn}.json`, 'utf8'));
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await b.newContext(opt.mobil ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: 'Europe/Stockholm', colorScheme: opt.morkt ? 'dark' : 'light' }
    : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: opt.skala ?? 2, timezoneId: 'Europe/Stockholm', colorScheme: opt.morkt ? 'dark' : 'light' });
  await ctx.addInitScript(`try { if (!sessionStorage.getItem('klar')) { sessionStorage.setItem('klar', '1'); const delar = ${JSON.stringify(delar)}; const r = indexedDB.open('samhallssimulatorn', 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('delar')) r.result.createObjectStore('delar'); };
    r.onsuccess = () => { const db = r.result, tx = db.transaction('delar', 'readwrite'), st = tx.objectStore('delar'); for (const d in delar) st.put(delar[d], 'egen/' + d); st.put({ delar: Object.keys(delar) }, 'egen'); tx.oncomplete = () => db.close(); }; } } catch (e) {}`);
  const pg = await ctx.newPage();
  const fel = []; pg.on('pageerror', e => fel.push(e.message));
  await pg.clock.install({ time: t + 1000 });
  await pg.goto('file:///home/user/wf-spel/samhallssimulatorn.html');
  for (let i = 0; i < 600 && !(await pg.evaluate('!!(window.__byn && window.__byn.s)')); i++) { await pg.clock.runFor(100); await pg.waitForTimeout(50); }
  await pg.clock.runFor(3000); await pg.waitForTimeout(1000);
  return { b, ctx, pg, fel };
}
module.exports = { oppna };
