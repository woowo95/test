import type { Skill, Stat, Task } from './typer';
import { LARMHOT } from './roller';
import { type SaltRa, saltRader } from './recept';

// ---------- handlingar ----------
// Allt en person kan göra står här, med det som skiljer handlingarna åt. Resten av koden frågar registret i stället för
// att ha egna listor. En ny handling läggs till här; det som händer när den är klar står i KLAR i steg.ts, och när den
// väljs står i val.ts.
// Sedan steg 1.5.13 går allt man skaffar 1,5 gånger så fort: bär, rötter, svamp, vilt, fisk, grenar, trä, hö, sten och flinta,
// och att fälla ett träd. Sedan steg 2.3.9 ytterligare 1,5 gånger så fort (2,25 gånger raderna), så att byn kommer igång fortare.
// Takten i raderna nedan (bas) är den gamla; arbetet (workRate i ekonomi.ts) och värdet (varde.ts)
// räknar med SNABBARE. Att göra en sak tar sin tid i saker.ts (skaffa.min)
//
// Ur den långa kodkartan (steg 16.1.47):
// Registret över allt en person kan göra (ACTS): namn, slaget av arbete (`SLAG`, symbolen över huvudet), symbol, arbete,
// avkastning, årstid, plats och redskapen som hjälper i arbetet (`redskap`: vad de ger, hur länge de håller; för fiske
// också `napp` och `hall`, chansen att det nappar och att fisken sitter kvar, med `hand` för fiske utan redskap). Takten
// (`bas`) gångras med `SNABBARE` (2,25: 1,5 i steg 1.5.13 och 1,5 till i steg 2.3.9) i arbetet (`workRate` i
// ekonomi.ts), eldens insamling av tändmaterial och flinta (eld.ts), svampen och fiskeförsöken (fynd.ts), trädfällningen
// (skog.ts) och värdet (varde.ts). `usesTool`/`toolRow` säger vilket redskap en uppgift använder. Några fält till på
// raden: `framme` (arbetstiden räknas från att man kommit fram,
// `startsOnArrival` i paborjat.ts) och `ovar` (en färdighet till som övas, grilla övar matlagning). `underText(t)` ger
// undertexten (jakten efter `tk.leta`, `tk.smyg` och `tk.kast`, annars `under` eller på väg, bär hem, går hem) och `taskText(t)` hela
// raden; personrutan och rutan under musen frågar dem Egenskaper som förut var listor med namn i andra filer
// (kodgenomgången 3.10.25): `fortsatter` (larmen om eldsvåda, tornado, vargar eller ett rop på hjälp som inte avbryter handlingen;
// `larmAvbryter(uppgiften, larm)` frågar, i brand.ts, tornado.ts, varg.ts och halsa.ts), `nodFri` (nöden, toa, avbryter den inte) och
// `skamfri` (skammen, styre.ts, byter inte ut den: måltiden och det som skyddar). Typen `Act` och listorna följer med av
// sig själva. När den väljs läggs i `val.ts`: i `needs()` om den är ett behov, i `leisure()` om den är fritid, i
// `night()` om den görs på natten. Ett arbete för byn har `arbete` lika med sitt eget namn och anger `sasong` och
// `egenskap`. En sak som ligger gömd i en annan sak (som giftig svamp bland svampen) får `i: 'värdslaget'` och ingen
// egen stack. Är det ett redskap (`redskap: true`) ska funktionen som gör det anropa `addTool(s, k, p)`, så att ett ting
// skapas och den som gjorde det äger det, och läggas som en rad under `redskap` i arbetets handling i `handlingar.ts` om
// det används i ett arbete: vad det ger (`ger`), hur länge det håller (`haller`: så många av det handlingens `slits`
// säger, t.ex. träd, kaniner, fiskeförsök, djur eller det som samlas, oberoende av hur fort arbetet går, steg 2.3.12;
// varje redskap ska ha det, steg 2.2.1), om arbetet kräver det (`kravs`), namnet på arbetet med det (`namn`) och texten
// när det tas (`tar`); fiske har också `don`, `bete`, `napp` och `hall`. Redskap som kan ersätta varandra får samma
// `grupp` i `saker.ts` (som spjuten), och `trasig` säger vad som räknas när det går sönder. Vad funktionen gör säger
// flaggorna `sover` (sovplatser, `boende`) och `lager` (golvet blir en lagerplats, `husKlar`) i raden, och `namnFor` ger
// de nya husen sitt namn. Vad tekniken gör (till exempel att en handling bara får väljas av den som `knows(p, 'id')`)
// skrivs där det används, oftast i `val.ts`. Exportera filen i `src/sim.ts` och anropa den från `slag()` i `steg.ts`
// (`step()` kör den): det som ändras långsamt i timblocket, det som gäller varje person i personslingan. Kan något i
// systemet bli omöjligt (ett negativt förråd, NaN, någon på fel ställe), lägg en vakt i `korBy` i `src/test/kor.ts`: en
// rad `larm('namn', () => text)` i stegslingan. Lägg en rad i `DEF` i `fynd.ts`: namn, grupp, ikon, färg, `topp` (värdet
// som räknas som mycket), `bas(s, i, m)` för var den kan finnas (`m` är mönstret, 0–1), `monster` om den växer fläckvis
// och kryper (`skala` = fläckarnas storlek i rutor, `period` = dygn mellan två lägen, 0 = står still, `troskel` = hur
// stor del som är tom, `gles` = glest inom fläcken), `arstid` om den växlar med årstiden, `uttag` om den kan tömmas och
// `vatten` (räckvidd) om den lever i vattnet och nås från stranden. Inget växer i lägret (`iLagret`, `FANGST.lagerR`
// rutor från elden och lagerplatserna), så zonen växer med byn. Tre värden per ruta: `vaxerAt` (vad som växer där nu,
// årstiden inräknad), `fyndAt` (vad som finns kvar efter uttag) och `synsOf` (vad man kan gissa från marken, utan
// mönstret). `standAt`/`richness` räknar värdet där man står (för vattenlager: vattnet runt omkring). Lärdomar sparar
// `g` (vad som växer) och `hoped` uppskattar återväxten. Filtret, teckenförklaringen och rutan under musen följer med.
// Den som skördar arten använder `richness`, `fyndAt` och `takeFrom`. Alla dessa tar ett `Lager`: ett lager eller en
// aktivitet (`Kind`); en aktivitet summerar sina lager via `LAGREN`, och `takeFrom` delar uttaget efter hur rikt varje
// lager är. Flikknappen skapas av sig själv. En flik som öppnas från kartan får `knapp: 'person'` och ingen egen knapp;
// den visas i den lilla rutan där man tryckte, och personens panel står kvar (steg 5.3.5.1).
export const SNABBARE = 2.25;
// Ett redskap som hjälper i ett arbete. Raderna står med det bästa först
export interface RedskapDef {
  namn?: string; // det som står att personen gör med redskapet
  tar?: string; // det som läggs till i skälet när redskapet tas
  ger?: number; // så mycket mer arbetet ger med redskapet (det man bedömer i valet av arbete, och i fisket bara där)
  don?: 'spjut' | 'metspo' | 'nat'; // fiske: hur fisken fångas (fynd.ts)
  bete?: true; // fiske: mask grävs fram och sätts på kroken
  napp?: number; hall?: number; // fiske: chansen att det nappar per försök, och att fisken sitter kvar när den nappat (fynd.ts, handFish)
  haller?: number; // hur länge redskapet håller: så många av det handlingen slits per (slits.enhet), oberoende av hur fort arbetet går (steg 2.3.12)
  rotter?: number; // samla: så många gånger fler rötter man gräver fram med redskapet (benspaden, steg 2.7.2)
  fart?: number; kvalitet?: number; // så många gånger fortare arbetet går med redskapet, och hur mycket oftare det som görs blir bra (steg 12.2.5); stenredskapen 1
  kravs?: true; // arbetet går inte utan redskapet: går det sönder slutar man (ett träd står kvar halvfällt)
}
// slagen av arbete: symbolen över huvudet visar vad man håller på med, aldrig samma symbol som en sak eller ett redskap
// (ikoner.ts har dem som 'a_' + slaget; vila ritas som z som stiger). Samtal har ingen: det syns som pratbubblor
export const SLAG = {
  samla: 'Samlar', jaga: 'Jagar', fiska: 'Fiskar', tra: 'Hämtar trä', bygga: 'Bygger', hantverk: 'Gör hantverk',
  bara: 'Bär', elda: 'Sköter elden', odla: 'Odlar', vila: 'Vilar', prata: 'Pratar', leka: 'Leker',
} as const;
type Slag = keyof typeof SLAG;
// arbetets rörelse i bilden (steg 16.3.387): raderna i ARBETSRORELSER (ui/arbetsbild.ts). Bara bilden: simuleringen läser den aldrig.
// Varje slag av arbete har en som standard, och en handling som rör sig på ett annat sätt säger det i fältet rorelse på sin rad
// i ACTS. 'ingen' = man är stilla, går eller bär
export type ArbetsRorelse = 'hugga' | 'grava' | 'bygga' | 'flinta' | 'slakta' | 'plocka' | 'pyssla' | 'smida';
export const SLAG_RORELSE: Record<Slag, ArbetsRorelse | 'ingen'> = {
  samla: 'plocka', jaga: 'ingen', fiska: 'ingen', tra: 'hugga', bygga: 'bygga', hantverk: 'pyssla',
  bara: 'ingen', elda: 'plocka', odla: 'grava', vila: 'ingen', prata: 'ingen', leka: 'ingen',
};
export const slagIkon = (k: Slag) => k === 'vila' ? 'zzz' : k === 'prata' ? undefined : 'a_' + k;
// pixelsymbolen över huvudet: slagets, annars handlingens egen (ikon)
export const actIkon = (a: Act) => { const sl = ACTS[a].slag; return ACTS[a].ikon ?? (sl ? slagIkon(sl) : undefined); }; // en egen symbol går före slagets (skattningen, steg 11.14.1)
// tecknet för ett slag som inte har en pixelbild (personrutans tårtdiagram); handlingar utan slag har sitt eget (tecken)
export const SLAG_TECKEN: Partial<Record<Slag, string>> = { vila: '💤', prata: '💬' };
// skivorna i tårtan över personens tid som inte är ett slag av arbete: namnet och pixelbilden (steg 16.3.334). Handlingens rad säger
// vilken hon hör till (skiva); utan skiva räknas hon till sitt slag
export const SKIVOR = { handel: { namn: 'Handel', ikon: 'silver' } } as const;

export interface ActDef {
  namn: string; // det som står att personen gör
  verktyg?: Record<string, string>; // namnet när ett visst slag av bygge eller hantverk görs (task.tool)
  redskap?: Record<string, RedskapDef>; // redskapen som används i arbetet (sakerna i saker.ts), det bästa först
  // vad redskapet slits per (steg 2.3.12): enhet är ordet i inforutan. per 'ger' = för det arbetet ger (workStep i steg.ts);
  // per 'gang' = en gång för varje träd, kanin, fiskeförsök eller djur, där det blir klart; utan per slits det inte här (hugga: trädet slet redan när det fälldes)
  slits?: { enhet: string; per?: 'ger' | 'gang' };
  syn?: true; // arbetet går sämre för den som ser dåligt (steg 8.2.2)
  yrke?: string | readonly string[]; // den som gör detta klart mer än andra kallas så (yrkestaggarna, YRKEN i seder.ts), och den som har en rival i yrket gör det flitigare (rivalFlit i ekonomi.ts). En handling som hör till två yrken har en lista
  slag?: Slag; // slaget av arbete, som syns som en symbol över huvudet medan den görs (SLAG)
  rorelse?: ArbetsRorelse | 'ingen'; // arbetets rörelse i bilden när den är en annan än slagets (SLAG_RORELSE, steg 16.3.387)
  skiva?: keyof typeof SKIVOR; // skivan i tårtan över personens tid, när det inte är slagets (SKIVOR, steg 16.3.334): handeln är inget umgänge fast man pratar
  sitta?: true; // görs sittande när det finns en plats att sitta på (bilden, ui/stalle.ts); annars står man
  liggAnnars?: true; // utan sittplats ligger man på marken i stället för att stå (vilan, steg 10.2.76 och 16.3.394; ui/stalle.ts)
  vidRutan?: true; // arbetet görs på en ruta (ett träd, en stam, en stubbe) eller på djuret som står där: figuren står på en ruta intill, vänd mot den (ui/stalle.ts)
  hallerDjur?: true; // arbetet görs på tamdjuret task.ref, som hålls på plats så länge uppgiften är i fasen do (halls i hage.ts, steg 16.3.449)
  vaksam?: true; // den som gör det håller ögonen öppna och överraskas inte av en anfallare (steg B.52)
  ute?: true; // görs utomhus: platsen är den lediga rutan utan rum närmast den vanliga platsen (friUteNear, steg 15.1.61)
  ansikte?: 'arg' | 'lugn' | 'radd'; // ansiktet handlingen ger i striden (ui/stridansikte.ts): arg, allvarlig eller rädd
  tecken?: string; // symbolen för en handling utan slag (personrutans tårtdiagram över tiden)
  ikon?: string; // pixelsymbolen över huvudet (ikoner.ts), t.ex. toa (steg 3.10.3); går före slagets symbol (skattningen, steg 11.14.1)
  verb?: string; // vid en bänk (steg 3.10.3): det man gör, kort, som i "Arkiv rensar" och saken bredvid. Saknas = gör
  under?: Partial<Record<Task['phase'], string>>; // undertexten efter namnet på väg dit, där och på väg hem (underText, steg 3.10.3)
  // arbete för byn: färdigheten som övas. Är den samma som handlingen väljs arbetet i val.ts efter byns behov
  arbete?: Skill;
  vanaMal?: Skill; // målet vanan räknas i (sammaMal nedan, steg 16.3.528): sätten att nå samma mål ger en vana ihop. Saknas = handlingen är sitt eget mål
  bas?: number; sasong?: number[]; egenskap?: Stat; // hur mycket en arbetstimme ger, per tidsålder, och egenskapen som hjälper
  fart?: number; // samlandet (steg 2.12.4): så många gånger fortare går arbetet, både det platsen ger och det man hittar där (svamp, mossa, frön), så att en full börda samlas på 10–20 minuter. Platsen töms lika mycket per bär, och rundan går vidare till nästa ruta
  // arbetet fyller byns förråd av mat eller ved, och förrådet avgör hur mycket arbetet behövs (bestWork i val.ts, steg 2.12.3)
  // det handlingen fyller, eller det ett arbete ger (ger, när det är mat eller bränsle), är det köpet vägs mot (samlar i kopbuffert.ts, steg 16.3.153)
  behov?: 'mat' | 'ved';
  tand?: true; // den som gör arbetet samlar också tändmaterial åt en släckt eld
  vid?: 'vatten'; // görs vid vattnet: går bara när man når det (genom isen bara med ett hål), och vad det ger räknas som allt matarbete (mattimme.ts)
  ger?: string; // det som bärs hem (en sak i saker.ts)
  takt?: number; // hur mycket arbetet ger jämfört med grundtakten; saknas = det platsen har kvar (resurs)
  fangst?: Record<string, number>; // maten arbetet ger innan byn sett något själv, i delar av portionerna (matFangst i mattimme.ts, steg 16.3.403); utan fältet är allt det som står i ger
  resurs?: 'samla' | 'jakt' | 'fiske'; // platsen har ett förråd som tar slut och som man minns (fynd.ts, minne.ts)
  hand?: { napp: number; hall: number }; // fiske utan redskap: samma tal som napp och hall i redskapets rad
  runda?: { r: number; leta: string; plock: string }; // rundan (steg 4.5.6.1, samlandet steg 9.2.53–9.2.57): man går från ruta till ruta inom r rutor och plockar där det finns något, en hel sak i taget. leta och plock är undertexterna (underText)
  // samlandet efter något annat än det vanliga (steg 12.1.39): tändmaterialet (task.tandmat), höet, grenarna och de vilda örterna (task.hamtar, rundMal i steg.ts), de vilda fröna (task.fron) och flintan eller stenarna (task.sok)
  // är egna handlingar med eget namn och egen undertext
  mal?: Partial<Record<'tand' | 'torrgras' | 'grenar' | 'flinta' | 'sten' | 'fron' | 'rolleka' | 'blomma' | 'mara' | 'bolmort' | 'giftsvamp', { namn: string; leta: string; plock: string; skal?: string /* skälet för den som letar (letaSkal i eld.ts, steg 16.1.95) */ }>>;
  tur?: { r: number; se: number }; // promenaden (steg 6.2.8, turSteg i steg.ts): man går i vanlig fart mellan punkter på land inom r rutor från platsen man valt, och vid en del av dem (se, 0–1) ser man sig omkring
  vandra?: { r: number; h0: number; h1: number; v: number }; // rörelse på platsen (bara det som visas, och lite slitage): radie, stilla h0–h1 sekunder, fart
  avSkog?: true; // tar ett träd av skogen: den som drar åt Värna gör det ogärna (varnaVikt i seder.ts, steg 16.3.323)
  tungt?: true; // tröttar mer än att bara vara vaken
  trott?: number; // tröttar så här många gånger så mycket som annat tungt arbete (träningen, steg 15.5.1)
  vila?: true; // man återhämtar sig
  sover?: true; // personen sover och ser eller hör inget av det som händer runt omkring (vaken nedan, steg 16.3.125)
  motFara?: true; // den som gör det avbryts inte för att gå mot en fara: kallas inte till björnjakt eller vargjakt och springer inte som bud till rövarna (motFara nedan, steg 16.3.127)
  spanar?: number; // siktfaktorn: den som gör det spanar och ser rövare och vargar på så här många gånger vaktens avstånd (ROVARE.vaktSer, VARG.vaktSer), andra på folkets (synhallAv nedan, steg 16.3.126)
  lugn?: true; // ... men sitter och gör något annat än att vila (samtal, lyssna, äta, handarbete): vilan kommer långsamt (KROPP.restLugn, steg 16.1.140)
  perMal?: number; // så många kan göra handlingen mot samma mål på en gång (upptagen i folk.ts, steg 16.3.148); saknas = 1
  nara?: true; // görs nära någon annan (samtalet, vården, lärlingen, kön, slagsmålet, sömnen i sängarna): trängseln räknas inte (npm run trangsel, steg B.21)
  hantverk?: true; // övar hantverk
  barBara?: true; // man bär bara något från en plats till en annan och gör ingen sak: ingen färdighet för fart och kvalitet (gorNagot i kunna.ts, steg 16.3.227)
  egenTid?: true; // arbetet har ett yrke men sin egen tid: färdigheten övas och räknas i sitt system (halsa.ts, odling.ts, handel.ts, strid.ts), eller finns inte (vattnet, skriften); vakten i kunna.ts
  kunna?: number; // hur mycket skickligheten betyder för farten och kvaliteten, där sakens nivå ger fel eller saknas (KUNNA i kunna.ts, steg 13.9.8; 0,05 som nivå 1, vakten för skickligheten 13.9.10)
  fardighet?: Skill; // hantverkets färdighet som arbetet övar (steg 13.9.7: smide, krukmakeri, vävning, sömnad); saknas = hantverk
  smutsar?: true; // den som gjort den har smutsiga händer (Person.smutsH) tills hen badat eller sköljt dem: slakt, fisk, latrin, toa, en död kropp (steg 16.3.104, handerEfter i halsa.ts)
  avvaktar?: true; // den som går till någon som ligger nära en fara hen vet om väntar på avstånd tills faran är borta: vården (steg 16.3.485, avvakta i halsa.ts)
  skoljer?: true; // den som ska göra den sköljer händerna vid vattnet på vägen när de är smutsiga och hen kan Rena händer: vården (steg 16.3.104, skoljForst i halsa.ts)
  tvattar?: true; // den som gjort den har rena händer efteråt (badet, steg 16.3.104)
  ovar?: Skill; // en färdighet till som övas (grilla övar matlagning, matlagning.ts); personrutan visar den som övad just nu
  social?: true; // man samtalar med dem som är nära
  tilltal?: true; // man talar till någon: den som inte har någon som hör på SAMTAL.ensamSek sekunder slutar (takten samtalen i steg.ts)
  tyst?: true; // men pratar inte under den (steg 9.2.100 och 10.2.16): ritualen, arbetet vid en station, att varna och skilja och försvaret; sömnen, jakten och bönen är inte sociala alls; sporten säger det för varje sport (SportDef.tyst)
  skamfri?: true; // skammen (straffet skam, styre.ts) byter inte ut den: måltiden och det som skyddar (värmen, skuggan, vakten, försvaret)
  dygn?: true; // avbryts när dag blir natt eller natt blir dag
  valjerOm?: true; // fången sitter bara av tiden: vill hen ut när det brinner väljer hen om (soker i brand.ts)
  stilla?: true; // står still på platsen (ingen småjustering i bilden)
  hosModern?: true; // den som gör det hjälper modern (task.ref) att föda så länge handlingen varar (hjalparen i forlossning.ts, steg 16.3.252)
  tillEld?: true; // uppgiften gäller lägerelden task.ref (den första utan ref): den som gör den är på väg till elden också medan hen hämtar det som ska dit (arendeTill i eld.ts, steg 16.3.489)
  flyttar?: true; // det den som gör handlingen bär är högar som flyttas till förrådet eller inom det: de räknas som på väg in (pavagHos i val.ts, steg 16.3.578)
  behaller?: 'borda' | 'ting'; // det den som gör handlingen bär behåller hen när den är klar, i stället för att bära hem det (barHem i lager.ts, steg 16.3.137): 'borda' allt hen bär (elden: veden bärs till elden), 'ting' det som följde med i bördan (resan: vagnen följer sällskapet)
  foljer?: { fas: 'go' | 'back'; djur?: true }; // under fasen fas går man till personen task.ref, och målet följer hen om hen flyttat sig (vardMal i halsa.ts, steg 15.1.20 och 16.3.161): bytet och vården på väg dit, vattnet på väg tillbaka; djur: till tamdjuret task.ref (vallaTill i hage.ts, steg 16.3.116). Inte på en sträcka till något annat först (task.site), och inte när vattnet bärs till ett fält eller en vattenho (task.falt, task.ho)
  vapen?: true; // har sitt vapen i handen hela tiden (vakt.ts: taVapen; agande.ts: tidyTools)
  bar?: true; // tinget task.ref bärs i handen medan den görs, också när det inte är ens eget (krukan till elden eller rummet, steg 16.3.211; agande.ts: tidyTools)
  framme?: true; // arbetstiden räknas från att man kommit fram (startsOnArrival i paborjat.ts), så att vägen dit inte äter av den
  // var den görs (val.ts): runt elden, vid kolhögen, sovplats, var som helst i byn (lek), ute på marken (skog är förvalt) eller vid
  // stationen där handlingen görs (stationer.ts; runt elden så länge byn inte har någon)
  // eller vid ett bord (en ledig plats, steg 2.2.15; vid elden om det inte finns någon)
  // eller i skuggan under ett träd eller i ett hus nära den som är för varm (steg 2.3.13)
  plats?: 'elden' | 'kol' | 'sang' | 'lek' | 'ang' | 'strand' | 'avsides' | 'skog' | 'vildmark' | 'station' | 'bord' | 'skugga' | 'hard'; // hard: vid en härd som har tillbehöret med (steg 10.2.87)
  med?: string; // tillbehöret i härden arbetet görs vid (plats hard)
  radie?: number; // avstånd från elden, för plats 'elden'
  hotNamn?: string; // namnet när uppgiften har ett hot (Task.hot): {hot} blir hotets namn i LARMHOT (roller.ts), som "Väntar på rövarna med vapen" (steg 16.3.128)
  fortsatter?: readonly Larmslag[]; // larmen som inte avbryter handlingen (brand.ts, tornado.ts, varg.ts, och ropet på hjälp i halsa.ts: den som har något mer brådskande för sig eller själv är i fara)
  iStriden?: 'strid'; // med en strid som ref (kartstrid.ts) hålls handlingen i striden: samma larm avbryter den som den här handlingen (hjälparen, och den som ligger kvar; steg 16.3.560)
  nodFri?: true; // nöden (toa) avbryter den inte (steg.ts)
  varjeSlag?: true; // räknas varje slag fast man står på sin plats: striden, elden och den som brinner, vården, samtalet och jägaren som smyger (steg.ts: vantar)
  vidKropp?: true; // görs vid kroppen task.ref och slutar när någon tar upp den (kroppUpp i grav.ts, steg 16.3.476)
  framfor?: true; // görs från en grannruta, framför rutan (stubben, graven, dörren, bygget; steg.ts: malFor)
  gast?: readonly import('./gast').GastSort[]; // en gästs egen handling (steg 9.2.113, gastvardag.ts): bara de sorterna gör den, aldrig byborna
}
export type Larmslag = 'brand' | 'tornado' | 'varg' | 'rop';
// avbryter larmet om en eldsvåda, en tornado, vargar eller ett rop på hjälp handlingen? (kodgenomgången 3.10.25: tre listor med namn blev en
// egenskap i registret)
// Den som har en handling i en strid (iStriden, med striden som ref) är kvar i striden, som den som slåss
export function larmAvbryter(t: { act: string; ref?: number }, larm: Larmslag) {
  const rad = (ACTS as Record<string, ActDef>)[t.act], d = rad?.iStriden && t.ref !== undefined ? (ACTS as Record<string, ActDef>)[rad.iStriden] : rad;
  return !d?.fortsatter?.includes(larm);
}

// hudarna som garvas vid garvningsställningen (steg 13.2.1): vad huden heter i texterna och hur många hela läderbitar den ger, efter
// storleken. Harens skinn garvas av raden garva, de andra av garva_<hud>, i den ordning raderna står i ACTS och TILLVERKA
export const GARVHUD = { skinn: { namn: 'ett harskinn', lader: 1 }, vitskinn: { namn: 'ett vitt harskinn', lader: 1 }, farskinn: { namn: 'ett fårskinn', lader: 1 }, getskinn: { namn: 'ett getskinn', lader: 1 }, svinskinn: { namn: 'ett svinskinn', lader: 1 }, radjursskinn: { namn: 'ett rådjursskinn', lader: 1 }, vargskinn: { namn: 'ett vargskinn', lader: 2 }, bjornskinn: { namn: 'ett björnskinn', lader: 2 }, kohud: { namn: 'en kohud', lader: 3 } } as const;
export const garvAct = (hud: keyof typeof GARVHUD) => (hud === 'skinn' ? 'garva' : `garva_${hud}`) as 'garva' | `garva_${Exclude<keyof typeof GARVHUD, 'skinn'>}`;
export const GARVA_ACTS = (Object.keys(GARVHUD) as (keyof typeof GARVHUD)[]).map(garvAct);
function garvas() {
  return Object.fromEntries((Object.keys(GARVHUD) as (keyof typeof GARVHUD)[]).filter(h => h !== 'skinn').map(h => [garvAct(h), { namn: 'Garvar ' + GARVHUD[h].namn, slag: 'hantverk' as const, hantverk: true as const, yrke: 'Garvare', fardighet: 'somnad' as const, verb: 'garvar', plats: 'station' as const }])) as Record<`garva_${Exclude<keyof typeof GARVHUD, 'skinn'>}`, ActDef>;
}
// varje rad i SALTAS (recept.ts) saltas av sin egen handling, salta_<råvaran> (steg 9.6.19, 10.3.14 och 16.3.146)
function saltas() {
  return Object.fromEntries(saltRader().map(r => ['salta_' + r.ra, { namn: 'Saltar in ' + r.namn, slag: 'hantverk' as const, hantverk: true as const, verb: 'saltar', plats: 'elden' as const }])) as Record<`salta_${SaltRa}`, ActDef>;
}
const DEF = {
  samla: { syn: true, namn: 'Samlar bär och rötter', yrke: 'Samlare', slag: 'samla', redskap: { korg: { namn: 'Samlar bär och rötter med korg', tar: 'Tar en korg.', ger: 1.9, haller: 32 }, benspade: { namn: 'Gräver rötter med spaden', tar: 'Tar benspaden.', rotter: 2, haller: 40 } }, slits: { enhet: 'bär och rötter', per: 'ger' }, arbete: 'samla', behov: 'mat', tand: true, bas: 0.4, sasong: [0.4, 1.0, 1.25, 1.4], egenskap: 'uthallighet', ger: 'bar', fangst: { rotter: 0.8, bar: 0.14, svamp: 0.06 }, resurs: 'samla', fart: 100, runda: { r: 3, leta: 'letar efter bär', plock: 'plockar bär' }, mal: { tand: { namn: 'Samlar tändmaterial', leta: 'letar efter hö och kvistar', plock: 'plockar hö och kvistar' }, torrgras: { namn: 'Samlar hö', leta: 'letar efter hö', plock: 'plockar hö' }, grenar: { namn: 'Samlar grenar', leta: 'letar efter grenar', plock: 'plockar grenar' }, flinta: { namn: 'Letar efter flinta', leta: 'letar efter flinta', plock: 'letar bland stenarna', skal: 'Byn behöver flinta' }, sten: { namn: 'Letar efter stenar', leta: 'letar efter stenar', plock: 'letar bland stenarna', skal: 'Byn behöver stenar' }, fron: { namn: 'Plockar vilda frön', leta: 'letar efter vilda grödor', plock: 'plockar frön' }, rolleka: { namn: 'Plockar rölleka', leta: 'letar efter rölleka', plock: 'plockar rölleka' }, blomma: { namn: 'Plockar blommor', leta: 'letar efter blommor', plock: 'plockar blommor' }, mara: { namn: 'Plockar måra', leta: 'letar efter måra', plock: 'plockar måra' }, bolmort: { namn: 'Plockar bolmört', leta: 'letar efter bolmört', plock: 'plockar bolmört' }, giftsvamp: { namn: 'Plockar giftsvamp', leta: 'letar efter giftsvamp', plock: 'plockar giftsvamp' } }, tungt: true, dygn: true, plats: 'ang' },
  jakt: { vaksam: true, syn: true, varjeSlag: true, namn: 'Jagar', yrke: 'Jägare', redskap: { bage: { namn: 'Jagar med pilbåge', tar: 'Tar pilbågen och pilarna.', ger: 2.5, haller: 80 }, jarnspjut: { namn: 'Jagar med spjut', tar: 'Tar ett järnspjut.', ger: 2.5, haller: 80 }, flintspjut: { namn: 'Jagar med spjut', tar: 'Tar ett flintspjut.', ger: 2.5, haller: 20 }, fiskespjut: { namn: 'Jagar med spjut', tar: 'Tar ett träspjut.', ger: 2.5, haller: 5 }, slunga: { namn: 'Jagar med slunga', tar: 'Tar slungan och stenar.', ger: 2, haller: 80 } }, slits: { enhet: 'harar', per: 'gang' }, slag: 'jaga', arbete: 'jakt', behov: 'mat', bas: 0.35, sasong: [0.7, 0.9, 1.0, 1.15], egenskap: 'mod', ger: 'vilt', takt: 0, resurs: 'jakt', vandra: { r: 3, h0: 3, h1: 10, v: 0.7 }, tungt: true, dygn: true, plats: 'ang' },
  fiske: { syn: true, namn: 'Fiskar med händerna', yrke: 'Fiskare', slag: 'fiska', hand: { napp: 0.06, hall: 0.15 }, redskap: { nat: { namn: 'Fiskar med nät', tar: 'Tar nätet.', don: 'nat', napp: 0.3, hall: 0.85, haller: 400 }, metspo: { namn: 'Metar', tar: 'Tar ett metspö och gräver fram mask.', don: 'metspo', bete: true, napp: 0.17, hall: 0.65, haller: 200 }, jarnspjut: { namn: 'Fiskar med spjut', tar: 'Tar ett järnspjut.', don: 'spjut', napp: 0.13, hall: 0.5, haller: 960 }, flintspjut: { namn: 'Fiskar med spjut', tar: 'Tar ett flintspjut.', don: 'spjut', napp: 0.13, hall: 0.5, haller: 240 }, fiskespjut: { namn: 'Fiskar med spjut', tar: 'Tar ett träspjut.', don: 'spjut', napp: 0.13, hall: 0.5, haller: 60 } }, slits: { enhet: 'fiskeförsök', per: 'gang' }, arbete: 'fiske', behov: 'mat', vid: 'vatten', bas: 0.4, sasong: [0.45, 1.0, 1.1, 1.0], egenskap: 'uthallighet', ger: 'abborre', takt: 0, resurs: 'fiske', tungt: true, dygn: true, plats: 'strand' },
  ved: { rorelse: 'plocka', namn: 'Samlar grenar', yrke: 'Trähuggare', slag: 'tra', arbete: 'ved', behov: 'ved', bas: 1.3, sasong: [0.9, 1, 1, 1], egenskap: 'styrka', ger: 'grenar', takt: 60, vandra: { r: 2, h0: 3, h1: 10, v: 0.6 }, runda: { r: 3, leta: 'letar efter grenar', plock: 'plockar grenar' }, tungt: true, dygn: true, plats: 'skog' },
  leka: { namn: 'Leker', nara: true, slag: 'leka', vandra: { r: 2, h0: 2, h1: 6, v: 1.3 }, social: true, dygn: true, plats: 'lek' },
  // sporten (steg 4.3.1, sport.ts): på en plats i byn under fritiden; task.tool är sporten och task.ref matchens start
  // verktyg: namnen per sport står i SPORTER (sport.ts)
  sport: { namn: 'Spelar', nara: true, verktyg: {} as Record<string, string>, slag: 'leka', vandra: { r: 2, h0: 2, h1: 6, v: 1.3 }, social: true, dygn: true, plats: 'lek' },
  // publiken (steg 10.7.16, sport.ts): står i en ring runt matchen och hejar; task.tool är sporten och task.ref matchens start
  titta: { namn: 'Tittar på matchen', verktyg: {} as Record<string, string>, slag: 'prata', vila: true, lugn: true, social: true, dygn: true, stilla: true, plats: 'lek' },
  vila: { namn: 'Vilar', sitta: true, liggAnnars: true, yrke: 'Dagdrivare', slag: 'vila', vila: true, dygn: true, plats: 'sang', iStriden: 'strid' }, // iStriden: den som svimmat i striden och vaknat ligger kvar (steg B.12)
  samtal: { namn: 'Samtalar', nara: true, sitta: true, slag: 'prata', vila: true, lugn: true, social: true, tilltal: true, dygn: true, plats: 'elden', varjeSlag: true },
  ata: { namn: 'Äter vid förrådet', tecken: '🍽️', vila: true, lugn: true, dygn: true, stilla: true }, // den hungrige går till maten (steg 11.1.77)
  maltid: { namn: 'Äter vid bordet', nara: true, sitta: true, tecken: '🍽️', vila: true, lugn: true, social: true, skamfri: true, dygn: true, stilla: true, plats: 'bord' }, // steg 2.2.15
  // framträdandena (steg 4.3.2, framtradande.ts): på kvällen vid elden; task.tool är formen och task.ref när det började
  upptrada: { namn: 'Uppträder', yrke: 'Skald', nara: true, verktyg: { kvade: 'Kväder', tal: 'Håller tal', forelasning: 'Föreläser', teater: 'Spelar teater', sang: 'Sjunger', musik: 'Spelar musik' }, slag: 'prata', dygn: true, stilla: true, plats: 'elden' },
  besok: { namn: 'Hälsar på', nara: true, sitta: true, slag: 'prata', vila: true, lugn: true, social: true, tilltal: true, dygn: true, varjeSlag: true }, // hos en vän som är vaken i sitt hus på natten (steg 16.1.141, samtal.ts)
  lyssna: { namn: 'Lyssnar', nara: true, sitta: true, tecken: '👂', vila: true, lugn: true, dygn: true, stilla: true, plats: 'elden' },
  beratta: { namn: 'Berättar', nara: true, sitta: true, yrke: 'Berättare', slag: 'prata', social: true, tilltal: true, dygn: true, plats: 'elden' },
  hantverk: { namn: 'Gör handarbete', yrke: 'Hantverkare', slag: 'hantverk', verktyg: { rep: 'Tvinnar rep' }, vila: true, lugn: true, hantverk: true, kunna: 0.05, social: true, dygn: true, stilla: true, plats: 'elden' },
  vakt: { vaksam: true, spanar: 1, motFara: true, ute: true, namn: 'Håller vakt', ansikte: 'lugn', yrke: ['Väktare', 'Soldat'], tecken: '👁️', ikon: 'a_vakt', social: true, skamfri: true, dygn: true, stilla: true, vapen: true, plats: 'elden', radie: 2.6, fortsatter: ['varg'] as const },
  // när vargar är nära (steg 3.7.15, varg.ts): de svaga gömmer sig i huset, de modiga väntar med vapen vid elden
  // nöden avbryter inte den som gömmer sig eller väntar med vapen (nodFri): faran väljer ändå samma sak igen, och förut valde den som behövde gå på toa om sin uppgift i varje slag så länge vargarna var nära
  gomma: { vaksam: true, namn: 'Gömmer sig', hotNamn: 'Gömmer sig för {hot}', ansikte: 'radd', tecken: '🫣', dygn: true, stilla: true, plats: 'sang', nodFri: true, fortsatter: ['varg', 'rop'] as const },
  // försvaret vid larmet (steg 16.3.128): en handling mot alla hot. Hotet står i uppgiftens fält hot och ger texten; platsen står i
  // uppgiften (rovarSkydd i rovare.ts: vid förrådet dit rövarna är på väg), annars vid elden (vargarna, vargSkydd i varg.ts)
  forsvar: { vaksam: true, namn: 'Väntar med vapen', yrke: 'Kämpe', hotNamn: 'Väntar på {hot} med vapen', ansikte: 'arg', tecken: '🛡️', social: true, tyst: true, skamfri: true, dygn: true, stilla: true, vapen: true, plats: 'elden', radie: 2.2, nodFri: true, fortsatter: ['varg', 'rop'] as const, varjeSlag: true },
  larmbud: { vaksam: true, motFara: true, namn: 'Hämtar folk', tecken: '🏃', social: true, skamfri: true, dygn: true, fortsatter: ['varg', 'rop'] as const }, // budbäraren (steg 9.2.117)
  larmhjalp: { vaksam: true, namn: 'Håller sig bakom kämparna', ansikte: 'arg', tecken: '🤲', social: true, skamfri: true, dygn: true, stilla: true, nodFri: true, fortsatter: ['varg', 'rop'] as const, iStriden: 'strid' }, // steg 9.2.116
  sova: { namn: 'Sover', sover: true, nara: true, slag: 'vila', under: { go: 'går och lägger sig' }, vila: true, stilla: true, plats: 'sang' },
  elda: { namn: 'Lägger ved på elden', yrke: 'Eldvaktare', slag: 'elda', under: { go: 'hämtar ved', back: 'bär ved till elden' }, ger: 'ved', behaller: 'borda', tillEld: true },
  tanda: { rorelse: 'pyssla', namn: 'Försöker tända elden', yrke: 'Eldvaktare', slag: 'elda', varjeSlag: true, tillEld: true },
  flyttaeld: { namn: 'Flyttar elden', yrke: 'Eldvaktare', slag: 'elda', tungt: true }, // steg 2.10.4: släcker elden och bär stenarna till en ny eldplats (eldflytt.ts)
  varma: { namn: 'Värmer sig vid elden', tecken: '♨️', vila: true, lugn: true, social: true, skamfri: true, plats: 'elden' },
  svalka: { namn: 'Svalkar sig', tecken: '🌳', vila: true, lugn: true, social: true, skamfri: true, dygn: true, stilla: true, plats: 'skugga' }, // steg 2.3.13
  toa: { smutsar: true, namn: 'Går avsides', tecken: '{sym_toa}', ikon: 'a_toa', verb: 'har gått avsides', plats: 'avsides', nodFri: true },
  dricka: { namn: 'Dricker vid vattnet', tecken: '🥤' },
  dryck: { namn: 'Dricker', tecken: '🥤', stilla: true },
  rusa: { namn: 'Tar ett rusmedel', tecken: '😵', stilla: true }, // giftsvampen eller bolmörtsdrycken på kvällen (steg 15.6.3, syner.ts) // mjölk, saft, kokt vatten, te, vin eller öl hemma (steg 10.2.34) // steg 2.4.1: platsen väljs i torst.ts
  ata_sno: { namn: 'Äter snö', tecken: '🧊', stilla: true }, // den törstige när inget bättre finns nära (steg 9.6.18, torst.ts)
  smalta: { namn: 'Smälter snö vid elden och dricker', tecken: '🫗', plats: 'elden', bar: true, under: { go: 'går till krukan', do: 'smälter snö', back: 'bär krukan med snö till elden' } }, // i istiden, när sjön är frusen: krukan fylls där den står och bärs till elden (vatskor.ts, steg 16.3.211)
  // vården (steg 2.5.2, halsa.ts): platsen är den skadade, och den som inte kan gå bärs hem eller får vatten där hen ligger
  varda: { namn: 'Vårdar', egenTid: true, yrke: 'Läkekunnig', avvaktar: true, skoljer: true, foljer: { fas: 'go' }, nara: true, tecken: '🩹', under: { back: 'bär den skadade' }, stilla: true, framme: true, fortsatter: ['brand', 'tornado', 'varg', 'rop'] as const, varjeSlag: true },
  // tron och graven (system 8.5, kult.ts och kvarlevor.ts)
  be: { namn: 'Ber', tecken: '✨', ikon: 'a_be', framme: true, stilla: true, skamfri: true },
  gravbesok: { namn: 'Står vid graven', tecken: '✨', ikon: 'a_be', framme: true, stilla: true, skamfri: true }, // besöket vid graven (steg 10.4.8)
  hosDod: { namn: 'Är hos den döda', tecken: '✨', ikon: 'a_be', under: { go: 'går till den döda' }, framme: true, stilla: true, skamfri: true, vidKropp: true, framfor: true }, // den som fått beskedet (steg 16.3.476, dodVal i liv.ts)
  ritual: { namn: 'Är med på en ritual', tecken: '✨', ikon: 'a_be', stilla: true, social: true, tyst: true, dygn: true },
  begrava: { smutsar: true, namn: 'Går för att ta hand om en död', tecken: '✨', ikon: 'a_be', framme: true, stilla: true },
  skriva: { rorelse: 'pyssla', namn: 'Skriver', egenTid: true, yrke: 'Skrivare', tecken: '📜', ikon: 'pergament', framme: true, stilla: true }, // ett blad på fritiden (steg 10.6.5, skrift.ts)
  lasa: { namn: 'Läser', tecken: '📜', ikon: 'blad', framme: true, stilla: true }, // ett skrivet blad där det ligger
  runsten: { namn: 'Reser en sten', yrke: 'Skrivare', egenTid: true, slag: 'bygga', framme: true, stilla: true }, // steg 10.6.1 (skrift.ts)
  gravvard: { namn: 'Gör vården på en grav', slag: 'bygga', framme: true, stilla: true }, // steg 10.4.2
  grava: { rorelse: 'grava', namn: 'Gräver en grav', slag: 'bygga', tungt: true, framme: true, stilla: true, redskap: { benspade: { tar: 'Tar benspaden.', haller: 40 } }, slits: { enhet: 'gravar', per: 'gang' }, framfor: true },
  foder: { namn: 'Föder barn', nara: true, tecken: '🧒', ikon: 'foder', stilla: true, nodFri: true, fortsatter: ['brand', 'tornado', 'varg', 'rop'] as const }, // steg 9.5.29
  forlossa: { namn: 'Hjälper till vid en förlossning', nara: true, tecken: '🩹', stilla: true, hosModern: true }, // steg 9.5.29
  barmat: { namn: 'Bär mat till någon', tecken: '🍽️', foljer: { fas: 'back' }, under: { go: 'hämtar mat', back: 'bär mat' }, framme: true }, // steg 11.12.2 (fangelse.ts)
  fangen: { namn: 'Sitter i fängelset', valjerOm: true, nara: true, tecken: '🚪', ikon: 'fangelse', stilla: true, dygn: true, social: true, fortsatter: ['brand', 'tornado', 'varg', 'rop'] as const }, // pratar genom dörren (steg 11.12.4), och kan varken fly från ett djur eller gå till den som ropar; elden vill hen ut från
  // träningen (steg 15.5.1, trana.ts): vid dockan eller bågmålet (task.ref), med pilbågen vid bågmålet. Färdigheten räknas när passet är slut (tranaRakna), inte av workStep
  trana: { namn: 'Tränar strid', yrke: 'Soldat', tecken: '⚔️', ovar: 'narstrid', stilla: true, tungt: true, trott: 1.5, vapen: true, framme: true, verb: 'tränar', plats: 'station', redskap: { bage: { namn: 'Skjuter mot bågmålet', tar: 'Tar pilbågen.' } } },
  fangvakt: { namn: 'Vaktar fängelset', yrke: 'Väktare', tecken: '👁️', ikon: 'fangelse', stilla: true, vapen: true, dygn: true }, // steg 11.12.5 (fangelse.ts)
  stoppa: { namn: 'Går för att stoppa fången', tecken: '🚪', ikon: 'fangelse', framme: true }, // steg 11.12.5: larmet rymning
  besokFange: { namn: 'Pratar med fången genom dörren', nara: true, tecken: '🚪', ikon: 'fangelse', framme: true, stilla: true, social: true }, // steg 11.12.4 (fangelse.ts) // steg 11.12.1 (fangelse.ts)
  rymma: { namn: 'Slår sönder fängelsets dörr', tecken: '🚪', ikon: 'fangelse', framme: true, fortsatter: ['brand', 'tornado', 'varg', 'rop'] as const }, // steg 11.12.1: trädörrens 20 minuter
  medvetslos: { namn: 'Ligger medvetslös', sover: true, nara: true, tecken: '✨', stilla: true, fortsatter: ['brand', 'tornado', 'varg', 'rop'] as const, nodFri: true },
  iselen: { namn: 'Bärs i bärselen', nara: true, tecken: '🫂', stilla: true, vila: true, fortsatter: ['brand', 'tornado', 'varg', 'rop'] as const, nodFri: true }, // spädbarnet hos modern (steg 13.2.3, barsele.ts)
  buren: { namn: 'Bärs hem', nara: true, tecken: '🫂', stilla: true, fortsatter: ['brand', 'tornado', 'varg', 'rop'] as const, nodFri: true },
  // vattensäcken (steg 2.10.1, torst.ts): fylls vid vattnet och bärs till den som inte kan gå. Den slits en gång per tur
  vatten: { namn: 'Hämtar vatten', yrke: 'Vattenbärare', egenTid: true, tecken: '🫗', foljer: { fas: 'back' }, under: { go: 'fyller vattensäcken', back: 'bär vatten' }, redskap: { vattensack: { tar: 'Tar vattensäcken.', haller: 150, kravs: true }, lerkruka_mellan: { tar: 'Tar en lerkruka.', haller: 150 } }, slits: { enhet: 'turer med vatten', per: 'gang' }, framme: true }, // eller i en mellanstor lerkruka (steg 9.4.12)
  kol: { namn: 'Hämtar kol ur den slocknade elden', tecken: '⚫', plats: 'kol' },
  falla: { namn: 'Fäller ett träd med yxa', vidRutan: true, yrke: 'Trähuggare', slag: 'tra', redskap: { jarnyxa: { haller: 400, kravs: true, fart: 3 }, yxa: { haller: 85, kravs: true } }, slits: { enhet: 'träd', per: 'gang' }, arbete: 'ved', vanaMal: 'ved', takt: 0, avSkog: true, tungt: true, framme: true },
  hugga: { namn: 'Hugger ved av ett fällt träd', vidRutan: true, yrke: 'Trähuggare', slag: 'tra', redskap: { jarnyxa: { haller: 400, kravs: true, ger: 3 }, yxa: { haller: 85, kravs: true } }, slits: { enhet: 'träd' }, arbete: 'ved', vanaMal: 'ved', ger: 'ved', takt: 20, tungt: true },
  // virket (steg 4.5.5.2): kluvna stockar ur en fälld stam, till stationerna och möblerna. Ett projekt (projekt.ts)
  klyva: { namn: 'Klyver virke ur ett fällt träd', vidRutan: true, yrke: 'Trähuggare', slag: 'tra', redskap: { jarnyxa: { haller: 400, kravs: true, ger: 3 }, yxa: { haller: 85, kravs: true } }, slits: { enhet: 'träd' }, arbete: 'ved', ger: 'virke', takt: 5, tungt: true },
  yxa: { rorelse: 'flinta', namn: 'Gör en yxa av en pinne och flinta', slag: 'hantverk', hantverk: true, plats: 'station' },
  spjut: { rorelse: 'flinta', namn: 'Täljer ett spjut', yrke: 'Spjutmakare', verktyg: { flintspjut: 'Gör ett flintspjut' }, slag: 'hantverk', hantverk: true, verb: 'täljer', plats: 'station' },
  nat: { namn: 'Knyter ett nät', yrke: 'Korgmakare', slag: 'hantverk', hantverk: true, plats: 'station' }, // bara vid slöjdbänken (steg 9.6.16)
  metspo: { namn: 'Gör ett metspö', yrke: 'Snickare', slag: 'hantverk', hantverk: true, plats: 'station' },
  kniv: { rorelse: 'flinta', namn: 'Gör en flintkniv', slag: 'hantverk', hantverk: true, plats: 'station' },
  slakta: { rorelse: 'slakta', smutsar: true, namn: 'Slaktar vilt med kniven', yrke: 'Slaktare', ikon: 'a_kniv', slag: 'hantverk', redskap: { jarnkniv: { haller: 1000, kravs: true, fart: 3, kvalitet: 1.5 }, kniv: { haller: 250, kravs: true } }, slits: { enhet: 'djur', per: 'gang' }, hantverk: true, social: true, tyst: true, stilla: true, framme: true, verb: 'slaktar', plats: 'station' },
  promenad: { namn: 'Tar en promenad', tecken: '🚶', tur: { r: 10, se: 0.35 }, dygn: true },
  bada: { tvattar: true, namn: 'Badar i sjön', tecken: '🏊', dygn: true },
  bara: { namn: 'Bär in saker till lagret', slag: 'bara', flyttar: true },
  strand: { namn: 'Sitter vid stranden och ser ut över vattnet', tecken: '🌊', dygn: true },
  hugga_sten: { rorelse: 'flinta', namn: 'Hugger sten', yrke: 'Stenhuggare', slag: 'hantverk', hantverk: true, verb: 'hugger', plats: 'station' }, // vid stenhuggarplatsen (steg 7.5.1)
  klyva_plank: { rorelse: 'hugga', namn: 'Klyver plankor', yrke: 'Snickare', slag: 'hantverk', hantverk: true, verb: 'klyver', plats: 'station', redskap: { sag: { haller: 300, fart: 3 } } }, // vid klyvplatsen; sågen som ligger där gör en planka på en tredjedel av tiden (steg 12.5.1)
  koka_vatten: { namn: 'Kokar vatten', slag: 'hantverk', hantverk: true, verb: 'kokar', plats: 'station' }, // i en lerkruka vid elden eller i örtköket (steg 9.5.25)
  ...saltas(), // fisken (steg 9.6.19) och varje köttslag (steg 10.3.14) saltas för sig, en rad i SALTAS var (steg 16.3.146)
  krossa_saft: { namn: 'Gör saft', slag: 'hantverk', hantverk: true, verb: 'krossar bär', plats: 'elden' }, // bär till saft i en lerkruka (steg 9.6.9)
  syra_kal: { namn: 'Syrar kål', slag: 'hantverk', hantverk: true, verb: 'syrar kål', plats: 'elden' }, syra_fisk: { namn: 'Syrar fisk', slag: 'hantverk', hantverk: true, verb: 'syrar fisk', plats: 'elden' }, // kål eller fisk med salt i en stor lerkruka (steg 13.6.2, TILLVERKA)
  koka_buljong: { namn: 'Kokar buljong', yrke: 'Kock', slag: 'hantverk', hantverk: true, verb: 'kokar buljong', plats: 'elden' }, // ben och svamp eller kål sjuder i en lerkruka (steg 10.7.24)
  farga: { namn: 'Färgar', slag: 'hantverk', hantverk: true, verb: 'färgar', plats: 'station', stilla: true }, // ett plagg i ett färgbad vid örtköket (farg.ts, steg 13.3.2)
  mala: { namn: 'Målar', slag: 'hantverk', hantverk: true, kunna: 0.05, verb: 'målar', stilla: true }, // väggarna i rummen (malning.ts, steg 16.3.18)
  tjara: { namn: 'Tjärar', slag: 'hantverk', hantverk: true, kunna: 0.05, verb: 'tjärar', stilla: true }, // trä som står ute (tjara.ts, steg 13.5.1)
  koka_te: { namn: 'Kokar örtte', slag: 'hantverk', hantverk: true, verb: 'kokar', plats: 'station' }, // vid örtköket, annars vid elden (steg 9.5.8)
  koka_salva: { namn: 'Kokar salva', slag: 'hantverk', hantverk: true, verb: 'kokar', plats: 'station' }, // vid örtköket (steg 7.6)
  koka_tjara: { namn: 'Kokar tjära', slag: 'hantverk', hantverk: true, verb: 'kokar', plats: 'station' },
  blanda_farg: { namn: 'Blandar färg', slag: 'hantverk', hantverk: true, verb: 'blandar', plats: 'station' }, // målarfärgen (steg 16.3.17)
  koka_bolmort: { namn: 'Kokar bolmört', slag: 'hantverk', hantverk: true, verb: 'kokar', plats: 'station' }, // steg 15.6.2
  koka_lim: { namn: 'Kokar benlim', slag: 'hantverk', hantverk: true, verb: 'kokar', plats: 'station' },
  koka_tval: { namn: 'Kokar tvål', slag: 'hantverk', hantverk: true, verb: 'kokar', plats: 'station' },
  gora_pergament: { namn: 'Gör pergament', yrke: 'Skrivare', slag: 'hantverk', hantverk: true, verb: 'skrapar', plats: 'station' }, // vid garvningsställningen (steg 10.6.4)
  riva_black: { namn: 'Gör bläck', yrke: 'Skrivare', slag: 'hantverk', hantverk: true, verb: 'gnider', plats: 'elden' }, // sot och vatten i en liten lerkruka
  garva: { namn: 'Garvar ett harskinn', yrke: 'Garvare', slag: 'hantverk', hantverk: true, fardighet: 'somnad', verb: 'garvar', plats: 'station' }, // vid garvningsställningen (steg 7.7.6)
  ...garvas(), // varje hud garvas för sig (steg 13.2.1)
  spinna: { namn: 'Spinner lintråd', yrke: 'Vävare', slag: 'hantverk', hantverk: true, fardighet: 'vavning', verb: 'spinner', plats: 'elden', redskap: { slanda: { tar: 'Tar sländan.', haller: 60 } }, slits: { enhet: 'tråd', per: 'gang' } }, // med sländan, var som helst (steg 7.7.8)
  vava: { namn: 'Väver lintyg', yrke: 'Vävare', slag: 'hantverk', hantverk: true, fardighet: 'vavning', verb: 'väver', plats: 'station' }, // vid vävstolen (steg 7.7.9)
  spinna_ull: { namn: 'Spinner ulltråd', yrke: 'Vävare', slag: 'hantverk', hantverk: true, fardighet: 'vavning', verb: 'spinner', plats: 'elden', redskap: { slanda: { tar: 'Tar sländan.', haller: 60 } }, slits: { enhet: 'tråd', per: 'gang' } }, // ullen (steg 9.8.14)
  vava_ull: { namn: 'Väver ylletyg', yrke: 'Vävare', slag: 'hantverk', hantverk: true, fardighet: 'vavning', verb: 'väver', plats: 'station' },
  sy_ridsadel: { namn: 'Syr en ridsadel', slag: 'hantverk', hantverk: true, fardighet: 'somnad', stilla: true, verb: 'syr', plats: 'station' }, // vid slöjdbänken (steg 11.11.4)
  sy_packsadel: { namn: 'Syr en packsadel', slag: 'hantverk', hantverk: true, fardighet: 'somnad', stilla: true, verb: 'syr', plats: 'station' }, // vid slöjdbänken (steg 11.11.3)
  baner: { namn: 'Väver ett baner', slag: 'hantverk', hantverk: true, fardighet: 'vavning', verb: 'väver', plats: 'station' }, // vid vävstolen (steg 15.5.12, baner.ts)
  sy_talt: { namn: 'Syr ett tält', slag: 'hantverk', hantverk: true, fardighet: 'somnad', stilla: true, verb: 'syr', plats: 'station' }, // vid slöjdbänken (steg 11.11.1)
  gor_leksak: { namn: 'Täljer en leksak', yrke: 'Snickare', slag: 'hantverk', hantverk: true, verb: 'täljer', plats: 'station' }, // steg 7.5.4; vid snickarbänken om byn har en (steg 9.4.5), annars vid elden
  snara: { namn: 'Gör en snara', slag: 'hantverk', hantverk: true, verb: 'gör', plats: 'station' }, // vid fångstbänken (steg 7.5.10)
  bur: { namn: 'Gör en bur', slag: 'hantverk', hantverk: true, verb: 'gör', plats: 'station' }, // vid fångstbänken (steg 10.10.13)
  grop: { rorelse: 'grava', namn: 'Gräver en fångstgrop', fardighet: 'jakt', kunna: 0.5, slag: 'bygga', verb: 'gräver', redskap: { benspade: { tar: 'Tar benspaden.', haller: 40, kravs: true } }, slits: { enhet: 'gropar', per: 'gang' }, tungt: true, framme: true, stilla: true }, // på plats i skogen, där viltet går (steg 7.5.11 och 10.2.84)
  byxor: { namn: 'Syr byxor', yrke: 'Skinnsömmare', slag: 'hantverk', hantverk: true, fardighet: 'somnad', stilla: true, verb: 'syr', plats: 'station' }, // steg 7.7
  mossa: { namn: 'Syr en mössa', yrke: 'Skinnsömmare', slag: 'hantverk', hantverk: true, fardighet: 'somnad', stilla: true, verb: 'syr', plats: 'station' },
  snoskor: { namn: 'Gör snöskor', yrke: 'Skinnsömmare', slag: 'hantverk', hantverk: true, stilla: true, verb: 'gör', plats: 'station' },
  prastdrakt: { namn: 'Syr prästens dräkt', slag: 'hantverk', hantverk: true, fardighet: 'somnad', stilla: true, verb: 'syr', plats: 'station' }, tecken: { namn: 'Gör ett trons tecken', slag: 'hantverk', hantverk: true, stilla: true, verb: 'gör', plats: 'station' }, mask: { namn: 'Gör schamanens mask', slag: 'hantverk', hantverk: true, stilla: true, verb: 'gör', plats: 'station' },
  koka_rokelse: { namn: 'Kokar rökelse', slag: 'hantverk', hantverk: true, verb: 'kokar', plats: 'station' }, koka_olja: { namn: 'Kokar brännolja', slag: 'hantverk', hantverk: true, verb: 'kokar', plats: 'station' }, // steg 8.5.16
  rustning: { namn: 'Syr en läderrustning', slag: 'hantverk', hantverk: true, fardighet: 'somnad', stilla: true, verb: 'syr', plats: 'station' }, hjalm: { namn: 'Syr en läderhjälm', slag: 'hantverk', hantverk: true, stilla: true, verb: 'syr', plats: 'station' },
  skold: { namn: 'Gör en sköld', yrke: 'Snickare', slag: 'hantverk', hantverk: true, plats: 'station' }, bage: { namn: 'Gör en pilbåge', yrke: 'Snickare', slag: 'hantverk', hantverk: true, plats: 'station' }, slunga: { namn: 'Gör en slunga', slag: 'hantverk', hantverk: true, plats: 'station' }, horn: { namn: 'Gör ett horn', slag: 'hantverk', hantverk: true, plats: 'station' }, dryckeshorn: { namn: 'Gör ett dryckeshorn', slag: 'hantverk', hantverk: true, plats: 'station' },
  gor_pilar: { namn: 'Gör pilar', yrke: 'Snickare', slag: 'hantverk', hantverk: true, verb: 'gör', plats: 'station' },
  klaPa: { namn: 'Tar på sig ett varmare plagg', tecken: '🧥', ikon: 'a_be', framme: true, stilla: true }, // värmen (varme.ts)
  klaAv: { namn: 'Tar av sig ett varmt plagg', tecken: '🧥', ikon: 'a_be', framme: true, stilla: true }, // svalkan (SVALKA i varme.ts, steg 13.8.1)
  avrusta: { namn: 'Tar av den fallne det hen bar', tecken: '✨', ikon: 'a_be', framme: true, stilla: true }, rusta: { namn: 'Hämtar en rustning', tecken: '✨', ikon: 'a_be', framme: true, stilla: true }, // steg 8.7.5, 8.7.8
  mantel: { namn: 'Syr ledarens mantel', slag: 'hantverk', hantverk: true, fardighet: 'somnad', stilla: true, verb: 'syr', plats: 'station' }, // steg 8.3.14
  halsband: { namn: 'Trär ett halsband', slag: 'hantverk', hantverk: true, stilla: true, verb: 'trär', plats: 'station' },
  tunika: { namn: 'Syr en tunika', slag: 'hantverk', hantverk: true, fardighet: 'somnad', stilla: true, verb: 'syr', plats: 'station' },
  kappa: { namn: 'Syr en kappa', slag: 'hantverk', hantverk: true, fardighet: 'somnad', stilla: true, verb: 'syr', plats: 'station' }, sjal: { namn: 'Syr en sjal', slag: 'hantverk', hantverk: true, stilla: true, verb: 'syr', plats: 'station' }, // ullens plagg (steg 9.8.15)
  skjorta: { namn: 'Syr en skjorta', slag: 'hantverk', hantverk: true, fardighet: 'somnad', stilla: true, verb: 'syr', plats: 'station' },
  hatt: { namn: 'Flätar en hatt', slag: 'hantverk', hantverk: true, stilla: true, verb: 'flätar', plats: 'station' }, // halmhatten (steg 12.1.34)
  satt_falla: { namn: 'Sätter ut en fälla', slag: 'bygga', hantverk: true, kunna: 0.05, stilla: true, framme: true }, // en färdig fälla ur förrådet; task.tool = sorten, och fällorna i FALLOR lägger sina rader i redskap (fisk.ts, steg 16.3.195)
  mjarde: { namn: 'Flätar en mjärde', slag: 'hantverk', hantverk: true, verb: 'flätar', plats: 'station' }, // bara vid fångstbänken (stationer.ts, steg 7.4.2)
  vittja: { rorelse: 'plocka', namn: 'Vittjar mjärden', fardighet: 'fiske', kunna: 0.2, slag: 'fiska', verb: 'vittjar', behov: 'mat', plats: 'skog' }, // fällan ger mat (det köpet vägs mot, kopbuffert.ts, steg 16.3.153)
  korg: { namn: 'Flätar en korg av hö', yrke: 'Korgmakare', slag: 'hantverk', hantverk: true, verb: 'flätar', plats: 'station' }, // bara vid slöjdbänken (stationer.ts)
  bensyl: { namn: 'Slipar en bensyl', slag: 'hantverk', hantverk: true, verb: 'slipar', plats: 'station' }, // steg 2.3.2
  rock: { namn: 'Syr en rock', yrke: 'Skinnsömmare', slag: 'hantverk', hantverk: true, fardighet: 'somnad', stilla: true, verb: 'syr', plats: 'station' }, // bara vid slöjdbänken med bensylen (stationer.ts). Plaggen heter som i PLAGG (klader.ts, steg 3.10.12)
  skor: { namn: 'Syr skor', yrke: 'Skinnsömmare', slag: 'hantverk', hantverk: true, fardighet: 'somnad', stilla: true, verb: 'syr', plats: 'station' },
  balte: { namn: 'Flätar ett bälte', slag: 'hantverk', hantverk: true, verb: 'flätar', plats: 'station' }, // steg 2.3.3
  barnklader: { namn: 'Syr barnkläder', yrke: 'Skinnsömmare', slag: 'hantverk', hantverk: true, fardighet: 'somnad', stilla: true, verb: 'syr', plats: 'station' }, // vid slöjdbänken (steg 13.2.4)
  barsele: { namn: 'Syr en bärsele', yrke: 'Skinnsömmare', slag: 'hantverk', hantverk: true, fardighet: 'somnad', stilla: true, verb: 'syr', plats: 'station' }, // vid slöjdbänken (steg 13.2.3)
  axelrem: { namn: 'Syr en axelrem', slag: 'hantverk', hantverk: true, fardighet: 'somnad', stilla: true, verb: 'syr', plats: 'station' }, // vid slöjdbänken (steg 7.1.2)
  ryggsack: { namn: 'Syr en ryggsäck', slag: 'hantverk', hantverk: true, fardighet: 'somnad', stilla: true, verb: 'syr', plats: 'station' }, // vid slöjdbänken med bensylen (steg 7.1.3)
  boll: { namn: 'Syr en boll', slag: 'hantverk', hantverk: true, fardighet: 'somnad', verb: 'syr', plats: 'station' }, // sportens föremål (steg 4.3.1.2, sport.ts)
  handla: { namn: 'Handlar med handlaren', yrke: 'Handlare', egenTid: true, nara: true, slag: 'prata', skiva: 'handel', stilla: true }, // byns handel vid handlarens filt (steg 4.4.1.3, handel.ts): task.ref är handlarens id. Inte social: den som handlar pratar bara med handlaren (steg 4.5.7.5)
  koa: { namn: 'Står i kö till handlaren', nara: true, slag: 'prata', skiva: 'handel', social: true, skamfri: true, stilla: true }, // den som skäms får handla (steg 13.8.10) // kön till handlaren (steg 4.5.7.5, handel.ts): de som väntar får prata med varandra
  bytHos: { namn: 'Byter hos en granne', nara: true, slag: 'prata', skiva: 'handel', social: true, stilla: true, dygn: true, fardighet: 'handel', foljer: { fas: 'go' }, framme: true }, // kopbuffert.ts, steg 14.1.15
  marknad: { namn: 'Handlar på marknaden', nara: true, slag: 'prata', skiva: 'handel', social: true, stilla: true, dygn: true, fardighet: 'handel' }, // marknad.ts, steg 14.1.14
  koaDisk: { namn: 'Väntar vid disken', nara: true, slag: 'prata', skiva: 'handel', social: true, stilla: true }, // kunden (kassa.ts, steg 14.1.6): task.ref är företaget
  stallaFram: { rorelse: 'plocka', namn: 'Ställer fram varor', slag: 'hantverk', skiva: 'handel', verb: 'ställer fram varor', fardighet: 'handel', kunna: 0.2 }, // till varubordet (affar.ts, steg 14.1.8)
  betjana: { namn: 'Betjänar', yrke: 'Värd', nara: true, slag: 'prata', skiva: 'handel', verb: 'betjänar', fardighet: 'handel', kunna: 0.2, stilla: true, framme: true }, // vid disken (kassa.ts, steg 14.1.6)
  slagtra: { namn: 'Täljer ett slagträ', yrke: 'Snickare', slag: 'hantverk', hantverk: true, verb: 'täljer', plats: 'station' },
  skara_remsor: { namn: 'Skär remsor', slag: 'hantverk', hantverk: true, verb: 'skär', plats: 'elden' }, nal: { namn: 'Slipar en bennål', slag: 'hantverk', hantverk: true, verb: 'slipar', plats: 'station' }, // förbanden (steg 9.5.15)
  kalke: { namn: 'Gör en kälke', yrke: 'Snickare', slag: 'hantverk', hantverk: true, verb: 'gör', plats: 'station' }, // steg 10.10.2
  vagn: { namn: 'Gör en vagn', yrke: 'Snickare', slag: 'hantverk', hantverk: true, verb: 'gör', plats: 'station' }, // steg 11.11.2
  plog: { namn: 'Gör en plog', yrke: 'Snickare', slag: 'hantverk', hantverk: true, verb: 'gör', plats: 'station' }, // steg 13.7.2
  slade: { namn: 'Gör en släde', yrke: 'Snickare', slag: 'hantverk', hantverk: true, verb: 'gör', plats: 'station' }, // steg 10.10.3
  bagborr: { namn: 'Gör en bågborr', yrke: 'Snickare', slag: 'hantverk', hantverk: true, verb: 'gör', plats: 'station' }, // steg 10.6.13
  krycka: { namn: 'Täljer en krycka', yrke: 'Snickare', slag: 'hantverk', hantverk: true, verb: 'täljer', plats: 'station' }, traben: { namn: 'Täljer ett träben', yrke: 'Snickare', slag: 'hantverk', hantverk: true, verb: 'täljer', plats: 'station' }, krok: { namn: 'Gör en krok', yrke: 'Snickare', slag: 'hantverk', hantverk: true, verb: 'gör', plats: 'station' }, ogonlapp: { namn: 'Skär en ögonlapp', slag: 'hantverk', hantverk: true, verb: 'skär', plats: 'station' }, // proteserna (steg 9.5.11)
  naverask: { namn: 'Viker en näverask', slag: 'hantverk', hantverk: true, verb: 'viker', plats: 'station' }, // vid slöjdbänken om byn har en, annars för hand (steg 9.4.13)
  lerkruka: { namn: 'Bygger upp en lerkruka', yrke: 'Krukmakare', slag: 'hantverk', hantverk: true, fardighet: 'krukmakeri', verb: 'formar', plats: 'elden' }, // steg 9.4.11, kruka.ts: på drejskivan om byn har en (steg 12.4.1, platsFor i val.ts), annars för hand vid elden
  slanda: { namn: 'Gör en slända', yrke: 'Snickare', slag: 'hantverk', hantverk: true, verb: 'gör', plats: 'station' }, // steg 7.7.8
  fackla: { namn: 'Gör en fackla', slag: 'hantverk', hantverk: true, verb: 'binder', plats: 'station' }, // steg 6.3.6 (ljus.ts)
  talja: { namn: 'Täljer näver', slag: 'hantverk', hantverk: true, kunna: 0.05, verb: 'täljer', plats: 'elden', redskap: { jarnkniv: { haller: 1000, kravs: true, fart: 3 }, kniv: { haller: 250, kravs: true }, jarnyxa: { haller: 400, kravs: true, fart: 3 }, yxa: { haller: 85, kravs: true } }, slits: { enhet: 'täljningar', per: 'gang' } }, // nävern ur en ved (RECEPT.naver, steg 16.3.54): projektet naver i projekt.ts
  trumma: { namn: 'Gör en trumma', yrke: 'Snickare', slag: 'hantverk', hantverk: true, verb: 'spänner', plats: 'station' },
  benflojt: { namn: 'Skär en benflöjt', slag: 'hantverk', hantverk: true, verb: 'skär', plats: 'station' },
  bok: { namn: 'Binder en bok', yrke: 'Skrivare', slag: 'hantverk', hantverk: true, verb: 'binder', plats: 'station' }, // vid snickarbänken (steg 10.6.6)
  lyra: { namn: 'Gör en lyra', yrke: 'Snickare', slag: 'hantverk', hantverk: true, verb: 'täljer', plats: 'station' },
  mal: { namn: 'Binder ett mål', yrke: 'Snickare', slag: 'hantverk', hantverk: true, verb: 'binder', plats: 'station' },
  skara: { namn: 'Gör en skära', slag: 'hantverk', hantverk: true, plats: 'station' }, // till slåttern (steg 9.8.9)
  slatter: { rorelse: 'plocka', namn: 'Slår ängen', fardighet: 'skotsel', kunna: 0.5, slag: 'odla', verb: 'slår', yrke: 'Herde', tungt: true }, // slatter.ts (steg 9.8.9)
  benspade: { namn: 'Gör en benspade', slag: 'hantverk', hantverk: true, plats: 'station' }, // bara vid slöjdbänken (steg 2.7.2)
  vattensack: { namn: 'Syr en vattensäck', slag: 'hantverk', hantverk: true, fardighet: 'somnad', stilla: true, verb: 'syr', plats: 'station' }, // bara vid slöjdbänken med bensylen (steg 2.10.1)
  lara: { namn: 'Går i lära', yrke: 'Lärare', nara: true, slag: 'hantverk', hantverk: true, kunna: 0.05, stilla: true, verb: 'går i lära', plats: 'elden' }, // lärlingen arbetar bredvid sin mästare (teknik.ts, steg 4.2.3.3); platsen sätts i valet
  forsok: { namn: 'Prövar sig fram', yrke: 'Mästare', slag: 'hantverk', hantverk: true, kunna: 0.05, stilla: true, verb: 'prövar', plats: 'elden' }, // vid försöksplatsen för en teknik på nivå 4–5 (teknik.ts, steg 4.2.1.1); stationen sätts i valet
  tvinna: { namn: 'Tvinnar rep', yrke: 'Hantverkare', slag: 'hantverk', vila: true, lugn: true, hantverk: true, social: true, tyst: true, dygn: true, stilla: true, verb: 'tvinnar', plats: 'station' }, // vid slöjdbänken, annars för hand inne i byn (vid elden när det är kallt, steg 2.10.6)
  rensa: { rorelse: 'slakta', smutsar: true, namn: 'Rensar fisk', yrke: 'Slaktare', slag: 'hantverk', hantverk: true, social: true, tyst: true, stilla: true, framme: true, verb: 'rensar', plats: 'station' },
  brygga: { namn: 'Lägger en sats i bryggkaret', yrke: 'Bryggare', slag: 'hantverk', hantverk: true, ovar: 'matlagning', ikon: 'a_gott', verb: 'brygger', plats: 'station' }, // brygg.ts (steg 9.6.12)
  malta: { namn: 'Blöter korn till malt', yrke: 'Bryggare', slag: 'hantverk', hantverk: true, verb: 'blöter korn', plats: 'station' }, // kornet hängs på torkställningen (brygg.ts, steg 9.6.13)
  branna: { namn: 'Bränner sprit', yrke: 'Bryggare', slag: 'hantverk', hantverk: true, ovar: 'matlagning', ikon: 'a_gott', verb: 'bränner', plats: 'station' }, // vin eller öl i brännpannan (brygg.ts, steg 10.7.26)
  tappa: { namn: 'Häller upp ur bryggkaret', yrke: 'Bryggare', slag: 'hantverk', hantverk: true, verb: 'häller upp', plats: 'station' },
  roka: { namn: 'Röker kött och fisk', yrke: 'Kock', slag: 'hantverk', hantverk: true, ovar: 'matlagning', ikon: 'a_gott', stilla: true, framme: true, verb: 'röker', plats: 'station' }, // rökeriet (matlagning.ts, steg 9.6.8)
  baka: { namn: 'Bakar bröd', yrke: 'Kock', slag: 'hantverk', hantverk: true, ovar: 'matlagning', ikon: 'a_gott', verb: 'bakar', plats: 'station' }, // vid bakugnen (matlagning.ts, steg 9.6.23)
  mala_korn: { namn: 'Mal korn till mjöl', slag: 'hantverk', hantverk: true, verb: 'mal', plats: 'station' }, // vid kvarnstenen (steg 9.6.22)
  steka: { namn: 'Steker på stekhällen', yrke: 'Kock', slag: 'hantverk', hantverk: true, kunna: 0.05, ovar: 'matlagning', ikon: 'a_gott', social: true, tyst: true, stilla: true, framme: true, verb: 'steker', plats: 'hard', med: 'stekhall' }, // stekhällen på härden (steg 10.2.87) (matlagning.ts, steg 9.6.21)
  skramma: { rorelse: 'bygga', namn: 'Sätter upp en fågelskrämma', fardighet: 'odling', kunna: 0.2, slag: 'odla', verb: 'sätter upp en fågelskrämma' }, // odling.ts (steg 9.7.11)
  avliva: { rorelse: 'slakta', smutsar: true, namn: 'Slaktar ett djur', vidRutan: true, foljer: { fas: 'go', djur: true }, hallerDjur: true, ikon: 'a_kniv', fardighet: 'skotsel', kunna: 0.5, slag: 'odla', verb: 'avlivar', tungt: true }, // boskap.ts (steg 9.8.7)
  ortPlocka: { rorelse: 'plocka', namn: 'Plockar örten i krukan', fardighet: 'odling', kunna: 0.2, slag: 'odla', verb: 'plockar örten' }, // kruka.ts (steg 10.10.11)
  ortSatta: { rorelse: 'pyssla', namn: 'Sätter en växt i krukan', fardighet: 'odling', kunna: 0.2, slag: 'odla', verb: 'sätter en växt i krukan' }, // kruka.ts (steg 10.10.11)
  krukaHem: { rorelse: 'plocka', bar: true, namn: 'Bär sin lerkruka hem', barBara: true, slag: 'hantverk', verb: 'bär krukan hem', under: { go: 'går till krukan', do: 'tar upp krukan', back: 'bär krukan' } }, // kruka.ts (steg 10.11.17)
  krukaBranna: { rorelse: 'plocka', namn: 'Bär en lerkruka till elden', barBara: true, bar: true, slag: 'hantverk', verb: 'bär krukan till elden', under: { go: 'går till krukan', do: 'tar upp krukan', back: 'bär krukan till elden' } }, // den torra krukan bränns vid elden (kruka.ts, steg 16.3.294)
  mjolka: { rorelse: 'pyssla', namn: 'Mjölkar djuren', vidRutan: true, foljer: { fas: 'go', djur: true }, hallerDjur: true, fardighet: 'skotsel', kunna: 0.5, slag: 'odla', verb: 'mjölkar', yrke: 'Herde' }, // boskap.ts (steg 9.8.8)
  skatta: { rorelse: 'plocka', namn: 'Skattar bikupan', fardighet: 'skotsel', kunna: 0.5, slag: 'odla', ikon: 'skatta', verb: 'skattar bikupan', yrke: 'Biodlare', redskap: { fackla: { namn: 'Skattar bikupan med en rykande fackla', tar: 'Tar en fackla för röken.', haller: 40 } }, slits: { enhet: 'skattningar', per: 'gang' } }, // bin.ts (steg 10.10.20)
  tatuera: { namn: 'Tatuerar', fardighet: 'hantverk', kunna: 0.5, slag: 'hantverk', verb: 'tatuerar', framme: true, stilla: true }, // tatuering.ts (steg 10.7.5)
  klippa: { rorelse: 'pyssla', namn: 'Klipper fåren', vidRutan: true, foljer: { fas: 'go', djur: true }, hallerDjur: true, fardighet: 'skotsel', kunna: 0.5, slag: 'odla', verb: 'klipper', yrke: 'Herde', redskap: { ullsax: { haller: 400, fart: 3 } }, slits: { enhet: 'får', per: 'gang' } }, // boskap.ts (steg 9.8.5); ullsaxen klipper på en tredjedel av tiden mot kniven (steg 12.5.2)
  hamla: { rorelse: 'hugga', namn: 'Hamlar en björk', fardighet: 'skotsel', kunna: 0.5, slag: 'odla', verb: 'hamlar', yrke: 'Herde' }, // lövtäkten (steg 9.8.16, slatter.ts)
  mata: { rorelse: 'plocka', namn: 'Matar djuren', fardighet: 'skotsel', kunna: 0.5, slag: 'odla', verb: 'matar', yrke: 'Herde' }, // tamdjur.ts (steg 9.8.1)
  hage: { rorelse: 'bygga', namn: 'Sätter staket runt hagen', fardighet: 'skotsel', kunna: 0.2, slag: 'odla', verb: 'sätter staket runt hagen', tungt: true }, // tamdjur.ts (steg 9.8.4); med ref −1 märks en ny hage ut (steg 10.2.36)
  ang: { rorelse: 'bygga', namn: 'Märker ut en slåtteräng', fardighet: 'skotsel', kunna: 0.2, slag: 'odla', verb: 'märker ut en äng' }, // slatter.ts (steg 10.2.36)
  valla: { rorelse: 'ingen', namn: 'Vallar djuren', fardighet: 'skotsel', kunna: 0.5, slag: 'odla', verb: 'vallar', yrke: 'Herde', foljer: { fas: 'go', djur: true }, framme: true }, // tamdjur.ts (steg 9.8.4)
  staket: { rorelse: 'bygga', namn: 'Sätter staket runt fältet', fardighet: 'odling', kunna: 0.2, slag: 'odla', verb: 'sätter staket', tungt: true }, // odling.ts (steg 9.7.10)
  rojaSly: { namn: 'Röjer sly', fardighet: 'odling', kunna: 0.2, vidRutan: true, slag: 'tra', verb: 'röjer sly', stilla: true }, // en buske, planta eller ett ungträd i ett gångstråk, eller en buske där något ska byggas, utan yxa (skog.ts, steg 13.8.16 och 16.3.202)
  stada: { namn: 'Städar', slag: 'hantverk', verb: 'städar', framme: true, stilla: true, fardighet: 'hantverk', kunna: 0.2 }, // torkar golvet ruta för ruta (stada.ts, steg 14.1.2)
  sopor: { rorelse: 'plocka', namn: 'Bär resterna till sophögen', barBara: true, slag: 'hantverk', verb: 'bär bort resterna' }, // rester.ts (steg 9.7.5)
  tomma_latrin: { rorelse: 'grava', smutsar: true, namn: 'Tömmer latrinen i komposten', fardighet: 'hantverk', kunna: 0.2, slag: 'hantverk', verb: 'tömmer latrinen', tungt: true, framme: true }, // framme: krukan från fängelset räknas från framkomsten (steg 16.1.155) // rester.ts (steg 9.7.6)
  gropa: { namn: 'Lagar festmåltid', yrke: 'Kock', slag: 'hantverk', hantverk: true, ovar: 'matlagning', ikon: 'a_gott', social: true, verb: 'lagar festmåltid', plats: 'station' }, // laddar kokgropen inför en högtid eller ett bröllop (matlagning.ts, steg 10.7.28)
  koka_mat: { namn: 'Lagar mat i krukan', yrke: 'Kock', slag: 'hantverk', hantverk: true, kunna: 0.05, ovar: 'matlagning', ikon: 'a_gott', social: true, stilla: true, verb: 'lagar mat', plats: 'elden' }, // en rätt i lerkrukan, som sedan står på elden (matlagning.ts, steg 9.6.3)
  grilla: { namn: 'Grillar mat över elden', yrke: 'Kock', slag: 'hantverk', hantverk: true, ovar: 'matlagning', ikon: 'a_gott', social: true, tyst: true, stilla: true, framme: true, verb: 'grillar', plats: 'station' }, // bara på grillställningen när elden brinner (matlagning.ts, steg 2.8.1)
  torka: { namn: 'Hänger upp mat på torkställningen', yrke: 'Kock', slag: 'hantverk', hantverk: true, stilla: true, framme: true, verb: 'hänger upp', plats: 'station' }, // och tar ner det som torkat (matlagning.ts, steg 2.8.2)
  bygga: { namn: 'Bygger', yrke: 'Byggare', slag: 'bygga', verktyg: { laga: 'Lagar en vägg', klina: 'Klinar en vägg', lagaGolv: 'Lagar golvet', golv: 'Lägger golv', vagg: 'Bygger en vägg' }, hantverk: true, kunna: 0.05, tungt: true, stilla: true, framfor: true },
  station: { namn: 'Bygger en station', yrke: 'Snickare', slag: 'bygga', verktyg: {}, hantverk: true, stilla: true, plats: 'station', framme: true }, // stationer.ts; task.tool = slaget. Namnen per slag fylls ur STATIONER när stationer.ts laddas (steg 12.1.65)
  // fälten (steg 2.10.3, odling.ts): steget på fältet är task.tool, och arbetet sparas i fältet om det avbryts
  odla: { namn: 'Odlar', yrke: 'Odlare', egenTid: true, slag: 'odla', verktyg: { roja: 'Röjer ett fält', bereda: 'Gräver upp jorden på fältet', sa: 'Sår', mogen: 'Skördar' }, tungt: true, stilla: true, framme: true },
  dorr: { namn: 'Hänger en dörr', slag: 'bygga', verktyg: { skinndorr: 'Hänger en hud i dörröppningen', tradorr: 'Hänger en dörr av trä i dörröppningen', lasdorr: 'Hänger en låst dörr i dörröppningen' }, hantverk: true, stilla: true, framme: true, framfor: true }, // i en öppning (DORRAR i byggnad.ts, steg 2.2.16); task.tool = sorten
  talgljus: { namn: 'Gör ett talgljus', verktyg: { vaxljus: 'Gör ett vaxljus' }, slag: 'hantverk', hantverk: true, verb: 'doppar', plats: 'station' },
  ljus: { rorelse: 'plocka', namn: 'Ställer fram ett ljus', slag: 'bygga', hantverk: true, kunna: 0.05, stilla: true, framme: true }, // på ett bord eller en hylla inne (ljus.ts, steg 6.3.8)
  dorrpost: { namn: 'Snider dörrposter', verktyg: { dorrposter: 'Snider dörrposter' }, slag: 'hantverk', hantverk: true, verb: 'snider', plats: 'station' }, // snideriet (steg 16.3.19)
  gavel: { namn: 'Snider ett gavelhuvud', verktyg: { gavelhuvud: 'Snider ett gavelhuvud' }, slag: 'hantverk', hantverk: true, verb: 'snider', plats: 'station' },
  sate: { namn: 'Gör en sittplats', verktyg: { pall: 'Gör en pall', stol: 'Gör en stol' }, slag: 'hantverk', hantverk: true, verb: 'fogar', plats: 'station' }, // pallen och stolen vid snickarbänken (steg 12.4.4, mobler.ts)
  pryda: { namn: 'Sätter upp en prydnad', slag: 'bygga', hantverk: true, kunna: 0.05, stilla: true, framme: true }, // dörrposterna och gavelhuvudet (prydnad.ts, steg 16.3.20)
  satta: { rorelse: 'plocka', namn: 'Ställer en sittplats vid bordet', slag: 'bygga', hantverk: true, kunna: 0.05, stilla: true, framme: true }, // pallen eller stolen i stället för stubben (steg 12.4.4, mobler.ts)
  ysta: { namn: 'Ystar ost', slag: 'hantverk', hantverk: true, verb: 'ystar', plats: 'elden' }, // mjölk i en kruka vid elden (steg 12.4.7, TILLVERKA)
  fyrfat: { rorelse: 'plocka', namn: 'Lägger kol i fyrfatet', slag: 'bygga', stilla: true, framme: true, plats: 'station', verb: 'lägger kol i fyrfatet' }, // fyrfatets glöd (steg 12.4.11, mobler.ts)
  penna: { namn: 'Skär en fjäderpenna', slag: 'hantverk', hantverk: true, verb: 'skär', plats: 'elden' }, // för hand (steg 12.4.14, skrift.ts)
  tunna: { namn: 'Laggar en tunna', slag: 'hantverk', hantverk: true, verb: 'laggar', plats: 'station' }, // vid snickarbänken (steg 12.4.6, tunna.ts)
  oljelampa: { namn: 'Formar en oljelampa', slag: 'hantverk', hantverk: true, fardighet: 'krukmakeri', verb: 'formar', plats: 'elden' }, // på drejskivan om byn har en, annars för hand (steg 12.4.2, ljus.ts)
  fyll_lampa: { rorelse: 'pyssla', namn: 'Fyller oljelampan', slag: 'bygga', hantverk: true, kunna: 0.05, stilla: true, framme: true }, // med brännolja, på bordet eller hyllan (steg 12.4.2, ljus.ts)
  // skogsvården (steg 6.5.2, skogsvard.ts): en planta grävs upp och bärs dit byn vill ha skog
  plantera: { namn: 'Flyttar en planta', slag: 'odla', under: { go: 'går till plantan', do: 'gräver upp plantan', back: 'bär plantan' }, redskap: { benspade: { tar: 'Tar benspaden.', haller: 40 } }, slits: { enhet: 'plantor', per: 'gang' }, tungt: true, framme: true },
  lera: { rorelse: 'grava', namn: 'Gräver lera', yrke: 'Krukmakare', slag: 'samla', arbete: 'samla', takt: 0, redskap: { benspade: { tar: 'Tar benspaden.', haller: 40 } }, slits: { enhet: 'turer', per: 'gang' }, tungt: true, framme: true }, // vid stranden (lera.ts, steg 9.4.10)
  plockaMossa: { namn: 'Plockar mossa', slag: 'samla', arbete: 'samla', takt: 0, framme: true }, // i myren, för hand (mossa.ts, steg 12.1.6)
  malm: { rorelse: 'grava', namn: 'Gräver malm', slag: 'samla', arbete: 'samla', takt: 0, redskap: { benspade: { tar: 'Tar benspaden.', haller: 40, kravs: true } }, slits: { enhet: 'turer', per: 'gang' }, tungt: true, framme: true }, // i myren (malm.ts, steg 12.1.2)
  torv: { rorelse: 'grava', namn: 'Gräver torv', slag: 'tra', arbete: 'ved', vanaMal: 'ved', ger: 'blottorv', takt: 0, redskap: { benspade: { tar: 'Tar benspaden.', haller: 40, kravs: true } }, slits: { enhet: 'turer', per: 'gang' }, tungt: true, framme: true }, // i myren, när byn behöver ved (torv.ts, steg 12.1.3)
  kola: { namn: 'Kolar', yrke: 'Kolare', slag: 'hantverk', fardighet: 'smide', tungt: true, plats: 'station', verb: 'kolar' }, // vid kolmilan (brann.ts, steg 12.2.1)
  blasa: { namn: 'Blåser järn', yrke: 'Smed', slag: 'hantverk', fardighet: 'smide', tungt: true, plats: 'station', verb: 'blåser' }, // vid blästerugnen (brann.ts, steg 12.2.3)
  jarnhjalm: { rorelse: 'smida', namn: 'Smider en järnhjälm', slag: 'hantverk', hantverk: true, fardighet: 'smide', verb: 'smider', plats: 'station' }, ringbrynja: { rorelse: 'smida', namn: 'Smider en ringbrynja', slag: 'hantverk', hantverk: true, fardighet: 'smide', verb: 'smider', plats: 'station' }, // i smedjan (steg 12.2.9)
  spanne: { rorelse: 'smida', namn: 'Smider ett spänne', slag: 'hantverk', hantverk: true, fardighet: 'smide', verb: 'smider', plats: 'station' }, // i smedjan (steg 12.2.10)
  smida: { rorelse: 'smida', namn: 'Smider', yrke: 'Smed', slag: 'hantverk', hantverk: true, fardighet: 'smide', plats: 'station', verb: 'smider' }, smida_pilar: { rorelse: 'smida', namn: 'Smider pilar', slag: 'hantverk', hantverk: true, fardighet: 'smide', plats: 'station', verb: 'smider' }, // steg 13.4.2 // vid städet i smedjan (smedja.ts, steg 12.2.4)
  passa: { namn: 'Ser till bränningen', yrke: 'Kolare', slag: 'hantverk', fardighet: 'smide', kunna: 0.5, plats: 'station', verb: 'ser till' }, // tillsynen vid en bränning (brann.ts, steg 12.2.2)
  bryta: { rorelse: 'flinta', namn: 'Bryter sten vid berget', slag: 'bygga', tungt: true, framme: true, redskap: { jarnhacka: { haller: 150, fart: 3 } }, slits: { enhet: 'stenar', per: 'gang' } }, // en byggsten, som blir liggande där (byggsten.ts, steg 10.10.5); järnhackan bryter tre gånger så fort (steg 12.5.4)
  stubbe: { namn: 'Gräver bort en stubbe', vidRutan: true, slag: 'odla', redskap: { benspade: { tar: 'Tar benspaden.', haller: 40 } }, slits: { enhet: 'stubbar', per: 'gang' }, tungt: true, framme: true, framfor: true }, // där något ska byggas (skog.ts, steg 6.5.7)
  baraStation: { rorelse: 'ingen', namn: 'Bär en möbel', slag: 'bygga', hantverk: true, kunna: 0.05, framme: true, tungt: true, verb: 'bär', under: { go: 'går till möbeln', back: 'bär möbeln' } }, // lyfter, bär och ställer ner en station (stationer.ts, steg 16.1.159)
  taIsar: { rorelse: 'plocka', namn: 'Plockar isär', slag: 'hantverk', hantverk: true, kunna: 0.05, stilla: true, framme: true, tungt: true, verb: 'plockar isär', plats: 'station' }, // en station som är för tung att bära (steg 16.1.159)
  uppsatt: { namn: 'Sätter upp en fackla', slag: 'bygga', hantverk: true, kunna: 0.05, stilla: true, framme: true }, // där folk ofta är vakna i mörker (ljus.ts, steg 6.3.7)
  tillbehor: { namn: 'Gör ett tillbehör', yrke: 'Snickare', slag: 'hantverk', verktyg: {}, hantverk: true, stilla: true, framme: true }, // till en station eller möbel (TILLBEHOR i stationer.ts); task.tool = sorten
  // utbrotten (steg 3.2.2, humor.ts): den som mår mycket dåligt brister ut. Platsen väljs i val.ts (utbrottVal). Symbolen är gradens
  // (steg 3.10.13), och över huvudet utbrottets egen (task.tool, utbIkon i humor.ts)
  grata: { namn: 'Gråter för sig själv', tecken: '😢', ikon: 'utb1', dygn: true, stilla: true, plats: 'avsides' },
  supa: { namn: 'Super sig full', tecken: '🫗', ikon: 'utb2', dygn: true, stilla: true, plats: 'elden' }, // utbrottet supa (steg 9.6.15)
  tjura: { namn: 'Tjurar för sig själv', tecken: '😤', ikon: 'utb1', dygn: true, stilla: true, plats: 'avsides' },
  skams: { namn: 'Skäms och håller sig undan', tecken: '😔', dygn: true, stilla: true, plats: 'avsides' }, // straffet skam (steg 3.5.3, styre.ts)
  elak: { namn: 'Är elak mot någon', tecken: '😠', ikon: 'utb2', dygn: true, stilla: true },
  skvallra: { namn: 'Talar illa om någon', tecken: '🗣️', ikon: 'utb2', dygn: true, stilla: true }, // steg 3.3.3 (rykten.ts)
  krossa: { rorelse: 'flinta', namn: 'Slår sönder något', tecken: '💥', ikon: 'utb2', dygn: true, stilla: true },
  undan: { vaksam: true, namn: 'Går undan för tornadon', tecken: '🌪️', stilla: true, fortsatter: ['brand', 'tornado', 'rop'] as const }, // steg 3.8.4 (tornado.ts)
  // eldsvådorna (steg 3.8.5, brand.ts): de vuxna släcker en eld nära byn, med vattensäcken (fylls vid vattnet och töms över
  // elden) eller med händerna, och de andra går undan
  slacka: { namn: 'Släcker elden', tecken: '🧯', under: { go: 'hämtar vatten', back: 'bär vatten till elden' }, redskap: { vattensack: { namn: 'Släcker elden med vattensäcken', tar: 'Tar vattensäcken.', haller: 150 } }, slits: { enhet: 'turer med vatten', per: 'gang' }, tungt: true, framme: true, fortsatter: ['brand', 'rop'] as const, varjeSlag: true },
  flyBin: { namn: 'Flyr från bina', tecken: '🏃', stilla: true, varjeSlag: true }, // det uppretade boet (steg 10.10.27, bin.ts)
  flyEld: { namn: 'Går undan för elden', tecken: '🔥', stilla: true, fortsatter: ['brand', 'rop'] as const, varjeSlag: true },
  // den som brinner släcker sig själv, och de som står nära hjälper till (steg 6.4.16, brand.ts)
  slackaSig: { namn: 'Släcker elden i kläderna', tecken: '🔥', stilla: true, fortsatter: ['brand', 'rop'] as const, varjeSlag: true },
  hjalpaBrinnande: { namn: 'Släcker elden på någon', tecken: '🧯', stilla: true, fortsatter: ['brand', 'rop'] as const, varjeSlag: true },
  fly: { namn: 'Flyr ut i skogen', ansikte: 'radd', tecken: '🏃', ikon: 'utb2', plats: 'vildmark', vandra: { r: 3, h0: 1, h1: 3, v: 1.1 }, dygn: true },
  badd: { namn: 'Ligger i bädden och orkar inte gå upp', sover: true, tecken: '🛌', ikon: 'utb3', vila: true, dygn: true, stilla: true, plats: 'sang' }, // steg 3.2.3
  slut: { namn: 'Gör slut', tecken: '💔', ikon: 'utb3', dygn: true, stilla: true },
  sla: { namn: 'Slår någon', nara: true, ansikte: 'arg', tecken: '👊', ikon: 'utb3', verktyg: { misshandel: 'Misshandlar någon', drap: 'Slår ihjäl någon' }, foljer: { fas: 'go' }, framme: true, dygn: true, stilla: true }, // den arge går fram till den andra, och slaget landar där (utbrottFramme i humor.ts, steg 16.3.186)
  varna: { vaksam: true, namn: 'Varnar', ansikte: 'lugn', tecken: '⚠', social: true, tyst: true, skamfri: true, stilla: true, nodFri: true, fortsatter: ['varg', 'rop'] as const, varjeSlag: true }, // steg 10.1.12 (rovare.ts): varnar de andra för rövarna
  skilja: { namn: 'Går emellan', nara: true, tecken: '🤝', social: true, tyst: true, skamfri: true, dygn: true, nodFri: true, varjeSlag: true }, // steg 10.1.4 (kartstrid.ts): går emellan dem som slåss
  undanStrid: { namn: 'Går undan från slagsmålet', tecken: '🚶', dygn: true }, // steg 10.1.4: går undan från en strid
  strid: { vaksam: true, motFara: true, namn: 'Slåss', yrke: 'Kämpe', egenTid: true, nara: true, ansikte: 'arg', tecken: '⚔️', stilla: true, fortsatter: ['brand', 'tornado', 'varg', 'rop'] as const, nodFri: true, varjeSlag: true }, // steg 3.7.2 (strid.ts): står kvar i striden medan de andra behoven väntar
  resa: { namn: 'Reser', tecken: '🎒', skamfri: true, behaller: 'ting', fortsatter: ['brand', 'tornado', 'varg', 'rop'] as const }, // steg 11.5.5 (resa.ts): packar och går till samlingsplatsen vid byns utkant, och ut ur kartan med sällskapet
  bjornjakt: { vaksam: true, motFara: true, namn: 'Jagar björn', slag: 'jaga', ger: 'bjorn', tungt: true, fortsatter: ['brand', 'tornado', 'varg', 'rop'] as const }, // steg 6.6.6 (bjorn.ts): en stor grupp med spjut, och den fällda björnen styckas och bärs hem
  vargjakt: { vaksam: true, motFara: true, namn: 'Jagar varg', yrke: 'Vargjägare', egenTid: true, slag: 'jaga', ger: 'varg', tungt: true, fortsatter: ['brand', 'tornado', 'varg', 'rop'] as const }, // steg 3.7.1 (varg.ts): ledaren samlar jägare, och den fällda vargen bärs hem
  // gästernas egna handlingar (steg 9.2.113, gastvardag.ts): sorten är kravet
  gastKommer: { namn: 'Går till byn', tecken: '🚶', gast: ['handlare', 'rovare', 'framling', 'folje', 'besok', 'kund', 'torg'] as const },
  gastLager: { namn: 'Sitter i lägret', tecken: '🔥', stilla: true, gast: ['folje'] as const }, // karavanens följe utanför byn (steg 11.11.6, handel.ts)
  gastVantar: { namn: 'Väntar', tecken: '🕓', stilla: true, gast: ['handlare', 'rovare', 'framling', 'besok', 'kund', 'torg', 'sandebud'] as const },
  gastHandla: { namn: 'Handlar vid filten', slag: 'prata', skiva: 'handel', stilla: true, gast: ['handlare'] as const },
  gastMarknad: { namn: 'Handlar på marknaden', slag: 'prata', skiva: 'handel', stilla: true, gast: ['torg'] as const }, // grannbyns folk på marknaden (steg 15.2.15, marknadsgast.ts)
  // marknadsgästens fritid (steg 16.1.165, GASTFRITID i gastvardag.ts): samtalar, går omkring, vilar och ser på det som händer
  gastSamtal: { namn: 'Samtalar', tecken: '💬', slag: 'prata', gast: ['torg'] as const },
  gastPromenad: { namn: 'Går omkring i byn', tecken: '🚶', gast: ['torg'] as const },
  gastVila: { namn: 'Vilar', sitta: true, liggAnnars: true, tecken: '🪑', ikon: 'zzz', gast: ['torg'] as const },
  gastTitta: { namn: 'Ser på', tecken: '👁', gast: ['torg'] as const },
  plundra: { namn: 'Plundrar byn', tecken: '💰', gast: ['rovare'] as const },
  gastFly: { namn: 'Flyr från byn', tecken: '🏃', gast: ['rovare', 'framling'] as const },
  gaHem: { namn: 'Går hem', tecken: '🚶', gast: ['handlare', 'rovare', 'framling', 'folje', 'fange', 'besok', 'kund', 'torg'] as const },
  fangeVantar: { namn: 'Har gett upp', tecken: '🏳️', ikon: 'fangelse', stilla: true, gast: ['fange'] as const }, // steg 11.12.6 (rovare.ts): väntar på hur striden slutar
  skrika: { namn: 'Skriker och gråter', tecken: '😭', ikon: 'utb1', dygn: true, stilla: true }, // barnens (steg 3.2.4)
} satisfies Record<string, ActDef>;

export type Act = keyof typeof DEF;
export const ACTS: Record<Act, ActDef> = DEF;
export const ACT_LIST = Object.keys(DEF) as Act[];
// är personen vaken (steg 16.3.125): den som gör något utan fältet sover. Alla som ser eller hör något frågar den (brand, flod,
// tornado, sport, vargar, rövare, björnen, rykten, ljuset och vakenHemma); den som vilar eller hälsar på är vaken
export const vaken = (p: { task?: Task }) => !(p.task && (ACTS as Record<string, ActDef>)[p.task.act]?.sover);
// spanar personen (steg 16.3.126): siktfaktorn i handlingens rad, 0 för den som inte spanar
export const spanar = (p: { task?: Task }) => (p.task && (ACTS as Record<string, ActDef>)[p.task.act]?.spanar) || 0;
// står personen kvar när byn går mot en fara (steg 16.3.127): fältet motFara i handlingens rad. Björnjakten, vargjakten och
// budet till rövarna (bjorn.ts, varg.ts, rovare.ts) tar bara den som är fri att gå
export const motFara = (p: { task?: Task }) => !!(p.task && (ACTS as Record<string, ActDef>)[p.task.act]?.motFara);
// så långt ser personen rövare och vargar: den som spanar vaktens avstånd gånger siktfaktorn, andra folkets
export const synhallAv = (p: { task?: Task }, folk: number, vakt: number) => { const f = spanar(p); return f > 0 ? vakt * f : folk; };
export const ACT_NAMES = Object.fromEntries(ACT_LIST.map(a => [a, ACTS[a].namn])) as Record<Act, string>;
// hör handlingen till yrket (fältet yrke i raden, ett yrke eller flera; steg 16.3.320)
export const harYrke = (a: Act, yrke: string) => { const y = ACTS[a].yrke; return typeof y === 'string' ? y === yrke : !!y?.includes(yrke); };
export const isWork = (a: Act) => ACTS[a].arbete !== undefined;
// arbetena som väljs efter byns behov (de andra är sätt att göra dem, t.ex. att fälla och hugga är vedarbete med yxa)
export const WORK = ACT_LIST.filter(a => ACTS[a].arbete === a);
// vanan gäller målet, inte metoden (steg 16.3.528): handlingarna med samma mål som act, act själv inräknad (fältet vanaMal).
// Lusten och skälet "Brukar göra det" i val.ts räknar vanan över dem; yrkestaggarna och tårtan räknar varje handling för sig
const vanaMalet = (a: Act): string => ACTS[a].vanaMal ?? a;
const SAMMA_MAL: Record<string, Act[]> = {};
for (const a of ACT_LIST) (SAMMA_MAL[vanaMalet(a)] ??= []).push(a);
export const sammaMal = (a: Act): readonly Act[] => SAMMA_MAL[vanaMalet(a)];
// den som prövar sig fram säger vad hen försöker komma på (steg 9.2.106; teknik.ts sätter texterna när modulen laddas)
export const forsokVad: Record<string, string> = {};
// den som gömmer sig eller väntar med vapen gör det mot hotet på uppgiften (steg 12.1.56 och 16.3.128): namnet ur handlingens
// rad (hotNamn) och hotets namn i LARMHOT
const hotNamnAv = (t: Task) => { const m = ACTS[t.act].hotNamn, h = t.hot && LARMHOT[t.hot]; return m && h ? m.replace('{hot}', h.namn.toLowerCase()) : undefined; };
// den som går till en död säger vems kropp (steg 9.2.130): skälet är "Bär Kamar till graven"
const tillKroppen = (why = '') => { const m = /^Bär (.+) till graven/.exec(why); return m ? `Går till ${/[sxz]$/i.test(m[1]) ? m[1] : m[1] + 's'} kropp` : undefined; };
// den som sitter vid stranden ser ut över sjön eller tjärnen hen sitter vid, eller isen (steg 9.2.131; skälet sätts i val.ts)
const strandVy = (why = '') => /^Ser ut över /.test(why) ? `Sitter vid stranden och ${why.charAt(0).toLowerCase()}${why.slice(1)}` : undefined;
// samlandet efter tändmaterial, en vild ört, vilda frön, flinta eller stenar (steg 12.1.39): målets rad i handlingens register (mal)
type MalNyckel = keyof NonNullable<ActDef['mal']>;
const malAv = (t: Task) => { const m = ACTS[t.act].mal; return !m ? undefined : t.tandmat ? m.tand : t.hamtar && t.hamtar in m ? m[t.hamtar as MalNyckel] : t.fron ? m.fron : t.sok ? m[t.sok === 'sten' ? 'sten' : 'flinta'] : undefined; };
// handlingar som har sin plats ute i naturen (fältet plats): man samlar, jagar, hugger ved, vittjar och fiskar på dagen, också för ett
// projekt i byn, även om turen börjar i skogsbrynet inne i byns område (Natten i byn, steg 16.1.4 och 16.1.140)
const NATURPLATS: readonly (string | undefined)[] = ['ang', 'skog', 'strand'];
export const iNaturen = (act: Act) => NATURPLATS.includes(ACTS[act].plats);
export const taskName = (t: Task) => malAv(t)?.namn || (hotNamnAv(t) ?? (t.act === 'strand' ? strandVy(t.why) : t.act === 'begrava' && t.phase === 'go' ? tillKroppen(t.why) : undefined)) || (t.act === 'forsok' && t.tool && forsokVad[t.tool] ? `Försöker komma på ${forsokVad[t.tool]}` : undefined) || (t.tool && (ACTS[t.act].redskap?.[t.tool]?.namn ?? ACTS[t.act].verktyg?.[t.tool])) || ACTS[t.act].namn;
// bär uppgiften något den gett? Fylls i strid.ts (harUtbyte), som vet vilka skott redskapen skjuter
export const utbyteKrok = { har: (t: Task) => t.carry > 0 || !!t.items };
// undertexten (steg 3.10.3): det uppgiften är i just nu, kort, som i "Jagar: letar efter byte". Handlingens rad (under) först,
// annars på väg dit, med material till bygget och hem med det som bärs. Jakten efter försöket (jakt.ts)
export function underText(t: Task): string | undefined {
  if (t.act === 'jakt') return t.phase === 'back' ? utbyteKrok.har(t) ? 'bär hem bytet' : 'går hem' : t.phase === 'go' && t.leta === 'grupp' ? 'går mot hararna' : t.phase === 'do' && (t.smyg || t.kast) ? 'smyger på byte' : 'letar efter byte';
  const rd = ACTS[t.act].runda;
  // rundan (steg 4.5.6.1), också när man letar stenar och flinta (steg 4.5.6.3)
  if (rd && t.phase === 'do') { const m = malAv(t); return m ? t.hopp ? m.leta : m.plock : t.sok ? t.hopp ? 'letar efter stenar och flinta' : 'letar bland stenarna' : t.hopp ? rd.leta : rd.plock; }
  if (t.skiljs && t.phase === 'go') return 'går ifrån samtalet'; // steg 4.5.6.7
  const u = ACTS[t.act].under?.[t.phase];
  if (u) return u;
  const bar = t.carry > 0 || Object.values(t.items ?? {}).some(n => n > 0);
  if (t.phase === 'go') return t.site ? 'hämtar material' : t.act === 'bygga' && bar ? 'bär material till bygget' : 'på väg';
  return t.phase === 'back' ? bar ? 'bär hem' : 'går hem' : undefined;
}
// namnet och undertexten: "Jagar: letar efter byte"
export const taskText = (t: Task) => { const u = underText(t); return u ? `${taskName(t)}: ${u}` : taskName(t); };
// det man gör vid en bänk (steg 3.10.3), som i "Arkiv rensar"
export const verbOf = (a: Act) => ACTS[a].verb ?? 'gör';
// redskapet en uppgift använder (task.tool kan också vara t.ex. vagg eller rep, eller det spjut som görs) och dess rad
export const toolRow = (t?: Task) => t?.tool ? ACTS[t.act].redskap?.[t.tool] : undefined;
export const usesTool = (t?: Task) => toolRow(t) ? t!.tool : undefined;
// redskapets tal i arbetet act (steg 12.2.5): fart och kvalitet, 1 när raden inte säger något (stenredskapen)
export const redskapTal = (act: Act, k?: string) => { const r = k ? ACTS[act]?.redskap?.[k] : undefined; return { fart: r?.fart ?? 1, kvalitet: r?.kvalitet ?? 1 }; };
// handlingarna där redskapet används, i registrets ordning (tabellen byggs en gång)
const ACTS_AV: Record<string, Act[]> = {};
for (const a of ACT_LIST) for (const k in ACTS[a].redskap ?? {}) (ACTS_AV[k] ??= []).push(a);
const INGA: readonly Act[] = [];
export const actsOf = (k: string): readonly Act[] => ACTS_AV[k] ?? INGA;
// en rad för redskapet k i handlingen a, lagd av ett system som läses efter registret (järnnålen i sömnaden, steg 12.1.239, redskap.ts)
export function laggRedskap(a: Act, k: string, r: RedskapDef) { (ACTS[a].redskap ??= {})[k] = r; (ACTS_AV[k] ??= []).push(a); }
