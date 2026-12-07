export const meta = {
  name: 'radbryt',
  description: 'Leta efter texter i spelets paneler som bryts ord för ord fast det finns plats, följ dem till CSS:en och pröva rättningar',
  whenToUse: 'När Björn ser dåliga radbrytningar, eller efter större ändringar i panelerna. Kräver en worktree med npm run build och radbryt-lib.ts i src/test/.',
  phases: [{ title: 'Utforska' }, { title: 'Orsak' }, { title: 'Pröva' }],
}
// args: { kod: worktree med det byggda spelet och src/test/radbryt-lib.ts, ut: mapp för bilder och skript, bas: radbryt.json från radbryt-mat.ts }
const KOD = args.kod, UT = args.ut
const FYND = { type: 'object', properties: { fynd: { type: 'array', items: { type: 'object', properties: {
  vy: { type: 'string' }, skarm: { type: 'string', enum: ['dator', 'mobil', 'bada'] }, text: { type: 'string' }, vag: { type: 'string' },
  hur: { type: 'string' }, ledigt: { type: 'string' }, bild: { type: 'string' }, klass: { type: 'string' } },
  required: ['vy', 'skarm', 'text', 'vag', 'hur', 'bild', 'klass'] } }, tackt: { type: 'array', items: { type: 'string' } }, ej_nadda: { type: 'array', items: { type: 'string' } } },
  required: ['fynd', 'tackt'] }
const ORSAK = { type: 'object', properties: { orsaker: { type: 'array', items: { type: 'object', properties: {
  namn: { type: 'string' }, fynd: { type: 'array', items: { type: 'string' } }, kalla: { type: 'string' }, orsak: { type: 'string' },
  rattning: { type: 'string' }, fore: { type: 'string' }, efter: { type: 'string' }, bilder: { type: 'array', items: { type: 'string' } },
  risk: { type: 'string' }, generell: { type: 'boolean' } },
  required: ['namn', 'fynd', 'kalla', 'orsak', 'rattning', 'fore', 'efter', 'generell'] } } }, required: ['orsaker'] }
const DOM = { type: 'object', properties: { domar: { type: 'array', items: { type: 'object', properties: {
  index: { type: 'number' }, haller: { type: 'boolean' }, skal: { type: 'string' }, battre: { type: 'string' } }, required: ['index', 'haller', 'skal'] } } }, required: ['domar'] }

const BAKGRUND = `Spelet är byggt i ${KOD} (samhallssimulatorn.html; källan i src/ui/ och stilen i src/template.html; ARKITEKTUR.md säger vad som är vad). Ändra INGET i ${KOD}/src utom egna nya skript i ${KOD}/src/test/ med namn som börjar på rb-, och kör inga av spelets tester. ${KOD}/src/test/radbryt-lib.ts har oppna(skarm) som öppnar spelet med en sparad testby i Playwright (dator 1300×850 eller mobil 390×844; klockan står still, flytta den med pg.clock.runFor(ms)), och mata(pg, vy) som mäter alla synliga texter och ger dem som bryts för tätt: sorter 'ordvis' (nästan ett ord per rad), 'plats_bredvid' (högst 2,5 ord per rad fast rutan har plats för det längsta ordet till), 'ord_delat' (ett ord delat på rader fast det finns plats), med vägen i DOM:en, bredderna och den beräknade stilen för texten, föräldern och farföräldern. Kör skript med: cd ${KOD} && npx tsx src/test/rb-<namn>.ts. Spara bilder i ${UT}/ (skärmbild med pg.screenshot, gärna bara rutan med locator.screenshot) och titta själv på dem: mätningen missar sådant som en människa ser, och tar ibland med sådant som är rätt. Kör högst en webbläsare åt gången och stäng den (b.close()). Svara på svenska.

Det Björn klagar på: många texter i spelet bryts efter varje ord fast det finns plats bredvid, så att ytan inte används. Det gäller inte text som med rätta bryts för att rutan är smal (ett namn under ett porträtt kan få två rader), utan text i en ruta som är smalare än den behöver vara, en kolumn som är för smal fast det finns plats, en flexbox där texten krymper fast grannen inte behöver platsen, ett max-width som är för litet, en text som får nowrap-bitar så att resten trycks ihop, eller ett ord som delas.`

const OMRADEN = [
  { id: 'flikar', text: 'De högra panelerna: varje flik (knapparna .tabs button[data-tab]) och det man kan öppna i dem: klicka på raderna i listorna, öppna detaljerna (▸), hjälpknapparna (?), underflikarna och knapparna i panelerna. Både dator och mobil.' },
  { id: 'person', text: 'Personens ruta: klicka på flera olika personer i porträttraden ([data-id]), ett barn, en gammal, en ledare och en gäst om det finns, och gå igenom alla personens underflikar (symbolerna under porträttet) och det som går att fälla ut i dem. Både dator och mobil.' },
  { id: 'rutor', text: 'Rutorna som visas när man håller musen över eller trycker på något: symbolerna i sidhuvudet, förrådet till vänster, porträttraden, ikonerna i panelerna, och saker, hus, djur och människor på kartan (håll musen över eller klicka på kartan där byn är; pg.mouse.move/click). Både dator och mobil (tryck i mobilen).' },
  { id: 'ovrigt', text: 'Allt annat: inställningarna (kugghjulet), notiserna och krönikan, världskartan och omvärlden, dialogrutor och frågor, förrådet och lagret till vänster, sidhuvudet, porträttraden och knapparna nere till höger. Både dator och mobil, också med en smal datorskärm (1000×700) och en bred mobil (430×932) om du hinner.' },
]

phase('Utforska')
const utforskat = await parallel(OMRADEN.map(o => () => agent(`Du letar efter dåliga radbrytningar i Samhällssimulatorns paneler. ${BAKGRUND}

Ditt område: ${o.text}

Gör så här: skriv ett skript ${KOD}/src/test/rb-${o.id}.ts som öppnar spelet, går igenom området vy för vy, kör mata för varje vy och tar en bild, och skriver resultatet som JSON i ${UT}/${o.id}.json. Titta på bilderna och lägg till det mätningen missar. För varje fynd: vyn, skärmen, texten, vägen i DOM:en, hur den bryts (rader och ord), hur mycket plats som står tom bredvid, bilden och en kort nyckel 'klass' för den CSS-regel eller det element som troligen styr bredden (t.ex. '.sedord', 'dt i .panelkropp dl'), så att lika fynd kan läggas ihop. Ta inte med text som med rätta bryts. Lista vyerna du täckt i 'tackt' och det du inte nådde i 'ej_nadda'.`, { label: `utforska ${o.id}`, phase: 'Utforska', schema: FYND })))

// samma klass i flera vyer är samma orsak: grupperna läggs ihop här (alla fynd behövs samtidigt)
const alla = utforskat.filter(Boolean).flatMap((r, i) => r.fynd.map(f => ({ ...f, omrade: OMRADEN[i].id })))
const perKlass = new Map()
for (const f of alla) { const k = (f.klass || f.vag.split(' > ').slice(-2).join(' > ')).trim(); (perKlass.get(k) ?? perKlass.set(k, []).get(k)).push(f) }
const klasser = [...perKlass.entries()].sort((a, b) => b[1].length - a[1].length)
log(`${alla.length} fynd i ${klasser.length} klasser`)
if (!klasser.length) return { utforskat, orsaker: [] }
// högst fyra grupper av klasser, så att varje agent får sina klasser att följa till källan
const N = Math.min(4, klasser.length), grupper = Array.from({ length: N }, () => [])
klasser.forEach((k, i) => grupper[i % N].push(k))

const res = await pipeline(grupper,
  (g, _o, i) => agent(`Du följer dåliga radbrytningar i Samhällssimulatorn till källan och prövar en rättning. ${BAKGRUND}

Dina fynd, grupperade efter klass (JSON): ${JSON.stringify(g.map(([k, fs]) => ({ klass: k, fynd: fs.map(f => ({ vy: f.vy, skarm: f.skarm, text: f.text, vag: f.vag, hur: f.hur, ledigt: f.ledigt, bild: f.bild })) })))}

För varje orsak (flera klasser kan ha samma orsak, t.ex. en regel i template.html som gäller alla listor):
1. Hitta var bredden eller brytningen bestäms: fil:rad i src/template.html eller src/ui/ (grep på klassen), och varför texten blir så smal (beräknad stil, föräldern, flex, grid, max-width, white-space, text-wrap, .ihop från ui/radbryt.ts).
2. Föreslå en rättning, helst en generell regel som gäller alla paneler och inte en regel för just den här texten (CLAUDE.md: register och ett ställe per sak; en egen regel för ett särfall är inte bra).
3. Pröva den: skriv ${KOD}/src/test/rb-ratt${i}-<namn>.ts som öppnar vyn, mäter med mata och tar en bild, sedan lägger in rättningen med pg.addStyleTag({ content: '...' }) (eller ändrar elementet med pg.evaluate om rättningen är i TypeScript), mäter och tar en bild igen, på dator och mobil. Skriv antalet fynd före och efter, och titta på bilderna: inget annat i vyn får se sämre ut (ingen text utanför sin ruta, ingen rullning i sidled, rubriker och tal fortfarande i linje).
Ange 'generell' = true när rättningen är en regel som gäller alla paneler eller alla av ett slag.`, { label: `orsak ${i}`, phase: 'Orsak', schema: ORSAK }),
  (r, _g, i) => {
    if (!r || !r.orsaker.length) return { orsaker: [], domar: [] }
    const lista = r.orsaker.map((o, k) => `${k}. ${o.namn}\n   Källan: ${o.kalla}\n   Orsak: ${o.orsak}\n   Rättning: ${o.rattning}\n   Före: ${o.fore}  Efter: ${o.efter}  Bilder: ${(o.bilder ?? []).join(', ')}`).join('\n')
    return agent(`Du är skeptiker för rättningar av radbrytningar i Samhällssimulatorn. ${BAKGRUND}

Pröva varje rättning: stämmer orsaken med koden (läs raden i template.html eller src/ui/), blir det verkligen bättre (kör om agentens skript eller ett eget, och titta på bilderna före och efter), förstör den något annat i andra vyer eller på mobilen (pröva minst två andra flikar med rättningen inlagd och mät med mata; titta efter text utanför sin ruta, rullning i sidled och brutna rubriker), och är den en egen regel för ett särfall där en generell regel hade räckt? Är du osäker, haller=false. Har du en bättre rättning, skriv den i 'battre'.

${lista}`, { label: `pröva ${i}`, phase: 'Pröva', schema: DOM }).then(d => ({ orsaker: r.orsaker, domar: d?.domar ?? [] }))
  })
return {
  tackt: utforskat.filter(Boolean).map((r, i) => ({ omrade: OMRADEN[i].id, tackt: r.tackt, ej_nadda: r.ej_nadda ?? [] })),
  antalFynd: alla.length, fynd: alla,
  orsaker: res.filter(Boolean).flatMap(g => g.orsaker.map((o, k) => ({ ...o, dom: g.domar.find(d => d.index === k) ?? null }))),
}
