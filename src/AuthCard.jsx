// =====================================================================
// App.jsx – toppkomponenten som håller ihop sidan
//
// Ansvar:
//   - äger state "on" (är lampan tänd?)
//   - spelar ljud när lampan växlar
//   - skickar "on" vidare till Lamp och till CSS:en via --on
//   - placerar ljuskäglan från glödlampan mot kortet (eller texten)
//   - 🟢 NYTT (steg 11): håller koll på vilken FAS sidan är i:
//       'login' → bara inloggningskortet
//       'lamp'  → lampan i mitten + motivationstext
// =====================================================================
 
import { useLayoutEffect, useRef, useState } from 'react';
import Lamp from './Lampa.jsx';
import AuthCard from './AuthCard.jsx';
import Motivation from './Motivation.jsx'; // 🟢 NYTT (steg 11): texten under lampan
import { useSound } from './useSound.js';
import './App.css';

// 🟢 NYTT (steg 11) ↓↓↓ ----------------------------------------------
// Motivationsfraser. En av dem slumpas fram när man loggar in.
// Ligger UTANFÖR komponenten eftersom listan aldrig ändras.
const PEPP = [
  'Koda hårt idag!',
  'En bugg i taget.',
  'Du är bättre än igår.',
  'Små steg blir stora appar.',
  'Dags att bygga något grymt!',
];

// Bygger hälsningen, t.ex. "God morgon Mone! Koda hårt idag!"
// new Date().getHours() = klockans timme just nu (0–23).
function greeting(name) {
  const h = new Date().getHours();
  // "Dubbel ternary": före 10 → God morgon, före 18 → Hej, annars → God kväll
  const hello = h < 10 ? 'God morgon' : h < 18 ? 'Hej' : 'God kväll';
  // Math.random() * längden, avrundat nedåt = ett slumpat index i listan
  const pepp = PEPP[Math.floor(Math.random() * PEPP.length)];
  return `${hello} ${name}! ${pepp}`;
}
// 🟢 NYTT (steg 11) ↑↑↑ ----------------------------------------------
 
export default function App() {
  const [on, setOn] = useState(false);
  const playSwitch = useSound();

  // 🟢 NYTT (steg 11) ↓↓↓ --------------------------------------------
  // Vilken "sida" som visas: 'login' (kortet) eller 'lamp' (lampan + texten)
  const [phase, setPhase] = useState('login');
  // Motivationstexten (bestäms när man loggar in)
  const [text, setText] = useState('');
  // Ref till texten, så att ljuskäglan kan peka på den
  const textRef = useRef(null);
  // 🟢 NYTT (steg 11) ↑↑↑ --------------------------------------------
 
  // Refs till tre DOM-element som vi behöver mäta:
  const sceneRef = useRef(null); // hela scenen (koordinatsystemet)
  const bulbRef = useRef(null);  // glödlampan (där ljuset börjar)
  const cardRef = useRef(null);  // kortet (dit ljuset ska peka)
 
  // Var ljuskäglan ska sitta (x, y i pixlar) och åt vilket håll den pekar (grader).
  const [beam, setBeam] = useState({ x: 0, y: 0, angle: 90 });
 
  // useLayoutEffect körs EFTER att React ritat ut elementen men INNAN
  // webbläsaren visar dem → vi kan mäta och placera käglan utan "hopp".
  // 🟢 ÄNDRAT (steg 11): [phase] i slutet betyder: kör igen varje gång fasen
  // byts – då finns andra element på sidan som måste mätas.
  useLayoutEffect(() => {
    function place() {
      // 🟢 NYTT (steg 11): vart ska käglan peka? På lampsidan mot texten,
      // annars mot kortet.
      const target = phase === 'lamp' ? textRef.current : cardRef.current;

      // 🟢 NYTT (steg 11): på inloggningssidan finns ingen glödlampa.
      // Saknas lampan eller målet → avbryt, det finns inget att mäta.
      if (!bulbRef.current || !target) return;

      // getBoundingClientRect() = elementets position och storlek på skärmen
      const s = sceneRef.current.getBoundingClientRect();
      const b = bulbRef.current.getBoundingClientRect();
      const c = target.getBoundingClientRect(); // 🟢 ÄNDRAT (steg 11): target
 
      // Mittpunkten på glödlampan
      const bx = b.left + b.width / 2;
      const by = b.top + b.height / 2;
 
      // Avståndet från glödlampan till målets mitt
      const dx = c.left + c.width / 2 - bx;
      const dy = c.top + c.height / 2 - by;
 
      // Math.atan2 ger vinkeln till en punkt (i radianer).
      // atan2(dx, -dy) ger 0 = rakt upp, medsols – samma som CSS conic-gradient.
      // * 180 / Math.PI gör om radianer till grader.
      const angle = (Math.atan2(dx, -dy) * 180) / Math.PI;
 
      // Spara position relativt scenen (inte hela fönstret)
      setBeam({ x: bx - s.left, y: by - s.top, angle });
    }
 
    // ResizeObserver anropar place() direkt OCH varje gång scenen
    // ändrar storlek (t.ex. när du ändrar fönstrets bredd).
    const ro = new ResizeObserver(place);
    ro.observe(sceneRef.current);
 
    // "Cleanup": React kör den här funktionen när App tas bort,
    // så att vi inte lämnar en observer igång i onödan.
    return () => ro.disconnect();
  }, [phase]); // 🟢 ÄNDRAT (steg 11): var [] förut
 
  function toggle() {
    playSwitch(!on);
    setOn(!on);
  }

  // Körs när AuthCard säger att inloggningen är godkänd.
  // ❌ TA BORT (steg 11): console.log('Inloggad som', name);
  function handleSuccess(name) {
    setText(greeting(name)); // 🟢 NYTT (steg 11): bestäm hälsningen
    setPhase('lamp');        // 🟢 NYTT (steg 11): byt till lampsidan!
  }
 
  // Käglan är 68° bred, så vi börjar 34° före mittvinkeln
  const start = beam.angle - 34;
 
  return (
    // 🟢 ÄNDRAT (steg 11): className beror på fasen. På lampsidan får main
    // även klassen "lamp-mode", som CSS:en använder för att centrera lampan.
    <main
      ref={sceneRef}
      className={phase === 'login' ? 'scene' : 'scene lamp-mode'}
      style={{ '--on': on ? 1 : 0 }}
    >
      {/* Ljuskäglan. Position via CSS-variabler, form via conic-gradient
          (en "tårtbit" av ljus som börjar i glödlampan). */}
      <div
        className="beam"
        style={{
          '--bx': beam.x + 'px',
          '--by': beam.y + 'px',
          background: `conic-gradient(from ${start}deg at 50% 50%,
            rgba(60,255,130,.18) 0deg,
            rgba(60,255,130,.32) 34deg,
            rgba(60,255,130,.18) 68deg,
            transparent 72deg)`,
        }}
      />
 
      {/* 🟢 ÄNDRAT (steg 11): villkorlig rendering med &&.
          Om vänstersidan är false ritas ingenting – så kortet syns
          BARA på inloggningssidan, och lampan BARA på lampsidan. */}
      {phase === 'login' && <AuthCard ref={cardRef} onSuccess={handleSuccess} />}

      {phase === 'lamp' && (
        // <>...</> = "fragment": grupperar två element utan extra <div>
        <>
          <Lamp on={on} onToggle={toggle} bulbRef={bulbRef} />
          {/* 🟢 NYTT (steg 11): texten under lampan */}
          <Motivation ref={textRef} on={on} text={text} />
        </>
      )}
    </main>
  );
}
 