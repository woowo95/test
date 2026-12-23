// Sammanfattningen efter ikappräkningen (steg 5.4.3.4 och 5.4.4): först en berättelse om tiden borta, sedan tiden, talen och
// hur många notiser som är nya, med en knapp till genomgången av notiserna (ui/notiser.ts).
// Berättelsen (steg 5.4.4) räknas ur krönikan (sim/historik.ts), inte ur loggen på 400 rader: kronikans rader är redan
// skrivna av spelets mallar (Berättelser, 3.9). Här väljs de viktigaste ut (registret BORTA_VIKT) och binds ihop med
// mallarna b_* i BERATTELSER. Hur lång texten blir beror på hur länge man varit borta (BORTA_LANGD).
// ui/spara.ts räknar ikapp och visar rutan; den här filen bygger bara innehållet, så att ett scenario kan läsa det.
//
// Ur den långa kodkartan (steg 16.1.47):
// Sedan tiden, födda, döda och invånare, och hur många notiser som är olästa, med knappen "Läs notiserna"
// (`data-notis="visa"`, ui/notiser.ts). En ny sorts händelse i berättelsen: skriv krönikeraden med en mall (`kronikaBer`, mallens id blir
// slaget) och ge den en rad i `BORTA_VIKT`.
import { ARSTIDER, Borta, DAY, HOUR, MallId, State, WEEK, berattelse, kalender, ledareOf, living, olasta, talOrd } from '../sim';
import { esc, kronikaLank } from './hjalp';
import { heltOrd, spelTid, tal as talMangd } from '../sim/ord';
import { KRONIKA_KAT, kronikaKat } from '../sim/historik';
const OBEST_AR = ['istid', 'vår', 'sommar', 'höst'];
import { s } from './lage';

// registret: kronikans slag (raden får mallens id eller ett eget slag) och hur viktiga de är i berättelsen, högst först.
// Ordningen följer designdokumentet: döda, födda, par, ledare, motgångar, strider och vargar, rättegångar, flyttar, nya
// tekniker och byggnader och det som hände för första gången. Ett slag som inte står här är en småsak (vikt 1)
export const BORTA_VIKT: Record<string, number> = {
  k_dog: 10, k_dogSpad: 10, k_atergrundad: 10,
  k_fodd: 9,
  k_gift: 8,
  k_forstaLedare: 7, k_ledare: 7, ledare: 7, k_tronkris: 7, k_titel: 7, k_ledareDog: 7, k_ledareFlyttade: 7, k_ledareAvsatt: 7, k_ledareStortad: 7, k_ledareUtdriven: 7,
  k_dodsdom: 7, k_pabudAndrat: 7, k_pabudHavt: 7, k_ambete: 7, k_fulspel: 7, k_nyLag: 7, k_lagtal: 7, k_lagstraff: 7, k_fred: 7, k_amnesti: 7, k_gastabud: 7, k_budget: 7, k_edsbrott: 7,
  motgang: 6, k_motgangBorjar: 6, k_motgangSlut: 6,
  rovare: 5, k_vargAnfall: 5, k_bjornAnfall: 5, k_bjornjakt: 5, k_bjornjaktMiss: 5, k_bjornSprang: 5, k_forstaBjorn: 5, k_vargjakt: 5, k_vargSprang: 5, k_forstaVarg: 5,
  k_rovarstrid: 5, k_rovargang: 5, k_heligtRov: 5, k_heligtKross: 5, k_husTant: 5, k_banerTaget: 5, k_trofeForlorad: 5, k_fangeSlappt: 5, k_fangeLosen: 5, k_fangeDodad: 5,
  k_utvisad: 4,
  flytt: 3, k_flytt: 3, k_rovlager: 3, k_framling: 3, k_fangeBybo: 3,
  k_uppfann: 2, episk: 2, k_husKlar: 2, forlust: 2, k_forstaEld: 2, handel: 2, k_forstaHandlare: 2, k_konstDog: 2, k_ortGlomd: 2,
};
// hur länge man varit borta (år i spelet = dygn i verkligheten) och hur texten blir: upp till "till" år borta delas
// berättelsen så här (en = ett stycke, ar = ett stycke per år, alder = ett stycke per tidsålder) med högst "max" meningar
// i varje stycke. Det som inte får plats räknas ihop till en mening om småsakerna
export const BORTA_LANGD: { till: number; dela: 'en' | 'ar' | 'alder'; max: number }[] = [
  { till: 0.5, dela: 'en', max: 3 }, // några timmar (några månader i spelet): en till tre meningar
  { till: 2, dela: 'en', max: 6 }, // ungefär ett dygn (ett år): ett stycke
  { till: 7, dela: 'ar', max: 4 }, // några dygn (några år): en inledning och ett stycke per år
  { till: Infinity, dela: 'alder', max: 5 }, // en vecka eller mer (en tidsålder): ett stycke per tidsålder och sist byn nu
];

type Rad = { t: number; text: string; v: number; i: number; slag?: string };
const vikt = (slag?: string) => (slag && BORTA_VIKT[slag]) || 1;
// döda och födda efter krönikans slag (inte vikten: en återgrundad by väger lika mycket som en död)
const isDod = (r: Rad) => r.slag === 'k_dog' || r.slag === 'k_dogSpad', isFodd = (r: Rad) => r.slag === 'k_fodd';
// "År 5: Torkan kom." blir "Torkan kom." när stycket redan säger året
const utanAr = (text: string) => { const t = text.replace(/^År \d+: /, ''); return t.charAt(0).toUpperCase() + t.slice(1); };

// de viktigaste raderna i tidsordning, och hur många som blev över
function valj(rader: Rad[], max: number) {
  const ut = rader.slice().sort((a, b) => b.v - a.v || a.i - b.i).slice(0, max).sort((a, b) => a.i - b.i);
  return { ut, over: rader.length - ut.length };
}
function stycke(st: State, rader: Rad[], max: number, nyckel: number, forst?: string) {
  const { ut, over } = valj(rader, max);
  const m = ut.map(r => utanAr(r.text));
  if (over) { // det vanligaste slaget bland raderna som inte fick plats (steg 15.1.116)
    const n = new Map<string, number>(); for (const r of rader) if (!ut.includes(r)) { const k = kronikaKat(r.slag); if (k) n.set(k, (n.get(k) ?? 0) + 1); }
    const mest = [...n].sort((a, b) => b[1] - a[1])[0];
    m.push(berattelse(st, 'b_ovrigt', nyckel, { n: talMangd(over), slagord: mest ? KRONIKA_KAT.find(k => k.id === mest[0])?.ord : undefined }));
  }
  return [forst, ...m].filter(Boolean).join('\n'); // en rad per händelse (steg 8.1.10)
}
const tal = (rader: Rad[]) => ({ dodaTal: rader.filter(isDod).length, foddaTal: rader.filter(isFodd).length });

// berättelsen om tiden från "fran" till nu: ett eller flera stycken (steg 5.4.4)
export function bortaBerattelse(st: State, b: Borta): string[] {
  const ar = (st.now - b.fran) / DAY, L = BORTA_LANGD.find(l => ar < l.till)!;
  const rader: Rad[] = (st.hist?.kronika ?? []).map((k, i) => ({ t: k[0], text: k[1], v: k[3] ?? vikt(k[2]), i, slag: k[2] })).filter(r => r.t >= b.fran);
  const kallt = kalender(st).ai === 0;
  const obest = (t?: number) => OBEST_AR[kalender(st, t).ai]; // årstiden utan artikel, när man gick och nu (steg 15.1.116)
  if (!rader.length && L.dela === 'en') return [berattelse(st, 'b_lugnt', b.fran, { kallt, forra: obest(b.fran), nuarstid: obest() })];
  const ut: string[] = [];
  if (L.dela === 'en') return [stycke(st, rader, L.max, b.fran)];
  const nu = living(st).length, fore = b.folk ?? nu - ((st.stat?.fodda ?? 0) - b.fodda) + ((st.stat?.doda ?? 0) - b.doda);
  const t0 = tal(rader);
  ut.push(berattelse(st, 'b_inledning', b.fran, { ar: talOrd(Math.round(ar)), fore: heltOrd(fore), nu: heltOrd(nu), foreTal: fore, nuTal: nu, fodda: heltOrd(t0.foddaTal, true), doda: heltOrd(t0.dodaTal), ...t0 }));
  // grupperna: ett år (kalenderns år) eller en tidsålder (kalenderns start), i tidsordning
  const grupper: { nyckel: number; fran: number; till: number; ai: number; rader: Rad[] }[] = [];
  const steg = L.dela === 'ar' ? DAY : WEEK / 7;
  for (let t = b.fran; ; t = Math.min(t + steg, st.now)) { // sista varvet räknas vid nu, så att årets grupp finns (steg 16.1.16)
    const k = kalender(st, Math.min(t, st.now)), nyckel = L.dela === 'ar' ? k.ar : k.start;
    let g = grupper[grupper.length - 1];
    if (!g || g.nyckel !== nyckel) grupper.push(g = { nyckel, fran: k.ar, till: k.ar, ai: k.ai, rader: [] });
    g.till = k.ar;
    if (t >= st.now) break;
  }
  for (const r of rader) {
    const k = kalender(st, r.t), nyckel = L.dela === 'ar' ? k.ar : k.start;
    const g = grupper.find(x => x.nyckel === nyckel) ?? grupper[grupper.length - 1];
    g.rader.push(r);
  }
  for (const g of grupper) {
    const t = tal(g.rader); // aren: ett enda år står en gång, forsta: gruppen då man gick (steg 15.1.116)
    const f = { ar: g.fran, fran: g.fran, till: g.till, aren: g.fran === g.till ? `år ${g.fran}` : `år ${g.fran} till ${g.till}`, forsta: g === grupper[0], arstid: ARSTIDER[g.ai], tomt: !g.rader.length, ...t, fodda: heltOrd(t.foddaTal, true), doda: heltOrd(t.dodaTal) };
    if (L.dela === 'ar' && !g.rader.length) { ut.push(berattelse(st, 'b_arLugnt', g.nyckel, f)); continue; }
    const forst = berattelse(st, (L.dela === 'ar' ? 'b_ar' : 'b_alder') as MallId, g.nyckel, f);
    // en lång tidsålder (den första kan vara många år) får fler meningar: två till per två år, högst tio
    const max = Math.min(10, Math.max(L.max, 2 + Math.ceil((g.till - g.fran + 1) / 2)));
    ut.push(stycke(st, g.rader, max, g.nyckel, forst));
  }
  if (L.dela === 'alder') {
    const led = ledareOf(st), h = (st.hus ?? []).filter(x => x.klar).length;
    ut.push(berattelse(st, 'b_nu', st.now / HOUR, { antal: heltOrd(nu), ledare: led?.name, hus: h ? (h === 1 ? 'ett hus' : `${heltOrd(h)} hus`) : undefined }));
  }
  return ut;
}

// rutan medan byn räknas ikapp (steg 5.4.5.1): förloppet, och en knapp som visar kartan under tiden som en snabbspolning
// (rutan flyttas ner och bakgrunden blir genomskinlig; ui/spara.ts ritar kartan efter varje bit som räknats)
// förloppet i år (steg 11.1.64): År 3 av 5 · 60 %, och bara procenten när det är mindre än två år. Åren räknas ur hela dygn,
// så några sekunder över två dygn är två år och inte tre (steg 12.1.225)
export function forloppText(span: number, gatt: number) {
  const f = Math.min(1, gatt / span), arN = Math.max(1, Math.floor(span / DAY)), arK = Math.min(arN, Math.floor(gatt / DAY) + 1);
  return `${arN >= 2 ? `År ${arK} av ${arN} · ` : ''}${Math.round(f * 100)} %`;
}
export const spolaText = (pa: boolean) => pa ? '{sym_oga} Dölj byn' : '{sym_oga} Se byn spolas fram'; // (steg 11.1.64)
export function ikappHtml(spola: boolean, kanSpola = true) {
  return `<p class="ovLead">Byn har levt vidare medan du var borta.</p><div class="prog"><div id="progBar"></div></div><p class="muted" id="progTxt"></p>${kanSpola ? `<div class="ovKnappar"><button id="ovSpola" class="ghost" type="button" aria-pressed="${spola}">${spolaText(spola)}</button></div>` : ''}`;
}

// tiden i verkligheten (en dag är ett år i spelet), efter tiden i spelet i sammanfattningen
function verkligTid(ms: number) {
  // hela tal (steg 12.1.120); en tid under en timme skrivs i minuter och under ett dygn i timmar, som den är (steg 12.1.225)
  const d = Math.round(ms / DAY), h = Math.round(ms / HOUR), min = Math.max(1, Math.round(ms * 60 / HOUR));
  return ms >= DAY ? (d === 1 ? 'en dag' : `${talOrd(d)} dagar`) : ms >= HOUR ? (h === 1 ? 'en timme' : `${talOrd(Math.min(23, h))} timmar`) : min === 1 ? 'en minut' : `${talOrd(Math.min(59, min))} minuter`;
}
// berättelsen fortsätter (steg 16.1.17): rutan får klassen mer när den har mer att rulla, efter ritningen, och tappar den när
// man rullat till slutet. Med mer tonar nederkanten bort och raden ▼ Fler år syns under (template.html)
export function merAttRulla(rot: ParentNode) {
  const el = rot.querySelector<HTMLElement>('.ovBerattelse');
  if (!el) return;
  const kolla = () => el.classList.toggle('mer', el.scrollTop + el.clientHeight < el.scrollHeight - 2);
  el.addEventListener('scroll', kolla, { passive: true });
  requestAnimationFrame(kolla);
}
export function bortaHtml(b: Borta) {
  const fodda = (s.stat?.fodda ?? 0) - b.fodda, doda = (s.stat?.doda ?? 0) - b.doda;
  // den verkliga tiden och tiden i spelet (ett dygn är ett år); berättelsen under säger vad som hänt under åren (steg 12.1.120–12.1.121)
  const yrs = spelTid(s.now - b.fran); // tiden i spelet som den är, också under en månad (steg 12.1.225)
  const n = olasta(s);
  const ber = bortaBerattelse(s, b).map(p => `<p class="ovBer">${p.split('\n').map(esc).join('<br>')}</p>`).join('');
  return `
    <p class="ovLead">Du var borta i ${verkligTid(s.now - b.fran)} (${yrs} i spelet).</p>
    <div class="ovBerattelse">${ber}</div><p class="ovFler muted small" aria-hidden="true">▼ Fler år</p>
    <p class="muted">${fodda} födda · ${doda} döda · ${living(s).length} lever nu i byn · ${kronikaLank('', 'I krönikan', kalender(s, b.fran).ar)}</p>
    <p class="ovNotiser">{sym_notis} ${n ? `${n} ${n === 1 ? 'ny notis' : 'nya notiser'}` : 'Inga nya notiser'}</p>
    <div class="ovKnappar">${n ? '<button id="ovNotiser" class="primary" type="button" data-notis="visa">Läs notiserna</button>' : ''}
    <button id="ovClose" class="${n ? 'ghost' : 'primary'}" type="button">Till byn</button></div>`;
}
