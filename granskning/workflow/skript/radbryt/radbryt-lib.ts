// Granskningen av radbrytningarna (workflow-chatten): öppna det byggda spelet med en sparad testby och mät texterna.
// Används av radbryt-mat.ts och av agenterna i radbryt-workflow.js, som skriver egna små skript i src/test/ som importerar
// härifrån. Kör npm run build först (samhallssimulatorn.html i repots rot).
//   import { oppna, mata, SKARMAR } from './radbryt-lib';
//   const { b, pg } = await oppna('dator');   // pg är en Playwright-sida med byn laddad och klockan stilla
//   const fynd = await mata(pg, 'seder (dator)');   // texterna som bryts för tätt
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { serializeParts } from '../sim';
import { lasBy } from './delby';

process.env.TZ = 'Europe/Stockholm';
const req = createRequire(import.meta.url);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const { chromium } = req('playwright') as any;
export const SKARMAR = {
  dator: { viewport: { width: 1300, height: 850 } },
  mobil: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
} as const;
// en text bryts för tätt: (a) nästan ett ord per rad på tre rader eller fler, (b) högst 2,5 ord per rad fast rutan den ligger i
// har plats för minst det längsta ordet till bredvid, eller (c) ett ensamt ord delat på flera rader fast det finns plats
export const MATA = `(vy) => {
  const ut = [];
  const syns = e => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0' && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  const vag = e => { const d = []; for (let x = e; x && x !== document.body && d.length < 6; x = x.parentElement) d.unshift(x.tagName.toLowerCase() + (x.id ? '#' + x.id : '') + (x.classList.length ? '.' + [...x.classList].slice(0, 3).join('.') : '')); return d.join(' > '); };
  const stil = e => { if (!e) return null; const c = getComputedStyle(e); return { tag: e.tagName.toLowerCase(), cls: e.className && String(e.className).slice(0, 60), display: c.display, width: c.width, maxWidth: c.maxWidth, minWidth: c.minWidth, flex: c.flex, gridCols: c.gridTemplateColumns === 'none' ? undefined : c.gridTemplateColumns, whiteSpace: c.whiteSpace, wordBreak: c.wordBreak, overflowWrap: c.overflowWrap, hyphens: c.hyphens, position: c.position, padding: c.padding }; };
  const m = document.createElement('span'); m.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;left:-9999px'; document.body.appendChild(m);
  for (const e of document.querySelectorAll('body *')) {
    if (['SCRIPT', 'STYLE', 'CANVAS', 'svg', 'SVG'].includes(e.tagName) || e === m) continue;
    const texter = [...e.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim());
    if (!texter.length || !syns(e)) continue;
    const text = texter.map(n => n.textContent).join(' ').replace(/[\\s\\u00ad]+/g, ' ').trim();
    const ord = text.split(' ').filter(Boolean);
    const toppar = new Set();
    for (const n of texter) { const r = document.createRange(); r.selectNodeContents(n); for (const q of r.getClientRects()) if (q.width > 1) toppar.add(Math.round(q.top / 4)); }
    const rader = toppar.size; if (rader < 2) continue;
    m.style.font = getComputedStyle(e).font; m.style.letterSpacing = getComputedStyle(e).letterSpacing;
    let langst = 0; for (const o of ord) { m.textContent = o; langst = Math.max(langst, m.getBoundingClientRect().width); }
    m.textContent = text; const hel = m.getBoundingClientRect().width;
    const r = e.getBoundingClientRect();
    let f = e.parentElement; while (f && f !== document.body && f.getBoundingClientRect().width <= r.width + 2) f = f.parentElement;
    const fr = f ? f.getBoundingClientRect() : { width: innerWidth };
    const ledigt = Math.max(0, Math.min(fr.width, innerWidth) - r.width);
    const opr = ord.length / rader;
    const sorter = [];
    if (ord.length >= 2 && rader >= 3 && opr <= 1.6) sorter.push('ordvis');
    if (ord.length >= 2 && opr <= 2.5 && ledigt >= Math.max(langst, 30)) sorter.push('plats_bredvid');
    if (ord.length === 1 && ledigt >= Math.max(langst / 2, 30)) sorter.push('ord_delat');
    if (!sorter.length) continue;
    ut.push({ vy, sorter, vag: vag(e), text: text.slice(0, 120), ord: ord.length, rader, bredd: Math.round(r.width), helBredd: Math.round(hel), langstaOrd: Math.round(langst), rutaBredd: Math.round(fr.width), ledigt: Math.round(ledigt), rutan: f ? vag(f).split(' > ').pop() : 'body', stil: stil(e), forelder: stil(e.parentElement), farfar: stil(e.parentElement?.parentElement) });
  }
  m.remove();
  return ut;
}`;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function oppna(skarm: keyof typeof SKARMAR, fil = '1-20.json.gz'): Promise<{ b: any; pg: any }> {
  const s = lasBy(resolve('test/facit-byar/' + fil)), delar = serializeParts(s), t = s.now;
  const b = await chromium.launch(existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const ctx = await b.newContext({ ...SKARMAR[skarm], timezoneId: 'Europe/Stockholm', colorScheme: 'light' });
  await ctx.addInitScript(`try { if (!sessionStorage.getItem('klar')) { sessionStorage.setItem('klar', '1'); const delar = ${JSON.stringify(delar)}; const r = indexedDB.open('samhallssimulatorn', 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('delar')) r.result.createObjectStore('delar'); };
    r.onsuccess = () => { const db = r.result, t = db.transaction('delar', 'readwrite'), st = t.objectStore('delar'); for (const d in delar) st.put(delar[d], 'egen/' + d); st.put({ delar: Object.keys(delar) }, 'egen'); }; } } catch (e) {}`);
  const pg = await ctx.newPage();
  await pg.clock.install({ time: t });
  await pg.goto('file://' + resolve('samhallssimulatorn.html'));
  await pg.clock.runFor(5000);
  return { b, pg };
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function mata(pg: any, vy: string): Promise<any[]> { await pg.clock.runFor(400); return pg.evaluate(`(${MATA})(${JSON.stringify(vy)})`); }
