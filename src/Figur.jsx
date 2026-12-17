// =====================================================================
// Figur.jsx – en 3D-figur av lysande prickar som snurrar lugnt
//
// Ligger under motivationstexten. När lampan tänds flyger prickarna
// ihop till figuren, och när lampan släcks sprids de ut och tonar bort
// (samma känsla som texten som byggs och rivs).
//
// "3D" här är bara matte: varje prick har x, y, z. Vi vrider punkterna
// lite varje bild och räknar ut var de hamnar på den platta canvasen
// (perspektiv: det som är längre bort blir mindre och ligger närmare mitten).
//
// Effekter som gör den "flashigare":
//   - prickarna gnistrar (blinkar svagt i egen takt)
//   - ibland blixtrar en prick till extra starkt
//   - ett mjukt grönt sken bakom planeten som "andas"
//   - ljuset kommer uppifrån (från lampan): ovansidan är ljusast
//
// Props:
//   on – är lampan tänd?
// =====================================================================
 
import { useEffect, useRef } from 'react';
// * as figurer = hämta ALLA figurer i filen som ett objekt: figurer.planet osv.
import * as figurer from './figurer.js';
 
// ---- Inställningar ---------------------------------------------------
// Byt figur här: figurer.planet, figurer.atom, figurer.glodlampa eller figurer.kod
const FIGUR = figurer.planet;
// Storleken i px (canvasen är kvadratisk). Allt annat räknas ut från den,
// så du kan ändra bara den här siffran: prickarna blir större och fler
// när figuren blir större, och figuren ser lika tät ut.
const STORLEK = 360;
const SKALA = STORLEK / 320;                  // 1 = storleken som allt är anpassat för
const ANTAL = Math.round(2200 * SKALA * SKALA); // fler prickar på större yta
const FART = 0.35;    // hur fort den snurrar (radianer per sekund) – lugnt
const LUTNING = 0.35; // hur mycket figuren lutar mot dig (radianer)
 
export default function Figur({ on }) {
  const canvasRef = useRef(null);
 
  // onRef: senaste värdet av "on". Ritloopen startas bara EN gång,
  // så den läser on via en ref i stället för att startas om varje gång.
  const onRef = useRef(on);
  useEffect(() => {
    onRef.current = on;
  }, [on]);
 
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
 
    // Skarp canvas även på skärmar med hög upplösning
    const dpr = window.devicePixelRatio || 1;
    canvas.width = STORLEK * dpr;
    canvas.height = STORLEK * dpr;
    ctx.scale(dpr, dpr);
 
    // Varje prick: målpunkten i figuren (x, y, z) + en slumpad "utspridd"
    // punkt (sx, sy, sz) där den är när lampan är släckt, + en egen
    // fördröjning så att prickarna inte kommer exakt samtidigt.
    // fas + takt = när och hur fort pricken gnistrar (olika för alla).
    const prickar = FIGUR(ANTAL).map((p) => ({
      ...p,
      sx: (Math.random() - 0.5) * 4,
      sy: (Math.random() - 0.5) * 4,
      sz: (Math.random() - 0.5) * 4,
      delay: Math.random() * 0.4,
      fas: Math.random() * Math.PI * 2,
      takt: 1.5 + Math.random() * 3,
    }));
 
    let vinkel = 0; // hur långt figuren har snurrat (radianer)
    let tid = 0;    // sekunder sedan start – till delarnas egna rörelser
    let bygg = 0;   // 0 = helt utspridd, 1 = helt ihopbyggd
    let senast = performance.now();
    let frame;
 
    const mitt = STORLEK / 2;
    const skala = STORLEK * 0.28; // figurens storlek på canvasen
    const prick = 1.1 * SKALA;    // prickarnas storlek (px) mitt i figuren
 
    function draw(now) {
      const dt = Math.min(0.1, (now - senast) / 1000); // sekunder sedan förra bilden
      senast = now;
      vinkel += FART * dt;
      tid += dt;
 
      // bygg går mjukt mot 1 när lampan är tänd, mot 0 när den är släckt.
      // Ungefär 1.6 sekunder åt ena hållet.
      const mal = onRef.current ? 1 : 0;
      bygg += Math.sign(mal - bygg) * Math.min(Math.abs(mal - bygg), dt / 1.6);
 
      ctx.clearRect(0, 0, STORLEK, STORLEK);
      // Inget att rita när allt har tonat bort – spara datorkraft
      if (bygg > 0) {
        // Mjukt sken bakom planeten. Math.sin(tid) gör att det "andas"
        // (blir lite starkare och svagare, långsamt).
        const andas = 0.75 + 0.25 * Math.sin(tid * 1.2);
        const sken = ctx.createRadialGradient(mitt, mitt, 0, mitt, mitt, skala * 0.95);
        sken.addColorStop(0, `rgba(60, 255, 130, ${0.22 * andas * bygg})`);
        sken.addColorStop(1, 'rgba(60, 255, 130, 0)');
        ctx.fillStyle = sken;
        ctx.fillRect(0, 0, STORLEK, STORLEK);
 
        // "lighter" = färgerna läggs ihop, så täta ställen lyser starkare
        ctx.globalCompositeOperation = 'lighter';
        const cos = Math.cos(vinkel), sin = Math.sin(vinkel);
        const cl = Math.cos(LUTNING), sl = Math.sin(LUTNING);
 
        for (const p of prickar) {
          // Varje pricks egen framsteg (0 → 1), med fördröjning och easing
          const t = Math.min(1, Math.max(0, (bygg - p.delay) / (1 - 0.4)));
          const e = t * t * (3 - 2 * t); // "smoothstep": mjuk start och slut
 
          // Har punkten en egen rörelse (t.ex. ringen eller månen)?
          // Då flyttar den sig själv. Annars snurrar hela figuren runt y.
          const rorelse = figurer.rorelser[p.del];
          const m = rorelse
            ? rorelse(p, tid)
            : { x: p.x * cos + p.z * sin, y: p.y, z: -p.x * sin + p.z * cos };
 
          // Mitt emellan utspridd punkt och målpunkten just nu
          const x1 = p.sx + (m.x - p.sx) * e;
          const y0 = p.sy + (m.y - p.sy) * e;
          const z1 = p.sz + (m.z - p.sz) * e;
 
          // Luta runt x-axeln, så att man ser figuren lite uppifrån
          const y2 = y0 * cl - z1 * sl;
          const z2 = y0 * sl + z1 * cl;
 
          // Perspektiv: d > 1 för punkter nära dig, < 1 långt bort
          const d = 4 / (4 - z2);
          const sx = mitt + x1 * skala * d;
          const sy = mitt - y2 * skala * d; // minus: på skärmen går y nedåt
 
          // Gnistra: ett värde som går upp och ner mellan 0 och 1
          const gnista = 0.5 + 0.5 * Math.sin(tid * p.takt + p.fas);
          // Ljus uppifrån: punkter högt upp (y0 stort) blir ljusare
          const ljus = 0.75 + 0.35 * Math.max(-1, Math.min(1, y0));
          // Ibland (när gnistan är nästan max) blixtrar pricken till
          const blixt = gnista > 0.985;
 
          const r = prick * d * (blixt ? 2.2 : 1);
          ctx.globalAlpha = Math.min(1, (0.3 + 0.45 * d) * ljus * (0.55 + 0.45 * gnista)) * e;
          ctx.fillStyle = blixt || z2 > 0.35 ? '#e6fff0' : '#3dff8a'; // närmast = ljusast
          ctx.fillRect(sx - r / 2, sy - r / 2, r, r);
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
 
    // Cleanup: stoppa loopen när Figur tas bort (t.ex. vid utloggning)
    return () => cancelAnimationFrame(frame);
  }, []);
 
  return (
    <canvas
      ref={canvasRef}
      className="figur"
      style={{ width: STORLEK, height: STORLEK }}
      aria-hidden="true"
    />
  );
}
 