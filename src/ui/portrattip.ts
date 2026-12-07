import { Person, halsa, ageOf, moodOf, taskName, yrkeNamn } from '../sim';
import { LAG, bar, esc, lagstBehov, tempBar, trend } from './hjalp';
import { s, uppgiftVid } from './lage';
import { figurSvg, portrattImg } from './folkbild';
import { skapad } from './utseende';
import { bytesNu } from './jakt';

// rutan över porträttraden (.tip): vad den säger om personen och var den står. Utan egen kod som körs när filen läses, så att
// scenarierna kan rita rutan (steg 16.3.77, porträttrutan i kontroll.ts)

// det personen gör just nu, kort: den som byter visar det (steg 9.2.46), annars uppgiften vid tiden som visas (steg 4.5.6.5)
export const shortAct = (p: Person) => { const b = bytesNu(p); if (b) return b.split(':')[0]; const t = uppgiftVid(p); return t ? taskName(t) : '–'; };
export function tipHtml(p: Person) {
  const m = moodOf(p, s.now), why = uppgiftVid(p)?.why, lagst = lagstBehov(p), h = halsa(p); // skälet ur samma uppgift som den som syns
  return `<div class="tiphead">${portrattImg(skapad(s, p), 'big')}<h4>${esc(p.name)}</h4>${figurSvg(skapad(s, p), 'kortfigur', 'Figuren')}</div><p class="op">${p.sex === 'k' ? 'Kvinna' : 'Man'}, ${Math.floor(ageOf(p, s.now))} år${yrkeNamn(s, p) ? ' · ' + esc(yrkeNamn(s, p)!) : ''}</p>
    <p>${shortAct(p)}</p>${why ? `<p class="op">${esc(why)}</p>` : ''}
    <dl><dt>Humör</dt><dd>${bar(m, m < LAG.olycklig ? 'low' : '', trend(p, 'humor', m))}</dd><dt>Mättnad</dt><dd>${bar(p.hunger, p.hunger < LAG.hunger ? 'low' : '', trend(p, 'hunger', p.hunger))}</dd>
    <dt>Vila</dt><dd>${bar(p.rest, '', trend(p, 'rest', p.rest))}</dd><dt>Hälsa</dt><dd>${bar(h, h < LAG.halsa ? 'low' : '', trend(p, 'health', h))}</dd><dt>Temperatur</dt><dd>${tempBar(p.warm, trend(p, 'warm', p.warm))}</dd></dl>
    ${lagst ? `<p class="op">Lägst just nu: ${esc(lagst.namn.toLowerCase())}</p>` : ''}<p class="op">Tryck för att välja. Ögat i rutan följer.</p>`;
}
// var rutan står i kartan (ram): ovanför porträttet (knapp), som står längst ner (steg 5.3.3.4), och till vänster om
// knappkolumnen med runstenarna (Krönika, Byns tal, Omvärlden), vars vänsterkant är stenar, med 8 punkters luft, så att
// figuren och sista raden aldrig hamnar under knapparna (steg 16.3.77). b och h är rutans bredd och höjd. Bara tal in och ut,
// så att scenariot kör samma regel i webbläsaren
export const tipPlats = (ram: { left: number; top: number; width: number }, knapp: { left: number; top: number }, stenar: number, b: number, h: number) => {
  const hoger = Math.min(ram.width, stenar - ram.left) - 8;
  return { left: Math.max(8, Math.min(hoger - b, knapp.left - ram.left)), top: Math.max(8, knapp.top - ram.top - h - 6) };
};
