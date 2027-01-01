// Ur den långa kodkartan (steg 16.1.47):
// Balanstalen för fångst och insamling (viltets skygghet, nött mark, fiske, flinta, svamp och gift) står i blocket
// `FANGST` överst i filen; fiskeredskapens napp och hall (`napp`, `hall`) står i raderna för fiske i handlingar.ts
import { tal } from './ord';
import { TIMMINNEN, binIn, binUt } from './timminne';
import { Avst, bynsAvstand, bynsMitt, utanforByn } from './omrade';
import { upplev } from './uppvaxt';
import { PLATS, rektAvstand } from './plats';
import { count, forstaGang, franMitt, gjort, stat, log } from './folk';
import { brusLangs, getMap, hash, perKarta } from './karta';
import { Markslag, groundOf, markslag, startGround, tileOf } from './mark';
import { clamp, clampI, hash3, pickNarmaste, rnd } from './slump';
import { kn, learnK, useK } from './kunskap';
import { ageIndex } from './tid';
import { underBuffert } from './forradsmal';
import { LAGER, addTo, amountOf, foodOf } from './lager';
import { DAY, H, HOUR, OX, OY, Person, State, T, W, egen, inMap, mapKey, tvaDelar, visning, fragMinne } from './typer';
import { FOREST, Ground, HIGH, VAG, isSoil } from './vag';
import { ACTS, RedskapDef, SNABBARE } from './handlingar';
import { balans } from './balans';
import { BARBUSKE, BUSKE, BUSKTAL, barKrok, busksort } from './buskar';
import { djupOf, iVattnetNu, sjoRakna, sjoarna, strandAv, vattenNu } from './sjo';
import { smakGift } from './rykten';
import { tecken } from './religion';
import { insjukna } from './sjukdom';
import { NARA } from './nara';
import { vildboKrok } from './vildbo';
import type { Djur } from './djur';
import { gridOf } from './byggnad';
export { vildboKrok } from './vildbo';

// ---------- balanstal (regel 8) ----------
// Fångst och insamling: var viltet håller sig borta, hur fort platserna tömmas och växer tillbaka, fiske, flinta och svamp.
// Det som varje lager (bär, kaniner, abborre, svamp, flinta, rötter) ger står i raderna i FYND, platsernas storlek i PLATS
// (plats.ts) och fiskeredskapens träffsäkerhet i raderna för fiske i handlingar.ts. Avstånd är i rutor, om inget annat sägs
export const FANGST = balans('fangst', {
  // under torkan (steg 3.8.2, torka.ts): fisken samlas i vattnet som är kvar, så här mycket mer fisk per ruta när sjön sjunkit två rutor ...
  torkaFisk: 0.5,
  fiskStor: 150, fiskLiten: 0.3, // ... i en sjö med färre rutor än fiskStor växer fisken tillbaka långsammare, ned till fiskLiten ...
  torkaVilt: 0.5, torkaViltR: 12, // ... och kaninerna trivs så här mycket sämre torkaViltR rutor från vattnet (mindre närmare)
  // var det finns
  stenNara: 2, // så nära en sten finns flintan oftast
  jaktFaktor: 2.1, // kaninerna håller sig långt från byn (skyggIn), så en jakttur är lång; i gengäld ger platserna så mycket mer än förr
  lagerR: 1, // i byn växer inget: allt är redan hämtat och marken nött. Räknas från byns område (omrade.ts, steg 6.2.4), som växer med byn
  skyggIn: 6, // vilt skyr människor: inget vilt närmare byns område än så här ...
  skyggR: 8, // ... och helt fram först så här mycket längre bort
  vildIn: 2, vildR: 5, // de vilda grödorna växer inte närmare byns område än vildIn, och helt först vildR längre bort (steg 2.10.12)
  nottR: 2, nottMax: 0.8, nottDiv: 10, // nött mark skrämmer också: rutorna inom NottR runt en ruta räknas, och viltet minskar med antalet delat med Div, högst Max
  syn: 8, // byns närområde, som man i stort sett känner till från elden
  aterTom: 0.004, // ett uttag under detta räknas som orört när platsen växer tillbaka
  barFull: 1.35, // så mycket bär en buske ger innan den är tom (full i bärens rad i FYND); den växer tillbaka på lika lång tid. Tre gånger mer än förut (0,45) sedan v135 (Björn efter v134)
  // fiske
  forsokSek: 80, // ett fiskeförsök tar så här många sekunder (delat med SNABBARE)
  fiskRikMax: 1.3, // en plats räknas inte som rikare än så här vid napp
  hallSkill: 40, hallUthall: 100, // fisken sitter kvar: redskapets hall plus färdigheten delad med Skill plus uthålligheten delad med Uthall ...
  hallSmid: 0.05, // ... plus så här mycket gånger (smidigheten − 10) / 10 (steg 3.7.6)
  // flinta
  flintaAvstand: 30, // en flintplats ligger närmare lägret än så här ...
  flintaRik: 1, // ... och har mer än så här stor chans att hitta flinta (flintFactor)
  flintaUrval: 8, // den väljs bland så här många av de närmaste
  // svamp
  svampUttag: 0.5, // varje svamp som hittas tar så här mycket ur platsen
  kandSkill: 40, kandInt: 100, kandMax: 0.98, // chansen att känna igen den giftiga: kunskapen plus färdigheten delad med Skill plus intelligensen delad med Int, högst Max
  giftAndel: 4, giftMax: 0.6, // att äta giftig svamp ur förrådet: chansen är andelen gift av maten gånger Andel, högst Max
  giftSjukMin: 6, giftSjukSpann: 10, // förgiftningen varar Min till Min + Spann timmar
  giftHalsa: 0.25, // ... och tar så här mycket hälsa
  giftTanke: -0.3, giftTankeDygn: 0.5, // tanken efter förgiftningen och hur länge den varar (dygn)
  bolmortR: 20, // bolmörten växer inte längre än så här många rutor från byns område (utanforByn, steg 15.6.2)
  giftLar: 0.4, giftKand: 0.75, // hur mycket den förgiftade lär sig om svamp, och kunskapen över vilken hen kan skilja kantarellen från giftsvampen
});

// ---------- fynd: mat och saker finns på olika platser ----------
// Varje ruta har en egen rikedom av bär, rötter, vilt och fisk. Den som samlar, jagar eller fiskar tar ur platsen,
// och den växer långsamt tillbaka. Därför går invånarna vidare till nya platser när det tar slut nära byn.
export type Kind = 'samla' | 'jakt' | 'fiske';

// ---------- värmekartor: ett lager per sorts resurs ----------
// Varje lager har ett värde per ruta: hur mycket som finns där just nu. Det är sanningen; vad invånarna tror står i
// deras lärdomar (minne.ts). Två saker hålls isär: var det växer (marken gånger ett dolt mönster som sakta kryper
// över kartan) och hur mycket som finns kvar just nu (uttaget, som växer tillbaka efter årstiden).
// Ett nytt lager är en ny rad i FYND. Filtret på kartan, rutan i hörnet och sparningen följer med.
export type Grupp = 'vaxter' | 'djur' | 'sten';
// filtren på kartan: varje grupp visar alla sina lager samtidigt, ett i taget med egen färg
export const GRUPPER: Record<Grupp, { namn: string; ikon: string }> = {
  vaxter: { namn: 'Växter', ikon: 'bar' },
  djur: { namn: 'Djur', ikon: 'kanin' },
  sten: { namn: 'Sten', ikon: 'flinta' },
};
interface Uttag {
  full: number; // så mycket en full plats ger innan den är tom
  reach: number; // hur stort område ett uttag tömmer (vilt springer)
  regrow: number[]; // hur fort platsen växer tillbaka, del per timme och tidsålder (istid, vår, sommar, höst)
}
// Var på marken det växer: fläckar av slumpat brus som sakta byter form. Under tröskeln växer inget.
interface Monster {
  salt: number;
  skala: number; // fläckarnas storlek i rutor
  period: number; // dygn tills mönstret bytts ut (fläckar kryper, krymper, försvinner och dyker upp); 0 = står still
  troskel: number; // 0–1, högre = mindre och färre fläckar
  gles?: number; // del av rutorna i en fläck där det växer (svamp står utspridd)
}
interface FyndDef {
  namn: string;
  grupp: Grupp;
  ikon: string;
  farg: number; // färgen i filtret
  topp: number; // ungefär vad en mycket rik ruta har; full färg i filtret
  // vad en orörd ruta ger: m är mönstret (0–1) på rutan. Med mönstrets snitt i stället blir det vad marken
  // ser ut att kunna ge för den som inte varit där (skog, äng, vatten syns på håll, fläckarna gör det inte).
  bas(s: State, i: number, m: number): number;
  monster?: Monster;
  arstid?: number[]; // hur mycket som finns per tidsålder (istid, vår, sommar, höst), annars lika året om
  torka?: number; // så mycket finns under en torka (steg 3.8.2, torka.ts), annars som vanligt
  uttag?: Uttag;
  saker?: number; // så många hela saker har en full ruta (steg 9.2.53, sakerPaRutan i steg.ts): rikedomen delad med topp gånger det, nedåt
  vatten?: number; // lagret finns i vattnet; man står på stranden och når så många rutor ut
  ruta?: () => number; // fyndet ligger samlat på en enda ruta (vildboet): så många saker i timmen tas där (samlarens tur, steg 12.1.263)
  // den som samlar med den handlingens resurs (resurs i ACTS: 'samla') tar fyndet ur marken (steg 16.3.133): lagren för
  // handlingen (lagren och lagrenPa) byggs ur fältet
  samlas?: Kind;
  // fyndet räknas inte i platsens rikedom för den som samlar (lagren), men ligger på rutan som saker att plocka (lagrenPa):
  // svampen och honungen i vildbona
  utanRikedom?: true;
  vilt?: Djur['art']; // lagret visar var den vilda arten trivs (steg 16.3.517)
  regn?: true; // platsen fylls bara på när det regnar, mer ju mer det regnar, och vattnet i en översvämning lämnar det där det står (leran, steg 9.4.10)
}
const SVAMP_SEASON = [0, 0.15, 0.8, 1.5];
const SVAMP_UTTAG: Uttag = { full: 2.5, reach: 1, regrow: [1 / 1200, 1 / 450, 1 / 120, 1 / 120] };
const SVAMP_SAKER = 0.07; // svampar på en full ruta (steg 9.2.53)
const ORT_SAKER = 3; // knippen av en vild ört på en full ruta (steg 16.3.262): den växer i små fläckar, och där står den tätt
const land = (s: State, i: number) => isSoil(groundOf(s).tiles[i]);
// var de vilda djuren trivs (steg 16.3.517): hur troligt det är att arten dyker upp på rutan, 0 till 1, räknat med samma fråga som
// väljer artens plats. Den som äger arten (djur.ts, varg.ts) sätter sin fråga här, som setNarvaro, eftersom fynd.ts inte kan importera
// dem. I vattnet står inget landdjur, så där är värdet 0. Inget tas ur lagret när ett djur fälls: det sköter beståndet (viltSteg)
type ViltPlats = (s: State, i: number) => number;
const viltPlatser: Partial<Record<Djur['art'], ViltPlats>> = {};
export function setViltPlats(art: Djur['art'], fn: ViltPlats) { viltPlatser[art] = fn; }
const viltLager = (art: Djur['art']) => ({ vilt: art, grupp: 'djur' as const, topp: 1, bas: (s: State, i: number) => iVattnetNu(s, i) ? 0 : viltPlatser[art]?.(s, i) ?? 0 });
// hur väl varje slags mark passar lagret (gånger resten av värdet)
const BAR_PASSAR: Record<Markslag, number> = { skog: 0.8, ung: 1, buske: 1, hog: 1, kort: 0, bar: 0 };
const JAKT_PASSAR: Record<Markslag, number> = { skog: 0.85, ung: 0.9, buske: 1.25, hog: 1, // kaninerna trivs bäst i buskarna (steg 6.5.3)
  kort: 1, bar: 0.3 };
// kaninernas värde på rutan i: marken g, skygghet sky (0 nära folk, 1 långt bort) och mönstret m
const jaktBas = (g: Ground, sky: ArrayLike<number>, i: number, m: number) => isSoil(g.tiles[i]) ? JAKT_PASSAR[markslag(g, i)] * (0.15 + 1.3 * m) * FANGST.jaktFaktor * sky[i] : 0;
// ängen (steg 16.3.490): gräset, högt eller nedtrampat till kort. Det som växer där står kvar när någon kliver på rutan och är borta
// först när marken är bar. I en ny by är allt gräs högt, så fläckarna i mönstren är lika många som när växterna bara växte i högt gräs
const ANG = new Set<Markslag>(['hog', 'kort']);
// skogsbrynet: en ruta med gräs eller ungskog intill skogen (de fyra grannarna)
const BRYN = new Set<Markslag>(['ung', 'buske', 'hog', 'kort']);
const intillSkog = (g: Ground, i: number) => {
  const x = i % W;
  return (x > 0 && g.trees[i - 1] >= FOREST) || (x < W - 1 && g.trees[i + 1] >= FOREST) || (i >= W && g.trees[i - W] >= FOREST) || (i + W < W * H && g.trees[i + W] >= FOREST);
};
const ROTTER_PASSAR: Record<Markslag, number> = { skog: 0.5, ung: 0.5, buske: 0.5, hog: 0.5, kort: 0.4, bar: 0.1 };
// Ordningen bland lagren med uttag är ordningen i sparfilen: nya lager med uttag läggs sist.
const DEF = {
  // bären växer på bärbuskarna (steg 6.5.4, buskar.ts). Mönstret är var bären växer i dag: små täta snår i skog och högt gräs
  // som flyttar sig mycket långsamt. Där det ligger sås bärbuskar ut när byn grundas, och en buske som växer upp där blir en
  // bärbuske; en bärbuske ger mest där mönstret är starkt och minst BUSKTAL.barGolv. Inga bär i istiden.
  // Sedan steg 2.3.9 lite ovanligare än svampen, men de växer tillbaka fortare och kommer tidigare på våren
  bar: {
    namn: 'Bär', grupp: 'vaxter', ikon: 'bar', farg: 0x9a5cff, topp: 3, arstid: [0, 0.75, 1, 1.15], torka: 0.6,
    monster: { salt: 71, skala: 2.5, period: 70, troskel: 0.77 }, // hälften så många rutor som med 0,72 före steg 3.10.23.7
    bas(s, i, m) {
      if (!land(s, i)) return 0;
      const g = groundOf(s);
      return busksort(g, i)?.bar ? BAR_PASSAR[markslag(g, i)] * 4 * Math.max(m, BUSKTAL.barGolv) : 0;
    },
    uttag: { full: FANGST.barFull, reach: 1, regrow: [0, 1 / 120, 1 / 48, 1 / 60] }, saker: 0.07, samlas: 'samla',
  },
  // kaniner trivs bäst i gräs, högt eller lågt, men finns också i skogen. Glest över stora områden som vandrar
  jakt: {
    namn: 'Harar', grupp: 'djur', vilt: 'kanin', ikon: 'kanin', farg: 0xc89a60, topp: 1.4 * FANGST.jaktFaktor,
    monster: { salt: 73, skala: 7, period: 7, troskel: 0.25 },
    bas(s, i, m) { return jaktBas(groundOf(s), skyggOf(s), i, m); },
    uttag: { full: 6, reach: 3, regrow: [1 / 800, 1 / 480, 1 / 480, 1 / 600] },
  },
  // de andra vilda arterna (steg 16.3.517): raden säger bara hur lagret ser ut, och värdet är frågan i viltPlatser
  radjur: { ...viltLager('radjur'), namn: 'Rådjur', ikon: 'radjur', farg: 0xe0662e },
  vildsvin: { ...viltLager('vildsvin'), namn: 'Vildsvin', ikon: 'vildsvin', farg: 0x7a3f9a },
  fagel: { ...viltLager('fagel'), namn: 'Fåglar', ikon: 'fagel', farg: 0x3fbf8f },
  bjorn: { ...viltLager('bjorn'), namn: 'Björn', ikon: 'bjorn', farg: 0x8a2f2f },
  varg: { ...viltLager('varg'), namn: 'Vargar', ikon: 'varg', farg: 0x39424f },
  // fisken har sina favoritplatser i vattnet. Man fiskar från stranden och når ett par rutor ut
  fiske: {
    namn: 'Abborre', grupp: 'djur', ikon: 'abborre', farg: 0x2f7fd0, topp: 1.6, vatten: 2,
    monster: { salt: 79, skala: 3, period: 14, troskel: 0.3 },
    // under en torka samlas fisken i det vatten som är kvar (steg 3.8.2)
    bas: (s, i, m) => iVattnetNu(s, i) ? (0.5 + 1.4 * m) * (1 + FANGST.torkaFisk * (s.sjoTorr?.niva ?? 0) / 2) : 0,
    uttag: { full: 3, reach: 1, regrow: [1 / 300, 1 / 100, 1 / 100, 1 / 140] },
  },
  // kantarellen växer bara i skogen, utspridd över större områden som vandrar långsamt. Mest på hösten.
  // Sedan steg 2.3.9 på ungefär lika många ställen som bären hade förut (en tredjedel så många som innan)
  kantarell: {
    namn: 'Kantarell', grupp: 'vaxter', ikon: 'svamp', farg: 0xffd21f, topp: 0.8, arstid: SVAMP_SEASON, torka: 0.1,
    monster: { salt: 83, skala: 8, period: 28, troskel: 0.66, gles: 0.5 }, // hälften så många rutor som med 0,5 före steg 3.10.23.7
    bas: (s, i, m) => land(s, i) && groundOf(s).trees[i] >= FOREST ? 0.9 * m : 0,
    uttag: SVAMP_UTTAG, saker: SVAMP_SAKER, samlas: 'samla', utanRikedom: true,
  },
  // giftsvampen liknar kantarellen och växer bland den: den har egna områden som kan gå in i kantarellens. Den som inte känner
  // igen den får med den av misstag; den som gör det kan ta med den till ruset (svampPlock, steg 16.3.466)
  giftsvamp: {
    namn: 'Giftsvamp', grupp: 'vaxter', ikon: 'giftsvamp', farg: 0xff2d6f, topp: 0.8, arstid: SVAMP_SEASON, torka: 0.1,
    monster: { salt: 89, skala: 8, period: 28, troskel: 0.685, gles: 0.35 }, // som kantarellen, hälften så många rutor (0,55 före steg 3.10.23.7)
    bas: (s, i, m) => land(s, i) && groundOf(s).trees[i] >= FOREST ? 0.9 * m : 0,
    uttag: SVAMP_UTTAG, saker: SVAMP_SAKER, samlas: 'samla', utanRikedom: true,
  },
  // flinta vid stenarna, ibland i sanden vid stranden och sällan annars. Den växer sakta tillbaka och flyttar sig aldrig
  flinta: {
    namn: 'Flinta', grupp: 'sten', ikon: 'flinta', farg: 0xe8eef2, topp: 4,
    bas: (s, i) => getMap(s.seed).tiles[i] === T.Vatten ? 0 : stoneDist(s.seed)[i] <= FANGST.stenNara ? 4 : getMap(s.seed).tiles[i] === T.Sand ? 1.5 : 0.4,
    uttag: { full: 2, reach: 1, regrow: [1 / 500, 1 / 300, 1 / 300, 1 / 300] },
  },
  // rötter finns glest på jorden, sedan steg 3.10.23.7 på hälften så många rutor som förut. De ger minst, men finns kvar i istiden när bär och svamp är borta
  rotter: {
    namn: 'Rötter', grupp: 'vaxter', ikon: 'rotter', farg: 0xf2d9a0, topp: 0.5, arstid: [0.6, 1, 0.8, 1], torka: 0.6,
    monster: { salt: 97, skala: 3, period: 84, troskel: 0.5, gles: 0.25 }, // hälften så många rutor som utan tröskel före steg 3.10.23.7
    bas(s, i, m) {
      if (!land(s, i)) return 0;
      return ROTTER_PASSAR[markslag(groundOf(s), i)] * m;
    },
    uttag: { full: 0.35, reach: 1, regrow: [1 / 600, 1 / 180, 1 / 180, 1 / 240] }, saker: 0.07, samlas: 'samla',
  },
  // de vilda grödorna (steg 2.10.2, odling.ts): vild rova (åkerkål) i fläckar på ängarna (högt och kort gräs) och vilda ärter i
  // skogsbrynet (gräs eller ungskog intill skogen). Inget i istiden; de växer under sommaren och mognar på hösten. Den som samlar
  // där tar med sig frön till sin egen gröda (VILDA i odling.ts). De växer inte nära byn eller där folk går och nöter marken
  // (steg 2.10.12, orortOf). Den vilda rovan har vildkornets plats och mönster (steg 3.10.23.8; lagret hette vildkorn förut och
  // har samma plats i sparfilen)
  vildrova: {
    namn: 'Vild rova', grupp: 'vaxter', ikon: 'vildrova', farg: 0xe8c040, topp: 1, arstid: [0, 0.3, 0.9, 1.2], torka: 0.6,
    monster: { salt: 101, skala: 4, period: 56, troskel: 0.59 }, // en fjärdedel färre rutor (0,55 före steg 3.10.23.7)
    bas: (s, i, m) => land(s, i) && ANG.has(markslag(groundOf(s), i)) ? m * orortOf(s)[i] : 0,
    uttag: { full: 1, reach: 1, regrow: [0, 1 / 240, 1 / 96, 1 / 120] },
  },
  arter: {
    namn: 'Vilda ärter', grupp: 'vaxter', ikon: 'vildarter', farg: 0x6fcf4f, topp: 1, arstid: [0, 0.3, 1, 1.1], torka: 0.6,
    monster: { salt: 103, skala: 3, period: 56, troskel: 0.595 }, // en fjärdedel färre rutor (0,55 före steg 3.10.23.7)
    bas: (s, i, m) => land(s, i) && BRYN.has(markslag(groundOf(s), i)) && intillSkog(groundOf(s), i) ? m * orortOf(s)[i] : 0,
    uttag: { full: 1, reach: 1, regrow: [0, 1 / 240, 1 / 96, 1 / 120] },
  },
  // leran (steg 9.4.10, Arbetsstationer och möbler: Leran och lerkrukan): rikast i stranden närmast vattnet, mindre i sanden och
  // jorden längre upp, inte alls i skogen och i berget. Den fylls på när det regnar (regrow gånger nederbörden) och där en
  // översvämning stått (growFynd). Inget mönster: leran ligger där marken är
  lera: {
    namn: 'Lera', grupp: 'sten', ikon: 'lera', farg: 0x9a6a4a, topp: 3,
    bas: (s, i) => { const t = getMap(s.seed).tiles[i], d = djupOf(s.seed).land[i]; if (t === T.Vatten || t === T.Sten || groundOf(s).trees[i] >= FOREST) return 0; return t === T.Sand ? (d <= 1 ? 3 : 1) : d <= 2 ? 0.6 : 0.1; },
    uttag: { full: 3, reach: 0, regrow: [1 / 24, 1 / 12, 1 / 12, 1 / 12] }, regn: true,
  },
  // vildlöken (steg 9.6.20, odling.ts): växer vid stranden och på ängarna som de andra vilda växterna, och plockas när man samlar
  // röllekan (steg 9.7.15): växer vild på ängarna och i skogsbrynet under sommarhalvåret, och plockas när man samlar där
  rolleka: {
    namn: 'Rölleka', grupp: 'vaxter', ikon: 'rolleka', farg: 0xdad0bb, topp: 1, arstid: [0, 0.8, 1.2, 0.4], torka: 0.6,
    monster: { salt: 113, skala: 3, period: 56, troskel: 0.66 },
    bas: (s, i, m) => land(s, i) && ANG.has(markslag(groundOf(s), i)) ? m * orortOf(s)[i] : 0,
    uttag: { full: 1, reach: 0, regrow: [0, 1 / 200, 1 / 120, 1 / 300] }, saker: ORT_SAKER,
  },
  // måran (steg 13.3.2, farg.ts): växer på ängarna, och rötterna grävs upp när man samlar där och byn vill ha dem till färgbadet
  mara: {
    namn: 'Måra', grupp: 'vaxter', ikon: 'mara', farg: 0xa14808, topp: 1, arstid: [0, 0.8, 1.2, 0.6], torka: 0.6,
    monster: { salt: 121, skala: 3, period: 56, troskel: 0.7 },
    bas: (s, i, m) => land(s, i) && ANG.has(markslag(groundOf(s), i)) ? m * orortOf(s)[i] : 0,
    uttag: { full: 1, reach: 0, regrow: [0, 1 / 200, 1 / 120, 1 / 300] }, saker: ORT_SAKER,
  },
  // ängsblommorna (steg 10.7.3): växer på gräsmark på våren och sommaren och växer igen fort; plockas när man samlar där och byn
  // vill ha blommor till krukorna
  blomma: {
    namn: 'Ängsblommor', grupp: 'vaxter', ikon: 'blomma', farg: 0xd8b25f, topp: 1, arstid: [0, 1.2, 1, 0], torka: 0.6,
    monster: { salt: 117, skala: 3, period: 56, troskel: 0.62 },
    bas: (s, i, m) => land(s, i) && ANG.has(markslag(groundOf(s), i)) ? m * orortOf(s)[i] : 0,
    uttag: { full: 1, reach: 0, regrow: [0, 1 / 48, 1 / 48, 0] }, saker: ORT_SAKER,
  },
  // hasseln (steg 9.7.14, odling.ts): växer vilt i skogsbrynet, och nötterna mognar på hösten
  hassel: {
    namn: 'Hassel', grupp: 'vaxter', ikon: 'hassel', farg: 0x7d5b40, topp: 1, arstid: [0, 0, 0.3, 1.2], torka: 0.8,
    monster: { salt: 109, skala: 4, period: 84, troskel: 0.62 },
    bas: (s, i, m) => land(s, i) && BRYN.has(markslag(groundOf(s), i)) && intillSkog(groundOf(s), i) ? m * orortOf(s)[i] : 0,
    uttag: { full: 1, reach: 1, regrow: [0, 0, 1 / 300, 1 / 200] },
  },
  vildlok: {
    namn: 'Vildlök', grupp: 'vaxter', ikon: 'vildlok', farg: 0xb2921b, topp: 1, arstid: [0, 0.6, 1, 0.8], torka: 0.6,
    monster: { salt: 107, skala: 3, period: 56, troskel: 0.6 },
    bas: (s, i, m) => { if (!land(s, i)) return 0; const t = getMap(s.seed).tiles[i]; return (t === T.Sand && djupOf(s.seed).land[i] <= 2 || ANG.has(markslag(groundOf(s), i))) ? m * orortOf(s)[i] : 0; },
    uttag: { full: 1, reach: 1, regrow: [0, 1 / 240, 1 / 96, 1 / 120] },
  },
  // vildbina (steg 10.7.25): bon i skogen med honungskakor på sommaren och hösten, glest, och de växer igen långsamt
  honung: {
    namn: 'Vildbin', grupp: 'vaxter', ikon: 'honung', farg: 0xe8b830, topp: 1, arstid: [0, 0, 1, 1], torka: 0.6,
    monster: { salt: 127, skala: 6, period: 84, troskel: 0.7, gles: 0.3 },
    // honungen finns bara i ett bo: där lagret är så rikt att boet syns (BIN.boSyns), annars ingen alls (steg 10.10.15)
    bas: (s, i, m) => { const v = land(s, i) && groundOf(s).trees[i] >= FOREST ? m * orortOf(s)[i] : 0; return v >= vildboKrok.syns() ? v : 0; },
    uttag: { full: 1, reach: 1, regrow: [0, 0, 1 / 400, 1 / 400] },
    ruta: () => vildboKrok.tim(), samlas: 'samla', utanRikedom: true, // honungen i vildbona räknas som svampen (steg 10.10.15)
  },
  // torven (steg 12.1.3, torv.ts): på hela myren, och den tar aldrig slut
  torv: {
    namn: 'Torv', grupp: 'sten', ikon: 'torv', farg: 0x5e3c24, topp: 1,
    bas: (s, i) => paMyr(s, i) ? 1 : 0,
  },
  // myrmalmen (steg 12.1.2, malm.ts): i fläckar på myren, 4 i en full ruta, och en tömd ruta är full igen efter ungefär 30 dygn
  // (30 år i spelet); i istiden växer inget till. Står still och flyttar sig aldrig
  malm: {
    namn: 'Myrmalm', grupp: 'sten', ikon: 'malm', farg: 0xa14808, topp: 4,
    bas: (s, i) => myrMalm(s, i),
    uttag: { full: 4, reach: 0, regrow: [0, 1 / 240, 1 / 240, 1 / 240] },
  },
  // mossan (steg 12.1.6, mossa.ts): bara på myren, 4 i en full ruta, och en tömd ruta är full igen efter ungefär 60 dygn
  // (60 år i spelet); i istiden växer inget till
  mossa: {
    namn: 'Mossa', grupp: 'vaxter', ikon: 'mossa', farg: 0x6f8f3a, topp: 4,
    bas: (s, i) => paMyr(s, i) ? 4 : 0,
    uttag: { full: 4, reach: 0, regrow: [0, 1 / 480, 1 / 480, 1 / 480] },
  },
  // bolmörten (steg 15.6.2, syner.ts): ett ogräs på öppen mark nära husen, där marken är trampad och gödd, på sommaren och
  // hösten. Mönstret ger fläckarna, och den växer lika mycket överallt inom FANGST.bolmortR från byns område; den plockas på
  // samlarrundan när byn vill ha den
  bolmort: {
    namn: 'Bolmört', grupp: 'vaxter', ikon: 'bolmort', farg: 0x898b4c, topp: 1, arstid: [0, 0.2, 1, 0.8], torka: 0.6,
    monster: { salt: 137, skala: 3, period: 56, troskel: 0.6, gles: 0.4 },
    bas: (s, i, m) => land(s, i) && groundOf(s).trees[i] < FOREST && utanforByn(s, i % W, Math.floor(i / W)) <= FANGST.bolmortR ? m : 0,
    uttag: { full: 1, reach: 0, regrow: [0, 1 / 300, 1 / 120, 1 / 200] }, saker: ORT_SAKER,
  },
} satisfies Record<string, FyndDef>;
// bärbuskarna (buskar.ts): bär växer på rutan i dag där bärens mönster ligger, och bärbuskarna sås ut där när byn grundas
// (inte på bar jord, i lägret eller där något är byggt)
barKrok.vaxer = (s, i) => monsterOf(s, 'bar').m[i] > 0;
barKrok.saUt = (s, g) => {
  const m = monsterOf(s, 'bar').m;
  for (let i = 0; i < W * H; i++) if (m[i] > 0 && isSoil(g.tiles[i]) && !g.built?.[i] && g.trees[i] < VAG.ungskog && BAR_PASSAR[markslag(g, i)] > 0) g.buske![i] = BUSKE + BARBUSKE;
};
export type FyndId = keyof typeof DEF;
export const FYND: Record<FyndId, FyndDef> = DEF;
// hela saker på rutan i av det rikedomen v ger, räknad i saker: resten avgör om det ligger en sak till, räknat ur rutan och dygnet
// (n skiljer lagren åt), så att det i snitt finns lika mycket som rikedomen säger (sakerPaRutan i steg.ts, ortPaRutan i rundmal.ts)
export const helaSaker = (s: State, n: number, i: number, dag: number, v: number) => { const hel = Math.floor(v); return hel + (hash3(s.seed + n, i, dag) < v - hel ? 1 : 0); };
// fynden som ligger samlade på en enda ruta (vildboet): samlaren väger dem efter vad rutan ger per timme (steg 12.1.263)
export const SAMLADE_FYND = (Object.keys(FYND) as FyndId[]).filter(j => FYND[j].ruta);
export const FYND_IDS = Object.keys(FYND) as FyndId[];
export const UTTAG_IDS = FYND_IDS.filter(k => FYND[k].uttag);
// en handling kan ta ur flera lager: den som samlar tar både bär och rötter. Tabellerna byggs ur fälten samlas och utanRikedom
// på fyndens rader (steg 16.3.133), en gång (och igen om registret fått en rad), eftersom lagren frågas efter för varje ruta.
// Ett lager är sig självt, och en handling (Kind) är fynden den samlar: lagren de som räknas i rikedomen, lagrenPa också de som
// bara ligger på rutan som saker (svampen och honungen), i FYNDs ordning
export type Lager = FyndId | Kind;
let lagerMinne: { n: number; ur: Record<Lager, readonly FyndId[]>; pa: Record<Lager, readonly FyndId[]> } | undefined;
function lagerTabell() {
  if (lagerMinne?.n === FYND_IDS.length) return lagerMinne;
  const ur = {} as Record<Lager, readonly FyndId[]>, pa = {} as Record<Lager, readonly FyndId[]>;
  const samlasAv = (k: Lager) => FYND_IDS.filter(j => FYND[j].samlas === k);
  for (const k of [...FYND_IDS, ...FYND_IDS.map(j => FYND[j].samlas).filter((x): x is Kind => !!x)] as Lager[]) {
    const egen = (FYND_IDS as Lager[]).includes(k) ? [k as FyndId] : [], av = samlasAv(k);
    ur[k] = [...egen, ...av.filter(j => !FYND[j].utanRikedom)];
    pa[k] = [...ur[k], ...av.filter(j => FYND[j].utanRikedom)];
  }
  return lagerMinne = { n: FYND_IDS.length, ur, pa };
}
export const lagren = (k: Lager) => lagerTabell().ur[k];
// tabellerna byggs om efter en ändring i fälten samlas och utanRikedom under körningen (ett scenario som lägger en sak på rundan)
export const lagrenOm = () => { lagerMinne = undefined; };
// fynden som ligger på rutan som saker för den som samlar k (sakerPaRutan i steg.ts): de i lagren och de utanför rikedomen
export const lagrenPa = (k: Lager) => lagerTabell().pa[k];
const summa = (k: Lager, fn: (j: FyndId) => number) => { let v = 0; for (const j of lagren(k)) v += fn(j); return v; };
// ungefär vad en mycket rik ruta har, och hur fort platsen växer tillbaka (det snabbaste lagret)
export const toppOf = (k: Lager) => summa(k, j => FYND[j].topp);
export const regrowOf = (k: Lager, ai: number) => Math.max(...lagren(k).map(j => FYND[j].uttag?.regrow[ai] ?? 0));

// mönstret räknas om en gång per dygn (det kryper långsamt) och är detsamma i spelet och vid ikappräkning
const monstren = new WeakMap<State, { dag: number; v: Partial<Record<FyndId, { m: Float32Array; snitt: number }>> }>();
// var den vilda hasseln växer, oavsett årstid och hur mycket som plockats (bara för bilden: busken på kartan, steg 10.11.1)
export const hasselVaxer = (s: State, i: number) => FYND.hassel.bas(s, i, monsterOf(s, 'hassel').m[i]);
function monsterOf(s: State, k: FyndId) {
  const dag = Math.floor(s.now / DAY);
  let c = monstren.get(s);
  if (!c || c.dag !== dag) { c = { dag, v: {} }; monstren.set(s, c); }
  return c.v[k] ??= monsterDag(s.seed, k, dag);
}
// mönstret dygnet dag: bara ur fröet och dagen
function monsterDag(fro: number, k: FyndId, dag: number) {
  const mo = FYND[k].monster!, m = new Float32Array(W * H), seed = fro + mo.salt * 101;
  const t = mo.period ? dag / mo.period : 0, t0 = Math.floor(t), ft = t - t0, st = ft * ft * (3 - 2 * ft);
  const brusA = brusLangs(seed + t0 * 7919), brusB = brusLangs(seed + (t0 + 1) * 7919);
  let sum = 0;
  for (let i = 0; i < W * H; i++) {
    // två mönster tonas över i varandra medan de glider lite åt var sitt håll
    const gx = i % W - OX, gy = Math.floor(i / W) - OY, x = gx / mo.skala, y = gy / mo.skala; // läget på den gamla kartan (typer.ts)
    const a = brusA(x + ft * 0.6, y), b = brusB(x - (1 - ft) * 0.6, y);
    let v = Math.max(0, (a + (b - a) * st - mo.troskel) / (1 - mo.troskel));
    if (mo.gles !== undefined && hash(seed + 3, gx, gy) > mo.gles) v *= 0.15;
    m[i] = Math.min(1, v * 1.6);
    sum += m[i];
  }
  return { m, snitt: sum / (W * H) };
}
// i byns läger växer inget (FANGST.lagerR)
const iLagret = (s: State, i: number) => iLagretI(bynsAvstand(s), getMap(s.seed).tiles, i);
const iLagretI = (lager: Avst, tiles: Uint8Array, i: number) => tiles[i] !== T.Vatten && lager.at(i) < FANGST.lagerR;
// vilt skyr människor: ett stort område runt lägret, och marken där många går (stigar och nött mark).
// Räknas om en gång per dygn (av gränssnittet i en egen del, typer.ts).
const skygghet = tvaDelar<{ dag: number; v: Float32Array }>();
export const skyggOf = (s: State) => bortaOf(s, skygghet, FANGST.skyggIn, FANGST.skyggR);
// de vilda grödorna växer inte heller nära byn eller där folk går, men närmare än viltet (steg 2.10.12)
const orort = tvaDelar<{ dag: number; v: Float32Array }>();
export const orortOf = (s: State) => bortaOf(s, orort, FANGST.vildIn, FANGST.vildR);
// kartorna för dygnet räknas ur marken som den var när de först frågades, så de följer med överlämningen (steg 12.1.248)
for (const [namn, c2] of [['skygghet', skygghet], ['orort', orort]] as const) {
  TIMMINNEN[namn] = { ut: s => { const c = c2.sim.get(s); return c && { dag: c.dag, v: binUt(c.v) }; }, in: (s, v) => { const o = v as { dag: number; v: string }; c2.sim.set(s, { dag: o.dag, v: binIn(o.v, Float32Array) }); } };
}
// 0 närmare lägret än inne, 1 från inne + r, och mindre där marken runt omkring är nött
function bortaOf(s: State, c2: typeof skygghet, inne: number, r: number) {
  const dag = Math.floor(s.now / DAY);
  let c = c2.sim.get(s);
  if (c?.dag === dag) return c.v;
  if (visning.pa) { c = c2.bild.get(s); if (c?.dag === dag) return c.v; }
  const g = groundOf(s), v = new Float32Array(W * H), nott = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) nott[i] = isSoil(g.tiles[i]) && markslag(g, i) === 'bar' ? 1 : 0;
  const lager = bynsAvstand(s); // lägret ändras inte under slingan
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i0 = y * W + x, d = lager.minst(i0) > inne + r + 1e-3 ? 1 : clamp((lager.at(i0) - inne) / r, 0, 1); // långt från byn behöver avståndet inte räknas (steg 9.1.5)
    let n = 0;
    for (let dy = -FANGST.nottR; dy <= FANGST.nottR; dy++) for (let dx = -FANGST.nottR; dx <= FANGST.nottR; dx++) if (inMap(x + dx, y + dy)) n += nott[(y + dy) * W + x + dx];
    v[y * W + x] = d * d * (3 - 2 * d) * (1 - Math.min(FANGST.nottMax, n / FANGST.nottDiv));
  }
  egen(c2).set(s, { dag, v });
  return v;
}
// vad en orörd ruta ger nu (utan årstid och uttag)
// (i lägret 0: det frågar vaxerAt först, en gång för alla lagren)
function capUte(s: State, k: FyndId, i: number) {
  const f = FYND[k];
  return f.bas(s, i, f.monster ? monsterOf(s, k).m[i] : 1);
}
// vad rutan ser ut att kunna ge på håll: marken syns, men inte var fläckarna är
export function synsOf(s: State, k: Lager, i: number): number {
  if (iLagret(s, i)) return 0;
  let v = 0;
  for (const j of lagren(k)) { const f = FYND[j]; v += f.bas(s, i, f.monster ? monsterOf(s, j).snitt : 1) * sasong(s, j); }
  return v;
}
// synsOf för den som frågar om många rutor på en gång utan att något i byn ändras emellan (trorOm i minne.ts): lägret,
// årstiden och mönstrens snitt hämtas en gång. Samma tal som synsOf
export function synsFor(s: State, k: Lager): (i: number) => number {
  const ls = lagren(k), fs = ls.map(j => FYND[j]), n = ls.length, lager = bynsAvstand(s), tiles = getMap(s.seed).tiles;
  let sa: number[] | undefined, sn: number[] = [];
  return i => {
    if (iLagretI(lager, tiles, i)) return 0;
    if (!sa) { sn = fs.map((f, m) => f.monster ? monsterOf(s, ls[m]).snitt : 1); sa = ls.map(j => sasong(s, j)); }
    let v = 0;
    for (let m = 0; m < n; m++) v += fs[m].bas(s, i, sn[m]) * sa[m];
    return v;
  };
}
const sasong = (s: State, k: FyndId) => (FYND[k].arstid?.[ageIndex(s)] ?? 1) * (s.sjoTorr?.pa ? FYND[k].torka ?? 1 : 1);
// hur rik rutan är mot den rikaste orörda rutan just nu, 0 till 1 (steg 16.3.262): richness delad med toppen i den här årstiden (och
// torkan), så att den som söker efter något som växer glest på våren går dit det finns mest av det. 0 när det inte växer alls
export function rikNu(s: State, k: FyndId, x: number, y: number) { const t = FYND[k].topp * sasong(s, k); return t > 0 ? richness(s, k, x, y) / t : 0; }
// var det växer just nu, med årstiden men utan uttaget: det man ser av buskar och spår även när det är plockat
export const vaxerAt = (s: State, k: Lager, i: number) => iLagret(s, i) ? 0 : vaxerUte(s, k, i);
function vaxerUte(s: State, k: Lager, i: number) {
  let v = 0;
  for (const j of lagren(k)) v += capUte(s, j, i) * sasong(s, j);
  return v;
}
// Viltkartan som kaningrupperna väljer plats efter (djur.ts): bara ur kartan och tiden t, så att den är densamma efter
// inläsning och när en cache töms. Marken som när byn grundades, mönstret och årstiden vid t, och viltet skyr elden och
// den första lagerplatsen (som skyggOf, men utan stigarna och utan det lägret vuxit sedan)
const skyggStart = perKarta(seed => {
  const m = getMap(seed), v = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const x = i % W, y = Math.floor(i / W);
    const d = clamp((Math.min(Math.hypot(x - m.fire.x, y - m.fire.y), rektAvstand(x, y, m.stock.x, m.stock.y, LAGER.startBredd, LAGER.startHojd)) - FANGST.skyggIn) / FANGST.skyggR, 0, 1);
    v[i] = d * d * (3 - 2 * d);
  }
  return v;
});
// harmarken (steg 16.2.4): viltkartan när byn grundades med mönstret i mitten, delad med toppen. Hur många rutor som är bra
// harmark avgör hur många hargrupper kartan har (kaningrupper i djur.ts)
export const harmarkKarta = perKarta(seed => {
  const g = startGround(seed), sky = skyggStart(seed), v = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) v[i] = jaktBas(g, sky, i, 0.5) / FYND.jakt.topp;
  return v;
});
// torka: att det är torka vid tiden t (djur.ts frågar motgang.ts, som fynd.ts inte kan importera)
// Kartan räknas bara ur seed och dygnet, så de senaste sparas (jägarna som letar frågar ofta, jakt.ts)
const viltMinne = new Map<string, Float64Array>();
export function viltStart(s: State, t: number, torka = false) {
  const key = `${mapKey(s.seed)},${Math.floor(t / DAY)},${ageIndex(s, t)},${torka}`, f = viltMinne.get(key);
  if (f) return f;
  if (viltMinne.size >= 8) viltMinne.delete(viltMinne.keys().next().value!);
  const v = viltRakna(s, t, torka);
  viltMinne.set(key, v);
  return v;
}
function viltRakna(s: State, t: number, torka: boolean) {
  const g = startGround(s.seed), sky = skyggStart(s.seed), m = monsterDag(s.seed, 'jakt', Math.floor(t / DAY)).m;
  const sa = FYND.jakt.arstid?.[ageIndex(s, t)] ?? 1, v = new Float64Array(W * H);
  for (let i = 0; i < W * H; i++) v[i] = jaktBas(g, sky, i, m[i]) * sa;
  if (torka) { const { land } = djupOf(s.seed); for (let i = 0; i < W * H; i++) v[i] *= 1 - FANGST.torkaVilt * Math.min(1, (land[i] - 1) / FANGST.torkaViltR); } // under torkan söker kaninerna sig mot vattnet (steg 3.8.2)
  return v;
}
const store = new WeakMap<State, Partial<Record<FyndId, Float32Array>>>();
// uttag per ruta: 0 = orörd, 1 = tom
export function takenOf(s: State) {
  let d = store.get(s);
  if (!d) {
    d = {};
    for (const k of UTTAG_IDS) d[k] = new Float32Array(W * H);
    const bin = fyndBin(s);
    if (bin) {
      UTTAG_IDS.forEach((k, j) => { for (let i = 0; i < W * H && j * W * H + i < bin.length; i++) d![k]![i] = bin.charCodeAt(j * W * H + i) / 255; });
    }
    store.set(s, d);
  }
  return d;
}
// en tänkt kopia av byn (byggplan.ts, steg 16.3.469) läser samma uttag: de finns bara här tills de packas
export const delaUttag = (fran: State, till: State) => { store.set(till, takenOf(fran)); };
// rutorna där något tagits (steg 9.1.1): bara där växer platserna tillbaka (growFynd), i stället för att gå igenom hela
// kartan varje timme. En lista per lager utan dubbletter, byggd ur lagret första gången. Den som sätter ett värde i ett
// lager över 0 anropar tagits, så att rutan kommer med; ett lager som blivit 0 igen tas bort ur listan i growFynd
const aktiva = new WeakMap<State, Partial<Record<string, { lista: number[]; med: Uint8Array }>>>();
function aktivOf(s: State, k: string) {
  let m = aktiva.get(s);
  if (!m) aktiva.set(s, m = {});
  let a = m[k];
  if (!a) {
    const d = takenOf(s)[k as keyof ReturnType<typeof takenOf>]!, lista: number[] = [], med = new Uint8Array(W * H);
    for (let i = 0; i < d.length; i++) if (d[i] > 0) { med[i] = 1; lista.push(i); }
    m[k] = a = { lista, med };
  }
  return a;
}
export const aktivaRutor = (s: State, k: string) => aktivOf(s, k).lista; // för scenariot andrade
export function tagits(s: State, k: string, i: number) { const a = aktivOf(s, k); if (!a.med[i]) { a.med[i] = 1; a.lista.push(i); } }
// ett lager som tagits bort ur registret (steg 16.3.466) tas bort ur sparfilen: platserna sparas i registrets ordning, så lagren
// efter det flyttas fram till sin plats. j = platsen lagret hade
export function utanLager(s: State, j: number) {
  const bin = fyndBin(s), n = W * H;
  if (bin.length > j * n) s.fynd = btoa(bin.slice(0, j * n) + bin.slice((j + 1) * n));
}
// I sparfilen: en byte per ruta och slag (0–255), där en följd av orörda rutor (0) skrivs som 0 och hur många (1–255),
// eftersom det mesta av kartan är orört (sedan kartan blev 120 × 120, steg 2.10.9). Det packade börjar med ~; en äldre
// sparfil utan ~ har en byte per ruta rakt av
export function packFynd(s: State) {
  const d = takenOf(s), ut: string[] = [];
  let noll = 0;
  for (const k of UTTAG_IDS) for (let i = 0; i < W * H; i++) {
    const b = Math.round(clamp(d[k]![i], 0, 1) * 255);
    if (b === 0 && noll < 255) { noll++; continue; }
    if (noll) { ut.push('\0', String.fromCharCode(noll)); noll = 0; }
    if (b === 0) noll = 1; else ut.push(String.fromCharCode(b));
  }
  if (noll) ut.push('\0', String.fromCharCode(noll));
  s.fynd = '~' + btoa(ut.join(''));
}
// uttagen oavrundade i överlämningen till arbetaren (steg 12.1.248, timminne.ts)
TIMMINNEN.uttag = {
  ut: s => { const d = takenOf(s), o: Record<string, string> = {}; for (const k of UTTAG_IDS) o[k] = binUt(d[k]!); return o; },
  in: (s, v) => { const d = takenOf(s); for (const [k, t] of Object.entries(v as Record<string, string>)) d[k as keyof typeof d]?.set(binIn(t, Float32Array)); },
};
// det som tagits ur platserna som en byte per ruta och slag, ur sparfilen (tom text om inget sparats eller det inte går att läsa)
export function fyndBin(s: State) {
  if (!s.fynd) return '';
  try {
    if (!s.fynd.startsWith('~')) return atob(s.fynd);
    const p = atob(s.fynd.slice(1)), ut: string[] = [];
    for (let i = 0; i < p.length; i++) {
      if (p.charCodeAt(i) === 0) { ut.push('\0'.repeat(p.charCodeAt(++i))); continue; }
      ut.push(p[i]);
    }
    return ut.join('');
  } catch { return ''; }
}

// strand: land intill vatten, där man kan fiska. Kartans egen strand; under en torka flyttar den ut (strandNu i sjo.ts)
export const shoreOf = perKarta(seed => strandAv(getMap(seed).tiles));
// hur fort fisken växer tillbaka i sjön (1 = som vanligt): långsammare ju mindre sjön är (steg 3.8.2)
const fiskAter = perKarta(seed => {
  const { id, rutor } = sjoarna(seed), v = new Float32Array(W * H).fill(1);
  for (let i = 0; i < W * H; i++) if (id[i] >= 0) v[i] = clamp(rutor[id[i]].length / FANGST.fiskStor, FANGST.fiskLiten, 1);
  return v;
});
// avstånd i rutor till närmaste sten (högst 9)
export const stoneDist = perKarta(seed => {
  const t = getMap(seed).tiles, b = new Uint8Array(W * H).fill(9);
  for (let i = 0; i < W * H; i++) if (t[i] === T.Sten) {
    const x0 = i % W, y0 = Math.floor(i / W);
    for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) {
      const x = x0 + dx, y = y0 + dy;
      if (inMap(x, y)) b[y * W + x] = Math.min(b[y * W + x], Math.round(Math.hypot(dx, dy)));
    }
  }
  return b;
});

// vad lagret har på rutan just nu: det filtret visar
export function fyndAt(s: State, k: Lager, i: number) {
  if (iLagret(s, i)) return 0; // i lägret växer inget (vaxerAt)
  const d = takenOf(s);
  let v = 0;
  for (const j of lagren(k)) { const t = d[j]; v += vaxerUte(s, j, i) * (t ? 1 - t[i] : 1); }
  return v;
}
// gruppens lager på rutan just nu, vart och ett som del av en mycket rik ruta (0 till 1): rutan i hörnet när filtret är på
export const lagerPaRutan = (s: State, grupp: Grupp, i: number) => FYND_IDS.filter(k => FYND[k].grupp === grupp)
  .map(k => ({ k, del: Math.min(1, fyndAt(s, k, i) / FYND[k].topp) })).filter(q => q.del > 0);
// rutorna runt en ruta ut till r rutor och deras vikt efter avståndet (0 längst ut), i ordningen dy yttre, dx inre,
// och summan av vikterna. Det beror bara på r och räknas en gång
interface Karna { v: { dx: number; dy: number; w: number }[]; sum: number }
const karnor: Karna[] = [];
function karna(r: number) {
  let k = karnor[r];
  if (!k) {
    k = karnor[r] = { v: [], sum: 0 };
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const w = Math.max(0, 1 - Math.hypot(dx, dy) / (r + 1));
      k.v.push({ dx, dy, w }); k.sum += w;
    }
  }
  return k;
}
// rutan i vattnet (cx + dx, cy + dy) som man når från stranden med vikten w, annars -1
const iVattnet = (tiles: Uint8Array, cx: number, cy: number, dx: number, dy: number, w: number) => {
  const x = cx + dx, y = cy + dy;
  return w > 0 && inMap(x, y) && tiles[y * W + x] === T.Vatten ? y * W + x : -1;
};
// vad den som står på rutan når av ett mått per ruta (fn). För fisk: snittet ute i vattnet framför stranden,
// med vikt efter avståndet
export function standAt(s: State, k: Lager, x: number, y: number, fn: (i: number) => number) {
  const cx = clampI(x, W), cy = clampI(y, H), i = cy * W + cx, r = FYND[lagren(k)[0]].vatten;
  if (!r) return fn(i);
  const tiles = vattenNu(s);
  if (tiles[i] === T.Vatten && !((s.is?.cm ?? 0) > 0)) return 0; // ute på isen fiskar man genom hålet där man står (steg 12.1.209)
  let sum = 0, n = 0;
  for (const { dx, dy, w } of karna(r).v) {
    const j = iVattnet(tiles, cx, cy, dx, dy, w);
    if (j >= 0) { sum += fn(j) * w; n += w; }
  }
  return n ? sum / n : 0;
}
// vad platsen ger den som står där just nu, 0 = inget. För ett lager med djur (kaniner) beror det också på var djuren
// faktiskt är: kartan säger var de trivs, och djur.ts säger hur nära en grupp platsen är (setNarvaro)
const narvaro: Partial<Record<Lager, (s: State, i: number) => number>> = {};
export function setNarvaro(k: Lager, fn: (s: State, i: number) => number) { narvaro[k] = fn; }
const nuAt = (s: State, k: Lager, i: number) => { const n = narvaro[k]; return n ? fyndAt(s, k, i) * n(s, i) : fyndAt(s, k, i); };
export function richness(s: State, k: Lager, x: number, y: number) {
  if (FYND[lagren(k)[0]].vatten) return standAt(s, k, x, y, i => nuAt(s, k, i));
  return nuAt(s, k, tileOf(x, y)); // på land: bara rutan man står på
}
// richness på land för lagren js, för den som frågar om många rutor på en gång utan att något i byn ändras emellan (sakerLasare i
// steg.ts): lägret, uttaget, årstiden och mönstren hämtas en gång. rik(n, i) är exakt richness för lagret js[n] på rutan i; ett
// lager i vattnet eller med djur (narvaro) räknas som vanligt
// orord: som om inget tagits på rutan (ett enkelt lager)
export function richnessFor(s: State, js: readonly FyndId[], orord = false): (n: number, i: number) => number {
  const enkel = js.map(j => !FYND[j].vatten && !narvaro[j]), lager = bynsAvstand(s), tiles = getMap(s.seed).tiles, d = takenOf(s);
  const sa: number[] = [], mo: (Float32Array | undefined)[] = [];
  return (n, i) => {
    const j = js[n], f = FYND[j];
    if (!enkel[n]) return richness(s, j, i % W + 0.5, Math.floor(i / W) + 0.5);
    if (iLagretI(lager, tiles, i)) return 0;
    const t = d[j], cap = f.bas(s, i, f.monster ? (mo[n] ??= monsterOf(s, j).m)[i] : 1); // capUte, sedan årstiden, som vaxerUte
    return 0 + (0 + cap * (sa[n] ??= sasong(s, j))) * (t && !orord ? 1 - t[i] : 1); // summorna i vaxerUte och fyndAt börjar på 0
  };
}
// plockas det handlingen k samlar som hela saker på rutorna (fältet saker i FYND: bären och rötterna)? Djuren och fisken gör det inte
export const somSaker = (k: Lager) => lagren(k).every(j => FYND[j].saker !== undefined);
// sakerna på rutan i för den som samlar k (sakerPaRutan i steg.ts frågar samma formel per slag), för den som frågar om många rutor på
// en gång utan att något i byn ändras emellan: väggarna, dygnet och det som gäller hela kartan hämtas en gång. orord: de saker som
// låg där i dag innan någon plockade. js: lagren som räknas, alla på rutan för den som plockar, och lagren(k) för den som räknar delen
// som ligger kvar av platsens värde (narOmr här och sakerSedda i minne.ts): delen räknas på samma lager som värdet, så att svampen och
// honungen, som inte räknas i värdet, inte får tomma snår att se ut att ha bär kvar (steg 16.3.580). lagren står först i lagrenPa i
// samma ordning, så ett lager får samma slumptal i helaSaker i båda
export function sakerFor(s: State, k: Lager, js: readonly FyndId[] = lagrenPa(k), orord = false): (i: number) => number {
  const rik = richnessFor(s, js, orord), solid = gridOf(s).solid, dag = Math.floor(s.now / DAY);
  return i => {
    if (solid[i] === 1) return 0;
    let sum = 0;
    for (let n = 0; n < js.length; n++) { const f = FYND[js[n]]; sum += helaSaker(s, n, i, dag, rik(n, i) / f.topp * (f.saker ?? 1)); }
    return sum;
  };
}
// den del av dygnets saker som ligger kvar på rutorna man ser (steg 16.3.539): nu av orörda. Undefined när ingen sak låg där i dag: då
// säger de inget om vad som är kvar, och platsen är värd sin rikedom, aldrig räknad som tom
export const kvarDel = (nu: number, ororda: number) => ororda > 0 ? Math.min(1, nu / ororda) : undefined;
// richness för en handling som tar ur flera lager (bär och rötter), och lagrens egna värden (r, samma ordning som lagren),
// så att takeFrom kan dela uttaget utan att räkna om dem. Summan är exakt den richness ger när inget lager har djur
// eller vatten; annars räknas den som vanligt och r saknas
export function richnessDelar(s: State, k: Lager, x: number, y: number): { rich: number; r?: number[] } {
  const ls = lagren(k);
  if (ls.length < 2 || narvaro[k] || ls.some(j => narvaro[j] || FYND[j].vatten)) return { rich: richness(s, k, x, y) };
  const r = ls.map(j => richness(s, j, x, y));
  return { rich: r.reduce((a, b) => a + b, 0), r };
}
// hur många gånger byn tagit ur kartan: gränssnittet ritar om den när det ändrats (simuleringen läser det aldrig)
const plock = new WeakMap<State, number>();
export const plockOf = (s: State) => plock.get(s) ?? 0;
const uttagen = new WeakMap<State, number>(); // en siffra som ändras när uttaget gör det (också när det växer tillbaka): nyckeln för det som räknas ur sakerna som ligger kvar (prospect)
const nyttUttag = (s: State) => { uttagen.set(s, uttagNr(s) + 1); };
export const uttagNr = (s: State) => uttagen.get(s) ?? 0;
// ta ur en plats: mest ur rutan, lite ur grannarna. Fisk tas ur vattnet framför stranden.
// Tar man ur flera lager (bär och rötter) delas uttaget efter hur mycket av vart och ett som finns där (fore = de värdena,
// från richnessDelar, om de redan är räknade)
export function takeFrom(s: State, k: Lager, x: number, y: number, amount: number, fore?: number[]) {
  const ls = lagren(k);
  if (ls.length > 1) {
    const r = fore ?? ls.map(j => richness(s, j, x, y)), sum = r.reduce((a, b) => a + b, 0);
    if (sum > 0) ls.forEach((j, n) => { if (r[n] > 0) takeFrom(s, j, x, y, amount * r[n] / sum); });
    return;
  }
  k = ls[0];
  const d = takenOf(s)[k], u = FYND[k].uttag;
  if (!d || !u) return;
  plock.set(s, plockOf(s) + 1); nyttUttag(s);
  const cx = Math.floor(x), cy = Math.floor(y), rv = FYND[k].vatten;
  if (rv) {
    const tiles = vattenNu(s), kv = karna(rv).v; // vattnet som det är nu (torkan, istiden, översvämningen: flod.ts)
    let n = 0;
    for (const { dx, dy, w } of kv) if (iVattnet(tiles, cx, cy, dx, dy, w) >= 0) n += w;
    if (n) for (const { dx, dy, w } of kv) {
      const j = iVattnet(tiles, cx, cy, dx, dy, w);
      if (j >= 0) { d[j] = Math.min(1, d[j] + amount * w / n / u.full); tagits(s, k, j); }
    }
    return;
  }
  const r = u.reach, { v, sum } = karna(r);
  for (const { dx, dy, w } of v) {
    const xx = cx + dx, yy = cy + dy;
    if (!inMap(xx, yy)) continue;
    const i = yy * W + xx;
    d[i] = Math.min(1, d[i] + amount * w / sum * (r + 1) / u.full); tagits(s, k, i);
  }
}
// en timme: platserna växer tillbaka
// vaxt: hur fort växterna växer åter (vaxtFaktor i vader.ts: fortare i blöt mark); djuren följer inte vädret
export function growFynd(s: State, hours: number, season: number, vaxt = 1, regn = 0) {
  const d = takenOf(s); nyttUttag(s);
  for (const k of UTTAG_IDS) {
    const f = Math.exp(-FYND[k].uttag!.regrow[season] * hours * (FYND[k].grupp === 'vaxter' ? vaxt : 1) * (FYND[k].regn ? regn : 1)), a = d[k]!;
    if (FYND[k].regn) for (const i of aktivOf(s, k).lista) if (iVattnetNu(s, i)) a[i] = 0; // översvämningen lämnar leran där vattnet står
    if (f >= 1) continue;
    const ak = aktivOf(s, k), L = ak.lista, ft = k === 'fiske' ? fiskAter(s.seed) : undefined;
    let w = 0;
    for (let n = 0; n < L.length; n++) {
      const i = L[n];
      if (a[i] > 0) { const fi = ft && ft[i] < 1 ? Math.pow(f, ft[i]) : f; a[i] = a[i] * fi < FANGST.aterTom ? 0 : a[i] * fi; } // fisken växer tillbaka långsammare i en liten sjö (steg 3.8.2)
      if (a[i] > 0) L[w++] = i; else ak.med[i] = 0;
    }
    L.length = w;
  }
}
// hur mycket de bästa platserna inom synhåll från byn ger just nu (snitt av de tio bästa), räknas om en gång i timmen. Det som plockas
// som hela saker är värt det som växer gånger den del av dygnets saker som ligger kvar på de rutorna (steg 16.3.539): från byn vet man
// bara det som syns därifrån (FANGST.syn). Det som växer och det som låg där i dag räknas en gång i timmen, och det som ligger kvar när
// något tagits (uttagNr)
interface Nara { v: number; kvar?: number; nr: number; rutor: { i: number; v: number; d: number }[]; ororda: number }
const prospects = fragMinne<{ hr: number; v: Partial<Record<string, Nara>> }>();
const snittTopp = (top: number[]) => { top.sort((a, b) => b - a); const n = Math.min(PLATS.toppProspekt, top.length); return n ? top.slice(0, n).reduce((a, b) => a + b, 0) / n : 0; };
function narOmr(s: State, k: Kind): Nara {
  const hr = Math.floor(s.now / HOUR), nr = uttagNr(s);
  let c = prospects.get(s);
  if (!c || c.hr !== hr) { c = { hr, v: {} }; prospects.set(s, c); }
  let q = c.v[k];
  if (!q) {
    const f = bynsMitt(s), lager = bynsAvstand(s), ororda = somSaker(k) ? sakerFor(s, k, lagren(k), true) : undefined, top: number[] = [];
    q = c.v[k] = { v: 0, nr: -1, ororda: 0, rutor: [] };
    for (let y = Math.max(0, f.y - PLATS.dagY); y < Math.min(H, f.y + PLATS.dagY + 1); y++) for (let x = Math.max(0, f.x - PLATS.dagX); x < Math.min(W, f.x + PLATS.dagX + 1); x++) {
      const i = y * W + x, d = lager.at(i);
      if (d > FANGST.syn) continue;
      const v = richness(s, k, x + 0.5, y + 0.5) - d * PLATS.avstandPris;
      if (ororda) { q.ororda += ororda(i); q.rutor.push({ i, v: vaxerAt(s, k, i), d }); }
      if (v > 0) top.push(v);
    }
    q.v = snittTopp(top);
  }
  if (q.ororda > 0 && q.nr !== nr) {
    const saker = sakerFor(s, k, lagren(k)), kvar = kvarDel(q.rutor.reduce((a, r) => a + saker(r.i), 0), q.ororda)!;
    q.nr = nr; q.kvar = kvar; q.v = snittTopp(q.rutor.map(r => r.v * kvar - r.d * PLATS.avstandPris).filter(v => v > 0));
  }
  return q;
}
export const prospect = (s: State, k: Kind) => narOmr(s, k).v;
// ... och den del av dygnets saker som ligger kvar där, undefined när ingen låg där och för det som inte ligger som saker (djuren och fisken)
export const naraKvar = (s: State, k: Kind) => narOmr(s, k).kvar;

// ---------- nära byn (steg 10.2.40) ----------
// Finns saken nära byn, så att den räknas som till hands för teknikernas krav (harSak i teknik.ts)? En fråga till kartorna för
// det som ligger runt byn och plockas eller görs först när någon behöver det: skogen ger grenarna och det höga gräset höet, och
// system med en egen källa sätter sin rad i NARA (leran att gräva i lera.ts, virket ur de fällda stammarna i skog.ts). Det som är
// sällsynt (flintan) räknas inte: det måste finnas i byn. Räknas en gång i timmen per sak
NARA.grenar = s => naraMark(s, (g, i) => g.trees[i] >= FOREST);
NARA.torrgras = s => naraMark(s, (g, i) => g.cover[i] >= HIGH);
export { NARA };
const naraCache = tvaDelar<{ h: number; v: Record<string, boolean> }>(); // (två delar: gränssnittet fyller inte simuleringens, regel 4)
export function naraByn(s: State, k: string) {
  const h = Math.floor(s.now / HOUR), m = egen(naraCache);
  let c = m.get(s);
  if (!c || c.h !== h) m.set(s, c = { h, v: {} });
  return c.v[k] ??= !!NARA[k]?.(s);
}
// växer det vilda k nära byn just nu (steg 16.3.42): en ruta inom en dags arbete där värmekartan för k har något (richness),
// som naraMark. Räknas en gång i timmen per lager, som naraByn (färgväxterna till banret, flaggVaxter i flagga.ts)
const vildCache = tvaDelar<{ h: number; v: Record<string, boolean> }>();
export function vildNaraByn(s: State, k: FyndId) {
  const h = Math.floor(s.now / HOUR), m = egen(vildCache);
  let c = m.get(s);
  if (!c || c.h !== h) m.set(s, c = { h, v: {} });
  return c.v[k] ??= naraMark(s, (_g, i) => richness(s, k, i % W + 0.5, Math.floor(i / W) + 0.5) > 0);
}
// finns det en ruta inom en dags arbete från byn (som prospect) där f säger ja
function naraMark(s: State, f: (g: Ground, i: number) => boolean) {
  const m = bynsMitt(s), g = groundOf(s), lager = bynsAvstand(s);
  for (let y = Math.max(0, m.y - PLATS.dagY); y < Math.min(H, m.y + PLATS.dagY + 1); y++) for (let x = Math.max(0, m.x - PLATS.dagX); x < Math.min(W, m.x + PLATS.dagX + 1); x++) {
    const i = y * W + x;
    if (lager.at(i) <= FANGST.syn && f(g, i)) return true;
  }
  return false;
}

// ---------- flinta ----------
// flinta hittas oftast vid stenarna, ibland i sanden vid stranden och sällan annars
// hur lätt det är att hitta flinta på platsen just nu: platser där man hittat flinta har mindre kvar ett tag
export const flintFactor = (s: State, x: number, y: number) => richness(s, 'flinta', x, y);
// byn behöver flinta att tända eld med och till en yxa
export const wantsFlint = (s: State) => underBuffert(s, 'flinta'); // efter förbrukningen, minst TROSKEL.flintaMinsta (steg 10.2.12)
// en plats att samla på nära stenarna, där flinta är vanlig. I lägret och där flintan redan plockats finns ingen.
// q väljer med sin egen slumpföljd
export function flintSpot(s: State, q: Person, area?: (x: number, y: number) => boolean): { x: number; y: number } | undefined {
  const m = getMap(s.seed), sd = stoneDist(s.seed), c: { x: number; y: number; d: number }[] = [], lager = bynsAvstand(s);
  for (let i = 0; i < W * H; i++) {
    if (sd[i] < 1 || sd[i] > FANGST.stenNara || m.tiles[i] === T.Vatten || m.tiles[i] === T.Sten) continue;
    const x = i % W, y = Math.floor(i / W), d = lager.at(i);
    if (d < FANGST.flintaAvstand && (!area || area(x, y)) && flintFactor(s, x, y) > FANGST.flintaRik) c.push({ x, y, d });
  }
  if (!c.length) return undefined;
  c.sort((a, b) => a.d - b.d);
  const p = pickNarmaste(s, c, FANGST.flintaUrval, 'val', q);
  return { x: p.x + 0.5, y: p.y + 0.5 };
}

// ---------- svamp ----------
// Kantarellen är god. Giftsvampen liknar den men är giftig. Den som blir förgiftad lär sig skilja dem åt
// och kan sedan lära andra (kunskap.ts, minne.ts).
const GIFT = 'svampgift'; // giftsvampen som av misstag hamnat bland svampen i förrådet (syns inte för invånarna)
// Kantarellen och giftsvampen har var sitt lager, så de växer på olika ställen.
// en svamp plockad på rundan (steg 9.2.53–9.2.55): kantarellen är mat. Den som känner igen giftsvampen tar med den som giftsvamp
// när byn vill ha den till ruset (vill), och låter den annars stå (steg 16.3.466). Den som inte känner igen den tar den för en
// kantarell, och då ligger den gömd bland svampen (svampgift), utom när turen gäller giftsvampen (mal): då är kantarellen inte det
// hen letar efter. Svarar med det som hamnar i bördan. giftsvampKand räknar varje giftsvamp någon känt igen
export function svampPlock(s: State, p: Person, slag: 'kantarell' | 'giftsvamp', vill = false, mal = false): Record<string, number> {
  if (slag === 'kantarell') { if (forstaGang(s, 'svamp')) log(s, `${p.name} hittade kantareller i skogen.`, 'world', [p.id]); return { svamp: 1 }; }
  const sure = clamp(kn(p, 'svamp') + p.skill.samla / FANGST.kandSkill + stat(p, 'intelligens', s.now) / FANGST.kandInt, 0, FANGST.kandMax);
  if (rnd(s, 'arbete', p) < sure) {
    count(s, 'giftsvampKand'); useK(p, 'svamp', s.now);
    if (!vill) return {};
    count(s, 'samlat_giftsvamp'); return { giftsvamp: 1 };
  }
  if (mal) return {};
  count(s, 'giftsvamp');
  return { svamp: 1, [GIFT]: 1 };
}
// när någon äter: finns giftig svamp i förrådet kan hen få i sig den
export function eatPoison(s: State, p: Person) {
  const gift = amountOf(s, GIFT);
  // en ensam giftsvamp förfaller lite redan första slaget, så gränsen är nära noll och inte 1
  if (gift < 1e-3 || rnd(s, 'halsa', p) >= Math.min(FANGST.giftMax, gift / Math.max(1, foodOf(s)) * FANGST.giftAndel)) return;
  addTo(s, GIFT, -Math.min(1, gift));
  count(s, 'forgiftad');
  tecken(s, p, 'svampsyn'); // förgiftningen ger syner: svampen som gav syner (steg 8.5.18 och 12.1.63)
  insjukna(s, p, 'svampforgiftning'); // steg 9.5.1: förgiftningen är en sjukdom som kan döda (motgiftet kommer i 9.5.14)
  p.poisonUntil = s.now + (FANGST.giftSjukMin + rnd(s, 'halsa', p) * FANGST.giftSjukSpann) * HOUR; p.sickWhy = 'Förgiftad av svamp';
  p.health = clamp(p.health - FANGST.giftHalsa, 0, 1);
  tanke(p, 'svampGift', s.now, { v: FANGST.giftTanke, tid: FANGST.giftTankeDygn * DAY });
  upplev(s, p, 'svamp'); smakGift(p); // avsmak för svamp (steg 3.3.5)
  const before = kn(p, 'svamp'), v = learnK(p, 'svamp', FANGST.giftLar, s.now);
  log(s, `${p.name} blev förgiftad av svamp ur förrådet.`, 'world', [p.id]); p.forgiftadT = s.now; // (matlagning.ts)
  if ((s.stat!.forgiftad ?? 0) <= 1) {
    log(s, 'Byn misstänker att en av svamparna är giftig.', 'world');
  }
  if (before < FANGST.giftKand && v >= FANGST.giftKand) log(s, `${p.name} har lärt sig skilja kantarellen från giftsvampen.`, 'skill', [p.id]);
  // det hen nu vet: den giftiga svampen sorteras bort ur förrådet, och då är den inte längre svamp att äta
  const bort = Math.floor(amountOf(s, GIFT) * v); // hela svampar (regeln om hela resurser)
  if (bort >= 1) { addTo(s, GIFT, -bort); addTo(s, 'svamp', -Math.min(Math.floor(amountOf(s, 'svamp')), bort)); }
}

// ---------- fiske med händerna ----------
// Man står i strandkanten och försöker gripa fisken. Ett försök tar fem minuter, sedan steg 1.5.13 en tredjedel kortare (SNABBARE). Ibland nappar det, alltså att man
// får tag i en fisk, men oftast slinker den ur händerna. Skickliga fiskare håller fast oftare.
export const TRY_SEC = FANGST.forsokSek / SNABBARE;
// Med fiskespjut träffar man fisken oftare och den sitter kvar på spjutet.
// med metspö nappar fisken oftare och sitter kvar bättre på kroken (masken grävs fram i steg.ts)
type Fiskedon = 'hand' | 'spjut' | 'metspo' | 'nat';
// napp och hall står i raderna för fiske i handlingar.ts: redskapets egna, annars handens
export function handFish(s: State, p: Person, x: number, y: number, ageF: number, rd?: RedskapDef) {
  const gear: Fiskedon = rd?.don ?? 'hand', hand = ACTS.fiske.hand!, napp = rd?.napp ?? hand.napp, hall = rd?.hall ?? hand.hall;
  const st = (p.fiske ??= { f: 0, n: 0, k: 0 }), spear = gear === 'spjut';
  st.f++; count(s, 'fiskeForsok'); gjort(s, p, 'fiskeForsok'); sjoRakna(s, x, y, 'forsok', p); if (spear) count(s, 'spjutForsok'); if (gear === 'metspo') count(s, 'metForsok'); if (gear === 'nat') count(s, 'natForsok');
  const season = ACTS.fiske.sasong![ageIndex(s)];
  if (rnd(s, 'arbete', p) >= napp * season * Math.min(FANGST.fiskRikMax, richness(s, 'fiske', x, y)) * ageF) return 0;
  st.n++; count(s, 'fiskeNapp'); sjoRakna(s, x, y, 'napp', p);
  const hold = hall + p.skill.fiske / FANGST.hallSkill + stat(p, 'uthallighet', s.now) / FANGST.hallUthall + FANGST.hallSmid * franMitt(p, 'smidighet', s.now);
  if (rnd(s, 'arbete', p) >= hold) return 0;
  st.k++; count(s, 'prod_fiske'); gjort(s, p, 'fisk'); sjoRakna(s, x, y, 'fisk', p); const forsta = forstaGang(s, 'fisk'); if (spear) count(s, 'spjutFisk'); if (gear === 'metspo') count(s, 'metFisk');
  takeFrom(s, 'fiske', x, y, 1); // prod_fiske: fångsten som det arbetet gett, som de andra arbetena räknar i workStep (takt.ts, steg 6.1.4)
  if (forsta) log(s, `${p.name} fångade byns första abborre ${spear ? 'med spjut' : gear === 'metspo' ? 'med metspö' : 'med händerna'}, efter ${tal(s.stat!.fiskeForsok, true)} försök.`, 'world', [p.id]);
  return 1;
}
import { myrMalm, paMyr } from './myr';
import { tanke } from './tankar';
