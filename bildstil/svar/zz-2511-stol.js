// Stolen från alla håll: framifrån och från sidan är inbyggda (steg 16.3.410), och de nya bakifrån ligger på kortet bild_stol_hall i
// fas16lagen.js. De gamla korten för sidan och baksidan kommer inte tillbaka (tas bort i delaVal)
['bild_stol_sida', 'bild_stol_bak'].forEach(id => (window.INBYGGT ||= new Set()).add(id));
