# Underlag för steg 16.3.595

Steget byggdes i e9388e56, 29b7643b och 5b75b25b och togs tillbaka i 4fc35924, 87550636 och c854e604. Utskrifterna är oförändrade. Ingen granskare eller provgranskare har sett dem.

- `kalkesten-fore-foljder0-3.txt`: kalkesten med fyra slumpföljder på 3a7389df, koden före steget. 0 av 4 gröna.
- `kalkesten-efter-foljder0-3.txt`: samma fyra med steget. Körningen startade strax före commiten 29b7643b, på arbetskopian. 0 av 4 gröna.
- `kalkesten-fore-helt-prov.txt`: provets alla rader på 3a7389df, grundföljden.
- `kalkesten-efter-helt-prov.txt`: provets alla rader på 5b75b25b, grundföljden.
- `vaktlarm-toa.txt`: vaktlarmet för toa. Det kom med steget i följd 0, i båda körningarna, och inte i körningarna före. Orsaken är inte undersökt.
- `provfel-forbattravantar/`: provet forbattravantar är rött på 5b75b25b (`rott-original.txt`). `forslag.diff` är byggarens förslag till ändrat prov, som aldrig infördes. Med det är provet grönt i följd 0–3 (`andrat-slump0.txt` till `andrat-slump3.txt`) och rött när regeln bryts (`andrat-regeln-bruten.txt`).
