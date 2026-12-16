// =====================================================================
// Nano.jsx – "transformer"-övergången med tusentals små bitar
//
// Ordning:
//   1. Kortet sprängs i bitar (från vänster till höger)
//   2. Bitarna flyger ihop till en grön bock ✓
//   3. Bocken sprängs, och bitarna bygger lampan uppifrån och ned
//   4. onDone() anropas → App visar den riktiga lampan
//
// När bitarna har landat i en form tonar vi in en färdig BILD av formen
// ovanpå dem ("shape" från nanoPoints.js). Då blir bocken och lampan helt
// släta, och bytet till den riktiga lampan syns inte alls.
//
// Allt ritas på en <canvas> som ligger över hela fönstret.
// En "partikel" (bit) är bara ett vanligt objekt med position och färg.
//
// Props:
//   card    – { rect, points } från cardPoints(), mätt innan kortet togs bort
//   lampRef – ref till rutan runt lampan (bitarna slutar där)
//   onDone     – anropas när lampan är färdigbyggd (App visar riktiga lampan)
//   onFinished – anropas samtidigt som onDone (App tar bort Nano)
// =====================================================================
 
import { useEffect, useRef } from 'react';
import { checkPoints, lampPoints, ease, rand, wait } from './nanoPoints.js';
 
 
export default function Nano({ card, lampRef, onDone, onFinished }) {
  const canvasRef = useRef(null);
 
  // Allt sker i en effekt: den körs EN gång när Nano visas (eftersom
  // card, lampRef och onDone inte ändras), och städar när Nano tas bort.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
 
    // Skarp canvas även på skärmar med hög upplösning (t.ex. Retina):
    // fler pixlar i canvasen, men vi ritar fortfarande i vanliga px.
    const dpr = window.devicePixelRatio || 1;
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    ctx.scale(dpr, dpr);
 
    let alive = true; // blir false om Nano tas bort mitt i animationen
    let frame;        // id från requestAnimationFrame, så att vi kan stoppa
    let start = 0;    // när pågående flygning började (ms)
    // Bitarnas storlek (px). Kortets punkter ligger var 4:e px, så 4.2 px
    // stora bitar gör att kortet ser helt ut från början.
    let fromSize = 4.2; // storlek i formen bitarna kommer FRÅN
    let landSize = 4.2; // storlek i formen bitarna ska TILL
 
    // Den släta bilden av formen som tonas in/ut ovanpå bitarna.
    // null = ingen bild just nu. Annars:
    // { shape, start, dur, from, to } – genomskinlighet från → till under dur ms
    let solid = null;
 
    // Alla bitar. Från början ligger de stilla exakt där kortet var.
    const parts = card.points.map((p) => ({
      ...p, sx: p.x, sy: p.y, cx: p.x, cy: p.y, tx: p.x, ty: p.y,
      from: p.color, to: p.color, delay: 0, dur: 1,
    }));
 
    // --- Rita en bild (körs ca 60 gånger per sekund) ----------------
    // requestAnimationFrame(draw) = "kör draw precis innan nästa bild
    // visas på skärmen". draw beställer sedan sig själv igen → en loop.
    function draw(now) {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
 
      // Hur synlig är den släta bilden just nu? (0 = osynlig, 1 = helt synlig)
      let shown = 0;
      if (solid) {
        const k = Math.min(1, (now - solid.start) / solid.dur); // 0 → 1
        shown = solid.from + (solid.to - solid.from) * Math.max(0, k);
      }
 
      for (const p of parts) {
        // t = hur långt bitens resa har kommit (0 → 1).
        // Varje bit har en egen fördröjning (delay), så de startar olika.
        const t = Math.min(1, Math.max(0, (now - start - p.delay) / p.dur));
        const e = ease(t);
 
        // Kvadratisk Bézierkurva: från (sx,sy) via (cx,cy) till (tx,ty).
        // Kontrollpunkten (cx,cy) ligger slumpat vid sidan av, så biten
        // flyger i en båge i stället för rakt – det ger "sprängkänslan".
        const u = 1 - e;
        const x = u * u * p.sx + 2 * u * e * p.cx + e * e * p.tx;
        const y = u * u * p.sy + 2 * u * e * p.cy + e * e * p.ty;
        p.x = x;
        p.y = y;
 
        // Färgen byter halvvägs. Bitar i luften lyser lite starkare.
        ctx.fillStyle = e < 0.5 ? p.from : p.to;
        // När bilden syns tonas bitarna bort lika mycket (1 - shown).
        ctx.globalAlpha = (t > 0 && t < 1 ? 1 : 0.85) * (1 - shown);
        // Storleken går från fromSize till landSize. Math.sin(π·e) är 0 i
        // början och slutet men 1 halvvägs – så bitarna krymper i luften
        // (ser ut som "damm") och blir stora igen när de landar. Framme är
        // de lite större än avståndet mellan dem, så formen ser tät ut.
        const air = Math.sin(Math.PI * e);
        const size = (fromSize + (landSize - fromSize) * e) * (1 - 0.45 * air);
        ctx.fillRect(x, y, size, size);
      }
 
      // Rita den släta bilden ovanpå bitarna
      if (solid && shown > 0) {
        const { image, x, y, w, h } = solid.shape;
        ctx.globalAlpha = shown;
        ctx.drawImage(image, x, y, w, h);
      }
      ctx.globalAlpha = 1;
 
      if (alive) frame = requestAnimationFrame(draw);
    }
 
    // --- Skicka iväg alla bitar mot nya målpunkter -------------------
    // targets: lista med { x, y, color }
    // delayOf: funktion (bit, mål) → hur många ms biten väntar innan start
    // dur:     hur länge en bit flyger (ms)
    // spread:  hur långt ut bågen går (px)
    // size:    hur stor varje bit är när den landat (px)
    // Returnerar ett Promise som blir klart när sista biten har landat.
    function flyTo(targets, { delayOf, dur, spread, size }) {
      // Fler målpunkter än bitar? Klona slumpade bitar tills det räcker.
      while (parts.length < targets.length) {
        parts.push({ ...parts[Math.floor(Math.random() * parts.length)] });
      }
      // Blanda målpunkterna så att bitarna inte flyger i ordning.
      // (Färre målpunkter än bitar? Då delar några bitar mål – i % längd.)
      const shuffled = [...targets].sort(() => Math.random() - 0.5);
 
      let longest = 0;
      parts.forEach((p, i) => {
        const t = shuffled[i % shuffled.length];
        p.sx = p.x; p.sy = p.y; // start = där biten är nu
        p.tx = t.x; p.ty = t.y; // mål
        p.from = p.to;          // färgen den har nu
        p.to = t.color;         // färgen vid målet
        // Kontrollpunkt: mitt emellan, plus en slumpad knuff
        p.cx = (p.sx + p.tx) / 2 + rand(-spread, spread);
        p.cy = (p.sy + p.ty) / 2 + rand(-spread, spread * 0.4);
        p.delay = delayOf(p, t);
        p.dur = dur * rand(0.8, 1.2); // lite olika fart = mer levande
        longest = Math.max(longest, p.delay + p.dur);
      });
 
      fromSize = landSize; // den gamla formens storlek …
      landSize = size;     // … och den nya formens
      start = performance.now();
      return wait(longest + 50);
    }
 
    // --- Tona den släta bilden av en form in eller ut -----------------
    // from/to = genomskinlighet (0–1), dur = hur lång tid (ms)
    function fadeShape(shape, from, to, dur) {
      solid = { shape, start: performance.now(), dur, from, to };
    }
 
    // --- Själva föreställningen --------------------------------------
    // async/await gör att stegen kan skrivas uppifrån och ned i ordning,
    // fast varje steg tar tid. Efter varje await kollar vi alive.
    async function run() {
      frame = requestAnimationFrame(draw);
      const r = card.rect;
 
      await wait(250); // en kort paus så att man hinner se bitarna
      if (!alive) return;
 
      // 1–2. Kort → bock. Fördröjningen växer med x: kortet "smulas
      //      sönder" från vänster till höger under 900 ms.
      const check = checkPoints(r.left + r.width / 2, r.top + r.height / 2);
      await flyTo(check.points, {
        delayOf: (p) => ((p.sx - r.left) / r.width) * 900 + rand(0, 200),
        dur: 1500,
        spread: 160,
        size: 3.4,   // bocken: punkter var 2:a px, bitar 3.4 px → helt tät
      });
      if (!alive) return;
 
      // Bocken är klar: tona in den släta bocken ovanpå bitarna,
      // och ge ett kort "blixt"-sken (klassen flash i CSS:en)
      fadeShape(check.shape, 0, 1, 400);
      canvas.classList.add('flash');
      await wait(450);
      canvas.classList.remove('flash');
      await wait(500); // låt bocken synas en stund till
      if (!alive) return;
 
      // Skenet tonas ner medan lampan byggs (klassen calm i CSS:en),
      // så att bitarna ser ut som den riktiga lampan när de landat.
      canvas.classList.add('calm');
 
      // 3. Bock → lampa. Fördröjningen växer med målets y:
      //    lampan byggs uppifrån och ned under 1400 ms.
      const lamp = await lampPoints(lampRef.current.querySelector('svg'));
      if (!alive) return;
      const targets = lamp.points;
      const ys = targets.map((t) => t.y);
      const top = Math.min(...ys);
      const height = Math.max(...ys) - top;
      fadeShape(check.shape, 1, 0, 300); // släta bocken tonas bort när bitarna lyfter
      await flyTo(targets, {
        delayOf: (p, t) => ((t.y - top) / height) * 1400 + rand(0, 150),
        dur: 1300,
        spread: 220,
        size: 2.8,   // lampan: lite mindre, så att färgerna inte suddas ihop
      });
      if (!alive) return;
 
      // Bitarna har landat: tona in den släta bilden av lampan.
      // Den är exakt samma bild som den riktiga lampan.
      fadeShape(lamp.shape, 0, 1, 400);
      // Ta bort det gröna skenet (drop-shadow från CSS:en) helt, annars får
      // lampan en grön kant som den riktiga lampan inte har. En style direkt
      // på elementet vinner över klasserna i CSS:en. Ett sken med storlek 0
      // och genomskinlig färg = inget sken, och det går att tona mjukt dit.
      canvas.style.transition = 'filter .4s';
      canvas.style.filter = 'drop-shadow(0 0 0 rgba(60, 255, 130, 0))';
      await wait(400);
      if (!alive) return;
 
      // 4. Klart! Nu byter vi till den riktiga lampan i ETT enda steg.
      //    Bilden på canvasen är exakt likadan som den riktiga lampan,
      //    så om bytet sker direkt syns ingen skillnad alls.
      //    Om de i stället tonades i/ur samtidigt skulle lampan bli
      //    halvgenomskinlig en stund och se mörkare ut.
      //    Därför stänger vi av lamp-boxens tona-in-transition här …
      lampRef.current.style.transition = 'none';
      // … och anropar båda direkt efter varandra. React samlar ihop
      // ändringarna till EN omritning: riktiga lampan syns och Nano
      // (canvasen) försvinner i exakt samma bild.
      onDone();
      onFinished();
    }
 
    run();
 
    // Cleanup: stoppa allt om Nano tas bort. (I utvecklingsläge monterar
    // React StrictMode komponenter två gånger med flit – då behövs detta.)
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
    };
  }, [card, lampRef, onDone, onFinished]);
 
  return <canvas ref={canvasRef} className="nano" aria-hidden="true" />;
}
 