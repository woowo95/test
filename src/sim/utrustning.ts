// Utrustningen (steg 2.3.1): platserna där en person har saker (händerna, kroppen i två lager, huvudet, benen och
// fötterna), vad saker väger och hur många händer de tar. Vikten står i sakregistret (vikt, hander, rymmer i saker.ts,
// viktOf). Hur mycket en hand orkar räknas i lager.ts (handOrkar, steg 6.1.8). En sak tar en hand om den som håller den
// orkar det med en, annars båda, och är den för tung går den inte att hålla (handerFor). Bördan bärs i de händer som är
// fria (handPlatser), och varje hand rymmer ett slag i taget; ett slag som väger mer än en hand orkar tar båda (ryms).
// Korgen tar en hand men rymmer mer, av vilka slag som helst.
// Kläderna (steg 2.3.2) sitter på kroppens platser (klad.plats i saker.ts). Den som saknar ett plagg på en plats tar på
// sig ett som är fritt: sitt eget först, sedan byns, sedan ett lånat (stepKlader, varje timme). Plagget är på sig (Ting.bar)
// tills det är utslitet (lager.ts, wearStore) eller den som har det dör. Kläderna väger: det man har på sig dras av från
// inget mot händerna (steg 6.1.8), men i strid gör de en tung (strid.ts), och de skyddar mot kylan (kladVarme, steg.ts).
// Bältet (steg 2.3.3) är ett plagg med två krokar (steg 7.1.1): när man bär hem hänger redskapet i det (iBaltet), så det
// tar inga händer och bördan får båda händerna, och på den andra kroken hänger ett eget redskap medan man arbetar med ett
// annat (iKroken i agande.ts), så att kniven och yxan kan följa med. Bara det som sakregistret säger hänger i bältet
// (SakDef.hanger: kniven, yxan och spaden) hänger där; spjuten, metspöt, pilbågen och vattensäcken hänger på axeln.
// Axelremmen (steg 7.1.2) är ett plagg av skinn över axeln: när man bär hem hänger redskapet som hör till axeln i den (platsen
// Axeln), så det tar inga händer, precis som bältets redskap. Var redskapet hänger säger hangerVid.
// En ny plats blir en rad i PLATSER.
//
// Ur den långa kodkartan (steg 16.1.47):
// Utrustningsplatserna (steg 2.3.1). Allt räknas i kilo (steg 6.1.8 och 16.3.295): `viktOf(k)` i saker.ts (vikten på
// sakens rad), och en hand orkar `handOrkar(s, p)` kilo i lager.ts (`LAGER.handBas` + Styrka / `handStyrka`, mindre för
// barn, gamla och sjuka; `capacity` = två händer). `handPlatser(s, p)` = de fria händerna och
// vad var och en rymmer (en korg i handen rymmer `rymmer`); `fordela` lägger bördan i dem, ett slag per hand (ett slag
// får ta båda, korgen rymmer flera slag), `ryms(s, p)` säger om en börda får plats, `fullBorda` om en sak till av det
// arbetet ger ryms, och `bordPlats` = summan. `iBorda(k, kg)` = hur många av en sak en börda i händerna rymmer (kilona eller
// stacken, det som tar slut först) och `bordaAv(s, p, k)` = i alla platserna; allt som räknar en börda i antal frågar dem. `pickUp` i lager.ts tar hela saker så länge de ryms, och workStep lägger
// något annat än det arbetet ger i bördan bara om det ryms (utom ett sällsynt fynd). En börda räknas i vikt (`load(task,
// s)`, `bordSlag`); arv.ts packar också efter vikten. `utrustning(s, p, bar)` säger vad som finns på varje plats och
// visas som en rad rutor under Utrustning i personfliken (`gearHtml`), med vikten i kg. `stepKlader` (varje timme i
// steg.ts) ger den som saknar ett plagg på en plats ett fritt (eget, byns, lånat); `Ting.bar` = den som har det på sig,
// och då ligger det inte någonstans (lager.ts räknar inte med det, `wearStore` sliter det efter `klad.dygn` och räknar
// `kladerSlitna`), tidyTools tar av den döde det, och behov.ts ger inte bort det. `kladVarme` (1 − Π(1 − `kladSkydd`),
// där `kladSkydd` är ett plaggs skydd efter kvaliteten, samma tal som sakrutan visar) tar bort sin del av kylan i
// `varmeDelar` (steg.ts), och de bärs på kroppen, inte i händerna (`paSigVikt`). `paSig(s, p)` = plaggen. Den som är för
// varm tar av sig plaggen som värmer, och de tas bara på när det är kallare än `KROPP.kladTemp` och kroppen inte är
// varmare än idealet (steg 2.3.4). Scenarierna `utrustning`, `klader`, `balte` och `varm` `bordaIHander` (steg 6.1.2,
// bara bilden): vad av bördan som ligger i varje hand, ett slag per hand (det mesta i höger, det näst mesta i vänster,
// lite av ett slag i en hand); fliken Utrustning, figuren där och kartfiguren frågar den.
import { rundMal } from './rundmal';
import { rovarFlockar } from './rovare';
import { HOUR, Person, State, Task } from './typer';
import { KLAD_SLAG, SAKER, gruppOf, stackOf, viktOf } from './saker';
import { heldBy, iKroken, Ting, allaTing, redskapSlitet, tingOf } from './agande';
import { kvEffekt, kvHaller } from './kvalitet';
import { ACTS, vaken } from './handlingar';
import { kanGa } from './halsa'; // bara inne i funktioner: halsa.ts läser den här filen
import { BYN, lends } from './egendom';
import { ALDER, ageOf, byId, count, living, paKartan, upptagen } from './folk';
import { spadbarnAv } from './barsele';
import { heltDjur } from './redskap';
import { snoPaMarken, temperature } from './vader';
import { tingNas, bordSlag, carryKind, handOrkar } from './lager';
import { balans } from './balans';
import { SAK_ART, arPrast, heligtAvstar, heligtBrutet, heligtFor } from './kultlatt';
import { farorNu } from './kult';
import { KLADER, KLADMATERIAL, NAKEN_PLATS, arRustning, kladAv, kladSkyddStrid, skyddSumma, type PlaggFor } from './klader';
import { fordonI, rymsI } from './fordon';
import { LARM_VAD } from './rykten';

export const UTRUSTNING = balans('utrustning', {
  kropp: 5, // det man har på sig väger lätt mot vad händerna orkar: i strid är man tung av kläder som väger så här många gånger det händerna orkar (strid.ts)
  maxVarme: 0.95, // ett plagg tar högst bort så stor del av kylan (kladVarme)
  doljYttre: 0.7, doljHuvud: 0.3, // steg 10.7.22: så mycket det yttre plaggets och huvudets material döljer i snön (doljISno)
});

// platserna, i den ordning personrutan visar dem. hand = en hand att hålla saker och bördan i
interface PlatsDef { namn: string; ikon: string; hand?: true }
const DEF = {
  hoger: { namn: 'Höger hand', ikon: '✋', hand: true },
  vanster: { namn: 'Vänster hand', ikon: '🤚', hand: true },
  inre: { namn: 'Kropp, inre lager', ikon: '👕' },
  yttre: { namn: 'Kropp, yttre lager', ikon: '🧥' },
  huvud: { namn: 'Huvud', ikon: '🧢' },
  ben: { namn: 'Ben', ikon: '👖' },
  fotter: { namn: 'Fötter', ikon: '🥾' },
  balte: { namn: 'Bälte', ikon: '➰' },
  krok: { namn: 'Kroken i bältet', ikon: '🪝' }, // redskapet som hänger i bältet medan man bär
  krok2: { namn: 'Andra kroken i bältet', ikon: '🪝' }, // steg 7.1.1: ett eget redskap som hänger där medan man arbetar med ett annat
  axelrem: { namn: 'Axelrem', ikon: '➰' }, // steg 7.1.2: plagget
  axel: { namn: 'Axeln', ikon: '🔱' }, // och redskapet som hänger i det medan man bär
  smycke: { namn: 'Smycke', ikon: '➰' }, // steg 7.7.5
  rygg: { namn: 'Ryggen', ikon: '🎒' }, // steg 7.1.3: ryggsäcken, och bördan i den
  axlar: { namn: 'Axlarna', ikon: '🧥' }, // steg 9.8.15: sjalen
  brost: { namn: 'Bröstet', ikon: '🫂' }, // steg 13.2.3: bärselen
} satisfies Record<string, PlatsDef>;
export type Plats = keyof typeof DEF;
export const PLATSER: Record<Plats, PlatsDef> = DEF;
export const PLATS_LIST = Object.keys(DEF) as Plats[];

// hur många händer p behöver för en sak av slaget k: låst i registret, annars en om hen orkar det med en hand, två om
// hen orkar det med båda, och 0 om den är för tung
export const handerFor = (s: State, p: Person, k: string) => handerMed(k, handOrkar(s, p));
// ... och för den vars ena hand orkar h kilo (kämpen i striden, steg 16.3.369)
export function handerMed(k: string, h: number): 0 | 1 | 2 {
  const d = SAKER[k];
  if (d?.hander) return d.hander;
  const b = viktOf(k);
  return b <= h ? 1 : b <= 2 * h ? 2 : 0;
}
// redskapet i handen och hur många händer det tar (för tungt = båda)
export function iHanden(s: State, p: Person): { ting: Ting; hander: 1 | 2 } | undefined {
  const t = heldBy(s, p);
  return t && { ting: t, hander: handerFor(s, p, t.k) === 1 ? 1 : 2 };
}
// var redskapet i handen hänger när p bär: i bältet när hen har ett bälte på sig och sakregistret säger bältet (steg 2.3.3
// och 7.1.1), på axeln när hen har en axelrem på sig och registret säger axeln (steg 7.1.2), annars ingenstans
export function hangerVid(s: State, p: Person, h = iHanden(s, p)): 'balte' | 'axel' | undefined {
  const v = h && SAKER[h.ting.k]?.hanger;
  if (!v) return;
  const f = v === 'balte' ? 'krok' : 'axel';
  return allaTing(s).some(t => t.bar === p.id && SAKER[t.k]?.klad?.[f]) ? v : undefined;
}
// redskapet i handen hänger på kroppen när p bär (i bältet eller på axeln), så det tar inga händer
export const iBaltet = (s: State, p: Person, h = iHanden(s, p)) => !!hangerVid(s, p, h);
// platserna för bördan (steg 6.1.8): de fria händerna, var och en med vad den orkar (i vikt) och ett slag i taget, eller
// korgen, som tar en hand men rymmer mer av vilka slag som helst (aldrig mer än båda händerna orkar). Ett redskap i en
// hand lämnar den andra fri, och ett redskap i bältet lämnar båda. Ryggsäcken (steg 7.1.3) är en plats till, på ryggen,
// som rymmer lika mycket för alla och av vilka slag som helst
export interface HandPlats { hand: 'hoger' | 'vanster' | 'rygg'; kap: number; korg?: true }
// ryggsäcken p har på sig (steg 7.1.3)
export const ryggsack = (s: State, p: Person) => allaTing(s).find(t => t.bar === p.id && SAKER[t.k]?.klad?.rygg);
export function handPlatser(s: State, p: Person): HandPlats[] {
  const pl = iHanderna(s, p), r = ryggsack(s, p);
  return r ? [...pl, { hand: 'rygg', kap: SAKER[r.k]!.klad!.rygg! }] : pl;
}
function iHanderna(s: State, p: Person): HandPlats[] {
  const H = handOrkar(s, p), h = iHanden(s, p);
  if (!h || iBaltet(s, p, h)) return [{ hand: 'hoger', kap: H }, { hand: 'vanster', kap: H }];
  const rymmer = SAKER[h.ting.k]?.rymmer;
  if (rymmer) return [{ hand: 'hoger', kap: Math.min(rymmer, 2 * H), korg: true }, ...(h.hander === 1 ? [{ hand: 'vanster' as const, kap: H }] : [])];
  return h.hander === 1 ? [{ hand: 'vanster', kap: H }] : [];
}
// hur bördan b (slag → vikt) läggs i platserna: det som ligger i varje plats, eller undefined om den inte ryms. Varje
// hand tar ett slag; ett enda slag med två fria händer får ta båda. I korgen ryms alla slag, och den andra handen tar
// ett. Man bär alltid minst en sak, hur tung den än är för en (barnet med en sten). Bördan i händerna är kilona de
// orkar eller stacken, det som tar slut först (Stackarna efter vikt och volym, steg 16.3.295): ett slag i en hand, eller i
// båda, är högst en stack, hur lätt saken än är. Korgen och ryggsäcken rymmer sin vikt (rymmer, klad.rygg), mer än handen
export type Fordelning = [string, number][][];
// en stack av slaget k i kilo: det mesta av slaget som ryms i en börda i händerna för den skrymmande sakens skull
const stackKg = (k: string) => stackOf(k) * viktOf(k);
const iStack = (k: string, v: number) => v <= stackKg(k) + 1e-9;
export function fordela(pl: HandPlats[], b: Record<string, number>): Fordelning | undefined {
  const tung = Object.keys(b).find(k => b[k] > 1e-9 && SAKER[k]?.lyft);
  if (tung) return lyftas(pl, b, tung);
  const ri = pl.findIndex(x => x.hand === 'rygg');
  if (ri >= 0) return medRygg(pl, ri, b);
  const slag = Object.entries(b).filter(x => x[1] > 1e-9).sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1));
  const r: Fordelning = pl.map(() => []);
  if (!slag.length) return r;
  if (!pl.length) return undefined;
  const ki = pl.findIndex(x => x.korg), E = 1e-9;
  const en = slag.length === 1 && Math.abs(slag[0][1] - viktOf(slag[0][0])) < E; // en enda sak
  if (ki >= 0) {
    const fri = pl.findIndex(x => !x.korg), alla = slag.reduce((a, x) => a + x[1], 0);
    for (const c of fri >= 0 ? slag : []) if (c[1] <= pl[fri].kap + E && iStack(c[0], c[1]) && alla - c[1] <= pl[ki].kap + E) { r[fri].push(c); r[ki].push(...slag.filter(x => x !== c)); return r; }
    if (alla <= pl[ki].kap + E || en) { r[ki].push(...slag); return r; }
    return undefined;
  }
  if (slag.length === 1 && pl.length === 2) {
    const [k, v] = slag[0];
    if (!iStack(k, v) && !en) return undefined; // båda händerna om ett slag är en börda
    if (v <= pl[0].kap + E) { r[0].push([k, v]); return r; }
    if (v <= pl[0].kap + pl[1].kap + E || en) { r[0].push([k, v / 2]); r[1].push([k, v / 2]); return r; }
    return undefined;
  }
  if (slag.length > pl.length) return undefined;
  for (let i = 0; i < slag.length; i++) { if ((slag[i][1] > pl[i].kap + E || !iStack(slag[i][0], slag[i][1])) && !en) return undefined; r[i].push(slag[i]); }
  return r;
}
// hur många av slaget k som ryms i en börda i händerna med kg fria kilo, när har redan ligger där: kilona eller det som fattas
// till stacken, det som tar slut först (Stackarna efter vikt och volym, steg 16.3.295), som fordela räknar. per = kilona en sak
// tar med det som följer med den (grenarna med veden). Allt som räknar en börda i antal frågar den
export const iBorda = (k: string, kg: number, har = 0, per = viktOf(k)) => Math.max(0, Math.min(Math.max(0, kg) / per, stackOf(k) - har));
// hur många av slaget k som ryms i alla p:s platser för bördan (handPlatser): i de fria händerna en börda (iBorda), i korgen
// och ryggsäcken deras kilon (det som lyfts med båda händerna bara i händerna, som i lyftas)
export function bordaAv(s: State, p: Person, k: string): number {
  const lyft = !!SAKER[k]?.lyft;
  let hand = 0, mer = 0;
  for (const x of handPlatser(s, p)) if (x.korg || x.hand === 'rygg') { if (!lyft) mer += x.kap / viktOf(k); } else hand += x.kap;
  return iBorda(k, hand) + mer;
}
// det som lyfts med båda händerna (virket, steg 10.2.89): bara det, i båda de fria händerna, av den som orkar det; aldrig i
// korgen eller ryggsäcken, och utan undantaget för en enda sak
function lyftas(pl: HandPlats[], b: Record<string, number>, k: string): Fordelning | undefined {
  if (Object.keys(b).some(q => q !== k && b[q] > 1e-9)) return undefined;
  const h = pl.map((x, i) => [x, i] as const).filter(([x]) => x.hand !== 'rygg' && !x.korg);
  if (h.length < 2 || b[k] > h[0][0].kap + h[1][0].kap + 1e-9 || !iStack(k, b[k])) return undefined;
  const r: Fordelning = pl.map(() => []);
  r[h[0][1]].push([k, b[k] / 2]); r[h[1][1]].push([k, b[k] / 2]);
  return r;
}
// med ryggsäcken (steg 7.1.3): varje slag läggs i ryggsäcken eller i händerna, och ett slag kan delas mellan dem. Det
// som får plats läggs helst i ryggsäcken; den som samlar plockar rakt ner i den
function medRygg(pl: HandPlats[], ri: number, b: Record<string, number>): Fordelning | undefined {
  const E = 1e-9, R = pl[ri].kap, ov = pl.filter((_, i) => i !== ri);
  const slag = Object.entries(b).filter(x => x[1] > E).sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1));
  const ut = (f: Fordelning, iR: [string, number][]) => { let j = 0; return pl.map((_, i) => i === ri ? iR : f[j++]); };
  const n = slag.length;
  for (let m = (1 << n) - 1; m >= 0; m--) {
    const iR = slag.filter((_, i) => m >> i & 1), sum = iR.reduce((a, x) => a + x[1], 0);
    if (sum > R + E) continue;
    const rest = slag.filter((_, i) => !(m >> i & 1));
    for (const c of rest) { // det som ryms till i ryggsäcken tas av ett av slagen i händerna
      const del = Math.min(c[1], R - sum);
      if (del <= E) break;
      const f = fordela(ov, Object.fromEntries(rest.map(x => x === c ? [x[0], x[1] - del] : x)));
      if (f) return ut(f, [...iR, [c[0], del]]);
    }
    const f = fordela(ov, Object.fromEntries(rest));
    if (f) return ut(f, iR);
  }
  return undefined;
}
// plagget p har på sig som ersätter redskapsgruppen g (fältet ersatter i PLAGG, klader.ts): ryggsäcken ersätter korgen
// (steg 7.1.3 och 16.3.150)
export const ersattAv = (s: State, p: Person, g: string) => allaTing(s).find(t => t.bar === p.id && SAKER[t.k]?.klad?.ersatter === g);
// plagget i stället för redskapet (steg 7.1.3): den som har ett plagg på sig som ersätter ett redskap och arbetar utan det
// redskapet i ett arbete där det hjälper (ryggsäcken och korgen) får det redskapet ger (redskapets rad i handlingen,
// handlingar.ts). Av gruppen räknas den första raden, den bästa, som i valet (toolGroups i redskap.ts)
export function ersattRedskap(s: State, p: Person, tk?: Task) {
  const rader = tk && ACTS[tk.act].redskap;
  if (!rader) return undefined;
  for (const k in rader) {
    const g = gruppOf(k);
    if (tk.tool && gruppOf(tk.tool) === g) continue;
    const t = ersattAv(s, p, g);
    if (t) return { t, rad: rader[k]! };
  }
  return undefined;
}
// plagget slits som redskapet det ersätter (ryggsäcken som korgen), för det som samlas i den (y), och läggs bort när den är utsliten
export function slitRygg(s: State, t: Ting, y: number, haller: number) {
  t.c -= y / haller / kvHaller(t) / (KLADMATERIAL[kladAv(t.k)?.mat ?? 'kaninskinn']?.hallbar ?? 1); // lädret håller längre (steg 13.2.3)
  if (t.c > 1e-9) return;
  s.ting = tingOf(s).filter(x => x !== t);
  redskapSlitet(s, t.k); // det utslitna räknas som förbrukat (steg 10.11.9)
  count(s, 'kladerSlitna');
}
// ryms bördan b i p:s fria händer (och ryggsäcken)?
export const ryms = (s: State, p: Person) => { const pl = handPlatser(s, p); return (b: Record<string, number>) => !!fordela(pl, b); };
// ryms bördan b på turen t: på kälken om hen drar en (steg 10.10.2), annars i händerna?
export const rymsPaTuren = (s: State, p: Person, t: Task) => { const fo = fordonI(s, t); return fo && !fo.f.falt ? rymsI(fo) : ryms(s, p); };
// är bördan full: ryms inte en sak till av det arbetet ger (steg 6.1.8)?
export const fullBorda = (s: State, p: Person, t: Task) => !rymsTurMer(s, p, t, bordSlag(t));
// ryms en sak till av det turen gäller, ovanpå bördan b (slag → vikt)? Det är turens mål (hö, grenar, en vild ört, vilda frön: rundMal i steg.ts, steg 13.10.7), annars det
// arbetet ger (ett helt djur för jägaren, heltDjur) och det rundan plockat på turen (rötterna, svampen). Det man plockar i förbifarten tas bara med om det gör, så att
// det inte tränger undan det turen gäller (steg 15.1.44)
export function rymsTurMer(s: State, p: Person, t: Task, b: Record<string, number>) {
  const till = rundMal(t) ?? [carryKind(t.act), ...(t.plockat ?? [])], ny = rymsPaTuren(s, p, t);
  return till.some(k => ny({ ...b, [k]: (b[k] ?? 0) + viktOf(k) * heltDjur(k) }));
}
// en full börda av det turen gäller, i hela saker (steg 16.3.585): så många som ryms en i taget ovanpå varandra på turen (rymsTurMer), och alltid minst en
export function fullTur(s: State, p: Person, t: Pick<Task, 'act' | 'hamtar' | 'ting'>): { k: string; n: number } {
  const tk = t as Task, k = rundMal(tk)?.[0] ?? carryKind(t.act), hel = heltDjur(k), en = viktOf(k) * hel; let n = 1, over = 2; // n ryms, over prövas
  while (rymsTurMer(s, p, tk, { [k]: (over - 1) * en })) { n = over; over *= 2; }
  while (over - n > 1) { const m = Math.floor((n + over) / 2); if (rymsTurMer(s, p, tk, { [k]: (m - 1) * en })) n = m; else over = m; }
  return { k, n: n * hel };
}
// hur mycket p kan bära i de fria händerna, i vikt (för texterna och testerna)
export const bordPlats = (s: State, p: Person) => handPlatser(s, p).reduce((a, x) => a + x.kap, 0);
// vad som finns på varje plats: redskapet i den eller de händer det tar (höger först), eller i bältet när p bär, bördan i
// de fria händerna (eller i korgen), och plaggen p har på sig på kroppens platser
export function utrustning(s: State, p: Person, bar: boolean): Record<Plats, { ting?: Ting; borda?: true }> {
  const r = Object.fromEntries(PLATS_LIST.map(k => [k, {}])) as Record<Plats, { ting?: Ting; borda?: true }>;
  let h = iHanden(s, p);
  const krokar: Ting[] = [];
  const vid = h && bar ? hangerVid(s, p, h) : undefined;
  if (vid === 'balte') { krokar.push(h!.ting); h = undefined; }
  else if (vid === 'axel') { r.axel.ting = h!.ting; h = undefined; }
  krokar.push(...iKroken(s, p));
  if (krokar[0]) r.krok.ting = krokar[0];
  if (krokar[1]) r.krok2.ting = krokar[1];
  if (h) { r.hoger.ting = h.ting; if (h.hander === 2) r.vanster.ting = h.ting; }
  if (bar) {
    if (!h) { r.hoger.borda = true; r.vanster.borda = true; }
    else { if (SAKER[h.ting.k]?.rymmer) r.hoger.borda = true; if (h.hander === 1) r.vanster.borda = true; }
    if (ryggsack(s, p)) r.rygg.borda = true;
  }
  for (const t of paSig(s, p)) for (const pl of kladPlatser(t.k)) r[pl as Plats].ting = t;
  return r;
}

// vad av bördan som ligger i varje hand, och hur mycket (i vikt), som fliken, figuren i Utrustning och kartan visar
// (steg 6.1.2): fördelningen i händerna (fordela, steg 6.1.8). Ryms bördan inte (fler slag än händer) läggs resten i höger
export type IHanden = Partial<Record<'hoger' | 'vanster' | 'rygg', { k: string; v: number }>>;
export function bordaIHander(s: State, p: Person, t: Task | undefined, u: ReturnType<typeof utrustning>): IHanden {
  const r: IHanden = {};
  if (!t || (!u.hoger.borda && !u.vanster.borda && !u.rygg.borda)) return r;
  // det som ligger gömt bland en annan sak (fältet i, giftsvampen bland svampen) syns som den: ingen vet att det är där
  const b: Record<string, number> = {}; for (const [k, v] of Object.entries(bordSlag(t))) { const syns = SAKER[k]?.i ?? k; b[syns] = (b[syns] ?? 0) + v; }
  const pl = handPlatser(s, p), f = fordela(pl, b);
  if (!Object.keys(b).length || !pl.length) return r;
  const sum = (x: [string, number][]) => x.reduce((a, y) => a + y[1], 0);
  if (f) { pl.forEach((x, i) => { if (f[i].length) r[x.hand] = { k: [...f[i]].sort((a, c) => c[1] - a[1])[0][0], v: sum(f[i]) }; }); return r; }
  const slag = Object.entries(b).sort((x, y) => y[1] - x[1]);
  if (pl.length > 1 && slag.length === 1) { r[pl[0].hand] = { k: slag[0][0], v: slag[0][1] / 2 }; r[pl[1].hand] = { k: slag[0][0], v: slag[0][1] / 2 }; }
  else if (pl.length > 1) { r[pl[1].hand] = { k: slag[1][0], v: slag[1][1] }; r[pl[0].hand] = { k: slag[0][0], v: sum(slag) - slag[1][1] }; }
  else r[pl[0].hand] = { k: slag[0][0], v: sum(slag) };
  return r;
}

// ---------- kläderna (steg 2.3.2) ----------
// plaggen p har på sig
export const paSig = (s: State, p: Person) => allaTing(s).filter(t => t.bar === p.id && !!SAKER[t.k]?.klad); // bara plaggen: en protes bärs också (protes.ts) men är inget plagg (krasch i by 64353, steg 9.9.3)
// p har ett bälte på sig (där reservvapnet hänger i strid, steg 3.7.7)
export const harBalte = (s: State, p: Person) => allaTing(s).some(t => t.bar === p.id && SAKER[t.k]?.klad?.krok);
// vad plaggen väger, i vikt
export const paSigVikt = (s: State, p: Person) => { let v = 0; for (const t of allaTing(s)) if (t.bar === p.id) v += viktOf(t.k); return v; };
// hur stor del av kylan plagget t (av slaget k) tar bort: ett finare plagg värmer lite mer (kvalitet.ts)
// Ett svalt plagg (värmen under noll, steg 12.1.34) ger lika mycket mer kyla och mindre hetta
export const kladSkydd = (k: string, t?: { q?: number }) => Math.max(-UTRUSTNING.maxVarme, Math.min(UTRUSTNING.maxVarme, (SAKER[k]?.klad?.varme ?? 0) * kvEffekt(t)));
// plaggets värme i ord (steg 12.1.260): ett varmt plagg "Värmer 20 %", ett svalt "Svalkar 15 %", i sakens och personens ruta
export const varmeText = (v: number) => `${v < 0 ? 'Svalkar' : 'Värmer'} ${Math.round(Math.abs(v) * 100)} %`;
// hur mycket kläderna skyddar mot kylan (0 = inget, 1 = helt, under noll när de svala plaggen kyler mer än de varma värmer):
// varje plagg tar bort sin del av det som är kvar
export function kladVarme(s: State, p: Person) {
  let kvar = 1;
  for (const t of allaTing(s)) if (t.bar === p.id) kvar *= 1 - kladSkydd(t.k, t);
  return 1 - kvar;
}
// hur väl p syns mindre i snön (steg 10.7.22, 0 till 1): det yttre plaggets och huvudbonadens dolj (KLADMATERIAL), vägda med
// doljYttre och doljHuvud. Bara när snö ligger på marken; på bar mark döljer inget
export function doljISno(s: State, p: Person) {
  if (snoPaMarken(s) <= 0) return 0;
  let v = 0;
  for (const t of allaTing(s)) if (t.bar === p.id) { const k = SAKER[t.k]?.klad; if (k?.dolj) v += k.dolj * (k.plats === 'yttre' ? UTRUSTNING.doljYttre : k.plats === 'huvud' ? UTRUSTNING.doljHuvud : 0); }
  return Math.min(1, v);
}
// i vilken ordning p tar ett plagg: sitt eget, byns, ett lånat. Inom det: bäst skick, och sedan det första bland tingen
const rang = (p: Person, t: Ting) => t.agare === p.id ? 0 : t.agare === BYN ? 1 : 2;
// plagget tillhör byn och följer ett ämbete (fältet ambete i PLAGG, steg 16.3.512)
const arAmbete = (k: string) => !!SAKER[k]?.klad?.ambete;
// vem plagget passar (fältet for i PLAGG, steg 16.3.155): en rad per sort, och utan fältet passar plagget alla. Prästens
// dräkt och masken prästen, tecknet den som tror, barnkläderna barnen och de vuxnas rock och byxor de som vuxit ur dem (steg 13.2.4),
// manteln den som leder byn (steg 16.3.512)
export const PASSAR: Record<PlaggFor, (s: State, p: Person) => boolean> = {
  prast: (s, p) => arPrast(s, p),
  tro: (_s, p) => p.tro !== undefined,
  barn: (s, p) => ageOf(p, s.now) < ALDER.barnklad,
  vuxen: (s, p) => ageOf(p, s.now) >= ALDER.barnklad,
  ledare: (s, p) => s.styre?.ledare === p.id,
};
export const kladFor = (s: State, p: Person, k: string) => { const f = SAKER[k]?.klad?.for; return !f || PASSAR[f](s, p); };
// platserna på kroppen som plagget täcker (barnkläderna både kroppen och benen, steg 13.2.4)
export const kladPlatser = (k: string) => { const d = SAKER[k]!.klad!; return d.ocksa ? [d.plats, ...d.ocksa] : [d.plats]; };
// plagget av det heliga djurets skinn (steg 10.3.15): den som följer budet bär det inte, utom när kylan är en fara
const kladArt = (k: string) => { const m = kladAv(k)?.mat; return m ? SAK_ART[KLADMATERIAL[m].sak] : undefined; };
// poängen för att ha plagget k på sig (steg 12.1.149, vikterna i KLADER): värmen gånger hur kallt det är, skyddet i striden,
// finheten och att det klär en del som annars vore naken (NAKEN_PLATS). t = tinget om hen redan har det på sig
// utan = plaggen som tas av för det här (bytet i stepKlader, steg 13.2.5): de räknas inte när det frågas om man blir naken
export function plaggPoang(s: State, p: Person, k: string, t: Ting | undefined, temp = temperature(s), utan: Ting[] = []) {
  const r = kladAv(k), pl = SAKER[k]?.klad?.plats, delar = pl ? kladPlatser(k).map(q => NAKEN_PLATS[q]).filter(d => d !== undefined) : [];
  const skydd = kladSkyddStrid(k), sk = skydd ? Object.values(skydd.tar).reduce((a, b) => a + (b ?? 0), 0) : 0;
  const naken = delar.some(del => !paSig(s, p).some(q => q !== t && !utan.includes(q) && kladPlatser(q.k).some(x => NAKEN_PLATS[x] === del)));
  // det plagget bär åt en, och rollen eller synen det är till för (steg 12.1.191)
  const kd = SAKER[k]?.klad, bar = KLADER.valBar * ((kd?.krok ?? 0) + (kd?.axel ?? 0)) + KLADER.valRygg * (kd?.rygg ?? 0)
    + (kd?.sele ? (spadbarnAv(s, p).length ? KLADER.valSele : -KLADER.valSele) : 0) // bärselen till modern med ett spädbarn (steg 13.2.3)
    + (kd?.snoTar ? KLADER.valSno * kd.snoTar * (snoPaMarken(s) > 0 ? snoPaMarken(s) : -1) : 0); // snöskorna i snön, inte på bar mark (steg 13.2.5)
  const roll = kd?.roll?.length && kladFor(s, p, k) ? KLADER.valRoll : 0, pynt = pl === 'smycke' ? KLADER.valPynt : 0;
  return KLADER.valVarme * kladSkydd(k, t) * (KLADER.valIdeal - temp) / KLADER.valSpann + KLADER.valSkydd * sk + KLADER.valFin * (r ? KLADMATERIAL[r.mat].finhet : 0) + (naken ? KLADER.valNaken : 0) + bar + roll + pynt;
}
// den som vuxit ur ett plagg ger det till det yngsta syskonet som det passar och som saknar ett, annars till byn (steg 13.2.4)
function vuxitUr(s: State, p: Person, k: string) {
  const syskon = living(s).filter(c => c !== p && c.mother !== undefined && c.mother === p.mother && kladFor(s, c, k) && !paSig(s, c).some(t => kladAv(t.k)?.plagg === kladAv(k)?.plagg));
  syskon.sort((a, b) => ageOf(a, s.now) - ageOf(b, s.now));
  return syskon[0]?.id ?? BYN;
}
// varje timme: den som saknar ett plagg på en plats tar på sig ett som är fritt (ingen har det på sig, i handen eller i
// bördan), och som hen får ta
export function stepKlader(s: State) {
  if (!tingOf(s).some(t => SAKER[t.k]?.klad)) return;
  const temp = temperature(s), kyla = farorNu(s).kyla;
  const ambeten = tingOf(s).filter(t => arAmbete(t.k)); // ämbetenas plagg, i tingens ordning
  // plaggen per slag, i tingens ordning, en gång per timme (om de är fria frågas när de väljs: det någon tar av sig blir fritt)
  const avSlag = new Map<string, Ting[]>();
  for (const t of tingOf(s)) if (SAKER[t.k]?.klad) { let l = avSlag.get(t.k); if (!l) avSlag.set(t.k, l = []); l.push(t); }
  for (const p of living(s)) {
    // ämbetets plagg (fältet ambete, steg 16.3.512; ledarens mantel, steg 8.3.14): det tillhör byn och följer ämbetet. Den som har
    // ämbetet (den plagget passar) byter till det; den som inte längre har det tappar det
    for (const m of ambeten) if (m.bar === p.id && !kladFor(s, p, m.k)) m.bar = undefined;
    // ... utom när hen redan har ett ämbetsplagg där, eller en rustning (arRustning i klader.ts, steg 16.3.147): den tas inte av
    for (const m of ambeten) {
      if (m.bar !== undefined || m.hos !== undefined || m.lass !== undefined || m.halv || m.helig !== undefined || !tingNas(s, m) || !kladFor(s, p, m.k)) continue;
      const dar = paSig(s, p).filter(t => kladPlatser(t.k).some(q => kladPlatser(m.k).includes(q)));
      if (dar.some(t => arAmbete(t.k) || arRustning(t.k))) continue;
      for (const t of dar) t.bar = undefined;
      m.bar = p.id; m.x = m.y = m.vid = undefined;
    }
    // klädseln efter värmen (steg 12.1.149): det plagg som har lägst poäng under −valByte tas av, ett i taget, så att de varmaste
    // åker av först när det blir varmt och de svala först när det blir kallt
    { let av: Ting | undefined, ap = -KLADER.valByte;
      for (const t of paSig(s, p)) { if (arAmbete(t.k)) continue; const v = plaggPoang(s, p, t.k, t, temp); if (v < ap) { av = t; ap = v; } }
      if (av) { av.bar = undefined; count(s, SAKER[av.k]!.klad!.varme > 0 ? 'plaggAvVarme' : 'plaggAvKyla'); } }
    for (const t of paSig(s, p)) if (heligtAvstar(s, p, kladArt(t.k), kyla)) { t.bar = undefined; count(s, 'heligtPlaggAv'); } // plagget tas av och ligger kvar
    // det som inte passar tas av: barnet som fyllt 10 lämnar barnkläderna åt ett yngre syskon eller byn (steg 13.2.4)
    for (const t of paSig(s, p)) if (!kladFor(s, p, t.k)) { t.bar = undefined; if (t.agare === p.id) t.agare = vuxitUr(s, p, t.k); }
    // platserna och plagget som sitter där
    const har = new Map<string, Ting>();
    for (const t of paSig(s, p)) for (const q of kladPlatser(t.k)) har.set(q, t);
    const under = (k: string) => [...new Set(kladPlatser(k).map(q => har.get(q)).filter((t): t is Ting => !!t))];
    // de slag som finns fria och är värda att ta på, det med högst poäng först (steg 13.2.2): stövlarna före skorna, den
    // varmare rocken före den kallare, i stället för i registrets ordning. Sitter något på platsen byts det bara mot ett
    // plagg med högre poäng än det som sitter där (snöskorna i snön, skorna när snön är borta, steg 13.2.5)
    const slag: { k: string; v: number }[] = [];
    for (const k of KLAD_SLAG) {
      if (!avSlag.has(k) || arAmbete(k) || !kladFor(s, p, k) || heligtAvstar(s, p, kladArt(k), kyla)) continue;
      const nu = under(k);
      if (nu.some(t => t.k === k || arAmbete(t.k))) continue;
      const v = plaggPoang(s, p, k, undefined, temp, nu) - nu.reduce((a, t) => a + plaggPoang(s, p, t.k, t, temp), 0);
      if (v > KLADER.valByte) slag.push({ k, v }); // klädseln efter värmen (steg 12.1.149)
    }
    slag.sort((a, b) => b.v - a.v);
    const bytt = new Set<string>();
    for (const { k } of slag) {
      const pls = kladPlatser(k);
      if (pls.some(q => bytt.has(q))) continue;
      let best: Ting | undefined;
      for (const t of avSlag.get(k) ?? []) {
        if (t.bar !== undefined || t.hos !== undefined || t.lass !== undefined || t.halv || t.helig !== undefined || !tingNas(s, t) || !lends(s, t.agare, p)) continue; // det heliga tinget bärs inte (steg 10.3.20)
        if (!best || rang(p, t) < rang(p, best) || (rang(p, t) === rang(p, best) && t.c > best.c)) best = t;
      }
      if (!best) continue;
      for (const t of under(k)) { t.bar = undefined; for (const q of kladPlatser(t.k)) har.delete(q); } // det som satt där tas av och ligger kvar
      best.bar = p.id; best.x = best.y = best.vid = undefined;
      heligtBrutet(s, p, kladArt(k)); // i kylan bär hen det heliga djurets skinn och bryter budet
      for (const q of pls) { har.set(q, best); bytt.add(q); }
    }
  }
}

// de plagg som ligger fritt och som p får ta och som är varmare än det hen har på sig på samma plats (värmen, varme.ts): det
// varmaste per plats, och det hen har på sig där (nu). Kylan räknas bara för ett plagg av ett heligt djurs skinn (steg 15.1.182)
export function varmarePlagg(s: State, p: Person): { t: Ting; nu?: Ting }[] {
  const pa = paSig(s, p), ut = new Map<string, { t: Ting; nu?: Ting }>();
  for (const t of tingOf(s)) {
    const pl = SAKER[t.k]?.klad?.plats;
    if (!pl || t.x === undefined || t.bar !== undefined || t.hos !== undefined || t.lass !== undefined || t.halv || t.helig !== undefined || arAmbete(t.k) || !kladFor(s, p, t.k) || !tingNas(s, t) || heligtFor(s, p, kladArt(t.k)) && !farorNu(s).kyla || !lends(s, t.agare, p)) continue;
    const nu = pa.find(q => SAKER[q.k]!.klad!.plats === pl), b = ut.get(pl);
    if (kladSkydd(t.k, t) > (nu ? kladSkydd(nu.k, nu) : 0) && (!b || kladSkydd(t.k, t) > kladSkydd(b.t.k, b.t))) ut.set(pl, { t, nu });
  }
  return [...ut.values()];
}
// p tar på sig plagget och tar av det hen hade på samma plats
export function klaPaKlar(s: State, p: Person, tk: Task) {
  const q = (s.ting ?? []).find(o => o.id === tk.ref), pl = q && SAKER[q.k]?.klad?.plats;
  if (!q || !pl || q.bar !== undefined || q.hos !== undefined || q.lass !== undefined || !tingNas(s, q)) return;
  for (const t of paSig(s, p)) if (kladPlatser(t.k).some(x => kladPlatser(q.k).includes(x))) t.bar = undefined;
  q.bar = p.id; q.x = q.y = q.vid = undefined; count(s, 'klaPaVarmt');
}
// p tar av sig det varma plagget för att svalka sig (SVALKA i varme.ts, steg 13.8.1); det ligger kvar som när kläderna byts
export function klaAvKlar(s: State, p: Person, tk: Task) {
  const q = (s.ting ?? []).find(o => o.id === tk.ref);
  if (!q || q.bar !== p.id) return;
  q.bar = undefined; count(s, 'klaAvVarmt');
}
// byta om inför strid (steg 8.7.8): när larmet går hämtar var och en den bästa rustningen hen har tillgång till, en i taget, så
// länge den skyddar mer än det hen har på sig där. Vad som är en rustning avgör arRustning (klader.ts, steg 16.3.147): läder-
// rustningen och hjälmen, järnhjälmen och ringbrynjan. Hen får ta sin egen, familjens och byns, och den som ägaren lånar ut (lends),
// som när kläderna väljs i vardagen (steg 16.3.500), men inte den som någon annan redan är på väg till (upptagen). Ägaren går
// först: en rustning som ägaren har nytta av vid larmet och själv kan hämta tar ingen annan (behoverSjalv; Byta om inför strid i
// fliken Människan). Vid en överraskning hinner man inte
// den som kan hämta en rustning nu: väntar en strid (har hört ett sådant larm, strid i LARM_VAD), är i byn och på fri fot, kan gå och har inte striden inpå sig
const kanRusta = (s: State, p: Person) => {
  if (!paKartan(p) || p.fange || !kanGa(p) || p.task?.act === 'strid') return false;
  const t0 = Math.max(-Infinity, ...Object.values(p.larm ?? {}).map(l => l && LARM_VAD[l.vad]?.strid ? l.t : -Infinity)); // det senaste larmet om en strid (steg 16.3.666)
  return s.now - t0 <= HOUR && !rovarFlockar(s).some(f => f && Math.hypot(f.x - p.x, f.y - p.y) < 6);
};
// så mycket mer rustningen k skyddar än det p har på sig på samma platser
const rustVinst = (s: State, p: Person, k: string) => skyddSumma(k) - paSig(s, p).filter(q => kladPlatser(q.k).some(x => kladPlatser(k).includes(x))).reduce((a, q) => a + skyddSumma(q.k), 0);
// ägaren g ska själv ha rustningen k: hen är vaken, kan hämta den och skyddas bättre av den än av det hen har på sig
const behoverSjalv = (s: State, g: Person | undefined, k: string) => !!g && vaken(g) && kanRusta(s, g) && kladFor(s, g, k) && rustVinst(s, g, k) > 1e-9;
export function rustaVal(s: State, p: Person) {
  if (!kanRusta(s, p)) return undefined;
  let t: Ting | undefined, bast = 0, nara = Infinity;
  for (const q of s.ting ?? []) {
    if (q.x === undefined || q.helig !== undefined || q.bar !== undefined || q.hos !== undefined || q.lass !== undefined || q.halv || !arRustning(q.k) || !kladFor(s, p, q.k) || !tingNas(s, q)) continue;
    if (!lends(s, q.agare, p) || upptagen(s, p, 'rusta', q.id) || q.agare !== p.id && behoverSjalv(s, byId(s, q.agare), q.k)) continue;
    const v = rustVinst(s, p, q.k), d = Math.hypot(q.x + 0.5 - p.x, q.y! + 0.5 - p.y);
    if (v > bast + 1e-9 || (v > 0 && Math.abs(v - bast) <= 1e-9 && d < nara)) { t = q; bast = v; nara = d; }
  }
  return t ? { spot: { x: t.x! + 0.5, y: t.y! + 0.5 }, ref: t.id, why: `Hämtar ${t.agare === p.id ? 'sin' : t.agare === BYN ? 'byns' : 'en lånad'} rustning inför striden` } : undefined;
}
// p tar på sig rustningen och tar av det hen hade på samma plats, som när ett plagg tas på (klaPaKlar)
export function rustaKlar(s: State, p: Person, t: Task) {
  const q = (s.ting ?? []).find(o => o.id === t.ref);
  if (!q || q.bar !== undefined || q.hos !== undefined || q.lass !== undefined || !tingNas(s, q)) return;
  for (const o of paSig(s, p)) if (kladPlatser(o.k).some(x => kladPlatser(q.k).includes(x))) o.bar = undefined;
  q.bar = p.id; q.x = q.y = q.vid = undefined; count(s, 'rustad');
}
