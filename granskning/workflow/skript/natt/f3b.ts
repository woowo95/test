import { oppna } from './las';
const UT = '/home/user/test/granskning/workflow/rapporter/bilder-ui/';
const RATT = `.pdelar.namngivna button[aria-selected="true"] { flex: 1 1 0; padding-left: 0; padding-right: 0; } .pdelar.namngivna button { flex: 1 1 0; }`;
(async () => {
  const { b, pg } = await oppna('1511-40.json.gz', { viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 });
  await pg.evaluate('window.__byn.ui.testMode = true');
  const bild = async (namn: string) => { const r: any = await pg.evaluate(`(() => { const p = document.getElementById('hPanel').getBoundingClientRect(); const d = document.querySelector('#panelBody .pdelar').getBoundingClientRect(); return { x: p.x, y: d.y - 8, w: p.width, h: d.height + 40 }; })()`);
    await pg.screenshot({ path: UT + namn, clip: { x: r.x, y: r.y, width: r.w, height: r.h } }); };
  for (const lage of ['fore', 'efter']) {
    if (lage === 'efter') await pg.addStyleTag({ content: RATT });
    for (const [id, attr, delar] of [['styre', 'data-sdel', ['styre', 'pabud']], ['tal', 'data-tvy', ['grafer', 'kartan']]] as const) {
      await pg.click(`.tabs button[data-tab="${id}"]`); await pg.clock.runFor(100); await pg.waitForTimeout(100);
      for (const d of delar) { await pg.click(`#panelBody [${attr}="${d}"]`); await pg.clock.runFor(100); await pg.waitForTimeout(100); await bild(`f3-delrad-${id}-${d}-${lage}.png`); }
    }
    await pg.click(`.tabs button[data-tab="grannar"]`); await pg.clock.runFor(100); await pg.waitForTimeout(100); await bild(`f3-delrad-omvarlden-${lage}.png`);
    await pg.click(`.tabs button[data-tab="grannar"]`); await pg.clock.runFor(100);
  }
  await b.close();
})();
