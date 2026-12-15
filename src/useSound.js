// =====================================================================
// useSound.js – ljudeffekterna för lampan (klick + brum)
//
// Använder Web Audio API, som finns inbyggt i alla moderna webbläsare.
// Inga ljudfiler behövs: allt ljud genereras i kod.
//
// Web Audio fungerar som en kedja av "noder" (som pedaler på en gitarr):
//
//     KÄLLA  ──►  EFFEKT(ER)  ──►  destination (högtalarna)
//
//   Källa:  en oscillator (ren ton) eller en buffer (t.ex. brus)
//   Effekt: filter (formar klangen), gain (volym)
//   Man kopplar ihop noderna med .connect()
// =====================================================================
 
import { useRef } from 'react';
 
// ---------------------------------------------------------------------
// useSound – en egen hook
//
// En hook är en funktion som börjar på "use" och får använda andra
// React-hooks (här useRef). Den anropas i en komponent:
//
//     const playSwitch = useSound();
//     playSwitch(true);   // tänd-ljud (klick + brum)
//     playSwitch(false);  // släck-ljud (bara klick)
//
// Fördelen: all ljudlogik ligger här, App behöver bara anropa en funktion.
// ---------------------------------------------------------------------
export function useSound() {
  // AudioContext är "ljudmotorn". Den är tung att skapa, så vi skapar den
  // EN gång och sparar den i en ref. En ref behåller sitt värde mellan
  // renderingar utan att orsaka nya renderingar (till skillnad från state).
  const ctxRef = useRef(null);
 
  // -------------------------------------------------------------------
  // playSwitch – spelar ljudet för en lampväxling
  //
  // turningOn: true  = lampan tänds  → klick + brum
  //            false = lampan släcks → bara klick
  // -------------------------------------------------------------------
  return function playSwitch(turningOn) {
    // --- 1. Hämta (eller skapa) ljudmotorn -------------------------
    // Webbläsare blockerar ljud tills användaren har klickat på sidan.
    // Därför skapar vi AudioContext först här, inne i ett klick,
    // och inte när sidan laddas.
    // ??= betyder: "tilldela bara om vänstersidan är null/undefined".
    ctxRef.current ??= new AudioContext();
    const audioCtx = ctxRef.current;
 
    // Ljudmotorns egen klocka i sekunder. Alla tider nedan räknas
    // från "now", t.ex. now + 0.05 = om 50 millisekunder.
    const now = audioCtx.currentTime;
 
    // --- 2. KLICK: en kort brusstöt som tonar ut -------------------
    // Ett mekaniskt klick låter ungefär som 30 ms brus som snabbt dör ut.
 
    // a) Skapa en tom ljudbuffer: 1 kanal (mono), 30 ms lång.
    //    sampleRate = antal ljudvärden per sekund (oftast 48 000),
    //    så 30 ms blir ca 1 440 värden.
    const len = Math.floor(audioCtx.sampleRate * 0.03);
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
 
    // b) Fyll buffern med brus. data är en array med siffror mellan -1 och 1
    //    (högtalarmembranets position).
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const noise = Math.random() * 2 - 1;   // slumptal mellan -1 och 1 = brus
      const fade = (1 - i / len) ** 3;       // går från 1 till 0, snabbt i början
      data[i] = noise * fade;                // brus som tonar ut = "klick"
    }
 
    // c) En källa som spelar upp buffern.
    const click = audioCtx.createBufferSource();
    click.buffer = buf;
 
    // d) Bandpassfilter: släpper bara igenom frekvenser runt ett visst värde.
    //    Det gör det fräsande bruset till ett torrare "klick".
    //    Lite ljusare klick när man tänder än när man släcker.
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = turningOn ? 2400 : 1700; // i Hz
 
    // e) Koppla kedjan: brus → filter → högtalare, och spela direkt.
    click.connect(filter).connect(audioCtx.destination);
    click.start(now);
 
    // --- 3. BRUM: ett kort elektriskt brum, bara när lampan tänds ----
    // (Det här är koden från originalbilden.)
    if (turningOn) {
      // a) Oscillator = tongenerator. 'sine' ger en mjuk, ren ton.
      //    120 Hz är en låg ton, som brummet från en lysrörsarmatur.
      const hum = audioCtx.createOscillator();
      hum.type = 'sine';
      hum.frequency.setValueAtTime(120, now + 0.05);
 
      // b) Gain = volymratt. Vi skruvar på den över tid, en "envelope":
      //
      //    volym
      //     0.06 ┤   ╱╲
      //          │  ╱   ╲___
      //    0.001 ┼─╱         ╲____
      //          0  0.08     0.35  sekunder
      //
      const humGain = audioCtx.createGain();
      humGain.gain.setValueAtTime(0.001, now);                      // börja nästan tyst
      humGain.gain.linearRampToValueAtTime(0.06, now + 0.08);       // snabbt upp på 80 ms
      humGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35); // mjukt ner igen
      // OBS: exponentialRamp kan inte gå till exakt 0 (matematiskt omöjligt),
      // därför 0.001 som är praktiskt taget tyst.
 
      // c) Koppla kedjan: oscillator → volymratt → högtalare.
      hum.connect(humGain);
      humGain.connect(audioCtx.destination);
 
      // d) Starta och stoppa oscillatorn. Det är källan (hum) som startas,
      //    inte volymratten. En oscillator kan bara startas en gång, så vi
      //    skapar en ny vid varje tändning (det är billigt).
      hum.start(now + 0.05);
      hum.stop(now + 0.38);
    }
  };
}
 