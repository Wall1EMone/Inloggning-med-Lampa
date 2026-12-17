// =====================================================================
// figurer.js – 3D-punkter för figuren som snurrar under texten
//
// Varje funktion returnerar en lista med punkter i 3D: [{ x, y, z }, ...]
// Koordinaterna är ungefär mellan -1 och 1 (mitten = 0, 0, 0).
// y uppåt är POSITIVT här, z mot dig är positivt.
// Figur.jsx vrider punkterna och ritar dem som små lysande prickar.
//
// Vill du byta figur? Ändra bara namnet i Figur.jsx (const FIGUR = ...).
// =====================================================================
 
// Slumptal mellan a och b
const rand = (a, b) => a + Math.random() * (b - a);
 
// En jämnt utspridd punkt på ytan av ett klot med radien r.
// (Slumpa en riktning: vinkel runt + höjd, så hamnar punkterna jämnt.)
function pointOnSphere(r) {
  const u = rand(-1, 1);              // höjd från -1 till 1
  const a = rand(0, Math.PI * 2);     // vinkel runt
  const s = Math.sqrt(1 - u * u);     // radien på den höjden
  return { x: r * s * Math.cos(a), y: r * u, z: r * s * Math.sin(a) };
}
 
// Vrider en punkt runt x-axeln (a i radianer). Används för att luta banor.
function rotX(p, a) {
  return { x: p.x, y: p.y * Math.cos(a) - p.z * Math.sin(a), z: p.y * Math.sin(a) + p.z * Math.cos(a) };
}
 
// Vrider en punkt runt y-axeln (lodrätt) (a i radianer).
function rotY(p, a) {
  return { x: p.x * Math.cos(a) + p.z * Math.sin(a), y: p.y, z: -p.x * Math.sin(a) + p.z * Math.cos(a) };
}
 
// Vrider en punkt runt z-axeln (a i radianer).
function rotZ(p, a) {
  return { x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a), z: p.z };
}
 
// ---- 1. React-atom: kärna + tre elektronbanor ------------------------
export function atom(n) {
  const pts = [];
  // Kärnan: ett litet klot (15 % av punkterna)
  for (let i = 0; i < n * 0.15; i++) pts.push(pointOnSphere(rand(0, 0.16)));
  // Tre banor (ellipser), vridna 0°, 60° och 120°
  const banor = 3;
  for (let i = pts.length; i < n; i++) {
    const b = i % banor;                       // vilken bana punkten hör till
    const a = rand(0, Math.PI * 2);            // var på banan
    // En platt ellips (bred i x, smal i y) med lite "tjocklek" (rand)
    let p = { x: Math.cos(a) * 1 + rand(-0.03, 0.03), y: Math.sin(a) * 0.38 + rand(-0.03, 0.03), z: rand(-0.03, 0.03) };
    p = rotZ(p, (b * Math.PI) / 3);            // b · 60°
    pts.push(p);
  }
  return pts;
}
 
// ---- 2. Glödlampa: kupa + hals + sockel ------------------------------
// Lampan är "rund runt y-axeln". Vi väljer en höjd y, räknar ut hur
// bred lampan är just där (radie), och lägger punkten på den cirkeln.
export function glodlampa(n) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const y = rand(-1, 0.95);
    let r;
    if (y > -0.1) {
      // Kupan: ett klot med mitt på y = 0.3 och radie 0.65
      const d = y - 0.3;
      r = Math.sqrt(Math.max(0, 0.65 * 0.65 - d * d));
      if (y < 0.3) r = Math.max(r, 0.3); // smalnar av ner mot halsen
    } else if (y > -0.45) {
      r = 0.3 + (y + 0.45) * 0.05;       // halsen: nästan rak
    } else {
      // Sockeln med gängor: radien går upp och ner som en sinusvåg
      r = 0.26 + 0.03 * Math.sin(y * 40);
      if (y < -0.9) r *= (y + 1) * 10;   // rund botten
    }
    const a = rand(0, Math.PI * 2);
    pts.push({ x: r * Math.cos(a), y, z: r * Math.sin(a) });
  }
  // Glödtråden inuti: en liten sicksack (5 % extra punkter)
  for (let i = 0; i < n * 0.05; i++) {
    const t = rand(-1, 1);
    pts.push({ x: t * 0.18, y: 0.25 + Math.abs(Math.sin(t * 9)) * 0.08, z: 0 });
  }
  return pts;
}
 
// ---- 3. Planet med ring och måne -----------------------------------
// Här har varje punkt också ett "del": 'klot', 'ring' eller 'mane'.
// Delarna rör sig på olika sätt – se rorelser längre ner.
// Ringen och månen sparas OVRIDNA (platta, runt mitten). Lutningen och
// snurret läggs på varje bild i rorelser, så att de kan röra sig.
export function planet(n) {
  const pts = [];
 
  // Klotet (55 % av punkterna)
  for (let i = 0; i < n * 0.55; i++) pts.push({ ...pointOnSphere(0.5), del: 'klot' });
 
  // Månen (8 %): ett litet klot. Positionen i banan räknas ut i rorelser.
  for (let i = 0; i < n * 0.08; i++) pts.push({ ...pointOnSphere(0.12), del: 'mane' });
 
  // Stjärnstoft (6 %): glesa prickar i ett stort klot runt allt, som
  // gnistrar och driver långsamt (som i rymden)
  for (let i = 0; i < n * 0.06; i++) pts.push({ ...pointOnSphere(rand(1.2, 1.7)), del: 'stoft' });
 
  // Ringen (resten): en platt "donut". Två band med en mörk lucka emellan,
  // och tätare/glesare partier runt om, så att man SER att den snurrar.
  while (pts.length < n) {
    const a = rand(0, Math.PI * 2);
    // Hoppa över en del punkter beroende på vinkeln → "klumpar" i ringen
    if (Math.random() > 0.55 + 0.45 * Math.sin(a * 5)) continue;
    const r = Math.random() < 0.6 ? rand(0.68, 0.84) : rand(0.88, 0.98);
    pts.push({ x: r * Math.cos(a), y: rand(-0.01, 0.01), z: r * Math.sin(a), del: 'ring' });
  }
  return pts;
}
 
// ---- Rörelser för planetens delar ------------------------------------
// En funktion per del. Den får punkten och tiden t (sekunder) och ger
// tillbaka var punkten ska vara JUST NU. Figur.jsx anropar dem varje bild.
// (Delar som inte finns här – och de andra figurerna – snurrar bara runt.)
export const rorelser = {
  // Klotet snurrar lugnt runt sin egen axel (lodrätt)
  klot: (p, t) => rotY(p, t * 0.3),
 
  // Ringen gör tre saker samtidigt (läs inifrån och ut):
  //   1. rotY(p, t * 0.6)  – snurrar runt sitt eget centrum
  //   2. rotX(..., lutning) – lutas. Lutningen gungar långsamt mellan
  //      ca 0.15 och 0.55 radianer med Math.sin, så ringen "vickar"
  //   3. rotY(..., t * 0.3) – hela den lutade ringen vrids runt med
  //      planeten, så att lutningen pekar åt olika håll hela tiden
  ring: (p, t) => {
    const lutning = 0.35 + 0.2 * Math.sin(t * 0.5);
    return rotY(rotX(rotY(p, t * 0.6), lutning), t * 0.3);
  },
 
  // Stjärnstoftet driver långsamt åt andra hållet
  stoft: (p, t) => rotY(p, -t * 0.08),
 
  // Månen åker runt planeten i en lutande bana, som månen runt jorden
  mane: (p, t) => {
    const a = t * 0.8;                // var i banan (radianer)
    const bana = 1.15;                // banans radie
    const mitt = rotX({ x: Math.cos(a) * bana, y: 0, z: Math.sin(a) * bana }, -0.3);
    return { x: mitt.x + p.x, y: mitt.y + p.y, z: mitt.z + p.z };
  },
};
 
// ---- 4. Kodklamrar </> -----------------------------------------------
// Tre tjocka streck (linjer) som får lite djup i z, så att de syns i 3D.
export function kod(n) {
  // Varje streck: [x1, y1, x2, y2]
  const streck = [
    [-0.45, 0.45, -0.95, 0], [-0.95, 0, -0.45, -0.45], // <
    [0.2, 0.6, -0.2, -0.6],                            // /
    [0.45, 0.45, 0.95, 0], [0.95, 0, 0.45, -0.45],     // >
  ];
  const pts = [];
  for (let i = 0; i < n; i++) {
    const [x1, y1, x2, y2] = streck[i % streck.length];
    const t = Math.random(); // var längs strecket (0 = start, 1 = slut)
    pts.push({
      x: x1 + (x2 - x1) * t + rand(-0.05, 0.05),
      y: y1 + (y2 - y1) * t + rand(-0.05, 0.05),
      z: rand(-0.12, 0.12),
    });
  }
  return pts;
}
 