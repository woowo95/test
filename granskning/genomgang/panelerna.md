# Panelerna och flikarna: 15 fynd som höll

Genomgångens Leta för delen panelerna: 50 påståenden prövades, 17 fynd, 15 höll mot prövaren. Sorteringen (dokumentet rättas, steg sist i 16.3 eller kort på Frågor och val) skrivs in här när den är gjord.

**panelerna-1** (stämmer inte, märkbart)  
Kod: `src/sim/trotext.ts, TROSTYCKEN och trosBerattelse (visas av troHtml i src/ui/flikar/religion.ts)`  
Dokumentet: "Stycket skrivs när saken händer och står kvar." (Spelaren och bilden, Kartbilden och panelerna, Tydligare gränssnitt: trons berättelse)  
Fynd: Inget stycke sparas. Hela berättelsen räknas om ur trons läge just nu varje gång den visas. När prästen är borta, en gud glöms, ett bud tas bort eller trons hus försvinner är stycket borta ur berättelsen, och namnstycket säger hur många som tror nu i stället för vilka de första troende var.  
Prövaren: trotext.ts säger själv 'Läser bara: inget sparas'. trosBerattelse filtrerar TROSTYCKEN på trons läge just nu (byId för prästen, heligaFor, troshusAv, tr.bud), och namnstycket räknar 'tror på den nu'. Dokumentet säger att stycket skrivs när saken händer och står kvar, och nämner de första troende. religion.ts visar bara denna text.

**panelerna-2** (saknas, märkbart)  
Kod: `src/ui/flikar/styre.ts, lagarDel (kortLag); src/sim/lagar.ts, FRAGOR.nylag.gor och interface Lag`  
Dokumentet: "Allt ska gå att klicka sig vidare i: en person leder till släkt, relationer, skador och gärningar; en legend till personen och vilka som fört minnet vidare; en lag till händelsen som orsakade den." (Spelaren och bilden, Statistik och djupdykning)  
Fynd: Lagen minns ingen händelse: fältet om får en fast text ur LAGAR, till exempel "stölderna" eller "en vinter med svält", lika varje gång lagen stiftas. Kortet visar den som ren text utan länk. Den som lade fram lagen står också som ren text och inte som pLink, trots att personen finns i koden.  
Prövaren: FRAGOR.nylag.gor sparar om: def.om, en fast text i LAGAR, och interface Lag har inget fält för en händelse. kortLag i styre.ts skriver esc(av.name) och esc(d.om) utan länk, fast personen hämtas med byId.

**panelerna-3** (delvis, litet)  
Kod: `src/ui/flikar/religion.ts, kultHtml (raden för tr.helgon)`  
Dokumentet: "Allt ska gå att klicka sig vidare i: en person leder till släkt, relationer, skador och gärningar; en legend till personen och vilka som fört minnet vidare; en lag till händelsen som orsakade den." (Spelaren och bilden, Statistik och djupdykning)  
Fynd: Helgonet, en död person med krönika och myt i fliken Tro, skrivs som "Helgonet Namn" i ren text. Personens id finns på helgonet (h.id), men raden har ingen länk till personen och säger inte vilka som bär minnet.  
Prövaren: kultHtml, rad 27 i religion.ts, är enda stället i src/ui som visar helgonen. Raden är 'Helgonet ' + esc(h.namn) med krönika och myt i title, utan pLink och utan vilka som bär minnet. Dokumentet säger att en legend leder till personen och dem som fört minnet vidare.

**panelerna-4** (stämmer inte, litet)  
Kod: `src/ui/flikar/seder.ts, sedFormat`  
Dokumentet: "en rad per upplevelse med upplevelsens symbol, en liten pil åt det håll den drar, lång som draget, och hur många som minns den som ett tal" (Vågen i sederna, läsbarheten) och "Det finns ingen summarad; hundradelarna står i listan som fälls ut, som "N av 100"." (Tydligare gränssnitt: Seder), båda i Spelaren och bilden  
Fynd: Talet efter pilarna är styrkan i hundradelar (Math.round(m * 100)), och antalet som minns står bara i förklaringen. Det är samma sak som steg 16.1.39 i Färdplanen beskriver. De två styckena i avsnittet är alltså gamla och behöver skrivas om. Även ?-texten i fliken säger fortfarande att raden visar "hur många som minns det".  
Prövaren: sedFormat visar styrkan i hundradelar och lägger antalet i förklaringen, som Färdplanens 16.1.39 säger. Avsnitten Vågen i sederna och Tydligare gränssnitt: Seder säger fortfarande att raden visar antalet och att hundradelarna bara står i listan. ?-texten i seder.ts rad 15 säger också 'hur många som minns det'. Koden är rätt efter steget; det är dokumentet och ?-texten som är gamla.

**panelerna-5** (stämmer inte, litet)  
Kod: `src/ui/flikar/grannar.ts, grannar.syns; src/ui/lage.ts, setByn`  
Dokumentet: "En blek sten går att trycka på och säger då vad som krävs: Tro när byn har fått sin första tro, Styre när byn har haft en ledare och Omvärlden när byn känner en klan eller har haft handlare eller rövare." (Spelaren och bilden, Tydligare gränssnitt: ramen)  
Fynd: syns börjar med !!s.varld, och setByn anropar medVarld för varje by som visas, så villkoret är alltid sant. Stenen är aldrig blek, kravtexten (krav) visas aldrig, och en ny by har fliken öppen från början. Texten eller villkoret behöver ändras.  
Prövaren: grannar.syns börjar med !!s.varld och setByn i lage.ts anropar medVarld(n) för varje by som visas. Villkoret är därför alltid sant, stenen är aldrig blek och krav visas aldrig. Koden gör det medvetet (kommentaren 'eller har en värld'), men dokumentets avsnitt om ramen säger något annat. Det räcker att rätta texten eller villkoret.

**panelerna-6** (delvis, märkbart)  
Kod: `src/ui/flikar/grannar.ts, forsvarHtml`  
Dokumentet: "Räknarna står under rubriken "Sedan byn grundades", nästa handlare väntas "om ungefär 2 år", och vaktraderna heter "Vaktade i natt" och "Vaktar nu"." (Spelaren och bilden, Tydligare gränssnitt: Omvärlden)  
Fynd: Bara raden "Vaktar nu" finns, byggd på dem som har uppgiften vakt just då. "Vaktade i natt" finns ingenstans i src/ui. På dagen, när ingen håller vakt, står det därför bara "ingen".  
Prövaren: forsvarHtml har bara raden 'Vaktar nu', byggd på task.act === 'vakt'. 'Vaktade i natt' finns inte i src/ui. Raden försvann i commit c290f56c (16.3.317), som tog bort listan över nattens vakter. Dokumentet och kontrollerna i src/test/scenarier/agande.ts (raderna 2043 och 2050) kräver den fortfarande.

**panelerna-7** (delvis, litet)  
Kod: `src/ui/panel.ts, VY, minnsVy och tillbaka; src/ui/flikar/kronika.ts, val; src/ui/flikar/tal.ts, talVal; src/ui/flikar/teknik.ts, tekSel`  
Dokumentet: "Panelen har en bakåtknapp som minns vad man tittat på, så att man kommer tillbaka dit." (Spelaren och bilden, Spalterna och knapparna)  
Fynd: VY minns delen i Styre, Omvärlden och personrutan men inte i de andra flikarna. Krönikans del, kategori och år, Byns tals del och den valda tekniken ligger i egna variabler utanför ui. Bakåt öppnar rätt flik men inte det man såg i den. En länk från Omvärlden till Krönikan skriver dessutom över kategorin och året man hade valt.  
Prövaren: VY i panel.ts har styreDel, omvDel och personDel men inte krönikans val (kronikaVal), talVal eller tekSel, som ligger utanför ui. tillbaka() återställer bara VY. Klicket på data-kkat-lank skriver över del, viktigt, kat och ar i kronikaVal. Bakåt ger rätt flik men inte det man såg i den.

**panelerna-8** (delvis, litet)  
Kod: `src/ui/graf.ts, GRAFER (raden eld) och talEnhet; rikSerier`  
Dokumentet: "Varje tal i förklaringen har sin enhet (procent, st, vågens symbol före rikedomen), axeln har 0 nere och det största värdet uppe, och att man trycker eller drar för värdet står en gång, under den första grafen." (Spelaren och bilden, Tydligare gränssnitt: Byns tal)  
Fynd: Grafen Trä på elden har varken enhet eller procent, så talet står naket. När rikedomens graf visar En sak används enheten rik för hela grafen, så ett antal av till exempel ved får vågens symbol för värde framför sig i stället för "st".  
Prövaren: Raden eld i GRAFER har varken enhet eller procent, så talEnhet ger ett naket tal. rik har enhet 'rik' för hela grafen, också när rikSerier visar En sak (r[5][k], ett antal), så antalet får vågens symbol. 16.1.103 nämner att Trä på elden saknar enhet men ändrar bara axelns topp.

**panelerna-9** (delvis, märkbart)  
Kod: `src/ui/hjalp.ts, BEHOV_LAG och lagstBehov (visas av renderPorts i src/ui/portratt.ts)`  
Dokumentet: "I porträttraden visar symbolen för det lägsta behovet vad som är fel." (Spelaren och bilden, Tydligare gränssnitt: personrutan)  
Fynd: Listan är skriven för hand med fyra rader: hunger, värme, hälsa och humör. Törst, vila, sällskap och toabehov finns inte med. Den som är farligt törstig eller utmattad får ingen symbol förrän hälsan eller humöret sjunkit under sin gräns.  
Prövaren: BEHOV_LAG har bara hunger, värme, hälsa och humör. Törst, vila, sällskap och toabehov prövas inte, och renderPorts har ingen annan källa. Dokumentet säger 'det lägsta behovet', och samma stycke räknar vätskan till behoven. Samma fynd som panelerna-2-3.

**panelerna-2-1** (stämmer inte, märkbart)  
Kod: `src/ui/borta.ts, BORTA_VIKT och vikt; src/sim/byte.ts, byteKlart; src/sim/brand.ts:393 och src/sim/sjukdom.ts:224`  
Dokumentet: Spelaren och bilden, Kartbilden och panelerna, Vad som är viktigt att berätta: "Krönikan, notiserna och sammanfattningen tar med det som betyder något för byn. Ett byte betyder något efter sitt värde: ett litet byte (under BYTE.stort, båda sidornas värde med kvaliteten) blir ingen rad, och över det växer vikten med värdet, så att det största bytet står bland de viktiga händelserna och vardagens byten aldrig gör det."  
Fynd: BORTA_VIKT är en egen lista bredvid KRONIKA_KAT och saknar bland annat k_brand, k_epidemi, sjukdom, k_tornado, k_flod, utflytt, strid och tro, som därför får vikten 1 (småsak). Varje byte i krönikan får minst 1 + 15 × 0,025, ungefär 1,4, så det minsta bytet som skrivs går före en brand, en epidemi och raden om hur tornadon eller översvämningen slutade.  
Prövaren: BORTA_VIKT saknar k_brand, k_epidemi, sjukdom, k_tornado och k_flod, och vikt() ger då 1. Raderna skrivs med kronikaBer utan egen vikt (brand.ts:393, sjukdom.ts:224). Ett byte skrivs från värdet 15 (BYTE.stort) och får minst 1 + 15 × 0,025, ungefär 1,4, så det går före branden och epidemin. Början av en motgång har vikten 6, så det gäller slutraden för tornadon och översvämningen, som fyndet säger.

**panelerna-2-2** (särfall, märkbart)  
Kod: `src/ui/flikar/person.ts, HABIT_GROUPS; src/sim/handlingar.ts:324-330`  
Dokumentet: Spelaren och bilden, Kartbilden och panelerna, Tiden: "Tårtan i personens tid räknar därför bara den tid då personen umgås utan att göra något annat, och den skivan heter Umgås. Handel får en egen skiva, Handel."  
Fynd: Bara handlingarna 'handla' och 'koa', nämnda vid namn i ett villkor, räknas som Handel. bytHos (byter hos en granne), marknad, koaDisk och betjana har slaget 'prata' och hamnar i Umgås, så en krogvärds arbete och handeln på marknaden visas som umgänge; ett fält i handlingarnas register kunde säga vilken skiva en handling hör till.  
Prövaren: HABIT_GROUPS i person.ts (rad 621) har villkoret a === 'handla' || a === 'koa'. bytHos, marknad, koaDisk och betjana har slag 'prata' i handlingar.ts och hamnar därför i Umgås. Dokumentet säger att Umgås bara är tid utan annat arbete och att handeln har en egen skiva.

**panelerna-2-3** (delvis, märkbart)  
Kod: `src/ui/hjalp.ts, BEHOV_LAG och lagstBehov (används i src/ui/portratt.ts, renderPorts, och src/ui/portrattip.ts)`  
Dokumentet: Spelaren och bilden, Kartbilden och panelerna, Tydligare gränssnitt: personrutan: "I porträttraden visar symbolen för det lägsta behovet vad som är fel."  
Fynd: Bara mättnad, värme, hälsa och humör prövas. Vätska, vila, gemenskap och toa, som är behov i fliken Behov, saknas, så den som är mycket törstig eller slutkörd får ingen symbol förrän hälsan eller humöret sjunkit.  
Prövaren: Samma sak som panelerna-9: BEHOV_LAG prövar bara mättnad, värme, hälsa och humör. Listan används i portratt.ts och portrattip.ts. Slå ihop de två fynden.

**panelerna-2-4** (delvis, litet)  
Kod: `src/ui/flikar/djur.ts, djurHtml och tamHtml; src/ui/flikar/sak.ts, sak.html och funktionerna i SAK_SLAG`  
Dokumentet: Spelaren och bilden, Kartbilden och panelerna, Tydligare gränssnitt: rutorna från kartan: "Varje ruta har en ?-knapp med en eller två meningar om vad saken gör."  
Fynd: ?-knappen finns i Elden, Sjön, Fältet, Huset, Stationen, Lagret och Högen. Den saknas i djurets ruta (vilda och tama), i sakens ruta och i alla rutor ur SAK_SLAG: trädet, busken, stubben, stocken, hagen, graven, runstenen, den heliga platsen och facklan.  
Prövaren: djurHtml, tamHtml och funktionerna i SAK_SLAG har ingen hjalpKnapp. Knappen finns bara i hus, grannar, styre, sjo, person, station, lager, eld, falt, religion, teknik och seder. Dokumentet säger 'Varje ruta har en ?-knapp'. Några rutor, som busken, har redan en förklarande mening i klartext, så skillnaden är liten.

**panelerna-2-5** (stämmer inte, litet)  
Kod: `src/ui/flikar/sak.ts, hage (raden Djuren)`  
Dokumentet: Spelaren och bilden, Kartbilden och panelerna, Tydligare gränssnitt: rutorna från kartan: "Djur har samma etiketter i ord, tama som vilda, och Mättnad där full stapel är bra, som hos människan."  
Fynd: I hagens ruta står djuren med "hunger N %", räknat ur d.hunger, där högt är dåligt. Samma djur visar 1 minus hungern som Mättnad i sin egen ruta, så talen går åt motsatt håll.  
Prövaren: hage() i sak.ts skriver 'hunger ${Math.round(d.hunger * 100)} %', medan tamHtml i djur.ts visar 1 - d.hunger som Mättnad. Samma djur får alltså motsatta tal i två rutor, och dokumentet säger Mättnad där full stapel är bra.

**panelerna-2-7** (särfall, litet)  
Kod: `src/ui/flikar/djur.ts, levande`  
Dokumentet: Spelaren och bilden, Kartbilden och panelerna, Genomgången av bilden: "Djurets kort visar det levande djuret, helt (9.2.51)."  
Fynd: Funktionen har en lista med sex arter skriven i koden (varg, kanin, radjur, vildsvin, bjorn, bjornunge). Fågeln står inte där och får iconImg('fagel'), som är bilden av saken "Fälld fågel", fast fagelBild i ikoner.ts har den levande bilden som kartan använder. En ny art får samma fel tills den skrivs in i listan.  
Prövaren: levande() i djur.ts har en hårdkodad lista med sex arter utan fagel, så fågeln får iconImg('fagel'). Det är den fällda fågelns bild (FALLD i vaxter.ts använder samma nyckel). fagelBild i ikoner.ts har den levande bilden och används på kartan. Dokumentet säger att kortet visar det levande djuret.

## Sorteringen

- **panelerna-1**: steg 16.3.325.
- **panelerna-2**: steg 16.3.326.
- **panelerna-3**: steg 16.3.327.
- **panelerna-4**: dokument. Rättat i Spelaren och bilden, Kartbilden och panelerna. I "Vågen i sederna, läsbarheten" står nu en till tre pilar, fler ju starkare det drar, och styrkan i hundradelar efter dem; hur många som minns upplevelsen kommer med musen över. I "Tydligare gränssnitt: Seder" har varje rad sin styrka efter pilarna, och listan som fälls ut säger "N av 100", hur många som minns och vilka. Grund: steg 16.1.39, som är byggt enligt kommentaren i sedFormat. Steget är inte avbockat i Färdplanen och ska bockas av när det publiceras.
- **panelerna-4**: steg 16.3.328.
- **panelerna-5**: dokument. Rättat i Spelaren och bilden, Kartbilden och panelerna, Tydligare gränssnitt: ramen. En blek sten säger vad som krävs för Tro och Styre, och Omvärlden är öppen från början eftersom världskartan är en del i den. Grund: steg 12.1.29 flyttade världskartan från sidhuvudet in i Omvärlden, och sedan 11.2.7 har varje by en värld, så kartan går bara att nå om stenen är öppen.
- **panelerna-6**: steg 16.3.329.
- **panelerna-7**: steg 16.3.330.
- **panelerna-8**: steg 16.3.331.
- **panelerna-9,panelerna-2-3**: steg 16.3.332.
- **panelerna-2-1**: steg 16.3.333.
- **panelerna-2-2**: steg 16.3.334.
- **panelerna-2-4**: steg 16.3.335.
- **panelerna-2-5**: steg 16.3.336.
- **panelerna-2-7**: steg 16.3.337.
