export const meta = {
  name: 'genomgang',
  description: 'Genomgången av koden mot designdokumentet, del för del: leta, sortera, rätta med bygg, testa och återkolla, varv efter varv tills något behöver Björn',
  whenToUse: 'När Björn säger "kör genomgången" (WORKFLOWS.md, Genomgången). Inga args behövs; läget står i granskning/genomgang.json',
  phases: [
    { title: 'Läget', detail: 'läser granskning/genomgang.json och Björns svar på genomgångens kort' },
    { title: 'Rätta', detail: 'workflowet bygg för delens steg; det som behöver Björn blir kort, och resten byggs' },
    { title: 'Testa', detail: 'testerna för delen när alla dess steg är byggda (CLAUDE.md, Tester)' },
    { title: 'Återkoll', detail: 'bara fynden som var fel prövas igen, med en prövare som försöker visa att de inte är rättade' },
    { title: 'Leta', detail: 'en läsare per halva av delen jämför dokumentet med koden, en prövare försöker fälla fynden' },
    { title: 'Sortera', detail: 'gammal text i dokumentet rättas, fel kod blir steg, det oklara blir kort till Björn' },
    { title: 'Spara', detail: 'läget skrivs i granskning/genomgang.json och committas' },
  ],
}

// args (alla valfria): { varv: högst så många varv i den här körningen (utan: tills något behöver Björn),
//   byggare, granskare: modellerna som skickas vidare till bygg }
const A = args || {}
const MAXVARV = Number(A.varv) || 1000
const FIL = 'granskning/genomgang.json'
const FRAGOR = 'https://claude.ai/artifact/8DZNRDeXHmru6xCS9gkFg8'
const GEMENSAMT = 'Du arbetar i workflowet genomgang i Samhällssimulatorn (WORKFLOWS.md, Genomgången). Du är INNE i workflowet: starta inga workflows och lämna inte uppgiften vidare. Svara på svenska.'

const DEL = {
  type: 'object',
  properties: {
    id: { type: 'string' }, namn: { type: 'string' }, filer: { type: 'string' }, avsnitt: { type: 'string' },
    status: { type: 'string', enum: ['ny', 'steg', 'klar'] },
    steg: { type: 'array', items: { type: 'string' } },
    kort: { type: 'array', items: { type: 'string' } },
    stickprov: { type: 'integer' },
    fyndfil: { type: 'string' },
    forsok: { type: 'integer', description: 'hur många gånger testerna varit röda för delen i rad' },
  },
  required: ['id', 'namn', 'filer', 'avsnitt', 'status', 'steg', 'kort', 'stickprov'],
}
const LAGE = { type: 'object', properties: { rattsystem: { type: 'string' }, varv: { type: 'integer' }, delar: { type: 'array', items: DEL } }, required: ['rattsystem', 'varv', 'delar'] }
const STEGLAGE = {
  type: 'object',
  properties: {
    obyggda: { type: 'array', items: { type: 'string' }, description: 'stegen som inte är avbockade och inte väntar på ett kort, i Färdplanens ordning' },
    vantar: { type: 'array', items: { type: 'string' }, description: 'stegen som inte är avbockade och väntar på ett obesvarat kort' },
  },
  required: ['obyggda', 'vantar'],
}
const SVARKORT = {
  type: 'object',
  properties: {
    besvarade: { type: 'array', items: { type: 'string' }, description: 'korten som var besvarade och nu är genomförda' },
    obesvarade: { type: 'array', items: { type: 'string' } },
    nyaSteg: { type: 'array', items: { type: 'object', properties: { kort: { type: 'string' }, steg: { type: 'string' } }, required: ['kort', 'steg'] }, description: 'steg som kom till genom svaren, med kortet de kom ur' },
  },
  required: ['besvarade', 'obesvarade', 'nyaSteg'],
}
const TEST = {
  type: 'object',
  properties: {
    gront: { type: 'boolean', description: 'true om testerna gick igenom, eller om de enligt CLAUDE.md skrevs in i vantande-tester.md för MacBooken' },
    vantar: { type: 'boolean', description: 'true om testerna skrevs in i vantande-tester.md i stället för att köras' },
    vad: { type: 'string', description: 'kort: vilka tester, vad som var rött och vad som rättades' },
  },
  required: ['gront', 'vantar', 'vad'],
}
const FYND = {
  type: 'object',
  properties: {
    provade: { type: 'integer', description: 'hur många påståenden du prövade' },
    fynd: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'kort id, t.ex. strid-3' },
          pastaende: { type: 'string', description: 'det dokumentet påstår, med egna ord' },
          ordagrant: { type: 'string', description: 'dokumentets mening ordagrant, med flik och avsnitt' },
          kod: { type: 'string', description: 'fil och funktion' },
          fynd: { type: 'string', description: 'vad koden gör i stället, en eller två meningar' },
          slag: { type: 'string', enum: ['stämmer inte', 'delvis', 'saknas', 'särfall'] },
          vikt: { type: 'string', enum: ['grundläggande', 'märkbart', 'litet'] },
        },
        required: ['id', 'pastaende', 'ordagrant', 'kod', 'fynd', 'slag', 'vikt'],
      },
    },
  },
  required: ['provade', 'fynd'],
}
const PROV = {
  type: 'object',
  properties: { domar: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, haller: { type: 'boolean' }, varfor: { type: 'string' } }, required: ['id', 'haller', 'varfor'] } } },
  required: ['domar'],
}
const SORT = {
  type: 'object',
  properties: {
    dokument: { type: 'array', items: { type: 'string' }, description: 'fynden (id) där dokumentet var gammalt och nu är rättat' },
    steg: { type: 'array', items: { type: 'string' }, description: 'de nya stegens nummer, i Färdplanens ordning' },
    kort: { type: 'array', items: { type: 'string' }, description: 'de nya kortens id på Frågor och val' },
    kortVantar: { type: 'array', items: { type: 'string' }, description: 'de nya steg som väntar på ett kort' },
    fyndfil: { type: 'string', description: 'filen där fynden och vart de tog vägen står' },
  },
  required: ['dokument', 'steg', 'kort', 'kortVantar', 'fyndfil'],
}
const ATER = {
  type: 'object',
  properties: {
    rattade: { type: 'array', items: { type: 'string' }, description: 'fynden (id) som är rättade på HEAD' },
    kvar: {
      type: 'array',
      items: { type: 'object', properties: { id: { type: 'string' }, varfor: { type: 'string', description: 'vad koden fortfarande gör, fil och funktion' } }, required: ['id', 'varfor'] },
      description: 'fynden som inte är rättade, eller rättade på ett sätt som inte är det dokumentet säger',
    },
  },
  required: ['rattade', 'kvar'],
}
const KLART = { type: 'object', properties: { gjort: { type: 'boolean' }, vad: { type: 'string' } }, required: ['gjort', 'vad'] }

const delText = d => `Delen "${d.namn}" (id ${d.id}). Filerna i src/sim (ungefär): ${d.filer}. Avsnitten i designdokumentet: ${d.avsnitt}.`

// läget: filen läses av en agent, eftersom workflowet inte når filerna själv
phase('Läget')
let lage = await agent(`${GEMENSAMT}\n\nHämta grenen du står på (git pull) och läs ${FIL}. Svara med innehållet exakt som det står, utan att ändra något. Finns filen inte: säg det i ett fel, hitta inte på något.`, { label: 'läs läget', phase: 'Läget', schema: LAGE, effort: 'low' })
if (!lage || !lage.delar || !lage.delar.length) throw new Error(`${FIL} gick inte att läsa`)

const spara = async (vad) => {
  const r = await agent(`${GEMENSAMT}\n\nSkriv det här som hela innehållet i ${FIL} (JSON, en blank i indraget, ingen ändring av innehållet), committa med meddelandet "Genomgången: ${vad}" och pusha till grenen du står på. Ändra inget annat.\n\n${JSON.stringify(lage, null, 1)}`, { label: 'spara läget', phase: 'Spara', schema: KLART, effort: 'low' })
  if (!r || !r.gjort) log(`Läget kunde inte sparas: ${r ? r.vad : 'agenten avbröts'}`)
}

// Björns svar på genomgångens kort: steg som väntat blir fria, eller ändras efter svaret
const allaKort = () => lage.delar.flatMap(d => d.kort || [])
const lasSvar = async () => {
  if (!allaKort().length) return
  const r = await agent(`${GEMENSAMT}

Genomgången har ställt de här frågorna till Björn som kort på sidan Frågor och val (${FRAGOR}): ${allaKort().join(', ')}. Läs Björns svar med ArtifactData (samlingen svar; dokumentets id är kortets id; val är bokstaven han valt, kommentar och emot det han skrivit). Läs kortens text och alternativ på sidan (Artifact, action read).

För varje besvarat kort: genomför svaret i designdokumentet (länken i CLAUDE.md, Källor). Stegen i Färdplanen som väntar på kortet (de säger "Väntar på kortet <id>") skrivs om efter svaret och meningen om kortet tas bort; blir ett steg onödigt tas det bort helt och stegen efter numreras om som CLAUDE.md säger (Färdplanen). Kräver svaret ett nytt steg: lägg det sist i systemet ${lage.rattsystem} i Färdplanen, med "Läs:". Står det i avsnitten något som svaret ändrar: skriv om texten där den står. Ta sedan bort kortet ur sidan: läs sidan, ta bort kortet ur sitt system i konstanten SYSTEM (tas systemets sista kort bort, tas systemet bort), och publicera med samma file_path och url, utan capabilities.
Ett kort som inte längre står på sidan är redan genomfört (bygget tar också in svar): räkna det som besvarat och gör inget mer med det. Rör inte obesvarade kort. Ändra inga filer i koden.`, { label: 'Björns svar', phase: 'Läget', schema: SVARKORT })
  if (!r) return
  for (const d of lage.delar) {
    const mina = d.kort || []
    const nya = r.nyaSteg.filter(x => mina.includes(x.kort)).map(x => x.steg)
    d.kort = mina.filter(k => !r.besvarade.includes(k))
    if (nya.length) { d.steg = [...d.steg, ...nya.filter(x => !d.steg.includes(x))]; d.status = 'steg' }
  }
  if (r.besvarade.length) log(`Björn har svarat på ${r.besvarade.join(', ')}`)
}

// rätta: bygg får alla steg som inte är avbockade; bygg tar själv in Björns svar på sina kort, hoppar över det som väntar
// och lägger nya frågor som kort. Genomgången stannar bara när bygg stannar (typkontrollen röd eller en agent avbröts)
const ordning = a => a.slice().sort((x, y) => { const p = String(x).split('.').map(Number), q = String(y).split('.').map(Number); for (let i = 0; i < Math.max(p.length, q.length); i++) { const k = (p[i] || 0) - (q[i] || 0); if (k) return k } return 0 })
const ratta = async d => {
  const s = await agent(`${GEMENSAMT}\n\nLäs stegen ${d.steg.join(', ')} i Färdplanen (designdokumentet, länken i CLAUDE.md; sök på numren). Svara med de steg som inte är avbockade, i Färdplanens ordning: de som väntar på ett kort ("Väntar på kortet …") i vantar och de andra i obyggda. Ändra inget.`, { label: `stegen i ${d.id}`, phase: 'Rätta', schema: STEGLAGE, effort: 'low' })
  if (!s) return { stopp: 'stegen gick inte att läsa' }
  const kvar = ordning([...s.obyggda, ...s.vantar])
  if (!kvar.length) return { klara: true, vantar: [] }
  log(`${d.id}: bygger ${s.obyggda.length} steg${s.vantar.length ? `, ${s.vantar.length} väntar på kort` : ''}`)
  const b = await workflow('bygg', { steg: kvar, ...(A.byggare ? { byggare: A.byggare } : {}), ...(A.granskare ? { granskare: A.granskare } : {}) })
  if (!b) return { stopp: 'bygg avbröts' }
  const rader = b.steg || []
  if (b.stopp) return { stopp: `bygg stannade: ${b.stopp}`, bygg: rader }
  const ejKlara = rader.filter(r => !r.klart).map(r => r.steg)
  if (b.kort && b.kort.length) log(`${d.id}: nya kort från bygget: ${b.kort.join(', ')}`)
  return { klara: !ejKlara.length, vantar: ejKlara, bygg: rader }
}

const testa = d => agent(`${GEMENSAMT}

Alla steg i genomgångens del "${d.namn}" är byggda (${d.steg.join(', ')}). Testa dem som ett system enligt CLAUDE.md (Tester: Testa i grupper, Testerna i bakgrunden, Testerna väntar på MacBooken): i molnet skrivs testerna in i vantande-tester.md och committas, på MacBooken körs de på den senaste committen. Rätta det som är rött som CLAUDE.md säger, i systemen och aldrig genom att försvaga ett test, committa och pusha varje rättning, och kör det som var rött igen. Balansera inget. Publicera inte här: i molnet skrivs i vantande-tester.md att en ny omgång av spelet publiceras när testerna är gröna, och på MacBooken publiceras den enligt CLAUDE.md (Bygga och publicera) när allt är grönt.`, { label: `testa ${d.id}`, phase: 'Testa', schema: TEST })

const aterkoll = d => agent(`${GEMENSAMT}

Återkoll av genomgångens del "${d.namn}". Fynden står i ${d.fyndfil} (läs den på grenen du står på); rättningarna är stegen ${d.steg.join(', ')} i Färdplanen. Pröva BARA de fynden, ett i taget, på koden som den är nu (HEAD): läs dokumentets mening, stegets text och koden. Ett fynd är rättat när koden gör det dokumentet säger, genom registren och systemen och utan ett nytt särfall. Ett fynd som rättades i dokumentet eller väntar på ett kort räknas som rättat om dokumentet nu säger det koden gör, eller kortet står kvar. Var misstänksam: försök hitta varför rättningen inte håller (ett annat ställe i koden som gör det gamla, en väg runt registret, ett scenario som inte prövar verkan). Ändra inga filer.`, { label: `återkoll ${d.id}`, phase: 'Återkoll', schema: ATER })

const provaAter = (d, a) => agent(`${GEMENSAMT}

En återkoll av genomgångens del "${d.namn}" säger att de här fynden är rättade: ${a.rattade.join(', ')} (fynden står i ${d.fyndfil}). Du är prövaren: försök för varje fynd visa att det INTE är rättat på HEAD, så som dokumentet säger. haller=true betyder att rättningen håller. Vid tvekan: haller=false, med det du såg. Ändra inga filer.`, { label: `pröva återkoll ${d.id}`, phase: 'Återkoll', schema: PROV })

const halvor = ['den första halvan av delens avsnitt i dokumentet', 'den andra halvan av delens avsnitt i dokumentet']
const leta = async (d, stick) => {
  const las = await parallel(halvor.map((h, i) => () => agent(`${GEMENSAMT}

${stick ? 'Ett nytt stickprov av en del som redan gåtts igenom och rättats. ' : ''}Du jämför designdokumentet med koden för ${delText(d)}
Läs avsnitten i designdokumentet (länken i CLAUDE.md, Källor; sök i fliken där avsnittet ligger) och ta ${h}. Välj ungefär tolv påståenden om hur systemet fungerar (regler, tal, register, ordningar, vad som händer när), ${stick ? 'gärna andra än de som prövades förra gången (se ' + (d.fyndfil || 'fyndfilen') + '), ' : ''}och pröva vart och ett i koden på grenen du står på (ARKITEKTUR.md säger vilken fil som gör vad). Ta med bara det som inte stämmer: stämmer inte, delvis, saknas helt, eller ett särfall (ett villkor som nämner en sak, art, handling eller station vid namn där ett register kunde säga det, eller som tvingar fram ett resultat). Ett fynd säger dokumentets mening ordagrant, fil och funktion, och vad koden gör i stället. Id börjar med "${d.id}-${i + 1}". Hellre få säkra fynd än många osäkra. Ändra inga filer.`, { label: `leta ${d.id} ${i + 1}`, phase: 'Leta', schema: FYND })))
  const fynd = las.filter(Boolean).flatMap(r => r.fynd)
  const provade = las.filter(Boolean).reduce((n, r) => n + r.provade, 0)
  if (!fynd.length) return { provade, fynd: [] }
  const p = await agent(`${GEMENSAMT}

Du prövar fynd från genomgången av ${delText(d)} Försök för varje fynd visa att det INTE stämmer: att dokumentet inte säger det (läs meningen i sitt sammanhang), att koden gör det på ett annat ställe, eller att skillnaden inte betyder något i spelet. haller=true bara när koden visar att fyndet är rätt. Ändra inga filer.

${fynd.map(f => `${f.id} (${f.slag}, ${f.vikt}): ${f.fynd}\n   Dokumentet: ${f.ordagrant}\n   Kod: ${f.kod}`).join('\n')}`, { label: `pröva ${d.id}`, phase: 'Leta', schema: PROV })
  const domar = (p && p.domar) || []
  const hall = fynd.filter(f => domar.some(x => x.id === f.id && x.haller))
  log(`${d.id}: ${provade} påståenden prövade, ${fynd.length} fynd, ${hall.length} höll`)
  return { provade, fynd: hall }
}

const sortera = (d, fynd, sort) => agent(`${GEMENSAMT}

Genomgången av ${delText(d)} har ${fynd.length} fynd som höll mot en prövare:
${fynd.map(f => `${f.id} (${f.slag}, ${f.vikt}): ${f.fynd}\n   Dokumentet: ${f.ordagrant}\n   Kod: ${f.kod}`).join('\n')}

Sortera vart och ett. Dokumentet gäller (CLAUDE.md): det som står där är det Björn vill.
Pröva först om rättningen är rimlig, innan den blir ett steg: märker spelaren skillnaden? Är dokumentets lösning bättre än spelets, eller bara annorlunda? Är vinsten värd koden, balanstalen och datortiden? Ett rent fel rättas alltid, och ett särfall som gör koden krångligare likaså. Är spelets lösning minst lika bra och du är säker: skriv om dokumentets text efter spelet (som i 1) och skriv skälet i fyndfilen. Har båda något för sig, eller verkar texten vara något Björn uttryckligen bestämt: ett kort (3).
1. Dokumentet är gammalt, eller spelets lösning är minst lika bra (rimligheten ovan). Gammalt är det bara när dokumentet självt visar det (ett byggt steg i Färdplanen som ändrade saken, eller två ställen i dokumentet där det ena är skrivet om och det andra inte). Rätta texten där den står, enligt reglerna för designdokumentet i CLAUDE.md.
2. Koden är fel: ett steg sist i systemet ${lage.rattsystem} i Färdplanen, nästa lediga nummer, en sak per steg (flera fynd i samma funktion får dela steg), skrivet som CLAUDE.md säger (Färdplanen): vad som ska göras i en eller två meningar, scenariot som prövar verkan, och "Läs:". Ett särfall rättas genom registret eller systemet.
3. Oklart (dokumentet säger inget, säger emot sig självt, eller rättningen ändrar hur spelet fungerar på ett sätt Björn bör välja): ett kort till Björn på Frågor och val (${FRAGOR}). Kortet är kort: frågan i en mening om vad som händer i spelet, högst två korta meningar bakgrund och en mening per svar. Inga mätserier, stegnummer, granskningsvarv eller berättelser om hur provet är byggt; siffror bara när svaret hänger på dem, och då en. Kostar svaret något (ett krav blir mildare, något blir sämre) sägs det. Sök först i designdokumentet: står svaret redan där, eller har Björn svarat förut, läggs inget kort. Läs sidan (Artifact, action read), lägg kortet i systemet med id "bygg" i konstanten SYSTEM (skapa det om det saknas, med nr "Bygget", namnet "Väntar på ditt svar" och en kort sammanfattning; alla frågor till Björn står i det systemet, gör aldrig ett nytt system), och börja kortets text med vilken del av genomgången det kommer från, med samma fält som de andra korten (id, fraga, text, alt med k, namn och text; din rekommendation först, märkt "(rekommenderas)"), på vanlig svenska utan kod. Publicera med samma file_path och url, utan capabilities. Behövs ett steg oavsett svaret: skriv steget som i 2 och lägg till "Väntar på kortet <id> i Frågor och val." sist i stegets text.
Skriv sedan fynden i ${d.fyndfil || `granskning/genomgang/${d.id}.md`} (${sort === 'stickprov' ? 'lägg till ett avsnitt "Stickprov ' + (d.stickprov + 1) + '" sist' : sort === 'återkoll' ? 'lägg till ett avsnitt "Återkoll" sist; fynden har samma id som förut' : 'en ny fil'}): för varje fynd id, slag och vikt, dokumentets mening, koden, fyndet och vart det tog vägen (dokumentet, steg nr eller kort id). Committa och pusha till grenen du står på. Ändra ingen kod.`, { label: `sortera ${d.id}`, phase: 'Sortera', schema: SORT })

// en del med steg: rätta, testa när allt är byggt, återkolla; fynd som inte är rättade blir nya steg
const drivDel = async (d, rad) => {
  const r = await ratta(d)
  if (r.bygg) rad.bygg = [...(rad.bygg || []), ...r.bygg.filter(x => !x.redan).map(x => `${x.steg}: ${x.klart ? 'ja' : x.vantar ? 'väntar på ' + x.vantar : x.beroende ? 'väntar på steg ' + x.beroende : 'kort ' + (x.kort || '')}${x.tillBjorn ? ' – ' + x.tillBjorn : ''}`)]
  if (r.stopp) return r.stopp
  if (!r.klara) { rad.vantar = [...(rad.vantar || []), ...r.vantar]; return '' }
  const t = await testa(d)
  rad.test = `${d.id}: ${t ? t.vad : 'testaren avbröts'}`
  if (!t || !t.gront) {
    d.forsok = (d.forsok || 0) + 1
    return d.forsok >= 3 ? `testerna för ${d.id} är röda efter tre försök: ${rad.test}` : ''
  }
  d.forsok = 0
  const a = await aterkoll(d)
  if (!a) return 'återkollen avbröts'
  const p = a.rattade.length ? await provaAter(d, a) : { domar: [] }
  const fallt = ((p && p.domar) || []).filter(x => !x.haller)
  const kvar = [...a.kvar, ...fallt.map(x => ({ id: x.id, varfor: x.varfor }))]
  rad.aterkoll = `${d.id}: ${a.rattade.length - fallt.length} rättade, ${kvar.length} kvar`
  if (!kvar.length) { d.status = 'klar'; log(`${d.id}: alla fynd är rättade`); return '' }
  log(`${d.id}: ${kvar.length} fynd är inte rättade, de blir nya steg`)
  const s = await sortera(d, kvar.map(k => ({ id: k.id, slag: 'stämmer inte', vikt: 'märkbart', fynd: `Inte rättat efter stegen ${d.steg.join(', ')}: ${k.varfor}`, ordagrant: `se ${k.id} i ${d.fyndfil}`, kod: k.varfor })), 'återkoll')
  if (!s) return 'sorteringen avbröts'
  d.steg = [...d.steg, ...s.steg.filter(x => !d.steg.includes(x))]
  d.kort = [...(d.kort || []), ...s.kort]
  if (!s.steg.length) d.status = 'klar'
  return ''
}

// ett varv: först varje del som har steg, sedan nästa del att leta i (var tredje varv ett stickprov av en klar del)
const ut = { varv: [], stopp: '' }
for (let v = 0; v < MAXVARV && !ut.stopp; v++) {
  await lasSvar()
  const rad = { varv: lage.varv + 1 }
  for (const d of lage.delar.filter(x => x.status === 'steg')) {
    ut.stopp = await drivDel(d, rad)
    if (ut.stopp) break
  }
  if (!ut.stopp) {
    const klara = lage.delar.filter(x => x.status === 'klar')
    const stickNu = (lage.varv + 1) % 3 === 0 && klara.length > 0
    const nasta = stickNu ? klara.slice().sort((a, b) => a.stickprov - b.stickprov)[0] : lage.delar.find(x => x.status === 'ny')
    if (!nasta) {
      const vantar = lage.delar.filter(x => x.status === 'steg')
      ut.stopp = vantar.length ? `${vantar.map(x => x.id).join(', ')} väntar på Björns svar på Frågor och val` : 'alla delar är genomgångna och återkollade'
    } else {
      rad.leta = nasta.id + (stickNu ? ' (stickprov)' : '')
      const f = await leta(nasta, stickNu)
      rad.fynd = `${f.provade} prövade, ${f.fynd.length} fynd höll`
      if (stickNu) nasta.stickprov = (nasta.stickprov || 0) + 1
      if (f.fynd.length) {
        const s = await sortera(nasta, f.fynd, stickNu ? 'stickprov' : '')
        if (!s) ut.stopp = 'sorteringen avbröts'
        else {
          nasta.fyndfil = s.fyndfil || nasta.fyndfil || `granskning/genomgang/${nasta.id}.md`
          nasta.kort = [...(nasta.kort || []), ...s.kort]
          rad.sortera = `${s.dokument.length} i dokumentet, ${s.steg.length} steg, ${s.kort.length} kort`
          if (s.steg.length) { nasta.steg = [...nasta.steg, ...s.steg.filter(x => !nasta.steg.includes(x))]; nasta.status = 'steg' }
          else nasta.status = 'klar'
        }
      } else nasta.status = 'klar'
    }
  }
  lage.varv++
  await spara(`varv ${lage.varv}${rad.leta ? ', ' + rad.leta : ''}${ut.stopp ? ' (stannade)' : ''}`)
  ut.varv.push(rad)
}
if (!ut.stopp) ut.stopp = `körningen nådde ${MAXVARV} varv; starta den igen`
// chatten som startade workflowet säger till Björn vad som gjordes och varför det stannade (WORKFLOWS.md, Genomgången)
return { ...ut, lage: lage.delar.map(d => `${d.id}: ${d.status}${d.kort && d.kort.length ? ` (kort ${d.kort.join(', ')})` : ''}`) }
