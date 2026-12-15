// =====================================================================
// App.jsx – toppkomponenten som håller ihop sidan
//
// Ansvar:
//   - äger state "on" (är lampan tänd?)
//   - spelar ljud när lampan växlar
//   - skickar "on" vidare till Lamp och till CSS:en via --on
//   - 🟢 NYTT i steg 9: placerar ljuskäglan från glödlampan mot kortet
// =====================================================================
 
import { useLayoutEffect, useRef, useState } from 'react'; // 🟢 NYTT: useLayoutEffect, useRef
import Lamp from './Lampa.jsx';
import AuthCard from './AuthCard.jsx';
import { useSound } from './useSound.js';
import './App.css';
 
export default function App() {
  const [on, setOn] = useState(false);
  const playSwitch = useSound();
 
  // 🟢 NYTT ---------------------------------------------------------
  // Refs till tre DOM-element som vi behöver mäta:
  const sceneRef = useRef(null); // hela scenen (koordinatsystemet)
  const bulbRef = useRef(null);  // glödlampan (där ljuset börjar)
  const cardRef = useRef(null);  // kortet (dit ljuset ska peka)
 
  // Var ljuskäglan ska sitta (x, y i pixlar) och åt vilket håll den pekar (grader).
  const [beam, setBeam] = useState({ x: 0, y: 0, angle: 90 });
 
  // useLayoutEffect körs EFTER att React ritat ut elementen men INNAN
  // webbläsaren visar dem → vi kan mäta och placera käglan utan "hopp".
  // Den tomma arrayen [] betyder: kör bara en gång, när App monteras.
  useLayoutEffect(() => {
    function place() {
      // getBoundingClientRect() = elementets position och storlek på skärmen
      const s = sceneRef.current.getBoundingClientRect();
      const b = bulbRef.current.getBoundingClientRect();
      const c = cardRef.current.getBoundingClientRect();
 
      // Mittpunkten på glödlampan
      const bx = b.left + b.width / 2;
      const by = b.top + b.height / 2;
 
      // Avståndet från glödlampan till kortets mitt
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
  }, []);
  // -----------------------------------------------------------------
 
  function toggle() {
    playSwitch(!on);
    setOn(!on);
  }
 
  // 🟢 NYTT: käglan är 68° bred, så vi börjar 34° före mittvinkeln
  const start = beam.angle - 34;
 
  return (
    // 🟢 NYTT: ref={sceneRef} på main
    <main ref={sceneRef} className="scene" style={{ '--on': on ? 1 : 0 }}>
      {/* 🟢 NYTT: ljuskäglan. Position via CSS-variabler, form via conic-gradient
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
 
      {/* 🟢 NYTT: refs skickas ner som props så att barnen kan fästa dem */}
      <Lamp on={on} onToggle={toggle} bulbRef={bulbRef} />
      <AuthCard ref={cardRef} />
    </main>
  );
}
 