import { oppna } from './las';
const UT = '/home/user/test/granskning/workflow/rapporter/bilder-ui/';
(async () => {
  const { b, pg } = await oppna('1511-40.json.gz');
  await pg.evaluate('window.__byn.ui.testMode = true');
  await pg.evaluate(`window.__byn.visa('religion')`);
  await pg.clock.runFor(300); await pg.waitForTimeout(200);
  // rulla till gudarna
  const r: any = await pg.evaluate(`(() => { const h = [...document.querySelectorAll('#panelBody h3')].find(h => h.textContent === 'Gudar'); h.scrollIntoView({ block: 'start' }); const p = document.getElementById('hPanel').getBoundingClientRect(); return { x: p.x, y: p.y, w: p.width, h: p.height }; })()`);
  await pg.waitForTimeout(100);
  await pg.screenshot({ path: UT + 'f2-gudar.png', clip: { x: r.x - 4, y: r.y - 4, width: r.w + 8, height: r.h + 8 } });
  // mät gudarnas spalter
  console.log(JSON.stringify(await pg.evaluate(`(() => { const h = [...document.querySelectorAll('#panelBody h3')].find(h => h.textContent === 'Gudar'); const ul = h.nextElementSibling; const cs = getComputedStyle(ul);
    return { cols: cs.gridTemplateColumns, ulW: ul.clientWidth, scrollW: ul.scrollWidth, rader: [...ul.children].map(li => [...li.children].map(c => { const b = c.getBoundingClientRect(); return [c.tagName + '.' + c.className, Math.round(b.x), Math.round(b.width), Math.round(b.height), c.textContent.slice(0, 40)]; })) }; })()`), null, 1));
  // öppna berättelsen om första guden
  await pg.evaluate(`(() => { const k = document.querySelector('[data-hjalp^="gud-"]'); k.click(); })()`);
  await pg.clock.runFor(300); await pg.waitForTimeout(200);
  await pg.evaluate(`(() => { const h = [...document.querySelectorAll('#panelBody h3')].find(h => h.textContent === 'Gudar'); h.scrollIntoView({ block: 'start' }); })()`);
  await pg.waitForTimeout(100);
  await pg.screenshot({ path: UT + 'f2-gudar-berattelse-oppen.png', clip: { x: r.x - 4, y: r.y - 4, width: r.w + 8, height: r.h + 8 } });
  console.log(JSON.stringify(await pg.evaluate(`(() => { const h = [...document.querySelectorAll('#panelBody h3')].find(h => h.textContent === 'Gudar'); const ul = h.nextElementSibling; return [...ul.children].map(c => { const b = c.getBoundingClientRect(); return [c.tagName + '.' + c.className, Math.round(b.x), Math.round(b.width), Math.round(b.height), c.textContent.slice(0, 30)]; }); })()`)));
  await b.close();
})();
