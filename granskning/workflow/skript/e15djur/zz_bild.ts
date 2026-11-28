// skärmbild av tamdjuren i hagen: en sparad by stegas till dagsljus, läggs i sidans databas, kameran ställs på hagen
import './utc';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { hourOf, serializeParts, step } from '../sim';
import { lasBy } from './delby';
import { hagarOf } from '../sim/hage';
import { tamdjurOf } from '../sim/tamdjur';
const { chromium } = createRequire(import.meta.url)('playwright');
const [fil, ut] = process.argv.slice(2);
const s = lasBy(fil);
for (let i = 0; i < 15000 && !(hourOf(s.now) > 10 && hourOf(s.now) < 12 && hagarOf(s).length && tamdjurOf(s).some(d => d.hage !== undefined)); i++) step(s, 60);
const h = hagarOf(s)[0] as unknown as { x: number; y: number; w?: number; h?: number };
const d0 = tamdjurOf(s).find(d => d.hage !== undefined) ?? tamdjurOf(s)[0];
const cx = d0?.x ?? h.x, cy = d0?.y ?? h.y;
console.log('timme', hourOf(s.now).toFixed(2), 'hage', JSON.stringify(h).slice(0, 120), 'djur', tamdjurOf(s).map(d => `${d.art}@${d.x.toFixed(0)},${d.y.toFixed(0)} hage ${d.hage}`).join('; '));
const delar = serializeParts(s), t = s.now;
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await b.newContext({ viewport: { width: 1300, height: 850 }, deviceScaleFactor: 2, timezoneId: 'Europe/Stockholm', colorScheme: 'light' });
  await ctx.addInitScript(`try { if (!sessionStorage.getItem('klar')) { sessionStorage.setItem('klar', '1'); const delar = ${JSON.stringify(delar)}; const r = indexedDB.open('samhallssimulatorn', 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('delar')) r.result.createObjectStore('delar'); };
    r.onsuccess = () => { const db = r.result, t = db.transaction('delar', 'readwrite'), st = t.objectStore('delar'); for (const d in delar) st.put(delar[d], 'egen/' + d); st.put({ delar: Object.keys(delar) }, 'egen'); t.oncomplete = () => db.close(); }; } } catch (e) {}`);
  const pg = await ctx.newPage(); await pg.clock.install({ time: t });
  await pg.goto('file://' + resolve('samhallssimulatorn.html'));
  for (let i = 0; i < 600 && !(await pg.evaluate('!!(window.__byn && window.__byn.s)')); i++) { await pg.clock.runFor(100); await pg.waitForTimeout(50); }
  for (const [z, namn] of [[10, 'nara'], [5, 'hagen']] as const) {
    await pg.evaluate(`(() => { const by = window.__byn; by.cam.zoom = ${z}; by.cam.x = ${cx * 16}; by.cam.y = ${cy * 16}; by.layout(); })()`);
    await pg.clock.runFor(2000); await pg.waitForTimeout(1500);
    await pg.screenshot({ path: `${ut}-${namn}.png` });
  }
  await b.close();
})();
