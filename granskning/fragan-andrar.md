# En fråga ändrar byn: två mätskript gav två olika byar

Fyndet lämnas till den som letar upp orsaken. Ta bort filen när felet är rättat.

## Vad som hände

- Koden: 7706e3b5. I kopian fanns en enda ändring: `stationsVardenRakna` (stationsvarde.ts) hoppar över räkningen när miljövariabeln AV456 är satt. Den var inte satt i någon av de två körningarna.
- Byn: frö 1, från `createState(1, START)`, i steg om `BEAT` med `step(s, BEAT)`. BALANS="humor.bottenRisk=0,humor.bottenAllv=0" i båda.
- Skript A (dödsorsaker) kördes 25 dygn och skript B (törst) 23 dygn. Båda står nedan i sin helhet.

| Dygn | Skript A | Skript B |
|---|---|---|
| 14,84 | dödfött barn (Eborg) | samma |
| 18,67 och 18,71 | Igik och Eborg dör av våld | samma |
| 20,92 | Argaut dör av törst | Argaut lever dygn 23 |
| 21,17 | inget dödsfall | Gunvald dör av en björn |
| 22,13–22,67 | Tustig, Torhild och Frörhild dör | alla tre lever dygn 23 |

Byarna skiljer sig alltså senast dygn 20,9. När de skiljer sig första gången är inte mätt: bara dödsfallen är jämförda.

## Frågorna skripten ställer

| Hur ofta | Bara A | Bara B | Båda |
|---|---|---|---|
| Varje steg | `ageOf` | | `living` |
| Varje timme | | `stationerOf`, `isKlar`, `housesOf`, `foodDays` | läser `s.log` |
| Var sjätte timme | `stationerOf`, `isKlar`, `knows`, `amountOf` och `projektVarde` för alla i PROJEKT_LIST (som frågar varje projekts `brist`, `kostnad` och `kvar`), ibland `PROJEKT.snickarbank.brist` | | |

Annars läser skripten bara fält. De skriver inget i byn och drar ingen slump själva.

## Var jag skulle börja (inte prövat)

- `projektVarde` är den största skillnaden. Den frågar alla projekts brist och kostnad mitt i timmen, och flera svar sparas i minnen som fylls när någon frågar första gången i timmen (till exempel `vikterCache` i projekt.ts och `morktMinne` i ljus.ts).
- `foodDays` varje timme i B.
- Kör by 1 utan frågor, sedan med en fråga i taget, och jämför en summa av hela byn varje timme.

## Skript A

```ts
import './utc';
import { writeFileSync } from 'node:fs';
import * as SIM from '../sim';
import { START, STEG_DYGN, STEG_TIM, BEAT } from './kor';
const S: any = SIM, seed = +process.argv[2], DYGN = +process.argv[3], ut = process.argv[4];
const s: any = S.createState(seed, START), dyg = () => Math.round((s.now - s.founded) / S.DAY * 100) / 100;
const act: any = {}, lin: any[] = []; const dod: any[] = [], sedd = new Set<any>(), snick: any[] = [], folk: any[] = []; let fore = new Map<number, any>();
for (let i = 0; i < DYGN * STEG_DYGN; i++) {
  S.step(s, BEAT);
  for (const p of S.living(s)) if (!p.gast && S.ageOf(p, s.now) >= S.ALDER.uppfinner) { const a = p.task?.act ?? '-'; const d = Math.floor(dyg() / 5); (act[d] ??= {})[a] = Math.round(((act[d][a] ?? 0) + 1 / STEG_TIM) * 1000) / 1000; }
  if (i % STEG_TIM) continue;
  for (const l of s.log) if (l.kind === 'death' && !sedd.has(l)) { sedd.add(l); if (!dod.some(q => q.t === l.t && q.text === l.text)) dod.push({ dag: dyg(), t: l.t, text: l.text }); }
  if (i % (6 * STEG_TIM) === 0) {
    folk.push([dyg(), S.living(s).filter((p: any) => !p.gast).length]);
    if (!S.stationerOf(s).some((t: any) => t.k === 'snickarbank' && S.isKlar(t)) && S.living(s).some((p: any) => S.knows(p, 'snickarbank'))) {
      const v = S.PROJEKT_LIST.map((k: string) => [k, S.projektVarde(s, k)]).filter((q: any) => q[1] > 0).sort((a: any, b: any) => b[1] - a[1]), r = v.findIndex((q: any) => q[0] === 'snickarbank');
      snick.push([dyg(), r, r < 0 ? S.PROJEKT.snickarbank.brist(s) : +v[r][1].toFixed(4), v.slice(0, 6).map((q: any) => q[0] + ' ' + q[1].toFixed(3)).join(', '), Math.floor(S.amountOf(s, 'plankor')), Math.floor(S.amountOf(s, 'virke')), S.stationerOf(s).filter((t: any) => t.k === 'snickarbank').length]);
    }
    lin.push([dyg(), Math.floor(S.amountOf(s, 'linfron')), Math.max(0, ...S.living(s).map((p: any) => p.tek?.lin ?? 0)), S.living(s).filter((p: any) => S.knows(p, 'odling')).length]);
    writeFileSync(ut, JSON.stringify({ seed, dod, folk, snick, act, lin, tim: s.stat.tekTim_lin, stat: Object.fromEntries(Object.entries(s.stat).filter(([k]) => /^dog |^doda$|dodfodda|^fodda$|utvandrade|[iI]nflytt|invandr/.test(k))) }));
  }
}
```

## Skript B

```ts
import './utc';
import { writeFileSync } from 'node:fs';
import * as SIM from '../sim';
import { START, STEG_DYGN, STEG_TIM, BEAT } from './kor';
const S: any = SIM, seed = +process.argv[2], DYGN = +process.argv[3], ut = process.argv[4], s: any = S.createState(seed, START), dyg = () => Math.round((s.now - s.founded) / S.DAY * 1000) / 1000;
const spar: any = {}, sist: any = {}, dod: any[] = [], sedd = new Set<string>(), hunger: any = {}, byggt: any[] = []; const klara = new Set<number>();
for (let i = 0; i < DYGN * STEG_DYGN; i++) { S.step(s, BEAT);
  for (const p of S.living(s)) if (!p.gast && p.torst < 0.35) { const rad = [p.task?.act, (p.task?.why ?? '').slice(0, 70), p.medv ?? p.svimmad ?? p.vakenT, (p.skador ?? []).map((q: any) => q.k ?? q.slag ?? q.typ).join('+'), p.sjuk?.k ?? '', p.task?.ref].join('|'); const n = p.name; if (sist[n] !== rad) { sist[n] = rad; (spar[n] ??= []).push([dyg(), +p.torst.toFixed(2), +p.hunger.toFixed(2), +p.blod?.toFixed?.(2), Math.round(p.x), Math.round(p.y), rad, S.living(s).filter((q: any) => q !== p && Math.hypot(q.x - p.x, q.y - p.y) < 3).length]); if (spar[n].length > 400) spar[n].splice(0, 100); } }
  if (i % STEG_TIM) continue;
  for (const l of s.log) if (l.kind === 'death' && !sedd.has(l.t + l.text)) { sedd.add(l.t + l.text); if (/ dog /.test(l.text)) dod.push([dyg(), l.text]); }
  for (const t of S.stationerOf(s)) if (S.isKlar(t) && !klara.has(t.id)) { klara.add(t.id); byggt.push([dyg(), t.k]); }
  for (const h of S.housesOf(s)) if (h.klar && !klara.has(-1 - h.id)) { klara.add(-1 - h.id); byggt.push([dyg(), 'hus ' + h.fn]); }
  const d = Math.floor(dyg()), H = hunger[d] ??= { n: 0, hung: 0, torst: 0, min: 1, mat: 0, h: 0 }; H.h++; H.mat += S.foodDays(s); for (const p of S.living(s)) if (!p.gast) { H.n++; if (p.hunger < 0.3) H.hung++; if (p.torst < 0.3) H.torst++; H.min = Math.min(H.min, p.hunger); }
  if (i % STEG_DYGN === 0) writeFileSync(ut, JSON.stringify({ dyg: dyg(), dod, spar, byggt, hunger })); }
writeFileSync(ut, JSON.stringify({ dyg: dyg(), dod, spar, byggt, hunger }));
```
