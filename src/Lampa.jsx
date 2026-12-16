// =====================================================================
// Lampa.jsx – skrivbordslampan med dragbart snöre
//
// Props (det App skickar in):
//   on       – true/false, är lampan tänd?
//   onToggle – funktion som App ger oss; anropa den för att tända/släcka
//   bulbRef  – en ref från App som vi fäster på glödlampan,
//              så att App kan mäta var den sitter och rikta ljuskäglan
//   tilt     – hur många grader lampskärmen är vriden (0 = som från början)
//   onTilt   – funktion från App; anropas med en ny vinkel när man vrider
//
// Komponenten äger INTE om lampan är tänd eller hur den är vriden (det gör
// App). Den äger bara hur långt snöret är draget just nu.
// =====================================================================
 
import { useRef, useState } from 'react';
 
// ---- Konstanter (SVG-koordinater, inte pixlar) ----------------------
const REST = 208;   // där snörets nedre ände sitter i vila
const MAX = 60;     // hur långt man max kan dra snöret nedåt
const TRIGGER = 28; // så långt måste man dra för att lampan ska växla
 
// Vridningen av lampskärmen
const PIVOT_X = 148; // leden där övre armen möter skärmen –
const PIVOT_Y = 92;  // skärmen vrids runt den punkten
const MAX_TILT = 30; // max 30° åt varje håll = 60° totalt
 
// Begränsar ett tal till intervallet min–max ("clamp")
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
 
// Vrider punkten (x, y) runt punkten (cx, cy) med deg grader.
// Samma sak som SVG:ns rotate() gör: positiva grader = medurs på skärmen.
// Används för att räkna ut var snöret sitter när skärmen är vriden.
function rotatePoint(x, y, cx, cy, deg) {
  const a = (deg * Math.PI) / 180; // grader → radianer
  const dx = x - cx;               // punkten relativt vridpunkten
  const dy = y - cy;
  return {
    x: cx + dx * Math.cos(a) - dy * Math.sin(a),
    y: cy + dx * Math.sin(a) + dy * Math.cos(a),
  };
}
 
export default function Lamp({ on, onToggle, bulbRef, tilt, onTilt }) {
  // ---- Refs och state ------------------------------------------------
  // svgRef: pekar på själva svg-elementet i DOM:en så att vi kan mäta det.
  const svgRef = useRef(null);
 
  // drag: "anteckningar" under ett pågående drag (startposition, hur långt,
  // om musen har rört sig). En ref ändras UTAN att komponenten ritas om.
  // null betyder att inget drag pågår.
  const drag = useRef(null);
 
  // pull: hur långt snöret är draget just nu (0 = i vila).
  // Ligger i state eftersom snöret ska RITAS OM när värdet ändras.
  const [pull, setPull] = useState(0);
 
  // turn: anteckningar under en pågående vridning av skärmen
  // (vinkeln till musen när man tryckte ner + hur vriden skärmen var då).
  // null = ingen vridning pågår.
  const turn = useRef(null);
  // turning: true medan man vrider – då visas en "knuten" hand som pekare.
  const [turning, setTurning] = useState(false);
 
  // ---- Hjälpfunktion -------------------------------------------------
  // Räknar om musens y-position (skärmpixlar) till SVG:ns koordinater.
  // SVG:n kan vara skalad på skärmen, men viewBox är alltid 420 enheter hög.
  function svgY(e) {
    const r = svgRef.current.getBoundingClientRect();
    return (e.clientY - r.top) * (420 / r.height);
  }
 
  // Samma sak för x. viewBox är 340 enheter bred.
  function svgX(e) {
    const r = svgRef.current.getBoundingClientRect();
    return (e.clientX - r.left) * (340 / r.width);
  }
 
  // Vinkeln (grader) från vridpunkten (leden) till musen.
  // Math.atan2(y, x) ger vinkeln till en punkt; * 180 / π gör om till grader.
  function angleToPointer(e) {
    return (Math.atan2(svgY(e) - PIVOT_Y, svgX(e) - PIVOT_X) * 180) / Math.PI;
  }
 
  // ---- Vrida lampskärmen ---------------------------------------------
 
  // 1. Man trycker på skärmen: kom ihåg var musen var och hur vriden skärmen var.
  function onShadeDown(e) {
    e.currentTarget.setPointerCapture(e.pointerId);
    turn.current = { startAngle: angleToPointer(e), startTilt: tilt };
    setTurning(true);
  }
 
  // 2. Man drar: skärmen vrids lika mycket som musen har vridits runt leden.
  function onShadeMove(e) {
    if (!turn.current) return; // ingen vridning pågår → gör inget
    let delta = angleToPointer(e) - turn.current.startAngle;
    // atan2 hoppar mellan +180 och -180 grader. Blir skillnaden större
    // än ett halvt varv räknar vi åt andra hållet i stället.
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    onTilt(clamp(turn.current.startTilt + delta, -MAX_TILT, MAX_TILT));
  }
 
  // 3. Man släpper: vridningen är klar (skärmen stannar där den är).
  function onShadeUp() {
    turn.current = null;
    setTurning(false);
  }
 
  // Snöret hänger i skärmen, så det ska följa med när skärmen vrids.
  // Vi räknar ut var snörets övre ände (186, 120) hamnar efter vridningen.
  // Snöret hänger ändå rakt ner (tyngdkraften!) – det flyttas bara.
  const top = rotatePoint(186, 120, PIVOT_X, PIVOT_Y, tilt);
  const dx = top.x - 186; // hur långt snöret flyttas i sidled
  const dy = top.y - 120; // hur långt snöret flyttas i höjdled
 
  // ---- Pointer events (fungerar för mus, touch och penna) ------------
 
  // 1. Man trycker ner på snöret: börja ett drag.
  function onPointerDown(e) {
    // Fortsätt ta emot pointermove även om musen glider utanför snöret.
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { startY: svgY(e), pull: 0, moved: false };
  }
 
  // 2. Man drar: räkna ut hur långt och flytta snöret.
  function onPointerMove(e) {
    if (!drag.current) return;              // inget drag pågår → gör inget
    const d = svgY(e) - drag.current.startY; // avstånd sedan man tryckte ner
    if (Math.abs(d) > 3) drag.current.moved = true; // mer än 3 = ett riktigt drag
    const p = Math.max(0, Math.min(MAX, d)); // "clamp": håll mellan 0 och MAX
    drag.current.pull = p;
    setPull(p);                              // ritar om snöret
  }
 
  // 3. Man släpper: växla lampan om man dragit tillräckligt (eller bara klickat).
  function onPointerUp() {
    if (!drag.current) return;
    const { pull, moved } = drag.current;
    if (pull >= TRIGGER || !moved) onToggle(); // !moved = vanligt klick
    drag.current = null;                       // draget är slut
    setPull(0);                                // snöret hoppar tillbaka
  }
 
  // ---- Ritningen -----------------------------------------------------
  // I SVG finns inget z-index: det som står först ritas längst bak.
  return (
    <svg ref={svgRef} viewBox="0 0 340 420" width="340">
      {/* 1. Definitioner: gradienter som formerna nedan återanvänder via url(#id) */}
      <defs>
        {/* Lampskärmens utsida: ljusgrå → svart diagonalt */}
        <linearGradient id="shade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3a3f3c" />
          <stop offset=".45" stopColor="#151816" />
          <stop offset="1" stopColor="#050606" />
        </linearGradient>
 
        {/* Armarna: metallglans från vänster till höger */}
        <linearGradient id="arm" x1="0" x2="1">
          <stop offset="0" stopColor="#6b716d" />
          <stop offset=".5" stopColor="#2a2e2c" />
          <stop offset="1" stopColor="#121413" />
        </linearGradient>
 
        {/* Mässing för leder och snörknopp */}
        <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6d77a" />
          <stop offset=".5" stopColor="#c9952f" />
          <stop offset="1" stopColor="#7a5414" />
        </linearGradient>
 
        {/* Insidan av skärmen: färgerna styrs av state (grön när tänd) */}
        <radialGradient id="inner" cx=".5" cy=".5" r=".6">
          <stop offset="0" stopColor={on ? '#9dffc0' : '#3a403c'} />
          <stop offset=".6" stopColor={on ? '#2ad86f' : '#1d221f'} />
          <stop offset="1" stopColor="#0f6a35" />
        </radialGradient>
      </defs>
 
      {/* 2. Fot och skugga (ritas först = hamnar längst bak) */}
      <ellipse cx="120" cy="392" rx="95" ry="16" fill="#000" opacity=".55" /> {/* skugga */}
      <ellipse cx="122" cy="378" rx="78" ry="17" fill="#1a1d1b" />            {/* fotens kant */}
      <ellipse cx="122" cy="372" rx="70" ry="12" fill="#2b302d" />            {/* fotens ovansida */}
 
      {/* 3. Armar och leder */}
      {/* Nedre armen: linje från foten (128,372) upp till leden (82,205) */}
      <path d="M128 372 L82 205" stroke="url(#arm)" strokeWidth="11" strokeLinecap="round" />
      {/* Övre armen: från leden upp till skärmen */}
      <path d="M80 200 L148 92" stroke="url(#arm)" strokeWidth="8" strokeLinecap="round" />
      {/* Mittleden: mässingsring + mörk skruv */}
      <circle cx="81" cy="202" r="13" fill="url(#gold)" />
      <circle cx="81" cy="202" r="5" fill="#4a3410" />
      {/* Fotleden */}
      <circle cx="128" cy="370" r="14" fill="url(#gold)" />
      <circle cx="128" cy="370" r="5" fill="#4a3410" />
 
      {/* 4. Skärm + glödlampa. Den yttre gruppen vrids runt leden när man
          drar i skärmen (tilt). Den inre gruppen lutar skärmen 8° från början.
          Pekaren: "grab" = öppen hand, "grabbing" = knuten hand medan man vrider. */}
      <g
        transform={`rotate(${tilt} ${PIVOT_X} ${PIVOT_Y})`}
        onPointerDown={onShadeDown}
        onPointerMove={onShadeMove}
        onPointerUp={onShadeUp}
        onPointerCancel={onShadeUp}
        style={{ cursor: turning ? 'grabbing' : 'grab', touchAction: 'none' }}
      >
        <g transform="rotate(-8 175 110)">
          {/* Själva skärmen (C = kurva, Z = stäng formen) */}
          <path d="M118 112 C112 40 170 10 205 30 C240 50 252 100 250 118 Z" fill="url(#shade)" />
          {/* Mässingskant runt öppningen */}
          <ellipse cx="184" cy="116" rx="68" ry="20" fill="#c9952f" />
          {/* Insidan som lyser grönt när lampan är tänd */}
          <ellipse cx="184" cy="114" rx="64" ry="17" fill="url(#inner)" />
          {/* Glödlampan: ljus + glow när tänd, grå när släckt */}
          <circle
            ref={bulbRef} // App kan mäta glödlampan
            cx="184" cy="108" r="14"
            fill={on ? '#e9fff0' : '#4b524e'}
            style={{
              filter: on ? 'drop-shadow(0 0 10px #5cff98)' : 'none',
              transition: 'fill .3s',
            }}
          />
        </g>
      </g>
 
      {/* 5. Snöret – dragbart. Hela gruppen tar emot pointer events. */}
      <g
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp} // t.ex. om webbläsaren avbryter touchen
        style={{ cursor: 'grab', touchAction: 'none' }} // touchAction: mobilen ska inte scrolla
      >
        {/* Hela snöret flyttas med skärmen (dx, dy). Det ritas fortfarande
            som om det satt på (186, 120) – translate flyttar allt på en gång. */}
        <g transform={`translate(${dx} ${dy})`}>
          {/* Snöret: nedre änden följer med när man drar (REST + pull) */}
          <line x1="186" y1="120" x2="186" y2={REST + pull} stroke="#e9f6c9" strokeWidth="2" />
          {/* Grön ring runt knoppen: stark när tänd, svag när släckt */}
          <circle cx="186" cy={222 + pull} r="22" fill="#22e06b" opacity={on ? 0.85 : 0.12} />
          {/* Mässingsknoppen, flyttas ner lika långt som snöret dras */}
          <path
            d="M180 214 Q186 206 192 214 L194 230 Q186 236 178 230 Z"
            fill="url(#gold)"
            transform={`translate(0 ${pull})`}
          />
          {/* Osynlig yta som gör snöret lättare att träffa med musen/fingret.
              Börjar en bit under skärmen, så att man kan ta tag i skärmen. */}
          <rect x="160" y="140" width="52" height="105" fill="transparent" />
        </g>
      </g>
    </svg>
  );
}
 