export const meta = {
  name: 'bygg',
  description: 'Bygger steg ur Färdplanen ett i taget: en ny byggare per steg, en granskare som inte sett byggarens resonemang, högst tre varv, och steget bockas av först efter granskarens ja. Ett steg som behöver Björn blir ett kort på Frågor och val, och kedjan går vidare',
  whenToUse: 'När Björn säger "gör 2.5.1", "gör 2.5" eller "gör till och med 2.6.2" (WORKFLOWS.md, Arbetsgången): args { steg: ["2.5.1", "2.5.2"] } i den ordning stegen står i Färdplanen',
  phases: [
    { title: 'Läget', detail: 'Björns svar på byggets kort tas in, och stegen som är avbockade eller väntar på ett kort hoppas över' },
    { title: 'Bygg', detail: 'en ny byggare per steg, och en ny efter varje nej från granskaren' },
    { title: 'Provgranska', detail: 'menar byggaren att ett prov mäter fel avgör en oberoende agent det och ändrar provet vid ja; Björn frågas inte' },
    { title: 'Granska', detail: 'en granskare som bara får stegets nummer och ändringen svarar ja eller nej på fem frågor' },
    { title: 'Bocka av', detail: 'steget bockas av efter granskarens ja; annars skrivs det som är kvar i steget, Björn får ett kort och kedjan går vidare' },
  ],
}

// args: { steg: ["16.3.60", …] eller "16.3.60 16.3.61", varv: högst så många granskningar per steg (3),
//         byggare och granskare: modellen för var och en (utan dem ärver de chattens modell) }
const A = args || {}
const STEG = (Array.isArray(A.steg) ? A.steg : String(A.steg || '').split(/[\s,]+/)).map(x => String(x).trim()).filter(Boolean)
if (!STEG.length) throw new Error('args.steg saknas: ge stegen som en lista, t.ex. { steg: ["16.3.60", "16.3.61"] }')
const VARV = Math.max(1, Number(A.varv) || 3)
const MODELL = roll => (A[roll] ? { model: A[roll] } : {})

const FRAGOR = 'https://claude.ai/artifact/8DZNRDeXHmru6xCS9gkFg8'
const KORT = {
  type: 'object',
  description: 'kortet till Björn när fraga inte är tom; annars tomma fält',
  properties: {
    fraga: { type: 'string', description: 'frågan, en mening' },
    text: { type: 'string', description: 'bakgrunden på vanlig svenska utan kod: vad steget gör och varför det behövs ett svar' },
    alt: {
      type: 'array',
      items: { type: 'object', properties: { k: { type: 'string', description: 'a, b, c …' }, namn: { type: 'string', description: 'kort namn; rekommendationen först och märkt "(rekommenderas)"' }, text: { type: 'string' } }, required: ['k', 'namn', 'text'] },
    },
  },
  required: ['fraga', 'text', 'alt'],
}
const BYGGE = {
  type: 'object',
  properties: {
    klar: { type: 'boolean', description: 'true bara om steget är byggt, typkontrollen och stegets scenario är gröna och allt är committat' },
    fran: { type: 'string', description: 'committen du stod på innan du började (git rev-parse HEAD före första ändringen), hela numret' },
    till: { type: 'string', description: 'committen efter din sista commit, hela numret' },
    scenario: { type: 'string', description: 'namnet på stegets scenario, som det körs med npm run scenario' },
    fraga: { type: 'string', description: 'tom sträng (""), eller frågan Björn ska svara på (kortet står i kort)' },
    fragaBygd: { type: 'boolean', description: 'true om frågan är liten och steget ändå är byggt efter rekommendationen; false om inget byggdes för att svaret behövs först' },
    kort: KORT,
    beroende: { type: 'string', description: 'tom sträng (""), eller numret på det steg som inte är avbockat än och som det här steget bygger på (då byggs inget)' },
    checkGront: { type: 'boolean', description: 'true om typkontrollen (npm run check) är grön på HEAD när du slutar' },
    kvar: { type: 'string', description: 'tom sträng (""), eller det som inte blev klart och varför' },
    provfel: { type: 'array', items: { type: 'object', properties: { prov: { type: 'string', description: 'provets namn i npm run scenario' }, fel: { type: 'string', description: 'vad provet mäter fel, en eller två meningar, utan ditt resonemang' }, underlag: { type: 'string', description: 'mappen med underlaget (utanför repot): de oredigerade utskrifterna och forslag.diff' } }, required: ['prov', 'fel', 'underlag'] }, description: 'prov som redan fanns, är röda och som du menar mäter fel fast spelet gör rätt; du har inte committat någon ändring av dem. Annars tom lista' },
  },
  required: ['klar', 'fran', 'till', 'scenario', 'fraga', 'fragaBygd', 'kort', 'beroende', 'checkGront', 'kvar', 'provfel'],
}
const PROVDOM = {
  type: 'object',
  properties: {
    ja: { type: 'boolean', description: 'true bara om spelet gör det dokumentet säger, provet mätte fel, och det nya provet är grönt och blir rött när regeln bryts' },
    varfor: { type: 'string', description: 'vad dokumentet säger, vad du såg hända i spelet och vad som var fel; vid nej det som ska rättas i spelet' },
    andrat: { type: 'string', description: 'en mening på vanlig svenska till Björn om vad som ändrades i provet, eller tom sträng ("")' },
    till: { type: 'string', description: 'HEAD när du är klar, hela numret' },
  },
  required: ['ja', 'varfor', 'andrat', 'till'],
}
const SVAR = { type: 'object', properties: { ja: { type: 'boolean' }, varfor: { type: 'string', description: 'det i koden eller dokumentet som visar det: fil och funktion, och vad dokumentet säger' } }, required: ['ja', 'varfor'] }
const DOM = {
  type: 'object',
  properties: {
    dokumentet: { ...SVAR, description: 'Gör koden det steget och avsnitten i designdokumentet säger, allt och inget annat?' },
    systemen: { ...SVAR, description: 'Går det nya genom registren och systemen som redan finns (en rad i ett register, en faktor i en poäng), i stället för en egen väg vid sidan av?' },
    utanSarfall: { ...SVAR, description: 'Är ändringen fri från särfall: villkor som nämner en viss sak, art, handling eller station vid namn, eller som tvingar fram ett resultat?' },
    scenariot: { ...SVAR, description: 'Prövar scenariot det dokumentet säger ska hända (verkan), och inte bara det som råkade byggas?' },
    enklast: { ...SVAR, description: 'Är lösningen bra byggd: inget klart enklare sätt, ingen kod som gör samma sak som kod som redan finns, och ingen onödigt tung räkning?' },
    scenarioGront: { type: 'boolean', description: 'du körde stegets scenario och typkontrollen själv, och båda var gröna' },
    undantagTal: { type: 'string', description: 'talet från npm run undantag på den här koden, eller "saknas" om kommandot inte finns än' },
    nyaUndantag: { type: 'array', items: { type: 'string' }, description: 'varje nytt särfall i ändringen: fil, funktion och villkoret ordagrant; tom lista om inget' },
    punkter: { type: 'array', items: { type: 'string' }, description: 'det som måste rättas för ett ja, en sak per punkt: vad som är fel, var (fil och funktion) och vad dokumentet säger. Tom lista vid ja på allt' },
    tillBjorn: { type: 'string', description: 'en mening på vanlig svenska till Björn, som inte läser kod: vad steget gör i spelet nu, eller vad som är fel' },
  },
  required: ['dokumentet', 'systemen', 'utanSarfall', 'scenariot', 'enklast', 'scenarioGront', 'undantagTal', 'nyaUndantag', 'punkter', 'tillBjorn'],
}
const BOCKAT = { type: 'object', properties: { gjort: { type: 'boolean' }, vad: { type: 'string' } }, required: ['gjort', 'vad'] }
const LAGET = {
  type: 'object',
  properties: {
    besvarade: { type: 'array', items: { type: 'string' }, description: 'byggets kort som Björn svarat på och som nu är genomförda och borttagna från sidan' },
    nyaSteg: { type: 'array', items: { type: 'string' }, description: 'nya steg som kom till genom svaren' },
    avbockade: { type: 'array', items: { type: 'string' }, description: 'stegen i listan som redan är avbockade' },
    vantar: { type: 'array', items: { type: 'object', properties: { steg: { type: 'string' }, kort: { type: 'string' } }, required: ['steg', 'kort'] }, description: 'stegen i listan som fortfarande väntar på ett obesvarat kort' },
  },
  required: ['besvarade', 'nyaSteg', 'avbockade', 'vantar'],
}
const STOPPAT = {
  type: 'object',
  properties: {
    kort: { type: 'string', description: 'id för kortet som lades på sidan, eller tom sträng ("") om inget kort behövdes' },
    tillbaka: { type: 'boolean', description: 'true om stegets commits togs tillbaka med git revert' },
    gront: { type: 'boolean', description: 'true om typkontrollen är grön på HEAD när du är klar' },
    vad: { type: 'string' },
  },
  required: ['kort', 'tillbaka', 'gront', 'vad'],
}
const KORTLAGT = { type: 'object', properties: { kort: { type: 'string', description: 'kortets id, eller tom sträng ("") om det inte gick' }, vad: { type: 'string' } }, required: ['kort', 'vad'] }

// korten från bygget står i systemet "bygg" på sidan Frågor och val
const KORTREGLER = `Kortet är kort: frågan i en mening om vad som händer i spelet, högst två korta meningar bakgrund och en mening per svar. Inga mätserier, stegnummer, granskningsvarv eller berättelser om hur provet är byggt; siffror bara när svaret hänger på dem, och då en. Kostar svaret något (ett krav blir mildare, något blir sämre) sägs det. Sök först i designdokumentet: står svaret redan där, eller har Björn svarat förut, läggs inget kort. Kortet läggs på sidan Frågor och val (${FRAGOR}): läs sidan (Artifact, action read), lägg kortet i systemet med id "bygg" i konstanten SYSTEM (skapa det om det saknas, med nr "Bygget", namnet "Väntar på ditt svar" och en kort sammanfattning; alla frågor till Björn står i det systemet, gör aldrig ett nytt system för en fråga), med samma fält som de andra korten (id, fraga, text, alt med k, namn och text; rekommendationen först, märkt "(rekommenderas)"), på vanlig svenska utan kod. Kortets id är "b" och stegets nummer med bindestreck (steg 16.3.184 ger b16-3-184; finns id redan, lägg till -2, -3 …). Systemets andra kort och sidans andra system rörs inte. Publicera med samma file_path och url, utan capabilities.`

const lagetPrompt = steg => `${GEMENSAMT}

1. Björns svar på byggets kort: läs sidan Frågor och val (${FRAGOR}, Artifact, action read) och korten i systemet med id "bygg". Läs Björns svar med ArtifactData (samlingen svar; dokumentets id är kortets id; val är bokstaven han valt, kommentar det han skrivit). För varje besvarat kort i systemet "bygg":
   - Väntar ett steg på kortet (stegets text säger "Väntar på kortet <id>"): skriv om steget efter svaret i designdokumentet (länken i CLAUDE.md, Källor; fliken Färdplan) och ta bort meningen om kortet och meningen "Kvar efter …" om svaret gör den inaktuell. Blir steget onödigt tas det bort helt och stegen efter numreras om som CLAUDE.md säger.
   - Säger kortet att steget byggdes efter rekommendationen: valde Björn rekommendationen och skrev inget som ändrar den, görs inget mer. Valde han något annat: lägg ett nytt steg som ändrar till hans svar, sist i rättningssystemet (fältet rattsystem i granskning/genomgang.json, nu 16.3), med "Läs:".
   - Annars (kortet gäller ett steg som inte väntar, eller ett system utan steg): genomför svaret där det hör hemma: skriv om det obyggda steget som kortet gäller, eller lägg ett nytt steg sist i rättningssystemet med "Läs:".
   - Står det i avsnitten något som svaret ändrar: skriv om texten där den står.
   Ta sedan bort de besvarade korten ur systemet "bygg" (tas systemets sista kort bort, tas systemet bort) och publicera sidan med samma file_path och url, utan capabilities. Rör inte obesvarade kort och inga andra system på sidan.
2. Läs sedan stegen ${steg.join(', ')} i Färdplanen (sök på numren) och svara: vilka som är avbockade, och vilka som väntar på ett kort som fortfarande är obesvarat (stegets text säger "Väntar på kortet <id>").
Ändra inga filer i koden.`

const kortPrompt = (nr, kort, commit) => `${GEMENSAMT}

Byggaren av steg ${nr} hade en fråga till Björn men byggde steget efter rekommendationen, och granskaren sa ja (commit ${String(commit).slice(0, 8)}). Lägg frågan som ett kort till Björn. Skriv först i kortets text, efter bakgrunden: "Steget är byggt efter rekommendationen. Väljer du något annat blir det ett nytt steg." ${KORTREGLER}
Kortet: ${JSON.stringify(kort)}
Ändra inget annat och inga filer.`

const stoppPrompt = (nr, o) => `${GEMENSAMT}

Steg ${nr} i Färdplanen blev inte klart: ${o.orsak}. Kedjan ska gå vidare med nästa steg, så steget ska vänta på Björn utan att lämna trasig kod efter sig.
${o.fran ? `1. Stegets ändringar är commits från ${o.fran} till HEAD. Kör typkontrollen (npm run check)${o.scenario ? ` och stegets scenario (npm run scenario -- ${o.scenario})` : ''}. Är något rött: ta tillbaka stegets commits med git revert --no-edit ${o.fran}..HEAD, kör typkontrollen igen och pusha. Är allt grönt: låt koden stå kvar.` : '1. Inget byggdes. Ändra inga filer.'}
2. Lägg till sist i stegets text i designdokumentet (länken i CLAUDE.md, Källor; fliken Färdplan; sök på numret) en mening som börjar "Kvar efter bygget${o.fran ? ` (${String(o.till || o.fran).slice(0, 8)})` : ''}:" och säger i högst två meningar vad som återstår${o.fran ? ', och om ändringen togs tillbaka' : ''}. Finns redan en mening som börjar "Kvar efter" ersätts den. Bocka inte av steget.
3. Lägg ett kort till Björn. ${o.kort && o.kort.fraga ? `Byggarens kort: ${JSON.stringify(o.kort)}` : `Skriv kortet själv: vad steget skulle göra, vad som hindrade det (punkterna nedan, på vanlig svenska) och 2–4 sätt att gå vidare, till exempel att bygga om efter punkterna, att dokumentet skrivs om till det som byggdes, eller att steget ändras eller tas bort; din rekommendation först.`} ${KORTREGLER}
4. Lägg sedan till "Väntar på kortet <id> i Frågor och val." sist i stegets text.
${o.punkter && o.punkter.length ? `Granskarens punkter:\n${o.punkter.map((p, i) => `${i + 1}. ${p}`).join('\n')}\n` : ''}${o.kvar ? `Byggarens anteckning: ${o.kvar}\n` : ''}Ändra inget annat i dokumentet.`

const GEMENSAMT = 'Du arbetar i workflowet bygg i Samhällssimulatorn (WORKFLOWS.md, Arbetsgången). Du är INNE i workflowet: starta det inte själv och lämna inte uppgiften vidare. Svara på svenska.'

const byggPrompt = (nr, punkter, fran, rek) => `${GEMENSAMT}

Du är byggaren för steg ${nr} i Färdplanen. Bygg det steget och inget annat.

1. Skriv först upp committen du står på (git rev-parse HEAD)${fran ? `; steget börjades på ${fran}, och det är den du anger som fran` : ''}.
2. Gör "Innan du programmerar" i CLAUDE.md: läs steget i Färdplanen (sök på numret), avsnitten som "Läs:" pekar på, ARKITEKTUR.md och sedan bara filerna som berörs. Dokumentet gäller: bygg det som står där, inte en enklare variant.
3. Bygger steget på ett annat steg som inte är avbockat än (steget säger det, eller koden det behöver finns inte): bygg inget och svara med det stegets nummer i beroende.
   Måste Björn avgöra något, säger dokumentet emot sig självt eller saknas något du behöver: skriv frågan i fraga och ett kort i kort (bakgrunden på vanlig svenska utan kod, 2–4 alternativ, din rekommendation först; inget alternativ som tvingar fram ett resultat). Är frågan liten och lätt att ändra senare (ett tal, ett namn, var något visas, en detalj i hur något räknas) och ändrar inte hur spelet fungerar: bygg steget efter rekommendationen och sätt fragaBygd=true. Annars: bygg inget och sätt fragaBygd=false. Kedjan stannar inte för frågan; Björn svarar på kortet senare.
4. Bygg genom registren och systemen som finns (CLAUDE.md: Kärnan och Principer i koden). Skriv inget villkor som nämner en viss sak, art, handling eller station vid namn där en rad eller ett fält i registret kan säga samma sak, och inget som tvingar fram ett resultat. Scenariot prövar det dokumentet säger ska hända, inte bara att saken finns.
5. Kör typkontrollen (npm run check), stegets scenario (npm run scenario -- namnet) och npm run undantag om kommandot finns. Ett rött scenario betyder att bygget inte är klart: rätta koden, försvaga aldrig scenariot. Menar du att ett prov som redan fanns mäter fel fast spelet gör det dokumentet säger: skriv det i provfel, så avgör en oberoende provgranskare; lägg inget kort om det. Lägg underlaget i en mapp utanför repot: den oredigerade utskriften av det röda provet, din ändring av provet som forslag.diff, och utskrifterna av det ändrade provet, grönt i minst tre slumpföljder och rött när du tillfälligt bryter regeln i koden, med committen i varje fil. Ta sedan tillbaka ändringen ur arbetsmappen; committa den inte. Kör dessutom högst fem andra scenarier, de som ändringen rör mest, och aldrig alla eller samma scenarier före och efter: det gör det stora testet när systemet är klart. Tar ett av de andra mer än fem minuter: avbryt det och skriv namnet i kvar. Committa och pusha arbetet innan du kör scenarierna.
6. Committa med stegets nummer först i meddelandet och pusha till grenen du står på.
7. Bocka INTE av steget, ändra inte Färdplanen och rör inte "Läget just nu": det görs efter granskningen.
${rek ? `
En tidigare byggare frågade Björn och byggde efter rekommendationen: ${rek}. Den gäller tills Björn svarat; fråga inte samma sak igen.
` : ''}${punkter && punkter.length ? `
En granskare har läst det förra bygget av steget och sagt nej. Det här ska rättas, allt:
${punkter.map((p, i) => `${i + 1}. ${p}`).join('\n')}
Läs steget och avsnitten själv också; rätta i systemet, inte med ett särfall för just det granskaren pekade på. Håller du inte med om en punkt: bygg ändå efter dokumentet, och skriv i kvar vad du menar är fel i punkten.
` : ''}
Svara med klar, fran, till, scenario, fraga, fragaBygd, kort, beroende, checkGront, kvar och provfel. Är provfel det enda som är rött är klar=true.`

const provPrompt = (nr, prov, fel, commit, underlag) => `${GEMENSAMT}

Du är provgranskaren. Provet "${prov}" är rött på commit ${commit} (steg ${nr}). Någon påstår att provet mäter fel och att spelet gör rätt: "${fel}". Det är ett påstående och kan vara fel. Avgör själv; Björn frågas inte. Underlaget ligger i ${underlag || '(saknas: kör provet själv)'}: utskrifterna av körningarna och ett förslag till ändring, forslag.diff.

1. Läs provet i src/test/scenarier, underlaget och vad designdokumentet säger om det provet prövar (sök i fliken där avsnittet ligger). Läs också koden i spelet som provet prövar.
2. Kör inte om det som redan är kört. Kör bara om en utskrift fattas, inte går ihop med påståendet, är från en annan commit eller om du inte kan avgöra utan att se det själv.
3. ja=false om spelet inte gör det dokumentet säger, om dokumentet inte avgör saken eller om du tvekar. Skriv i varfor vad som ska rättas i spelet och ändra inget.
4. Pröva förslaget: prövar det samma sak ur dokumentet, ändras så lite som möjligt, och är det visat att det är grönt i minst tre slumpföljder (npm run foljder; varnar det för samma svar ska provet först skriva ut talet det mäter, eller så visas att det inte drar någon slump) och rött när regeln bryts? En gräns ändras aldrig bara för att siffran ska passa, ett krav görs aldrig till information och provet tas inte bort. Är förslaget fel men provet verkligen mäter fel: ändra det själv, kör det i tre slumpföljder och med regeln bruten.
5. Vid ja: lägg in ändringen (bara provet, ingen kod i spelet), kör typkontrollen, committa med stegets nummer först och raden "Provgranskad: ja" med skälet, och pusha.

Svara med ja, varfor, andrat och till.`

const granskaPrompt = (nr, fran, tidigare, rek) => `${GEMENSAMT}

Du är granskaren för steg ${nr} i Färdplanen. En byggare har byggt steget; du har inte sett hur hen resonerade, och det ska du inte heller gissa. Din uppgift är att avgöra om det som byggdes är det designdokumentet säger. Ändra inga filer, committa inget och skriv inget i designdokumentet.

1. Läs steget i Färdplanen (sök på numret) och avsnitten som "Läs:" pekar på i designdokumentet. Skriv upp för dig själv, punkt för punkt, vad som ska finnas efter steget.
2. Läs ändringen: git diff ${fran}..HEAD (och git log ${fran}..HEAD). Läs också koden runt omkring, så att du ser om det nya sitter ihop med det som redan finns.
3. Kör typkontrollen (npm run check) och stegets scenario (npm run scenario -- namnet; du hittar det i ändringen). Kör npm run undantag om kommandot finns i package.json och ange talet; annars "saknas".
4. Svara ja eller nej på de fem frågorna, var och en med det i koden och dokumentet som visar det:
   - dokumentet: gör koden allt steget och avsnitten säger, och inget annat? En enklare variant än dokumentets är ett nej. Gå igenom din lista från punkt 1.
   - systemen: går det nya genom registren och systemen som finns (SAKER, ACTS, ARBETEN, STATIONER, TAMDJUR, TAKTER, förrådsmålen, projekten, värdet, ägandet och de andra i CLAUDE.md), så att det köps, ärvs, värderas, väljs och räknas som allt annat? En egen väg vid sidan av är ett nej.
   - utanSarfall: är ändringen fri från särfall? Ett särfall är ett villkor i logiken som nämner en viss sak, art, handling eller station vid namn (k === 'ved', art !== 'hund') där en rad eller ett fält i registret kunde säga samma sak, eller ett villkor som tvingar fram ett resultat (gaffatejp i CLAUDE.md). Att skilja slag åt inom en typ (vägg eller golv) är inget särfall. Lista varje nytt särfall i nyaUndantag.
   - scenariot: prövar scenariot det dokumentet säger ska hända (verkan), eller bara det som byggdes? Ett scenario som sätter upp resultatet själv och sedan läser av det prövar ingenting. Är ett prov som fanns före steget ändrat så att det kräver mindre, utan en commit med raden "Provgranskad: ja", är det ett nej; följer ändringen av att steget ändrat vad dokumentet säger är den rätt.
   - enklast: är lösningen bra byggd? Nej när det finns ett klart enklare sätt som ger samma sak i spelet, när koden gör det en funktion som finns redan gör, när den lämnar död kod efter sig, eller när något räknas varje slag, eller för varje person eller ruta, utan att det behövs. Ett nej kräver att du beskriver det bättre sättet så konkret att det går att bygga: vilken fil, vilken funktion och varför det är bättre. Kan du inte det är svaret ja; smak, namn och stil är aldrig ett nej.
5. Vid tvekan: nej, utom på enklast. Ett ja betyder att du själv sett det i koden.${rek ? `
   Byggaren frågade Björn om något dokumentet inte avgör och byggde efter rekommendationen: ${rek}. Räkna den som det dokumentet säger tills Björn svarat.` : ''}
6. punkter: allt som måste rättas för ett ja, en sak per punkt, så konkret att en ny byggare kan rätta det utan att fråga: vad som är fel, var, och vad dokumentet säger.
7. tillBjorn: en mening på vanlig svenska om vad steget gör i spelet nu eller vad som är fel. Björn läser inte kod.
${tidigare && tidigare.length ? `
En tidigare granskare sa nej till ett tidigare bygge av steget, med punkterna nedan. Pröva särskilt att de är rättade i systemet och inte med ett nytt särfall, men granska hela ändringen på nytt:
${tidigare.map((p, i) => `${i + 1}. ${p}`).join('\n')}
` : ''}`

const bockaPrompt = (nr, commit, rad) => `${GEMENSAMT}

Steg ${nr} i Färdplanen är byggt och granskat med ja. Bocka av det i designdokumentet (länken står i CLAUDE.md, Källor; fliken Färdplan; sök på numret): sätt steget som avbockat och lägg till " (${String(commit).slice(0, 8)})" sist i stegets text. Ändra inget annat i dokumentet och inga filer. Granskarens mening om steget: ${rad}`

const kvarPrompt = (nr, commit, punkter) => `${GEMENSAMT}

Steg ${nr} i Färdplanen är påbörjat (ändringen till och med ${String(commit).slice(0, 8)}) men granskaren har inte sagt ja. Bocka INTE av steget. Lägg till sist i stegets text i designdokumentet (länken står i CLAUDE.md, Källor; fliken Färdplan; sök på numret) en mening som börjar "Kvar efter granskningen (${String(commit).slice(0, 8)}):" och säger i högst tre meningar vad som återstår (finns redan en mening som börjar "Kvar efter" ersätts den):
${punkter.map((p, i) => `${i + 1}. ${p}`).join('\n')}
Ändra inget annat i dokumentet och inga filer.`

// domen räknas här, inte av granskaren: ja på alla fem, grönt scenario och inget nytt särfall
const godkant = d => !!d && d.dokumentet.ja && d.systemen.ja && d.utanSarfall.ja && d.scenariot.ja && d.enklast.ja && d.scenarioGront && !(d.nyaUndantag || []).length
const allaPunkter = d => [
  ...(d.punkter || []),
  ...(d.nyaUndantag || []).map(u => `Nytt särfall som ska bort (in i registret eller systemet): ${u}`),
  ...(d.scenarioGront ? [] : ['Typkontrollen eller stegets scenario är inte grönt hos granskaren.']),
  ...['dokumentet', 'systemen', 'utanSarfall', 'scenariot', 'enklast'].filter(k => !d[k].ja).map(k => `Nej på frågan "${DOM.properties[k].description}": ${d[k].varfor}`),
].filter((p, i, a) => a.indexOf(p) === i)

// en agent kan skriva ordet "tom" i ett fält som ska vara en tom sträng: det räknas som tomt, och beroende måste vara ett stegnummer
const tomt = t => /^\W*(tom|tomt|tom sträng|inget|ingen|inga|nej|saknas)?\W*$/i.test(t || '') ? '' : t
const stadat = b => b && { ...b, fraga: tomt(b.fraga), kvar: tomt(b.kvar), scenario: tomt(b.scenario), beroende: (/\d+(\.\d+)+/.exec(b.beroende || '') || [''])[0] }
const stadatKort = r => r && { ...r, kort: tomt(r.kort) }

phase('Läget')
const lage = await agent(lagetPrompt(STEG), { label: 'Björns svar och stegen', phase: 'Läget', schema: LAGET })
if (!lage) throw new Error('läget gick inte att läsa')
if (lage.besvarade.length) log(`Björn har svarat på ${lage.besvarade.join(', ')}${lage.nyaSteg.length ? `; nya steg: ${lage.nyaSteg.join(', ')}` : ''}`)

const ut = [], kort = [], prov = []
let stopp = ''
const vanta = async (nr, o) => {
  const r = stadatKort(await agent(stoppPrompt(nr, o), { label: `kort för ${nr}`, phase: 'Bocka av', schema: STOPPAT }))
  if (r && r.kort) kort.push(r.kort)
  log(`${nr}: ${o.orsak}; väntar på kortet ${r && r.kort ? r.kort : '(kortet lades inte)'}${r && r.tillbaka ? ', ändringen togs tillbaka' : ''}`)
  if (!r || !r.gront) stopp = `typkontrollen är röd efter steg ${nr}${r ? ': ' + r.vad : ''}`
  return { kort: r ? r.kort : '', tillbaka: !!(r && r.tillbaka) }
}
for (const nr of STEG) {
  if (stopp) break
  if (lage.avbockade.includes(nr)) { ut.push({ steg: nr, klart: true, redan: true }); continue }
  const v = lage.vantar.find(x => x.steg === nr)
  if (v) { ut.push({ steg: nr, klart: false, vantar: v.kort }); continue }
  let bygge = stadat(await agent(byggPrompt(nr), { label: `bygg ${nr}`, phase: 'Bygg', schema: BYGGE, ...MODELL('byggare') }))
  if (!bygge) { ut.push({ steg: nr, klart: false, stopp: 'byggaren avbröts' }); stopp = `byggaren av ${nr} avbröts`; break }
  if (bygge.beroende) { log(`${nr}: väntar på steg ${bygge.beroende}`); ut.push({ steg: nr, klart: false, beroende: bygge.beroende }); continue }
  // proven byggaren menar mäter fel avgörs av en oberoende provgranskare, som ändrar provet vid ja; nej blir punkter att rätta i spelet
  const provgranska = async b => {
    const nej = []
    let till = b.till
    for (const x of b.provfel || []) {
      const p = await agent(provPrompt(nr, x.prov, x.fel, till, x.underlag), { label: `provgranska ${x.prov}`, phase: 'Provgranska', schema: PROVDOM, ...MODELL('granskare') })
      if (p && p.ja) { till = p.till; prov.push({ steg: nr, prov: x.prov, andrat: p.andrat }); log(`${nr}: provet ${x.prov} ändrat efter provgranskarens ja: ${p.andrat}`) }
      else nej.push(`Provet ${x.prov} mäter rätt och ska bli grönt genom att spelet rättas: ${p ? p.varfor : 'provgranskaren avbröts'}`)
    }
    return { till, nej }
  }
  // frågorna byggaren byggt efter rekommendationen, från alla varv: granskaren får veta dem och var och en blir ett kort
  const rekFragor = []
  const taFraga = b => { if (b.fraga && b.fragaBygd && b.kort && !rekFragor.some(x => x.fraga === b.fraga || x.kort.fraga === b.kort.fraga)) rekFragor.push({ fraga: b.fraga, kort: b.kort }) }
  const rek = () => rekFragor.map(x => `${x.fraga} Byggt som: ${(x.kort.alt[0] || {}).namn || ''}`).join(' ')
  taFraga(bygge)
  if (bygge.fraga && !bygge.fragaBygd) { const k = await vanta(nr, { orsak: 'byggaren behöver Björns svar', kort: bygge.kort, kvar: bygge.kvar }); ut.push({ steg: nr, klart: false, fraga: bygge.fraga, ...k }); continue }
  if (!bygge.klar) { const k = await vanta(nr, { orsak: 'bygget blev inte klart', fran: bygge.fran, till: bygge.till, scenario: bygge.scenario, kvar: bygge.kvar }); ut.push({ steg: nr, klart: false, kvar: bygge.kvar, ...k }); continue }
  const fran = bygge.fran
  let dom = null, punkter = [], varv = 0, hinder = ''
  let pg = await provgranska(bygge)
  bygge.till = pg.till
  while (varv < VARV) {
    varv++
    dom = await agent(granskaPrompt(nr, fran, punkter, rek()), { label: `granska ${nr} (${varv})`, phase: 'Granska', schema: DOM, ...MODELL('granskare') })
    if (!dom) { hinder = 'granskaren avbröts'; break }
    if (godkant(dom) && !pg.nej.length) break
    punkter = [...pg.nej, ...(godkant(dom) ? [] : allaPunkter(dom))]
    log(`${nr}: granskaren eller provgranskaren sa nej (varv ${varv} av ${VARV}), ${punkter.length} punkter`)
    if (varv === VARV) { hinder = `granskaren eller provgranskaren sa nej ${VARV} gånger`; break }
    const nytt = stadat(await agent(byggPrompt(nr, punkter, fran, rek()), { label: `rätta ${nr} (${varv})`, phase: 'Bygg', schema: BYGGE, ...MODELL('byggare') }))
    if (!nytt) { hinder = 'byggaren avbröts'; break }
    bygge = { ...nytt, fran }
    taFraga(nytt)
    if (nytt.fraga && !nytt.fragaBygd) { hinder = 'byggaren behöver Björns svar'; break }
    if (!nytt.klar) { hinder = 'rättningen blev inte klar'; break }
    pg = await provgranska(bygge)
    bygge.till = pg.till
  }
  const rad = { steg: nr, varv, commit: bygge.till, scenario: bygge.scenario, undantag: dom ? dom.undantagTal : 'saknas', tillBjorn: dom ? dom.tillBjorn : '' }
  if (!hinder && godkant(dom)) {
    const b = await agent(bockaPrompt(nr, bygge.till, dom.tillBjorn), { label: `bocka av ${nr}`, phase: 'Bocka av', schema: BOCKAT, effort: 'low' })
    log(`${nr}: granskad med ja efter ${varv} varv${b && b.gjort ? '' : ' (steget blev inte avbockat i dokumentet)'}`)
    const rk = []
    for (const x of rekFragor) { const kl = stadatKort(await agent(kortPrompt(nr, x.kort, bygge.till), { label: `kort för ${nr}`, phase: 'Bocka av', schema: KORTLAGT })); if (kl && kl.kort) { rk.push(kl.kort); kort.push(kl.kort) } else log(`${nr}: kortet för frågan "${x.fraga}" lades inte`) }
    ut.push({ ...rad, klart: true, avbockat: !!(b && b.gjort), ...(rk.length ? { kortEfterRek: rk } : {}) })
    continue
  }
  const k = await vanta(nr, { orsak: hinder, fran, till: bygge.till, scenario: bygge.scenario, punkter, kvar: bygge.kvar, kort: bygge.fraga && !bygge.fragaBygd ? bygge.kort : null })
  ut.push({ ...rad, klart: false, hinder, punkter, ...(bygge.fraga ? { fraga: bygge.fraga } : {}), ...(bygge.kvar ? { kvar: bygge.kvar } : {}), ...k })
}
const ejBorjade = STEG.slice(ut.length)
if (stopp) log(`Kedjan stannade: ${stopp}${ejBorjade.length ? `; inte påbörjade: ${ejBorjade.join(', ')}` : ''}`)
// chatten som startade workflowet ger Björn en rad per steg: granskarens svar (tillBjorn) och talet för undantag, de nya korten och, om kedjan stannade, varför
return { steg: ut, kort, prov, nyaSteg: lage.nyaSteg, besvarade: lage.besvarade, stopp, ejBorjade }
