// gemensamt: öppna sidan med en sparad by
import { chromium } from '/home/user/wf-b6/node_modules/playwright';
import { lasBy } from '/home/user/wf-b6/src/test/delby';
import { serializeParts } from '/home/user/wf-b6/src/sim';
export async function oppna(fil: string, opt: any = { viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 }) {
  const s = lasBy('/home/user/wf-b6/test/facit-byar/' + fil), delar = serializeParts(s);
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), ctx = await b.newContext({ ...opt, timezoneId: 'Europe/Stockholm' });
  await ctx.addInitScript(`try { if (!sessionStorage.getItem('klar')) { sessionStorage.setItem('klar', '1'); const delar = ${JSON.stringify(delar)}; const r = indexedDB.open('samhallssimulatorn', 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('delar')) r.result.createObjectStore('delar'); };
    r.onsuccess = () => { const db = r.result, t = db.transaction('delar', 'readwrite'), st = t.objectStore('delar'); for (const d in delar) st.put(delar[d], 'egen/' + d); st.put({ delar: Object.keys(delar) }, 'egen'); t.oncomplete = () => db.close(); }; } } catch (e) {}`);
  const pg = await ctx.newPage();
  await pg.clock.install({ time: s.now });
  pg.on('pageerror', (e: Error) => console.log('SIDFEL', e.message));
  await pg.goto('file:///home/user/wf-b6/samhallssimulatorn.html');
  for (let i = 0; i < 600 && !(await pg.evaluate('!!(window.__byn && window.__byn.s)')); i++) { await pg.clock.runFor(100); await pg.waitForTimeout(50); }
  await pg.clock.runFor(500); await pg.waitForTimeout(300);
  return { b, pg };
}
