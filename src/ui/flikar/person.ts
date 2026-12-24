import { styck } from '../../sim/ord';
import { gen } from '../../sim/ord';
import { areaCenter, larmRollNu, LARMHOT, ROLLNAMN, blodSteg, BLODSTEG, tidKvar, VARD, vardNasta, sjukText, personRader, PERSONLOGG, gastLever, varmeText, hallerOrd } from '../../sim';
import { kvOf, paSigVikt, klanById, FORMAGOR, gangDelar, HALSA, Kroppsdel, KROPPSDELAR, NARING, NARINGAR, NARINGBAL, NARINGFAKTORER, naringVillkor, bristGrad, bristerNu, frysFaktor, naringNu, sjunker, skorbjugg, vilaTim, TORST, blodning, delSkada, halsa, skadeLista, skadeText, smarta, torstDelar } from '../../sim';
import { vana, pratText, relationText, beskrivning, binamnInfo, INTRYCK, Intryck, IntryckTyp, anseendeText, arvAnseende, intryckOm, LARDOMAR, LKind, anseendeSym, dodSymbol, intryckText, samlatIntryck, SKILL_STAT, gjortDygn, ACTS, ALDER, Act, DAY, Lardom, HUMOR, SKILL_GOR, STAT_GOR, Skill, Stat, coldOf, halsaLage, hearthOf, living, roomAt, temperature, varmeDelar, varmeRaknas, viloSlag, viloTak, takEffekt, SLAG, SLAG_TECKEN, Person, KUNSKAPER, SKILLS, SKILL_NAMES, STATS, STAT_NAMES, SEDER, SED_LIST, sedOppen, TEKNIK, BYN, formogenhetDelar, Ting, halvKlar, ageOf, alive, byId, childrenOf, drar, heldBy, ownedBy, PLATSER, PLATS_LIST, Plats, handOrkar, handPlatser, capacity, kvNamn, handerFor, load, utrustning, bordaIHander, type IHanden, viktOf, SAKER, ownedStock, sakNamn, slagIkon, tingNamn, STACK, describe, duty, habitShare, habitTotal, KROPP, kortTal, moodOf, REL, relKey, relTyper, stat, timeLabel, vidBordet, upplevelseText, uppEffekt, vuxenUpp, Upplevelse, yrkeNamn, andlighet, troOf, tolkning, teckenText, troNamn, gastRelationer, actIkon, utbIkon, AMNEN, type ByteMinne, type GastRel, type Rel, type Slakting, stacksOf, grundvarde, housesOf, husVarde, ActDef, SKIVOR, formogenhetTing, VATSKOR } from '../../sim';
import { gorText } from '../jakt';
import { figurSvg, portrattImg } from '../folkbild';
import { FARGER, farg } from '../../palett';
import { skapad } from '../utseende';
import { hasIcon, iconImg, kvSvg, tecknet } from '../../ikoner';
import { framstegSvg, ringSvg, tartFarg, tartSvg, vagSvg } from '../framsteg';
import { gravidDel, gravidKvar } from '../../sim/steg';
import { LAG, amneIkon, byteKnapp, hallCirkel, kvOrd, clockTxt, ansStapel, ansTecken, fmtN, bar, cap, carryTxt, durTxt, esc, fallUt, hjalpKnapp, kvKnapp, hjalpOppen, hjalpText, moodWord, pLink, prickar, relWord, sickNow, tempBar, tempOrd, trend, trendD, opOrd, tioSkala, varorSym } from '../hjalp';
import { s, ui, uppgiftVid } from '../lage';
import { tekInfo } from './teknik';
import { HANT_SKILLS, KUNNA, fartAv, hantSkill, pliktDelar, VANA_AR, ylleYtter } from '../../sim';
import { fritidLista } from './fram';
import { gastById, gastRad, type Gast } from '../gaster';
import { pratNu } from '../prat';
import type { Flik } from '../panel';
import { visaPaKartan } from '../notiser';

// allt om den valda personen i fem flikar (steg 5.3.4.1, registret FLIKAR): Om (presentationen, egenskaperna och tiden),
// Kropp (behoven och hälsan), Saker (utrustningen och förmögenheten), Människor (relationerna och ryktena) och Kunskap.
// Varje flik är delar ur registret DELAR med en rubrik var. Namnet och vad hen gör just nu står alltid överst
export const person: Flik = {
  namn: 'Person',
  html() {
    const g = gastById(ui.selected); // handlaren eller en rövare (steg 4.5.4.12): en person med alla flikar (steg 9.2.114)
    const p = g?.p ?? byId(s, ui.selected);
    if ((!p || (p.gast && !g)) && ui.selected !== undefined && ui.selected < 0) return '<p class="muted">Hen har lämnat byn.</p>';
    if (!p) return `<p class="muted">Tryck på en person på kartan eller i listan för att se allt om hen.</p>`;
    const lever = g ? gastLever(p) : alive(p);
    const { flikar, flik, delar } = valda(d => lever || !d.levande);
    const med = lever ? pratNu(p)?.med : undefined; // samma svar som bubblan på kartan, också för en gäst (ui/prat.ts)
    const status = g ? (lever ? `${statusRad(p, med)}${p.task && gorText(p, p.task) === g.gor ? '' : ` <span class="muted">· ${esc(g.gor)}</span>`}` : `Dog ${p.cause ?? ''}`) : alive(p) ? statusRad(p, med) : p.died !== undefined ? `Dog ${p.cause} (${timeLabel(s, p.died)})` : `Flyttade från byn (${timeLabel(s, p.left!)})${p.flyttSkal?.text ? `. ${esc(p.flyttSkal.text)}` : ''}`; // skälet (B.42)
    // huvudet står still (steg 11.1.41): namnet, öknamnet eller titeln, ålder och yrke, märkena och det hen gör, en rad var och
    // alltid lika många rader, så att inget flyttar sig när man byter person. Det hen gör klipps med tre punkter, och ett tryck
    // visar hela texten och skälet
    const sid = `pstat-${p.id}`, hel = hjalpOppen(sid), why = lever && !g ? uppgiftVid(p)?.why : undefined;
    const bi = g ? `<span class="muted small">${esc(g.sort.toLowerCase())}</span>` : binamnHtml(p).trim();
    const marken = `${alive(p) ? prickar(p) : ''}${g ? '' : anseende(p)}`.trim();
    return `
      <div class="phead">${portrattImg(skapad(s, p), "big stor")}<div class="phuvud"><h2><span class="pnamn" data-passa="11">${esc(p.name)}</span>${lever ? `<button type="button" class="oga${ui.follow === p.id ? ' sel' : ''}" data-folj="${p.id}" title="Följ ${esc(p.name)} med kartan (som att trycka två gånger på porträttet)" aria-label="Följ med kartan">{sym_oga}</button>` : ''}</h2>
      <p class="binamnrad">${bi || '&nbsp;'}</p>${g ? '' : binamnForkl(p)}
      <p class="pfakta">${[pFakta(p), g?.fran ? `från ${esc(g.fran)}` : ''].filter(Boolean).join(' · ') || '&nbsp;'}</p><p class="pmarken">${marken || '&nbsp;'}</p>
      <p class="status klick${hel ? ' hel' : ''}" ${fallUt(sid)} title="${esc(hel ? 'Tryck för att korta' : 'Tryck för hela texten och skälet')}">${status}</p>${hel && why ? `<p class="muted small pskal">${esc(why)}</p>` : ''}</div></div>
      ${flikRad(flikar, flik, p)}
      ${delar.length === 1 ? ensamDel(flik, delar[0].html(p) + (g && delar[0].gast ? delar[0].gast(g) : '')) : delar.map((d, i) => delHtml(d, i, d.kort?.(p), () => d.html(p) + (g && d.gast ? d.gast(g) : ''))).join('')}`;
  },
  klick(el) {
    const ln = el.closest<HTMLElement>('[data-lnal]'); // en lärdoms plats: kameran dit och en nål på kartan, ett tryck till tar bort nålen (steg 10.2.63)
    if (ln) { const a = Number(ln.dataset.lnal); if (ui.nal?.a === a) ui.nal = undefined; else { const c = areaCenter(a); ui.nal = { a, ...c }; visaPaKartan(c.x, c.y, 6); } return true; }
    const f = el.closest<HTMLElement>('[data-pfall]'); // en dels rubrik: fäll ut eller ihop (steg 5.3.4.2)
    if (f) { const id = f.dataset.pfall!; ui.personFall[id] = !utfalld(id, f.dataset.forst === '1'); return true; }
    const b = el.closest<HTMLElement>('[data-pdel]');
    if (!b) return false;
    ui.personDel = b.dataset.pdel!;
    return true;
  },
};

// underflikarna i personrutan: symbolen på knappen, namnet (vid musen och som rubrik) och innehållet.
// levande = visas bara för den som lever (en död eller utflyttad har inga behov och lägger ingen tid på något).
// gast = det som är särskilt för en gäst (gaster.ts), efter det som står för alla (steg 9.2.114)
// kort = sammanfattningen på rubriken (steg 5.3.4.2), som syns också när delen är hopfälld
interface Del { id: string; tecken: string; namn: string; levande?: true; html(p: Person): string; kort?(p: Person): string; gast?(g: Gast): string }
interface PFlik { id: string; tecken: string; namn: string; delar: string[]; fel?: (p: Person) => boolean } // fel = en röd prick på symbolen (steg 11.1.44)
// åtta flikar (steg 11.1.44): Översikt, Behov, Egenskaper, Hälsa, Saker, Människor, Kunskap och Händelser
const FLIKAR: PFlik[] = [
  { id: 'om', tecken: '🪪', namn: 'Översikt', delar: ['pres'] },
  { id: 'behov', tecken: '{sym_energi}', namn: 'Behov', delar: ['behov', 'tid'] },
  { id: 'egen', tecken: '{sym_egenskaper}', namn: 'Egenskaper', delar: ['egen'] }, // en egen flik igen (steg 6.9.10)
  { id: 'halsa', tecken: '❤️', namn: 'Hälsa', delar: ['halsa'], fel: p => alive(p) && (skadeLista(p, s.now).length > 0 || sickNow(p) || ['svalt', 'frys', 'torst'].includes(halsaLage(p, s.now) ?? '') || bristerNu(p).length > 0) },
  { id: 'saker', tecken: '🎒', namn: 'Saker', delar: ['utr', 'form'] },
  { id: 'folk', tecken: '👥', namn: 'Människor', delar: ['rel', 'ryk'] },
  { id: 'kun', tecken: '🧠', namn: 'Kunskap', delar: ['kun'] },
  { id: 'logg', tecken: '📜', namn: 'Händelser', delar: ['liv', 'hand'] }, // personens händelselogg i en egen flik: byten, framträdanden, matcher och det viktiga (steg 10.2.61)
];
// flikarna som har något att visa, den öppna (ui.personDel är fliken eller en del i den) och dess delar
function valda(finns: (d: Del) => boolean) {
  const delarI = (f: PFlik) => f.delar.map(id => DELAR.find(d => d.id === id)!).filter(finns);
  const flikar = FLIKAR.filter(f => delarI(f).length);
  const flik = flikar.find(f => f.id === ui.personDel || f.delar.includes(ui.personDel)) ?? flikar[0];
  return { flikar, flik, delar: delarI(flik) };
}
// en del: rubriken med symbolen, namnet och sammanfattningen, och resten när den är utfälld (steg 5.3.4.2).
// Fliken minns vad som är utfällt (ui.personFall); från början är flikens första del utfälld (och den man valt) och de andra hopfällda
const utfalld = (id: string, forst: boolean) => ui.personFall[id] ?? forst;
function delHtml(d: Del, i: number, kort: string | undefined, html: () => string) {
  const forst = i === 0 || ui.personDel === d.id, ut = utfalld(d.id, forst); // en del man valt direkt är också utfälld från början
  return `<h3 class="delrub klick falla" data-pfall="${d.id}" data-forst="${forst ? 1 : 0}" role="button" tabindex="0" aria-expanded="${ut}" title="${ut ? 'Tryck för att fälla ihop' : 'Tryck för att fälla ut'}"><span class="dtk">${d.tecken}</span>${d.namn}${kort ? `<span class="kort">${kort}</span>` : ''}</h3>${ut ? `<div class="delinne">${html()}</div>` : ''}`;
}
const flikRad = (delar: PFlik[], del: PFlik, p: Person) => `<div class="pdelar" role="tablist">${delar.map(d => { const fel = d.fel?.(p); return `<button type="button" role="tab" data-pdel="${d.id}" aria-selected="${d === del}" title="${d.namn}${fel ? ': något är fel' : ''}" aria-label="${d.namn}">${d.tecken}${fel ? '<span class="felprick"></span>' : ''}</button>`; }).join('')}</div>`;
// en flik med bara en del (steg 11.1.44): ingen delrubrik, flikens namn står som rubrik och delen är alltid utfälld
const ensamDel = (f: PFlik, html: string) => `<h3 class="flikrub">${esc(f.namn)}</h3><div class="delinne">${html}</div>`;
const DELAR: Del[] = [
  { id: 'pres', tecken: '🪪', namn: 'Presentation', html: presHtml, gast: gastPres },
  { id: 'behov', tecken: '❤️', namn: 'Behov', levande: true, html: behovHtml, kort: p => moodWord(moodOf(p, s.now)) },
  { id: 'halsa', tecken: '🩺', namn: 'Hälsa', levande: true, html: halsaHtml },
  { id: 'egen', tecken: '{sym_egenskaper}', namn: 'Egenskaper', html: egenHtml },
  { id: 'liv', tecken: '🍃', namn: 'Livet', html: livet, kort: p => { const n = p.upp?.length ?? 0; return n ? `${n} ${n === 1 ? 'upplevelse' : 'upplevelser'}` : 'Inget ännu'; } }, // barndomen och vuxenlivet (steg 11.1.45)
  { id: 'hand', tecken: '📜', namn: 'Händelser', html: handHtml, kort: p => { const n = personRader(s, p).length; return n ? `${n} ${n === 1 ? 'händelse' : 'händelser'}` : 'Inget ännu'; } }, // steg 9.2.108
  { id: 'tid', tecken: '🕓', namn: 'Tiden', levande: true, html: tidHtml, kort: tidKort, gast: gastTid },
  { id: 'utr', tecken: '🎒', namn: 'Utrustning', levande: true, html: p => gearHtml(p), kort: p => { const u = utrustning(s, p, false), n = PLATS_LIST.filter(k => u[k].ting).length; return n ? `${n} på sig` : 'Inget på sig'; } },
  { id: 'form', tecken: '💰', namn: 'Förmögenhet', html: formogenhetLista, kort: p => String(Math.round(formogenhetDelar(s, p.id).sum)) },
  { id: 'kun', tecken: '🧠', namn: 'Kunskap', html: knowledgeHtml, gast: gastKun },
  { id: 'rel', tecken: '👥', namn: 'Relationer', html: relHtml, kort: p => { const n = s.people.filter(q => q.id !== p.id && alive(q) && s.rels[relKey(p.id, q.id)]).length; return `känner ${n}`; }, gast: gastRel },
  { id: 'ryk', tecken: '🗣️', namn: 'Rykten', html: ryktenHtml, kort: p => { const a = anseendeSym(s, p.id); return a === '😇' ? 'Gott anseende' : a === '😈' ? 'Dåligt anseende' : a ? 'Blandat anseende' : 'Inget rykte'; } },
];
// sammanfattningarna (steg 5.3.4.2): det som syns på rubriken
// den som väntar barn (steg 8.1.11): i sammanfattningen överst och i fliken Hälsa, med hur långt det har gått
const gravidText = (p: Person) => gravidDel(p, s.now) === undefined ? '' : 'väntar barn';
// graviditeten som en rad i fliken Hälsa (steg 9.2.70): en stapel för hur långt den gått och ungefär när barnet väntas
function gravidRad(p: Person) {
  const d = gravidDel(p, s.now);
  if (d === undefined) return '';
  // en timme i verkligheten är en halv månad i spelet (ett dygn är ett år)
  const tim = Math.round((gravidKvar(p, s.now) ?? 0) / (DAY / 24)), man = Math.max(1, Math.round(tim / 2));
  const nar = tim < 1 ? 'inom en timme (inom en halv månad i spelet)' : `om ungefär ${tim} ${tim === 1 ? 'timme' : 'timmar'} (${man} ${man === 1 ? 'månad' : 'månader'} i spelet)`;
  return `<h3>Väntar barn</h3><dl class="kv"><dt>${iconImg('s_barn', 12)} Graviditeten</dt><dd>${bar(d)}<span>${Math.round(d * 100)} %</span></dd></dl><p class="muted">Barnet väntas ${esc(nar)}.</p>`;
}
// läker visas bara när något läker: hälsan under full (steg 16.1.26). Simuleringen (halsaLage) ändras inte
export const visatLage = (p: Person, now: number) => { const l = halsaLage(p, now); return l === 'laker' && p.health >= 1 ? undefined : l; };
export function halsaKort(p: Person) {
  const n = skadeLista(p, s.now).length, l = visatLage(p, s.now);
  const lage = l === 'svalt' ? 'svälter' : l === 'frys' ? 'fryser' : l === 'torst' ? 'törstar' : l === 'laker' ? 'läker' : '';
  return [n ? `${n} ${n === 1 ? 'skada' : 'skador'}` : '', lage, gravidText(p)].filter(Boolean).join(' · ') || 'Frisk';
}
function tidKort(p: Person) {
  const tot = habitTotal(p) - vana(p, 'sova');
  if (!(tot > 0)) return '';
  const g = HABIT_GROUPS().map(g => ({ g, v: habitShare(p, g.acts, tot) })).sort((a, b) => b.v - a.v)[0];
  return g && g.v > 0 ? `mest ${esc(g.g.name.toLowerCase())}` : '';
}

// gästens familj i hemklanen (steg 4.5.7.6, 4.5.7.7): namnen, och de som dött märkta
const slakt = (g: Gast, roll: Slakting['roll'][]) => g.liv.familj.filter(f => roll.includes(f.roll)).map(f => `${esc(f.namn)}${f.dog !== undefined ? ' <span class="muted">(död)</span>' : ''}`).join(', ') || '–';
// livet i hemklanen, år för år (steg 4.5.7.7)
function gastTid(g: Gast) {
  return !g.liv.liv.length ? '' : `<h3>I ${esc(g.fran ?? 'hemklanen')}</h3><ul class="fame">${g.liv.liv.slice().reverse().map(l => `<li><span class="muted">${l.ar} år</span> ${esc(l.text)}</li>`).join('')}</ul>`;
}
function gastKun(g: Gast) {
  return g.liv.kan.length ? `<h3>Lärt sig hemma</h3><ul class="fame">${g.liv.kan.map(k => `<li>${esc(cap(k === 'handla' ? 'handla och värdera varor' : k))}</li>`).join('')}</ul>` : '';
}
// det som är särskilt för gästens sort (rader i GASTER), familjen i hemklanen och bytena med byn
function gastPres(g: Gast) {
  return `<h3>${esc(g.sort)}</h3><p class="besk">${esc(g.liv.beskrivning)}</p><dl class="kv fam"><dt>Föräldrar</dt><dd>${slakt(g, ['mor', 'far'])}</dd><dt>Partner</dt><dd>${slakt(g, ['partner'])}</dd><dt>Barn</dt><dd>${slakt(g, ['barn'])}</dd>${g.rader.map(gastRad).join('')}</dl>${bytenHtml(g.byten)}`;
}
// bytena hen var med i (steg 4.5.4.17), de senaste först: vem som gav vad, som symboler. Handslaget visar hela bytet
function bytenHtml(b: ByteMinne[] | undefined) {
  if (!b?.length) return '';
  const sida = (namn: string, v: ByteMinne['ag']) => `${esc(namn)} ${varorSym(v, 12)}`;
  return `<h3>Byten</h3><ul class="fame">${b.slice().reverse().map(m => `<li><span class="muted">${esc(clockTxt(m.t))}</span> ${m.avbruten ? `${esc(m.an)} {sym_nej} ${esc(m.bn)}` : `${sida(m.an, m.ag)} ⇄ ${sida(m.bn, m.bg)}`}${byteKnapp(m.nr)}</li>`).join('')}</ul>`;
}
// relationerna: familjen i hemklanen (de levande först)
function gastRel(g: Gast) {
  const ORD: Record<Slakting['roll'], [string, string]> = { mor: ['Mor', 'Mor'], far: ['Far', 'Far'], syskon: ['Syster', 'Bror'], partner: ['Hustru', 'Man'], barn: ['Dotter', 'Son'] };
  const f = g.liv.familj.slice().sort((a, b) => +(a.dog !== undefined) - +(b.dog !== undefined));
  const byn = (g.rel ?? []).filter(x => alive(x.p)).sort((a, b) => (b.a?.n ?? 0) - (a.a?.n ?? 0) || Math.abs(b.r.op) - Math.abs(a.r.op)).slice(0, 10);
  return `${byn.length ? `<h3>Affärerna i byn</h3><ul class="rels">${byn.map(x => gastRelRad(pLink(x.p), x.r, x.a, x.g)).join('')}</ul>` : ''}${f.length ? `<h3>I ${esc(g.fran ?? 'hemklanen')}</h3><ul class="rels">${f.map(q => `<li><span>${esc(q.namn)}</span><span class="muted">${ORD[q.roll][q.sex === 'k' ? 0 : 1]}${q.dog !== undefined ? ', död' : ''}</span></li>`).join('')}</ul>` : ''}`;
}
// en relation mellan en gäst och en bybo (steg 4.5.7.11, gastrel.ts): ordet för vad de tycker, samtalen, affärerna, irritationen
// och lurendrejeriet, och vid musen hur mycket handlaren gillar bybon
function gastRelRad(namn: string, r: Rel, a?: GastRel, g?: number, gast?: boolean, klan?: string) {
  const irr = (a?.irr ?? 0) > 0.05, mer = [irr ? 'irriterad' : '', a?.lurad ? `lurade bybon ${a.lurad} ${a.lurad === 1 ? 'gång' : 'gånger'}` : '', a?.lurat ? `blev lurad ${a.lurat} ${a.lurat === 1 ? 'gång' : 'gånger'}` : ''].filter(Boolean).join(', ');
  const antal = [a ? `${a.n} ${a.n === 1 ? 'affär' : 'affärer'}` : '', r.talks || !a ? `${r.talks} samtal` : '', mer ? esc(mer) : ''].filter(Boolean).join(' · ');
  const title = `${opOrd(r.op)}${g === undefined ? '' : `. Handlaren ${g > 0.25 ? 'gillar' : g < -0.25 ? 'ogillar' : 'har inget särskilt emot'} bybon${g > 0.25 ? ' och kräver lite mindre' : g < -0.25 ? ' och kräver mer' : ''}`}`;
  return `<li>${namn}${gast ? ' <span class="muted small">gäst</span>' : ''}<span class="rw ${r.op < REL.osams || irr ? 'neg' : r.op > REL.vanOrd ? 'pos' : ''}" title="${esc(title)}">${opOrd(r.op)}</span><span class="muted">${antal}</span>${klan ? `<span class="muted small">${esc(klan)}</span>` : ''}</li>`;
}
// bredvid porträttet (steg 9.2.95): kön, ålder och yrke, och partnern om det finns en ("med …")
// raden bredvid porträttet: yrket och partnern. Kön och ålder står under Presentation (steg 10.2.53)
// raden i huvudet (steg 11.1.41): yrket och partnern. Åldern står en gång, i Översikt (steg 12.1.25)
function pFakta(p: Person) {
  const y = yrkeNamn(s, p), q = p.gast ? undefined : byId(s, p.partner); // gästens familj finns inte i byn (gastPres)
  return [y ? esc(y) : '', q ? `med ${pLink(q)}` : ''].filter(Boolean).join(' · ');
}
const alderNu = (p: Person) => ageOf(p, p.died ?? p.left ?? s.now); // den döda och den utflyttade har kvar åldern då
// en övertygelse: personen drar en sed minst så här mycket åt ena hållet (ett helt steg är 1, seder.ts)
const OVERTYGAD = 0.35;
// Översikt (steg 11.1.45): vem personen är och vad hen gör just nu. Beskrivningen i två meningar med resten under ▸ mer, åldern
// med kön och födelsen, yrket, familjen som små porträtt med namn, sederna hen håller som en liten våg med ett ord, det hen gör
// och varför, humöret i ett ord och en rad om hälsan som öppnar Hälsa. Gångfarten står under Hälsa och livet och händelserna
// under Händelser
function presHtml(p: Person) {
  const a = alderNu(p), kids = childrenOf(s, p), d = drar(s, p), lever = alive(p);
  const tro = SED_LIST.filter(k => sedOppen(s, k) && Math.abs(d[k]) >= OVERTYGAD).sort((x, y) => Math.abs(d[y]) - Math.abs(d[x]))
    .map(k => { const sed = SEDER[k], namn = d[k] > 0 ? sed.pos : sed.neg; return `<span class="tro" title="${esc(`${namn}. ${sed.effect}`)}">${vagSvg(Math.min(5, Math.max(1, Math.round(Math.abs(d[k]) * 5))), d[k] < 0 ? -1 : 1, 1)}${esc(namn)}</span>`; });
  const mening = beskrivning(s, p).split(/(?<=[.!?])\s+/), bid = `besk-${p.id}`, merOppen = hjalpOppen(bid);
  const besk = `<p class="besk">${esc(mening.slice(0, 2).join(' '))}${mening.length > 2 ? `${merOppen ? ' ' + esc(mening.slice(2).join(' ')) : ''} <span class="lank falla" ${fallUt(bid)}>${merOppen ? 'mindre' : 'mer'}</span>` : ''}</p>`;
  // den som dött eller flyttat står som det (steg 12.1.51), blekt
  const fam = (rel: string, qs: (Person | undefined)[]) => { const f = qs.filter((q): q is Person => !!q); return f.length ? f.map(q => { const r = q.died !== undefined ? `${rel}, död` : q.left !== undefined ? `${rel}, flyttat` : rel; return `<button type="button" class="famp${r === rel ? '' : ' borta'}" data-id="${q.id}" title="${esc(`${r}: ${q.name}`)}">${portrattImg(skapad(s, q), 'liten')}<span>${esc(q.name)}</span><small class="muted">${esc(r)}</small></button>`; }).join('') : ''; };
  const famHtml = p.gast ? '' : fam('förälder', [byId(s, p.mother), byId(s, p.father)]) + fam('partner', [byId(s, p.partner)]) + fam('barn', kids);
  const t = lever ? uppgiftVid(p) : undefined, h = halsaKort(p);
  return `${besk}<dl class="kv fam"><dt>Ålder</dt><dd>${Math.floor(a)} år · ${p.sex === 'k' ? 'kvinna' : 'man'} · född ${timeLabel(s, p.born)}${p.fran !== undefined ? ` · från ${esc(klanById(s, p.fran)?.namn ?? 'en grannklan')}` : ''}</dd>
      <dt>Yrke</dt><dd>${esc(yrkeNamn(s, p) ?? '–')}${p.tag && yrkeNamn(s, p) !== p.tag ? ` <span class="muted">(${esc(p.tag.toLowerCase())})</span>` : ''}</dd>
      ${lever ? `<dt>Gör nu</dt><dd>${statusRad(p, pratNu(p)?.med)}${t?.why ? `<br><span class="muted small">${esc(t.why)}</span>` : ''}</dd>
      <dt>Humör</dt><dd>${esc(moodWord(moodOf(p, s.now)))}</dd>
      <dt>Hälsa</dt><dd><span class="lank" data-pdel="halsa" role="button" tabindex="0" title="Öppna Hälsa">${esc(cap(h))} ▸</span></dd>` : ''}</dl>
      <h3>Familjen</h3>${famHtml ? `<div class="famrad">${famHtml}</div>` : ''}${forrFam(p) || (famHtml ? '' : `<p class="muted">${p.mother || p.father ? '–' : 'Bland de första i byn, utan familj här'}</p>`)}
      <h3>Seder hen håller</h3>${tro.length ? `<p class="trorad">${tro.join('')}</p>` : '<p class="muted">Inga seder hen håller hårt på.</p>'}`;
}
// gångfarten (steg 3.10.10, i presentationen sedan steg 9.2.28): som del av en frisk vuxens på en stig, och raderna i
// registret som ändrar den just nu (gangDelar: skadorna, bördan, marken, åldern) när man trycker på den. Rörligheten, kroppens
// förmåga, står kvar under Hälsa
function gangRad(p: Person) {
  const gf = gangDelar(s, p);
  return rad(p, 'gang', '🚶 Gångfart', `${bar(gf.fart, gf.fart < LAG.halsa ? 'low' : '')}<span>${Math.round(gf.fart * 100)} %</span>`, gf.delar.map(d => ({ namn: `${d.tecken} ${d.namn}`, v: d.v })), ' %',
    'Hur fort hen går, mot en frisk vuxen på kort gräs eller en stig. Det som drar ner farten multipliceras med varandra.');
}
// livet före besöket hos en invånare i en väckt by (steg 11.13.16, vacktliv.ts): de döda föräldrarna och händelserna, senaste först
const forrFam = (p: Person) => p.forr?.familj.length ? `<p class="muted">${p.forr.familj.map(f => `${esc(f.namn)} (${f.roll === 'mor' ? 'mor' : f.roll === 'far' ? 'far' : f.roll}, död)`).join(', ')}</p>` : '';
const forrHtml = (p: Person) => p.forr?.liv.length ? `<h3>Livet förut</h3><ul class="fame">${p.forr.liv.slice().reverse().map(l => `<li><span class="muted">${l.ar} år</span> ${esc(l.text)}</li>`).join('')}</ul>` : '';
// Livet (steg 4.1.1.2): upplevelserna från barndomen och från vuxenlivet, var för sig
function livet(p: Person) {
  // andligheten på egenskapernas skala 0 till 10 (steg 11.1.52), som i Egenskaper
  const ande = (u: Upplevelse) => u.n ? `${u.e && Object.keys(u.e).length ? ', ' : ''}Andlighet ${u.n > 0 ? '+' : '−'}${visa(Math.abs(u.n) / 5)}` : ''; // syns från början (steg 4.5.3.4)
  const rad = (u: Upplevelse) => `<li>${u.a} år: ${esc(upplevelseText(u))} <span class="muted">${esc(effektText(u.e) + ande(u))}</span></li>`;
  const barn = (p.upp ?? []).filter(u => !vuxenUpp(u)), vuxen = (p.upp ?? []).filter(vuxenUpp);
  if (!barn.length && !vuxen.length) return '<p class="muted">Inget som format hen ännu.</p>';
  return `${barn.length ? `<p class="muted">Barndomen</p><ul class="fame">${barn.map(rad).join('')}</ul>` : ''}${vuxen.length ? `<p class="muted">Vuxenlivet</p><ul class="fame">${vuxen.map(rad).join('')}</ul>` : ''}`;
}
// förmögenheten (steg 3.6.4, som en lista sedan steg 6.9.11): allt hen äger, som i ett lager: symbol, namn, antal, kvalitet,
// hållbarhet och värdet sist (ungefär i arbetstimmar, varde.ts). Redskapen och kläderna en rad var, det hen har i en annans behållare (ölet hen bryggt) en rad per behållare, andelarna i förrådet en rad
// per slag och husen. Summan står överst
function formogenhetLista(p: Person) {
  const v = (n: number) => String(Math.round(n));
  type Rad = { ikon: string; namn: string; n: string; kv: string; q?: number; c?: number; varde: number };
  const rader: Rad[] = [];
  for (const { t, inne, varde } of formogenhetTing(s, p.id)) rader.push(inne ? { ikon: iconImg(t.k, 16), namn: VATSKOR[t.inne!.v].namn, n: fmtN(t.inne!.n), kv: '', varde } : { ikon: iconImg(t.halv ? t.halv.gor : t.k, 16), namn: t.halv ? `${sakNamn(t.halv.gor)} (inte klar)` : sakNamn(t.k), n: '1', kv: t.halv ? '' : kvOrd(t), q: t.halv ? undefined : t.q, c: t.halv ? undefined : t.c, varde });
  const andel = new Map<string, { n: number; c: number }>();
  for (const a of stacksOf(s)) { const m = a.ag?.[p.id] ?? 0; if (m <= 0) continue; const x = andel.get(a.k) ?? { n: 0, c: 0 }; x.n += m; x.c += m * a.c; andel.set(a.k, x); }
  for (const [k, x] of andel) if (x.n >= 0.5) rader.push({ ikon: iconImg(k, 16), namn: sakNamn(k), n: fmtN(x.n), kv: '', c: x.c / x.n, varde: x.n * grundvarde(k) });
  for (const h of housesOf(s)) if (h.ag === p.id) rader.push({ ikon: '<span class="tecken">🏠</span>', namn: 'Hus', n: '1', kv: '', varde: husVarde(s, h) });
  rader.sort((a, b) => (ui.kvSort ? kvOf(b) - kvOf(a) : 0) || b.varde - a.varde); // efter kvaliteten med ett tryck på rubriken (steg 9.2.18)
  const sum = formogenhetDelar(s, p.id).sum;
  const skuld = p.skatteskuld ? ` <span title="Skatten hen inte kunde betala; den läggs på nästa års skatt">Skatteskuld ${v(p.skatteskuld)}.</span>` : ''; // steg 10.5.5
  if (!rader.length) return `<p class="muted">Äger inget.${skuld}</p>`;
  // kolumnrubriker och vågens symbol vid värdet (steg 11.1.49)
  const vag = tecknet('sym_vag', '⚖', 12);
  return `<p class="muted small" title="Ungefär i arbetstimmar: det det tar att skaffa eller göra sakerna">Värt ${vag} ${v(sum)} sammanlagt.${skuld} ${kvKnapp()}</p>
    <table class="agtab"><thead><tr><th></th><th>Sak</th><th class="tal">Antal</th><th>Kvalitet</th><th title="Hur mycket som är kvar innan den är utsliten">Skick</th><th class="tal" title="Värde, ungefär i arbetstimmar">${vag}</th></tr></thead><tbody>${rader.map(r => `<tr><td>${r.ikon}</td><td>${esc(r.namn)}</td><td class="tal">${r.n}</td><td>${r.kv}</td><td>${r.c === undefined ? '' : hallCirkel(r.c)}</td><td class="tal" title="Värde, ungefär i arbetstimmar">${v(r.varde)}</td></tr>`).join('')}</tbody></table>`;
}
// egenskaper och färdigheter räknas 0–20 men visas på skalan 0–10 (steg 3.10.5): bara visningen ändras
const visa = tioSkala;
// det en upplevelse gjorde med egenskaperna (steg 3.1.2, uppvaxt.ts), till exempel "Mod −1, Uthållighet +0,5"
const plusMinus = (v: number) => (v > 0 ? '+' : '−') + visa(Math.abs(v));
const effektText = (e: Partial<Record<Stat, number>>) => (Object.entries(e) as [Stat, number][]).map(([k, v]) => `${STAT_NAMES[k]} ${plusMinus(v)}`).join(', ');
// en rad med stapel som går att trycka på, eller hålla musen över: då syns vad som påverkar den just nu.
// delar = det som ändrar värdet (per timme, eller i humörpoäng när enhet är tom), mer = det som inte är en jämn takt
type Orsak = { namn: string; v: number; till?: number }; // till: när raden försvinner (humörets tankar, steg 9.2.32)
const tal = (v: number) => { const a = Math.abs(v * 100); return (v > 0 ? '+' : v < 0 ? '−' : '') + (a > 0 && a < 1 ? a.toFixed(1).replace('.', ',') : String(Math.round(a))); };
function rad(p: Person, key: string, namn: string, inner: string, delar: Orsak[], enhet: string, mer = '') {
  const id = `b-${key}-${p.id}`, d = trendD(p, key);
  const title = [...delar.map(x => `${x.namn} ${tal(x.v)}${enhet}`), mer].filter(x => x).join(', ');
  const lista = delar.length ? `<ul class="thoughts">${delar.map(x => `<li class="${x.v < 0 ? 'neg' : 'pos'}"${x.till !== undefined ? ` title="Stannar kvar ${esc(durTxt(x.till - s.now))} till"` : ''}>${esc(x.namn)} <span>${tal(x.v)}${enhet}</span></li>`).join('')}</ul>` : '';
  const matt = d === undefined ? '' : `<p class="muted">Har ändrats ${tal(d)} % per timme den senaste stunden (en timme är en halv månad i spelet).</p>`;
  return `<dt class="klick falla" ${fallUt(id)} title="${esc(title)}">${namn}</dt><dd class="klick" data-hjalp="${id}" title="${esc(title)}">${inner}</dd>
    ${hjalpText(id, `<dd class="forkl">${matt}${lista}${mer ? `<p class="muted">${esc(mer)}</p>` : ''}</dd>`)}`;
}
// törsten per timme och varför (torstDelar i torst.ts, steg 2.4.1–2.4.2)
function torstRad(p: Person): Orsak[] {
  const d = torstDelar(p), bas = 1 / TORST.tim;
  return [{ namn: d.somn ? 'Törsten växer, långsammare i sömnen' : 'Törsten växer', v: -bas * (d.somn ? TORST.somn : 1) },
    ...d.varm > 0 ? [{ namn: 'För varm', v: -bas * (d.somn ? TORST.somn : 1) * TORST.varm * d.varm * (d.tungt ? TORST.tungt : 1) }] : [],
    ...d.tungt ? [{ namn: 'Arbetar tungt', v: -bas * (TORST.tungt - 1) }] : []];
}
const VILA: Record<ReturnType<typeof viloSlag>, string> = { restVila: 'Vilar', restLugn: 'Vilar lite', restArbete: 'Arbetar tungt', restVaken: 'Vaken' };
function behovHtml(p: Person) {
  const now = s.now, m = moodOf(p, now), a = ageOf(p, now);
  const humor: Orsak[] = [{ namn: 'Grundhumör', v: HUMOR.bas }]; moodOf(p, now, humor);
  humor.sort((a, b) => (a.namn === 'Grundhumör' ? -1 : b.namn === 'Grundhumör' ? 1 : Math.abs(b.v) - Math.abs(a.v))); // störst först, grundhumöret överst (steg 9.2.32)
  // värmen: samma delar som simuleringen räknar (varmeDelar), med hur många som är i varje rum
  const inRum = new Map<number, number>();
  for (const q of living(s)) { const r = roomAt(s, q.x, q.y); if (r) inRum.set(r.id, (inRum.get(r.id) ?? 0) + 1); }
  const temp = temperature(s), v = varmeDelar(s, p, coldOf(temp), inRum), fh = hearthOf(s.fire);
  // bara det som räknas vid personens värme (varmeRaknas i steg.ts): under idealet elden, kylan och milt väder, vid och över
  // det hettan, det som kyler mer än elden värmer och att kroppen svalnar (steg 2.3.4)
  const r = varmeRaknas(p.warm, v);
  const kylan = `Kylan, ${Math.round(temp)} grader${v.shelter > 0 ? `, huset skyddar ${Math.round(v.shelter * 100)} %` : ''}${v.fall > 0 ? `, skinnfällen ${Math.round(v.fall * 100)} %` : ''}${v.klad > 0 ? `, kläderna ${Math.round(v.klad * 100)} %` : ''}${frysFaktor(p) > 1 ? `, brist på fett: ${Math.round((frysFaktor(p) - 1) * 100)} % mer` : ''}${v.vaderGrader > 0.5 ? `, ${v.blot > 0.1 ? 'blöt' : 'blåsten'}: känns ${Math.round(v.vaderGrader)} grader kallare${v.blot > 0.1 && ylleYtter(s, p) ? ' (yllet håller värmen, hälften så mycket)' : ''}` : ''}`;
  const varme: Orsak[] = r.under ? [
    ...v.eld > 0 ? [{ namn: 'Elden värmer', v: v.eld }] : [],
    ...v.kyla > 0 ? [{ namn: kylan, v: -v.kyla }] : [],
    ...v.mild > 0 ? [{ namn: `Milt väder, ${Math.round(temp)} grader`, v: v.mild }] : [],
  ] : [
    ...r.netto < 0 ? [{ namn: v.eld > 0 || v.mild > 0 ? `${kylan} (mer än ${v.eld > 0 ? 'elden' : 'vädret'} värmer)` : kylan, v: r.netto }] : [],
    ...v.sol > 0 ? [{ namn: `Solen, ${Math.round(temp)} grader`, v: v.sol }] : [],
    ...v.kladHetta > 0 ? [{ namn: 'Kläderna värmer', v: v.kladHetta }] : [],
    ...v.brandHetta > 0 ? [{ namn: 'Hettan från branden', v: v.brandHetta }] : v.eldHetta > 0 ? [{ namn: 'Sitter tätt vid elden', v: v.eldHetta }] : [], // steg 9.2.135
    ...r.svalnar > 0 ? [{ namn: 'Svalnar', v: -r.svalnar }] : [],
  ];
  const tak = viloTak(s, p, v.rum);
  const vs = viloSlag(p), trott = vilaTim(p, vs) - KROPP[vs], gammal = vilaTim(p, vs, ageOf(p, now)) - vilaTim(p, vs); // (steg 13.8.11)
  const vila: Orsak[] = [{ namn: VILA[vs], v: KROPP[vs] }, ...trott ? [{ namn: 'Trött av brist på energi', v: trott }] : [], ...gammal ? [{ namn: 'Tröttnar fortare med åldern', v: gammal }] : [], ...tak ? [{ namn: tak === 'restBadd' ? 'Sover i en halmbädd' : tak === 'restGolv' ? 'Sover på golvet i ett hus' : 'Sover under tak', v: KROPP[tak] * takEffekt(s, p, tak) }] : [],
    ...v.heat > KROPP.eldNara ? [{ namn: 'Slappnar av vid elden', v: fh.comfort * v.heat }] : [],
    ...p.warm > KROPP.extremVarm ? [{ namn: 'Slut av hettan', v: -KROPP.varmTrott * (p.warm - 1) }] : []]; // samma delar som needsStep i steg.ts
  const hl = visatLage(p, now);
  const halsaDelar: Orsak[] = [...hl === 'svalt' ? [{ namn: 'Svälter', v: -1 / KROPP.svaltTim }] : hl === 'frys' ? [{ namn: 'Fryser farligt', v: -1 / KROPP.frysTim }] : hl === 'torst' ? [{ namn: 'Törstar ihjäl', v: -1 / TORST.tomTim }] : hl === 'laker' ? [{ namn: 'Mätt, otörstig och frisk: läker', v: 1 / KROPP.lakerTim }] : [],
    // kroppen (steg 2.5.1): blodet som rinner ut, och det som håller hälsan nere
    ...blodning(p) > 0 ? [{ namn: 'Blöder', v: -blodning(p) }] : [],
    ...skorbjugg(p) > 0 ? [{ namn: 'Skörbjugg (brist på vitaminer)', v: -skorbjugg(p) }] : []];
  const vatska = rad(p, 'torst', 'Vätska', `${bar(p.torst, p.torst < TORST.torstig ? 'low' : '', trend(p, 'torst', p.torst))}<span>${Math.round(p.torst * 100)} %</span>`, torstRad(p), ' % per timme', 'Att dricka fyller den. Vattnet är olika smutsigt på olika ställen, och i istiden smälter man snö vid elden.');
  const skador = [...skadeText(p, now), ...(p.blod ?? 1) < 1 ? [`Har förlorat ${Math.round((1 - (p.blod ?? 1)) * 100)} % av blodet`] : [], ...smarta(p) > HALSA.ontGrans ? ['Har ont'] : [], ...p.smutsH !== undefined ? ['Smutsiga händer'] : []]; // smutsen i vården (steg 16.3.104)
  return `${sickNow(p) && p.sjuk ? `<p class="why">${esc(sjukText(p))}</p>` : ''}<dl class="kv">
      ${rad(p, 'humor', 'Humör', `${bar(m, '', trend(p, 'humor', m))}<span>${moodWord(m)}</span>`, humor, '', 'Tankarna försvinner med tiden.')}
      ${rad(p, 'hunger', 'Mättnad', bar(p.hunger, '', trend(p, 'hunger', p.hunger)), [{ namn: 'Hungern växer', v: -1 / KROPP.hungerTim * (a < ALDER.matBarn ? KROPP.hungerBarn : 1) }], ' % per timme', 'Maten hen äter höjer den. Mättnaden är en sammanfattning av näringen (fliken Hälsa).')}
      ${vatska}
      ${rad(p, 'rest', 'Vila', bar(p.rest, '', trend(p, 'rest', p.rest)), vila, ' % per timme')}
      ${rad(p, 'social', 'Gemenskap', bar(p.social, '', trend(p, 'social', p.social)), [{ namn: 'Saknar sällskap', v: -1 / KROPP.socialTim }], ' % per timme', 'Varje samtal höjer den.')}
      ${rad(p, 'health', 'Hälsa', bar(halsa(p), halsa(p) < LAG.halsa ? 'low' : '', trend(p, 'health', halsa(p))), halsaDelar, ' % per timme', [...skador, ...halsaDelar.length ? [] : ['Oförändrad just nu.']].join('. '))}
      ${rad(p, 'warm', 'Temperatur', `${tempBar(p.warm, trend(p, 'warm', p.warm))}<span>${tempOrd(p.warm)}</span>`, varme, ' % per timme', 'Mitten är lagom, till höger är för varmt. Ett bad kyler av, och i skugga värmer inte solen.')}
      ${rad(p, 'toa', 'Toa', bar(p.toa, p.toa < KROPP.toaBehov ? 'low' : '', trend(p, 'toa', p.toa)), [{ namn: p.task?.act === 'sova' ? 'Behovet växer, långsammare i sömnen' : 'Behovet växer', v: -1 / KROPP.toaTim * (p.task?.act === 'sova' ? KROPP.toaSomn : 1) }], ' % per timme', 'Ett toabesök fyller den.')}
    </dl>`;
}
// fliken Hälsa (steg 2.5.3, figuren sedan steg 5.3.4.3): kroppen som samma figur som på kartan (folkbild.ts), utan kläder.
// Bildens vänstra sida är personens högra. En hel del har sin hudfärg; en skadad går mot senap och sedan mörkare rost ju mer
// skadad den är (delSkada); ett tryck eller musen visar vad som är fel just där. Under kroppen listan över skadorna
// (skadeLista) och förmågorna som staplar under rubriken Status (FORMAGOR, och gångfarten ur GANGFART)
const ZONDEL: Record<string, [Kroppsdel, Kroppsdel]> = { huvud: ['huvud', 'huvud'], bal: ['bal', 'bal'], balte: ['bal', 'bal'], armar: ['armH', 'armV'], hand: ['handH', 'handV'], ben: ['benH', 'benV'], fotter: ['fotH', 'fotV'] };
const FIGMITT = 7; // figurens mitt i punkter (14 breda): till vänster om den är personens högra sida
const SKADEFARG = { latt: 0.34, svar: 0.67 }; // senap under latt, rost en ton mörkare under svar, och två toner mörkare över
function skadeFarg(f: number, ton: number) {
  return f < SKADEFARG.latt ? farg('senap', ton as 0) : farg('rost', Math.max(0, ton - (f < SKADEFARG.svar ? 1 : 2)) as 0);
}
// tiden kvar till förblödning i ord (steg 9.5.14): minuter under en timme, annars timmar i spelet
const tidText = (h: number) => h < 1 ? `${Math.max(1, Math.round(h * 60))} minuter` : `${Math.round(h)} timmar`;
function halsaHtml(p: Person) {
  const rader = skadeLista(p, s.now), delar = (Object.keys(KROPPSDELAR) as Kroppsdel[]).filter(d => !(KROPPSDELAR[d] as { under?: string }).under);
  const vad = (d: Kroppsdel) => rader.filter(r => r.d === d || (KROPPSDELAR[r.d] as { under?: string }).under === d); // de finare delarna syns på delen de sitter på (steg 8.2.1)
  const titel = (d: Kroppsdel) => `${KROPPSDELAR[d].namn}: ${vad(d).length ? vad(d).map(x => `${x.namn.split(' i ')[0].toLowerCase()}, ${x.grad}`).join('; ') : 'hel'}`;
  const q = skapad(s, p), naken = { ...q, klader: { rock: null, skor: false, balte: false }, del: { ...q.del, redskap: null, huvudbonad: null } };
  const gubbe = figurSvg(naken, 'gubbe', 'Kroppen', {
    del: (z, x) => ZONDEL[z]?.[x < FIGMITT ? 0 : 1],
    farg: (d, v) => { const f = delSkada(p, d as Kroppsdel); return f > 0.02 ? skadeFarg(f, v % 4) : FARGER[v]; },
    attr: d => `class="klick${hjalpOppen(`k-${d}-${p.id}`) ? ' vald' : ''}" data-hjalp="k-${d}-${p.id}" data-hjalp-grupp="k-"`,
    titel: d => esc(titel(d as Kroppsdel)),
  });
  const oppen = delar.map(d => hjalpText(`k-${d}-${p.id}`, `<p class="forkl"><b>${esc(KROPPSDELAR[d].namn)}</b>: ${vad(d).length ? vad(d).map(r => esc(`${r.namn.split(' i ')[0]}, ${r.grad}, ${r.gar}`)).join('; ') : 'hel'}</p>`)).join('');
  const blod = p.blod ?? 1, brister = bristerNu(p);
  // bristerna (steg 2.6.2): symbolen, och vad den gör när man håller musen över den
  const bristTecken = (k: (typeof brister)[number]) => `<span class="tecken" title="${esc(`${NARING[k].brist.namn}, brist på ${NARING[k].namn.toLowerCase()}: ${NARING[k].brist.gor}`)}">${tecknet('b_' + k, NARING[k].brist.tecken)}</span>`;
  const brist = brister.map(k => `<li class="neg">${bristTecken(k)}<span>${esc(NARING[k].brist.namn)}<small class="muted">brist på ${esc(NARING[k].namn.toLowerCase())}, ${Math.round(bristGrad(p, k) * 100)} %</small></span><span class="gar">↘ äter helst ${esc(NARING[k].langtar)}</span></li>`).join('');
  const lista = rader.length || blod < 1 || brister.length ? `<ul class="skador">${rader.map(r => `<li class="${r.battre ? 'pos' : 'neg'}"><span class="tecken">${tecknet(r.ikon, r.tecken)}</span><span>${esc(r.namn)}${r.vard.map(k => iconImg(k, 12)).join('')}<small class="muted">${esc([r.grad, ...r.bloder ? ['blöder'] : [], ...r.gjort].join(', '))}</small></span><span class="gar">${r.battre ? '↗' : '↘'} ${esc(r.gar)}</span></li>`).join('')}
    ${blod < 1 ? `<li class="${blodning(p) > 0 ? 'neg' : 'pos'}"><span class="tecken">🩸</span><span>Har förlorat ${Math.round((1 - blod) * 100)} % av blodet${blodSteg(p) ? `<small class="muted">${BLODSTEG[blodSteg(p)].toLowerCase()}</small>` : ''}</span><span class="gar">${blodning(p) > 0 ? `↘ förblöder om ${tidText(tidKvar(p))}` : '↗ kommer tillbaka'}</span></li>` : ''}${brist}</ul>` : '<p class="muted">Inget är fel.</p>';
  // vården härnäst (steg 9.5.6, VARD i halsa.ts): de behandlingar som behövs, mest brådskande först
  const nasta = [...new Set(vardNasta(s, p, p).map(x => VARD[x.k].namn))], lr = larmRollNu(s, p), vardRad = (nasta.length ? `<p class="muted">Behöver härnäst: ${esc(nasta.join(', ').toLowerCase())}</p>` : '') + (lr ? `<p class="muted">Vid larmet (${esc(LARMHOT[lr.hot]?.namn.toLowerCase() ?? lr.hot)}): ${esc(ROLLNAMN[lr.roll].toLowerCase())}</p>` : ''); // rollen vid larmet (steg 9.5.19)
  const formagor = (Object.keys(FORMAGOR) as (keyof typeof FORMAGOR)[]).map(k => {
    const f = FORMAGOR[k], v = f.varde(p), ont = 'ont' in f;
    // en förmåga där högt är dåligt (smärtan) är rostfärgad när den är hög (steg 11.1.48)
    const dalig = ont ? v > 0.5 : v < LAG.halsa;
    return rad(p, 'f_' + k, `${f.tecken} ${f.namn}`, `${bar(v, dalig ? 'low' : '')}<span${ont && dalig ? ' class="ont"' : ''}>${Math.round(v * 100)} %</span>`, f.delar(p), '', `Påverkar: ${f.gor}${ont ? '. Här är högt dåligt' : ''}`);
  }).join('');
  // näringen (steg 2.6.1): mättnaden är en sammanfattning av de fem värdena
  const n = naringNu(p), barn = ageOf(p, s.now) < ALDER.matBarn ? KROPP.hungerBarn : 1;
  const nv = naringVillkor(p, s.now, viloSlag(p)); // det som får värdena att sjunka fortare (steg 15.1.209)
  const naring = NARINGAR.map(k => rad(p, 'n_' + k, `${tecknet('n_' + k, NARING[k].tecken, 14)} ${NARING[k].namn}`, `${bar(n[k], bristGrad(p, k) > 0 ? 'low' : '')}<span>${Math.round(n[k] * 100)} %</span>${bristGrad(p, k) > 0 ? bristTecken(k) : ''}`,
    [{ namn: 'Sjunker', v: -sjunker(k, KROPP.hungerTim) * barn }, ...NARINGFAKTORER.filter(f => f.varden.includes(k) && (nv[f.v] ?? 0) > 0).map(f => ({ namn: f.namn, v: -sjunker(k, KROPP.hungerTim) * barn * f.tal() * nv[f.v]! }))], ' % per timme',
    `Finns i ${NARING[k].fran}. Under ${Math.round(NARINGBAL.brist * 100)} %: ${NARING[k].brist.namn.toLowerCase()} (${NARING[k].brist.gor.charAt(0).toLowerCase() + NARING[k].brist.gor.slice(1)})`)).join('');
  // figuren med H och V för personens högra och vänstra sida (hen står vänd mot oss), och en rad om att den går att trycka på
  // (steg 11.1.48). Förmågorna har gångfarten, och Näring bara näringsämnena (vätskan står under Behov)
  const fig = `<div class="kroppfig"><div class="hvrad"><span class="hv" title="Personens högra sida">H</span>${gubbe}<span class="hv" title="Personens vänstra sida">V</span></div><p class="muted small">Tryck på en kroppsdel</p></div>`;
  return `<div class="kropp">${fig}${oppen ? `<div class="kroppinfo">${oppen}</div>` : ''}</div>
    ${gravidRad(p)}<h3>Det som är fel</h3>${lista}${vardRad}<h3>Förmågor</h3><dl class="kv enrad">${formagor}${gangRad(p)}</dl><h3>Näring</h3><dl class="kv enrad">${naring}</dl>`;
}
// det en egenskap eller färdighet gör: arbetena som går fortare (ACTS) och raderna i STAT_GOR och SKILL_GOR
function gorHtml(rader: string[], nu: string, extra = '') {
  return `<dd class="forkl"><p class="muted">${esc(nu)}</p>${extra}${rader.length ? `<ul class="thoughts">${rader.map(r => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}</dd>`;
}
// det hen gjort med färdigheten (steg 3.10.6, SKILL_STAT): det senaste dygnet och totalt, och för en del av något
// (fisk av försöken) hur stor del det var. Hela tal, så att 2,4 grillade portioner blir 2
function gjortHtml(p: Person, k: Skill) {
  const tal = (v: number) => String(Math.round(v)), rader = SKILL_STAT[k].filter(r => p.gjort?.n[r.k]);
  if (!rader.length) return '';
  return `<p class="muted">Det senaste året och totalt:</p><ul class="thoughts">${rader.map(r => {
    const d = gjortDygn(s, p, r.k), n = p.gjort!.n[r.k], av = r.av ? gjortDygn(s, p, r.av) : 0, avN = r.av ? p.gjort!.n[r.av] ?? 0 : 0;
    const del = (x: number, y: number) => y > 0 ? ` av ${tal(y)} (${Math.min(100, Math.round(100 * x / y))} %)` : '';
    return `<li>${esc(r.namn)}: ${tal(d)}${del(d, av)}, totalt ${tal(n)}${del(n, avN)}</li>`;
  }).join('')}</ul>`;
}
const arbetar = (sk: string[]) => sk.length ? [`Hur mycket hen får ut av arbetet: ${sk.map(k => SKILL_NAMES[k as Skill].toLowerCase()).join(', ')}`] : [];
function ovarNu(p: Person, k: Skill) {
  const d = p.task && ACTS[p.task.act];
  return !!d && p.task!.phase === 'do' && (d.arbete === k || d.ovar === k || ((d.hantverk || d.fardighet) && hantSkill(p, p.task!) === k)); // hantverkets färdighet (steg 13.9.7)
}
function egenHtml(p: Person) {
  const now = s.now;
  const statRad = (k: Stat) => {
    const v = stat(p, k, now), id = `e-${k}-${p.id}`, per = stat(p, k, now + DAY) - v; // ett dygn = ett år
    const nu = Math.abs(per) < 0.005 ? 'Ändras inte med åldern just nu.' : `${per > 0 ? 'Växer' : 'Sjunker'} med åldern: ${per > 0 ? '+' : '−'}${visa(Math.abs(per), 2)} om året.`;
    // det som format egenskapen i barndomen (steg 3.1.2): upplevelserna och anlagen hen föddes med
    const upp = (p.upp ?? []).filter(u => u.e[k]).map(u => `${vuxenUpp(u) ? 'Minne' : 'Minne från barndomen'} (${u.a} år): ${upplevelseText(u)}, ${plusMinus(u.e[k]!)}`);
    const anlag = p.anlag && uppEffekt(p, k) ? ` Anlaget är ${visa(p.anlag[k])}; upplevelserna flyttar det ${plusMinus(Math.round(uppEffekt(p, k)))}.` : '';
    const rader = [...upp, ...arbetar(SKILLS.filter(sk => ACTS[sk as Act]?.egenskap === k)), ...STAT_GOR[k]];
    return `<dt class="klick falla" ${fallUt(id)} title="${esc(rader.join(', '))}">${STAT_NAMES[k]}</dt><dd class="klick" data-hjalp="${id}" title="${esc(rader.join(', '))}">${bar(v / 20)}<span>${visa(v)}</span></dd>${hjalpText(id, gorHtml(rader, nu + anlag))}`;
  };
  const skillRad = (k: Skill) => {
    const v = p.skill[k], id = `f-${k}-${p.id}`, tr = trend(p, 'sk_' + k, v), dd = trendD(p, 'sk_' + k);
    const nu = ovarNu(p, k) ? `Övar just nu${dd ? `: ${dd > 0 ? '+' : ''}${visa(dd, 2)} i timmen` : ''}.` : dd ? `Har ändrats ${visa(dd, 2)} i timmen den senaste stunden.` : 'Ändras inte just nu. Den växer när hen övar.';
    // farten i hantverket (steg 13.9.8): vid de enkla sakerna och vid de svåra
    const fart = k === 'hantverk' || (HANT_SKILLS as readonly Skill[]).includes(k) ? [`Fart: ${fartAv(KUNNA[2]!, v).toFixed(1).replace('.', ',')} gånger så fort som vanligt vid enkla saker, ${fartAv(KUNNA[5]!, v).toFixed(1).replace('.', ',')} vid svåra`] : [];
    const rader = [...arbetar(ACTS[k as Act]?.arbete === k ? [k] : []), ...fart, ...SKILL_GOR[k]];
    return `<dt class="klick falla" ${fallUt(id)} title="${esc(rader.join(', '))}">${SKILL_NAMES[k]}</dt><dd class="klick" data-hjalp="${id}" title="${esc(rader.join(', '))}">${bar(v / 20, 'skill', tr)}<span>${visa(v)}</span></dd>${hjalpText(id, gorHtml(rader, nu, gjortHtml(p, k)))}`;
  };
  // andligheten (steg 4.1.1.1) syns från början, så att man ser den växa (steg 4.5.3.4)
  const ande = (() => {
    const v = andlighet(s, p), id = `e-andlig-${p.id}`, rader = ['Hur viktigt det heliga är för hen, inte vad hen tror på', 'Ärvs delvis från föräldrarna och flyttas av det hen är med om', ...(p.upp ?? []).filter(u => u.n).map(u => `${upplevelseText(u)} (${u.a} år), ${u.n! > 0 ? '+' : '−'}${visa(Math.abs(u.n!) / 5)}`)];
    return `<dt class="klick falla" ${fallUt(id)} title="${esc(rader.join(', '))}">Andlighet</dt><dd class="klick" data-hjalp="${id}" title="${esc(rader.join(', '))}">${bar(v / 100)}<span>${visa(v / 5)}</span></dd>${hjalpText(id, gorHtml(rader, 'Skalan går från 0 till 10, som egenskaperna.'))}`;
  })();
  // stridsvanan (steg 15.5.4): syns när hen har någon, med texten bakom ett tryck
  const vana = (() => {
    const v = p.vana ?? 0;
    if (v < 0.005) return '';
    const id = `e-vana-${p.id}`, rader = ['Lärs av fara: en strid till döds ger mest, ett slagsmål mindre och leken nästan inget', 'Träningen ger vana, men bara upp mot 0,4', 'Bleknar utan strid och träning', 'Den vane börjar striden modigare och tappar mindre mod av skador och av vänner som faller eller ger upp'];
    return `<dt class="klick falla" ${fallUt(id)} title="${esc(rader.join(', '))}">Stridsvana</dt><dd class="klick" data-hjalp="${id}" title="${esc(rader.join(', '))}">${bar(v)}<span>${visa(v * 10)}</span></dd>${hjalpText(id, gorHtml(rader, 'Skalan går från 0 till 10, som egenskaperna.'))}`;
  })();
  // tron hen har (steg 4.1.2.1): vem som står bakom, och vid tryck tolkningen och tecknet den kom ur
  const tr = troOf(s, p.tro), tro = tr ? (() => {
    const id = `e-tro-${p.id}`, rader = [...tr.ber ? [tr.ber] : [tolkning(tr)], `${tr.grundare === p.id ? 'Hen' : tr.gnamn} tolkade ${teckenText(tr.k, tr.om)} som ett tecken`, `Tron är ${visa((p.troStyrka ?? 0) / 5)} av 10 stark hos hen`];
    return `<dt class="klick falla" ${fallUt(id)} title="${esc(rader.join('. '))}">Tro: ${esc(troNamn(tr, s))}</dt><dd class="klick" data-hjalp="${id}" title="${esc(rader.join('. '))}">${bar((p.troStyrka ?? 0) / 100)}<span>${tr.sym ? tecknet(tr.sym, '') + ' ' : ''}${visa((p.troStyrka ?? 0) / 5)}</span></dd>${hjalpText(id, gorHtml(rader.slice(1), rader[0]))}`;
  })() : '';
  return `<dl class="kv">${STATS.map(statRad).join('')}${ande}${vana}${tro}</dl>
      <h3>Färdigheter</h3><dl class="kv">${SKILLS.map(skillRad).join('')}</dl>`;
}
// relationerna med typerna som symboler (steg 3.1.1, RELATIONER i relationer.ts): ett tryck på symbolen visar varför.
// De med en särskild typ (partner, bästa vän, ärkefiende, mentor, rival) först, sedan de starkaste
function relHtml(p: Person) {
  return relInne(p) + utanforHtml(p);
}
// gästerna och de utflyttade bybon har en relation till (steg 4.5.7.11, 16.3.268 och 16.3.339): de som är i byn nu står också i listan ovanför, märkta gäst,
// och alla under "Utanför byn" längst ner. Hopfälld visar den antalet och de starkaste (de hen tycker mest och minst om), och ett
// tryck på rubriken fäller ut resten (steg 16.3.340). gastRelationer ger dem med den starkaste relationen först
const UTANFOR_VISAS = 3;
const gastNamn = (x: { namn: string; gast?: Person }) => x.gast ? `<button class="plink" data-id="${x.gast.id}" type="button">${esc(x.namn)}</button>` : `<span>${esc(x.namn)}</span>`;
function utanforHtml(p: Person) {
  const g = gastRelationer(s, p);
  if (!g.length) return '';
  const id = `utanfor-${p.id}`;
  const fler = g.length > UTANFOR_VISAS, visas = fler && !hjalpOppen(id) ? g.slice(0, UTANFOR_VISAS) : g;
  return `<h3${fler ? ` class="klick falla" ${fallUt(id)}` : ''} title="De hen känner i andra byar, de hen tycker mest och minst om först">Utanför byn (${g.length})</h3><ul class="rels">${visas.map(x => gastRelRad(gastNamn(x), x.r, x.a, undefined, false, x.klan)).join('')}</ul>`;
}
// samtalen som formade relationen (steg 16.3.344, minnsSamtal i relationer.ts), i tidsordning: ämnets symbol, en pil för om de
// tyckte bättre eller sämre om varandra efteråt, slaget och ämnet, och när
function samtalslogg(r: Rel) {
  if (!r.logg?.length) return '';
  return `<div class="relfork muted small samlogg">${r.logg.map(x => {
    const amne = AMNEN[x.k], egen = amne.namn.toLowerCase() === x.slag, ik = [x.i, amneIkon(x), amne.ikon].find(k => k && hasIcon(k)) ?? 'a_prata';
    const pil = x.d ? `<span class="trend ${x.d > 0 ? 'up' : 'down'}" title="De tyckte ${x.d > 0 ? 'bättre' : 'sämre'} om varandra efteråt (${x.d > 0 ? '+' : '−'}${Math.abs(x.d).toFixed(1).replace('.', ',')})">${x.d > 0 ? '▲' : '▼'}</span>` : '<span></span>';
    return `<span title="${esc(amne.namn)}">${iconImg(ik, 16)}</span>${pil}<span>${esc(cap(x.slag))}${egen ? '' : `, ${esc(amne.namn.toLowerCase())}`}${x.o ? `: ${esc(x.o)}` : ''}</span><span>${timeLabel(s, x.t)}</span>`;
  }).join('')}</div>`;
}
function relInne(p: Person) {
  const sarskild = (q: Person) => p.partner === q.id || p.bast === q.id || p.arke === q.id || p.mentor === q.id || q.mentor === p.id || !!p.rivaler?.includes(q.id);
  const rels = s.people.filter(q => q.id !== p.id && s.rels[relKey(p.id, q.id)] && alive(q)).map(q => ({ q, r: s.rels[relKey(p.id, q.id)], sv: sarskild(q) }))
    .sort((x, y) => +y.sv - +x.sv || Math.abs(y.r.op) - Math.abs(x.r.op)).slice(0, 10);
  const gast = gastRelationer(s, p).filter(x => x.gast).map(x => gastRelRad(gastNamn(x), x.r, x.a, undefined, true)).join('');
  return rels.length || gast ? `<ul class="rels">${gast}${rels.map(({ q, r }) => {
    const typer = relTyper(s, p, q), id = (k: string) => `rt-${p.id}-${q.id}-${k}`;
    const sym = typer.map(t => `<button type="button" class="relsym" data-hjalp="${id(t.id)}" data-hjalp-grupp="rt-${p.id}-${q.id}-" title="${esc(t.namn)}" aria-label="${esc(t.namn)}">${iconImg(t.ikon)}</button>`).join('');
    const oppen = typer.find(t => hjalpOppen(id(t.id))), utf = hjalpOppen(id('mer'));
    // ordet för relationen: ett tryck visar utförligt vad hen tycker om den andra och varför (steg 3.9.6)
    const ord = `<button type="button" class="rw klick ${r.op < REL.osams ? 'neg' : r.op > REL.vanOrd ? 'pos' : ''}" data-hjalp="${id('mer')}" data-hjalp-grupp="rt-${p.id}-${q.id}-" title="Vad ${esc(p.name)} tycker om ${esc(q.name)}">${relWord(p, q, r.op)}</button>`;
    // ett tryck var som helst på raden fäller ut allt (steg 11.1.51): vad hen tycker och varför varje typ gäller
    const mer = utf ? `<p class="muted small relfork">${relationText(s, p, q, r).map(esc).join(' ')}${typer.map(t => `<br><b>${esc(t.namn)}</b>: ${esc(t.varfor(s, p, q, r))}`).join('')}</p>${samtalslogg(r)}` : oppen ? `<p class="muted small relfork"><b>${esc(oppen.namn)}</b>: ${esc(oppen.varfor(s, p, q, r))}</p>` : '';
    return `<li class="klick falla" ${fallUt(id('mer'), `rt-${p.id}-${q.id}-`)} title="Tryck för allt om relationen">${pLink(q)}<span class="relsyms">${sym}</span>${ord}<span class="muted">${r.talks} samtal</span>${mer}</li>`;
  }).join('')}</ul>` : '<p class="muted">Inga relationer ännu.</p>';
}

// rykten och intryck (steg 3.3, 3.4): vad byn tycker om hen, och vad hen tror om andra. Varje intryck är en symbol; ett
// tryck visar hur säker hen är, varifrån det kommer, om det är överdrivet eller påhittat och händelserna bakom
const ikTecken = (k: keyof typeof INTRYCK, px = 16) => tecknet('i_' + k, INTRYCK[k].sym, px);
// öknamnet eller hedersnamnet (steg 3.9.1): namnet med symbolen; varför kommer fram när man trycker
function binamnHtml(p: Person) {
  const b = binamnInfo(p);
  if (!b) return '';
  const t = b.heder ? 'Hedersnamn' : 'Öknamn';
  return ` <span class="binamn klick ${b.heder ? 'heder' : 'skam'}" data-hjalp="bn-${p.id}" tabindex="0" title="${t}: ${esc(b.varfor)}" aria-label="${t}">${esc(b.namn)} ${tecknet(b.heder ? 'b_heder' : 'b_skam', b.sym, 14)}</span>`;
}
function binamnForkl(p: Person) {
  const b = binamnInfo(p);
  return b ? hjalpText(`bn-${p.id}`, `<p class="forkl">${b.heder ? 'Hedersnamn' : 'Öknamn'}: byn ser ${esc(p.name)} som ${esc(b.intryck)}.${b.bevis ? ` ${esc(b.varfor)}.` : ''}</p>`) : '';
}
function anseende(p: Person) {
  const a = alive(p) ? anseendeSym(s, p.id) : dodSymbol(s, p.id);
  return a ? ` <span class="anseende mark klick" data-pdel="ryk" tabindex="0" title="${esc(`${alive(p) ? 'Vad byn tycker om hen' : a === '★' ? 'En legend i byn' : 'Ökänd i byn'}. Tryck för ryktena`)}">${ansTecken(a)}</span>` : '';
}
// Vad byn tycker (steg 3.10.5): anseendet som en stapel med neutralt i mitten och en sammanfattning vid musen (eller ett
// tryck); varje symbol har ett tecken för om den drar anseendet uppåt eller nedåt, och ett tryck visar vad den betyder och
// vilka som tycker så
function ryktenHtml(p: Person) {
  const byn = samlatIntryck(s, p.id).slice(0, 6), sam = anseendeText(s, p.id), hid = `ans-${p.id}`;
  const huvud = `<div class="anshuvud klick falla" ${fallUt(hid)} title="${esc(sam)}">${ansStapel(p.id)}<span class="ansskala"><span>Dåligt</span><span>Neutralt</span><span>Gott</span></span></div>${hjalpText(hid, `<p class="muted small">${esc(sam)}</p>`)}`;
  // arvet (steg 10.8.5): en del av det byn tycker om mor och far räknas i anseendet
  const arv = arvAnseende(s, p.id).a, fo = [p.father, p.mother].map(id => id !== undefined ? byId(s, id) : undefined).filter((q): q is Person => !!q);
  const arvRad = Math.abs(arv) >= 0.05 ? `<p class="muted small ansarv" title="${esc(`En del av det byn tycker om ${fo.map(q => q.name).join(' och ')} räknas i ${gen(p.name)} anseende`)}"><span class="riktn${arv > 0 ? '' : ' ned'}">${arv > 0 ? '▲' : '▼'}</span> Ärvt från föräldrarna: ${fo.map(q => pLink(q)).join(' och ')}</p>` : '';
  const bid = (k: IntryckTyp) => `by-${p.id}-${k}`, upp = (k: IntryckTyp) => INTRYCK[k].tecken > 0;
  const vemMinne = new Map<IntryckTyp, { q: Person; e: NonNullable<ReturnType<typeof intryckOm>> }[]>(); // en gång per intryck och omritning
  const vem = (k: IntryckTyp) => { let v = vemMinne.get(k); if (!v) vemMinne.set(k, v = living(s).flatMap(q => { const e = intryckOm(q, p.id, k); return e ? [{ q, e }] : []; }).sort((a, b) => b.e.v * b.e.c - a.e.v * a.e.c)); return v; };
  const syms = byn.map(([k]) => {
    const title = `${cap(INTRYCK[k].namn)}: ${vem(k).length} i byn tycker så. Drar anseendet ${upp(k) ? 'uppåt' : 'nedåt'}`;
    return `<button type="button" class="tnod liten ryk" data-hjalp="${bid(k)}" data-hjalp-grupp="by-${p.id}-" title="${esc(title)}" aria-label="${esc(title)}">${ikTecken(k)}<span class="riktn${upp(k) ? '' : ' ned'}">${upp(k) ? '▲' : '▼'}</span><span class="antal" title="${vem(k).length} tycker så">${vem(k).length}</span></button>`;
  });
  const vald = byn.map(x => x[0]).find(k => hjalpOppen(bid(k)));
  const forkl = vald ? (() => {
    const L = vem(vald), MAX = 10;
    const namn = L.slice(0, MAX).map(({ q, e }) => `${pLink(q)} <span class="muted">(${intryckText(s, e).sure}${e.src === undefined && !e.led ? ', såg det själv' : ''})</span>`).join(', ');
    return `<p class="muted small relfork"><b>${esc(cap(INTRYCK[vald].namn))}</b>, drar anseendet ${upp(vald) ? 'uppåt' : 'nedåt'}. ${esc(INTRYCK[vald].betyder)}${INTRYCK[vald].beteende ? ' ' + esc(INTRYCK[vald].beteende!) : ''}<br>${L.length} tycker så: ${namn}${L.length > MAX ? ` och ${L.length - MAX} till` : ''}.</p>`;
  })() : '';
  const omHen = byn.length || arvRad ? `${huvud}${arvRad}<div class="tekrad">${syms.join('')}</div>${forkl}` : '<p class="muted">Byn har ingen särskild bild av hen.</p>';
  const per = new Map<number, Intryck[]>();
  for (const e of p.intryck ?? []) (per.get(e.om) ?? per.set(e.om, []).get(e.om)!).push(e);
  const rader = [...per.values()].sort((a, b) => sum(b) - sum(a)).slice(0, 12).map(L => {
    const q = byId(s, L[0].om), namn = q ? pLink(q) : esc(L[0].namn), dod = !q || !alive(q) ? dodSymbol(s, L[0].om) || '✝' : '';
    const id = (e: Intryck) => `ik-${p.id}-${e.om}-${e.k}`;
    const sym = L.map(e => `<button type="button" class="relsym" data-hjalp="${id(e)}" data-hjalp-grupp="ik-${p.id}-${e.om}-" title="${esc(INTRYCK[e.k].namn)}" aria-label="${esc(INTRYCK[e.k].namn)}">${ikTecken(e.k)}</button>`).join('');
    const e = L.find(x => hjalpOppen(id(x))), t = e && intryckText(s, e);
    const mer = t ? `<p class="muted small relfork"><b>${esc(cap(t.namn))}</b>: ${esc([t.sure, t.varifran, t.slag, t.sant].filter(Boolean).join(', '))}${t.bevis.length ? `<br>${t.bevis.map(b => esc(b)).join('<br>')}` : ''}</p>` : '';
    // fyra celler som de andra listorna i .rels (rutnätet har fyra kolumner): namnet, dödssymbolen, intrycken och en tom
    return `<li>${namn}<span${dod ? ` title="${dod === '★' ? 'En legend' : dod === '☠' ? 'Ökänd' : 'Död'}">${ansTecken(dod, 12)}` : '>'}</span><span class="relsyms">${sym}</span><span></span>${mer}</li>`;
  });
  return `<h3>Vad byn tycker om hen</h3>${omHen}<h3>Vad hen tror om andra</h3>${rader.length ? `<ul class="rels">${rader.join('')}</ul>` : '<p class="muted">Inga intryck ännu.</p>'}`;
}
const sum = (L: Intryck[]) => L.reduce((t, e) => t + e.v * e.c, 0);
// lärdomar om samma plats visas tillsammans, rädslorna först
function groups(ls: Lardom[]) {
  const m = new Map<string, Lardom[]>();
  for (const l of ls) { const key = (l.k === 'fara' ? 'f' : 'p') + l.a; (m.get(key) ?? m.set(key, []).get(key)!).push(l); }
  return [...m.values()];
}
// utrustningen (steg 2.3.1), som vy nr 3 "Två händer" (Björn efter v92): händerna är det viktigaste, två stora rutor på
// var sin sida om den påklädda människan (bildens vänstra sida är personens högra, som i fliken Hälsa), med en stapel under
// som visar hur mycket handen bär av det den orkar. Kroppens platser i en rad under, och sedan det hen äger. Ringen runt
// ett redskap visar skicket; vad som sitter på platsen och vad det väger syns när man håller över eller trycker på rutan
// skicket som en linje runt rutan, från toppen medsols (pixelringen, steg 5.3.2.2): runt en rund ruta (30 punkter) och
// längs kanten runt händernas fyrkantiga (30 eller 56 punkter, med hörnen rundade som rutans; steg 2.10.19)
const skickRing = (c: number, hand: boolean, stor: boolean) => ringSvg(c, (stor ? 56 : 30) + 4, hand ? (stor ? 12 : 8) : 0); // yttre bredden med kanten, och hörnen som rutans border-radius
function gearHtml(p: Person) {
  const hand = heldBy(s, p), own = ownedBy(s, p).filter(t => t !== hand && t.bar !== p.id);
  const whose = (t: Ting) => t.agare === p.id ? 'eget' : t.agare === BYN ? 'byns' : `lånat av ${byId(s, t.agare)?.name ?? 'någon'}`;
  const where = (t: Ting) => t.bar !== undefined ? `${byId(s, t.bar)?.name ?? 'någon'} har det på sig` : t.krok !== undefined ? `i ${gen(byId(s, t.krok)?.name ?? 'någon')} bälte` : t.hos === undefined ? 'i förrådet' : `${byId(s, t.hos)?.name ?? 'någon'} har det i handen`;
  const ting = (t: Ting, title: string, cls = 'kan', px = 16) => `<span class="tnod liten ${cls}" tabindex="0" data-sak="t:${t.id}" title="${esc(title)}" aria-label="${esc(title)}">${iconImg(t.halv?.gor ?? t.k, px)}${kvSvg(t.q, px > 20 ? 14 : 9) && `<span class="kvhorn">${kvSvg(t.q, px > 20 ? 14 : 9)}</span>`}${t.halv ? `<span class="halvmark">${framstegSvg(halvKlar(t.halv), 4)}</span>` : ''}${skickRing(t.c, cls.includes('hand'), px > 20)}</span>`;
  const t = uppgiftVid(p), borda = t ? load(t, s) : 0, bar = !!t && borda > 0, u = utrustning(s, p, bar), ih = bordaIHander(s, p, t, u), kg = (n: number) => `${kortTal(n)} kg`; // vikten i kg överallt (steg 11.1.49)
  const bordaTxt = bar ? `bär ${carryTxt(p).replace(/^Bär /, '')}` : '';
  // den som äter vid bordet har maten i den första fria handen (steg 3.10.3)
  const mal = vidBordet(p) ? t?.mal : undefined, malHand = mal ? (['hoger', 'vanster'] as const).find(k => !u[k].ting && !u[k].borda) : undefined;
  // hur många av saken som ligger i handen (steg 10.2.82): en siffra på symbolen när det är fler än en
  const antal = (k: Plats) => { const i = (k === 'hoger' || k === 'vanster') ? ih[k] : undefined, n = i ? Math.round(i.v / Math.max(1e-9, viktOf(i.k))) : 0; return n > 1 ? `<span class="hantal">${n}</span>` : ''; };
  const ruta = (k: Plats, stor = false) => {
    const pl = PLATSER[k], x = u[k], cls = stor ? ' stor' : '';
    if (x.ting) {
      const h = handerFor(s, p, x.ting.k);
      const title = `${pl.namn}: ${sakNamn(x.ting.k).toLowerCase()}${x.ting.q !== undefined ? `, ${kvNamn(x.ting).toLowerCase()}` : ''}, ${whose(x.ting)}, ${Math.round(x.ting.c * 100)} %, väger ${kg(viktOf(x.ting.k))}${SAKER[x.ting.k]?.klad?.varme ? `, ${varmeText(SAKER[x.ting.k]!.klad!.varme).toLowerCase()}` : ''}${pl.hand && h === 2 ? ', tar båda händerna' : ''}${k === 'krok' || k === 'krok2' ? x.ting.hos === p.id ? ', hänger i bältet medan hen bär' : ', hänger i bältet tills hen behöver det' : ''}${x.borda ? `; ${bordaTxt}` : ''}`;
      const i = ting(x.ting, title, (k === 'vanster' && x.ting === u.hoger.ting ? 'kan hand pa' : 'kan hand') + cls, stor ? 36 : 16);
      const ik = (k === 'hoger' || k === 'vanster') && ih[k]?.k; // det som ligger i just den handen (steg 6.1.2)
      return x.borda && ik ? i.replace(/<\/span>$/, `<span class="antal">${iconImg(ik, 10)}</span>${antal(k)}</span>`) : i;
    }
    const ik = (k === 'hoger' || k === 'vanster') ? ih[k]?.k : undefined;
    if (x.borda && ik) { const title = `${pl.namn}: ${sakNamn(ik).toLowerCase()}; ${bordaTxt}`; return `<span class="tnod liten hand${cls}" tabindex="0" title="${esc(title)}" aria-label="${esc(title)}">${iconImg(ik, stor ? 36 : 16)}${antal(k)}</span>`; }
    if (k === malHand) { const title = `${pl.namn}: äter ${sakNamn(mal!).toLowerCase()}`; return `<span class="tnod liten hand${cls}" tabindex="0" title="${esc(title)}" aria-label="${esc(title)}">${iconImg(mal!, stor ? 36 : 16)}</span>`; }
    const title = `${pl.namn}: ${pl.hand ? 'tom' : 'inget'}`;
    return `<span class="tnod liten hand tom${cls}" tabindex="0" title="${esc(title)}" aria-label="${esc(title)}">${pl.ikon}</span>`;
  };
  // vad varje hand bär och orkar, i vikt (steg 6.1.8): ett redskap som tar båda händerna och en börda i båda delas lika,
  // och korgen rymmer det den rymmer
  const orkar = capacity(s, p), H = handOrkar(s, p), pl = handPlatser(s, p);
  const handKg = (k: 'hoger' | 'vanster') => {
    const x = u[k], tva = !!x.ting && u.hoger.ting === u.vanster.ting, i = ih[k];
    const tak = pl.find(q => q.hand === k && q.korg)?.kap ?? H;
    const v = (x.ting ? viktOf(x.ting.k) / (tva ? 2 : 1) : 0) + (i?.v ?? 0);
    return `<div class="hbar"><i class="${i ? 'borda' : ''}" style="width:${Math.min(100, Math.round(v / Math.max(0.01, tak) * 100))}%"></i></div><div class="small"><b>${kortTal(v)}</b> / ${kg(tak)}</div>`;
  };
  const paSig = paSigVikt(s, p); // samma vikt som simuleringen räknar mot det hen orkar (utrustning.ts)
  const rad = PLATS_LIST.filter(k => !PLATSER[k].hand).map(k => ruta(k)).join('');
  return `<div class="utrhander"><div class="utrhand">${ruta('hoger', true)}${handKg('hoger')}</div>${utrGubbe(p, u, ih)}<div class="utrhand">${ruta('vanster', true)}${handKg('vanster')}</div></div>
    <p class="utretik">På kroppen</p><div class="tekrad utrrad">${rad}</div><p class="small muted utrkg">På sig <b>${kg(paSig)}</b>${bar ? ` · börda <b>${kg(borda)}</b>` : ''} · orkar <b>${kg(orkar)}</b></p>
    ${own.length ? `<p class="utretik">Äger, bär inte</p><div class="tekrad">${own.map(t => ting(t, `Äger: ${tingNamn(t).toLowerCase()}, ${Math.round(t.c * 100)} %, väger ${kg(viktOf(t.k))}, ${where(t)}`, 'pa')).join('')}</div>` : ''}${stockHtml(p)}`;
}
// människan i utrustningen (steg 5.3.4.3): samma figur som på kartan (folkbild.ts), med kläderna på, och redskapen i
// händerna (och i bältet) som små bilder ovanpå, där platserna är
function utrGubbe(p: Person, u: ReturnType<typeof utrustning>, ih: IHanden) {
  const q = skapad(s, p), fig = figurSvg({ ...q, del: { ...q.del, redskap: null } }, '', 'Det hen har på sig');
  // redskapen i händerna (och i bältet) som små bilder ovanpå
  // och det av bördan som ligger i varje hand (steg 6.1.2), i den hand där det ligger
  const bild = (k: Plats) => u[k].ting && !(k === 'vanster' && u.vanster.ting === u.hoger.ting) ? u[k].ting!.halv?.gor ?? u[k].ting!.k : (k === 'hoger' || k === 'vanster') && !u[k].ting ? ih[k]?.k : undefined;
  const pa = (k: Plats, x: number, y: number) => (b => b ? `<span class="utrpa" style="left:${x}%;top:${y}%">${iconImg(b, 22)}</span>` : '')(bild(k));
  return `<div class="utrgubbe">${fig}${pa('hoger', -12, 46)}${pa('vanster', 62, 46)}${pa('krok', 50, 52)}${pa('krok2', 36, 52)}${pa('axel', 60, 8)}</div>`;
}
// det hen äger i byns förråd (egendom.ts): symbolen och hur mycket, namnet när man håller över. Saker utan egen stack
// (giftig svamp bland den ätliga) syns inte, som i förrådet
function stockHtml(p: Person) {
  const own = Object.entries(ownedStock(s, p)).filter(([k, n]) => n >= 0.5 && STACK[k]).sort((a, b) => b[1] - a[1]);
  if (!own.length) return '';
  const txt = fmtN;
  return `<p class="utretik">Hens del i förrådet</p><div class="tekrad">${own.map(([k, n]) => { const h = hallerOrd(k), title = `Äger i förrådet: ${styck(n, k, txt)}${h ? `, ${h}` : ''}`; return `<span class="tnod liten pa" tabindex="0" title="${esc(title)}" aria-label="${esc(title)}">${iconImg(k, 16)}<span class="antal">${txt(n)}</span></span>`; }).join('')}</div>`;
}
// kunskap (alltid rätt) och lärdomar (det personen tror, kan vara fel). Spelaren ser vad som inte stämmer.
function knowledgeHtml(p: Person) {
  const ks = Object.entries(p.kunskap ?? {}).filter(([, e]) => e.v >= 0.05);
  const ls = (p.lardomar ?? []).slice().sort((a, b) => (b.k === 'fara' ? 1 : 0) - (a.k === 'fara' ? 1 : 0) || b.c - a.c);
  // rädslor och föreställningar (kat 'tro' i LARDOMAR) står under Tro, de andra lärdomarna för sig (steg 4.1.2.4)
  const lt = ls.filter(l => LARDOMAR[l.k].kat === 'tro'), lv = ls.filter(l => LARDOMAR[l.k].kat !== 'tro');
  // teknik som symboler: det hen kan fullt, det hen funderar på blekt med en ring som visar hur långt hen kommit.
  // Ett tryck visar samma ruta om tekniken som i teknikfliken (tekInfo), här under symbolerna
  const tid = (t: string) => `ptek-${p.id}-${t}`, kunTek = TEKNIK.find(x => hjalpOppen(tid(x.id)))?.id; // tekniken vars ruta är öppen
  const tk = TEKNIK.filter(x => (p.tek?.[x.id] ?? 0) > 0.01).map(x => {
    const v = p.tek![x.id], kan = v >= 1, title = `${kan ? 'Kan göra' : 'Funderar på'} ${x.namn.toLowerCase()}${kan ? '' : ` (${Math.round(v * 100)} %)`}`;
    return `<button type="button" class="tnod liten ${kan ? 'kan' : 'pa'}${kunTek === x.id ? ' sel' : ''}" data-hjalp="${tid(x.id)}" data-hjalp-grupp="ptek-${p.id}-" title="${esc(title)}" aria-label="${esc(title)}">${iconImg(x.id, 16)}${kan ? '' : `<svg class="ring" viewBox="0 0 36 36"><circle cx="18" cy="18" r="16" pathLength="100" stroke-dasharray="${Math.round(v * 100)} 100"/></svg>`}</button>`;
  });
  const rows = ks.map(([k, e]) => ({ n: KUNSKAPER[k]?.namn ?? k, v: e.v }));
  // rubrikerna (steg 11.1.51): Tekniker, Kunnande, Lärdomar och Föreställningar
  return `${tk.length ? `<h3>Tekniker</h3><div class="tekrad">${tk.join('')}</div>${kunTek && (p.tek?.[kunTek] ?? 0) > 0.01 ? tekInfo(living(s), kunTek) : ''}` : ''}<h3>Kunnande</h3>${rows.length ? `<dl class="kv lang">${rows.map(r => `<dt>${esc(r.n)}</dt><dd>${bar(r.v, 'skill')}<span>${Math.round(r.v * 100)} %</span></dd>`).join('')}</dl>` : '<p class="muted">Ingen särskild kunskap ännu.</p>'}
      <h3>Lärdomar</h3>${lv.length ? lardomHtml(p, lv) : '<p class="muted">Inga lärdomar ännu.</p>'}${lt.length ? `<h3>Föreställningar</h3>${lardomHtml(p, lt)}` : ''}`;
}
// lärdomarna som en symbol per slag (steg 3.3.6) med antalet platser, och en varning när någon av dem inte stämmer.
// Ett tryck visar platserna, vad hen tror, hur säker hen är, varifrån det kommer och om det är fel
function lardomHtml(p: Person, ls: Lardom[]) {
  const slag = [...new Set(ls.map(l => l.k))], id = (k: LKind) => `ld-${p.id}-${k}`;
  const sym = slag.map(k => {
    const d = LARDOMAR[k], n = ls.filter(l => l.k === k), fel = n.some(l => describe(s, l).wrong), title = k === 'flod' ? `${cap(d.namn)}: ${describe(s, n[0]).what.toLowerCase()}` : `${cap(d.namn)}: ${n.length} ${k === 'pris' ? (n.length === 1 ? 'pris' : 'priser') : n.length === 1 ? 'plats' : 'platser'}${fel ? ', något stämmer inte' : ''}`; // högvattnet: hur högt det nådde (steg 3.8.7)
    return `<button type="button" class="tnod liten kan${hjalpOppen(id(k)) ? ' sel' : ''}" data-hjalp="${id(k)}" data-hjalp-grupp="ld-${p.id}-" title="${esc(title)}" aria-label="${esc(title)}">${tecknet(d.ikon, d.tecken)}<span class="antal">${n.length}</span>${fel ? '<span class="brist" title="Något hen tror stämmer inte">!</span>' : ''}</button>`;
  }).join('');
  const k = slag.find(x => hjalpOppen(id(x)));
  // utropstecknet förklaras när slaget är öppet (steg 11.1.51)
  const felNot = k && ls.some(l => l.k === k && describe(s, l).wrong) ? '<p class="muted small"><span class="brist">!</span> Något hen tror stämmer inte. Det som är fel står med rött.</p>' : '';
  const lista = k ? `${felNot}<ul class="lard">${groups(ls.filter(l => l.k === k)).map(g => `<li class="${g[0].k === 'fara' ? 'fara' : ''}"><b>${esc(cap(describe(s, g[0]).place))}</b>${g[0].k === 'flod' || g[0].k === 'pris' || g[0].k === 'ort' ? '' : `<button type="button" class="lnal${ui.nal?.a === g[0].a ? ' sel' : ''}" data-lnal="${g[0].a}" title="Visa platsen på kartan" aria-label="Visa platsen på kartan">{sym_oga}</button>`}${g.map(l => { const d = describe(s, l); return `<span>${esc(d.what)} <small class="muted">${d.sure}, ${esc(d.src)}</small>${d.wrong ? `<small class="fel">${esc(d.wrong)}</small>` : ''}</span>`; }).join('')}</li>`).join('')}</ul>` : '';
  return `<div class="tekrad">${sym}</div>${lista}`;
}
// vad personen brukar ägna sin vakna tid åt, i grupper efter handlingens skiva (SKIVOR), annars slaget av arbete (SLAG); en handling utan båda står för sig.
// Symbolen är slagets pixelbild, annars handlingens egen (ikon, t.ex. utbrottens grader) eller slagets eller handlingens tecken.
// Räknas första gången den behövs, när symbolerna kan ritas
let habitGroups: { name: string; ikon: string; acts: Act[] }[] | undefined;
const HABIT_GROUPS = () => habitGroups ??= (() => {
  const m = new Map<string, { name: string; ikon: string; acts: Act[] }>();
  for (const a of Object.keys(ACTS) as Act[]) {
    if (a === 'sova') continue;
    const sl = ACTS[a].slag, skiva = (ACTS[a] as ActDef).skiva, sk = skiva && SKIVOR[skiva], name = sk ? sk.namn : sl === 'prata' ? 'Umgås' : sl ? SLAG[sl] : ACTS[a].namn, px = sl && slagIkon(sl); // Umgås är tid utan annat arbete (steg 8.1.12), och en handling kan ha en egen skiva (SKIVOR, steg 16.3.334)
    const egen = !sl && (ACTS[a].ikon ?? 'a_' + a), ikon = sk ? iconImg(sk.ikon, 16) : px && hasIcon(px) ? iconImg(px, 16) : egen && hasIcon(egen) ? iconImg(egen, 16) : `<span class="tecken">${(sl ? SLAG_TECKEN[sl] : ACTS[a].tecken) ?? '•'}</span>`;
    (m.get(name) ?? m.set(name, { name, ikon, acts: [] }).get(name)!).acts.push(a);
  }
  return [...m.values()];
})();
// tårtdiagram över den vakna tiden de senaste dygnen (vanorna bleknar, seder.ts). Bara de allra minsta delarna slås ihop
// till Annat (steg 3.10.5)
const SMA = 0.01;
// musen över en del av tårtan eller en rad: båda lyser och resten bleknar, hur många delar det än är
if (typeof document !== 'undefined') document.addEventListener('mouseover', e => {
  const t = e.target instanceof Element ? e.target : null, el = t?.closest<HTMLElement>('.tid [data-i]'), tid = el?.closest('.tid');
  for (const x of document.querySelectorAll('.tid .peka')) if (x.parentElement?.closest('.tid') !== tid || x.getAttribute('data-i') !== el?.dataset.i) x.classList.remove('peka');
  for (const d of document.querySelectorAll('.tid.har-peka')) if (d !== tid) d.classList.remove('har-peka');
  if (el && tid) { tid.classList.add('har-peka'); for (const x of tid.querySelectorAll(`[data-i="${el.dataset.i}"]`)) x.classList.add('peka'); }
});
// personens händelser (steg 9.2.108, personlogg.ts): senaste först, med slagets symbol och när det hände; en ihopslagen rad
// visar alla sina texter när man håller musen över den
// Händelser (steg 11.1.45 och 11.1.52): det viktiga, framträdandena och matcherna och bytena står här och inte i Översikt
function handHtml(p: Person) {
  const r = personRader(s, p);
  const extra = `${forrHtml(p)}${p.fame.length ? `<h3>Viktiga händelser</h3><ul class="fame">${p.fame.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
      ${(f => f ? `<h3>Framträdanden och matcher</h3>${f}` : '')(fritidLista({ person: p.id, antal: 8 }))}${bytenHtml(p.byten)}`;
  if (!r.length) return '<p class="muted">Inget särskilt har hänt ännu.</p>' + extra;
  return extra + `<h3>Dag för dag</h3><ul class="fame phand">${r.map(x => `<li${x.alla.length > 1 ? ` title="${esc(x.alla.join(' '))}"` : ''}><span title="${esc(PERSONLOGG[x.k].namn)}">${PERSONLOGG[x.k].ikon}</span> <span class="muted">${esc(clockTxt(x.t))}</span> ${esc(x.text)}</li>`).join('')}</ul>`;
}
function tidHtml(p: Person) {
  const tot = habitTotal(p) - vana(p, 'sova');
  if (!(tot > 0)) return '<p class="muted">Hen har inte hunnit göra något ännu.</p>';
  const all = HABIT_GROUPS().map(g => ({ g, v: habitShare(p, g.acts, tot) })).filter(x => x.v > 0).sort((a, b) => b.v - a.v);
  const stora = all.filter(x => x.v >= SMA), annat = all.filter(x => x.v < SMA).reduce((a, x) => a + x.v, 0);
  // färgerna ur paletten i tårtans ordning (steg 5.3.2.2), så att två delar bredvid varandra aldrig har samma färg
  const bitar = stora.map(x => ({ name: x.g.name, ikon: x.g.ikon, v: x.v }));
  const annatVad = all.filter(x => x.v < SMA).map(x => x.g.name.toLowerCase()); // det som är för litet för en egen bit (steg 11.1.46)
  if (annat > 0) bitar.push({ name: 'Annat', ikon: '<span class="tecken">…</span>', v: annat });
  const farg = (i: number) => tartFarg(i, bitar.length);
  // delen som är markerad med ett tryck: en i taget, samma ruta på tårtan och i listan
  const did = (n: string) => `ptid-${p.id}-${n}`, tidVald = bitar.find(b => hjalpOppen(did(b.name)))?.name;
  const valAttr = (n: string) => `data-hjalp="${esc(did(n))}" data-hjalp-grupp="ptid-${p.id}-"${n === tidVald ? ' class="vald"' : ''}`;
  const tart = tartSvg(bitar.map((b, i) => ({ v: b.v, titel: `${esc(b.name)}: ${Math.round(b.v * 100)} %`, attr: `style="--f:${farg(i)}" data-i="${i}" ${valAttr(b.name)}` })));
  const vald = bitar.some(b => b.name === tidVald);
  const hid = `tidforkl-${p.id}`;
  return `<p class="tidrub"><b>De senaste ${VANA_AR} åren</b> ${hjalpKnapp(hid, 'Vad visar tårtan?')}</p>${hjalpText(hid, `<p class="muted small">Den vakna tiden de senaste ${VANA_AR} åren, och det senaste väger mest. Tryck på en del eller en rad, eller håll musen över den, så lyser båda.${annatVad.length ? ` Annat är det som var för sig är under en procent: ${esc(annatVad.join(', '))}.` : ''}</p>`)}
    <div class="tid${vald ? ' har-vald' : ''}">${tart}
    <ul class="tidlista">${bitar.map((b, i) => `<li title="${esc(b.name === 'Annat' ? `Annat, var för sig under en procent: ${annatVad.join(', ')}` : b.name)}: ${Math.round(b.v * 100)} %" data-i="${i}" ${valAttr(b.name)}><span class="fg" style="background:${farg(i)}"></span>${b.ikon}<span class="namn">${esc(b.name)}</span><span class="pc">${Math.round(b.v * 100)} %</span></li>`).join('')}</ul></div>
    ${p.pratArbete ? `<p class="muted small">${iconImg('a_prata', 12)} ${p.pratArbete} samtal under arbetet</p>` : ''}
    ${pliktRad(p)}`;
}
// pliktkänslan (steg 11.1.46) står under Tiden med det den kommer av: flit, empati, byns sed Plikt och lagen
function pliktRad(p: Person) {
  if (ageOf(p, s.now) < ALDER.hjalper) return '';
  const d = duty(s, p), x = pliktDelar(s, p);
  const delar: Orsak[] = [{ namn: 'Grunden', v: x.bas }, { namn: 'Flit', v: x.flit }, { namn: 'Empati', v: x.empati }, { namn: `Byns sed ${SEDER.arbete.pos}`, v: x.sed }, ...x.lag ? [{ namn: 'Lagen', v: x.lag }] : []].filter(o => Math.abs(o.v) >= 0.005);
  return `<dl class="kv">${rad(p, 'plikt', 'Pliktkänsla', `${bar(d, 'skill')}<span>${d > 0.75 ? 'Plikttrogen' : d > 0.5 ? 'Gör sin del' : d > 0.3 ? 'Bekväm' : 'Lat'}</span>`, delar, ' %', 'Hur mycket hen arbetar för byn i stället för att vila.')}</dl>`;
}

// överst i personrutan (steg 6.9.1, Sammanfattningen överst i personrutan): aktivitetens symbol och handlingen, och medan hen
// pratar samtalets symbol och vem hen pratar med, på en rad. Skälet (task.why) kommer fram när man trycker på aktiviteten eller
// håller musen över den. Samtalet står med ämnet i texten, och hela samtalets text kommer fram på ämnets symbol
function statusRad(p: Person, med: Person | undefined) {
  const t = uppgiftVid(p);
  if (!t) return '–';
  const ik = utbIkon(t) ?? actIkon(t.act), why = t.why;
  const akt = `<span class="akt"${why ? ` title="${esc(why)}" tabindex="0"` : ''}>${ik && hasIcon(ik) ? iconImg(ik, 14) + ' ' : ''}${esc(gorText(p, t))}</span>`;
  if (!med) return akt;
  const x = p.prat?.m === med.id ? p.prat : undefined, om = x ? (x.k === 'vader' && x.o ? x.o : AMNEN[x.k].namn.toLowerCase()) : '', hel = x ? pratText(s, p) : '';
  const tips = [om && `Pratar om ${om}`, hel].filter(Boolean).join('. '), amne = om ? ` om ${esc(om)}` : '';
  // steg 9.2.93: ämnet står direkt i texten ("Pratar med Boa om blåsten"), och den längre texten om samtalet kommer fram när
  // man håller musen över ämnets symbol eller trycker på den
  const sym = `<span class="amne"${tips ? ` title="${esc(tips)}" tabindex="0"` : ''}>${x?.i && hasIcon(x.i) ? iconImg(x.i, 14) : '💬'}</span>`;
  // är samtalet själva aktiviteten står det i stället för den ("Samtalar med Gerrkar om regnet")
  if (/^Samtalar\b/.test(gorText(p, t))) return `<span class="akt">${sym} Samtalar med ${pLink(med)}${amne}</span>`;
  return `${akt} · <span class="akt">${sym} Pratar med ${pLink(med)}${amne}</span>`;
}
