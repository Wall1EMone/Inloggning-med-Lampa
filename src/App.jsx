// =====================================================================
// App.jsx – toppkomponenten som håller ihop sidan
//
// Ansvar:
//   - äger state "on" (är lampan tänd?)
//   - spelar ljud när lampan växlar
//   - skickar "on" vidare till Lamp och till CSS:en via --on
//   - placerar ljuskäglan från glödlampan mot kortet (eller texten)
//   - äger "tilt" (hur vriden lampskärmen är), så att käglan kan följa med
//   - håller koll på vilken FAS sidan är i:
//       'login' → bara inloggningskortet
//       'morph' → nano-övergången (kort → bock → lampa)
//       'lamp'  → lampan i mitten + motivationstext + logga ut-knapp
// =====================================================================
 
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import Lamp from './Lampa.jsx';
import AuthCard from './AuthCard.jsx';
import Motivation from './Motivation.jsx'; // texten under lampan
import Figur from './Figur.jsx';               // 3D-figuren under texten
import Nano from './Nano.jsx';                 // nano-bitarna
import { cardPoints } from './nanoPoints.js';  // mäter kortet
import { useSound } from './useSound.js';
import './App.css';
 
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
 
export default function App() {
  const [on, setOn] = useState(false);
  const playSwitch = useSound();
 
  // Vilken "sida" som visas: 'login' (kortet) eller 'lamp' (lampan + texten)
  // 'morph' = mitt i nano-övergången
  const [phase, setPhase] = useState('login');
  // Kortets bitar (position + färg), mätta vid inloggning.
  // Nano behöver dem för att veta var bitarna ska börja.
  const [card, setCard] = useState(null);
  // Motivationstexten (bestäms när man loggar in)
  const [text, setText] = useState('');
  // Ref till texten, så att ljuskäglan kan peka på den
  const textRef = useRef(null);
  // Ref till rutan runt lampan – Nano mäter lampan där
  const lampRef = useRef(null);
 
  // Refs till tre DOM-element som vi behöver mäta:
  const sceneRef = useRef(null); // hela scenen (koordinatsystemet)
  const bulbRef = useRef(null);  // glödlampan (där ljuset börjar)
  const cardRef = useRef(null);  // kortet (dit ljuset ska peka)
 
  // Var ljuskäglan ska sitta (x, y i pixlar) och åt vilket håll den pekar (grader).
  const [beam, setBeam] = useState({ x: 0, y: 0, angle: 90 });
 
  // Hur många grader lampskärmen är vriden (-30 till 30). Lamp ändrar den
  // via onTilt när man drar i skärmen, och käglan nedan vrids lika mycket.
  const [tilt, setTilt] = useState(0);
 
  // useLayoutEffect körs EFTER att React ritat ut elementen men INNAN
  // webbläsaren visar dem → vi kan mäta och placera käglan utan "hopp".
  // [phase, tilt] i slutet betyder: kör igen varje gång fasen byts
  // (då finns andra element att mäta) eller skärmen vrids (då flyttas
  // glödlampan och käglan ska peka åt ett nytt håll).
  useLayoutEffect(() => {
    function place() {
      // Vart ska käglan peka? På lampsidan mot texten,
      // annars mot kortet.
      const target = phase === 'lamp' ? textRef.current : cardRef.current;
 
      // På inloggningssidan finns ingen glödlampa.
      // Saknas lampan eller målet → avbryt, det finns inget att mäta.
      if (!bulbRef.current || !target) return;
 
      // getBoundingClientRect() = elementets position och storlek på skärmen
      const s = sceneRef.current.getBoundingClientRect();
      const b = bulbRef.current.getBoundingClientRect();
      const c = target.getBoundingClientRect(); // target
 
      // Mittpunkten på glödlampan
      const bx = b.left + b.width / 2;
      const by = b.top + b.height / 2;
 
      // Avståndet från glödlampan till målets mitt
      const dx = c.left + c.width / 2 - bx;
      const dy = c.top + c.height / 2 - by;
 
      // Math.atan2 ger vinkeln till en punkt (i radianer).
      // atan2(dx, -dy) ger 0 = rakt upp, medsols – samma som CSS conic-gradient.
      // * 180 / Math.PI gör om radianer till grader.
      const toTarget = (Math.atan2(dx, -dy) * 180) / Math.PI;
 
      // På lampsidan vrids käglan lika mycket som skärmen (tilt = 0 → mot
      // texten). Både SVG:ns rotate och conic-gradient räknar grader medurs,
      // så vi kan bara lägga ihop dem. På inloggningssidan: rakt mot kortet.
      const angle = phase === 'lamp' ? toTarget + tilt : toTarget;
 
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
  }, [phase, tilt]); // kör igen när fasen byts eller skärmen vrids
 
  function toggle() {
    playSwitch(!on);
    setOn(!on);
  }
 
  // Körs när AuthCard säger att inloggningen är godkänd.
  function handleSuccess(name) {
    // Mät kortet NU, medan det fortfarande finns på sidan.
    // (När phase ändras tas kortet bort – då finns inget kvar att mäta.)
    setCard(cardPoints(cardRef.current));
    setText(greeting(name)); // bestäm hälsningen
    setPhase('morph');       // starta nano-övergången
  }
 
  // Nano anropar denna när lampan är färdigbyggd → byt till lampsidan.
  // useCallback ger SAMMA funktion vid varje rendering. Utan den skulle
  // Nano tro att onDone har ändrats (ny funktion varje gång App ritas om)
  // och starta om hela animationen från början.
  const handleDone = useCallback(() => setPhase('lamp'), []);
 
  // Nano anropar denna när canvasen har tonat ut → ta bort Nano.
  // card = null gör att villkoret {card && <Nano />} blir falskt.
  const handleFinished = useCallback(() => setCard(null), []);
 
  // Körs när man klickar på "Log out".
  // Vi släcker lampan och går tillbaka till inloggningssidan.
  // Lampan och texten försvinner av sig själva, eftersom de bara
  // ritas när phase inte är 'login' (villkorlig rendering).
  function handleLogout() {
    setOn(false);      // släck, så att nästa inloggning börjar mörkt
    setCard(null);     // säkerställ att ingen gammal Nano ligger kvar
    setTilt(0);        // skärmen tillbaka till utgångsläget
    setPhase('login'); // tillbaka till kortet
  }
 
  // Käglan är 68° bred, så vi börjar 34° före mittvinkeln
  const start = beam.angle - 34;
 
  return (
    // className beror på fasen. Efter inloggningen får main även klassen
    // "lamp-mode", som CSS:en använder för att centrera lampan.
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
 
      {/* Villkorlig rendering med &&.
          Om vänstersidan är false ritas ingenting – så kortet syns
          BARA på inloggningssidan, och lampan BARA på lampsidan. */}
      {phase === 'login' && <AuthCard ref={cardRef} onSuccess={handleSuccess} />}
 
      {/* Lampan och texten finns både under 'morph' och 'lamp'.
          Under 'morph' är de osynliga, men Nano kan mäta lampan och
          bygga den av bitar på rätt plats. */}
      {phase !== 'login' && (
        <>
          {/* En ruta runt lampan. Klassen "ready" läggs till
              först när phase är 'lamp' – innan dess är lampan osynlig (CSS). */}
          <div ref={lampRef} className={phase === 'lamp' ? 'lamp-box ready' : 'lamp-box'}>
            <Lamp on={on} onToggle={toggle} bulbRef={bulbRef} tilt={tilt} onTilt={setTilt} />
          </div>
          {/* Texten under lampan */}
          <Motivation ref={textRef} on={on} text={text} />
          {/* 3D-figuren som snurrar under texten (byggs när lampan tänds) */}
          <Figur on={on} />
        </>
      )}
 
      {/* Logga ut-knappen uppe till höger.
          type="button" = en vanlig knapp (inte ett formulär som skickas).
          Ikonen är en "power"-symbol ritad med SVG (cirkel + streck).
          Knappen har ett eget villkor, så att den bara syns när
          lampan är klar – inte under övergången. */}
      {phase === 'lamp' && (
        <button type="button" className="logout" onClick={handleLogout}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3v8" />
            <path d="M6.3 7a8 8 0 1 0 11.4 0" />
          </svg>
          Log out
        </button>
      )}
 
      {/* Nano-canvasen visas så länge det finns kortbitar (card).
          Den ligger kvar en kort stund efter 'morph' för att tona ut mjukt.
          card = var bitarna börjar, onDone = lampan är klar,
          onFinished = canvasen har tonat ut och kan tas bort.
          lampRef – så att Nano vet var lampan ska byggas */}
      {card && (
        <Nano card={card} lampRef={lampRef} onDone={handleDone} onFinished={handleFinished} />
      )}
    </main>
  );
}
 