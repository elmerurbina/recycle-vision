/**
 * The drawings: every waste object, every finished project and every tutorial step, as SVG text.
 *
 * Each drawing is 320 x 200. The shapes below stand on their origin (bottom centre), so `at(x, y, shape)`
 * puts them on a surface. Drawings carry no words, only numbers, so both languages share them.
 * `STEP_ART[id][n]` belongs to step n of that project in projects.json (checked in content.test.ts).
 */

// ------------------------------------------------------------------ basic shapes
const INK = '#2F3B33';
const n = (v: number) => Math.round(v * 10) / 10;

const path = (d: string, fill = 'none', extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const rect = (x: number, y: number, w: number, h: number, fill: string, rx = 0, extra = '') =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${rx}" fill="${fill}" ${extra}/>`;
const circle = (x: number, y: number, r: number, fill: string, extra = '') =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${fill}" ${extra}/>`;
const oval = (x: number, y: number, rx: number, ry: number, fill: string, extra = '') =>
  `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const line = (x1: number, y1: number, x2: number, y2: number, extra = '') =>
  `<path d="M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}" fill="none" ${extra}/>`;
const text = (x: number, y: number, value: string, size = 16, fill = INK) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="bold" text-anchor="middle" fill="${fill}" stroke="none">${value}</text>`;
const at = (x: number, y: number, shape: string, scale = 1, turn = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${scale})">${shape}</g>`;
const many = (count: number, draw: (i: number) => string) => Array.from({ length: count }, (_, i) => draw(i)).join('');

const BARE = 'stroke="none"';
const CUT = 'stroke="#D32F2F" stroke-width="3" stroke-dasharray="7 5"';
const STRING = 'stroke="#B98A4E" stroke-width="4"';

function scene(content: string, background = '#EAF4EC', table = '#D5E6D8') {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200">` +
    `<rect x="0" y="0" width="320" height="200" fill="${background}"/>` +
    `<rect x="0" y="168" width="320" height="32" fill="${table}"/>` +
    `<g stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${content}</g></svg>`
  );
}
const outdoors = (content: string) => scene(content, '#DDF0FA', '#A9D18E');
const night = (content: string) => scene(content, '#27334A', '#3A4A66');

// ------------------------------------------------------------------ signs
function arrow(x1: number, y1: number, x2: number, y2: number, color = '#1B7A3D') {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const tip = (turn: number) => `${n(x2 - 13 * Math.cos(a + turn))} ${n(y2 - 13 * Math.sin(a + turn))}`;
  return path(`M${x1} ${y1}L${x2} ${y2}M${tip(0.5)}L${x2} ${y2}L${tip(-0.5)}`, 'none', `stroke="${color}" stroke-width="5"`);
}
/** An arrow that turns over the top, for "flip it". */
const flip = (x: number, y: number) =>
  path(`M${x - 30} ${y}Q${x} ${y - 42} ${x + 30} ${y}M${x + 16} ${y - 5}L${x + 30} ${y}L${x + 33} ${y - 15}`, 'none', 'stroke="#1B7A3D" stroke-width="5"');
const note = (x: number, y: number, value: string) => {
  const w = value.length * 10 + 18;
  return rect(x - w / 2, y - 15, w, 26, '#FFFFFF', 13) + text(x, y + 4, value, 15);
};
const clock = (x: number, y: number, value: string) =>
  circle(x, y, 19, '#FFFFFF') + line(x, y, x, y - 12) + line(x, y, x + 8, y + 4) + note(x, y + 36, value);
const size = (x1: number, y1: number, x2: number, y2: number) => {
  const up = x1 === x2;
  const end = (x: number, y: number) => (up ? line(x - 5, y, x + 5, y, SIZE) : line(x, y - 5, x, y + 5, SIZE));
  return line(x1, y1, x2, y2, SIZE) + end(x1, y1) + end(x2, y2);
};
const SIZE = 'stroke="#1D5FBF" stroke-width="2.5"';
const sun = (x: number, y: number) =>
  many(8, (i) => {
    const a = (i * Math.PI) / 4;
    return line(x + 21 * Math.cos(a), y + 21 * Math.sin(a), x + 29 * Math.cos(a), y + 29 * Math.sin(a), 'stroke="#F0A81C" stroke-width="4"');
  }) + circle(x, y, 15, '#FFD24A', 'stroke="#F0A81C"');
const drop = (x: number, y: number) => path(`M${x} ${y}q-7 10 0 14q7 -4 0 -14Z`, '#4FA8DC');

// ------------------------------------------------------------------ tools
const scissors =
  path('M0 0L58 -9L56 -3L4 4Z', '#D8DEE2') + path('M0 0L58 9L56 3L4 -4Z', '#C2CACF') +
  circle(-12, -11, 10, 'none', 'stroke="#D9482B" stroke-width="6"') + circle(-12, 11, 10, 'none', 'stroke="#D9482B" stroke-width="6"') + circle(5, 0, 2.5, INK);
const marker = rect(-6, -58, 12, 44, '#3465C4', 3) + path('M-5 -14L5 -14L2 -3L-2 -3Z', '#F1F1F1') + path('M-2 -3L2 -3L0 2Z', INK);
const pencil = (color = '#F2B632') => rect(-4, -66, 8, 56, color) + path('M-4 -10L4 -10L0 0Z', '#F3DDB3') + rect(-4, -72, 8, 6, '#E88', 2);
const brush = rect(-3, -62, 6, 36, '#C98B4B', 2) + rect(-6, -28, 12, 9, '#B9C0C4') + path('M-6 -19L6 -19Q5 -6 0 0Q-5 -6 -6 -19Z', '#6B4A2B');
const glue = rect(-15, -50, 30, 50, '#FFFFFF', 5) + rect(-15, -36, 30, 18, '#4A7FD0') + path('M-9 -50L9 -50L4 -64L-4 -64Z', '#E8872E');
const tape = circle(0, -20, 20, '#F0C95A') + circle(0, -20, 10, '#FFFFFF') + rect(14, -8, 24, 8, '#F0C95A');
const hammer = rect(-4, -14, 8, 66, '#C98B4B', 3) + path('M-24 -28L16 -28Q26 -26 30 -14L-24 -14Z', '#7C868C');
const nail = line(0, 0, 0, -24, 'stroke-width="4" stroke="#7C868C"') + line(-6, -25, 6, -25, 'stroke-width="4" stroke="#7C868C"');
const ruler = (length: number) =>
  rect(0, -18, length, 18, '#F6D978', 2) + many(Math.floor(length / 10) - 1, (i) => line(10 + i * 10, -18, 10 + i * 10, i % 5 === 4 ? -8 : -12, 'stroke-width="1.5"'));
const pliers =
  path('M0 0Q-18 24 -10 56', 'none', 'stroke="#D9482B" stroke-width="8"') + path('M0 0Q18 24 10 56', 'none', 'stroke="#D9482B" stroke-width="8"') +
  path('M-9 -2L-5 -28L0 -32L5 -28L9 -2Q0 8 -9 -2Z', '#9AA4AA');
const drill = rect(-30, -26, 46, 22, '#E8872E', 6) + path('M-24 -6L-8 -6L-12 22L-28 22Z', '#4A5560') + rect(16, -20, 8, 10, '#7C868C') + line(24, -15, 48, -15, 'stroke-width="4" stroke="#7C868C"');
const wateringCan = rect(-24, -38, 48, 38, '#4A9A6A', 6) + path('M-24 -24L-50 -42L-56 -34L-24 -10Z', '#4A9A6A') + path('M22 -32Q46 -28 22 -8', 'none', 'stroke="#2F6E49" stroke-width="5"');
const sponge = rect(-22, -18, 44, 18, '#F6C945', 5) + circle(-10, -9, 2, '#D9A520', BARE) + circle(6, -12, 2, '#D9A520', BARE) + circle(12, -6, 2, '#D9A520', BARE);

// ------------------------------------------------------------------ plants and food
const leaf = (x: number, y: number, turn: number, long = 15, color = '#5BAF4C') =>
  `<g transform="translate(${x} ${y}) rotate(${turn})">${path(`M0 0Q${long / 2} -${long / 2} ${long} 0Q${long / 2} ${long / 2} 0 0Z`, color)}</g>`;
const plant =
  line(0, 0, 0, -38, 'stroke="#3F7D20" stroke-width="3"') + leaf(0, -8, -20, 20) + leaf(0, -12, -155, 20) + leaf(0, -22, -35, 18, '#6CC05A') +
  leaf(0, -25, -145, 18, '#6CC05A') + leaf(0, -36, -70, 17) + leaf(0, -36, -115, 17);
const sprout = line(0, 0, 0, -13, 'stroke="#3F7D20" stroke-width="3"') + leaf(0, -12, -30, 13) + leaf(0, -12, -150, 13);
const flower = (color: string, high = 46) =>
  line(0, 0, 0, -high, 'stroke="#3F7D20" stroke-width="3"') + leaf(0, -high / 2, -35, 16) +
  many(5, (i) => circle(9 * Math.cos(i * 1.257), -high + 9 * Math.sin(i * 1.257), 7, color)) + circle(0, -high, 5, '#FFD24A');
const pot = path('M-34 -50L34 -50L26 0L-26 0Z', '#CC7444') + rect(-39, -62, 78, 14, '#DB8654', 3);
const orange = path('M-18 -4Q0 -26 18 -4Q0 -12 -18 -4Z', '#F28C28');
const banana = path('M-16 -14Q-2 2 18 -8Q6 -4 -8 -18Z', '#F5D142');
const apple = path('M-9 -24Q0 -16 9 -24Q4 -12 9 0Q0 -6 -9 0Q-4 -12 -9 -24Z', '#F6EBC8') + line(0, -20, 3, -28);
const dryLeaf = (x: number, y: number, turn: number) => leaf(x, y, turn, 17, '#C58B3F');
const onion = (green: number) =>
  many(green ? 3 : 0, (i) => line((i - 1) * 3, -22, (i - 1) * 8, -22 - green, 'stroke="#4E9F3D" stroke-width="5"')) + rect(-5, -24, 10, 22, '#FBFBF2', 4) +
  path('M-3 -2L-7 6M0 -2L0 8M3 -2L7 6', 'none', 'stroke-width="1.5"');
const bird = oval(0, -12, 15, 10, '#D9694A') + circle(13, -22, 8, '#D9694A') + path('M20 -23L28 -20L20 -18Z', '#F2B632') + circle(15, -24, 1.5, INK) + path('M-12 -14L-30 -18L-14 -6Z', '#B04F35') + line(-2, -3, -2, 3) + line(4, -3, 4, 3);

// ------------------------------------------------------------------ waste and its parts
const PET = '#CDEAF6';
const cap = (y: number) => rect(-12, y, 24, 12, '#2E79C7', 3);
const bottleBase = path('M-28 -84L-28 -7Q-28 0 -21 0L21 0Q28 0 28 -7L28 -84', PET) + oval(0, -84, 28, 6, '#E9F7FC') + line(-28, -24, 28, -24, 'stroke="#9CCBDD"') + line(-28, -12, 28, -12, 'stroke="#9CCBDD"');
const bottleTopBody = path('M-28 0Q-28 -20 -10 -32L-10 -46L10 -46L10 -32Q28 -20 28 0Z', PET);
const bottleTop = bottleTopBody + cap(-56);
const label = rect(-28, -68, 56, 30, '#E25B4A') + oval(0, -53, 13, 8, '#FFFFFF', BARE);
const bottle = path('M-28 -84L-28 -7Q-28 0 -21 0L21 0Q28 0 28 -7L28 -84Q28 -104 10 -116L10 -130L-10 -130L-10 -116Q-28 -104 -28 -84Z', PET) + cap(-141) + line(-28, -12, 28, -12, 'stroke="#9CCBDD"');
const tub = (color = '#F4F7FA') => path('M-32 -48L32 -48L25 0L-25 0Z', color) + rect(-36, -54, 72, 8, '#8FB8DE', 3);
const openTub = (high: number, color: string) => path(`M-28 -${high}L28 -${high}L25 0L-25 0Z`, color) + oval(0, -high, 28, 6, '#FFFFFF');
const bag = path('M-34 0Q-40 -44 -28 -70L-28 -96L-16 -96L-14 -72Q0 -64 14 -72L16 -96L28 -96L28 -70Q40 -44 34 0Z', '#F3F8FB') + path('M-8 -40Q0 -50 8 -40M-12 -30Q0 -22 12 -30', 'none', 'stroke="#D9482B" stroke-width="4"');
const bagBall = path('M-18 -6Q-22 -22 -6 -24Q4 -32 14 -22Q24 -14 16 -4Q0 4 -18 -6Z', '#F3F8FB') + path('M-8 -10Q0 -20 8 -10', 'none');
const print = (x: number, y: number, w: number, rows: number) => many(rows, (i) => line(x, y + i * 8, x + w, y + i * 8, 'stroke="#8C938E" stroke-width="2.5"'));
const newspaper = path('M-48 -64L44 -70L48 -4L-44 2Z', '#F2EFE4') + text(0, -52, 'ABC', 14) + print(-38, -42, 34, 5) + print(4, -42, 34, 5);
const sheet = rect(-26, -70, 52, 70, '#FFFFFF') + print(-18, -58, 36, 6);
const CARD = '#D2A268';
const box = path('M-46 -50L0 -38L0 8L-46 -6Z', CARD) + path('M0 -38L46 -50L46 -6L0 8Z', '#BD8C52') + path('M-46 -50L0 -64L46 -50L0 -38Z', '#E2BC88') + path('M-23 -57L23 -44L23 -30', 'none', 'stroke="#F3DDB3" stroke-width="5"');
const cartonBody = rect(-30, -86, 60, 86, '#F5F8FA') + path('M-30 -86L-20 -108L20 -108L30 -86Z', '#DCE6EC') + rect(-21, -120, 42, 13, '#F5F8FA');
const carton = cartonBody + rect(-30, -50, 60, 26, '#4A90D9') + circle(0, -37, 8, '#FFFFFF', BARE);
const GLASS = '#CFE9E2';
const jarBody = rect(-32, -82, 64, 82, GLASS, 11) + rect(-26, -92, 52, 12, GLASS, 2);
const lid = rect(-29, -104, 58, 14, '#D9A13B', 3);
const jar = jarBody + lid + line(-22, -66, -22, -22, 'stroke="#FFFFFF" stroke-width="5"');
const wine = (color = '#7DB88A') => path('M-22 -6Q-22 0 -16 0L16 0Q22 0 22 -6L22 -72Q22 -92 9 -102L9 -138L-9 -138L-9 -102Q-22 -92 -22 -72Z', color) + rect(-11, -142, 22, 9, color, 2) + line(-14, -66, -14, -18, 'stroke="#FFFFFF" stroke-width="4" stroke-opacity="0.6"');
const tin = (color = '#CBD2D7', plain = false) =>
  path('M-30 -78L-30 -5Q0 7 30 -5L30 -78Z', color) + (plain ? '' : many(5, (i) => path(`M-30 ${-62 + i * 11}Q0 ${-51 + i * 11} 30 ${-62 + i * 11}`, 'none', 'stroke="#97A1A8"'))) + oval(0, -78, 30, 8, '#8D979E') + oval(0, -78, 30, 8, 'none', 'stroke-width="3"');
const tinUpsideDown = path('M-30 -72L-30 0L30 0L30 -72Z', '#CBD2D7') + many(4, (i) => path(`M-30 ${-58 + i * 12}Q0 ${-48 + i * 12} 30 ${-58 + i * 12}`, 'none', 'stroke="#97A1A8"')) + oval(0, -72, 30, 9, '#E3E8EB');
const PAPER_TIN = tin('#F2A65A', true) + many(3, (i) => circle(-16 + i * 16, -42 + (i % 2) * 14, 6, '#FFFFFF', BARE)) + many(2, (i) => circle(-8 + i * 18, -20 - i * 6, 5, '#D9482B', BARE));
const soda = (color = '#D9482B', mark = '') =>
  path('M-18 0L18 0L22 -6L22 -66L17 -74L-17 -74L-22 -66L-22 -6Z', color) + oval(0, -74, 17, 4, '#D8DEE2') + (mark ? circle(0, -36, 14, '#FFFFFF') + text(0, -30, mark, 17) : path('M-22 -44Q0 -30 22 -50', 'none', 'stroke="#FFFFFF" stroke-width="6"'));
const BUCKET = '#5AA0C8';
const bucket = (color = BUCKET) => path('M-42 -84L42 -84L34 0L-34 0Z', color) + oval(0, -84, 42, 9, '#37474F');
const bucketLid = oval(0, 0, 45, 10, '#3D7FA6') + rect(-8, -14, 16, 9, '#3D7FA6', 3);
const bucketHoles = many(9, (i) => circle(-20 + (i % 3) * 20, -60 + Math.floor(i / 3) * 19, 3, INK, BARE));
const bowl = path('M-40 -28Q-36 0 -14 0L14 0Q36 0 40 -28Z', '#E7EEF2') + oval(0, -28, 40, 8, '#FFFFFF');
const basin = path('M-70 -46L70 -46L58 0L-58 0Z', '#7FB7D6') + oval(0, -46, 70, 11, '#BFE3F4');
const frame = path('M-52 0L-40 -22L52 -22L40 0Z', '#C98B4B') + path('M-40 -4L-33 -18L41 -18L34 -4Z', '#F5F5EE') + many(6, (i) => line(-28 + i * 11, -4, -21 + i * 11, -18, 'stroke="#A8B0AA" stroke-width="1"'));
const drinkGlass = path('M-18 -52L18 -52L14 0L-14 0Z', '#DDF1F8') + oval(0, -52, 18, 4, '#F3FBFE');
const coil = many(4, (i) => oval(0, -6 - i * 7, 34 - i * 2, 9, '#D7B27A', 'stroke="#8E6630"')) + path('M30 -8Q50 -4 54 6', 'none', STRING);
const string = (d: string) => path(d, 'none', STRING);
const led = rect(-12, -12, 24, 12, '#FFFFFF', 3) + path('M0 -26Q-7 -16 0 -12Q7 -16 0 -26Z', '#FFC93C');

// Pieces that appear in several steps of one project.
const funnel = at(0, -84, bottleTop, 1, 180);
const planter = (filled: boolean, water: boolean) =>
  (water ? path('M-27 -20L27 -20L27 -7Q27 0 21 0L-21 0Q-27 0 -27 -7Z', '#6CBBE6', BARE) : '') +
  path('M-28 -84L-28 -7Q-28 0 -21 0L21 0Q28 0 28 -7L28 -84', 'none') + funnel +
  (filled ? path('M-27 -84Q-26 -66 -10 -53L10 -53Q26 -66 27 -84Z', '#7A5230') : '') + string('M0 -28Q5 -16 0 -3');
const dispenser = path('M-28 -90L28 -90L28 -32Q27 -16 14 -8L-14 -8Q-27 -16 -28 -32Z', PET) + oval(0, -90, 28, 6, '#E9F7FC');
const dispenserTape = line(-28, -90, 28, -90, 'stroke="#F0C95A" stroke-width="7"') + line(-14, -8, 14, -8, 'stroke="#F0C95A" stroke-width="7"');
const handle = string('M-24 -84Q0 -136 24 -84');
const loop = (x: number, y: number) => oval(x, y, 24, 11, 'none', 'stroke="#7FA9C4" stroke-width="8"');
const drawer = path('M-118 -60L118 -60L138 0L-138 0Z', '#B98A5A') + path('M-106 -54L106 -54L121 -6L-121 -6Z', '#E9D3B2');
const braid = (length: number) =>
  many(length, (i) => oval(0, i * 11, 11, 7, ['#E9F1F6', '#8FB8DE', '#F0B8B0'][i % 3], `transform="rotate(${i % 2 ? 35 : -35} 0 ${i * 11})"`));
const paperPot = path('M-22 -44L22 -44L19 0L-19 0Z', '#F2EFE4') + print(-13, -32, 26, 3) + oval(0, -44, 22, 5, '#7A5230');
const STAND = 'M-50 0L50 0L50 -28L38 -28L38 -14L26 -14L-38 -100L-50 -100Z';
const phone = rect(-21, -82, 42, 82, '#2B3138', 6) + rect(-17, -74, 34, 64, '#7CC0EA', 2) + path('M-5 -50L9 -42L-5 -34Z', '#FFFFFF');
const standWithPhone =
  path('M-58 0L-6 -14L-6 -108L-14 -108L-44 -32L-44 -18L-52 -16L-52 -26L-58 -24Z', CARD) + path('M46 0L-6 -14L-6 -108L2 -108L32 -32L32 -18L40 -16L40 -26L46 -24Z', '#BD8C52') + at(-6, -12, phone, 1.05);
const compartments = (paint: boolean) => {
  const [a, b, c] = paint ? ['#5BA8A0', '#F2A65A', '#E2725B'] : [CARD, '#C99758', '#DDB27C'];
  return path('M-84 0L84 0L96 12L-72 12Z', '#BD8C52') + rect(-74, -72, 34, 74, a) + oval(-57, -72, 17, 5, '#8A5F31') + rect(-38, -54, 46, 56, b) + oval(-15, -54, 23, 5, '#8A5F31') + rect(10, -30, 62, 32, c) + oval(41, -30, 31, 5, '#8A5F31');
};
const window = rect(-18, -66, 36, 34, '#5A4632');
const feeder = cartonBody + window + path('M-18 -66L18 -66L25 -78L-25 -78Z', '#4A90D9') + line(-44, -18, 44, -18, 'stroke="#8E6630" stroke-width="6"');
const seeds = path('M-18 -32L18 -32L18 -42Q0 -52 -18 -42Z', '#E5B94E');
const PATCHES = ['#E2725B', '#F2B632', '#5BA8A0', '#8C6BB1', '#E88FB0', '#6CC05A'];
const patch = (x: number, y: number, i: number) => path(`M${x} ${y}l14 -3l3 13l-13 5Z`, PATCHES[i % 6], 'stroke-width="1"');
const patches = many(20, (i) => patch(-30 + (i % 4) * 15, -78 + Math.floor(i / 4) * 15, i * 5 + Math.floor(i / 4)));
const lantern = jarBody + patches + string('M-27 -87L27 -87');
const ropeTo = (turns: number) => many(turns, (i) => line(-23, -4 - i * 6, 23, -5 - i * 6, 'stroke="#C9A063" stroke-width="6"') + line(-23, -7 - i * 6, 23, -8 - i * 6, 'stroke="#8E6630" stroke-width="1"'));
const potPlant = pot + at(-8, -60, plant, 1.2);
const bottleInPot = at(32, -140, wine('#9CCFE0'), 0.75, 188);
const pins = (y: number) =>
  [[-48, 0, '4'], [0, 0, '5'], [48, 0, '6'], [-24, -1, '2'], [24, -1, '3'], [0, -2, '1']]
    .map(([x, row, mark]) => at(160 + (x as number) * 0.95, y + (row as number) * 52, soda(PATCHES[Number(mark) - 1], mark as string), 0.68))
    .join('');
const sock = path('M-12 -44L12 -44L12 -18Q30 -14 30 -4Q28 4 14 2L-6 0Q-12 -2 -12 -12Z', '#8C6BB1') + rect(-12, -44, 24, 8, '#FFFFFF');
const ball = circle(0, -18, 18, '#8C6BB1') + path('M-14 -26Q0 -14 16 -24M-12 -8Q4 -20 14 -6', 'none', 'stroke="#FFFFFF" stroke-width="3"');
const layers = (count: number) =>
  many(count, (i) => path(`M${-34 - i * 2.5} ${-2 - i * 20}L${34 + i * 2.5} ${-2 - i * 20}L${36.5 + i * 2.5} ${-22 - i * 20}L${-36.5 - i * 2.5} ${-22 - i * 20}Z`, i % 2 ? '#7FB45A' : '#C58B3F'));
const openBucket = (inside: string) => path('M-42 -84L42 -84L34 0L-34 0Z', '#D6EAF3') + inside + path('M-42 -84L42 -84L34 0L-34 0Z', 'none', 'stroke-width="3"');
const peelsIn = at(-12, -8, orange) + at(12, -16, orange, 1, 160) + at(-8, -34, orange, 1, 190) + at(12, -42, orange) + at(-6, -56, orange);
const spray = rect(-20, -62, 40, 62, '#FBE3A8', 8) + path('M-8 -62L8 -62L8 -74L-8 -74Z', '#FFFFFF') + path('M-18 -90L12 -90L12 -74L-8 -74L-12 -80L-18 -80Z', '#3F9E5F') + path('M4 -74Q14 -68 10 -58', 'none', 'stroke-width="4"');

const cup = (color: string, band = '') => path('M-24 -72L24 -72L17 0L-17 0Z', color) + band + oval(0, -72, 24, 5, '#FFFFFF');
const looseCap = (color: string) => path('M-26 -16L26 -16L26 0Q0 8 -26 0Z', color) + oval(0, -16, 26, 8, color) + many(6, (i) => line(-20 + i * 8, -6, -20 + i * 8, 2));
const foamTray = path('M-50 -26L50 -26L38 0L-38 0Z', '#FFFFFF') + oval(0, -26, 50, 10, '#EDF1F3') + many(5, (i) => circle(-26 + i * 13, -10 + (i % 2) * 4, 2, '#D5DCE0', BARE));
const sprayCan = rect(-18, -84, 36, 84, '#5BA8A0', 4) + path('M-18 -84Q-16 -96 -8 -96L8 -96Q16 -96 18 -84Z', '#CBD2D7') + rect(-7, -108, 14, 12, '#FFFFFF', 2) + rect(-18, -58, 36, 28, '#FFFFFF');

// ------------------------------------------------------------------ one drawing per waste object
export const OBJECT_ART: Record<string, string> = {
  plastic_item: scene(at(95, 172, bottle + label, 0.85) + at(160, 174, tub()) + at(240, 174, bag, 0.9)),
  plastic_bottle: scene(at(160, 176, bottle + label, 1.1)),
  plastic_container: scene(at(120, 174, tub(), 1.3) + at(218, 174, tub('#FBE3DF'), 1)),
  plastic_bag: scene(at(160, 176, bag, 1.45)),
  plastic_cup: scene(at(122, 174, cup('#DDF1F8'), 1.5) + at(208, 174, cup('#E2725B'), 1.3)),
  plastic_lid: scene(at(116, 164, looseCap('#4A90D9'), 1.6) + at(210, 170, looseCap('#E2725B'), 1.3)),
  foam: scene(at(160, 168, foamTray, 1.7)),
  paper_item: scene(at(120, 172, sheet, 1.4, -6) + at(206, 174, sheet, 1.3, 8)),
  newspaper: scene(at(160, 168, newspaper, 1.7)),
  cardboard: scene(at(160, 160, box, 1.7)),
  drink_carton: scene(at(160, 176, carton, 1.25)),
  paper_cup: scene(at(160, 176, cup('#F7F3EA', path('M-21.5 -50L21.5 -50L19 -24L-19 -24Z', '#B98A5A')), 1.7)),
  glass_item: scene(at(118, 176, wine(), 1) + at(206, 176, jar, 1)),
  glass_bottle: scene(at(160, 178, wine(), 1.1)),
  glass_jar: scene(at(160, 176, jar, 1.35)),
  metal_item: scene(at(110, 172, soda(), 1.3) + at(210, 172, tin(), 1.3)),
  aluminum_can: scene(at(160, 176, soda(), 1.8)),
  metal_container: scene(at(160, 168, tin(), 1.6)),
  metal_lid: scene(at(116, 162, looseCap('#D9A13B'), 1.6) + at(212, 170, looseCap('#CBD2D7'), 1.2)),
  aerosol: scene(at(160, 176, sprayCan, 1.3)),
  organic_item: scene(at(84, 164, banana, 2.6) + at(166, 172, apple, 3) + at(246, 172, orange, 2.5)),
  fruit_peel: scene(at(104, 168, orange, 3.2) + at(222, 164, banana, 3.2)),
  food_scraps: scene(at(160, 174, bowl + at(-14, -26, banana) + at(8, -26, apple, 0.8) + at(20, -28, orange, 0.8), 2)),
};

// ------------------------------------------------------------------ finished projects
export const PROJECT_ART: Record<string, string> = {
  bottle_planter: scene(sun(268, 40) + at(160, 178, planter(true, true) + at(0, -84, plant, 1.1), 1.25)),
  bag_dispenser: scene(line(130, 14, 190, 14, 'stroke-width="6"') + path('M160 14L160 36Q160 46 169 40', 'none', 'stroke-width="5"') + at(160, 152, at(0, -88, bagBall) + at(-4, -70, bagBall) + dispenser + dispenserTape + handle + at(0, 12, bagBall, 0.9)), '#F6EFE2', '#F6EFE2'),
  drawer_organizer: scene(at(160, 176, drawer, 1.1) + at(90, 164, openTub(30, '#BFE3F4')) + at(160, 164, openTub(30, '#F8D7A8')) + at(230, 164, openTub(30, '#D5EBC2')) + at(86, 140, pencil(), 0.6, 12) + at(98, 140, pencil('#D9482B'), 0.6, -8) + at(162, 142, scissors, 0.5, -70) + at(230, 138, tape, 0.7)),
  bag_rope: scene(at(96, 30, braid(13)) + at(210, 168, many(4, (i) => oval(0, -8 - i * 11, 56 - i * 4, 14, ['#8FB8DE', '#E9F1F6', '#F0B8B0'][i % 3])))),
  newspaper_pots: scene(at(85, 174, paperPot + at(0, -44, sprout), 1.3) + at(160, 174, paperPot + at(0, -44, plant, 0.8), 1.3) + at(235, 174, paperPot + at(0, -44, sprout), 1.3)),
  handmade_paper: scene(at(130, 168, rect(-44, -110, 88, 110, '#F4EFE0', 5) + many(9, (i) => circle(-32 + ((i * 29) % 66), -96 + i * 10, 2, '#B7AD90', BARE)), 1, -5) + at(212, 172, rect(-38, -92, 76, 92, '#E8F0DC', 5) + at(0, -20, flower('#E2725B', 44)), 1, 7)),
  phone_stand: scene(at(168, 176, standWithPhone, 1.3)),
  desk_organizer: scene(at(102, 106, pencil(), 0.9, 8) + at(94, 106, pencil('#D9482B'), 0.9, -7) + at(138, 122, scissors, 0.8, -80) + at(160, 164, compartments(true), 1) + at(200, 134, tape, 0.6)),
  carton_feeder: outdoors(line(40, 22, 290, 12, 'stroke="#7A5230" stroke-width="10"') + string('M160 60L160 18') + at(160, 172, feeder + at(0, 0, seeds)) + at(196, 152, bird, 0.9) + leaf(70, 20, 40, 26) + leaf(250, 14, 70, 26)),
  jar_lantern: night(circle(160, 110, 88, '#FFD46B', 'stroke="none" opacity="0.25"') + circle(160, 110, 62, '#FFD46B', 'stroke="none" opacity="0.35"') + at(160, 176, lantern + string('M-27 -88Q0 -150 27 -88'), 1.15)),
  rope_vase: scene(at(146, 78, flower('#E2725B'), 1, -14) + at(160, 70, flower('#E88FB0'), 1) + at(174, 78, flower('#8C6BB1'), 1, 14) + at(160, 178, wine() + ropeTo(12), 0.8)),
  bottle_waterer: scene(sun(272, 40) + at(150, 180, bottleInPot + potPlant, 1.1)),
  can_pencil_holder: scene(at(142, 92, pencil(), 1.1, -10) + at(160, 88, pencil('#3465C4'), 1.1) + at(178, 92, pencil('#3F9E5F'), 1.1, 12) + at(160, 172, PAPER_TIN, 1.25)),
  can_planter: scene(sun(52, 40) + at(105, 98, plant, 1.2) + at(105, 172, tin('#5BA8A0', true)) + at(215, 98, plant, 1.2) + at(215, 172, tin('#E2725B', true))),
  can_bowling: scene(pins(176) + at(282, 178, ball)),
  compost_bin: outdoors(at(120, 178, bucket('#3F7D20') + bucketHoles, 1.2) + at(120, 76, oval(0, 0, 46, 10, '#6B4226')) + at(120, 72, plant, 0.9) + at(236, 178, path('M-52 0Q-30 -42 0 -40Q34 -42 52 0Z', '#6B4226') + at(0, -38, sprout, 1.4))),
  citrus_cleaner: scene(many(4, (i) => circle(76 - (i % 2) * 18, 72 + i * 8, 3, '#8CC8E8', BARE)) + at(130, 176, spray, 1.25) + at(220, 172, orange, 1.8) + at(240, 148, orange, 1.4, 160)),
  regrow_onion: scene(sun(268, 42) + at(160, 176, at(-7, -6, onion(62)) + at(7, -6, onion(68)) + path('M-17 -16L17 -16L14 0L-14 0Z', '#8CC8E8', 'stroke="none" opacity="0.6"') + path('M-18 -52L-14 0L14 0L18 -52', 'none'), 1.4)),
  bokashi: outdoors(at(110, 178, bucket() + at(0, -84, bucketLid), 1.15) + at(232, 178, path('M-56 0Q-30 -34 0 -32Q34 -34 56 0Z', '#6B4226') + at(-20, -26, flower('#E2725B', 40)) + at(18, -28, flower('#F2B632', 48)))),
};

// ------------------------------------------------------------------ tutorial steps
export const STEP_ART: Record<string, string[]> = {
  bottle_planter: [
    scene(at(160, 178, bottle, 1.15) + line(124, 81, 196, 81, CUT) + at(232, 88, marker, 1.1, 70)),
    scene(at(98, 176, bottleBase + line(-28, -84, 28, -84, 'stroke="#F0C95A" stroke-width="6"'), 1.15) + at(220, 150, bottleTop + line(-28, 0, 28, 0, 'stroke="#F0C95A" stroke-width="6"'), 1.15) + at(136, 60, scissors, 0.9, 8)),
    scene(at(150, 130, path('M-42 -44L42 -44L42 0L-42 0Z', '#2E79C7') + many(6, (i) => line(-30 + i * 12, -38, -30 + i * 12, -6, 'stroke="#1E5A99"')) + oval(0, -44, 42, 9, '#5E9FE0')) + circle(150, 80, 8, '#B98A4E') + string('M150 80L150 60M150 132L150 184') + size(212, 132, 212, 184) + note(262, 158, '10 cm')),
    scene(at(96, 178, bottleBase, 1.05) + at(220, 96, bottleTop + string('M0 -56L0 -84'), 1.05, 180) + flip(160, 62) + arrow(200, 150, 134, 110)),
    scene(at(130, 178, planter(true, false) + at(0, -84, plant), 1.15) + at(246, 176, path('M-40 0Q-20 -36 0 -34Q26 -36 40 0Z', '#7A5230')) + arrow(220, 128, 168, 92)),
    scene(at(160, 178, planter(false, true), 1.15) + at(160, 60, path('M-30 0Q0 -8 30 0L22 22L-22 22Z', '#7A5230') + at(0, -2, plant, 0.8)) + at(268, 104, wateringCan, 0.9) + drop(212, 92) + drop(208, 110) + arrow(84, 172, 84, 96)),
  ],
  bag_dispenser: [
    scene(at(160, 178, bottle, 1.15) + line(120, 162, 200, 162, CUT) + line(128, 64, 192, 64, CUT) + at(240, 162, scissors, 0.9, 180) + at(238, 64, scissors, 0.9, 180) + note(80, 64, '5 cm')),
    scene(at(140, 168, dispenser + dispenserTape, 1.25) + at(240, 174, tape, 1.2)),
    scene(at(150, 176, dispenser + dispenserTape + circle(-20, -78, 3, INK) + circle(20, -78, 3, INK) + string('M-20 -78Q0 -130 20 -78'), 1.25) + at(256, 170, coil, 0.8)),
    scene(path('M160 8L160 36Q160 46 169 40', 'none', 'stroke-width="5"') + at(160, 152, at(0, -88, bagBall) + at(-2, -66, bagBall) + dispenser + dispenserTape + handle) + at(160, 176, bagBall) + at(62, 70, bagBall) + arrow(86, 54, 128, 52) + arrow(204, 154, 204, 184)),
  ],
  drawer_organizer: [
    scene(path('M50 84L50 176L270 176L270 84', '#E9D3B2', 'stroke="#8A5F31" stroke-width="10"') + at(150, 170, ruler(84), 1, -90) + size(176, 86, 176, 170) + note(222, 130, '− 1 cm')),
    scene(at(90, 172, tub('#BFE3F4'), 1.2) + at(230, 172, tub('#F8D7A8'), 1.2) + line(50, 146, 130, 146, CUT) + line(190, 146, 270, 146, CUT) + at(160, 144, marker, 1, 60) + drop(60, 48) + drop(84, 36) + drop(108, 48)),
    scene(at(96, 174, openTub(32, '#BFE3F4') + line(-28, -32, 28, -32, 'stroke="#F0C95A" stroke-width="6"'), 1.3) + at(220, 92, path('M-31 0L31 0L34 -20L-34 -20Z', '#BFE3F4') + rect(-37, -27, 74, 8, '#8FB8DE', 3)) + at(176, 130, scissors, 1, -160) + at(250, 176, tape)),
    scene(at(160, 176, drawer, 1.1) + at(92, 164, openTub(30, '#BFE3F4')) + at(160, 164, openTub(30, '#F8D7A8')) + at(236, 106, openTub(30, '#D5EBC2')) + arrow(236, 112, 236, 144) + at(88, 140, pencil(), 0.6, 10)),
  ],
  bag_rope: [
    scene(at(160, 178, bag, 1.5) + line(106, 80, 214, 80, CUT) + line(102, 164, 218, 164, CUT) + at(262, 80, scissors, 0.9, 180)),
    scene(rect(60, 74, 170, 44, '#F3F8FB') + line(60, 96, 230, 96, 'stroke="#BFD0DA"') + many(4, (i) => line(94 + i * 34, 66, 94 + i * 34, 126, CUT)) + size(60, 142, 94, 142) + note(78, 168, '5 cm') + loop(274, 96) + at(196, 168, scissors, 0.9, -90)),
    scene(loop(74, 70) + loop(106, 70) + arrow(146, 70, 178, 70) + path('M190 70Q206 50 226 64Q210 92 232 78Q254 56 268 66Q280 72 268 82Q250 86 232 64Q214 48 196 78Q190 80 190 70Z', 'none', 'stroke="#7FA9C4" stroke-width="7"') + path('M40 146Q52 132 64 146Q76 160 88 146Q100 132 112 146Q124 160 136 146Q148 132 160 146Q172 160 184 146Q196 132 208 146Q220 160 232 146Q244 132 256 146Q268 160 280 146', 'none', 'stroke="#7FA9C4" stroke-width="7"')),
    scene(path('M160 44Q130 100 100 176', 'none', 'stroke="#E9F1F6" stroke-width="10"') + path('M160 44L160 178', 'none', 'stroke="#8FB8DE" stroke-width="10"') + path('M160 44Q190 100 220 176', 'none', 'stroke="#F0B8B0" stroke-width="10"') + circle(160, 42, 13, '#8FB8DE') + rect(116, 22, 88, 16, '#F0C95A')),
    scene(rect(116, 14, 88, 14, '#F0C95A') + at(160, 34, braid(8)) + path('M156 122Q130 150 118 182', 'none', 'stroke="#E9F1F6" stroke-width="10"') + path('M160 122L160 184', 'none', 'stroke="#8FB8DE" stroke-width="10"') + path('M164 122Q190 150 202 182', 'none', 'stroke="#F0B8B0" stroke-width="10"') + arrow(226, 170, 186, 138) + arrow(94, 170, 134, 138)),
  ],
  newspaper_pots: [
    scene(at(80, 160, newspaper, 1.1) + arrow(140, 120, 172, 120) + rect(186, 104, 120, 34, '#F2EFE4') + line(186, 112, 306, 112, 'stroke="#BDB8A4"') + line(186, 120, 306, 120, 'stroke="#BDB8A4"') + size(178, 104, 178, 138) + note(246, 164, '15 cm')),
    scene(at(150, 170, rect(-24, -110, 48, 50, '#DDF1F8', 4) + rect(-28, -78, 56, 78, '#F2EFE4') + print(-18, -66, 36, 6)) + path('M178 92L262 92L262 170L178 170', '#E6E1D0') + path('M236 60Q210 34 180 48', 'none', 'stroke="#1B7A3D" stroke-width="5"') + path('M194 36L180 48L196 56', 'none', 'stroke="#1B7A3D" stroke-width="5"') + size(104, 136, 104, 170) + note(64, 154, '5 cm')),
    scene(at(160, 176, rect(-30, -78, 60, 78, '#F2EFE4') + path('M-30 -78L-30 -108L0 -80Z', '#E6E1D0') + path('M30 -78L30 -108L0 -80Z', '#D8D2BC'), 1.1) + arrow(96, 48, 140, 80) + arrow(224, 48, 180, 80)),
    scene(at(96, 176, paperPot, 1.5) + circle(88, 108, 3, '#E5B94E') + circle(104, 108, 3, '#E5B94E') + at(230, 122, drinkGlass) + arrow(230, 60, 230, 28) + arrow(96, 58, 96, 94) + at(240, 178, path('M-34 0Q-18 -28 0 -26Q22 -28 34 0Z', '#7A5230'))),
    outdoors(path('M0 130L320 130L320 200L0 200Z', '#7A5230') + path('M0 130L320 130L320 120L0 120Z', '#A9D18E') + at(160, 184, path('M-22 -44L22 -44L19 0L-19 0Z', '#E6DCC4', 'stroke-dasharray="5 4"') + at(0, -54, plant), 1.15) + arrow(228, 62, 228, 112) + drop(90, 80) + drop(108, 92)),
  ],
  handmade_paper: [
    scene(at(170, 176, bowl + many(5, (i) => rect(-26 + i * 11, -34 - (i % 2) * 5, 10, 9, '#FFFFFF')), 1.4) + at(70, 112, sheet, 0.9, -10) + arrow(106, 84, 138, 106) + clock(276, 62, '12 h')),
    scene(at(160, 178, rect(-26, -22, 52, 22, '#4A5560', 4) + path('M-32 -106L32 -106L24 -22L-24 -22Z', '#E3F2F8') + path('M-29 -76L29 -76L24 -24L-24 -24Z', '#D9D6C8', BARE) + rect(-34, -116, 68, 11, '#4A5560', 4) + path('M-12 -50Q0 -62 12 -50M-10 -38Q0 -28 10 -38', 'none'), 1.2)),
    scene(at(160, 178, basin + oval(0, -46, 46, 7, '#E5E2D4'), 1.2) + at(236, 78, bowl, 0.9, -50) + path('M204 78Q194 94 190 114', 'none', 'stroke="#D9D6C8" stroke-width="9"') + line(98, 60, 124, 122, 'stroke="#C98B4B" stroke-width="7"')),
    scene(at(160, 182, basin, 1.2) + at(160, 92, frame, 1.3) + drop(124, 100) + drop(160, 104) + drop(194, 100) + arrow(258, 118, 258, 62)),
    scene(path('M60 172L90 138L270 138L250 172Z', '#BFD9EE') + at(164, 162, frame, 1.2) + at(170, 128, sponge, 1.1) + arrow(170, 58, 170, 96) + flip(76, 92)),
    scene(path('M70 172L88 152L246 152L232 172Z', '#BFD9EE') + path('M90 160L98 152L226 152L218 160Z', '#F4EFE0') + rect(94, 134, 132, 17, '#E2725B', 2) + rect(102, 117, 118, 17, '#5BA8A0', 2) + rect(92, 100, 126, 17, '#F2B632', 2) + arrow(156, 48, 156, 88) + clock(272, 62, '24 h')),
  ],
  phone_stand: [
    scene(rect(40, 52, 160, 80, CARD) + line(120, 46, 120, 138, 'stroke="#8A5F31" stroke-dasharray="6 5"') + size(40, 150, 200, 150) + note(120, 172, '24 cm') + flip(120, 46) + rect(232, 62, 70, 70, '#BD8C52') + line(232, 62, 232, 132, 'stroke-width="5"') + size(232, 150, 302, 150) + note(268, 172, '12 cm')),
    scene(at(150, 168, rect(-50, -100, 100, 100, CARD) + line(-50, 0, -50, -100, 'stroke-width="5"') + path(STAND, 'none', CUT), 1.35) + at(262, 120, marker, 1.1, 40)),
    scene(at(140, 168, path(STAND, CARD) + line(-50, 0, -50, -100, 'stroke-width="5"'), 1.35) + at(236, 74, path('M0 0L0 -66L-66 -66Z', '#E2BC88', 'stroke-dasharray="5 4"')) + at(216, 112, scissors, 1, 225)),
    scene(at(150, 176, standWithPhone, 1.3) + arrow(242, 46, 190, 74)),
  ],
  desk_organizer: [
    scene(at(150, 162, compartments(false), 1.1) + arrow(246, 66, 246, 116)),
    scene(at(100, 174, rect(-20, -110, 40, 110, CARD) + oval(0, -110, 20, 6, '#8A5F31'), 1) + line(70, 100, 130, 100, CUT) + size(146, 100, 146, 174) + note(186, 138, '10 cm') + at(250, 174, rect(-26, -62, 52, 62, '#C99758'), 1) + line(216, 144, 284, 144, CUT) + note(250, 92, '4 cm') + at(178, 60, scissors, 0.9, 160)),
    scene(at(110, 174, rect(-24, -84, 48, 84, CARD) + rect(-24, -84, 30, 84, '#5BA8A0') + oval(0, -84, 24, 6, '#8A5F31'), 1.1) + at(150, 96, brush, 1.2, 60) + at(240, 174, rect(-26, -40, 52, 40, '#E2725B') + oval(0, -40, 26, 6, '#8A5F31')) + at(240, 112, sheet, 0.6, 14)),
    scene(path('M40 160L210 160L236 180L66 180Z', '#BD8C52') + path('M70 168Q84 160 98 168T126 168T154 168', 'none', 'stroke="#FFFFFF" stroke-width="6"') + at(110, 108, rect(-20, -66, 40, 66, '#5BA8A0') + oval(0, -66, 20, 5, '#8A5F31')) + arrow(110, 116, 110, 148) + at(268, 176, glue, 1.3)),
    scene(at(102, 106, pencil(), 0.9, 8) + at(94, 106, pencil('#D9482B'), 0.9, -7) + at(138, 122, scissors, 0.8, -80) + at(160, 164, compartments(true)) + clock(278, 52, '1 h')),
  ],
  carton_feeder: [
    scene(at(150, 176, carton + rect(-18, -66, 36, 34, 'none', 0, CUT), 1.25) + size(206, 136, 206, 176) + note(250, 158, '5 cm') + at(84, 132, marker, 1, -50)),
    scene(at(150, 178, cartonBody + window + path('M-18 -66L18 -66L25 -78L-25 -78Z', '#4A90D9'), 1.25) + at(236, 120, scissors, 1, 200) + arrow(84, 112, 84, 74)),
    scene(at(150, 168, feeder, 1.2) + arrow(268, 146, 218, 146) + many(3, (i) => drop(132 + i * 18, 176))),
    scene(string('M160 34Q130 14 160 8Q190 14 160 34') + at(160, 178, feeder + seeds, 1.2) + at(262, 70, path('M-24 -30L24 -30L20 0L-20 0Z', '#E9D3B2') + path('M-22 -30Q0 -44 22 -30Z', '#E5B94E'), 1, -40) + path('M236 70Q210 90 186 118', 'none', 'stroke="#E5B94E" stroke-width="6" stroke-dasharray="2 9"')),
    outdoors(line(30, 24, 300, 14, 'stroke="#7A5230" stroke-width="10"') + string('M150 58L150 20') + at(150, 142, feeder + seeds, 0.82) + at(182, 126, bird, 0.8) + size(244, 22, 244, 170) + note(282, 100, '2 m')),
  ],
  jar_lantern: [
    scene(at(160, 182, basin, 1.25) + at(160, 144, jarBody + rect(-32, -62, 64, 30, '#FFF6DC'), 1.1) + circle(104, 112, 9, '#FFFFFF') + circle(122, 104, 6, '#FFFFFF') + circle(212, 110, 10, '#FFFFFF') + at(216, 78, sponge, 1, -60)),
    scene(at(90, 130, rect(-36, -60, 72, 60, '#E88FB0') + path('M36 -60L20 -44L36 -30L22 -14L36 0', '#FFFFFF'), 1.1) + arrow(142, 96, 176, 96) + many(9, (i) => at(200 + (i % 3) * 36, 78 + Math.floor(i / 3) * 34, patch(0, 0, i), 1.5)) + size(200, 182, 228, 182) + note(266, 184, '3 cm')),
    scene(at(130, 176, jarBody + many(10, (i) => patch(-30 + (i % 4) * 15, -78 + Math.floor(i / 4) * 15, i * 5)), 1.3) + at(184, 110, brush, 1.2, 60) + at(264, 174, bowl + oval(0, -28, 32, 5, '#FFFFFF'), 0.9) + note(264, 124, '2 : 1')),
    scene(at(140, 178, lantern + string('M-27 -88Q0 -140 27 -88'), 1.2) + clock(256, 72, '2 h')),
    night(at(128, 178, circle(0, -42, 60, '#FFD46B', 'stroke="none" opacity="0.4"') + lantern, 1.2) + at(246, 100, led, 1.7) + path('M214 84Q170 40 138 52', 'none', 'stroke="#FFD46B" stroke-width="5"') + path('M152 42L138 52L154 62', 'none', 'stroke="#FFD46B" stroke-width="5"')),
  ],
  rope_vase: [
    scene(at(160, 182, basin, 1.25) + at(160, 150, wine(), 0.95) + circle(106, 112, 9, '#FFFFFF') + circle(212, 110, 10, '#FFFFFF') + circle(124, 106, 6, '#FFFFFF') + at(214, 80, sponge, 1, -60)),
    scene(at(130, 178, wine() + line(-22, -5, 22, -5, 'stroke="#FFFFFF" stroke-width="7"') + ropeTo(1), 1.1) + string('M156 172Q190 176 214 170') + at(252, 170, coil, 0.95) + at(64, 174, glue, 1.1)),
    scene(at(130, 178, wine() + ropeTo(7), 1.1) + string('M154 132Q190 130 214 160') + at(252, 170, coil, 0.85) + path('M78 150Q62 120 82 92', 'none', 'stroke="#1B7A3D" stroke-width="5"') + path('M68 102L82 92L86 108', 'none', 'stroke="#1B7A3D" stroke-width="5"')),
    scene(at(130, 178, wine() + ropeTo(12), 1.1) + string('M154 100L206 92') + at(232, 88, scissors, 0.95, 170) + clock(268, 136, '1 h')),
    scene(at(122, 88, flower('#E2725B', 40), 0.95, -14) + at(140, 80, flower('#E88FB0', 40), 0.95) + at(158, 88, flower('#8C6BB1', 40), 0.95, 14) + at(140, 182, wine() + ropeTo(12), 0.75) + at(256, 92, wateringCan) + drop(196, 72) + drop(192, 90)),
  ],
  bottle_waterer: [
    scene(at(130, 178, potPlant, 1.2) + at(256, 78, wateringCan, 1.1) + drop(188, 62) + drop(184, 80) + drop(196, 76)),
    scene(at(150, 180, path('M-34 -50L34 -50L26 0L-26 0Z', '#E5A98A') + path('M-33 -48L33 -48L27 -3L-27 -3Z', '#7A5230', BARE) + path('M12 -50L28 -50L25 -24L15 -24Z', '#E9D3B2') + at(-10, -48, plant, 0.9), 1.7) + size(216, 95, 216, 139) + note(260, 120, '8 cm')),
    scene(at(150, 180, wine('#CFE9E2') + path('M-21 -70L21 -70L21 -6Q21 -1 16 -1L-16 -1Q-21 -1 -21 -6Z', '#6CBBE6', BARE), 1.1) + at(244, 62, path('M-30 -14L10 -14Q22 -12 22 4L8 4Q8 -2 0 -2L-30 -2Z', '#B9C0C4'), 1, 180) + drop(224, 66) + arrow(206, 40, 166, 24)),
    scene(at(104, 180, potPlant, 1.1) + at(214, 40, wine('#6CBBE6'), 0.85, 180) + path('M196 160Q196 150 206 152L226 154Q236 158 230 168L206 172Z', '#F0C3A0') + path('M190 168Q160 176 140 136', 'none', 'stroke="#1B7A3D" stroke-width="5"') + path('M136 152L140 136L154 144', 'none', 'stroke="#1B7A3D" stroke-width="5"') + flip(270, 70)),
    scene(at(150, 180, bottleInPot + potPlant, 1.1) + arrow(76, 82, 104, 104) + arrow(236, 84, 204, 106)),
  ],
  can_pencil_holder: [
    scene(at(150, 176, tin() + drop(-14, -48) + drop(10, -36), 1.35) + at(252, 168, oval(0, -8, 30, 10, '#E3E8EB') + oval(0, -8, 20, 6, 'none')) + at(66, 170, rect(-30, -44, 60, 44, '#8FC98A') + circle(0, -22, 10, '#E2725B'), 1, -8)),
    scene(at(140, 176, tin() + oval(0, -78, 30, 8, 'none', 'stroke="#F0C95A" stroke-width="7"'), 1.35) + at(212, 44, pliers, 1.1, 60) + at(252, 176, tape, 1.1)),
    scene(at(76, 174, tin(), 1.1) + size(116, 88, 116, 174) + rect(142, 74, 160, 68, '#F2A65A') + many(8, (i) => circle(156 + i * 18, 94 + (i % 2) * 26, 6, '#FFFFFF', BARE)) + at(142, 166, ruler(160)) + note(280, 52, '+1 cm')),
    scene(rect(96, 130, 200, 46, '#F2A65A') + many(8, (i) => circle(112 + i * 24, 142 + (i % 2) * 20, 5, '#FFFFFF', BARE)) + at(126, 152, tin(), 1, 90) + arrow(212, 108, 262, 108) + at(50, 170, glue, 1.1)),
    scene(at(142, 92, pencil(), 1.1, -10) + at(160, 88, pencil('#3465C4'), 1.1) + at(178, 92, pencil('#3F9E5F'), 1.1, 12) + at(160, 172, PAPER_TIN, 1.25) + clock(270, 62, '30 min')),
  ],
  can_planter: [
    scene(at(130, 176, tin() + oval(0, -78, 30, 8, 'none', 'stroke="#F0C95A" stroke-width="7"'), 1.35) + at(216, 60, pliers, 1, 60) + at(250, 176, tape, 1.1) + drop(60, 70) + drop(74, 90)),
    scene(rect(70, 160, 160, 16, '#C98B4B', 3) + at(150, 160, tinUpsideDown + many(4, (i) => circle(-18 + i * 12, -72 + (i % 2) * 4, 2.5, INK)), 1.2) + at(160, 74, nail, 1.2) + at(214, 40, hammer, 1.1, 50)),
    scene(at(140, 176, tin('#5BA8A0', true) + path('M30 -70L30 -5Q18 2 8 3L8 -70Z', '#CBD2D7'), 1.35) + at(176, 116, brush, 1.2, 60) + at(262, 174, rect(-20, -34, 40, 34, '#5BA8A0', 3) + oval(0, -34, 20, 5, '#8FD0C8'))),
    scene(at(150, 176, path('M-30 -78L-30 0L30 0L30 -78', '#E9EEF1') + rect(-29, -58, 58, 44, '#7A5230', 0, BARE) + many(8, (i) => circle(-24 + i * 7, -7 + (i % 2) * 3, 4, '#A8B0B5')) + path('M-30 -78L-30 0L30 0L30 -78', 'none', 'stroke-width="3"'), 1.5) + size(216, 154, 216, 176) + note(256, 168, '2 cm') + size(90, 59, 90, 89) + note(50, 76, '3 cm')),
    scene(sun(52, 40) + at(150, 98, plant, 1.2) + oval(150, 178, 56, 9, '#FFFFFF') + at(150, 172, tin('#5BA8A0', true)) + at(260, 90, wateringCan) + drop(200, 70) + drop(196, 88)),
  ],
  can_bowling: [
    scene(at(90, 176, soda(), 1.25) + drop(60, 34) + drop(90, 28) + drop(120, 34) + at(210, 176, soda('#3465C4') + rect(-15, -78, 30, 8, '#F0C95A', 2), 1.25) + at(278, 176, tape)),
    scene(at(90, 176, soda('#E2725B', '1'), 1.3) + rect(146, 60, 130, 44, '#F2B632') + at(236, 176, soda('#F2B632', '2'), 1.15) + arrow(176, 112, 202, 136) + at(292, 92, marker, 0.9, 30)),
    scene(at(62, 160, sock, 1.3) + arrow(112, 130, 142, 130) + at(176, 152, circle(0, -14, 14, '#8C6BB1')) + arrow(202, 130, 228, 130) + at(266, 158, ball, 1.4)),
    scene(pins(176) + arrow(250, 54, 196, 54)),
    scene(at(-66, 0, pins(174)) + at(286, 176, ball) + path('M256 150Q220 116 172 124', 'none', 'stroke="#1B7A3D" stroke-width="5"') + path('M186 112L172 124L188 134', 'none', 'stroke="#1B7A3D" stroke-width="5"') + size(160, 186, 286, 186) + note(226, 74, '3 m')),
  ],
  compost_bin: [
    scene(at(140, 178, bucket('#6FAF52') + bucketHoles, 1.25) + at(140, 40, bucketLid + many(4, (i) => circle(-24 + i * 16, 2, 2.5, INK))) + at(268, 130, `<g transform="scale(-1 1)">${drill}</g>`, 1.1)),
    scene(at(150, 176, rect(-54, 0, 108, 8, '#B9C0C4', 3) + openBucket(layers(1)), 1.25) + dryLeaf(120, 50, 30) + dryLeaf(150, 36, 80) + dryLeaf(178, 56, 120) + size(226, 148, 226, 174) + note(266, 164, '5 cm')),
    scene(at(130, 178, openBucket(layers(3)), 1.25) + at(120, 60, banana) + at(146, 52, orange) + at(236, 176, path('M-40 0Q-20 -34 0 -32Q26 -34 40 0Z', '#C58B3F') + dryLeaf(-14, -18, -20) + dryLeaf(6, -12, 20)) + note(236, 112, '1 : 2') + arrow(134, 20, 134, 34)),
    scene(at(140, 178, openBucket(layers(3)), 1.25) + line(140, 24, 152, 148, 'stroke="#C98B4B" stroke-width="8"') + path('M108 48Q144 20 178 48', 'none', 'stroke="#1B7A3D" stroke-width="5"') + path('M164 44L178 48L180 34', 'none', 'stroke="#1B7A3D" stroke-width="5"') + clock(262, 64, '7 d') + drop(60, 70) + drop(76, 88)),
    outdoors(at(90, 178, path('M-56 0Q-30 -50 0 -48Q34 -50 56 0Z', '#4E3018') + many(6, (i) => circle(-26 + i * 10, -14 - (i % 3) * 8, 2.5, '#7A5230', BARE))) + note(90, 108, '1 : 3') + arrow(150, 140, 180, 140) + at(242, 178, potPlant)),
  ],
  citrus_cleaner: [
    scene(at(170, 178, jarBody + peelsIn, 1.35) + at(66, 168, orange, 1.8) + arrow(96, 110, 130, 70)),
    scene(at(130, 178, path('M-31 -70L31 -70L31 -11Q31 -1 21 -1L-21 -1Q-31 -1 -31 -11Z', '#FBE9B0', BARE) + peelsIn + path('M-26 -92L-26 -82Q-32 -80 -32 -71L-32 -11Q-32 0 -21 0L21 0Q32 0 32 -11L32 -71Q32 -80 26 -82L26 -92', 'none', 'stroke-width="3"'), 1.3) + at(258, 62, rect(-20, -20, 40, 74, '#FFFFFF', 6) + rect(-7, -38, 14, 18, '#FFFFFF') + rect(-20, 2, 40, 26, '#8FC98A'), 1, -110) + path('M208 60Q160 52 146 76', 'none', 'stroke="#FBE9B0" stroke-width="8"')),
    scene(at(130, 178, jarBody + path('M-31 -70L31 -70L31 -11Q31 -1 21 -1L-21 -1Q-31 -1 -31 -11Z', '#F8D98A', BARE) + peelsIn + lid, 1.3) + clock(252, 78, '14 d'), '#C9CFDC', '#B2BACB'),
    scene(at(214, 60, jarBody + at(0, -14, peelsIn, 0.8), 0.85, -110) + path('M134 66Q112 72 106 88', 'none', 'stroke="#F8D98A" stroke-width="9"') + path('M66 92Q106 138 146 92Z', '#D8DEE2') + line(146, 92, 186, 88, 'stroke-width="6"') + at(104, 180, bowl + oval(0, -28, 34, 6, '#F8D98A'), 1.05) + drop(106, 126)),
    scene(at(160, 178, spray + rect(-14, -44, 28, 22, '#FFFFFF') + at(0, -26, orange, 0.6), 1.35) + note(262, 92, '1 : 1') + many(4, (i) => circle(100 - (i % 2) * 18, 58 + i * 8, 3, '#8CC8E8', BARE))),
  ],
  regrow_onion: [
    scene(at(100, 118, onion(90), 1.2, 90) + line(124, 88, 124, 150, CUT) + at(124, 182, scissors, 0.7, -90) + size(66, 72, 124, 72) + note(94, 48, '5 cm')),
    scene(at(150, 178, at(-7, -8, onion(0)) + at(7, -8, onion(0)) + path('M-17 -14L17 -14L14 0L-14 0Z', '#8CC8E8', 'stroke="none" opacity="0.6"') + path('M-18 -52L-14 0L14 0L18 -52', 'none'), 1.9) + at(258, 84, wateringCan) + drop(198, 64) + drop(194, 82)),
    scene(rect(40, 16, 150, 130, '#BFE3F7', 3) + line(115, 16, 115, 146) + sun(78, 50) + rect(30, 146, 170, 10, '#FFFFFF') + at(150, 146, at(-6, -8, onion(22)) + at(6, -8, onion(28)) + path('M-18 -52L-14 0L14 0L18 -52', 'none'), 1.1) + clock(262, 70, '2 d')),
    scene(at(110, 178, at(-7, -6, onion(62)) + at(7, -6, onion(68)) + path('M-18 -52L-14 0L14 0L18 -52', 'none'), 1.35) + line(74, 88, 146, 88, CUT) + at(188, 88, scissors, 0.9, 180) + at(258, 180, pot + at(0, -56, onion(24)), 0.9) + note(258, 52, '7–10 d')),
  ],
  bokashi: [
    scene(at(90, 178, bucket(), 0.95) + at(212, 112, path('M-42 -84L42 -84L34 0L-34 0Z', '#7FC0E0') + oval(0, -84, 42, 9, '#37474F') + many(5, (i) => circle(-22 + i * 11, -5, 2.8, INK)), 0.95) + path('M170 136Q150 160 128 120', 'none', 'stroke="#1B7A3D" stroke-width="5"') + path('M126 136L128 120L142 128', 'none', 'stroke="#1B7A3D" stroke-width="5"') + at(262, 176, drill, 0.9)),
    scene(at(130, 178, openBucket(layers(1)), 1.25) + at(110, 130, banana, 0.9) + at(148, 134, orange, 0.9) + at(236, 72, path('M-34 -6L14 -6', 'none', 'stroke="#7C868C" stroke-width="6"') + oval(-40, -6, 15, 8, '#E5C48A')) + many(6, (i) => circle(178 + (i % 3) * 8, 88 + i * 6, 2.2, '#C58B3F', BARE)) + size(186, 148, 186, 176) + note(228, 164, '3 cm')),
    scene(at(150, 178, openBucket(layers(2) + oval(0, -46, 32, 6, '#FFFFFF')), 1.25) + arrow(150, 62, 150, 108) + at(252, 70, bucketLid) + arrow(230, 48, 190, 44)),
    scene(at(104, 110, bucket(), 0.8, 60) + path('M172 66Q190 76 192 112', 'none', 'stroke="#B98A4E" stroke-width="8"') + at(192, 178, drinkGlass + path('M-16 -24L16 -24L14 -1L-14 -1Z', '#B98A4E', BARE), 1.1) + note(262, 74, '1 : 100') + at(262, 178, pot + at(0, -60, flower('#E2725B', 28)), 0.75)),
    outdoors(path('M0 110L320 110L320 200L0 200Z', '#7A5230') + path('M0 110L320 110L320 100L0 100Z', '#A9D18E') + oval(170, 168, 52, 15, '#C58B3F') + many(5, (i) => circle(140 + i * 15, 166 + (i % 2) * 6, 4, PATCHES[i % 6])) + size(244, 110, 244, 154) + note(284, 134, '20 cm') + at(66, 100, bucket() + at(0, -84, bucketLid), 0.85) + at(170, 100, sprout, 1.5)),
  ],
};
