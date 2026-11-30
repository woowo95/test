export const meta = {
  name: 'spelgranskning',
  description: 'Spelet i webbläsaren med Björns by (varld edeafa94, opublicerad): fem spelare granskar var sin del, en skeptiker prövar felen',
  phases: [
    { title: 'Spela', detail: 'fem spelare i webbläsaren' },
    { title: 'Pröva', detail: 'skeptiker per del' },
  ],
}

const W = '/home/user/wf-spel'
const SP = '/tmp/claude-0/-home-user-test/83305725-47ce-525c-849f-73d62fd848ce/scratchpad/spel'
const BILDER = '/home/user/test/granskning/workflow/rapporter/bilder-spel'

const SCHEMA = { type: 'object', properties: {
  sammanfattning: { type: 'string' },
  kansla: { type: 'string', description: 'hur det känns för en spelare, några meningar, ärligt' },
  bra: { type: 'array', items: { type: 'string' }, description: 'det som fungerar och ser bra ut' },
  fel: { type: 'array', items: { type: 'object', properties: {
    titel: { type: 'string' }, vad: { type: 'string', description: 'vad spelaren ser, med bild och siffror' },
    orsak: { type: 'string', description: 'fil:rad och ett kort citat ur koden' },
    slag: { type: 'string', enum: ['koden gör inte det dokumentet säger', 'dokumentet säger emot sig självt eller är oklart', 'fel i koden', 'saknas i dokumentet', 'ser fult ut'] },
    allvar: { type: 'string', enum: ['fel', 'fult', 'smasak'] },
    losning: { type: 'string', description: 'så exakt att en programmerare inte kan misstolka: fil, funktion, vad som ändras; eller vad Björn måste avgöra' },
    bild: { type: 'string' } }, required: ['titel', 'vad', 'orsak', 'slag', 'allvar', 'losning'] } },
  bilder: { type: 'array', items: { type: 'string' }, description: 'de bästa bilderna, sökvägar' } },
  required: ['sammanfattning', 'kansla', 'bra', 'fel', 'bilder'] }
const DOM = { type: 'object', properties: { domar: { type: 'array', items: { type: 'object', properties: {
  titel: { type: 'string' }, haller: { type: 'boolean' }, varfor: { type: 'string' }, losning: { type: 'string' },
  gaffatejp: { type: 'boolean' }, bjorn: { type: 'boolean', description: 'ett designbeslut som Björn måste ta' } },
  required: ['titel', 'haller', 'varfor', 'losning', 'gaffatejp', 'bjorn'] } } }, required: ['domar'] }

const BAKGRUND = `Du spelar och granskar Samhällssimulatorn (en pixelby i den nordiska järnåldern) i webbläsaren, som spelaren Björn ser den. Svara på svenska.
Koden är den senaste opublicerade (grenen varld, commit edeafa94) i ${W}, byggd till ${W}/samhallssimulatorn.html, med node_modules. ÄNDRA INGA FILER i ${W}. Egna skript läggs i ${SP}/<din del>/ (mkdir -p). Läs ${W}/ARKITEKTUR.md för att hitta filerna; gränssnittet ligger i src/ui/ och src/template.html.
Öppna spelet med Björns egen by (Randhildtorp, 26 invånare, år 39) så här, i ett Node-skript (CommonJS, kör med node):
  const { oppna } = require('${SP}/oppna.cjs');
  const { b, ctx, pg, fel } = await oppna('dag' /* kl 11 */ eller 'natt' /* kl 21.30 */, { mobil: false, morkt: false, skala: 2 });
Klockan står still: flytta den med await pg.clock.runFor(ms) (spelet följer den riktiga klockan; en minut är ungefär sex timmar i spelet, så kör några sekunder åt gången för att se rörelse). Först visas rutan "Välkommen tillbaka": stäng den med knappen "Till byn" (eller granska den om det är din del). window.__byn ger s (byn), ui, cam (cam.zoom, cam.x/y = ruta*16), layout(), selectPerson(id), visa. Hovra med pg.mouse.move, klicka med pg.click eller pg.mouse.click. fel = sidans JS-fel. Stäng med await b.close().
Bara en webbläsare åt gången per skript, och kör skripten med flock /tmp/wf-tung.lock node <skript> (datorn har fyra kärnor och delas med en annan spelare). Spara bilderna i ${BILDER} (mkdir -p) med din dels namn först, deviceScaleFactor 2, och TITTA själv på varje bild (Read) innan du drar slutsatser.
Designdokumentet: ToolSearch "select:mcp__Claude_Docs__read", read med ref {object:'node', id:<flik>}, container {kind:'project', id:'McP5446XiGQaJ3hbs9YXrc'}, payload {kind:'search', pattern:'<ord>'}. Flikar: Spelaren och bilden 4da7159f-9102 (det visuella, kartbilden och panelerna, bildstilen), Människan 8a49fa38-f44f, Samhället cdfbe33f-786f, Färdplan a9cc2e7b-e289. Skriv aldrig i dokumentet.
Redan kända och inskrivna (ta inte med dem igen): namnet som flyttas när musen är över en kolonist (16.1.21), gudarnas berättelse i en smal spalt (16.1.22), delraden i runstenarnas paneler som hoppar (16.1.23), trängseln vid elden (16.1.15), för lite att göra och för lite ljus på natten (16.1.16–16.1.20 och 16.1.25), taket för troslärer (16.1.24). Sök i Färdplanen på funktionens eller sakens namn innan du skriver ett fel, och ta inte med det som redan står som ett obyggt steg.
Varje fel ska vara grundat: en bild, vad som syns, och orsaken i koden (fil:rad). Lösningen ska vara så exakt att en programmerare inte kan misstolka den. Säger dokumentet något annat, eller inget, säg vad Björn måste avgöra. Fältet kansla är viktigast: hur känns det att spela.`

const DELAR = [
  { id: 'kartan', text: `Din del: KARTAN PÅ DAGEN ('dag'). Titta på byn i olika zoom: folket (rör de sig naturligt, står de i klunga, går de genom väggar eller saker), husen, stationerna, sakerna på marken, högarna i förrådet, fälten, träden och djuren. Klicka på några kolonister och saker och se vad som händer på kartan. Kör klockan några minuter i steg och jämför bilder. Är något svårt att förstå eller fult?` },
  { id: 'natten', text: `Din del: KARTAN PÅ NATTEN ('natt'). Ljuset och mörkret, eldarna och facklorna, vad folk gör och hur det ser ut, sömnen, vakten, pratbubblorna och tecknen över huvudena. Kör klockan några minuter i steg. Är det läsbart, vackert, levande? (Mängden ljus och nattens sysslor är redan inskrivna; titta på hur det som finns ser ut och fungerar.)` },
  { id: 'panelerna', text: `Din del: RUNSTENARNA OCH DERAS PANELER till höger (Seder, Styre, Tro, Teknik, Krönika, Byns tal, Omvärlden) och kugghjulet. Öppna varje panel och varje del i den, läs texterna, hovra över symbolerna, tryck på det som går att trycka på. Text som bryts fel, klipps, överlappar, tomma rutor, siffror utan förklaring, symboler som inte går att förstå, knappar som inte gör något.` },
  { id: 'personen', text: `Din del: PERSONRUTAN, PORTRÄTTRADEN, FÖRRÅDET OCH NOTISERNA. Rutan "Välkommen tillbaka" (texten och knapparna), notiserna, porträttraden längst ner, personrutan med alla flikar (tryck på en kolonist), förrådsspalten till vänster (fäll ut, hovra), och rutorna för saker, stationer och djur när man trycker på dem på kartan. Text som bryts fel, klipps, upprepas, är obegriplig eller fel.` },
  { id: 'mobil', text: `Din del: MOBILEN OCH MÖRKT LÄGE, och IKAPPRÄKNINGEN. (1) Öppna 'dag' med { mobil: true } och gå igenom kartan, porträtten, en personruta och två runstenar: får allt plats, går det att trycka, syns texten. (2) Öppna 'dag' med { morkt: true } på datorn: ser panelerna rätt ut i mörkt läge. (3) Ikappräkningen: öppna 'dag', stäng välkomstrutan, kör pg.clock.runFor(30*60*1000) i bitar eller ladda om sidan efter att klockan flyttats fram en timme (pg.clock.setFixedTime eller fastForward) och se rutan medan byn räknas och knappen "Se byn spolas fram": hur ser den ut, hur länge tar det (datorns tid), och fryser sidan?` },
]

const res = await pipeline(DELAR,
  d => agent(`${BAKGRUND}\n\n${d.text}`, { label: `spela:${d.id}`, phase: 'Spela', schema: SCHEMA }),
  (r, d) => {
    if (!r) return null
    const fel = r.fel.filter(f => f.allvar !== 'smasak')
    if (!fel.length) return { del: d.id, r, domar: [] }
    return agent(`${BAKGRUND}\n\nDu är SKEPTIKER för delen ${d.id}. Spelaren fann felen nedan. Försök själv motbevisa varje fel: titta på bilden (Read), läs koden och dokumentet, och öppna spelet själv om det behövs. haller=true bara när du själv ser felet och orsaken stämmer. Rätta lösningen om den är fel eller gaffatejp, och säg om det är Björns beslut.\n\nFelen:\n${fel.map((f, i) => `${i + 1}. ${f.titel} [${f.slag}]: ${f.vad} Orsak: ${f.orsak}. Lösning: ${f.losning}. Bild: ${f.bild ?? '-'}`).join('\n')}`,
      { label: `prova:${d.id}`, phase: 'Pröva', schema: DOM }).then(v => ({ del: d.id, r, domar: v ? v.domar : [] }))
  })
return res.filter(Boolean)