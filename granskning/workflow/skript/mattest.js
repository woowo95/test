export const meta = {
  name: 'mattest',
  description: 'Maten (varld f0d5d0be, v543): fem testare jämför designdokumentet med koden och byarna, och en skeptiker per del prövar varje fel',
  phases: [
    { title: 'Testa', detail: 'fem testare, en del av maten var' },
    { title: 'Pröva', detail: 'skeptiker försöker motbevisa varje fel' },
  ],
}

const W = '/home/user/wf-mat'
const BILDER = '/home/user/test/granskning/workflow/rapporter/bilder-mat'

const SCHEMA = {
  type: 'object',
  properties: {
    sammanfattning: { type: 'string' },
    kansla: { type: 'string', description: 'hur maten känns för en spelare som tittar på byn, några meningar' },
    siffror: { type: 'string', description: 'de viktigaste siffrorna ur mätningen, så att nästa test kan jämföra' },
    pastaenden: { type: 'array', description: 'ett per påstående i dokumentet som du prövat', items: { type: 'object', properties: {
      avsnitt: { type: 'string', description: 'flik och avsnitt (stycke) i designdokumentet' },
      dokumentet: { type: 'string', description: 'vad dokumentet säger, kort och nära ordalydelsen' },
      verkar: { type: 'string', enum: ['ja', 'delvis', 'nej', 'ej mätt', 'inte byggt'] },
      bevis: { type: 'string', description: 'koden (fil:rad) och vad mätningen i byarna visade' } },
      required: ['avsnitt', 'dokumentet', 'verkar', 'bevis'] } },
    fel: { type: 'array', items: { type: 'object', properties: {
      titel: { type: 'string' }, beskrivning: { type: 'string', description: 'vad dokumentet säger, vad koden gör och hur det märks i byarna, med siffror' },
      orsak: { type: 'string', description: 'fil:rad' },
      slag: { type: 'string', enum: ['koden gör inte det dokumentet säger', 'dokumentet säger emot sig självt eller är oklart', 'fel i koden', 'saknas i dokumentet'] },
      allvar: { type: 'string', enum: ['fel', 'fult', 'smasak'] },
      losning: { type: 'string', description: 'som en systemändring: fil, funktion, formel, balanstal från och till; eller vad Björn måste avgöra' } },
      required: ['titel', 'beskrivning', 'orsak', 'slag', 'allvar', 'losning'] } },
    bilder: { type: 'array', items: { type: 'string' }, description: 'sökvägar till skärmbilder som visar det viktigaste' },
  },
  required: ['sammanfattning', 'kansla', 'siffror', 'pastaenden', 'fel'],
}
const DOM = {
  type: 'object',
  properties: { domar: { type: 'array', items: { type: 'object', properties: {
    titel: { type: 'string' }, haller: { type: 'boolean' },
    varfor: { type: 'string', description: 'vad i koden, dokumentet eller mätningen som visar det (fil:rad, siffror, citat)' },
    gaffatejp: { type: 'boolean' }, losning: { type: 'string', description: 'lösningen som systemändring, rättad om det behövs' },
    balans: { type: 'boolean', description: 'är det egentligen ett balanstal, och hör till fasens Balans' },
    bjorn: { type: 'boolean', description: 'är det ett designbeslut som Björn måste ta (dokumentet säger inget, säger emot sig självt, eller är fel)' } },
    required: ['titel', 'haller', 'varfor', 'gaffatejp', 'losning', 'balans', 'bjorn'] } } },
  required: ['domar'],
}

const BAKGRUND = `Du testar om maten i Samhällssimulatorn (en by i den nordiska järnåldern) fungerar så som designdokumentet säger. Svara på svenska.
Koden (grenen varld, commit f0d5d0be, v543, med testerna gröna) ligger i ${W} med node_modules. ÄNDRA INGA FILER under src/, test/ eller bildstil/. Egna skript läggs som ${W}/src/test/zz_*.ts och tas bort efteråt; kör dem med node --import tsx. Läs ${W}/ARKITEKTUR.md för att hitta filerna. De sparade testbyarna ligger i ${W}/test/facit-byar (byarna 1, 1511 och 4634 vid olika dygn, gz-JSON; läs med lasBy i src/test/delby.ts, stega med step i ../sim). Byns statistik (s.stat) räknar det som händer; räkna aldrig ur händelseloggen s.log. npm run recept visar recepten, npm run talen balanstalen, npm run scenario -- <namn> ett scenario (scenarierna om maten heter bland annat matgrupper, maltidsniva, kokning, kocken, variation, favorit, ratthaller, rokeri, tork, grill, salt, stek, kvarn, brod, svalt, matdygn, forradsmal, fullaforrad, forradsoverflod, matbud, matbudget, naring, brist, delning, overflod, festmaltid, drycker, dryckval, saft, ol, mjod, vattensack).
Designdokumentet läses med ToolSearch "select:mcp__Claude_Docs__read" och read med ref {object:'node', id:<flik>}, container {kind:'project', id:'McP5446XiGQaJ3hbs9YXrc'} och payload {kind:'search', pattern:'<ord>'} (eller {kind:'search', text:'<ord>'}). Flikarna: Bygga odla och äta 7615db37-c94c (avsnittet "Mat, matlagning …" med Grundtanke, Ingredienser, Måltidens nivå, Festmåltid, Rätterna och tillagningen, Det som gör …, Förvaring, Resornas mat, Dryck, Buljong och mer; och Odlingen och Djuren), Människan 8a49fa38-f44f (behoven, hungern, näringen, Arbetsdelningen, ägandet och delningen, Arbetstider), Färdplan a9cc2e7b-e289 (stegen; ett steg som inte är bockat är inte byggt). Skriv aldrig i dokumentet. Läs först ditt avsnitt i sin helhet och skriv upp varje påstående om hur maten ska fungera; pröva sedan vart och ett mot koden och mot byarna.
Pröva i byarna, inte bara i koden: stega sparade byar några dygn med ett eget skript och räkna det dokumentet säger ska synas. Säg när något i byn kommer från en äldre version.
Tunga körningar: kör aldrig npm run koll, likhet, balans, jamfor, dynamik eller TESTDYGN. npm run scenario och egna skript som tar mer än en minut körs med flock /tmp/wf-tung.lock <kommando>, så att bara ett körs åt gången på datorn (den har fyra kärnor).
Tid: en minut riktig tid är ungefär sex timmar i spelet, ett dygn riktig tid ett år, en vecka en tidsålder. Skriv tider i riktig tid och säg vad det blir i spelet.
Skärmbilder (bara om din del ber om det): npm run build i ${W} ger samhallssimulatorn.html (bygg bara om filen saknas, och med flock); ladda en sparad by i sidan med Playwright (require('playwright'), chromium.launch(), deviceScaleFactor 2) och spara bilderna i ${BILDER} (mkdir -p) med din dels namn först. Bara dagsljus; titta själv på bilderna innan du lämnar dem.
Varje fel ska vara grundat (fil:rad, ett citat ur dokumentet och siffror ur en egen mätning), och lösningen så exakt att en programmerare inte kan misstolka den: fil, funktion, regel som formel, balanstal från och till. Gör koden inte det dokumentet säger, är lösningen att bygga om systemet efter dokumentet. Säger dokumentet inget eller emot sig självt, säg vad Björn måste avgöra. Lösningen är ett system eller ett balanstal, aldrig en regel som tvingar fram ett utfall (byn svälter inte, en rätt lagas). Allt räknas per tid, aldrig per slag. Ta inte med det som redan står som ett obyggt steg i Färdplanen (sök på funktionens eller sakens namn i fliken Färdplan först).`

const DELAR = [
  { id: 'maltid', text: `Din del: MÅLTIDEN OCH MATLAGNINGEN. Avsnitten Måltidens nivå, Festmåltid, Rätterna och tillagningen, Det som gör … och Buljong i fliken Bygga, odla och äta, och kocken. Filerna matlagning.ts, recept.ts, stationer.ts och det i val.ts och handlingar.ts som lagar och äter. Mät i byarna: vilka rätter som lagas och äts per dygn, måltidernas nivå (andel per nivå), vem som lagar (kocken, hur många timmar), vilka stationer som används, variationen i maten och favoriterna, och hur humöret följer måltidens nivå. Ta en skärmbild av någon som lagar mat eller en måltid.` },
  { id: 'forvaring', text: `Din del: FÖRVARINGEN OCH HÅLLBARHETEN. Avsnitten Förvaring, Resornas mat och det om torkning, rökning, saltning och kyla i fliken Bygga, odla och äta, och förrådshusen. Filerna torka.ts, lager.ts, forvaring (sök), saker.ts (hållbarhet, skick) och det som ruttnar. Mät i byarna: hur mycket mat som ruttnar per dygn och av vilken sort, hur mycket som torkas, röks och saltas, var maten ligger (förrådshus, kistor, lager ute), om det som håller kortast äts först, och skicket på maten som äts. Ta en skärmbild av byns matförråd.` },
  { id: 'atandet', text: `Din del: ÄTANDET, HUNGERN OCH NÄRINGEN. Behoven, hungern och näringen i fliken Människan, ägandet och delningen (vem tar vad, i vilken ordning, familjen och barnen), matbudgeten och svälten. Filerna naring.ts, delning.ts, behov.ts (maten), steg.ts och val.ts (äta). Mät i byarna: hunger per person och dygn, hur många som går hungriga och hur länge, näringen (matgrupperna och bristerna), vem som äter vad (barn, gamla, sjuka, gäster), om man äter sin egen mat eller byns, om maten delas när någon svälter medan andra har över, och om någon dör av svält eller brist.` },
  { id: 'skaffa', text: `Din del: ATT SKAFFA MATEN OCH VINTERFÖRRÅDET. Hur maten skaffas (samla, jaga, fiska, odla, skörda, slakta, mjölka) och förrådsmålen, i flikarna Bygga, odla och äta (Odlingen, Djuren, Grundtanke och Ingredienser) och Människan (Arbetsdelningen, Arbetstider). Filerna forradsmal.ts, odling.ts, val.ts (ARBETEN för maten), hamtning.ts. Mät i byarna: hur många timmar per dygn byn lägger på varje sätt att skaffa mat, hur mycket det ger per timme, förrådsmålen mot förbrukningen (räknas behovet ur förbrukningen, som reglerna säger), hur mycket mat som finns före och efter istiden (vintern, en tidsålder = en riktig vecka), och om byn samlar inför vintern i tid.` },
  { id: 'dryck', text: `Din del: DRYCKEN OCH VATTNET. Avsnitten Dryck, Drycker upp … och Specialbryggen i fliken Bygga, odla och äta, törsten i Människan, och Vätskor och behållare (alla vätskor i en behållare, tomma behållaren blir kvar). Filerna för drycker, saft, öl, mjöd, vin, vattensäck och törst (sök i src/sim). Mät i byarna: vad folk dricker och hur ofta, törsten, vilka drycker som bryggs, hur länge de jäser och håller, ruset och bakfyllan, och om varje vätska ligger i en behållare och behållaren blir kvar när den är tom.` },
]

const resultat = await pipeline(DELAR,
  d => agent(`${BAKGRUND}\n\n${d.text}`, { label: `testa:${d.id}`, phase: 'Testa', schema: SCHEMA }),
  (r, d) => {
    if (!r) return null
    const fel = r.fel.filter(f => f.allvar !== 'smasak')
    if (!fel.length) return { del: d.id, r, domar: [] }
    return agent(`${BAKGRUND}\n\nDu är SKEPTIKER för delen ${d.id}. Testaren fann felen nedan. Försök själv motbevisa varje fel: läs dokumentet (citera det), läs koden och mät med ett litet skript. haller=true bara när koden, dokumentet eller mätningen visar felet. Säg om lösningen är gaffatejp (och skriv i så fall en lösning i systemet), om det egentligen är ett balanstal för fasens Balans, och om det är ett designbeslut som Björn måste ta.\n\nFelen:\n${fel.map((f, i) => `${i + 1}. ${f.titel} [${f.slag}]: ${f.beskrivning} Orsak: ${f.orsak}. Lösning: ${f.losning}`).join('\n')}`,
      { label: `prova:${d.id}`, phase: 'Pröva', schema: DOM }).then(v => ({ del: d.id, r, domar: v ? v.domar : [] }))
  })
return resultat.filter(Boolean)
