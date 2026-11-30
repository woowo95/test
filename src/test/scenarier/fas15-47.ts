// Scenarier för fas 15, grupp 47 (byns flagga, banret, banret som byte och merkesmannen, steg 15.5.11–15.5.14).
import * as SIM from '../../sim';
import { SCENARIER, testBy } from './hjalp';
import { readFileSync } from 'node:fs';
import { FK, FLAGGMOTIV, flaggPal, flaggRader } from '../../ui/flaggbild';
import { ritaPergament } from '../../ui/pergament';
import { PALETT } from '../../palett';

const PAL = new Set(PALETT.flatMap(r => r.toner));

SCENARIER.flagga = {
  text: 'Steg 15.5.11: byns flagga sätts ihop ur FLAGGDELAR (form, kant, fält och motiv) ur byns frö och historia, med de färger byn färgat i. Två byar med olika frö får olika flaggor, samma by får samma flagga i spelet och i ikappräkningen, en by som fällt en björn kan få björnen som motiv, och flaggan ritas i paletten på världskartan, över färderna och i byns ruta',
  kor: () => {
    const s = SIM.cloneState(testBy(10)), vl = s.varld!;
    // olika frö: huvudbyn med 40 frön och byarna i världen
    const nycklar = new Set<string>(), utan = SIM.cloneState(s); delete utan.bjornFalld; if (utan.stat) delete utan.stat.bjornDodadIStrid;
    for (let i = 0; i < 40; i++) { const t = SIM.cloneState(utan); t.seed = s.seed + i * 7919; nycklar.add(SIM.flaggNyckel(SIM.flaggaNu(t))); }
    const rader = (vl.rader ?? []).filter(r => r.nr !== vl.huvud), radNyck = new Set(rader.map(r => SIM.flaggNyckel(SIM.radFlagga(vl, r))));
    const a = SIM.cloneState(s); a.seed = s.seed + 1;
    // samma by: samma flagga efter sparningen, och flaggan drar inget ur slumpen
    const f0 = SIM.flaggNyckel(SIM.byFlagga(s)), rng0 = JSON.stringify(s.rngs);
    const sparad = SIM.cloneState(s), f1 = SIM.flaggNyckel(SIM.byFlagga(sparad));
    // björnen: en by som fällt en björn har björnen bland motiven, och många frön ger den björnen
    const med = SIM.cloneState(utan); med.bjornFalld = SIM.yearNo(med, med.now);
    let bjorn = 0;
    for (let i = 0; i < 20; i++) { const t = SIM.cloneState(med); t.seed = s.seed + i * 104729; if (SIM.flaggaNu(t).motiv === 'bjorn') bjorn++; }
    // färgerna: ofärgad utan färgning, de färger byn färgat i annars
    const ofargad = SIM.cloneState(s); for (const f of SIM.FARG_LIST) if (ofargad.stat) delete ofargad.stat['fargat_' + f];
    const rod = SIM.cloneState(ofargad); (rod.stat ??= {}).fargat_rott = 3;
    const fo = SIM.flaggaNu(ofargad), fr = SIM.flaggaNu(rod);
    // bilden: alla former och motiv är platshållare i 16 × 16 i paletten, och formerna skiljer sig
    const alla = Object.keys(SIM.FLAGGDELAR.form).flatMap(form => Object.keys(SIM.FLAGGDELAR.kant).flatMap(kant => Object.keys(SIM.FLAGGDELAR.falt).flatMap(falt => Object.keys(SIM.FLAGGDELAR.motiv).map(motiv => ({ form, kant, falt, motiv, f1: 'rott', f2: 'blatt' } as SIM.Flagga)))));
    const form = alla.every(f => { const r = flaggRader(f), p = flaggPal(f); return r.length === FK && r.every(x => x.length === FK && [...x].every(c => c === '.' || (p[c] && PAL.has(p[c])))); });
    const formBild = new Set(Object.keys(SIM.FLAGGDELAR.form).map(k => flaggRader({ ...alla[0], form: k, motiv: 'runa' }).join('')));
    const motivOk = Object.keys(SIM.FLAGGDELAR.motiv).every(k => FLAGGMOTIV[k]?.length === 7 && FLAGGMOTIV[k].every(r => r.length === 7));
    // världskartan: byns flagga ritas vid byn
    const v = SIM.varldMark(s)!, hb = (vl.platser ?? []).find(p => p.by === vl.huvud)!;
    const b0 = ritaPergament(vl, v, undefined, []), b1 = ritaPergament(vl, v, undefined, [], undefined, new Map([[hb.nr, SIM.byFlagga(s)]]));
    let skiljer = 0;
    for (let i = 0; i < b0.data.length; i += 4) if (b0.data[i] !== b1.data[i] || b0.data[i + 1] !== b1.data[i + 1]) skiljer++;
    const kod = readFileSync(new URL('../../ui/varldskarta.ts', import.meta.url), 'utf8');
    return [
      [`olika frön ger olika flaggor i en by utan minnen (${nycklar.size} av 40), och byarna i världen olika (${radNyck.size} av ${rader.length})`, nycklar.size >= 30 && radNyck.size >= Math.min(rader.length, Math.ceil(rader.length * 0.7))],
      ['två byar med olika frö har olika flaggor', SIM.flaggNyckel(SIM.flaggaNu(a)) !== SIM.flaggNyckel(SIM.flaggaNu(s))],
      [`samma by får samma flagga efter sparningen (${SIM.flaggText(SIM.byFlagga(s))}), och flaggan drar inget ur slumpen`, f0 === f1 && JSON.stringify(s.rngs) === rng0],
      [`en by som fällt en björn har björnen bland motiven, och får den ibland (${bjorn} av 20 frön)`, SIM.flaggMotiv(med).includes('bjorn') && !SIM.flaggMotiv(utan).includes('bjorn') && bjorn >= 3],
      [`utan färgning är flaggan ofärgad (${SIM.flaggText(fo)}), och en by som färgat rött får rött (${SIM.flaggText(fr)})`, fo.f1 === undefined && fo.f2 === undefined && fr.f1 === 'rott' && fr.falt === 'en'],
      [`varje flagga är 16 × 16 punkter i paletten (${alla.length} flaggor), formerna skiljer sig och varje motiv har en platshållare`, form && formBild.size === Object.keys(SIM.FLAGGDELAR.form).length && motivOk],
      [`flaggan ritas vid byn på världskartan (${skiljer} punkter)`, skiljer >= 40],
      ['kartan ritar flaggan över färderna och sällskapen och i byns ruta', /radensFlagga\(s, f\.fran\)/.test(kod) && /byFlagga\(s\); g\.drawImage\(flaggBild/.test(kod) && /class="vkFlagga"/.test(kod)],
    ];
  },
};
