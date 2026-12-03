// Scenarier för fas 15, grupp 12 (texterna, steg 15.1.114–15.1.120).
import * as SIM from '../../sim';
import { BERATTELSER, Fyllning, MallId, bedrifter, beskrivning, fyll } from '../../sim/berattelser';
import { SCENARIER, kor, testBy } from './hjalp';
import { START } from '../kor';
import { match, rikDag } from './kultur';
import { antal } from '../../sim/ord';
import { KONTROLLER, MALLKOLL } from '../textkoll';

// varianterna i en mall som gäller med fälten f
const giltiga = (m: MallId, f: Fyllning) => BERATTELSER[m].filter(v => typeof v === 'string' || v.om(f)).map(v => fyll(typeof v === 'string' ? v : v.t, f));

SCENARIER.persontext = {
  text: 'Steg 15.1.114: texterna om personen. Sportens titel är en titel och ingen bedrift, en upplevelse som varar en tid står inte som en stund, ärkefienden som inte hatar tillbaka kallas inte ovän åt båda håll, och det vackras verkan skrivs',
  kor: () => {
    const s = SIM.cloneState(testBy(10)), p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    p.fame.push('Den bästa i kast mot mål');
    const minne = giltiga('besk_minne', { hen: 'hon', Hen: 'Hon', honom: 'henne', hans: 'hennes', vid: 3, minne: 'levde i överflöd', varaktig: true });
    const fiende = giltiga('besk_fiende', { hen: 'hon', Hen: 'Hon', honom: 'henne', hans: 'hennes', fiende: 'Ask', omsesidig: false });
    const vacker = giltiga('besk_vacker', { namn: 'Ylva', hen: 'hon', honom: 'henne', del: 'mörka ögon', verkan: 'och den som möter dem glömmer vad den skulle säga' });
    const hed = giltiga('hedersnamn', { namn: 'Ylva', hen: 'hon', Hen: 'Hon', honom: 'henne', binamn: 'den kloka', helt: 'Ylva den kloka', skal: 'kom på hur man kan odla', tillst: false, barn: 0, kallt: false });
    const besk = beskrivning(s, p);
    return [
      ['sportens titel räknas inte som en bedrift', !bedrifter(p).some(x => x.startsWith('Den bästa i'))],
      [`en upplevelse som varar säger inte "var 3 år när" (${minne.length} varianter)`, minne.length > 0 && minne.every(t => !/var 3 år när|hände när/.test(t))],
      ['ärkefienden som inte hatar tillbaka kallas inte ovänner', fiende.length > 0 && fiende.every(t => !/är ovänner|är osams/.test(t))],
      ['det vackras verkan står i någon variant', vacker.some(t => t.includes('glömmer vad den skulle säga'))],
      ['barnen ropar inget när byn saknar barn', hed.every(t => !/Barnen/.test(t))],
      [`beskrivningen skrivs (${besk.slice(0, 80)}…)`, besk.length > 20 && !/undefined|\{/.test(besk)],
    ];
  },
};

SCENARIER.handelsetext = {
  text: 'Steg 15.1.115: texterna om händelserna i byn. Elden nämns bara när den brinner, den som dog vid elden "kom" inte "aldrig tillbaka", modern som dör i barnsäng håller inte barnet hela natten, en ensam jägare är ingen "de" och resan har inget eget verb i dödsorsaken',
  kor: () => {
    const bas = { namn: 'Ylva', helt: 'Ylva', hen: 'hon', Hen: 'Hon', honom: 'henne', hans: 'hennes', orsak: 'av kyla', alder: 'tre', natt: true, eld: false };
    const dog = giltiga('k_dog', { ...bas, nar: 'när hon lade ved på elden', orsakId: 'olycka' });
    const fodd = giltiga('k_fodd', { namn: 'Ask', barnet: 'son', mor: 'Ylva', foraldrar: 'Ylva och Bo', morDor: true, kallt: true, eld: false });
    const bjorn = giltiga('k_bjornjakt', { folk: 'Bo', de: 'han', De: 'Han', arstid: 'hösten', svara: '' });
    const ratt = giltiga('r_ratt', { ledare: 'Bo', namn: 'Ylva', hen: 'hon', honom: 'henne', straff: 'tillrättavisade', brott: 'tog bär', eld: false });
    return [
      ['elden brann lågt står inte när elden är släckt', dog.every(t => !/Elden brann/.test(t))],
      ['den som dog vid elden kom inte "aldrig tillbaka"', dog.every(t => !/aldrig tillbaka/.test(t))],
      ['modern som dör håller inte barnet hela natten, och ingen samlas kring en släckt eld', fodd.every(t => !/famnen|kring elden/.test(t))],
      ['en ensam björnjägare kallas inte de', bjorn.every(t => !/\b[Dd]e (fällde|orkade)/.test(t))],
      ['tinget samlas inte vid en släckt eld', ratt.every(t => !/vid elden|till elden/.test(t))],
      ['den försvunna dog "på en resa", utan "kom aldrig hem"', SIM.DODSORSAKER.forsvunnen.text === 'på en resa'],
    ];
  },
};

SCENARIER.bytext = {
  text: 'Steg 15.1.116: texterna om byn, krönikan och mästerverken. Elden nämns inte när framträdandet hölls på scenen, ett enda år står en gång, en ensam vinnare är inga vinnare, det första stycket säger inte "året därpå" och ett ensamt rövarläger står i singular',
  kor: () => {
    const publik = giltiga('f_publik', { n: 'tre', N: 'Tre', nTal: 3, scen: true, andel: 0.3 });
    const alder = giltiga('b_alder', { arstid: 'våren', Arstid: 'Våren', fran: 13, till: 13, aren: 'år 13', forsta: true, dodaTal: 0, foddaTal: 0, tomt: false });
    const slut = giltiga('m_slut', { vinnare: 'Ylva', Vinnare: 'Ylva', glad: true, lag: false, kort: false, nPub: 0 });
    const ar = giltiga('b_ar', { ar: 4, forsta: true, dodaTal: 0, foddaTal: 0 });
    const lager = giltiga('k_rovlager', { vem: 'Bo', lager: 'Hökvallen', skal: '', fler: false });
    const hstart = giltiga('h_start', { kund: 'Ylva', Kund: 'Ylva', handlare: 'Bo', Handlare: 'Bo', vara: 'rep', envara: 'ett rep', byn: true, salj: false });
    return [
      ['publiken framför scenen satt inte runt elden', publik.every(t => !/elden/.test(t)) && publik.some(t => /scenen/.test(t))],
      ['ett år står inte två gånger', alder.every(t => !/13 till 13/.test(t))],
      ['en ensam vinnare kallas inte vinnarna', slut.every(t => !/vinnarna/.test(t))],
      ['det första året säger inte därpå eller sedan', ar.every(t => !/därpå|Sedan|Så gick/.test(t))],
      ['ett ensamt läger står inte i plural', lager.every(t => !/samlades|Deras|dem som/.test(t))],
      ['varan har sin artikel', hstart.some(t => /ett rep/.test(t)) && hstart.every(t => !/för byn för/.test(t))],
    ];
  },
};

SCENARIER.loggtext = {
  text: 'Steg 15.1.117: texterna i loggen och samtalen. Krönikans dom står i dåtid med den dömde före efterledet, den som lärde sig i ett samtal "såg" inte "på", de som aldrig var vänner "är inte vänner längre" och saknamnen böjs i flertal',
  kor: () => {
    const ratt = giltiga('k_ratt', { namn: 'Omka', hen: 'hon', honom: 'henne', ledare: 'Ehild', Ledare: 'Ehild', brott: 'tog virke av Ehild', straff: 'dömde', straffEfter: ' till böter', arstid: 'hösten', person: false });
    const lart = giltiga('l_lart', { namn: 'Ikel', hen: 'han', av: 'Ulhild', lara: 'tvinna rep', hur: 'samtal' });
    const ovan = giltiga('l_ovanner', { namn: 'Fahild', med: 'Ikel', forr: false });
    return [
      ['domen står i dåtid med den dömde före efterledet', ratt.some(t => /dömde Omka till böter|dömde henne till böter/.test(t)) && ratt.every(t => !/dömde till böter Omka/.test(t))],
      ['den som lärde sig i ett samtal såg inte på', lart.every(t => !/såg på när/.test(t))],
      ['de som aldrig var vänner är inte "inte vänner längre"', ovan.every(t => !/inte vänner längre|Det som fanns/.test(t))],
      [`saknamnen i flertal (${antal(3, 'jordgubbsplanta')})`, antal(3, 'jordgubbsplanta') === 'tre jordgubbsplantor'],
      ['dödsorsaken och sjukdomen i bestämd form', SIM.SJUKDOMAR.magsjuka.bf === 'magsjukan'],
    ];
  },
};

SCENARIER.ovrigatext = {
  text: 'Steg 15.1.118: de andra texterna. Teknikernas verkan har ett subjekt utanför kortet, latrinens text saknar moderna ord, en ensam vinnare i dragkamp står inte i lag, sporttiteln är hel svenska och publiken sitter inte i gräset i snön',
  kor: () => {
    const dar = Object.values(SIM.TEKNIK as unknown as Record<string, { effekt?: string }>).filter(t => /^Där\b/.test(t.effekt ?? ''));
    const start = giltiga('m_start', { spelare: 'Bo och Ylva', Spelare: 'Bo och Ylva', sport: 'dragkamp', lag: true, n: 'två' });
    const pub = giltiga('m_publik', { publik: 'Bo', Publik: 'Bo', nPub: 1, sport: 'brottning', sno: true });
    return [
      [`ingen teknik börjar sin verkan med "Där" (${dar.length})`, dar.length === 0],
      ['latrinen nämner ingen toa', !/toa/i.test(String((SIM.TEKNIK as unknown as Record<string, { effekt?: string }>).latrin?.effekt))],
      ['lagen i dragkamp drar inte i var sin ände', start.every(t => !/var sin ände/.test(t))],
      ['ingen sitter i gräset i snön', pub.every(t => !/gräset/.test(t))],
    ];
  },
};

SCENARIER.textkontroll = {
  text: 'Steg 15.1.119, 16.1.96, 16.1.97 och 16.1.98: kontrollerna som håller texterna naturliga, grödornas namn i förlustraden, ryktena efter "är" och skälet i leken och brottningen. En omskrivning (samma fält, villkor och innehållsord), elden eller natten utan villkor och formulärets språk ("Härkomst:", "partner") larmar, och de rätta varianterna gör det inte',
  kor: () => {
    const reg = {
      prov: ['{namn} gick till sjön.', 'Till sjön gick {namn}.', { t: 'Vid elden satt {namn}.', om: (f: Fyllning) => f.eld === true }, 'Om natten sov {namn}.', 'Vid elden sjöng {namn}.'],
    };
    const om = MALLKOLL.find(k => k.id === 'omskrivning')!.hitta(reg), lage = MALLKOLL.find(k => k.id === 'lage')!.hitta(reg);
    const form = KONTROLLER.find(k => k.id === 'formular')!, kon = () => undefined;
    return [
      ...(() => { // skälet för en lekbrottning och en brottningsmatch har inget ord två gånger (steg 16.1.98)
        const dubbel = (w: string) => { const o = w.toLowerCase().split(/[\s.,]+/).filter(x => x.length > 2); return o.some((x, n) => o.indexOf(x) !== n); };
        const s = SIM.createState(6, START), barn = SIM.living(s).slice(0, 2); // två som leker (åldern spelar ingen roll för leken)
        for (const q of barn) { q.x = barn[0]!.x; q.y = barn[0]!.y; q.task = { act: 'leka', phase: 'do', tx: q.x, ty: q.y, until: s.now + SIM.HOUR, carry: 0, why: '' } as SIM.Task; }
        if (barn.length === 2) SIM.lekSteg(s, barn[0]!, 1e6);
        const lek = barn[0]?.task?.why ?? '';
        const b = rikDag(3), med = SIM.living(b).filter(q => SIM.ageOf(q, b.now) >= SIM.ALDER.vuxen).slice(0, 4); match(b, 'brottning', med);
        let brott = ''; kor(b, 1, () => { const g = (b.kartStrider ?? []).find(x => x.st.avsikt === 'brottning'); const k = g?.st.kampar.find(x => x.pid !== undefined); if (!brott && g && k) brott = SIM.stridSkal(g, SIM.byId(b, k.pid!)!); }); // skälet för den som går in i kampen
        return [[`skälet säger inget två gånger, på lek (${lek}) och i brottningen (${brott})`, !!lek && !!brott && !dubbel(lek) && !dubbel(brott)] as [string, boolean]];
      })(),
      ...(() => { // texten efter "är" och "som" i ryktena (som, annars namn) börjar inte med ett verb i presens (steg 16.1.97): ett ord på -r
        const fel = Object.entries(SIM.INTRYCK).filter(([, d]) => /r$/.test((d.som ?? d.namn).split(' ')[0]!)).map(([k, d]) => `${k}: ${d.som ?? d.namn}`);
        return [[`ryktena blir hela meningar efter "är" (${SIM.INTRYCK.medByn.som ?? SIM.INTRYCK.medByn.namn}${fel.length ? `; fel: ${fel.join(', ')}` : ''})`, fel.length === 0] as [string, boolean]];
      })(),
      ...(() => { // förlustraden för varje gröda har grödans bestämda form och inget ord på -na som inte är den (steg 16.1.96)
        const fel = (Object.entries(SIM.GRODOR) as [string, SIM.GrodaDef][]).filter(([, d]) => { const r = SIM.forlustRad('frost', d, 'Alva'); return !r.includes(d.bf) || r.split(/[\s.,]+/).some(w => /na$/.test(w) && w !== d.bf); }).map(([k]) => k);
        return [[`förlustraden böjer varje grödas namn rätt (${SIM.forlustRad('frost', SIM.GRODOR.kal as SIM.GrodaDef)}${fel.length ? `; fel: ${fel.join(', ')}` : ''})`, fel.length === 0] as [string, boolean]];
      })(),
      [`omskrivningen hittas (${om.map(x => x.vad).join(' | ')})`, om.length === 1 && /\[0\] och \[1\]/.test(om[0].vad)],
      [`elden och natten utan villkor larmar, med villkor inte (${lage.length})`, lage.length === 2 && lage.every(x => !/\[2\]/.test(x.vad))],
      ['"Härkomst:" och "partner" larmar', !!form.hitta('Härkomst: dotter till Ask.', {}, kon, true) && !!form.hitta('Hon lever med sin partner.', {}, kon, true)],
      ['en vanlig mening larmar inte', !form.hitta('Hon lever med Ask, och Ylva är hennes bästa vän.', {}, kon, true)],
      [`inga mallar har formulärets ord (${Object.values(SIM.BERATTELSER).flat().filter(v => form.hitta((typeof v === 'string' ? v : v.t).replace(/\{\w+\}/g, 'Ask'), {}, kon, true)).length})`,
        Object.values(SIM.BERATTELSER).flat().every(v => !form.hitta((typeof v === 'string' ? v : v.t).replace(/\{\w+\}/g, 'Ask'), {}, kon, true))],
    ];
  },
};
