// Granskningen av radbrytningarna (workflow-chatten): huvudflikarna och personens översikt på datorn och i mobilen, med en
// bild per vy och JSON med texterna som bryts för tätt (radbryt-lib.ts). Kör npm run build först.
//   npx tsx src/test/radbryt-mat.ts <mapp>
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { mata, oppna } from './radbryt-lib';
const MAPP = resolve(process.argv[2] ?? 'radbryt');
async function main() {
  mkdirSync(MAPP, { recursive: true });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const alla: any[] = [];
  for (const sk of ['dator', 'mobil'] as const) {
    const { b, pg } = await oppna(sk);
    const vy = async (namn: string) => { await pg.screenshot({ path: `${MAPP}/${namn}-${sk}.png` }); alla.push(...await mata(pg, `${namn} (${sk})`)); };
    await vy('start');
    const flikar = await pg.evaluate(`[...document.querySelectorAll('.tabs button[data-tab]')].filter(b => b.getAttribute('aria-disabled') !== 'true').map(b => b.dataset.tab)`) as string[];
    for (const id of flikar) { await pg.evaluate(`document.querySelector('.tabs button[data-tab="${id}"]').click()`); await vy(id); }
    if (await pg.evaluate(`(() => { document.querySelector('[data-stang="h"]')?.click(); const b = document.querySelector('[data-id]'); if (!b) return false; b.click(); return true; })()`)) await vy('person');
    await b.close();
  }
  writeFileSync(`${MAPP}/radbryt.json`, JSON.stringify(alla, null, 1));
  const per = new Map<string, number>(); for (const a of alla) per.set(a.vy, (per.get(a.vy) ?? 0) + 1);
  console.log(`${alla.length} texter som bryts för tätt:`); for (const [v, n] of per) console.log(`  ${v}: ${n}`);
}
main().catch(e => { console.error(e); process.exit(1); });
