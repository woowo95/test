// Kontrollerna av texterna (steg 4.5.1.2): det som är fel i en text som spelet skrivit. Används av npm run texter (alla fel
// i texter.txt) och av vakten i korBy (kor.ts), som larmar när en text som skrivs är fel, så att nya texter inte blir sämre.
// En kontroll är en rad i registret KONTROLLER: vad den heter och vad den hittar i texten (och fälten den fylldes med).
// titta(s) skriver de texter som bara visas när man trycker på något, som om någon tittade (beskrivningen av en person,
// samtalet, relationerna och sakernas berättelser).
//
// Ur den långa kodkartan (steg 16.1.47):
// Kontrollerna av texterna (steg 4.5.1.2): registret `KONTROLLER` (tomma luckor, stor och liten bokstav, samma ord två
// gånger, fel pronomen, en/ett efter `ett` i SAKER och STATIONER, nya ord, noll av något och ett namn med liten bokstav
// i genitiv, steg 12.1.50) och `STIL` (upprepningar, långa meningar), `kollaText` och `titta` (skriver texterna som bara
// visas när man trycker, också handeln vid filten, framträdandet, matchen och sammanfattningen efter tiden borta, steg
// 12.1.122). Texterna utanför mallarna (loggen, krönikan, notiserna, tankarna, dagboken) kommer med platsen -2 och
// kontrolleras som hela meningar (steg 12.1.118).
import { personRader, State, alive, byId, living } from '../sim';
import { BERATTELSER, Fyllning, Variant, beskrivning, pratText, relationText, sakBerattelse } from '../sim/berattelser';
import { SAKER, sakNamn } from '../sim/saker';
import { STATIONER } from '../sim/stationer';
import { DAY, framBerattelse, handelBerattelse, matchBerattelse } from '../sim';
import { bortaBerattelse } from '../ui/borta';

// ord som inte fanns på järnåldern
const NYA_ORD = ['procent', 'kilo', 'kilogram', 'meter', 'centimeter', 'minut', 'minuter', 'minuten', 'sekund', 'sekunder', 'klockan', 'okej', 'ok', 'jobb', 'jobbet', 'jobba', 'jobbar', 'kille', 'tjej', 'pengar', 'kronor', 'socker', 'potatis', 'kaffe', 'papper', 'dator', 'krut', 'gevär', 'telefon', 'bil', 'tåg', 'fabrik', 'polis', 'kontor', 'skola', 'skolan', 'stress', 'semester', 'cigarett', 'tobak', 'glasögon'];
const NYA = new RegExp(`(^|[^\\p{L}])(${NYA_ORD.join('|')})(?=[^\\p{L}]|$)`, 'iu');
// sakernas och stationernas namn efter genus (ett rep, en korg), med gemen bokstav
const ord = (l: { namn: string; ett?: true }[], ett: boolean) => l.filter(d => !!d.ett === ett).map(d => d.namn.toLowerCase());
const reg = [...Object.values(SAKER).filter(d => d !== undefined), ...Object.values(STATIONER)] as { namn: string; ett?: true }[];
const ETT = ord(reg, true), EN = ord(reg, false);
const efter = (artikel: string, l: string[]) => new RegExp(`(^|[^\\p{L}])${artikel} (\\p{L}+ )?(${l.join('|')})(?=[^\\p{L}]|$)`, 'iu');
const FEL_ETT = efter('ett', EN), FEL_EN = efter('en', ETT);
// måttord mellan artikeln och saken: "en bit harkött", "ett par skor" (artikeln hör till måttet, ordlagret ord.ts)
const MATT = new Set(['bit', 'famn', 'klump', 'tuva', 'näve', 'par', 'stycke', 'knippe', 'liten', 'stort', 'mycket']);
// adjektiv som slutar på t också i en-form (en trött, en vit)
const T_ADJ = new Set(['trött', 'vit', 'söt', 'våt', 'het', 'fet', 'lätt', 'rätt', 'tätt', 'flat', 'stolt', 'kort', 'hårt', 'svart', 'tyst', 'snabbt', 'mätt', 'sist', 'först', 'bäst', 'störst', 'minst', 'mest', 'lägst', 'högst', 'yngst', 'äldst', 'fast', 'kvickt', 'lat', 'blöt', 'glatt', 'brant', 'tjockt', 'grått', 'rått', 'gott', 'ett']);

const person = ['hen', 'honom', 'hans'] as const;
const FORM: Record<string, Record<typeof person[number], string>> = { m: { hen: 'han', honom: 'honom', hans: 'hans' }, k: { hen: 'hon', honom: 'henne', hans: 'hennes' } };

export interface Kontroll { id: string; namn: string; hitta: (t: string, f: Fyllning, kon: (namn: string) => string | undefined, start: boolean) => string | undefined }
// ett tal som byts mot ett annat (k_lagtal): "blev 200 i stället för 150", "från 150 till ingen". Står ett ord efter det andra talet är det ett antal (från 3 till 5 invånare)
const TALBYTE = /(^|[^\p{L}])(blev \d+ i stället för|från \d+ till) (ingen|\d+)(?=[.,;!?]|$)/giu;
export const KONTROLLER: Kontroll[] = [
  { id: 'lucka', namn: 'En tom lucka', hitta: t => /undefined|NaN|null|\{|\}/.exec(t)?.[0] ?? (/ {2}|^ | $| [,.:;!?]/.test(t) ? 'mellanslag' : /[,.:;]{2}/.test(t.replace(/\.\.\./g, '')) ? 'dubbla tecken' : undefined) },
  { id: 'versal', namn: 'Stor bokstav mitt i ett ord, eller liten i början av en mening', hitta: (t, _f, _k, start) => /\p{Ll}\p{Lu}/u.exec(t)?.[0] ?? /[.!?] \p{Ll}/u.exec(t)?.[0] ?? (start ? /^\p{Ll}/u.exec(t)?.[0] : undefined) },
  { id: 'dubbelord', namn: 'Samma ord två gånger i rad', hitta: t => [...t.matchAll(/(^|[^\p{L}])(\p{L}+)(?=([ ,]+)(\p{L}+)(?=[^\p{L}]|$)(?! den (?:yngre|äldre)))/giu)].find(m => m[2].toLowerCase() === m[4].toLowerCase() && !(m[2] !== m[4] && m.index! + m[1].length > 0))?.[2] }, // (två med samma namn i en uppräkning, "Frörhild, Frörhild den yngre", är inget dubbelord, och inte heller ett namn mitt i meningen före ett ord som låter likadant: "nu kan Vika vika")
  { id: 'pronomen', namn: 'Fel pronomen (han eller hon)', hitta: (_, f, kon) => {
    const k = typeof f.namn === 'string' ? kon(f.namn) : undefined;
    if (!k) return undefined;
    for (const p of person) { const v = f[p]; if (typeof v === 'string' && v.toLowerCase() !== FORM[k][p]) return `${f.namn}: ${v}`; }
    return undefined;
  } },
  { id: 'genus', namn: 'En eller ett, eller adjektivets form, efter ordets genus', hitta: t => {
    for (const re of [FEL_ETT, FEL_EN]) { const a = re.exec(t); if (a && !MATT.has((a[2] ?? '').trim().toLowerCase())) return a[0].trim(); }
    const m = new RegExp(`(^|[^\\p{L}])en (\\p{L}+t) (${EN.join('|')})(?=[^\\p{L}]|$)`, 'iu').exec(t);
    return m && !T_ADJ.has(m[2].toLowerCase()) && !MATT.has(m[2].toLowerCase()) ? m[0].trim() : undefined; // "en bit näver": måttet slutar på t
  } },
  { id: 'nyttOrd', namn: 'Ett ord som inte fanns på järnåldern', hitta: t => NYA.exec(t)?.[2] },
  // ordlagret (steg 6.7.1, src/sim/ord.ts): det simuleringen vet ska inte stå som rådata i texten
  { id: 'hen', namn: 'hen, hens eller henom om en viss person', hitta: t => /(^|[^\p{L}])(hen|hens|henom)(?=[^\p{L}]|$)/iu.exec(t)?.[2] },
  { id: 'artikel', namn: 'Ett rykte utan en framför (som lögnare, är tjuv)', hitta: t => ARTIKEL.exec(t)?.[0].trim() },
  { id: 'andelse', namn: 'En ändelse hängd på ett namn (Lerkrukaen, väggbrädeen)', hitta: (t, f) => {
    const namn = Object.values(f).filter((v): v is string => typeof v === 'string' && /^\p{Lu}/u.test(v));
    for (const n of namn) if (/[ae]$/.test(n) && [...t.matchAll(new RegExp(`${n}(en|n|na|et)(?=[^\\p{L}]|$)`, 'gu'))].some(m => !VANLIGA.has(m[0].toLowerCase()) && !namn.some(v => new RegExp(`(^|[^\\p{L}])${m[0]}(?=[^\\p{L}]|$)`, 'u').test(v)))) return n; // Arka och Arkan är två namn, också i samma fält (Ragma och Ulvan)
    return [...t.matchAll(/\p{L}*\p{Ll}(aen|een|aet|eet)(?=[^\p{L}]|$)/gu)].find(m => !/^(ört)?teet$/iu.test(m[0]))?.[0]; // teet är te i bestämd form
  } },
  { id: 'siffra', namn: 'En siffra före ett ord (1 rutor, efter 3 försök); utom ålder, år, årtal och ett namn med nummer (Hydda 2)', hitta: hel => { const t = hel.replace(TALBYTE, '$1'), m = /(^|[^\p{L}\d.,])(\d+) (\p{L}+)/u.exec(t); return m && !/^(år|års|dygn|timmar|timme|kg)$/u.test(m[3]) && !/(^|[^\p{L}])år $/iu.test(t.slice(0, m.index + m[1].length)) && !/\p{Lu}\p{Ll}+ $/u.test(t.slice(0, m.index + m[1].length)) ? `${m[2]} ${m[3]}` : undefined; } }, // "år 17 dog" är ett årtal
  // noll av något (steg 12.1.50): "bygga ut huset med 0 rutor"; "under noll" och "från noll" är inget antal
  { id: 'noll', namn: 'Noll av något (med 0 rutor, noll stycken)', hitta: t => { const m = /(^|[^\p{L}\d.,])(0|noll) (\p{L}+)/iu.exec(t); return m && !/(^|[^\p{L}])(under|över|från|till|mot) $/iu.test(t.slice(0, m.index + m[1].length)) ? `${m[2]} ${m[3]}` : undefined; } },
  // ett namn med liten bokstav (steg 12.1.50): "ylvgerds hus". Bara i genitiv, eftersom ett kort namn kan vara ett vanligt ord (Alla, Torka)
  { id: 'litetNamn', namn: 'Ett namn med liten bokstav (ylvgerds hus)', hitta: (t, _f, kon) => { for (const m of t.matchAll(/(^|[^\p{L}])(\p{Ll}\p{L}{3,})s (?=\p{L})/gu)) { const n = m[2][0].toUpperCase() + m[2].slice(1); if (kon(n) !== undefined) return `${m[2]}s`; } return undefined; } },
  { id: 'ochoch', namn: 'Namn fogade med och … och (A och B och C)', hitta: t => /(\p{Lu}\p{Ll}+) och (\p{Lu}\p{Ll}+) och (\p{Lu}\p{Ll}+)/u.exec(t)?.[0] },
];
// formulär (steg 15.1.119): ett kolon efter ett substantiv i början av en mening ("Härkomst:", "Partner:") och gränssnittets
// ord i berättande text låter som en tabell och inte som en berättare
const FORMORD = /(^|[^\p{L}])(binamn|binamnet|partner|partnern|färdighet|färdigheten|genomsnitt|genomsnittet|genomsnittlig|genomsnittliga|omdöme|omdömet)(?=[^\p{L}]|$)/iu;
KONTROLLER.push({ id: 'formular', namn: 'Formulärets språk: kolon efter ett ord i början av en mening, eller gränssnittets ord (partner, färdighet, omdöme)', hitta: t => /(^|[.!?] )(\p{Lu}\p{Ll}+):/u.exec(t)?.[2] ?? FORMORD.exec(t)?.[2] });
// vanliga ord som råkar vara ett namn med en ändelse (Inge + n = Ingen)
const VANLIGA = new Set(['ingen', 'inget', 'inga']);
const ARTIKEL = new RegExp(`(^|[^\\p{L}])(som|är|var) (lögnare|tjuv|klåpare|vargdödare)(?=[^\\p{L}]|$)`, 'iu');
// fel som bara gäller en hel beskrivning eller en lång text: upprepningar och för långa meningar. De skrivs i texter.txt
export const STIL: Kontroll[] = [
  { id: 'sammaMening', namn: 'Samma mening två gånger', hitta: t => { const m = meningar(t); return m.find((x, i) => m.indexOf(x) !== i); } },
  { id: 'sammaBorjan', namn: 'Samma början på två meningar (ett namn som Yrkan den yngre är ett ord)', hitta: t => { const b = meningar(t).map(x => x.replace(/ den (yngre|andre)\b/g, '_den_$1').split(' ').slice(0, 2).join(' ').toLowerCase()); return b.find((x, i) => b.indexOf(x) !== i && x.includes(' ')); } },
  { id: 'lang', namn: 'En för lång mening (fler än 30 ord)', hitta: t => meningar(t).find(x => x.split(' ').length > 30)?.slice(0, 60) },
];
const meningar = (t: string) => t.split(/(?<=[.!?])\s+/).map(x => x.trim()).filter(Boolean);

// könet hos den som heter namn i byn, om alla med det namnet har samma
// folket i huvudbyn och i de väckta byarna (steg 11.13.1), vars texter också hörs: samma namn med olika kön ger inget svar
export function konI(s: State) {
  return (namn: string) => { const l = [s, ...s.vackta ?? []].flatMap(b => b.people).filter(p => p.name === namn); return l.length && l.every(p => p.sex === l[0].sex) ? l[0].sex : undefined; };
}
// felen i en text: kontrollernas id och det som hittades
// start: texten är en hel mening som ska börja med stor bokstav (beskrivningen och dess delar får den i mening())
export function kollaText(t: string, f: Fyllning, kon: (namn: string) => string | undefined, stil = false, start = false) {
  const ut: { id: string; vad: string }[] = [];
  for (const k of stil ? [...KONTROLLER, ...STIL] : KONTROLLER) { const v = k.hitta(t, f, kon, start); if (v !== undefined) ut.push({ id: k.id, vad: v }); }
  return ut;
}

// skriver de texter som bara visas när man trycker på något, för alla i byn och alla saker med ett minne
export function titta(s: State) {
  for (const p of living(s)) {
    beskrivning(s, p); pratText(s, p); personRader(s, p); // personens händelser (steg 9.2.108)
    for (const k in s.rels) {
      const [a, b] = k.split('-').map(Number);
      if (a !== p.id && b !== p.id) continue;
      const q = byId(s, a === p.id ? b : a);
      if (q && alive(q)) relationText(s, p, q, s.rels[k]);
    }
  }
  for (const p of s.people.filter(p => !alive(p)).slice(-5)) beskrivning(s, p);
  for (const t of s.ting ?? []) if (t.ber) sakBerattelse(s, t, sakNamn(t.k));
  for (const st of s.stationer ?? []) if (st.ber) sakBerattelse(s, st, (STATIONER as Record<string, { namn: string }>)[st.k]?.namn ?? st.k);
  // det som skrivs när spelaren öppnar en affär, ett framträdande, en match och sammanfattningen efter tiden borta (steg 12.1.122)
  for (const b of [...s.log.map(e => e.byte), ...s.people.flatMap(p => p.byten ?? []), ...(s.handlare?.bytt ?? []).map(x => x.m)]) if (b) handelBerattelse(s, b); // samma ställen som fliken läser (byteMinne i ui/flikar/filt.ts)
  for (const m of s.framtradanden ?? []) framBerattelse(s, m);
  for (const m of s.matcher ?? []) matchBerattelse(s, m);
  const kr = s.hist?.kronika ?? [];
  for (const d of [0.2, 1, 3, 9]) {
    const fran = s.now - d * DAY;
    if (fran <= s.founded) continue;
    const sedan = (slag: string) => kr.filter(k => k[0] >= fran && k[2] === slag).length; // födda och döda sedan dess, ur krönikan
    bortaBerattelse(s, { fran, fodda: (s.stat?.fodda ?? 0) - sedan('k_fodd'), doda: (s.stat?.doda ?? 0) - sedan('k_dog') - sedan('k_dogSpad') - sedan('k_svalt') });
  }
}

// ---------- kontrollerna av mallarna (steg 15.1.119) ----------
// De läser registret BERATTELSER, inte texterna: två varianter som säger samma sak med andra ord (omskrivning), och en variant
// som nämner elden, kvällen eller natten, snön, kylan eller regnet utan ett villkor på det fältet (läge). npm run texter skriver larmen
const SMAORD = new Set(['och', 'men', 'att', 'som', 'det', 'den', 'de', 'en', 'ett', 'är', 'var', 'har', 'hade', 'han', 'hon', 'hen', 'honom', 'henne', 'hans', 'hennes', 'sin', 'sitt', 'sina', 'i', 'på', 'av', 'till', 'med', 'för', 'om', 'från', 'när', 'så', 'nu', 'än', 'inte', 'också', 'även', 'bara', 'mest', 'mer', 'alla', 'byn', 'byns', 'sig', 'vid', 'efter', 'under', 'över', 'blev', 'kan', 'ska', 'skulle', 'där', 'här', 'man', 'något', 'någon', 'dem', 'deras', 'vad', 'vem', 'ännu', 'redan', 'fortfarande']);
const text = (v: Variant) => typeof v === 'string' ? v : v.t;
const villkor = (v: Variant) => typeof v === 'string' ? '' : v.om.toString().replace(/\s+/g, ' ');
const falt = (v: Variant) => [...text(v).matchAll(/\{(\w+)\}/g)].map(m => m[1].toLowerCase()).sort().join(',');
const innehall = (v: Variant) => [...new Set(text(v).replace(/\{\w+\}s?/g, ' ').toLowerCase().split(/[^\p{L}]+/u).filter(o => o.length > 2 && !SMAORD.has(o)))].sort().join(' ');
// läget: orden och fältet som villkoret ska läsa
const LAGE: [RegExp, RegExp, string][] = [
  [/(^|[^\p{L}])(elden|eldens|elds)(?=[^\p{L}]|$)/iu, /\.eld\b|\beld\b/, 'eld'],
  [/(^|[^\p{L}])(kväll|kvällen|natt|natten|nattens)(?=[^\p{L}]|$)/iu, /\.natt\b|\bnatt\b/, 'natt'],
  [/(^|[^\p{L}])(snö|snön|snöns)(?=[^\p{L}]|$)/iu, /\.sno\b|\bsno\b/, 'sno'],
  [/(^|[^\p{L}])(kyla|kylan|kallt)(?=[^\p{L}]|$)/iu, /\.kallt\b|\bkallt\b|\.arstid\b/, 'kallt'],
  [/(^|[^\p{L}])(regn|regnet|regnade)(?=[^\p{L}]|$)/iu, /\.regn\b|\bregn\b/, 'regn'],
];
export interface MallLarm { id: string; mall: string; vad: string }
export type Register = Record<string, Variant[]>;
export const MALLKOLL: { id: string; namn: string; hitta: (reg?: Register) => MallLarm[] }[] = [
  { id: 'omskrivning', namn: 'Två varianter i samma mall med samma fält, samma villkor och samma innehållsord', hitta: (reg: Register = BERATTELSER) => {
    const ut: MallLarm[] = [];
    for (const [m, v] of Object.entries(reg)) {
      const nyck = new Map<string, number>();
      v.forEach((x, i) => { const k = `${falt(x)}|${villkor(x)}|${innehall(x)}`; const j = nyck.get(k); if (j !== undefined) ut.push({ id: 'omskrivning', mall: m, vad: `[${j}] och [${i}]: ${text(x)}` }); else nyck.set(k, i); });
    }
    return ut;
  } },
  { id: 'lage', namn: 'En variant som nämner elden, natten, snön, kylan eller regnet utan villkor på det fältet', hitta: (reg: Register = BERATTELSER) => {
    const ut: MallLarm[] = [];
    for (const [m, v] of Object.entries(reg)) v.forEach((x, i) => {
      for (const [ord, fält, namn] of LAGE) if (ord.test(text(x)) && !fält.test(villkor(x))) ut.push({ id: 'lage', mall: m, vad: `[${i}] ${namn}: ${text(x)}` });
    });
    return ut;
  } },
];
