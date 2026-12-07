export const meta = {
  name: 'bygg',
  description: 'Bygger steg ur Färdplanen ett i taget: en ny byggare per steg, en granskare som inte sett byggarens resonemang, högst tre varv, och steget bockas av först efter granskarens ja',
  whenToUse: 'När Björn säger "gör 2.5.1", "gör 2.5" eller "gör till och med 2.6.2" (CLAUDE.md, Arbetsgången): args { steg: ["2.5.1", "2.5.2"] } i den ordning stegen står i Färdplanen',
  phases: [
    { title: 'Bygg', detail: 'en ny byggare per steg, och en ny efter varje nej från granskaren' },
    { title: 'Granska', detail: 'en granskare som bara får stegets nummer och ändringen svarar ja eller nej på fyra frågor' },
    { title: 'Bocka av', detail: 'steget bockas av efter granskarens ja; annars skrivs det som är kvar i steget och kedjan stannar' },
  ],
}

// args: { steg: ["16.3.60", …] eller "16.3.60 16.3.61", varv: högst så många granskningar per steg (3),
//         byggare och granskare: modellen för var och en (utan dem ärver de chattens modell) }
const A = args || {}
const STEG = (Array.isArray(A.steg) ? A.steg : String(A.steg || '').split(/[\s,]+/)).map(x => String(x).trim()).filter(Boolean)
if (!STEG.length) throw new Error('args.steg saknas: ge stegen som en lista, t.ex. { steg: ["16.3.60", "16.3.61"] }')
const VARV = Math.max(1, Number(A.varv) || 3)
const MODELL = roll => (A[roll] ? { model: A[roll] } : {})

const BYGGE = {
  type: 'object',
  properties: {
    klar: { type: 'boolean', description: 'true bara om steget är byggt, typkontrollen och stegets scenario är gröna och allt är committat' },
    fran: { type: 'string', description: 'committen du stod på innan du började (git rev-parse HEAD före första ändringen), hela numret' },
    till: { type: 'string', description: 'committen efter din sista commit, hela numret' },
    scenario: { type: 'string', description: 'namnet på stegets scenario, som det körs med npm run scenario' },
    fraga: { type: 'string', description: 'tom, eller frågan Björn måste svara på innan steget kan byggas (då byggs inget)' },
    kvar: { type: 'string', description: 'tom, eller det som inte blev klart och varför' },
  },
  required: ['klar', 'fran', 'till', 'scenario', 'fraga', 'kvar'],
}
const SVAR = { type: 'object', properties: { ja: { type: 'boolean' }, varfor: { type: 'string', description: 'det i koden eller dokumentet som visar det: fil och funktion, och vad dokumentet säger' } }, required: ['ja', 'varfor'] }
const DOM = {
  type: 'object',
  properties: {
    dokumentet: { ...SVAR, description: 'Gör koden det steget och avsnitten i designdokumentet säger, allt och inget annat?' },
    systemen: { ...SVAR, description: 'Går det nya genom registren och systemen som redan finns (en rad i ett register, en faktor i en poäng), i stället för en egen väg vid sidan av?' },
    utanSarfall: { ...SVAR, description: 'Är ändringen fri från särfall: villkor som nämner en viss sak, art, handling eller station vid namn, eller som tvingar fram ett resultat?' },
    scenariot: { ...SVAR, description: 'Prövar scenariot det dokumentet säger ska hända (verkan), och inte bara det som råkade byggas?' },
    scenarioGront: { type: 'boolean', description: 'du körde stegets scenario och typkontrollen själv, och båda var gröna' },
    undantagTal: { type: 'string', description: 'talet från npm run undantag på den här koden, eller "saknas" om kommandot inte finns än' },
    nyaUndantag: { type: 'array', items: { type: 'string' }, description: 'varje nytt särfall i ändringen: fil, funktion och villkoret ordagrant; tom lista om inget' },
    punkter: { type: 'array', items: { type: 'string' }, description: 'det som måste rättas för ett ja, en sak per punkt: vad som är fel, var (fil och funktion) och vad dokumentet säger. Tom lista vid ja på allt' },
    tillBjorn: { type: 'string', description: 'en mening på vanlig svenska till Björn, som inte läser kod: vad steget gör i spelet nu, eller vad som är fel' },
  },
  required: ['dokumentet', 'systemen', 'utanSarfall', 'scenariot', 'scenarioGront', 'undantagTal', 'nyaUndantag', 'punkter', 'tillBjorn'],
}
const BOCKAT = { type: 'object', properties: { gjort: { type: 'boolean' }, vad: { type: 'string' } }, required: ['gjort', 'vad'] }

const GEMENSAMT = 'Du arbetar i workflowet bygg i Samhällssimulatorn (CLAUDE.md, Arbetsgången). Du är INNE i workflowet: starta det inte själv och lämna inte uppgiften vidare. Svara på svenska.'

const byggPrompt = (nr, punkter, fran) => `${GEMENSAMT}

Du är byggaren för steg ${nr} i Färdplanen. Bygg det steget och inget annat.

1. Skriv först upp committen du står på (git rev-parse HEAD)${fran ? `; steget börjades på ${fran}, och det är den du anger som fran` : ''}.
2. Gör "Innan du programmerar" i CLAUDE.md: läs steget i Färdplanen (sök på numret), avsnitten som "Läs:" pekar på, ARKITEKTUR.md och sedan bara filerna som berörs. Dokumentet gäller: bygg det som står där, inte en enklare variant.
3. Måste Björn avgöra något, säger dokumentet emot sig självt eller saknas något du behöver: bygg inget och svara med frågan i fraga.
4. Bygg genom registren och systemen som finns (CLAUDE.md: Kärnan och Principer i koden). Skriv inget villkor som nämner en viss sak, art, handling eller station vid namn där en rad eller ett fält i registret kan säga samma sak, och inget som tvingar fram ett resultat. Scenariot prövar det dokumentet säger ska hända, inte bara att saken finns.
5. Kör typkontrollen (npm run check), stegets scenario (npm run scenario -- namnet) och npm run undantag om kommandot finns. Ett rött scenario betyder att bygget inte är klart: rätta koden, försvaga aldrig scenariot.
6. Committa med stegets nummer först i meddelandet och pusha till grenen du står på.
7. Bocka INTE av steget, ändra inte Färdplanen och rör inte "Läget just nu": det görs efter granskningen.
${punkter && punkter.length ? `
En granskare har läst det förra bygget av steget och sagt nej. Det här ska rättas, allt:
${punkter.map((p, i) => `${i + 1}. ${p}`).join('\n')}
Läs steget och avsnitten själv också; rätta i systemet, inte med ett särfall för just det granskaren pekade på. Håller du inte med om en punkt: bygg ändå efter dokumentet, och skriv i kvar vad du menar är fel i punkten.
` : ''}
Svara med klar, fran, till, scenario, fraga och kvar.`

const granskaPrompt = (nr, fran, tidigare) => `${GEMENSAMT}

Du är granskaren för steg ${nr} i Färdplanen. En byggare har byggt steget; du har inte sett hur hen resonerade, och det ska du inte heller gissa. Din uppgift är att avgöra om det som byggdes är det designdokumentet säger. Ändra inga filer, committa inget och skriv inget i designdokumentet.

1. Läs steget i Färdplanen (sök på numret) och avsnitten som "Läs:" pekar på i designdokumentet. Skriv upp för dig själv, punkt för punkt, vad som ska finnas efter steget.
2. Läs ändringen: git diff ${fran}..HEAD (och git log ${fran}..HEAD). Läs också koden runt omkring, så att du ser om det nya sitter ihop med det som redan finns.
3. Kör typkontrollen (npm run check) och stegets scenario (npm run scenario -- namnet; du hittar det i ändringen). Kör npm run undantag om kommandot finns i package.json och ange talet; annars "saknas".
4. Svara ja eller nej på de fyra frågorna, var och en med det i koden och dokumentet som visar det:
   - dokumentet: gör koden allt steget och avsnitten säger, och inget annat? En enklare variant än dokumentets är ett nej. Gå igenom din lista från punkt 1.
   - systemen: går det nya genom registren och systemen som finns (SAKER, ACTS, ARBETEN, STATIONER, TAMDJUR, TAKTER, förrådsmålen, projekten, värdet, ägandet och de andra i CLAUDE.md), så att det köps, ärvs, värderas, väljs och räknas som allt annat? En egen väg vid sidan av är ett nej.
   - utanSarfall: är ändringen fri från särfall? Ett särfall är ett villkor i logiken som nämner en viss sak, art, handling eller station vid namn (k === 'ved', art !== 'hund') där en rad eller ett fält i registret kunde säga samma sak, eller ett villkor som tvingar fram ett resultat (gaffatejp i CLAUDE.md). Att skilja slag åt inom en typ (vägg eller golv) är inget särfall. Lista varje nytt särfall i nyaUndantag.
   - scenariot: prövar scenariot det dokumentet säger ska hända (verkan), eller bara det som byggdes? Ett scenario som sätter upp resultatet själv och sedan läser av det prövar ingenting.
5. Vid tvekan: nej. Ett ja betyder att du själv sett det i koden.
6. punkter: allt som måste rättas för ett ja, en sak per punkt, så konkret att en ny byggare kan rätta det utan att fråga: vad som är fel, var, och vad dokumentet säger.
7. tillBjorn: en mening på vanlig svenska om vad steget gör i spelet nu eller vad som är fel. Björn läser inte kod.
${tidigare && tidigare.length ? `
En tidigare granskare sa nej till ett tidigare bygge av steget, med punkterna nedan. Pröva särskilt att de är rättade i systemet och inte med ett nytt särfall, men granska hela ändringen på nytt:
${tidigare.map((p, i) => `${i + 1}. ${p}`).join('\n')}
` : ''}`

const bockaPrompt = (nr, commit, rad) => `${GEMENSAMT}

Steg ${nr} i Färdplanen är byggt och granskat med ja. Bocka av det i designdokumentet (länken står i CLAUDE.md, Källor; fliken Färdplan; sök på numret): sätt steget som avbockat och lägg till " (${String(commit).slice(0, 8)})" sist i stegets text. Ändra inget annat i dokumentet och inga filer. Granskarens mening om steget: ${rad}`

const kvarPrompt = (nr, commit, punkter) => `${GEMENSAMT}

Steg ${nr} i Färdplanen är påbörjat (ändringen till och med ${String(commit).slice(0, 8)}) men granskaren har inte sagt ja. Bocka INTE av steget. Lägg till sist i stegets text i designdokumentet (länken står i CLAUDE.md, Källor; fliken Färdplan; sök på numret) en mening som börjar "Kvar efter granskningen (${String(commit).slice(0, 8)}):" och säger kort vad som återstår:
${punkter.map((p, i) => `${i + 1}. ${p}`).join('\n')}
Ändra inget annat i dokumentet och inga filer.`

// domen räknas här, inte av granskaren: ja på alla fyra, grönt scenario och inget nytt särfall
const godkant = d => !!d && d.dokumentet.ja && d.systemen.ja && d.utanSarfall.ja && d.scenariot.ja && d.scenarioGront && !(d.nyaUndantag || []).length
const allaPunkter = d => [
  ...(d.punkter || []),
  ...(d.nyaUndantag || []).map(u => `Nytt särfall som ska bort (in i registret eller systemet): ${u}`),
  ...(d.scenarioGront ? [] : ['Typkontrollen eller stegets scenario är inte grönt hos granskaren.']),
  ...['dokumentet', 'systemen', 'utanSarfall', 'scenariot'].filter(k => !d[k].ja).map(k => `Nej på frågan "${DOM.properties[k].description}": ${d[k].varfor}`),
].filter((p, i, a) => a.indexOf(p) === i)

const ut = []
for (const nr of STEG) {
  let bygge = await agent(byggPrompt(nr), { label: `bygg ${nr}`, phase: 'Bygg', schema: BYGGE, ...MODELL('byggare') })
  if (!bygge) { ut.push({ steg: nr, klart: false, stopp: 'byggaren avbröts' }); break }
  if (bygge.fraga) { log(`${nr}: byggaren behöver Björns svar`); ut.push({ steg: nr, klart: false, stopp: 'fråga till Björn', fraga: bygge.fraga }); break }
  if (!bygge.klar) { log(`${nr}: bygget blev inte klart`); ut.push({ steg: nr, klart: false, stopp: 'bygget blev inte klart', kvar: bygge.kvar, commit: bygge.till }); break }
  const fran = bygge.fran
  let dom = null, punkter = [], varv = 0, stopp = ''
  while (varv < VARV) {
    varv++
    dom = await agent(granskaPrompt(nr, fran, punkter), { label: `granska ${nr} (${varv})`, phase: 'Granska', schema: DOM, ...MODELL('granskare') })
    if (!dom) { stopp = 'granskaren avbröts'; break }
    if (godkant(dom)) break
    punkter = allaPunkter(dom)
    log(`${nr}: granskaren sa nej (varv ${varv} av ${VARV}), ${punkter.length} punkter`)
    if (varv === VARV) { stopp = `granskaren sa nej ${VARV} gånger`; break }
    const nytt = await agent(byggPrompt(nr, punkter, fran), { label: `rätta ${nr} (${varv})`, phase: 'Bygg', schema: BYGGE, ...MODELL('byggare') })
    if (!nytt) { stopp = 'byggaren avbröts'; break }
    if (nytt.fraga) { stopp = 'fråga till Björn'; bygge = { ...bygge, fraga: nytt.fraga }; break }
    bygge = { ...nytt, fran }
    if (!nytt.klar) { stopp = 'rättningen blev inte klar'; break }
  }
  const rad = { steg: nr, varv, commit: bygge.till, scenario: bygge.scenario, undantag: dom ? dom.undantagTal : 'saknas', tillBjorn: dom ? dom.tillBjorn : '' }
  if (!stopp && godkant(dom)) {
    const b = await agent(bockaPrompt(nr, bygge.till, dom.tillBjorn), { label: `bocka av ${nr}`, phase: 'Bocka av', schema: BOCKAT, effort: 'low' })
    log(`${nr}: granskad med ja efter ${varv} varv${b && b.gjort ? '' : ' (steget blev inte avbockat i dokumentet)'}`)
    ut.push({ ...rad, klart: true, avbockat: !!(b && b.gjort) })
    continue
  }
  if (punkter.length) await agent(kvarPrompt(nr, bygge.till, punkter), { label: `kvar i ${nr}`, phase: 'Bocka av', schema: BOCKAT, effort: 'low' })
  ut.push({ ...rad, klart: false, stopp, punkter, ...(bygge.fraga ? { fraga: bygge.fraga } : {}), ...(bygge.kvar ? { kvar: bygge.kvar } : {}) })
  break
}
const ejBorjade = STEG.slice(ut.length)
if (ejBorjade.length) log(`Kedjan stannade; inte påbörjade: ${ejBorjade.join(', ')}`)
// chatten som startade workflowet ger Björn en rad per steg: granskarens svar (tillBjorn) och talet för undantag, och vid stopp punkterna
return { steg: ut, ejBorjade }
