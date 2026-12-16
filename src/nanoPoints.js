// =====================================================================
// nanoPoints.js – räknar ut PUNKTER (x, y, färg) för formerna
//
// Vanlig JavaScript, ingen React. Punkterna är en lista:
//   [{ x: 120, y: 340, color: '#22e06b' }, ...]
// Nano.jsx låter sedan en bit flyga till varje punkt.
//
// checkPoints och lampPoints ger dessutom en "shape": själva bilden av
// formen (en canvas) och var den ska ritas. När bitarna har landat tonar
// Nano.jsx in bilden ovanpå dem, så att formen blir helt skarp och slät.
// =====================================================================
 
export const STEP = 4; // avstånd i px mellan bitarna i kortet (mindre = fler bitar, tyngre)
 
// ---- Små hjälpare som Nano.jsx använder ---------------------------
 
// Easing: gör rörelsen mjuk – långsam start, snabb mitt, långsamt slut.
// t går från 0 till 1, och svaret går också från 0 till 1.
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
 
// Slumptal mellan a och b
export const rand = (a, b) => a + Math.random() * (b - a);
 
// Väntar ms millisekunder. Används med await: await wait(500)
export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
 
// --- Punkter för kortet ----------------------------------------------
// OBS: anropas av App INNAN kortet tas bort (sedan finns det inget att mäta).
// Kortet är HTML och kan inte "fotograferas" enkelt, så vi fyller kortets
// rektangel med punkter och ger dem ungefär kortets färger:
// grön där knappen är, ljus där rubriken är, mörkgrön i övrigt.
export function cardPoints(card) {
  const r = card.getBoundingClientRect();
 
  // Delar av kortet med egen färg: [selektor, färg, hur stor andel av bitarna]
  const parts = [
    ['.cta', '#22e06b', 1],
    ['h1', '#eaf3ee', 0.55],
    ['.top', '#22e06b', 0.5],
    ['.field', '#1b3326', 1],
    ['.soc button', '#1b3326', 1],
  ].flatMap(([sel, color, amount]) =>
    [...card.querySelectorAll(sel)].map((el) => ({ r: el.getBoundingClientRect(), color, amount })),
  );
 
  const points = [];
  for (let y = r.top; y < r.bottom; y += STEP) {
    for (let x = r.left; x < r.right; x += STEP) {
      // Hitta en del som punkten ligger i (find ger undefined om ingen)
      const part = parts.find(
        (p) => x >= p.r.left && x <= p.r.right && y >= p.r.top && y <= p.r.bottom && Math.random() < p.amount,
      );
      points.push({ x, y, color: part ? part.color : '#12241a' });
    }
  }
  // Vi skickar med rektangeln också – Nano behöver veta var kortets mitt var.
  return { rect: r, points };
}
 
// --- Hjälpare: läs av punkter från en canvas -------------------------
// c     – canvasen som formen är ritad på
// scale – hur många canvas-pixlar som går på en skärm-px (devicePixelRatio)
// left, top – var på skärmen canvasens övre vänstra hörn hamnar
// Vi läser var 2:a skärm-px. Pixlar som är mer än hälften genomskinliga
// (alpha 0–255) hoppar vi över.
function sample(c, scale, left, top) {
  const px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  const w = c.width / scale;  // bredd i skärm-px
  const h = c.height / scale; // höjd i skärm-px
  const points = [];
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      // Vilken canvas-pixel motsvarar skärmpunkten (x, y)?
      const i = (Math.floor(y * scale) * c.width + Math.floor(x * scale)) * 4;
      if (px[i + 3] > 100) {
        points.push({
          x: left + x,
          y: top + y,
          color: `rgb(${px[i]},${px[i + 1]},${px[i + 2]})`, // röd, grön, blå
        });
      }
    }
  }
  return points;
}
 
// --- Punkter för bocken ----------------------------------------------
// Vi ritar en grön bock på en osynlig canvas och läser sedan av vilka
// pixlar som blev färgade. Varje färgad pixel (var 2:a px) blir en målpunkt.
// cx, cy = var bockens mitt ska vara på skärmen.
export function checkPoints(cx, cy) {
  const S = 300;                            // bockens ruta är 300 x 300 px
  const dpr = window.devicePixelRatio || 1; // fler pixlar på t.ex. Retina = skarpare
  const c = document.createElement('canvas');
  c.width = c.height = Math.round(S * dpr);
  const g = c.getContext('2d');
  g.scale(dpr, dpr); // nu kan vi rita i vanliga px (0–300)
 
  // Samma inställningar för båda formerna: en enda grön färg och runda ändar
  g.strokeStyle = '#3dff8a';
  g.lineCap = 'round';
  g.lineJoin = 'round';
 
  // 1. En ring runt bocken (som en "godkänd"-stämpel)
  g.lineWidth = 12;
  g.beginPath();
  g.arc(S / 2, S / 2, 136, 0, Math.PI * 2); // arc(x, y, radie, start, slut) – helt varv
  g.stroke();
 
  // 2. Själva bocken: tjock linje i tre punkter
  g.lineWidth = 44;
  g.beginPath();
  g.moveTo(88, 158);  // vänster ände
  g.lineTo(134, 204); // botten
  g.lineTo(218, 104); // höger, uppe
  g.stroke();
 
  const left = cx - S / 2;
  const top = cy - S / 2;
  return {
    points: sample(c, dpr, left, top),
    shape: { image: c, x: left, y: top, w: S, h: S }, // bilden + var den ska ritas
  };
}
 
// --- Punkter för lampan ----------------------------------------------
// Lampan är en SVG. Vi gör om den till en bild, ritar bilden på en osynlig
// canvas och läser av färgen för varje punkt. Bilden laddas asynkront,
// därför returnerar funktionen ett Promise (används med await).
export async function lampPoints(svg) {
  const r = svg.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
 
  // 1. SVG-elementet → text (XML) → Blob → en URL som en <img> kan ladda
  const xml = new XMLSerializer().serializeToString(svg);
  const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml' }));
  const img = new Image();
  img.src = url;
  await img.decode();             // vänta tills bilden är laddad
  URL.revokeObjectURL(url);       // städa bort URL:en
 
  // 2. Rita bilden lika stor som lampan är på skärmen (gånger dpr = skarpt)
  const c = document.createElement('canvas');
  c.width = Math.round(r.width * dpr);
  c.height = Math.round(r.height * dpr);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
 
  // 3. Punkterna + bilden. Bilden är exakt samma lampa som den riktiga,
  //    så när Nano tonar över till den syns ingen skillnad.
  return {
    points: sample(c, dpr, r.left, r.top),
    shape: { image: c, x: r.left, y: r.top, w: r.width, h: r.height },
  };
}
 