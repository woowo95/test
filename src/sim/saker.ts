import type { TidSlag } from './tider';
import { RECEPT, type Eller } from './recept';
import { kladSaker, type PlaggFor, type PlaggRoll } from './klader';
import { MALTIDSNIVA, rattSaker, type Maltidsniva } from './ratter';
import { GREN } from './typer';
import { TORV } from './myr';
// ---------- saker ----------
// Allt byn kan äga står här: mat, bränsle, sten och redskap. Lager, slitage, listorna i panelen och det som bärs hem
// frågar registret. En ny sak läggs till här (och får en ikon i ikoner.ts).
//
// Ur den långa kodkartan (steg 16.1.47):
// `REDSKAP_SLAG` är alla redskapsslag i registrets ordning; `stackOf`/`rutaOf` ger stackens och rutans storlek
// (`STACK_STD` = 25 för ett slag som saknar egen). Vikten (steg 2.3.1, i kilo sedan steg 16.3.295): `vikt` per styck på
// varje rad, `hander` (låst antal händer) och `rymmer` (korgen); `viktOf` = vikten (steg 6.1.8)
export interface SakDef {
  namn: string;
  ord?: readonly ['en' | 'ett', string, string]; // artikel, ental och flertal när namnet inte går att räkna (barnkläder: en barndräkt, steg 16.1.18)
  par?: true; // ett par (skor, byxor, stövlar): "ett par skor av harskinn" (steg 13.2.2)
  ett?: true; // ett ett-ord (ett rep, ett bär); annars ett en-ord. För kontrollen av texterna (steg 4.5.1.2)
  stack?: number; // en full börda: vad en normalstark vuxen bär. Saknas = ingen egen stack
  vikt: number; // vad en styck väger, i kilo efter vad saken är på riktigt (steg 16.3.295; en vanlig hand orkar 10 kg, handOrkar i lager.ts). Stacken räknas inte om till vikt
  lyft?: true; // bärs med båda händerna, en i taget, av den som orkar den, aldrig i korgen eller ryggsäcken (virket, steg 10.2.89)
  fordon?: true; // ett fordon i registret FORDON (fordon.ts): följer med i bördan och drar det tunga (kälken, steg 10.10.2)
  hander?: 1 | 2; // låst till så många händer (som pilbågen); annars räknas det fram ur vikten och styrkan (utrustning.ts)
  rymmer?: number; // det som hålls i en hand rymmer så mycket vikt, av vilka slag som helst (korgen)
  klunkar?: number; // en behållare för vatten på resan rymmer så många klunkar; en klunk släcker törsten en gång. Resans packning väljer bland sakerna med klunkar (resKarl och karlFor i resa.ts, steg 16.3.140)
  kar?: { rymmer: number; den: string; en: string }; // en behållare för vätskor (den står i något VATSKOR[v].i, vatskor.ts, steg 16.3.140): så många hela delar den rymmer, och vad den heter i texten (bar vatten i säcken, fyller vattensäcken)
  ruta?: number; // hur mycket som ryms i en stack på en ruta i lagret; saknas = en börda
  mapp?: string; // mappen i listan över allt byn äger
  mat?: number; // mat: i vilken ordning den äts, lägst först (det som förstörs fortast)
  naring?: Partial<Record<import('./naring').Naring, number>>; // mat: hur mycket den har av varje näring, jämfört med de andra (naring.ts); en portion höjer ändå mättnaden lika mycket
  niva?: import('./ratter').Maltidsniva; // mat: måltidens nivå när den äts (MALTIDSNIVA i ratter.ts, steg 16.3.102). Saknas = rått
  kat?: import('./ratter').Kategori; // mat: en rätt av den kategorin (KATEGORIER i ratter.ts), så att nivån står efter namnet (Grillad gädda · Enkel)
  ra?: true; // rått kött eller rå fisk: den som äter det blir lite sur och kan bli matförgiftad (matlagning.ts, steg 2.8.1)
  levande?: true; // ett levande djur som köps, säljs och stjäls som en sak och blir ett djur i byn
  haller?: number; // mat och sådant som ruttnar som mat: hur många dygn (år i spelet) den håller i lagret i rumstemperatur och utan tak (LAGER i lager.ts)
  slits?: number; // det som försvinner av skicket per timme
  lek?: true; // en leksak: ett barn i en by med en får färre utbrott (humor.ts), och föräldern saknar en (BRUK_LEKSAK i behov.ts, steg 16.3.96)
  skrift?: true; // saken kan bära en skrift (bladet, boken): ägaren behåller den så länge någon har nytta av att läsa den (BRUK_SKRIFT i behov.ts, steg 16.3.441)
  blir?: { k: string; per: number }; // det den faller sönder till när skicket är slut, och hur många av den per styck
  bildyta?: true; // en bildyta (steg 10.7.1): saken får ett målat motiv redan från fin kvalitet, andra saker först som mästerverk
  redskap?: true; // räknas styckvis; skicket är hur mycket som finns kvar av redskapet
  hanger?: 'balte' | 'axel'; // var redskapet hänger när det inte används (steg 7.1.1): i bältet eller på axeln (axelremmen, steg 7.1.2). Saknas = det hänger ingenstans
  grupp?: string; // redskap av samma slag som kan ersätta varandra (alla spjut), och görs på samma sätt (redskap.ts)
  rang?: number; // i en av redskapens grupper (yxa, kniv, skara): den med högst rang tas först (järnet före stenen, steg 12.2.5); saknas = 0
  trasig?: { stat: string; text?: string }; // när redskapet går sönder i arbetet: det som räknas, och texten första gången ({namn} = den som arbetade)
  dold?: true; // syns inte för invånarna
  i?: string; // ligger gömd i stackarna av det slaget (stack.dold) och har ingen egen stack
  skaffa?: Skaffa; // hur en skaffas; grundvärdet räknas ur det (varde.ts). Saknas = inget värde
  gors?: Gors; // ett redskap som görs i ett eget arbete (redskap.ts): texterna och vad som räknas
  klad?: Klad; // ett klädesplagg (steg 2.3.2, utrustning.ts)
  mark?: true; // ligger kvar på marken där den hamnade: ingen bär, äger eller lagrar den (toa-högen, smuts.ts)
  varde?: number; // ett fast grundvärde, när saken inte skaffas i byn (silvret, steg 4.4.1.3)
  pengar?: true; // pengar (silvret, steg 16.3.120): betalas först, värt sitt grundvärde för byn och handlaren, och har raden BRUK_SILVER (behov.ts)
  gravgava?: true; // får läggas på en grav vid ett besök (steg 10.4.8), som maten (mat), och följer helst den döda i graven (järnsakerna, steg 13.1.6)
  som?: string; // går att använda i stället för den saken i recepten och arbetena (den torkade röllekan som rölleka, steg 13.6.1); ERSATT nedan
  brinnerInte?: true; // brinner inte upp i en eldsvåda (brand.ts, steg 3.8.5); allt annat i förrådet gör det
  bransle?: number; // bränsle (steg 16.3.122): så mycket en värmer på elden, räknat i ved (en ved är 1). Byns bränsle, VED-behovet, tändningen, ordningen man tar bränslet i och förrådsmålet läser fältet (eld.ts, forradsmal.ts)
  blot?: true; // bränslet är blött (den blöta torven): det brinner och tänds som blöt ved och tas sist (eld.ts)
}
// ett klädesplagg: platsen på kroppen (PLATSER i utrustning.ts), så stor del mindre kyla för den som har det på sig, och hur
// många dygn (år i spelet) det håller på kroppen
// krok = så många redskap hänger i plagget (bältet, steg 2.3.3 och 7.1.1): de tar inga händer och väger inget för bördan
interface Klad { plats: string; varme: number; dygn: number; for?: PlaggFor; roll?: readonly PlaggRoll[]; ambete?: true; ersatter?: string; krok?: number; axel?: number; rygg?: number; sele?: true; ocksa?: string[]; snoTar?: number; dolj?: number }
// ett redskap som görs: text = vad den som gör det gör, stat = räknas varje gång ett blir klart, forsta = loggen första
// gången, fame = det den som gjorde det blir ihågkommen för, igen = loggen de andra gångerna
// {namn} = den som gjorde det, {verktyg} = verktyget (skaffa.verktyg)
interface Gors { text: string; stat: string; forsta: string; fame?: string; igen?: string }
// hur en sak skaffas: samlas i ett arbete (act, takten i handlingar.ts) eller på annat sätt (tid = arbetstimmar för en),
// eller görs av andra saker (av = så många av varje, min = minuters arbete; det är också så lång tid det tar att göra ett redskap
// eller ett rep; slag = vilket slag av arbete tiden hör till, med minuterna i TIDSLAG i tider.ts, steg 2.12.8). tek = tekniken som behövs, sallsynt = svår att hitta,
// verktyg = något av dem behövs men finns kvar (det första som finns används), med ordet för det i texterna, ger = så många blir det av receptet (nävern, steg 6.3.3)
interface Skaffa { ger?: number; act?: string; tid?: number; av?: Record<string, number>; min?: number; slag?: TidSlag; tek?: string; sallsynt?: true; verktyg?: Record<string, string>; eller?: Eller } // eller: recept.ts (steg 16.3.163)

// Nya saker läggs sist, och ordningen ska inte ändras. Den styr i vilken ordning saker betalas i ett byte (payable i behov.ts),
// i vilken ordning mapparna visas (FOLDERS) och vilket av två
// matslag med samma `mat` som äts först (FOOD). Var en ny stack hamnar i förrådet avgörs inte av ordningen (zoneSpot i lager.ts)
const DEF = {
  bar: { vikt: 0.3, namn: 'Bär', ett: true, skaffa: { act: 'samla' }, stack: 25, ruta: 75, mapp: 'Mat', mat: 4, naring: { energi: 0.8, vitamin: 2, mineral: 0.3, protein: 0.1, fett: 0.1 }, haller: 3 },
  rotter: { vikt: 0.5, namn: 'Rötter', skaffa: { act: 'samla' }, stack: 25, ruta: 75, mapp: 'Mat', mat: 5, naring: { energi: 1.4, mineral: 0.6, vitamin: 0.8, protein: 0.3, fett: 0.1 }, haller: 6 },
  kott: { vikt: 0.5, namn: 'Harkött', ett: true, skaffa: RECEPT.kott, stack: 25, ruta: 75, mapp: 'Mat', mat: 2, naring: { protein: 2, fett: 1, energi: 0.8, mineral: 0.6, vitamin: 0.3 }, ra: true, haller: 2 }, // slaktat vilt (en kanin, 2 fällt vilt i hela saker sedan steg 2.10.7, ger 3 kött, två ben och ett skinn; värdet är golvet för nivån, varde.ts); köttet håller ett par dygn, fisken ett (steg 2.2.9). Köttet är eget för varje art (steg 3.7.14): nyckeln kott är kaninens, så att sparade byar behåller det
  fisk: { vikt: 0.5, namn: 'Fiskkött', ett: true, skaffa: RECEPT.fisk, stack: 25, ruta: 75, mapp: 'Mat', mat: 1, naring: { protein: 2, fett: 0.8, mineral: 0.7, energi: 0.6, vitamin: 0.3 }, ra: true, haller: 1 },
  svamp: { vikt: 0.3, namn: 'Svamp', skaffa: { act: 'samla' }, stack: 25, ruta: 75, mapp: 'Mat', mat: 3, naring: { protein: 0.6, mineral: 0.8, vitamin: 1, energi: 0.5, fett: 0.1 }, haller: 2 },
  ved: { vikt: 1, namn: 'Ved', skaffa: { act: 'hugga', tek: 'yxa' }, stack: 20, mapp: 'Bränsle', slits: 0.0004, blir: { k: 'grenar', per: 2 }, bransle: 1 },
  grenar: { vikt: 0.3, namn: 'Grenar', skaffa: { act: 'ved' }, stack: 50, mapp: 'Bränsle', slits: 0.0006, bransle: GREN },
  torrgras: { vikt: 0.3, namn: 'Hö', ett: true, skaffa: { tid: 0.4, act: 'samla' }, stack: 50, mapp: 'Bränsle', slits: 0.006 }, // hö ruttnar på ett par dygn när det ligger utanför lagret (steg 2.2.9)
  kol: { namn: 'Kol', ett: true, skaffa: { tid: 0.3 }, stack: 25, vikt: 1, mapp: 'Bränsle' }, // vikten 1 (steg 12.2.1): kolet ur kolmilan och ur en slocknad eld
  flinta: { vikt: 1, namn: 'Flinta', skaffa: { tid: 8, sallsynt: true, act: 'samla' }, stack: 20, mapp: 'Sten', brinnerInte: true, trasig: { stat: 'flintorSpruckna', text: 'Flintan som {namn} slog med sprack.' } }, // spricker när den slår eller slås mot vid tändningen (IGNITERS.slar, eld.ts)
  yxa: { namn: 'Flintyxa', hanger: 'balte', skaffa: RECEPT.yxa, vikt: 1, stack: 1, mapp: 'Redskap', slits: 0.0004, redskap: true, trasig: { stat: 'yxorTrasiga', text: '{namn}s yxa gick sönder.' },
    gors: { text: 'Gör en flintyxa.', stat: 'yxa1', forsta: '{namn} gjorde byns första yxa av en pinne och en flintsten. Nu kan byn fälla träd.', fame: 'Gjorde byns första yxa', igen: '{namn} gjorde en flintyxa.' } },
  fiskespjut: { namn: 'Träspjut', hanger: 'axel', ett: true, skaffa: RECEPT.fiskespjut, vikt: 1.5, stack: 1, mapp: 'Redskap', slits: 0.001, redskap: true, grupp: 'spjut', trasig: { stat: 'spjutTrasiga', text: '{namn}s träspjut gick sönder. Träspjuten håller inte länge.' },
    gors: { text: 'Täljer ett träspjut med {verktyg}.', stat: 'spjutGjorda', forsta: '{namn} täljde byns första träspjut med {verktyg}. Nu går fisket lättare.' } },
  korg: { namn: 'Korg', skaffa: RECEPT.korg, vikt: 0.5, rymmer: 15, stack: 1, mapp: 'Redskap', slits: 0.001, redskap: true, trasig: { stat: 'korgarTrasiga', text: '{namn}s korg gick sönder.' },
    gors: { text: 'Flätar en korg av hö.', stat: 'korgarGjorda', forsta: '{namn} flätade byns första korg av hö.' } },
  // giftig svamp som av misstag hamnat i förrådet bland den ätliga (fynd.ts). Den ligger i svampstacken och syns inte
  svampgift: { vikt: 0.3, namn: 'Giftsvamp bland svampen', haller: 2, dold: true, i: 'svamp' }, // giftsvampen som kommit med av misstag: ingen ser den (den som känner igen den har den som giftsvamp, steg 16.3.466)
  sten: { vikt: 2, namn: 'Sten', skaffa: { tid: 0.8 }, stack: 10, mapp: 'Sten', brinnerInte: true },
  byggsten: { namn: 'Byggsten', skaffa: { act: 'bryta', tek: 'byggsten' }, vikt: 40, lyft: true, stack: 4, mapp: 'Sten', brinnerInte: true }, // steg 10.10.5: bryts vid berget och körs hem på kälken eller släden (byggsten.ts)
  // proteserna (steg 9.5.11, protes.ts): den som förlorat en del får en när byn har en ledig, och har den på sig
  krycka: { namn: 'Krycka', skaffa: RECEPT.krycka, vikt: 1.5, stack: 1, mapp: 'Redskap', slits: 0.0002, redskap: true, trasig: { stat: 'proteserTrasiga', text: '{namn}s krycka gick sönder.' }, gors: { text: 'Täljer en krycka.', stat: 'kryckorGjorda', forsta: '{namn} täljde byns första krycka. Med den kan den som förlorat ett ben gå igen.' } },
  traben: { namn: 'Träben', ett: true, skaffa: RECEPT.traben, vikt: 1.5, stack: 1, mapp: 'Redskap', slits: 0.0002, redskap: true, trasig: { stat: 'proteserTrasiga', text: '{namn}s träben gick sönder.' }, gors: { text: 'Täljer ett träben och binder fast remmar av rep.', stat: 'trabenGjorda', forsta: '{namn} täljde byns första träben.' } },
  kalke: { fordon: true, namn: 'Kälke', skaffa: RECEPT.kalke, vikt: 8, hander: 2, stack: 1, mapp: 'Redskap', slits: 0.0002, redskap: true, trasig: { stat: 'kalkarTrasiga', text: '{namn}s kälke gick sönder.' },
    gors: { text: 'Gör en kälke av virke och rep.', stat: 'kalkarGjorda', forsta: '{namn} gjorde byns första kälke. Nu går det tunga att dra hem.' } }, // steg 10.10.2: dras med båda händerna (FORDON, fordon.ts)
  slade: { fordon: true, namn: 'Släde', skaffa: RECEPT.slade, vikt: 20, hander: 2, stack: 1, mapp: 'Redskap', slits: 0.0002, redskap: true, trasig: { stat: 'sladarTrasiga', text: '{namn}s släde gick sönder.' },
    gors: { text: 'Gör en släde av virke och rep.', stat: 'sladarGjorda', forsta: '{namn} gjorde byns första släde. Med ett dragdjur framför drar den stora lass.' } }, // steg 10.10.3: dras av en oxe eller häst (FORDON, fordon.ts)
  plog: { fordon: true, namn: 'Plog', skaffa: RECEPT.plog, vikt: 15, hander: 2, stack: 1, mapp: 'Redskap', slits: 0.0002, redskap: true, trasig: { stat: 'plogarTrasiga', text: '{namn}s plog gick sönder.' },
    gors: { text: 'Gör en plog av virke och rep.', stat: 'plogarGjorda', forsta: '{namn} gjorde byns första plog. Med oxen eller hästen framför går jorden upp många gånger fortare.' } }, // steg 13.7.2: dras av oxen eller hästen på fältet (FORDON, fordon.ts; beredRedskap, odling.ts)
  vagn: { fordon: true, namn: 'Vagn', skaffa: RECEPT.vagn, vikt: 30, hander: 2, stack: 1, mapp: 'Redskap', slits: 0.0002, redskap: true, trasig: { stat: 'vagnarTrasiga', text: '{namn}s vagn gick sönder.' },
    gors: { text: 'Gör en vagn av virke och rep.', stat: 'vagnarGjorda', forsta: '{namn} gjorde byns första vagn. Den drar dubbelt så mycket som släden när marken är bar.' } }, // steg 11.11.2: dras av oxen eller hästen
  bagborr: { namn: 'Bågborr', skaffa: RECEPT.bagborr, vikt: 0.5, stack: 1, mapp: 'Redskap', slits: 0.0002, redskap: true, trasig: { stat: 'bagborrarTrasiga', text: '{namn}s bågborr gick sönder.' }, gors: { text: 'Gör en bågborr: en båge av gren och rep som snurrar en pinne mot en träskiva.', stat: 'bagborrarGjorda', forsta: '{namn} gjorde byns första bågborr.' } }, // steg 10.6.13: tänddonet, slits per försök (eld.ts)
  krok: { namn: 'Krok', skaffa: RECEPT.krok, vikt: 0.3, stack: 1, mapp: 'Redskap', slits: 0.0002, redskap: true, trasig: { stat: 'proteserTrasiga', text: '{namn}s krok gick sönder.' }, gors: { text: 'Gör en krok av trä som sätts på armen.', stat: 'krokarGjorda', forsta: '{namn} gjorde byns första krok åt den som förlorat en hand.' } },
  ogonlapp: { namn: 'Ögonlapp', skaffa: RECEPT.ogonlapp, vikt: 0.1, stack: 1, mapp: 'Redskap', slits: 0.0002, redskap: true, trasig: { stat: 'proteserTrasiga', text: '{namn}s ögonlapp gick sönder.' }, gors: { text: 'Skär en ögonlapp av skinn.', stat: 'ogonlapparGjorda', forsta: '{namn} skar byns första ögonlapp.' } },
  // förbanden (steg 9.5.15): remsorna som läggs på såret och nålen av ben som såret sys med
  remsa: { namn: 'Remsa', skaffa: RECEPT.remsa, stack: 20, vikt: 0.05, mapp: 'Material' },
  nal: { namn: 'Bennål', skaffa: RECEPT.nal, vikt: 0.05, stack: 1, mapp: 'Redskap', slits: 0.0005, redskap: true, trasig: { stat: 'nalarTrasiga', text: '{namn}s bennål gick av.' }, gors: { text: 'Slipar en nål av ben mot {verktyg}.', stat: 'nalarGjorda', forsta: '{namn} slipade byns första bennål. Med den kan ett stort sår sys ihop.' } },
  // näveraskan (steg 9.4.13): en liten ask av näver och rep, behållaren för salvan och benlimmet (vatskor.ts, steg 9.4.14)
  naverask: { namn: 'Näverask', skaffa: RECEPT.naverask, vikt: 0.2, stack: 1, mapp: 'Redskap', slits: 0.0003, redskap: true, kar: { rymmer: 1, den: 'asken', en: 'en näverask' }, trasig: { stat: 'naveraskarTrasiga', text: '{namn}s näverask gick sönder.' },
    gors: { text: 'Viker en ask av näver och syr ihop den med rep.', stat: 'naveraskarGjorda', forsta: '{namn} vek byns första näverask. I den håller sig salvan och limmet.' } },
  // lerkrukan i tre storlekar (steg 9.4.11, KRUKOR i kruka.ts): ett ting med ägare, skick och kvalitet, som torkar och bränns
  lerkruka_liten: { namn: 'Liten lerkruka', skaffa: RECEPT.lerkruka_liten, vikt: 0.5, stack: 1, mapp: 'Redskap', slits: 0.0002, redskap: true, kar: { rymmer: 2, den: 'krukan', en: 'en lerkruka' }, grupp: 'lerkruka', trasig: { stat: 'krukorTrasiga', text: '{namn}s lerkruka sprack.' },
    gors: { text: 'Bygger upp en liten lerkruka av lera med sand i.', stat: 'krukorGjorda', forsta: '{namn} byggde upp byns första lerkruka av lera. Den ska torka och brännas i elden.' } },
  lerkruka_mellan: { namn: 'Mellanstor lerkruka', skaffa: RECEPT.lerkruka_mellan, vikt: 1, stack: 1, mapp: 'Redskap', slits: 0.0002, redskap: true, kar: { rymmer: 5, den: 'krukan', en: 'en lerkruka' }, grupp: 'lerkruka', trasig: { stat: 'krukorTrasiga', text: '{namn}s lerkruka sprack.' },
    gors: { text: 'Bygger upp en mellanstor lerkruka av lera med sand i.', stat: 'krukorGjorda', forsta: '{namn} byggde upp byns första lerkruka av lera. Den ska torka och brännas i elden.' } },
  lerkruka_stor: { namn: 'Stor lerkruka', skaffa: RECEPT.lerkruka_stor, vikt: 2, stack: 1, mapp: 'Redskap', slits: 0.0002, redskap: true, kar: { rymmer: 10, den: 'krukan', en: 'en lerkruka' }, grupp: 'lerkruka', trasig: { stat: 'krukorTrasiga', text: '{namn}s lerkruka sprack.' },
    gors: { text: 'Bygger upp en stor lerkruka av lera med sand i.', stat: 'krukorGjorda', forsta: '{namn} byggde upp byns första lerkruka av lera. Den ska torka och brännas i elden.' } },
  lera: { vikt: 2, namn: 'Lera', skaffa: { tid: 0.8 }, stack: 10, mapp: 'Sten', brinnerInte: true }, // steg 9.4.10: grävs vid stranden (fynd.ts), till lerkrukorna
  rep: { vikt: 0.5, namn: 'Rep', ett: true, skaffa: RECEPT.rep, stack: 40, mapp: 'Material', slits: 0.0003 },
  talg: { vikt: 0.5, namn: 'Talg', ett: true, skaffa: RECEPT.talg, stack: 30, mapp: 'Material' }, // djurfett från slakten, i hela stycken (steg 6.3.5): blir facklor och ljus
  ben: { vikt: 0.5, namn: 'Ben', ett: true, skaffa: RECEPT.ben, stack: 40, mapp: 'Material', brinnerInte: true },
  flintspjut: { namn: 'Flintspjut', hanger: 'axel', ett: true, skaffa: RECEPT.flintspjut, vikt: 2, stack: 1, mapp: 'Redskap', slits: 0.0003, redskap: true, grupp: 'spjut', trasig: { stat: 'spjutTrasiga', text: '{namn}s flintspjut gick sönder.' },
    gors: { text: 'Gör ett flintspjut med flinta och rep.', stat: 'flintspjutGjorda', forsta: '{namn} gjorde byns första flintspjut: en flintspets surrad med rep vid en pinne. Det håller mycket längre än ett träspjut.' } },
  nat: { namn: 'Nät', ett: true, skaffa: RECEPT.nat, vikt: 2, stack: 1, mapp: 'Redskap', slits: 0.0003, redskap: true, trasig: { stat: 'natTrasiga', text: '{namn}s nät gick sönder.' },
    gors: { text: 'Knyter ett nät av lintråd.', stat: 'natGjorda', forsta: '{namn} knöt byns första fiskenät av lintråd.' } }, // steg 9.6.16
  metspo: { namn: 'Metspö', hanger: 'axel', ett: true, skaffa: RECEPT.metspo, vikt: 0.5, stack: 1, mapp: 'Redskap', slits: 0.0005, redskap: true, trasig: { stat: 'metspoTrasiga' },
    gors: { text: 'Gör ett metspö med en krok av ben.', stat: 'metspoGjorda', forsta: '{namn} gjorde byns första metspö, med en krok av ben.' } },
  // ett fällt djur, helt som det är (vilket djur det än är). En kanin fyller famnen, så stacken är en kanin
  vilt: { namn: 'Fällt vilt', ett: true, skaffa: { act: 'jakt' }, stack: 5, vikt: 4, ruta: 20, mapp: 'Mat', mat: 1.5, naring: { protein: 2, fett: 1, energi: 0.8, mineral: 0.6, vitamin: 0.3 }, ra: true, haller: 2 },
  kniv: { namn: 'Flintkniv', hanger: 'balte', skaffa: RECEPT.kniv, vikt: 0.2, stack: 1, mapp: 'Redskap', slits: 0.0003, redskap: true, trasig: { stat: 'knivarTrasiga', text: '{namn}s flintkniv gick sönder.' },
    gors: { text: 'Gör en flintkniv.', stat: 'knivarGjorda', forsta: '{namn} gjorde byns första flintkniv. Nu kan viltet slaktas.' } },
  skinn: { vikt: 0.3, namn: 'Harskinn', ett: true, skaffa: RECEPT.skinn, stack: 30, mapp: 'Material', slits: 0.0006 }, // lätt men skrymmande (steg 4.5.5.1); nyckeln skinn är kaninens (steg 3.7.14)
  // vargen (steg 3.7.14, vargen själv i 3.7.1): den fällda vargen bärs hem hel och slaktas med kniv till vargkött, ben och ett
  // vargskinn. Den äts inte som den är. Vargskinnet är tjockare än kaninens och blir kläder av vargskinn (klader.ts), som värmer mer
  varg: { vikt: 35, namn: 'Fälld varg', skaffa: { act: 'jakt' }, stack: 1, mapp: 'Material', haller: 3 }, // en varg är en full famn
  // eget kött per art (steg 10.3.14): kött = true gör saken till ett köttslag (KOTTSLAG), som grillas, torkas, röks och saltas till samma saker
  radjurkott: { vikt: 0.5, namn: 'Rådjurskött', ett: true, skaffa: RECEPT.radjurkott, stack: 25, ruta: 75, mapp: 'Mat', mat: 2, naring: { protein: 2.2, fett: 0.7, energi: 0.8, mineral: 0.7, vitamin: 0.3 }, ra: true, haller: 2 },
  farkott: { vikt: 0.5, namn: 'Fårkött', ett: true, skaffa: RECEPT.farkott, stack: 25, ruta: 75, mapp: 'Mat', mat: 2, naring: { protein: 1.8, fett: 1.5, energi: 0.9, mineral: 0.6, vitamin: 0.3 }, ra: true, haller: 2 },
  svinkott: { vikt: 0.5, namn: 'Fläsk', ett: true, skaffa: RECEPT.svinkott, stack: 25, ruta: 75, mapp: 'Mat', mat: 2, naring: { protein: 1.8, fett: 1.6, energi: 1.1, mineral: 0.6, vitamin: 0.3 }, ra: true, haller: 2 }, // vildsvinet (steg 10.10.4) och grisen (10.10.13)
  kokott: { vikt: 0.5, namn: 'Nötkött', ett: true, skaffa: RECEPT.kokott, stack: 25, ruta: 75, mapp: 'Mat', mat: 2, naring: { protein: 2, fett: 1.2, energi: 0.9, mineral: 0.7, vitamin: 0.3 }, ra: true, haller: 2 }, // steg 10.10.1
  getkott: { vikt: 0.5, namn: 'Getkött', ett: true, skaffa: RECEPT.getkott, stack: 25, ruta: 75, mapp: 'Mat', mat: 2, naring: { protein: 2, fett: 0.9, energi: 0.8, mineral: 0.6, vitamin: 0.3 }, ra: true, haller: 2 },
  fagelkott: { vikt: 0.5, namn: 'Fågelkött', ett: true, skaffa: RECEPT.fagelkott, stack: 25, ruta: 75, mapp: 'Mat', mat: 2, naring: { protein: 2, fett: 0.8, energi: 0.7, mineral: 0.5, vitamin: 0.3 }, ra: true, haller: 2 },
  bjornkott: { vikt: 0.5, namn: 'Björnkött', ett: true, skaffa: RECEPT.bjornkott, stack: 25, ruta: 75, mapp: 'Mat', mat: 2, naring: { protein: 2, fett: 1.6, energi: 0.9, mineral: 0.6, vitamin: 0.3 }, ra: true, haller: 2 },
  farskinn: { vikt: 2, namn: 'Fårskinn', ett: true, skaffa: RECEPT.farskinn, stack: 10, mapp: 'Material', slits: 0.0006 }, // fårets och getens egna skinn (steg 10.3.14)
  getskinn: { vikt: 1.5, namn: 'Getskinn', ett: true, skaffa: RECEPT.getskinn, stack: 10, mapp: 'Material', slits: 0.0006 },
  svinskinn: { vikt: 2, namn: 'Svinskinn', ett: true, skaffa: RECEPT.svinskinn, stack: 10, mapp: 'Material', slits: 0.0005 }, // vildsvinets borstiga skinn (steg 10.10.4)
  kohud: { vikt: 5, namn: 'Kohud', skaffa: RECEPT.kohud, stack: 10, mapp: 'Material', slits: 0.0005 }, // kons tjocka hud (steg 10.10.1)
  vitskinn: { vikt: 0.3, namn: 'Vitt harskinn', ett: true, skaffa: RECEPT.vitskinn, stack: 30, mapp: 'Material', slits: 0.0006 }, // harens vinterpäls (steg 10.7.22): en hare som slaktas under istiden
  vargkott: { vikt: 0.5, namn: 'Vargkött', ett: true, skaffa: RECEPT.vargkott, stack: 25, ruta: 75, mapp: 'Mat', mat: 2, naring: { protein: 2, fett: 1.2, energi: 0.8, mineral: 0.6, vitamin: 0.3 }, ra: true, haller: 2 },
  vargskinn: { vikt: 1.5, namn: 'Vargskinn', ett: true, skaffa: RECEPT.vargskinn, stack: 5, mapp: 'Material', slits: 0.0006 },
  slaktfar: { vikt: 20, namn: 'Slaktat får', ett: true, stack: 1, mapp: 'Material', haller: 3 }, slaktget: { vikt: 15, namn: 'Slaktad get', stack: 1, mapp: 'Material', haller: 3 }, slaktko: { vikt: 200, namn: 'Slaktad ko', stack: 1, mapp: 'Material', haller: 3 }, // steg 9.8.7: ett tamdjur som avlivats, slaktas vid slaktbänken som viltet
  djurhorn: { namn: 'Djurhorn', ett: true, skaffa: RECEPT.djurhorn, stack: 20, vikt: 0.2, mapp: 'Material' }, fiskrens: { vikt: 0.3, namn: 'Fiskrens', stack: 25, ruta: 50, mapp: 'Material', haller: 2 }, // steg 9.8.7: hornen från fåren och getterna, och fiskrensen som blir agn
  radjur: { vikt: 25, namn: 'Fällt rådjur', ett: true, skaffa: { act: 'jakt' }, stack: 1, mapp: 'Material', haller: 3 }, // steg 6.6.2: en full famn, som vargen
  fagel: { namn: 'Fälld fågel', skaffa: { act: 'jakt' }, stack: 5, vikt: 1, ruta: 20, mapp: 'Mat', mat: 1, naring: { protein: 2, fett: 0.8, energi: 0.7, mineral: 0.5, vitamin: 0.3 }, ra: true, haller: 2 }, // steg 6.6.3: orre, ripa eller skogsduva, samma sak
  fjadrar: { vikt: 0.02, namn: 'Fjädrar', skaffa: RECEPT.fjadrar, stack: 50, mapp: 'Material' }, // steg 6.6.3: från fåglarna, till pilar och prydnader senare
  agg: { vikt: 0.06, namn: 'Ägg', ett: true, skaffa: { act: 'samla' }, stack: 25, ruta: 75, mapp: 'Mat', mat: 1, naring: { protein: 1.2, fett: 0.8, energi: 0.5, mineral: 0.3, vitamin: 0.4 }, haller: 3 }, // steg 6.6.3: hittas ibland på våren när man samlar. Inte ra: bara rått kött och rå fisk ger matförgiftning (steg 15.1.227)
  radjursskinn: { vikt: 1.5, namn: 'Rådjursskinn', ett: true, skaffa: RECEPT.radjursskinn, stack: 5, mapp: 'Material', slits: 0.0006 },
  // björnen (steg 6.6.6, bjorn.ts): den fällda björnen väger som fyra vargar och styckas alltid där den föll, i sex stycken.
  // Björnskinnet är det tjockaste skinnet och blir den varmaste klädern (klader.ts)
  bjorn: { vikt: 250, namn: 'Fälld björn', skaffa: { act: 'jakt' }, stack: 1, mapp: 'Material', haller: 3 },
  bjornskinn: { vikt: 6, namn: 'Björnskinn', ett: true, skaffa: RECEPT.bjornskinn, stack: 5, mapp: 'Material', slits: 0.0006 },
  // en hel fisk som den fångats (DJUR i redskap.ts). Den rensas vid elden till fiskkött (fisk), som är det man äter;
  // bara när inget annat finns äts den som den är
  gadda: { vikt: 2, namn: 'Gädda', skaffa: { act: 'fiske' }, stack: 25, ruta: 75, mapp: 'Mat', mat: 2.4, naring: { protein: 2.2, fett: 0.3, mineral: 0.7, energi: 0.5, vitamin: 0.3 }, ra: true, haller: 1 }, // steg 7.4.3: större, ger 2 gäddkött
  mort: { vikt: 0.3, namn: 'Mört', skaffa: { act: 'fiske' }, stack: 25, ruta: 75, mapp: 'Mat', mat: 0.6, naring: { protein: 1.8, fett: 1.2, mineral: 0.9, energi: 0.7, vitamin: 0.4 }, ra: true, haller: 1 }, // fångas i mjärden, och är ett bättre bete än masken (steg 7.4.4)
  gaddkott: { vikt: 0.5, namn: 'Gäddkött', ett: true, skaffa: RECEPT.gaddkott, stack: 25, ruta: 75, mapp: 'Mat', mat: 1, naring: { protein: 2.2, fett: 0.3, mineral: 0.7, energi: 0.5, vitamin: 0.3 }, ra: true, haller: 1 },
  mortkott: { vikt: 0.2, namn: 'Mörtkött', ett: true, skaffa: RECEPT.mortkott, stack: 25, ruta: 75, mapp: 'Mat', mat: 1, naring: { protein: 1.8, fett: 1.2, mineral: 0.9, energi: 0.7, vitamin: 0.4 }, ra: true, haller: 1 },
  grillgadda: { vikt: 0.4, namn: 'Grillad gädda', niva: 'enkel', kat: 'grillat', skaffa: RECEPT.grillgadda, stack: 25, ruta: 75, mapp: 'Mat', mat: 0.5, naring: { protein: 2.2, fett: 0.3, mineral: 0.7, energi: 0.5, vitamin: 0.3 }, haller: 2 },
  grillmort: { vikt: 0.2, namn: 'Grillad mört', niva: 'enkel', kat: 'grillat', skaffa: RECEPT.grillmort, stack: 25, ruta: 75, mapp: 'Mat', mat: 0.5, naring: { protein: 1.8, fett: 1.2, mineral: 0.9, energi: 0.7, vitamin: 0.4 }, haller: 2 },
  torrgadda: { vikt: 0.2, namn: 'Torkad gädda', niva: 'enkel', skaffa: RECEPT.torrgadda, stack: 25, ruta: 75, mapp: 'Mat', mat: 7, naring: { protein: 2.2, fett: 0.3, mineral: 0.7, energi: 0.5, vitamin: 0.2 }, haller: 20 },
  torrmort: { vikt: 0.1, namn: 'Torkad mört', niva: 'enkel', skaffa: RECEPT.torrmort, stack: 25, ruta: 75, mapp: 'Mat', mat: 7, naring: { protein: 1.8, fett: 1.2, mineral: 0.9, energi: 0.7, vitamin: 0.3 }, haller: 20 },
  mjarde: { vikt: 2, namn: 'Mjärde', skaffa: RECEPT.mjarde, stack: 1, ruta: 1, mapp: 'Redskap', redskap: true }, // en flätad korg som sätts ut i vattnet (steg 7.4.2). Fällorna som går att bära är ting med skick, kvalitet och ägare (redskap, steg 16.3.195)
  huggen_sten: { namn: 'Huggen sten', skaffa: RECEPT.huggen_sten, stack: 20, vikt: 4, mapp: 'Material' }, // steg 7.5.1
  plankor: { namn: 'Plankor', skaffa: RECEPT.plankor, stack: 20, vikt: 2, mapp: 'Material' },
  blomma: { namn: 'Blomma', skaffa: { act: 'samla' }, stack: 25, vikt: 0.1, mapp: 'Material' }, // ängsblommor till krukorna (steg 10.7.3): ger inget att skörda, bara pynt
  rolleka: { namn: 'Rölleka', skaffa: { act: 'samla' }, stack: 25, vikt: 0.1, mapp: 'Material', gravgava: true, haller: 6 }, // den första örten (steg 7.6.3): går inte att äta, och färsk ruttnar den på sex dygn (steg 13.6.1)
  torrrolleka: { namn: 'Torkad rölleka', skaffa: RECEPT.torrrolleka, stack: 25, vikt: 0.1, mapp: 'Material', gravgava: true, haller: 20, som: 'rolleka' }, // torkad på ställningen (steg 13.6.1): håller länge och används som den färska
  salva: { namn: 'Salva', skaffa: RECEPT.salva, stack: 10, vikt: 0.2, mapp: 'Material' }, // steg 7.6.4–7.6.6: ingen funktion än
  tjara: { namn: 'Tjära', skaffa: RECEPT.tjara, stack: 10, vikt: 0.5, mapp: 'Material' },
  malarfarg: { namn: 'Målarfärg', skaffa: RECEPT.malarfarg, stack: 10, vikt: 0.5, mapp: 'Material' }, // steg 16.3.17
  benlim: { namn: 'Benlim', ett: true, skaffa: RECEPT.benlim, stack: 10, vikt: 0.3, mapp: 'Material' },
  rokelse: { namn: 'Rökelse', skaffa: RECEPT.rokelse, stack: 10, vikt: 0.2, mapp: 'Material' }, brannolja: { namn: 'Brännolja', skaffa: RECEPT.brannolja, stack: 10, vikt: 0.5, mapp: 'Material' }, // steg 8.5.16
  tval: { namn: 'Tvål', skaffa: RECEPT.tval, stack: 10, vikt: 0.2, mapp: 'Material' },
  bok: { namn: 'Bok', skaffa: RECEPT.bok, vikt: 1, stack: 1, mapp: 'Redskap', slits: 0.0002, redskap: true, skrift: true, trasig: { stat: 'bockerTrasiga', text: '{namn}s bok föll sönder.' }, // steg 10.6.6 (skrift.ts): fylls del för del
    gors: { text: 'Binder 8 blad mellan 2 plankor till en bok.', stat: 'bockerBundna', forsta: '{namn} band byns första bok. Där kan det som annars glöms skrivas ner.' } },
  blad: { namn: 'Skrivet blad', ett: true, vikt: 0.05, stack: 1, mapp: 'Redskap', slits: 0.0012, redskap: true, skrift: true }, // ett blad med en skrift (steg 10.6.5, skrift.ts): skrivarens, slits och brinner som pergamentet
  pergament: { namn: 'Pergament', ett: true, skaffa: RECEPT.pergament, stack: 20, vikt: 0.05, mapp: 'Material', slits: 0.0012 }, // ett tomt blad (steg 10.6.4): lätt, slits dubbelt så fort som skinn och brinner
  lader: { namn: 'Läder', ett: true, skaffa: RECEPT.lader, stack: 10, vikt: 1, mapp: 'Material' }, // steg 7.7.6
  ratlin: { namn: 'Rått lin', ett: true, skaffa: { tid: 0.25, tek: 'lin' }, stack: 25, vikt: 0.3, mapp: 'Material' }, // rötas på torkställningen innan det kan spinnas
  lin: { namn: 'Lin', ett: true, skaffa: RECEPT.lin, stack: 25, vikt: 0.3, mapp: 'Material' }, // steg 7.7.7
  linfron: { namn: 'Linfrön', skaffa: { tid: 0.25, tek: 'odling' }, stack: 25, vikt: 0.05, mapp: 'Material' },
  // färgväxterna (steg 13.3.2, farg.ts): måran grävs upp på ängen när man samlar, vejden odlas och krappen köps av handlaren
  mara: { namn: 'Måra', skaffa: { act: 'samla' }, stack: 25, vikt: 0.1, mapp: 'Material' },
  vejde: { namn: 'Vejde', skaffa: { tid: 0.25, tek: 'fargning' }, stack: 25, vikt: 0.2, mapp: 'Material' },
  vejdefron: { namn: 'Vejdefrön', skaffa: { tid: 0.25, tek: 'fargning' }, stack: 25, vikt: 0.05, mapp: 'Material' },
  krapp: { namn: 'Krapp', varde: 2, skaffa: { tid: 0.5, sallsynt: true }, stack: 25, vikt: 0.1, mapp: 'Material' }, // roten kommer från söder, med handlarna, och har ett fast värde som saltet (steg 15.1.35)
  trad: { namn: 'Lintråd', skaffa: RECEPT.trad, stack: 25, vikt: 0.1, mapp: 'Material' }, // steg 7.7.8
  lintyg: { namn: 'Lintyg', ett: true, skaffa: RECEPT.lintyg, stack: 10, vikt: 0.5, mapp: 'Material' }, // steg 7.7.9
  vargtand: { namn: 'Vargtand', skaffa: RECEPT.vargtand, stack: 25, vikt: 0.05, mapp: 'Material' }, // steg 7.7.5
  leksak: { namn: 'Leksak', skaffa: RECEPT.leksak, stack: 10, vikt: 0.2, mapp: 'Redskap', lek: true }, // steg 7.5.4
  snara: { namn: 'Snara', skaffa: RECEPT.snara, stack: 5, vikt: 0.2, mapp: 'Redskap', redskap: true }, // steg 7.5.10
  bur: { namn: 'Bur', skaffa: RECEPT.bur, stack: 1, vikt: 1, mapp: 'Redskap', redskap: true }, // steg 10.10.13
  ridsadel: { namn: 'Ridsadel', skaffa: RECEPT.ridsadel, stack: 1, vikt: 4, mapp: 'Redskap' }, // ridsadeln (steg 11.11.4): läggs på hästen för den som rider ut på en resa
  packsadel: { namn: 'Packsadel', skaffa: RECEPT.packsadel, stack: 1, vikt: 6, mapp: 'Redskap' }, // packsadeln (steg 11.11.3): läggs på hästen eller oxen på en resa
  talt: { namn: 'Tält', ett: true, skaffa: RECEPT.talt, stack: 1, vikt: 10, mapp: 'Redskap' }, // tältet (steg 11.11.1): rymmer fyra en natt på resan
  grop: { namn: 'Fångstgrop', skaffa: RECEPT.grop, stack: 1, vikt: 1, mapp: 'Redskap' }, // steg 7.5.11
  abborre: { vikt: 0.4, namn: 'Abborre', skaffa: { act: 'fiske' }, stack: 25, ruta: 75, mapp: 'Mat', mat: 1.2, naring: { protein: 2, fett: 0.8, mineral: 0.7, energi: 0.6, vitamin: 0.3 }, ra: true, haller: 1 }, // den hela fisken äts strax efter fiskköttet: innan byn har en slaktbänk rensas den inte (steg 2.2.8)
  // ett redskap som någon har börjat göra men inte gjort klart (paborjat.ts). Det slits och värderas där, inte här
  paborjat: { namn: 'Påbörjat', ett: true, vikt: 2, stack: 1, mapp: 'Redskap', redskap: true },
  // bensylen (steg 2.3.2): ett ben som slipas spetsigt mot en sten. Den ligger på slöjdbänken (stationer.ts), och med den sys kläderna
  bensyl: { namn: 'Bensyl', skaffa: RECEPT.bensyl, vikt: 0.5, stack: 1, mapp: 'Redskap', slits: 0.0003, redskap: true, trasig: { stat: 'bensylTrasiga' },
    gors: { text: 'Slipar en bensyl av ett ben mot {verktyg}.', stat: 'bensylGjorda', forsta: '{namn} slipade byns första bensyl av ett ben. Med den kan man sy skinn.' } },
  // kläderna (steg 2.3.2, plagg och material sedan steg 3.10.12): ett plagg av varje material som passar, till exempel
  // rock_vargskinn, "Rock av vargskinn" (PLAGG och MATERIAL i klader.ts). De sys vid slöjdbänken med bensylen, eller flätas
  // (bältet, steg 2.3.3). Den som gjort dem äger dem och har dem på sig
  ...kladSaker(),
  // mossan (steg 2.5.2): hittas när man letar i naturen och ibland när ett träd fälls. Ett förband av mossa på ett sår (halsa.ts)
  mossa: { vikt: 0.1, namn: 'Mossa', skaffa: { act: 'samla' }, stack: 50, mapp: 'Material', slits: 0.0006 },
  // sportens föremål (steg 4.3.1.2, sport.ts): bollen sys av ett skinn fyllt med hö, slagträet täljs av trä och målet är
  // en ring av grenar med rep. De är byns och slits när man spelar
  boll: { namn: 'Boll', skaffa: RECEPT.boll, vikt: 0.5, stack: 1, mapp: 'Redskap', slits: 0.0003, redskap: true, trasig: { stat: 'bollarTrasiga', text: 'Bollen gick sönder i spelet.' },
    gors: { text: 'Syr ihop ett skinn fyllt med hö till en boll.', stat: 'bollarGjorda', forsta: '{namn} sydde byns första boll. Nu kan man spela bollspel.' } },
  slagtra: { namn: 'Slagträ', ett: true, skaffa: RECEPT.slagtra, vikt: 1, stack: 1, mapp: 'Redskap', slits: 0.0003, redskap: true, trasig: { stat: 'slagtraTrasiga', text: 'Slagträet gick av i spelet.' },
    gors: { text: 'Täljer ett slagträ av ett stycke trä med {verktyg}.', stat: 'slagtraGjorda', forsta: '{namn} täljde byns första slagträ. Med det slår man bollen.' } },
  mal: { namn: 'Mål', ett: true, skaffa: RECEPT.mal, vikt: 5, stack: 1, mapp: 'Redskap', slits: 0.0003, redskap: true, trasig: { stat: 'malTrasiga', text: 'Målet föll isär.' },
    gors: { text: 'Binder en ring av grenar med rep till ett mål att kasta mot.', stat: 'malGjorda', forsta: '{namn} band byns första mål av grenar. Nu tävlar man i att kasta.' } },
  // instrumenten (steg 4.3.2.2, framtradande.ts): trumman spänns av ett skinn över en ring av trä, benflöjten skärs av ett ben
  // och lyran av trä med strängar av rep. De är byns och ligger vid scenen (stationer.ts); med dem blir det sång och musik
  trumma: { namn: 'Trumma', skaffa: RECEPT.trumma, vikt: 3, stack: 1, mapp: 'Redskap', slits: 0.0003, redskap: true, trasig: { stat: 'trummorTrasiga', text: 'Trumman sprack.' },
    gors: { text: 'Spänner ett skinn över en ring av trä till en trumma.', stat: 'trummorGjorda', forsta: '{namn} spände byns första trumma. Nu kan man sjunga och spela till den vid scenen.' } },
  benflojt: { namn: 'Benflöjt', skaffa: RECEPT.benflojt, vikt: 0.5, stack: 1, mapp: 'Redskap', slits: 0.0003, redskap: true, trasig: { stat: 'benflojterTrasiga', text: 'Benflöjten sprack.' },
    gors: { text: 'Skär hål i ett ben till en flöjt med {verktyg}.', stat: 'benflojterGjorda', forsta: '{namn} skar byns första benflöjt. Nu kan man spela vid scenen.' } },
  lyra: { namn: 'Lyra', skaffa: RECEPT.lyra, vikt: 1.5, stack: 1, mapp: 'Redskap', slits: 0.0003, redskap: true, trasig: { stat: 'lyrorTrasiga', text: 'Lyrans ram sprack.' },
    gors: { text: 'Täljer en lyra av trä med {verktyg} och spänner strängar av rep.', stat: 'lyrorGjorda', forsta: '{namn} gjorde byns första lyra. Sången till den gör de som lyssnar gladare än något annat.' } },
  // benspaden (steg 2.7.2): tre ben som ett blad, surrade med rep vid en gren, görs vid slöjdbänken. Med den grävs latrinen
  // (stationer.ts) och rötterna fortare (samla i handlingar.ts)
  skold: { namn: 'Sköld', bildyta: true, hanger: 'balte', skaffa: RECEPT.skold, vikt: 3, stack: 1, mapp: 'Redskap', slits: 0.0005, redskap: true, gors: { text: 'Gör en sköld.', stat: 'skoldarGjorda', forsta: '{namn} gjorde byns första sköld.' }, trasig: { stat: 'skoldarTrasiga', text: '{namn}s sköld gick sönder.' } }, // steg 8.7.3
  bage: { namn: 'Pilbåge', hanger: 'axel', skaffa: RECEPT.bage, vikt: 1, hander: 2, stack: 1, mapp: 'Redskap', slits: 0.0003, redskap: true, gors: { text: 'Gör en pilbåge.', stat: 'bagarGjorda', forsta: '{namn} gjorde byns första pilbåge.' }, trasig: { stat: 'bagarTrasiga', text: '{namn}s båge gick sönder.' } }, // steg 8.7.6
  slunga: { namn: 'Slunga', hanger: 'balte', skaffa: RECEPT.slunga, vikt: 0.2, stack: 1, mapp: 'Redskap', slits: 0.0003, redskap: true, gors: { text: 'Gör en slunga.', stat: 'slungorGjorda', forsta: '{namn} gjorde byns första slunga.' }, trasig: { stat: 'slungorTrasiga', text: '{namn}s slunga gick sönder.' } },
  horn: { namn: 'Horn', ett: true, hanger: 'balte', skaffa: RECEPT.horn, vikt: 0.5, stack: 1, mapp: 'Redskap', slits: 0.0001, redskap: true, gors: { text: 'Gör ett horn.', stat: 'hornGjorda', forsta: '{namn} gjorde byns första horn.' }, trasig: { stat: 'hornTrasiga', text: '{namn}s horn gick sönder.' } }, // steg 8.7.11
  pilar: { namn: 'Pilar', skaffa: RECEPT.pilar, vikt: 0.1, stack: 20, mapp: 'Redskap' },
  skara: { namn: 'Skära', hanger: 'balte', skaffa: RECEPT.skara, vikt: 0.5, stack: 1, mapp: 'Redskap', slits: 0.0003, redskap: true, trasig: { stat: 'skarorTrasiga', text: '{namn}s skära gick sönder.' },
    gors: { text: 'Fäster en vass flintegg på ett krokigt skaft med rep.', stat: 'skarorGjorda', forsta: '{namn} gjorde byns första skära. Med den slås ängen till hö åt djuren.' } }, // steg 9.8.9
  benspade: { namn: 'Benspade', hanger: 'balte', skaffa: RECEPT.benspade, vikt: 1, stack: 1, mapp: 'Redskap', slits: 0.0003, redskap: true, trasig: { stat: 'benspadarTrasiga', text: '{namn}s benspade gick sönder.' },
    gors: { text: 'Surrar ihop en benspade av ben, rep och en gren.', stat: 'benspadarGjorda', forsta: '{namn} gjorde byns första benspade av tre ben. Med den gräver man fram rötter fortare, och gropar.' } },
  // maten som grillats (steg 2.8.1, RATTER i matlagning.ts): en enkel rätt som håller längre än den råa och äts först
  grillfisk: { vikt: 0.4, namn: 'Grillad fisk', niva: 'enkel', kat: 'grillat', skaffa: RECEPT.grillfisk, stack: 25, ruta: 75, mapp: 'Mat', mat: 0.5, naring: { protein: 2, fett: 0.8, mineral: 0.7, energi: 0.6, vitamin: 0.3 }, haller: 2 },
  grillkott: { vikt: 0.4, namn: 'Grillat kött', niva: 'enkel', kat: 'grillat', ett: true, skaffa: RECEPT.grillkott, stack: 25, ruta: 75, mapp: 'Mat', mat: 0.6, naring: { protein: 2, fett: 1, energi: 0.8, mineral: 0.6, vitamin: 0.3 }, haller: 3 },
  // det torkade köttet och den torkade fisken (steg 2.8.2, TORKAS i matlagning.ts): håller så länge något får hålla i lagret
  // (LAGER.maxDygn) och äts sist
  torrkott: { vikt: 0.2, namn: 'Torkat kött', niva: 'enkel', ett: true, skaffa: RECEPT.torrkott, stack: 25, ruta: 75, mapp: 'Mat', mat: 8, naring: { protein: 2, fett: 1, energi: 0.8, mineral: 0.6, vitamin: 0.2 }, haller: 20 },
  torrfisk: { vikt: 0.2, namn: 'Torkad fisk', niva: 'enkel', skaffa: RECEPT.torrfisk, stack: 25, ruta: 75, mapp: 'Mat', mat: 7, naring: { protein: 2, fett: 0.8, mineral: 0.7, energi: 0.6, vitamin: 0.2 }, haller: 20 },
  // den torkade svampen och de torkade äpplena (steg 13.6.1): mättar och ger näring som de färska, håller som det torkade köttet och äts efter det färska
  // surkålen och surfisken (steg 13.6.2): syrade i en stor lerkruka, håller som det torkade; surkålen ger nästan kålens vitaminer
  surkal: { vikt: 0.5, namn: 'Surkål', niva: 'enkel', skaffa: RECEPT.surkal, stack: 25, ruta: 75, mapp: 'Mat', mat: 7.1, naring: { vitamin: 1.6, mineral: 0.8, energi: 0.6, protein: 0.3, fett: 0.1 }, haller: 20 },
  surfisk: { vikt: 0.4, namn: 'Surfisk', niva: 'enkel', skaffa: RECEPT.surfisk, stack: 25, ruta: 75, mapp: 'Mat', mat: 7.05, naring: { protein: 2, fett: 0.8, mineral: 0.7, energi: 0.6, vitamin: 0.2 }, haller: 20 },
  torrsvamp: { vikt: 0.1, namn: 'Torkad svamp', niva: 'enkel', skaffa: RECEPT.torrsvamp, stack: 25, ruta: 75, mapp: 'Mat', mat: 7.2, naring: { protein: 0.6, mineral: 0.8, vitamin: 1, energi: 0.5, fett: 0.1 }, haller: 20 },
  torrappel: { vikt: 0.1, namn: 'Torkade äpplen', niva: 'enkel', skaffa: RECEPT.torrappel, stack: 25, ruta: 75, mapp: 'Mat', mat: 7.4, naring: { vitamin: 1.6, energi: 0.9, mineral: 0.3 }, haller: 20 },
  // vattensäcken (steg 2.10.1): ett skinn som sys ihop till en säck vid slöjdbänken med bensylen. Med den hämtar man vatten
  // åt den som inte kan gå (torst.ts), och senare till fälten. Den tar en hand
  talgljus: { namn: 'Talgljus', ett: true, skaffa: RECEPT.talgljus, vikt: 0.3, stack: 10, mapp: 'Redskap', slits: 0.0003, redskap: true,
    gors: { text: 'Doppar en veke av torrt gräs i smält talg tills den blivit ett ljus.', stat: 'ljusGjorda', forsta: '{namn} gjorde byns första talgljus. Det står på bordet inne och lyser upp rummet på kvällen.' } },
  // vaxljuset (steg 10.10.24, ljus.ts): i samma grupp som talgljuset, så det står på samma möbler och räknas i samma mål
  vaxljus: { namn: 'Vaxljus', ett: true, skaffa: RECEPT.vaxljus, vikt: 0.3, stack: 10, mapp: 'Redskap', slits: 0.0003, redskap: true, grupp: 'talgljus',
    gors: { text: 'Doppar en veke av torrt gräs i smält bivax tills den blivit ett ljus.', stat: 'vaxljusGjorda', forsta: '{namn} gjorde byns första vaxljus. Det brinner dubbelt så länge som ett talgljus.' } },
  fackla: { namn: 'Fackla', skaffa: RECEPT.fackla, vikt: 1, hander: 1, stack: 5, mapp: 'Redskap', slits: 0.0003, redskap: true,
    gors: { text: 'Klyver en gren i toppen och sätter näver i klykan till en fackla.', stat: 'facklorGjorda', forsta: '{namn} gjorde byns första fackla. Med den kan man gå ut i mörkret och se vart man går.' } }, // brinner FACKLA.brinnTim timmar och bärs tänd i en hand (ljus.ts, steg 6.3.6)
  // sländan (steg 7.7.8): med den spinner man lin till tråd var som helst, och i vävstolen fortare (steg 7.7.9)
  slanda: { namn: 'Slända', hanger: 'balte', skaffa: RECEPT.slanda, vikt: 0.3, stack: 5, mapp: 'Redskap', slits: 0.002, redskap: true, trasig: { stat: 'slandorTrasiga', text: '{namn}s slända gick sönder.' },
    gors: { text: 'Gör en slända av en pinne och en tyngd av sten.', stat: 'slandorGjorda', forsta: '{namn} gjorde byns första slända. Med den spinner man lin till tråd var som helst.' } },
  vattensack: { namn: 'Vattensäck', hanger: 'axel', skaffa: RECEPT.vattensack, vikt: 2, klunkar: 8, hander: 1, stack: 1, mapp: 'Redskap', slits: 0.0003, redskap: true, kar: { rymmer: 1, den: 'säcken', en: 'vattensäcken' }, trasig: { stat: 'vattensackarTrasiga', text: '{namn}s vattensäck gick sönder.' },
    gors: { text: 'Syr en vattensäck av skinn.', stat: 'vattensackarGjorda', forsta: '{namn} sydde byns första vattensäck. Med den kan man bära vatten till den som inte kan gå.' } },
  // fröna (steg 2.10.2, odling.ts): tas med från de vilda grödorna när man samlar, rovfrön från den vilda rovan och ärtfrön
  // (artfron, sist i registret) från de vilda ärterna (steg 3.10.23.8; rovfröna hette frön förut och har deras plats). De kan
  // inte ätas, och de sås på fälten
  rovfron: { vikt: 0.05, namn: 'Rovfrön', skaffa: { act: 'samla' }, stack: 50, mapp: 'Material', haller: 20 }, // förstörs som maten: nästan inte i kylan, så att de klarar istiden (steg 2.12.2)
  // grödorna från fälten (steg 2.10.3, odling.ts). Rovorna håller en vinter i lagret, de torkade ärterna flera år. Ärterna har
  // kornets plats och tal (steg 3.10.23.8), men mer protein och mindre energi
  rovor: { vikt: 0.3, namn: 'Rovor', skaffa: { tid: 0.2, tek: 'odling' }, stack: 25, ruta: 75, mapp: 'Mat', mat: 6, naring: { energi: 1.4, vitamin: 1, mineral: 0.6, protein: 0.2, fett: 0.1 }, haller: 8 },
  arter: { vikt: 0.2, namn: 'Ärter', skaffa: { tid: 0.25, tek: 'odling' }, stack: 25, ruta: 75, mapp: 'Mat', mat: 6.5, naring: { protein: 1.6, energi: 1.4, mineral: 0.7, vitamin: 0.4, fett: 0.1 }, haller: 20 }, // håller så länge något får hålla (LAGER.maxDygn), men det torkade äts sist
  // toa-högen (steg 2.10.5): en toa-fläck på marken (FLACKAR i smuts.ts), som går att trycka på. Den bleknar bort av sig själv
  toa: { vikt: 2, namn: 'Avträdeshög', mark: true },
  artfron: { vikt: 0.05, namn: 'Ärtfrön', skaffa: { act: 'samla' }, stack: 50, mapp: 'Material', haller: 20 }, // fröna från de vilda ärterna (steg 3.10.23.8), som rovfröna
  // silvret (steg 4.4.1.3, handel.ts): det enda som är pengar. Det kommer med handlarna och är värt en arbetstimme styck. Det
  // byts bara med handlaren än; silver mellan byborna kommer i steg 9.5.1.2
  silver: { namn: 'Silver', ett: true, varde: 1, pengar: true, vikt: 0.005, stack: 200, mapp: 'Silver', brinnerInte: true },
  // virket (steg 4.5.5.2): kluvna stockar som klyvs ur de fällda stammarna med yxa (klyva i handlingar.ts). Stationerna och
  // möblerna byggs av virke; veden är bränsle och små saker
  virke: { namn: 'Virke', ett: true, skaffa: { act: 'klyva', tek: 'yxa' }, stack: 2, vikt: 16, lyft: true, mapp: 'Material', slits: 0.0002, blir: { k: 'ved', per: 5 } },
  // nävern (steg 6.3.3, eld.ts): täljs ur en ved med kniv eller yxa när elden ska tändas, fyra av en ved; en näver ersätter höet och tar lättare eld
  naver: { vikt: 0.1, namn: 'Näver', skaffa: RECEPT.naver, stack: 50, mapp: 'Bränsle', slits: 0.0006 },
  // styckdelen (steg 6.6.1, styckning.ts): en bit av ett stort djur som var för tungt att bära helt och styckades där det
  // föll. Delarna är fortfarande vilt och slaktas vid slaktbänken (raden vargdel i DJUR, redskap.ts)
  vargdel: { namn: 'Vargstycke', ett: true, skaffa: { act: 'jakt' }, vikt: 18, stack: 1, mapp: 'Material', haller: 3 },
  vildsvin: { vikt: 80, namn: 'Fällt vildsvin', ett: true, skaffa: { act: 'jakt' }, stack: 1, mapp: 'Material', haller: 3 }, // steg 10.10.4: styckas i tre stycken
  vildsvindel: { namn: 'Vildsvinsstycke', ett: true, skaffa: { act: 'jakt' }, vikt: 27, lyft: true, stack: 1, mapp: 'Material', haller: 3 }, // bärs ett i taget med båda händerna
  radjurdel: { namn: 'Rådjursstycke', ett: true, skaffa: { act: 'jakt' }, vikt: 13, stack: 1, mapp: 'Material', haller: 3 },
  bjorndel: { namn: 'Björnstycke', ett: true, skaffa: { act: 'jakt' }, vikt: 42, stack: 1, mapp: 'Material', haller: 3 }, // steg 6.6.6
  korn: { namn: 'Korn', ett: true, skaffa: { tid: 0.25, tek: 'sadesodling' }, stack: 50, vikt: 0.05, mapp: 'Material', haller: 20 }, // säden (steg 9.6.11): köps av handlarna, sås och blir gröt
  malt: { namn: 'Malt', ett: true, skaffa: RECEPT.malt, stack: 50, vikt: 0.05, mapp: 'Material', haller: 20 }, // kornet som grott och torkat (steg 9.6.13): till ölet
  // braxen och sik (steg 9.6.17, fisk.ts): fångas mest i nätet och rensas till eget kött
  braxen: { vikt: 1.5, namn: 'Braxen', skaffa: { act: 'fiske' }, stack: 25, ruta: 75, mapp: 'Mat', mat: 2.3, naring: { protein: 1.9, fett: 0.9, mineral: 0.8, energi: 0.7, vitamin: 0.3 }, ra: true, haller: 1 },
  sik: { vikt: 1, namn: 'Sik', skaffa: { act: 'fiske' }, stack: 25, ruta: 75, mapp: 'Mat', mat: 1.3, naring: { protein: 2, fett: 1.4, mineral: 0.7, energi: 0.8, vitamin: 0.6 }, ra: true, haller: 1 },
  braxkott: { vikt: 0.5, namn: 'Braxenkött', ett: true, skaffa: RECEPT.braxkott, stack: 25, ruta: 75, mapp: 'Mat', mat: 1, naring: { protein: 1.9, fett: 0.9, mineral: 0.8, energi: 0.7, vitamin: 0.3 }, ra: true, haller: 1 },
  sikkott: { vikt: 0.5, namn: 'Sikkött', ett: true, skaffa: RECEPT.sikkott, stack: 25, ruta: 75, mapp: 'Mat', mat: 1, naring: { protein: 2, fett: 1.4, mineral: 0.7, energi: 0.8, vitamin: 0.6 }, ra: true, haller: 1 },
  lok: { vikt: 0.1, namn: 'Lök', skaffa: { act: 'samla' }, stack: 25, ruta: 75, mapp: 'Mat', mat: 5.5, naring: { vitamin: 1.3, mineral: 0.6, energi: 0.6, protein: 0.2, fett: 0.1 }, haller: 10 }, // vildlöken (steg 9.6.20): smak i maten, och lökarna sätts på fältet
  brod: { vikt: 0.4, namn: 'Bröd', niva: 'enkel', kat: 'brod', ett: true, skaffa: RECEPT.brod, stack: 25, ruta: 75, mapp: 'Mat', mat: 5.8, naring: { energi: 1.7, protein: 0.6, mineral: 0.6, vitamin: 0.4, fett: 0.2 }, haller: 6 }, // brödet (steg 9.6.23): håller längre än annan lagad mat
  mjol: { namn: 'Mjöl', ett: true, skaffa: RECEPT.mjol, stack: 50, vikt: 0.05, mapp: 'Material', haller: 20 }, // mjölet (steg 9.6.22): malet korn som går att spara
  // saltet (steg 9.6.19): en handelsvara från byarna vid havet; saltat kött och saltad fisk håller längre, och saltet fyller mineralerna
  salt: { namn: 'Salt', ett: true, varde: 2, stack: 50, vikt: 0.05, mapp: 'Material' },
  saltfisk: { vikt: 0.4, namn: 'Saltad fisk', niva: 'enkel', skaffa: RECEPT.saltfisk, stack: 25, ruta: 75, mapp: 'Mat', mat: 6.95, naring: { protein: 2, fett: 0.8, mineral: 1.4, energi: 0.6, vitamin: 0.2 }, haller: 20 },
  saltkott: { vikt: 0.4, namn: 'Saltat kött', niva: 'enkel', ett: true, skaffa: RECEPT.saltkott, stack: 25, ruta: 75, mapp: 'Mat', mat: 6.97, naring: { protein: 2, fett: 1, energi: 0.8, mineral: 1.3, vitamin: 0.2 }, haller: 20 },
  // resterna (steg 9.7.5, rester.ts): ruttnar bort, och ger smuts så länge de ligger i byn
  slaktrens: { vikt: 0.5, namn: 'Slaktrens', stack: 25, ruta: 50, mapp: 'Material', haller: 2 },
  vaxtrest: { vikt: 0.5, namn: 'Växtrester', stack: 25, ruta: 50, mapp: 'Material', haller: 4 },
  kompost: { vikt: 1, namn: 'Kompost', skaffa: { av: { slaktrens: 10 }, min: 2, slag: 'liten' }, stack: 25, ruta: 50, mapp: 'Material' }, // färdig kompost (steg 9.7.6): gödslar fältet
  // kålen och bönorna (steg 9.7.8, odling.ts): nya grödor, med fröna från handlarna
  kal: { vikt: 1, namn: 'Kål', skaffa: { tid: 0.25, tek: 'odling' }, stack: 25, ruta: 75, mapp: 'Mat', mat: 5.2, naring: { vitamin: 1.8, mineral: 0.8, energi: 0.7, protein: 0.3, fett: 0.1 }, haller: 6 },
  bonor: { vikt: 0.2, namn: 'Bönor', skaffa: { tid: 0.25, tek: 'odling' }, stack: 25, ruta: 75, mapp: 'Mat', mat: 6.6, naring: { protein: 1.8, energi: 1.3, mineral: 0.7, vitamin: 0.4, fett: 0.2 }, haller: 20 },
  kalfron: { namn: 'Kålfrön', skaffa: { tid: 0.25, tek: 'odling' }, stack: 50, vikt: 0.05, mapp: 'Material', haller: 20 },
  jordgubbar: { vikt: 0.2, namn: 'Jordgubbar', skaffa: { tid: 0.3, tek: 'odling' }, stack: 25, ruta: 75, mapp: 'Mat', mat: 3.5, naring: { vitamin: 1.4, energi: 0.9, mineral: 0.4, fett: 0.1 }, haller: 2 }, // steg 9.7.9: mättar lite men gör folk glada
  jordgubbsplanta: { namn: 'Jordgubbsplanta', varde: 1, stack: 25, vikt: 0.1, mapp: 'Material', haller: 20 },
  appel: { vikt: 0.2, namn: 'Äpplen', skaffa: { tid: 0.3, tek: 'odling' }, stack: 25, ruta: 75, mapp: 'Mat', mat: 3.8, naring: { vitamin: 1.6, energi: 0.9, mineral: 0.3 }, haller: 8 }, // steg 9.7.13
  ull: { namn: 'Ull', stack: 20, vikt: 0.2, mapp: 'Material' }, // klipps av fåren (steg 9.8.5, boskap.ts)
  levfar: { namn: 'Levande får', levande: true, ett: true, stack: 1, vikt: 0, mapp: 'Material' }, levget: { namn: 'Levande get', levande: true, stack: 1, vikt: 0, mapp: 'Material' }, levko: { namn: 'Levande ko', levande: true, stack: 1, vikt: 0, mapp: 'Material' }, // kon (steg 10.10.1)
  levoxe: { namn: 'Levande oxe', levande: true, stack: 1, vikt: 0, mapp: 'Material' }, levhast: { namn: 'Levande häst', levande: true, stack: 1, vikt: 0, mapp: 'Material' }, kulting: { namn: 'Kulting', levande: true, stack: 1, vikt: 0, mapp: 'Material' }, slaktgris: { vikt: 60, namn: 'Slaktad gris', stack: 1, mapp: 'Material', haller: 3 }, // grisen (steg 10.10.13) // dragdjuren (steg 10.10.3)
  levhons: { namn: 'Höna', levande: true, stack: 20, vikt: 0, mapp: 'Material' }, // köps av handlaren och blir ett djur (steg 9.8.5)
  appelplanta: { namn: 'Äppelplanta', varde: 2, stack: 10, vikt: 0.5, mapp: 'Material', haller: 20 },
  bivax: { namn: 'Bivax', ett: true, stack: 30, vikt: 0.2, mapp: 'Material' }, // de tomma vaxkakorna som skärs bort när bikupan skattas (steg 10.10.20): blir vaxljus
  honung: { vikt: 0.3, namn: 'Honungskaka', skaffa: { act: 'samla' }, stack: 25, ruta: 75, mapp: 'Mat', mat: 6, naring: { energi: 2.2, vitamin: 0.2, mineral: 0.2 } }, // steg 10.7.25: vaxkakan med honungen i, från vildbin i skogen; ruttnar inte
  notter: { vikt: 0.1, namn: 'Hasselnötter', skaffa: { act: 'samla' }, stack: 50, ruta: 100, mapp: 'Mat', mat: 6.8, naring: { fett: 2, protein: 1.2, energi: 1.2, mineral: 0.8, vitamin: 0.3 }, haller: 20 }, // steg 9.7.14: håller länge
  // det rökta (steg 9.6.8, matlagning.ts): håller som det torkade och smakar lite bättre
  rokfisk: { vikt: 0.3, namn: 'Rökt fisk', niva: 'enkel', skaffa: RECEPT.rokfisk, stack: 25, ruta: 75, mapp: 'Mat', mat: 6.8, naring: { protein: 2, fett: 0.8, mineral: 0.7, energi: 0.6, vitamin: 0.2 }, haller: 20 },
  rokkott: { vikt: 0.3, namn: 'Rökt kött', niva: 'enkel', ett: true, skaffa: RECEPT.rokkott, stack: 25, ruta: 75, mapp: 'Mat', mat: 6.9, naring: { protein: 2, fett: 1, energi: 0.8, mineral: 0.6, vitamin: 0.2 }, haller: 20 },
  // rätterna som kokas i lerkrukan (steg 9.6.3, ratter.ts): en rad per huvudingrediens, kategori och nivå
  ...rattSaker(),
  ulltrad: { namn: 'Ulltråd', skaffa: RECEPT.ulltrad, stack: 25, vikt: 0.1, mapp: 'Material' }, // steg 9.8.14: ullen spinns som linet
  ylle: { namn: 'Ylletyg', ett: true, skaffa: RECEPT.ylle, stack: 10, vikt: 0.6, mapp: 'Material' }, // och vävs i vävstolen
  lovkarve: { namn: 'Lövkärve', skaffa: { tid: 0.25, act: 'hamla' }, stack: 25, vikt: 0.3, mapp: 'Bränsle', slits: 0.006 }, // steg 9.8.16: skotten med lövet från ett hamlat träd, som djuren äter som hö
  // torven (steg 12.1.3, torv.ts): grävs blöt i myren och torkar till torv; en torv värmer som en halv ved
  torv: { namn: 'Torv', skaffa: { tid: 0.05 }, stack: 20, vikt: 0.5, mapp: 'Bränsle', get bransle() { return TORV.varde; } }, // läses när det behövs: myr.ts laddas efter registret
  blottorv: { namn: 'Blöt torv', skaffa: { tid: 0.03 }, stack: 20, vikt: 1, mapp: 'Bränsle', get bransle() { return TORV.varde; }, blot: true },
  malm: { namn: 'Malm', skaffa: { tid: 0.1 }, stack: 10, vikt: 4, mapp: 'Sten', brinnerInte: true }, // steg 12.1.2: grävs i myren (malm.ts)
  jarn: { namn: 'Järn', ett: true, skaffa: { tid: 0.5 }, stack: 20, vikt: 2, mapp: 'Sten', brinnerInte: true }, // steg 12.2.3: blåses i blästerugnen (brann.ts)
  jarnskrot: { namn: 'Järnskrot', ett: true, skaffa: { tid: 0.25 }, stack: 20, vikt: 1, mapp: 'Sten', brinnerInte: true }, // steg 12.2.7: blir kvar när en järnsak går sönder, och smids om till järn
  // järnredskapen (steg 12.2.6, jarnsaker.ts): i redskapens grupper med högre rang än stensaken, smids i smedjan
  // järnvapnen (steg 12.2.8, jarnsaker.ts): järnspjutet smids, järnskölden görs vid snickarbänken
  jarnspjut: { namn: 'Järnspjut', hanger: 'axel', ett: true, grupp: 'spjut', rang: 1, skaffa: RECEPT.jarnspjut, vikt: 2.5, stack: 1, mapp: 'Redskap', slits: 0.0002, redskap: true, trasig: { stat: 'jarnspjutTrasiga', text: '{namn}s järnspjut gick sönder.' } },
  jarnskold: { namn: 'Järnsköld', bildyta: true, hanger: 'balte', grupp: 'skold', rang: 1, skaffa: RECEPT.jarnskold, vikt: 4, stack: 1, mapp: 'Redskap', slits: 0.0003, redskap: true, gors: { text: 'Gör en rundsköld med järnbuckla och läderkant.', stat: 'jarnskoldarGjorda', forsta: '{namn} gjorde byns första järnsköld, med en buckla av järn mitt på.' } },
  isborr: { namn: 'Isborr', hanger: 'balte', skaffa: RECEPT.isborr, vikt: 2, stack: 1, mapp: 'Redskap', slits: 0.0001, redskap: true }, // steg 12.2.11: borrar genom den tjockaste isen, smids i smedjan
  sag: { namn: 'Såg', hanger: 'balte', grupp: 'sag', skaffa: RECEPT.sag, vikt: 1.5, stack: 1, mapp: 'Redskap', slits: 0.0001, redskap: true }, // steg 12.5.1: handsågen ligger vid klyvplatsen, smids i smedjan
  ullsax: { namn: 'Ullsax', hanger: 'balte', grupp: 'ullsax', skaffa: RECEPT.ullsax, vikt: 0.5, stack: 1, mapp: 'Redskap', slits: 0.0001, redskap: true }, // steg 12.5.2: klipper fåren, smids i smedjan
  jarnnal: { namn: 'Järnnål', grupp: 'nal', rang: 1, skaffa: RECEPT.jarnnal, vikt: 0.05, stack: 1, mapp: 'Redskap', slits: 0.000125, redskap: true, trasig: { stat: 'jarnnalarTrasiga', text: '{namn}s järnnål gick av.' } }, // steg 12.5.3: en bättre bennål som håller fyra gånger så länge, smids i smedjan
  jarnhacka: { namn: 'Järnhacka', hanger: 'axel', grupp: 'jarnhacka', skaffa: RECEPT.jarnhacka, vikt: 2, stack: 1, mapp: 'Redskap', slits: 0.0001, redskap: true, trasig: { stat: 'jarnhackorTrasiga', text: '{namn}s järnhacka gick sönder.' } }, // steg 12.5.4: bryter byggsten, smids i smedjan
  jarngryta: { namn: 'Järngryta', skaffa: RECEPT.jarngryta, vikt: 4, stack: 1, mapp: 'Redskap', slits: 0.00004, redskap: true, trasig: { stat: 'jarngrytorTrasiga', text: '{namn}s järngryta rostade sönder.' } }, // steg 12.5.5: tar dubbel sats och spricker inte, smids i smedjan
  las: { namn: 'Lås', ett: true, skaffa: RECEPT.las, vikt: 0.5, stack: 10, mapp: 'Material', brinnerInte: true }, // steg 12.5.6: smids i smedjan och går in i den låsta dörren
  eldstal: { namn: 'Eldstål', ett: true, hanger: 'balte', skaffa: RECEPT.eldstal, vikt: 0.3, stack: 1, mapp: 'Redskap', slits: 0.00005, redskap: true, trasig: { stat: 'eldstalTrasiga', text: '{namn}s eldstål var slitet.' } }, // steg 12.2.12: tänddonet som slås mot flinta, smids i smedjan
  svard: { gravgava: true, namn: 'Svärd', ett: true, hanger: 'balte', skaffa: RECEPT.svard, vikt: 1.5, stack: 1, mapp: 'Redskap', slits: 0.0001, redskap: true }, // steg 12.2.9: byns första rena vapen, smids i smedjan
  jarnyxa: { namn: 'Järnyxa', hanger: 'balte', grupp: 'yxa', rang: 1, skaffa: RECEPT.jarnyxa, vikt: 1.5, stack: 1, mapp: 'Redskap', slits: 0.0001, redskap: true, trasig: { stat: 'jarnyxorTrasiga', text: '{namn}s järnyxa gick sönder.' } },
  jarnkniv: { gravgava: true, namn: 'Järnkniv', hanger: 'balte', grupp: 'kniv', rang: 1, skaffa: RECEPT.jarnkniv, vikt: 0.2, stack: 1, mapp: 'Redskap', slits: 0.00007, redskap: true, trasig: { stat: 'jarnknivarTrasiga', text: '{namn}s järnkniv gick sönder.' } },
  lie: { namn: 'Lie', hanger: 'axel', grupp: 'skara', rang: 1, skaffa: RECEPT.lie, vikt: 2, stack: 1, mapp: 'Redskap', slits: 0.00007, redskap: true, trasig: { stat: 'liarTrasiga', text: '{namn}s lie gick sönder.' } },
  // oljelampan (steg 12.4.2, ljus.ts): en liten lampa av lera, som torkar och bränns som krukan, och en behållare för brännoljan (vatskor.ts)
  oljelampa: { namn: 'Oljelampa', skaffa: RECEPT.oljelampa, vikt: 0.3, stack: 1, mapp: 'Redskap', slits: 0.0002, redskap: true, kar: { rymmer: 1, den: 'lampan', en: 'oljelampan' }, trasig: { stat: 'lamporTrasiga', text: '{namn}s oljelampa sprack.' },
    gors: { text: 'Formar en liten oljelampa av lera.', stat: 'lamporGjorda', forsta: '{namn} formade byns första oljelampa av lera. Den ska torka och brännas i elden, och sedan brinner den på brännolja.' } },
  // osten (steg 12.4.7): mjölken ystad i en kruka vid elden; håller så länge något får hålla i lagret och mättar som torkat kött
  ost: { vikt: 0.5, namn: 'Ost', skaffa: RECEPT.ost, stack: 25, ruta: 75, mapp: 'Mat', mat: 8, naring: { protein: 2, fett: 2, energi: 0.6, mineral: 0.6, vitamin: 0.2 }, haller: 20 }, // håller så länge något får hålla i lagret (LAGER.maxDygn, steg 12.1.193)
  // fjäderpennan (steg 12.4.14, skrift.ts): ligger vid skrivpulpeten, och det som skrivs med den blir oftare bra; håller 20 blad
  penna: { namn: 'Fjäderpenna', skaffa: RECEPT.penna, vikt: 0.05, stack: 1, mapp: 'Redskap', slits: 0.0002, redskap: true, trasig: { stat: 'pennorTrasiga', text: '{namn}s fjäderpenna var utsliten.' },
    gors: { text: 'Skär en penna av en fjäder med {verktyg}.', stat: 'pennorGjorda', forsta: '{namn} skar byns första fjäderpenna. Med den skrivs bladen jämnare.' } },
  // tunnan (steg 12.4.6, tunna.ts): ett laggat kärl som rymmer 20 delar (kar.rymmer), där vinet och mjödet mognar längre
  tunna: { namn: 'Tunna', skaffa: RECEPT.tunna, vikt: 6, stack: 1, mapp: 'Redskap', slits: 0.00005, redskap: true, kar: { rymmer: 20, den: 'tunnan', en: 'en tunna' }, trasig: { stat: 'tunnorTrasiga', text: '{namn}s tunna sprack.' },
    gors: { text: 'Laggar en tunna av plankor och binder den med rep.', stat: 'tunnorGjorda', forsta: '{namn} laggade byns första tunna. I den mognar vinet längre än i krukan.' } },
  // pallen och stolen (steg 12.4.4, mobler.ts): sittplatserna vid bordet, i gruppen sate; stolen är den bättre
  stol: { namn: 'Stol', grupp: 'sate', rang: 1, skaffa: RECEPT.stol, vikt: 4, stack: 1, mapp: 'Redskap', slits: 0.0001, redskap: true,
    gors: { text: 'Fogar en stol med ryggstöd och en dyna av skinn och ull.', stat: 'stolarGjorda', forsta: '{namn} fogade byns första stol. Den är skönare att sitta på än pallen.' } },
  pall: { namn: 'Pall', grupp: 'sate', skaffa: RECEPT.pall, vikt: 2, stack: 1, mapp: 'Redskap', slits: 0.0001, redskap: true,
    gors: { text: 'Fogar en pall av en planka.', stat: 'pallarGjorda', forsta: '{namn} fogade byns första pall. Den är bättre att sitta på än stubben.' } },
  // snideriet (steg 16.3.19): ett par dörrposter och ett gavelhuvud, som får kvalitet som pallen och stolen; de sätts upp i nästa steg
  dorrposter: { namn: 'Snidade dörrposter', grupp: 'dorrpost', skaffa: RECEPT.dorrposter, vikt: 6, stack: 1, mapp: 'Redskap', slits: 0.0001, redskap: true,
    gors: { text: 'Snider ett par dörrposter med mönster.', stat: 'dorrposterSnidade', forsta: '{namn} snidade byns första dörrposter.' } },
  gavelhuvud: { namn: 'Gavelhuvud', ett: true, grupp: 'gavel', skaffa: RECEPT.gavelhuvud, vikt: 3, stack: 1, mapp: 'Redskap', slits: 0.0001, redskap: true,
    gors: { text: 'Snider ett djurhuvud till gaveln.', stat: 'gavelhuvudenSnidade', forsta: '{namn} snidade byns första gavelhuvud.' } },
  // dryckeshornet (steg 13.4.1, rus.ts): den som dricker öl, mjöd eller vin dricker ur sitt eget horn eller byns, och hornet slits för varje dryck
  dryckeshorn: { namn: 'Dryckeshorn', ett: true, skaffa: RECEPT.dryckeshorn, vikt: 0.3, stack: 1, mapp: 'Redskap', redskap: true, trasig: { stat: 'dryckeshornTrasiga', text: '{namn}s dryckeshorn sprack.' },
    gors: { text: 'Skrapar ur ett djurhorn till ett dryckeshorn.', stat: 'dryckeshornGjorda', forsta: '{namn} gjorde byns första dryckeshorn av ett djurhorn.' } },
  // giftsvampen (steg 15.6.1, syner.ts): giftig rå, och torkad på ställningen ett rusmedel som ger syner
  giftsvamp: { namn: 'Giftsvamp', skaffa: { act: 'samla' }, stack: 25, vikt: 0.1, mapp: 'Material', haller: 3 },
  torrgiftsvamp: { namn: 'Torkad giftsvamp', skaffa: RECEPT.torrgiftsvamp, stack: 25, vikt: 0.1, mapp: 'Material', haller: 20 },
  // bolmörten (steg 15.6.2, syner.ts): plantan med fröna, som kokas i örtköket till en dryck eller läggs i ölet; den är sitt eget utsäde i krukan
  bolmort: { namn: 'Bolmört', skaffa: { act: 'samla' }, stack: 25, vikt: 0.1, mapp: 'Material', haller: 10 },
  // banret (steg 15.5.12, baner.ts): byns flagga vävd av ylle på en stång. Det ägs av byn och hänger vid högsätet i långhuset
  baner: { namn: 'Baner', ett: true, skaffa: RECEPT.baner, vikt: 3, stack: 1, mapp: 'Redskap', slits: 0.0001, redskap: true, trasig: { stat: 'banerTrasiga', text: 'Byns baner gick sönder.' },
    gors: { text: 'Väver ett baner med byns flagga och sätter det på en stång.', stat: 'banerGjorda', forsta: '{namn} vävde byns första baner och satte det på en stång.' } },
  jarnpilar: { namn: 'Järnpilar', grupp: 'pilar', rang: 1, skaffa: RECEPT.jarnpilar, vikt: 0.1, stack: 20, mapp: 'Redskap' }, // steg 13.4.2: skadar mer än flintpilen, och skytten tar dem först (strid.ts)
} satisfies Record<string, SakDef>;

type Sak = keyof typeof DEF;
export const SAKER: Record<string, SakDef | undefined> = DEF;
// en rätt (kat) heter efter huvudingrediensen och kategorin, med måltidens nivå efter: "Fiskgryta · Fin", "Grillad gädda · Enkel"
for (const k in SAKER) { const d = SAKER[k]!; if (d.kat && d.niva) d.namn = `${d.namn} · ${MALTIDSNIVA[d.niva].namn}`; }
// måltidens nivå på en sak man äter (steg 9.6.2 och 16.3.102): fältet niva i registret, annars är den rå
export const maltidsNiva = (k: string): Maltidsniva => SAKER[k]?.niva ?? 'ratt';
const NIVA_ORDNING: Maltidsniva[] = ['ratt', 'enkel', 'lagad', 'fin', 'fest'];
// den högsta nivån i det som ätits (per = av varje slag, behov.ts)
export function basta(per: Record<string, number>): Maltidsniva {
  let b: Maltidsniva = 'ratt';
  for (const k in per) if (per[k] > 0 && NIVA_ORDNING.indexOf(maltidsNiva(k)) > NIVA_ORDNING.indexOf(b)) b = maltidsNiva(k);
  return b;
}
export const SAK_LIST = Object.keys(DEF) as Sak[];
// det som går att använda i stället för en sak (som i SAKER, steg 13.6.1): saken och de som ersätter den, den egna först
export const ERSATT: Record<string, string[]> = {};
for (const k of SAK_LIST) { const m = SAKER[k]!.som; if (m) (ERSATT[m] ??= []).push(k); }
export const sak = (k: string) => SAKER[k];
// saken är pengar (fältet pengar, steg 16.3.120)
export const arPengar = (k: string) => !!SAKER[k]?.pengar;
// alla saker som är pengar, i registrets ordning (silvret först)
let pengarMinne: { n: number; k: string[] } | undefined;
export const pengarSlag = () => pengarMinne?.n === SAK_LIST.length ? pengarMinne.k : (pengarMinne = { n: SAK_LIST.length, k: SAK_LIST.filter(k => arPengar(k)) }).k;
// bränslet (steg 16.3.122): så mycket saken k värmer på elden, räknat i ved (fältet bransle; 0 = inget bränsle) ...
export const bransleOf = (k: string) => SAKER[k]?.bransle ?? 0;
// ... och alla saker med fältet, i den ordning de tas till elden: det torra före det blöta (fältet blot), och det som värmer mest
// först (ved, torv, grenar, blöt torv). Samma lista är VED-behovets slag (eld.ts); per = vad ett av varje värmer
let branslenN = -1, branslen: readonly string[] = [], branslenPer: Readonly<Record<string, number>> = {}; // räknade när registret hade branslenN saker (steg 16.3.652)
const raknaBranslen = () => {
  const k = SAK_LIST.filter(q => bransleOf(q) > 0).sort((a, b) => +!!SAKER[a]!.blot - +!!SAKER[b]!.blot || bransleOf(b) - bransleOf(a));
  branslen = k; branslenPer = Object.fromEntries(k.map(q => [q, bransleOf(q)])); branslenN = SAK_LIST.length;
};
export const bransleSlag = (): readonly string[] => { if (branslenN !== SAK_LIST.length) raknaBranslen(); return branslen; };
export const branslePer = (): Readonly<Record<string, number>> => { if (branslenN !== SAK_LIST.length) raknaBranslen(); return branslenPer; };
export const sakNamn = (k: string) => SAKER[k]?.namn ?? (k === 'hus' ? 'Hus' : k); // huset är ingen sak, men ligger som en symbol på filten vid ett husbyte (steg 7.2.12)
// namnet på ett ting: ett påbörjat redskap (paborjat.ts) heter som det ska bli
// färgen i namnet (farg.ts, steg 13.3.2): "Blå tunika av lin". Satt av farg.ts, så att filerna inte importerar varandra
export const namnKrok = { farg: (_t: { k: string; farg?: string }): string | undefined => undefined };
export const tingNamn = (t: { k: string; halv?: { gor: string }; farg?: string }) => t.halv ? `${sakNamn(t.halv.gor)} (inte klar)` : (t.farg && namnKrok.farg(t)) || sakNamn(t.k);

// vikten i kilo (steg 6.1.8 och 16.3.295): det som står på sakens rad. Allt som frågar vad något väger (händerna, bördan,
// stackarna, lastdjuren, kälken och vagnen, packningen) frågar här. Det som inte är en sak väger inget
export const viktOf = (k: string) => SAKER[k]?.vikt ?? 0;
// så många hela delar behållaren k rymmer (fältet kar, steg 16.3.140); en del när fältet saknas
export const karRymmerAv = (k: string) => SAKER[k]?.kar?.rymmer ?? 1;
// vad behållaren k heter i texten (fältet kar): den = "i säcken", en = "fyller vattensäcken"; annars namnet
export const karText = (k: string, f: 'den' | 'en') => SAKER[k]?.kar?.[f] ?? sakNamn(k).toLowerCase();
export const STACK: Record<string, number> = Object.fromEntries(SAK_LIST.filter(k => SAKER[k]!.stack).map(k => [k, SAKER[k]!.stack!]));
export const STACK_ORDER = Object.keys(STACK);
export const RUTA: Record<string, number> = Object.fromEntries(STACK_ORDER.map(k => [k, SAKER[k]!.ruta ?? STACK[k]])); // hur mycket som ryms på en ruta
const STACK_STD = 25; // stackens och rutans storlek för ett slag som saknar egen (gamla sparfiler, prov)
export const stackOf = (k: string) => STACK[k] ?? STACK_STD;
export const rutaOf = (k: string) => RUTA[k] ?? STACK_STD;
export { KOTTSLAG } from './recept';
export const FOOD = SAK_LIST.filter(k => SAKER[k]!.mat !== undefined).sort((a, b) => SAKER[a]!.mat! - SAKER[b]!.mat!) as string[]; // i den ordning de äts
// mat, redskap och grupp slås upp i mängder som byggs ur registret en gång: frågorna ställs miljontals gånger (steg 15.1.231)
// (redskapen byggs om när registret fått en rad, som bränslet och pengarna: en ny sak med fältet redskap räknas styckvis)
const MAT_SET = new Set<string>(FOOD), redskapSet = () => SAK_LIST.filter(k => !!SAKER[k]!.redskap);
let REDSKAP_SET = new Set<string>(redskapSet()), redskapN = SAK_LIST.length;
const GRUPP = new Map<string, string>(SAK_LIST.flatMap(k => SAKER[k]!.grupp !== undefined ? [[k, SAKER[k]!.grupp!] as [string, string]] : []));
export const isFood = (k: string) => MAT_SET.has(k);
export const isTool = (k: string) => (redskapN === SAK_LIST.length ? REDSKAP_SET : (redskapN = SAK_LIST.length, REDSKAP_SET = new Set<string>(redskapSet()))).has(k);
export const REDSKAP_SLAG = SAK_LIST.filter(isTool); // alla redskapsslag, i registrets ordning
export const gruppOf = (k: string) => GRUPP.get(k) ?? k;
// redskapens grupper (steg 12.2.5, Järnet: Järnsakerna): yxorna, knivarna och skärorna. Den som frågar efter gruppens namn
// (yxa, kniv, skara) får vilken sak som helst i gruppen (sakerna med grupp eller id lika med namnet), den bästa först
// (GORS i redskap.ts). Spjuten är en grupp sedan förut och frågas efter med sina slag (SPJUT i redskap.ts)
export const REDSKAPSGRUPPER: readonly string[] = ['yxa', 'kniv', 'skara', 'skold', 'nal']; // skölden: träskölden och järnskölden (steg 12.2.8); nålen: bennålen och järnnålen (steg 12.5.3)
export const iSlag = (tk: string, k: string) => tk === k || REDSKAPSGRUPPER.includes(k) && gruppOf(tk) === k;
export const KLAD_SLAG = SAK_LIST.filter(k => SAKER[k]!.klad); // klädesplaggen (steg 2.3.2)
// mappar i listan över allt byn äger; maten med det som håller längst först. summa = antalen läggs ihop på mappens rad
const MAPP_SUMMA = new Set(['Mat', 'Bränsle']);
export const FOLDERS: { namn: string; k: string[]; summa: boolean }[] = [...new Set(SAK_LIST.map(k => SAKER[k]!.mapp).filter(m => m))].map(namn => ({
  namn: namn!, k: SAK_LIST.filter(k => SAKER[k]!.mapp === namn).sort((a, b) => (SAKER[b]!.mat ?? 0) - (SAKER[a]!.mat ?? 0)), summa: MAPP_SUMMA.has(namn!),
}));
