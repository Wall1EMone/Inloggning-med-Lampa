// =====================================================================
// Motivation.jsx – motivationstexten under lampan
//
// När lampan tänds byggs texten upp bokstav för bokstav, och varje
// bokstav "materialiseras" ur små bitar (suddig, utspridd → skarp).
// När lampan släcks bryts texten ned BAKLÄNGES: sista bokstaven först.
//
// Props:
//   on   – är lampan tänd?
//   text – texten som ska visas
//   ref  – från App, så att ljuskäglan kan riktas mot texten
// =====================================================================
 
import { useEffect, useState } from 'react';
 
export default function Motivation({ on, text, ref }) {
  // shown = hur många bokstäver som är "byggda" just nu (0 … text.length)
  const [shown, setShown] = useState(0);
 
  // Målet: alla bokstäver när lampan är tänd, inga när den är släckt.
  const goal = on ? text.length : 0;
 
  // Varje gång shown inte är framme vid målet: ta ETT steg närmare,
  // efter en liten stund. Då ritas komponenten om, effekten körs igen,
  // nästa steg tas … tills shown === goal. Det blir en skrivmaskin!
  useEffect(() => {
    if (shown === goal) return;
    const id = setTimeout(
      () => setShown(shown < goal ? shown + 1 : shown - 1),
      on ? 55 : 30, // bygg lite långsamt, riv lite snabbare
    );
    // Cleanup: om lampan växlar mitt i, avbryt den gamla timern.
    return () => clearTimeout(id);
  }, [shown, goal, on]);
 
  // 🟢 NYTT (steg 12) ↓↓↓ --------------------------------------------
  // Dela upp texten i ORD, så att ett ord aldrig bryts mitt i på två rader
  // (förut kunde "!" hamna ensamt på nästa rad).
  // Varje ord får med sig sitt mellanslag, och "start" = vilket nummer
  // ordets första bokstav har räknat i hela texten. Det behövs för att
  // jämföra med shown, precis som förut.
  // reduce bygger upp listan ett ord i taget: list = orden hittills.
  const words = text.split(' ').reduce((list, word, k, all) => {
    const w = k < all.length - 1 ? word + ' ' : word; // mellanslag efter alla utom sista
    const prev = list[list.length - 1];               // förra ordet (undefined för första)
    const start = prev ? prev.start + prev.w.length : 0;
    return [...list, { w, start }];                   // ny lista med ordet tillagt
  }, []);
  // 🟢 NYTT (steg 12) ↑↑↑ --------------------------------------------
 
  return (
    <p ref={ref} className="motivation" aria-live="polite">
      {/* 🟢 ÄNDRAT (steg 12): först en span per ORD (className="word") … */}
      {words.map(({ w, start }) => (
        <span key={start} className="word">
          {/* … och inuti den en span per BOKSTAV, som förut.
              i = bokstavens nummer i hela texten = start + plats i ordet */}
          {[...w].map((ch, j) => {
            const i = start + j;
            return (
              <span
                key={i}
                // "in" = bokstaven är byggd. CSS:en sköter animationen åt båda hållen.
                className={i < shown ? 'in' : ''}
                // Varje bokstav får en egen "spridning" via CSS-variabler.
                // (i * 37 % 13 osv. ger olika men fasta värden – samma varje gång.)
                style={{ '--dx': ((i * 37) % 13) - 6 + 'px', '--dy': ((i * 53) % 17) - 8 + 'px' }}
              >
                {ch}
              </span>
            );
          })}
        </span>
      ))}
    </p>
  );
}
 