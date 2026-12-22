# Relationerna, samtalen och humöret: 17 fynd som höll

Genomgångens Leta för delen relationerna: 39 påståenden prövades, 19 fynd, 17 höll mot prövaren. Sorteringen (dokumentet rättas, steg sist i 16.3 eller kort på Frågor och val) skrivs in här när den är gjord.

**relationerna-1** (stämmer inte, grundläggande)  
Kod: `src/sim/samtal.ts, converse (charm, like, SAMTAL.charmDiv)`  
Dokumentet: "Sociala stats påverkar: skönhet ger lättare romantik och karisma ger övertalning och ledarchanser. Hur omtyckt man är som vän växer fram av empati och av det man gör." (fliken Människan, Relationer och personkemi)  
Fynd: Varje samtal utom gräl ändrar vänskapen med vikten × (ut + like), där like = ((karisma + skönhet) / 2 − 8) / 15 hos den andra. Den fula med låg karisma tappar vänskap i varje samtal oavsett vad hen gör; kodens kommentar säger rakt ut att charmen påverkar vänskapen. (Handlarens relation beskrivs i samma flik med charm, men avsnittet om relationerna säger emot.)  
Prövaren: converse i samtal.ts räknar like = (charm − 8) / 15, där charm är medelvärdet av den andras karisma och skönhet, och r.op ändras med v × (ut + like). Dokumentet säger på två ställen (Relationer och personkemi samt Skönhet, karisma och empati) att vänskapen växer av empati och det man gör. Raden 'Utfallet styrs av ... sociala stats' ger inget tydligt stöd för charmen. Fyndet överdriver på en punkt: den fula tappar inte vänskap i varje samtal, eftersom ut (kemi, likhet, empati, slump) kan väga upp. like är 0 mellan par och släkt.

**relationerna-2** (delvis, märkbart)  
Kod: `src/sim/gastrel.ts, gastRel och gastRelationer; src/sim/gast.ts rad 196; src/sim/steg.ts rad 2094`  
Dokumentet: "En bybo kan ha relationer med folk som inte bor i byn: handlare, rövare, gäster och senare folk i grannbyarna. De sparas som de andra relationerna och försvinner inte när personen går hem." (fliken Människan, Relationer med folk utanför byn, steg 4.5.7.11)  
Fynd: Bara handlaren har en sparad relation (KlanPerson.rel), och bara affärerna ändrar den. Andra gäster och rövare får sin relation i s.rels genom samtalen, men när gästen går hem tas personen bort ur s.people och relationen raderas vid nästa städning. Den syns aldrig under Utanför byn och finns inte kvar om gästen kommer igen.  
Prövaren: KlanPerson.rel skrivs bara av gastRel, som gäller handlaren (handlarPerson kräver roll 'handlare'). Andra gäster får s.rels genom samtal. gastGar tar bort personen ur s.people, och städningen i steg.ts raderar relationer där någon inte finns kvar. gastHem sparar kroppen men inte relationerna, och gastTillbaka återställer dem inte. Utanför byn läser bara q.rel.

**relationerna-3** (delvis, litet)  
Kod: `src/ui/flikar/person.ts, utanforHtml; src/sim/gastrel.ts, gastRelationer`  
Dokumentet: "I relationsfliken står de i en egen del längst ner, Utanför byn, som är hopfälld från början och visar antalet och de tre starkaste (de man tycker mest och minst om). Ett tryck fäller ut hela listan, sorterad efter hur stark relationen är, med var personen bor." (fliken Människan, Relationer med folk utanför byn, steg 4.5.7.11)  
Fynd: Hopfälld visas bara rubriken "Utanför byn" med en pil, utan antal och utan de tre starkaste. Utfälld står listan i klanernas och personernas ordning och sorteras aldrig efter relationen.  
Prövaren: utanforHtml i person.ts visar hopfälld bara rubriken och pilen, utan antal och utan de tre starkaste. Utfälld skrivs g.map(rad) i den ordning gastRelationer ger (klan, person), utan sortering. Inget obyggt steg som sökningarna i Färdplanen gav täcker det.

**relationerna-4** (delvis, märkbart)  
Kod: `src/sim/samtal.ts, registret SLAG/SAMTALSSLAG och valet i converse`  
Dokumentet: "Samtalstyper: småprat, djupt samtal, skämt, berättelse, undervisning, tröst, flirt, gräl, förolämpning." (fliken Människan, Relationer och personkemi, listan under Samtal)  
Fynd: Registret har småprat, skämt, djupt samtal, tröst, berättelse, flirt, gräl och försoning. Undervisning och förolämpning saknas som slag: lärandet sker som en bisak i share under andra samtal, och elakheten finns bara som ett utbrott (elak i humor.ts). Försoningen finns i koden men inte i listan.  
Prövaren: SLAG har åtta slag: småprat, skämt, djupt samtal, tröst, berättelse, flirt, gräl och försoning. Undervisning finns bara som en del av share, och förolämpning bara som utbrottet elak i humor.ts. Försoningen saknas i dokumentets lista, men står i Humöret och försoningen. Innehållet finns alltså delvis på andra ställen, så skillnaden är liten i spelet.

**relationerna-5** (delvis, märkbart)  
Kod: `src/sim/samtal.ts, converse (kind = 'flirt'; SAMTAL.flirtBas, flirtRom, flirtKemi)`  
Dokumentet: "Vad som väljs styrs av relationen, humöret och personligheten. En empatisk person tröstar, en arg grälar, en karismatisk flirtar." (fliken Människan, Relationer och personkemi, listan under Samtal)  
Fynd: Chansen att a flirtar är 0,12 + romansen / 250 + 0,08 vid god kemi + ruset. Karisman hos den som flirtar är inte med; den andras karisma räknas bara i hur mycket romansen ökar efteråt. Tröst (empatin) och gräl (humöret, aggressionen) stämmer.  
Prövaren: Villkoret för flirt är flirtBas + rom / flirtRom + flirtKemi + ruset. Karisman hos a ingår inte i chansen. Den andras karisma och skönhet räknas bara i att, som avgör hur mycket romansen ökar efteråt.

**relationerna-6** (saknas, märkbart)  
Kod: `src/sim/relationer.ts, narmare (anropas bara från trana.ts och hird.ts); src/sim/uppvaxt.ts, upplevelsen svalt`  
Dokumentet: "Umgänge: tid tillsammans bygger relationen; delade upplevelser (t.ex. att ha överlevt en svält ihop) väger tungt." (fliken Människan, Relationer och personkemi, Personkemi byggs av fyra lager)  
Fynd: Att gå igenom en svält, en hård vinter eller en annan motgång ihop ändrar ingen relation: upplevelsen svalt ändrar bara den egna personens egenskaper, seder och andlighet. Det som binder ihop som delad händelse är bara träningen (+0,5), eden till samma hersir (+3) och framträdanden, lek och tävlingar.  
Prövaren: Jag gick igenom alla ställen i src/sim där r.op ändras direkt, och inget av dem gäller en gemensam svält, vinter eller motgång. narmare anropas bara från trana.ts och hird.ts. Upplevelsen svalt ändrar bara egenskaper, seder och andlighet. Att ha stått på samma sida i en strid (minns.sida) räknas, men ändrar inte relationen.

**relationerna-7** (delvis, märkbart)  
Kod: `src/sim/berattelser.ts, samtalAmne (p.prat); src/sim/samtal.ts, converse (r.talks); src/ui/flikar/person.ts, relInne`  
Dokumentet: "Samtalslogg per person, så man kan djupdyka i hur en vänskap eller fiendskap växte fram." (fliken Människan, Relationer och personkemi, listan under Samtal)  
Fynd: Bara det senaste samtalet sparas (p.prat skrivs över varje gång), och relationen har ett antal samtal plus räknare i Rel.minns (gräl, slag, gåvor). Inga enskilda samtal med tid, ämne och utfall sparas, så det går inte att följa hur relationen växte fram.  
Prövaren: p.prat skrivs över vid varje samtal (berattelser.ts), och relationen har bara r.talks och räknarna i r.minns. Personloggen har ett slag 'relation' för stora händelser (bästa vän, bröt vänskapen, skilsmässa), men dess egen kommentar säger att varje samtal aldrig skrivs dit. Det går att se varför relationen är som den är, men inte följa samtalen.

**relationerna-8** (stämmer inte, litet)  
Kod: `src/sim/handlingar.ts, ACTS (slakta, rensa, tvinna, grilla, forsvar har tyst: true); src/sim/samtal.ts, kanPrata`  
Dokumentet: "Man pratar när man samtalar, äter, berättar, gör handarbete, värmer sig, svalkar sig, slaktar, rensar fisk, tvinnar rep, grillar, står i kö, håller vakt, väntar med vapen, leker och tittar på en match." (fliken Människan, Relationer och personkemi, Från de byggda stegen, steg 9.2.100)  
Fynd: De fem handlingarna slakta, rensa, tvinna, grilla och forsvar är märkta tyst, så den som gör dem pratar inte. Koden följer det senare stycket Samtalen och avståndet (10.2.16: strid och arbete vid en station är tysta), som säger emot listan; listan i dokumentet är inte omskriven.  
Prövaren: slakta, tvinna, rensa, grilla och forsvar har tyst: true i ACTS, och kanPrata stoppar dem. Koden följer det byggda steget 10.2.16 (strid och arbete vid en station är tysta). Listan från 9.2.100 säger emot och är inte omskriven. Det är dokumentets lista som ska rättas, inte koden.

**relationerna-9** (delvis, litet)  
Kod: `src/sim/relationer.ts, stepRelationer (p.rivalom); src/sim/ekonomi.ts, workRate rad 39`  
Dokumentet: "rivaler (samma yrke eller samma förälskelse) arbetar 6 % flitigare" (fliken Människan, Relationstyperna, byggt v136)  
Fynd: Fliten ges bara när p.rivalom är satt, och den sätts bara för rivaler med samma yrkestagg och gäller bara yrkets arbete. Rivaler om samma person får ingen extra flit alls, men texten i RELATIONER.rival säger också om dem att "De arbetar lite hårdare".  
Prövaren: I stepRelationer sätts om bara när yrke är sant, så p.rivalom är tomt för den som bara är rival i kärlek. workRate ger rivalFlit bara när handlingens yrke är p.rivalom. Dokumentet nämner uttryckligen också samma förälskelse, och texten i RELATIONER.rival säger 'De arbetar lite hårdare' om båda sorterna.

**relationerna-10** (delvis, märkbart)  
Kod: `src/sim/folk.ts, similarity; src/sim/samtal.ts, converse (SAMTAL.utLikhet)`  
Dokumentet: "Likhet: liknande värderingar och personlighet drar närmare." och "Utfallet styrs av personkemi, sociala stats och gemensamma intressen." (fliken Människan, Relationer och personkemi)  
Fynd: Likheten räknas bara ur fyra egenskaper (nyfikenhet, flit, empati och mod), på den medfödda potentialen. Värderingarna (åsikterna i sederna, tron) och intressena (yrket, vanorna) påverkar inte hur samtalet går.  
Prövaren: similarity i folk.ts jämför bara nyfikenhet, flit, empati och mod ur pot. ut i converse är kemi, likhet, empati, släkt och slump, utan åsikter, tro, yrke eller vanor. predika och talaForSed körs efter samtalet och ändrar inte hur det går.

**relationerna-2-1** (stämmer inte, märkbart)  
Kod: `src/sim/rykten.ts, paminn (RYKTE.paminnStark, paminnDygn)`  
Dokumentet: Människan, Så blir folk ihågkomna (Måttet): "Den höjer säkerheten med RYKTE.paminn (0,2) av det som fattas och lägger tillbaka de detaljer påminnaren själv bär: gravtexten, skriftens innehåll eller berättarens egna detaljer i ett kväde eller ett samtal."  
Fynd: Säkerheten höjs med ett fast tillägg, 0,15 gånger tiden sedan förra påminnelsen delad med 2 dygn (högst 1), inte med 0,2 av det som fattas. paminn anropas från kyrkan, framträdanden, graven och skrifterna, men aldrig från samtalen (skvaller, beratta).  
Prövaren: paminn lägger till paminnStark (0,15) gånger tiden sedan förra påminnelsen, delad med 2 dygn (högst 1), i stället för 0,2 av det som fattas. Den anropas från kyrka, framtradande, grav och skrift, aldrig från skvaller eller beratta. Dokumentet säger uttryckligen 'i ett kväde eller ett samtal'. Steg 10.6.15 nämner inte samtalet, men avsnittet gör det.

**relationerna-2-2** (delvis, märkbart)  
Kod: `src/sim/rykten.ts, skvaller (och glomRykten)`  
Dokumentet: Människan, Så blir folk ihågkomna (Minnet sprids i berättelser): "Släkten minns sina egna längre: man berättar oftare om sina förfäder, och de bleknar långsammare."  
Fynd: Att de bleknar långsammare finns i glomRykten. Men valet av vad som berättas väger bara minnets styrka, delningen av negativt, tystnadspåbudet och händelsens vikt; släktskapet med den det gäller ingår inte.  
Prövaren: Vikten i skvaller är styrka × delaNeg × tystFaktor × kandVikt, utan släktskap. glomRykten har dodSlakt, så den andra halvan av meningen stämmer. Släktens minnen blir starkare med tiden och väljs därför indirekt lite oftare, men att man berättar oftare om sina förfäder finns inte som faktor.

**relationerna-2-3** (saknas, märkbart)  
Kod: `src/sim/rykten.ts, glomRykten`  
Dokumentet: Människan, Så blir folk ihågkomna (Minnet sprids i berättelser): "Barn som hör en berättelse minns den längre."  
Fynd: Glömskans takt beror på egenskapen minne, släktskap och påminnelser. Åldern när berättelsen hördes sparas eller används inte, så barnet glömmer lika fort som en vuxen med samma minne.  
Prövaren: glomRykten räknar takten ur stat(p, 'minne'), händelsens vikt, ryktbarhet, släktskap, avbildning och påminnelse. Intrycket sparar inte åldern när det hördes. stat() växer dessutom med åldern under uppväxten, så barnet glömmer snarast fortare än som vuxen, tvärtemot dokumentet.

**relationerna-2-4** (saknas, märkbart)  
Kod: `src/sim/rykten.ts, handelse och registret HANDELSER`  
Dokumentet: Människan, Så blir folk ihågkomna (Gärningar): "Hur stor en gärning är beror på sederna: i en Strid-by är en seger i strid stor, i en by med Sammanhållning är det större att dela med sig."  
Fynd: Gärningens storlek är en fast vikt i HANDELSER gånger en faktor från den som anropar. Byns eller vittnets seder läses aldrig, så en seger väger lika mycket i en fridsam by som i en krigisk.  
Prövaren: handelse använder d.vikt × ganger. I rykten.ts läses byns seder bara för seden prat och för arvet (fortjanst). Varken intryck, vikt eller ryktbarhet väger gärningen efter seden för strid eller sammanhållning.

**relationerna-2-5** (delvis, märkbart)  
Kod: `src/sim/samtal.ts, converse (forsonMinne); src/sim/relationer.ts, minnsRel; src/sim/skuld.ts, angra`  
Dokumentet: Människan, Humöret och försoningen (Försoningen): "Den empatiska tar oftare första steget, och slag och elakt prat som de minns gör det svårare."  
Fynd: Försoningen drar av för minns.slag och minns.illa, men minns.illa räknas bara upp i angra, alltså efter utbrott som går ut över någon. Skitsnack och skvaller om den andra räknas aldrig dit, inte heller när den drabbade får veta det.  
Prövaren: minns.illa ökas bara i angra (skuld.ts), som anropas från utbrottMot för rader med skuld: elak, slut, sla, misshandel och drap. Ett elakt ord rakt i ansiktet räknas alltså, men inte skitsnack eller dåliga rykten om den andra. Den som får höra en lögn om sig själv (ertappad) får bara sämre relation, inget minne. Det byggda steget 16.1.180 säger 'varje gång den ena talat illa om den andra'.

**relationerna-2-6** (särfall, litet)  
Kod: `src/sim/drommar.ts, FARA och iFara`  
Dokumentet: Människan, Drömmar på morgonen: "den som sörjer drömmer om den döde, den som nyss varit i fara får mardrömmar, och den som har det bra drömmer gott."  
Fynd: Vad som är fara är en hårdkodad lista med 13 tankar vid namn (vargar, rövare, björn, vildsvin, husbrand, svält). Att ha blivit slagen eller förlorat allt i en översvämning ger ingen mardröm, och en ny fara måste skrivas in här. En kolumn i registret TANKAR kunde säga det.  
Prövaren: FARA i drommar.ts är en fast lista med 13 tankar. slogMig finns i TANKAR men inte i listan, så den som blivit slagen får ingen mardröm. Det är ett litet särfall som bryter mot principen att en egenskap står som ett fält i registret.

**relationerna-2-7** (stämmer inte, litet)  
Kod: `src/sim/minne.ts, AREA; src/sim/kartflytt.ts, KARTA`  
Dokumentet: Människan, Kunskap och lärdomar (Byggt): "Platslärdomar för bär och rötter, vilt, fisk och flinta, per område (kartan är delad i 8 × 5 områden)."  
Fynd: Ett område är 8 × 8 rutor. 8 × 5 områden gällde den gamla kartan på 64 × 40 rutor; kartan är nu 240 × 240 rutor, alltså 30 × 30 områden. Här är det dokumentet som är gammalt.  
Prövaren: AREA är 8 rutor, och antalet områden räknas ur byns W och H. 8 × 5 gäller bara den gamla kartan på 64 × 40 rutor. Dokumentet är gammalt och koden är rätt. Kartans nya storlek på 240 × 240 har jag inte kontrollerat, men 8 × 5 gäller bara för den gamla storleken.

## Sorteringen

- **relationerna-1**: steg 16.3.338.
- **relationerna-2**: steg 16.3.339.
- **relationerna-3**: steg 16.3.340.
- **relationerna-4**: steg 16.3.341.
- **relationerna-5**: steg 16.3.342.
- **relationerna-6**: steg 16.3.343.
- **relationerna-7**: steg 16.3.344.
- **relationerna-8**: dokument. dokument: 10.2.16 är byggt (v526) och gör arbete vid en station och strid tysta, och kommentaren vid tyst i handlingar.ts nämner steget. Listan i fliken Människan, Relationer och personkemi (Vem som kan prata, steg 9.2.100) är omskriven: den som slaktar, rensar fisk, tvinnar rep, grillar eller väntar med vapen pratar inte.
- **relationerna-9**: steg 16.3.345.
- **relationerna-10**: steg 16.3.346.
- **relationerna-2-1**: steg 16.3.347.
- **relationerna-2-2**: steg 16.3.348.
- **relationerna-2-3**: steg 16.3.349.
- **relationerna-2-4**: steg 16.3.350.
- **relationerna-2-5**: steg 16.3.351.
- **relationerna-2-6**: steg 16.3.352.
- **relationerna-2-7**: dokument. dokument: kartan är 240 × 240 rutor sedan 9.1.8 (byggt, v512), och ett område är 8 × 8 rutor. Rättat i fliken Människan, Kunskap och lärdomar (Byggt, raden om platslärdomar): 30 × 30 områden.
