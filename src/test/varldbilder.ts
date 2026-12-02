// Världsgranskningens bilder (steg 15.7.2, Världsgranskningen efter varje fas): npx tsx src/test/varldbilder.ts mapp frö …,
// körd av npm run varldgranska efter världarna. Varje värld som sparats efter 1, 10, 30, 60 och 90 dygn (mapp/varld-<frö>/dag-*.json)
// visas i det byggda spelet (samhallssimulatorn.html, som npm run utseende gör): världskartan kring huvudbyn och hela, på datorn i
// ljust och mörkt läge och i mobilen. Det sista dygnet också byns ruta för tre byar, färdens och sällskapets ruta och Omvärldens
// delar, och formvakterna (formvakter.ts) mäter rutan på kartan och Omvärlden. Bilderna i full storlek ligger i
// mapp/bilder/varld-<frö>/, och översiktsbilderna (mapp/bilder/oversikt-<frö>.png) har flera små bilder på varje
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { FARGER, MORKARE } from '../palett';
import { FORM, FORMVAKTER, FORM_MATA, type FormLarm } from './formvakter';

process.env.TZ = 'Europe/Stockholm';
const req = createRequire(import.meta.url);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const { chromium } = req('playwright') as any;
const SIDA = 'file://' + resolve('samhallssimulatorn.html');
const MAPP = resolve(process.argv[2]!), FROER = process.argv.slice(3);
const palett = [...new Set([...FARGER, ...MORKARE.flat()])].map(h => parseInt(h.slice(1), 16));
const SKARMAR = {
  dator: { viewport: { width: 1300, height: 850 } },
  mobil: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
};
// formvakterna i rutan på världskartan (sidan och krönikan) i stället för panelerna
const KARTANS_FORM = FORM_MATA.replace(`'.panel:not([hidden]) .panelkropp'`, `'.vkRuta:not([hidden]) .vkSida, .vkRuta:not([hidden]) .vkKronika'`);

async function main() {
  const b = await chromium.launch(process.env.CLAUDE_CODE_REMOTE && existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const form: FormLarm[] = [], fel: string[] = [];
  for (const fro of FROER) {
    const dir = join(MAPP, `varld-${fro}`), ut = join(MAPP, 'bilder', `varld-${fro}`);
    // en värld vars översiktsbild redan finns ritades klart i en avbruten körning och ritas inte om (formvakterna för den står i den förra form.txt)
    if (existsSync(join(MAPP, 'bilder', `oversikt-${fro}.png`))) { console.log(`värld ${fro}: bilderna klara sedan förut`); continue; }
    mkdirSync(ut, { recursive: true });
    const dagar = readdirSync(dir).map(f => /^dag-(\d+)\.json$/.exec(f)?.[1]).filter((x): x is string => !!x).map(Number).sort((a, c) => a - c);
    const oversikt: { fil: string; text: string }[] = [];
    for (const d of dagar) {
      const fil = JSON.parse(readFileSync(join(dir, `dag-${d}.json`), 'utf8')) as { t: number; delar: Record<string, unknown> }, delar = fil.delar, sista = d === dagar[dagar.length - 1];
      for (const [skarm, lage] of [['dator', 'light'], ['dator', 'dark'], ['mobil', 'light']] as const) {
        const namn = `dag${d}-${skarm}${lage === 'dark' ? '-morkt' : ''}`, lg = lage === 'dark' ? 'mörkt' : 'ljust';
        const ctx = await b.newContext({ ...SKARMAR[skarm], timezoneId: 'Europe/Stockholm', colorScheme: lage });
        await ctx.addInitScript(`try { if (!sessionStorage.getItem('klar')) { sessionStorage.setItem('klar', '1'); const delar = ${JSON.stringify(delar)}; const r = indexedDB.open('samhallssimulatorn', 1);
          r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('delar')) r.result.createObjectStore('delar'); };
          r.onsuccess = () => { const db = r.result, t = db.transaction('delar', 'readwrite'), st = t.objectStore('delar'); for (const d in delar) st.put(delar[d], 'egen/' + d); st.put({ delar: Object.keys(delar) }, 'egen'); t.oncomplete = () => db.close(); }; } } catch (e) {}`);
        const pg = await ctx.newPage(), sidfel: string[] = [];
        pg.on('pageerror', (e: Error) => sidfel.push(e.message));
        await pg.clock.install({ time: fil.t });
        await pg.goto(SIDA);
        for (let k = 0; k < 600 && !(await pg.evaluate('!!(window.__byn && window.__byn.s)')); k++) { await pg.clock.runFor(100); await pg.waitForTimeout(50); }
        if (!(await pg.evaluate('!!(window.__byn && window.__byn.s && window.__byn.s.varld)'))) { fel.push(`värld ${fro} dygn ${d} ${skarm} ${lg}: byn laddades aldrig`); await ctx.close(); continue; }
        await pg.clock.runFor(1500);
        const bild = async (fil: string, text: string) => { await pg.clock.runFor(400); await pg.waitForTimeout(300); const p = join(ut, `${fil}.png`); await pg.screenshot({ path: p, timeout: 120000 }); if (skarm === 'dator' && lage === 'light') oversikt.push({ fil: p, text: `dygn ${d}: ${text}` }); return p; };
        const formNu = async (vad: string, mata = KARTANS_FORM) => {
          const l = await pg.evaluate(`(${mata})(${JSON.stringify({ pal: palett, form: FORM, flik: `${vad} (värld ${fro}, dygn ${d}, ${skarm}, ${lg})`, mobil: skarm === 'mobil' })})`) as FormLarm[];
          form.push(...l);
          return l.length;
        };
        await pg.evaluate(`window.dispatchEvent(new Event('varldskarta'))`);
        await bild(`${namn}-kring`, 'kring huvudbyn');
        await pg.evaluate(`window.__varldskarta.hel()`);
        await bild(`${namn}-hel`, 'hela kartan');
        if (sista && !(skarm === 'dator' && lage === 'dark')) {
          // byns ruta för tre byar (huvudbyn och två grannar), färdens och sällskapets ruta
          const val = await pg.evaluate(`(() => { const vl = window.__byn.s.varld, byar = (vl.platser || []).filter(p => p.k === 'by' && p.by !== undefined);
            const hb = byar.find(p => p.by === vl.huvud), andra = byar.filter(p => p !== hb).slice(0, 2);
            const sl = (vl.sallskap || []).find(x => x.skede !== 'hemma' && x.skede !== 'forsvunnet'), fd = (vl.farder || [])[0];
            return { byar: [hb, ...andra].filter(Boolean).map(p => ({ nr: p.nr, namn: p.namn })), sl: sl && sl.id, fard: fd && fd.id }; })()`) as { byar: { nr: number; namn: string }[]; sl?: number; fard?: number };
          for (const [k, by] of val.byar.entries()) { await pg.evaluate(`window.__varldskarta.valj({ by: ${by.nr} })`); const n = await formNu(`byns ruta ${by.namn}`); await bild(`${namn}-by${k + 1}`, `byns ruta: ${by.namn}${n ? ` (${n} formlarm)` : ''}`); }
          if (val.fard !== undefined) { await pg.evaluate(`window.__varldskarta.valj({ fard: ${val.fard} })`); const n = await formNu('färdens ruta'); await bild(`${namn}-fard`, `färdens ruta${n ? ` (${n} formlarm)` : ''}`); }
          if (val.sl !== undefined) { await pg.evaluate(`window.__varldskarta.valj({ sl: ${val.sl} })`); const n = await formNu('sällskapets ruta'); await bild(`${namn}-sallskap`, `sällskapets ruta${n ? ` (${n} formlarm)` : ''}`); }
          // Omvärldens delar
          await pg.keyboard.press('Escape');
          const har = await pg.evaluate(`(() => { const b = document.querySelector('.tabs button[data-tab="grannar"]'); if (!b || b.getAttribute('aria-disabled') === 'true') return false; b.click(); return true; })()`);
          if (har) {
            const odelar = await pg.evaluate(`[...document.querySelectorAll('[data-odel]')].map(b => b.dataset.odel).filter(x => x !== 'karta')`) as string[];
            for (const od of odelar) { await pg.evaluate(`document.querySelector('[data-odel="${od}"]').click()`); const n = await formNu(`Omvärlden: ${od}`, FORM_MATA); await bild(`${namn}-omvarlden-${od}`, `Omvärlden, ${od}${n ? ` (${n} formlarm)` : ''}`); }
          }
        }
        if (sidfel.length) fel.push(`värld ${fro} dygn ${d} ${skarm} ${lg}: fel på sidan: ${sidfel.slice(0, 3).join(' | ')}`);
        await ctx.close();
      }
    }
    // översiktsbilden: de små bilderna på datorn i ljust läge, fyra i bredd
    if (oversikt.length) {
      const ctx = await b.newContext({ viewport: { width: 1640, height: 400 } }), pg = await ctx.newPage();
      const html = `<body style="margin:0;font:12px sans-serif;background:#eee"><h3 style="margin:4px 8px">Värld ${fro}</h3><div style="display:grid;grid-template-columns:repeat(4,400px);gap:8px;padding:8px">${oversikt.map(o => `<figure style="margin:0"><img src="data:image/png;base64,${readFileSync(o.fil).toString('base64')}" style="width:400px;display:block"><figcaption>${o.text}</figcaption></figure>`).join('')}</div></body>`;
      await pg.setContent(html);
      await pg.screenshot({ path: join(MAPP, 'bilder', `oversikt-${fro}.png`), fullPage: true });
      await ctx.close();
    }
  }
  await b.close();
  console.log('Vakterna för formen på världskartan och i Omvärlden (steg 15.7.2):');
  for (const v of FORMVAKTER) {
    const l = form.filter(x => x.vakt === v.id);
    console.log(`${l.length ? 'LARM' : 'OK  '} ${v.id} (${v.namn}): ${l.length}`);
    for (const x of l.slice(0, 8)) console.log(`       ${x.flik}: ${x.sak} — ${x.matt}`);
  }
  if (fel.length) console.log(`LARM:\n  ${fel.join('\n  ')}`);
  console.log(`Bilderna: ${join(MAPP, 'bilder')}`);
}
main().catch(e => { console.error(e); process.exit(1); });
