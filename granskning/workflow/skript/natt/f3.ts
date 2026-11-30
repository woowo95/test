import { oppna } from './las';
const UT = '/home/user/test/granskning/workflow/rapporter/bilder-ui/';
const MAT = `(() => { const p = document.getElementById('hPanel'), b = document.getElementById('panelBody'), r = p.getBoundingClientRect();
  const knappar = [...b.querySelectorAll('.pdelar button')].map(k => { const q = k.getBoundingClientRect(); return [k.title, Math.round(q.x), Math.round(q.width), Math.round(q.height), k.getAttribute('aria-selected')]; });
  const band = b.querySelector('.band'); const bq = band && band.getBoundingClientRect();
  return { panel: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], scroll: b.scrollTop, hojd: b.scrollHeight, band: bq && [Math.round(bq.y), Math.round(bq.height)], forsta: b.firstElementChild && b.firstElementChild.className, knappar }; })()`;
(async () => {
  const { b, pg } = await oppna('1511-40.json.gz', { viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
  await pg.evaluate('window.__byn.ui.testMode = true');
  const sten = async (id: string) => { await pg.click(`.tabs button[data-tab="${id}"]`); await pg.clock.runFor(100); await pg.waitForTimeout(100); };
  // 1) mellan runstenarna
  for (const id of ['seder', 'styre', 'religion', 'teknik', 'kronika', 'tal', 'grannar']) { await sten(id); console.log('STEN', id, JSON.stringify(await pg.evaluate(MAT))); }
  // 2) delarna inne i stenarna
  for (const [id, attr] of [['kronika', 'data-kdel'], ['styre', 'data-sdel'], ['tal', 'data-tvy']]) {
    await sten(id);
    const delar: string[] = await pg.evaluate(`[...document.querySelectorAll('#panelBody [${attr}]')].map(k => k.getAttribute('${attr}'))`);
    for (const d of delar) {
      // rulla ned lite först, för att se om rullningen hoppar
      await pg.evaluate(`document.getElementById('panelBody').scrollTop = 200`);
      await pg.click(`#panelBody [${attr}="${d}"]`);
      const ramar: any[] = [];
      for (let i = 0; i < 6; i++) { ramar.push(await pg.evaluate(MAT)); await pg.clock.runFor(50); await pg.waitForTimeout(30); }
      console.log('DEL', id, d, JSON.stringify(ramar.map(r => ({ s: r.scroll, h: r.hojd, k: r.knappar.map((k: any) => k[1] + '/' + k[2] + (k[4] === 'true' ? '*' : '')).join(' ') }))));
    }
  }
  await b.close();
})();
