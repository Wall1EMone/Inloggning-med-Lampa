// =====================================================================
// AuthCard.jsx – inloggnings-/registreringskortet
//
// Ett "kontrollerat formulär": varje input-fälts värde ligger i React-state,
// och React är den enda som bestämmer vad som står i fälten.
//
// 🟢 NYTT i steg 10: användare sparas i webbläsarens localStorage.
//   Sign Up  → sparar ett nytt konto
//   Sign In  → kollar användarnamn + lösenord och anropar onSuccess(namn)
// OBS: localStorage är bara för övning! Lösenorden ligger i klartext i
// webbläsaren. En riktig sida kontrollerar inloggningen på en server.
// =====================================================================
 
import { useState } from 'react';
 
// ---------------------------------------------------------------------
// Texter för de två lägena. Att lägga dem i ett objekt gör att vi slipper
// massor av if-satser i JSX:en: TEXT[mode].title ger rätt rubrik.
// ---------------------------------------------------------------------
const TEXT = {
  signup: { title: 'Sign Up', sub: 'Create an account to get started', cta: 'Create Account' },
  signin: { title: 'Sign In', sub: 'Welcome back, good to see you', cta: 'Sign In' },
};
 
// 🟢 NYTT i steg 10 ↓↓↓ ---------------------------------------------
// Namnet på "lådan" i localStorage där alla konton sparas
const STORAGE_KEY = 'lampa-users';
 
// Läser alla sparade konton och returnerar dem som ett objekt,
// t.ex. { "Mone": "hemligt", "Kim": "abc123" }.
// localStorage kan bara spara TEXT, så JSON.parse gör om texten till ett objekt.
// ?? '{}' = finns inget sparat än (null), så börjar vi med ett tomt objekt.
function loadUsers() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
}
// 🟢 NYTT i steg 10 ↑↑↑ ---------------------------------------------
 
// Tar emot en ref från App (React 19 låter ref vara en vanlig prop)
// och fäster den på form-elementet, så att App kan mäta var kortet sitter.
// 🟢 NYTT i steg 10: onSuccess = en funktion som App skickar hit. Vi anropar
// den när inloggningen är godkänd, så att App får bestämma vad som händer sedan.
export default function AuthCard({ ref, onSuccess }) {
  // ---- State ---------------------------------------------------------
  const [mode, setMode] = useState('signup');     // vilken flik: 'signup' eller 'signin'
  const [user, setUser] = useState('');           // vad som står i användarnamn-fältet
  const [pw, setPw] = useState('');               // vad som står i lösenordsfältet
  const [showPw, setShowPw] = useState(false);    // visa lösenordet i klartext?
  const [remember, setRemember] = useState(true); // "Remember me"-rutan
  const [msg, setMsg] = useState('');             // meddelande under formuläret
 
  // Plocka ut texterna för aktuell flik.
  const t = TEXT[mode];
 
  // ---- Funktioner ----------------------------------------------------
 
  // Byter flik och rensar eventuellt gammalt meddelande.
  function switchTab(newMode) {
    setMode(newMode);
    setMsg('');
  }
 
  // Körs när formuläret skickas (klick på knappen eller Enter i ett fält).
  function handleSubmit(e) {
    // Stoppa webbläsarens standardbeteende (ladda om sidan).
    e.preventDefault();
 
    // Enkel validering: båda fälten måste vara ifyllda.
    // trim() tar bort mellanslag, så "   " räknas som tomt.
    if (!user.trim() || !pw) {
      setMsg('Fill in both fields.');
      return;
    }
 
    // 🟢 NYTT i steg 10 ↓↓↓ -------------------------------------------
    // ❌ TA BORT: 👉-kommentaren och setMsg(`Demo: ...`) som stod här förut.
    const users = loadUsers();  // alla konton som finns just nu
    const name = user.trim();   // användarnamnet utan mellanslag före/efter
 
    // ---- SIGN UP: skapa ett nytt konto ----
    if (mode === 'signup') {
      // "in" kollar om objektet redan har den nyckeln (namnet är upptaget)
      if (name in users) {
        setMsg('That username is already taken.');
        return; // avbryt, spara ingenting
      }
      users[name] = pw;  // lägg till kontot: namn → lösenord
      // Spara tillbaka. JSON.stringify gör om objektet till text.
      localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
      setMode('signin');  // byt till Sign In-fliken
      setPw('');          // töm lösenordsfältet så att man skriver det igen
      setMsg('Account created! Now sign in.');
      return;
    }
 
    // ---- SIGN IN: kolla namn + lösenord ----
    // users[name] är det sparade lösenordet (eller undefined om namnet inte finns)
    if (users[name] !== pw) {
      setMsg('Wrong username or password.');
      return;
    }
    onSuccess(name);  // 🎉 godkänd! Säg till App vem som loggade in
    // 🟢 NYTT i steg 10 ↑↑↑ -------------------------------------------
  }
 
  // ---- JSX -----------------------------------------------------------
  return (
    // noValidate: stäng av webbläsarens egna felbubblor, vi validerar själva.
    <form ref={ref} className="card" onSubmit={handleSubmit} noValidate>
      {/* Liten rubrikrad överst */}
      <div className="top">
        <span>YOUR SPACE</span>
        <span aria-hidden="true">✳</span>
      </div>
 
      {/* Rubrik och underrubrik byts beroende på flik */}
      <h1>{t.title}</h1>
      <p className="sub">{t.sub}</p>
 
      {/* ---- Flikar ----
          aria-selected talar om för skärmläsare vilken flik som är vald,
          och CSS:en använder samma attribut för att rita den gröna linjen. */}
      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={mode === 'signin'} onClick={() => switchTab('signin')}>
          Sign In
        </button>
        <button type="button" role="tab" aria-selected={mode === 'signup'} onClick={() => switchTab('signup')}>
          Sign Up
        </button>
      </div>
      {/* type="button" är viktigt: annars räknas knapparna som submit-knappar! */}
 
      {/* ---- Användarnamn ----
          htmlFor (JSX-namnet för "for") kopplar etiketten till fältet med samma id,
          så att klick på texten flyttar fokus till fältet. */}
      <label htmlFor="user">Username or Email</label>
      <div className="field">
        {/* Person-ikon */}
        <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 5-6 8-6s6.5 2 8 6" /></svg>
        {/* Kontrollerat fält: value kommer från state, onChange uppdaterar state */}
        <input
          id="user"
          // "off" = webbläsaren visar ingen lista med gamla namn. Chrome skriver
          // förhandsvisningen i svart text (går inte att ändra), som inte syns
          // på vårt mörka fält – därför stänger vi av förslagen här.
          autoComplete="off"
          placeholder="Enter username or email"
          value={user}
          onChange={(e) => setUser(e.target.value)}
        />
      </div>
 
      {/* ---- Lösenord ---- */}
      <div className="row">
        <label htmlFor="pw">Password</label>
        <a href="#" onClick={(e) => { e.preventDefault(); setMsg('Demo: no reset email is sent.'); }}>
          Forgot?
        </a>
      </div>
      <div className="field">
        {/* Hänglås-ikon */}
        <svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
        <input
          id="pw"
          type={showPw ? 'text' : 'password'}  // byter mellan synligt och prickar
          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
          placeholder="Enter password"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
        />
        {/* Ögat: vänder showPw mellan true och false */}
        <button
          type="button"
          className="eye"
          aria-label={showPw ? 'Hide password' : 'Show password'}
          onClick={() => setShowPw(!showPw)}
        >
          <svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
        </button>
      </div>
 
      {/* ---- Remember me ----
          För checkboxar heter värdet "checked" (inte value) och e.target.checked */}
      <label className="check">
        <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
        Remember me
      </label>
 
      {/* ---- Skicka-knappen (type="submit" triggar handleSubmit) ---- */}
      <button className="cta" type="submit">
        {t.cta} <span aria-hidden="true">→</span>
      </button>
 
      {/* ---- Sociala knappar ----
          SOCIAL-listan längst ner renderas med map(). Varje element i en lista
          behöver en unik "key" så att React kan hålla isär dem. */}
      <div className="or">OR CONTINUE WITH</div>
      <div className="soc">
        {SOCIAL.map((s) => (
          <button
            key={s.name}
            type="button"
            aria-label={`Continue with ${s.name}`}
            onClick={() => setMsg(`Demo: ${s.name} is not connected.`)}
          >
            {s.icon}
          </button>
        ))}
      </div>
 
      {/* aria-live: skärmläsare läser upp texten när den ändras */}
      <p className="msg" aria-live="polite">{msg}</p>
    </form>
  );
}
 
// ---------------------------------------------------------------------
// Data för de sociala knapparna. JSX kan lagras i vanliga variabler och
// objekt – ikonerna är bara värden som renderas med {s.icon} ovan.
// (Ligger längst ner för att inte skymma komponenten; det funkar eftersom
// listan bara används när komponenten körs, efter att filen laddats klart.)
// ---------------------------------------------------------------------
const SOCIAL = [
  {
    name: 'Google',
    icon: <svg viewBox="0 0 24 24"><path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.3-1.6 3.9-5.4 3.9-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.5 14.6 2.5 12 2.5 6.8 2.5 2.6 6.7 2.6 12s4.2 9.5 9.4 9.5c5.4 0 9-3.8 9-9.2 0-.6-.1-1.1-.2-1.6H12z" /></svg>,
  },
  {
    name: 'GitHub',
    icon: <svg viewBox="0 0 24 24" fill="#eaf3ee"><path d="M12 .5a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.9 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A11.5 11.5 0 0 0 12 .5z" /></svg>,
  },
  {
    name: 'Apple',
    icon: <svg viewBox="0 0 24 24" fill="#eaf3ee"><path d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.8 1.2 1.8 2.6 3.1 2.5 1.2 0 1.7-.8 3.2-.8s1.9.8 3.2.8c1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.5-1-2.5-3.9zM13.9 4.9c.7-.8 1.2-2 1-3.1-1 0-2.2.7-2.9 1.5-.6.7-1.2 1.9-1 3 1.1.1 2.2-.6 2.9-1.4z" /></svg>,
  },
];
 