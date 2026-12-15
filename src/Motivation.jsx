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

  return (
    <p ref={ref} className="motivation" aria-live="polite">
      {/* [...text] delar upp texten i en array med bokstäver */}
      {[...text].map((ch, i) => (
        <span
          key={i}
          // "in" = bokstaven är byggd. CSS:en sköter animationen åt båda hållen.
          className={i < shown ? 'in' : ''}
          // Varje bokstav får en egen slumpad "spridning" via CSS-variabler.
          // (i * 37 % 13 osv. ger olika men fasta värden – samma varje gång.)
          style={{ '--dx': ((i * 37) % 13) - 6 + 'px', '--dy': ((i * 53) % 17) - 8 + 'px' }}
        >
          {ch}
        </span>
      ))}
    </p>
  );
}
