# Underlag till provgranskaren: kalender och kloka

Inget av proven är ändrat. Utskrifterna är oredigerade.

## kalender

- **Påståendet:** provet räknar passet som slutar precis kl. 07.00.00 som vakt på dagen. Spelfelet bakom det röda provet på 54265861 är rättat för sig (24ec74a0, steg 16.3.562).
- **Förslaget:** `kalender-forslag.diff`. Ett pass räknas som vakt på dagen bara om det har mer än en sekund kvar.
- **Körningarna:** `kalender-utskrifter.txt`. Med förslaget är provet grönt i 6 av 6 slumpföljder på 24ec74a0 och rött i 6 av 6 när tid.ts är den gamla (5004fafb). Slumpföljden byttes tillfälligt i `createState(5, new Date(2026, 9, 20, 21))`.
- `kalender-vakt-per-foljd.txt`: vem som vaktade på dagen, och när passet slutade. Den vakten mättes med ett eget litet skript och inte med provet.
- **Räcker inte ihop med r163-hop2:** på 2f389465 är provet rött också med förslaget. Någon tar över vakten sekunderna före sju, och passet räknas som börjat kl. 7. Då behöver villkoret stå på raden där `nu` räknas fram. Det är inte prövat.

## kloka

- **Det som syns:** raden "varslet sprids i samtal innan den äldsta anar det" är röd på 54265861 och 1c05afba och grön på 9e83231b.
- **Körningarna:** `kloka-utskrifter.txt`, de sex första byarna som duger på varje commit. På 9e83231b föll 1 av 6, och en till blev inte klar på 400 sekunder. På 54265861 föll 2 av 6.
- **Tolkningen, inte bevisad:** slump. Ingen hinner prata med den kloka under knappt två dygn i en by med få vuxna.
- **Förslag:** inget är skrivet. En väg är att pröva flera byar i samma prov.
