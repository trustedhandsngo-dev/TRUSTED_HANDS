/**
 * Draws the original demonstration artwork shipped in seed-assets/. Everything is generated here,
 * so there are no third-party licences. Run again only if you want to change the samples.
 * Requires ffmpeg for the two short videos.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import sharp from 'sharp';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';

const OUT = path.resolve('seed-assets');
const W = 1600;
const H = 1000;
const SKINS = ['#8D5A3B', '#B97D56', '#6F442C', '#C99470'];
const CLOTH = ['#174D3C', '#E8B85C', '#B4533C', '#2E6F8E', '#7A4E7E', '#F3EBDD', '#23845B'];

let seed = 7;
const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const choose = (list) => list[Math.floor(random() * list.length)];

const svg = (body, w = W, h = H) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
const circle = (x, y, r, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const rect = (x, y, w, h, fill, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
const shape = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const line = (d, stroke, width) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

function person(x, y, s = 1, { cloth = choose(CLOTH), skin = choose(SKINS), arms = 'down', hair = '#241A15' } = {}) {
  const arm = arms === 'up' ? 'M-38,-96 Q-86,-130 -92,-176 M38,-96 Q86,-130 92,-176' : arms === 'forward' ? 'M-36,-96 Q-20,-52 34,-52 M36,-96 Q58,-64 84,-62' : 'M-38,-96 Q-62,-60 -58,-18 M38,-96 Q62,-60 58,-18';
  return `<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="124" rx="70" ry="12" fill="#000" opacity=".12"/>
${line('M-18,10 L-22,116 M18,10 L22,116', '#2B3A34', 24)}${shape('M-46,24 L-34,-96 Q0,-126 34,-96 L46,24 Z', cloth)}${line(arm, skin, 18)}
${circle(0, -146, 38, skin)}${shape('M-39,-150 Q-36,-196 4,-190 Q40,-188 39,-146 Q20,-168 -8,-166 Q-28,-164 -39,-150 Z', hair)}</g>`;
}
const tree = (x, y, s = 1, leaf = '#23845B') => `<g transform="translate(${x},${y}) scale(${s})">${line('M0,0 L0,-120 M0,-70 L-34,-108 M0,-90 L30,-128', '#6B4A32', 16)}${circle(0, -176, 78, leaf)}${circle(-58, -132, 52, leaf)}${circle(56, -142, 56, leaf)}${circle(18, -190, 44, '#fff', 'opacity=".10"')}</g>`;
const sapling = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="4" rx="46" ry="14" fill="#7A5233"/>${line('M0,0 Q4,-40 0,-72', '#2F6B47', 8)}${shape('M0,-62 Q-50,-92 -54,-50 Q-22,-32 0,-62Z', '#23845B')}${shape('M2,-70 Q46,-112 60,-70 Q32,-46 2,-70Z', '#3FA06F')}</g>`;
const hut = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})">${rect(-100, -110, 200, 110, '#C98F5A')}${shape('M-140,-104 L0,-220 L140,-104 Z', '#7A4A2B')}${rect(-26, -76, 52, 76, '#4A2E1F', 24)}${rect(46, -80, 34, 30, '#F3EBDD', 4)}</g>`;
const book = (x, y, s = 1, c = '#B4533C') => `<g transform="translate(${x},${y}) scale(${s})">${shape('M0,0 Q-50,-34 -100,-8 L-100,-70 Q-50,-96 0,-62 Z', '#FFFDF6')}${shape('M0,0 Q50,-34 100,-8 L100,-70 Q50,-96 0,-62 Z', '#F1EADA')}${line('M-100,-4 Q-50,-30 0,4 Q50,-30 100,-4', c, 10)}</g>`;
const bowl = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})">${shape('M-60,0 Q0,86 60,0 Z', '#B4533C')}<ellipse cx="0" cy="0" rx="60" ry="14" fill="#F2D79B"/>${line('M-18,-28 Q-34,-50 -14,-70 M18,-24 Q2,-48 24,-72', '#FFFDF6', 6)}</g>`;
const dog = (x, y, s = 1, c = '#B57A47') => `<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="6" rx="130" ry="14" fill="#000" opacity=".12"/>${line('M-70,-20 L-76,0 M-30,-20 L-30,0 M46,-20 L48,0 M82,-20 L90,0', c, 22)}<ellipse cx="6" cy="-48" rx="102" ry="48" fill="${c}"/>${line('M-88,-62 Q-132,-96 -112,-128', c, 16)}${circle(100, -100, 42, c)}<ellipse cx="136" cy="-88" rx="32" ry="20" fill="${c}"/>${circle(164, -92, 8, '#241A15')}${circle(110, -110, 6, '#241A15')}${shape('M76,-130 Q50,-120 62,-74 Q86,-86 94,-122Z', '#7A4A2B')}</g>`;
const tent = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})">${shape('M-230,0 L-230,-130 L0,-240 L230,-130 L230,0 Z', '#F6F1E4')}${shape('M-250,-124 L0,-250 L250,-124 L224,-104 L0,-214 L-224,-104 Z', '#2E6F8E')}${rect(-60, -110, 120, 110, '#2B3A34')}${shape('M0,-136 C-40,-176 -66,-124 0,-104 C66,-124 40,-176 0,-136Z', '#B4533C')}</g>`;
const bunting = (y) => Array.from({ length: 22 }, (_, i) => shape(`M${i * 76 - 10},${y + Math.sin(i / 2.2) * 26} l60,6 l-34,54 z`, CLOTH[i % 5])).join('') + line(`M0,${y} Q400,${y + 50} 800,${y} T1600,${y}`, '#4B5A52', 4);

function backdrop({ sky = ['#F6E3B8', '#FBF3DF'], sun = '#E8B85C', far = '#9DBB9A', mid = '#5F8F6B', ground = '#C9B98A', sunX = 1230 } = {}) {
  return `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs>
${rect(0, 0, W, H, 'url(#s)')}${circle(sunX, 250, 130, sun)}${shape('M0,520 Q260,360 560,500 T1100,470 T1600,430 V1000 H0Z', far)}${shape('M0,620 Q360,520 760,610 T1600,580 V1000 H0Z', mid)}${shape('M0,750 Q420,690 820,745 T1600,720 V1000 H0Z', ground)}`;
}

const crowd = (n, y, from, to, s, arms) => Array.from({ length: n }, (_, i) => person(from + (i * (to - from)) / Math.max(1, n - 1), y + (i % 2) * 22, s * (0.92 + random() * 0.16), { arms: arms ?? choose(['down', 'down', 'forward']) })).join('');

const SCENES = {
  hero: () => backdrop({ sky: ['#CFE1D4', '#F8EFD6'] }) + tree(190, 700, 1.5) + tree(380, 640, 0.9, '#3B7A55') + tree(1470, 690, 1.3, '#1F6B4B') + crowd(5, 790, 720, 1370, 1.35) + sapling(560, 880, 1.6) + person(440, 800, 1.25, { arms: 'forward' }),
  education: () => backdrop({ sky: ['#DCE8EF', '#FBF3DF'] }) + rect(900, 300, 520, 330, '#8A5A3B', 10) + rect(924, 324, 472, 282, '#1F4B3D') + line('M980,400 h160 M980,450 h260 M980,500 h120 M1250,520 l50,-80 l50,80 z', '#F3EBDD', 9) + person(780, 720, 1.35, { arms: 'forward' }) + crowd(4, 850, 220, 640, 0.92) + book(330, 940, 1.1) + book(1180, 880, 1.2, '#2E6F8E'),
  women: () => backdrop({ sky: ['#F3DCD0', '#FCF3E4'], far: '#C7A58E', mid: '#8E6A7C', ground: '#E3CFA8' }) + crowd(4, 740, 360, 1180, 1.45) + [470, 820, 1100].map((x) => rect(x - 80, 880, 190, 26, '#6B4A32', 6) + rect(x - 20, 830, 90, 50, choose(CLOTH), 18)).join(''),
  health: () => backdrop({ sky: ['#D6E9E6', '#F7F3E3'] }) + tent(1040, 780, 1.55) + crowd(4, 830, 150, 590, 1.05) + person(760, 820, 1.2, { cloth: '#F3EBDD', arms: 'forward' }) + tree(1500, 640, 0.9),
  trees: () => backdrop({ sky: ['#D5E7D2', '#F8F1D8'] }) + [140, 330, 1260, 1450].map((x, i) => tree(x, 650 + (i % 2) * 40, 0.9 + (i % 3) * 0.25)).join('') + person(640, 770, 1.3, { arms: 'forward' }) + person(980, 790, 1.2) + [520, 760, 880, 1120, 360, 1260].map((x, i) => sapling(x, 880 + (i % 3) * 30, 1.1)).join(''),
  river: () => backdrop({ sky: ['#CDE2EA', '#F6F0DC'] }) + shape('M0,760 Q400,690 800,770 T1600,740 V1000 H0Z', '#4E93A8') + [820, 880, 940].map((y) => line(`M80,${y} q90,-26 180,0 t180,0 M760,${y + 14} q90,-26 180,0 t180,0 t180,0`, '#BFE0E6', 7)).join('') + person(300, 640, 1.05, { arms: 'forward' }) + person(520, 660, 1.05) + rect(560, 700, 70, 54, '#E8B85C', 10) + tree(1320, 640, 1.2) + tree(1490, 700, 0.8),
  animals: () => backdrop({ sky: ['#F6E0BE', '#FBF4E2'] }) + hut(260, 720, 1.3) + dog(700, 850, 1.5) + dog(1230, 880, 1.15, '#5E4636') + bowl(990, 880, 1.2) + person(1450, 770, 1.15, { arms: 'forward' }),
  food: () => backdrop({ sky: ['#F4DDC4', '#FCF2E0'], far: '#C99A6E', mid: '#8F6B48' }) + crowd(5, 700, 300, 1300, 1.15) + rect(120, 800, 1360, 44, '#7A4A2B', 8) + rect(180, 844, 28, 130, '#5C3722') + rect(1390, 844, 28, 130, '#5C3722') + [260, 470, 690, 910, 1120, 1330].map((x) => bowl(x, 780, 1.05)).join(''),
  tribal: () => backdrop({ sky: ['#E7D9C2', '#F9F1DE'], far: '#8DA37C', mid: '#56744C' }) + hut(330, 740, 1.25) + hut(720, 700, 0.95) + hut(1280, 760, 1.4) + tree(1000, 660, 1.2, '#2F6B47') + crowd(3, 860, 560, 980, 1.05),
  relief: () => backdrop({ sky: ['#C5D3DA', '#E9E8DD'], sun: '#E7D9AE', far: '#8398A0', mid: '#5B7A74' }) + crowd(5, 780, 380, 1220, 1.2, 'forward') + [200, 330, 270, 1350, 1440].map((x, i) => rect(x, 840 - (i === 2 ? 106 : 0), 120, 106, '#C08A4F', 6) + rect(x + 52, 840 - (i === 2 ? 106 : 0), 16, 106, '#8F6234')).join(''),
  community: () => backdrop() + bunting(110) + crowd(7, 780, 240, 1360, 1.2, 'up'),
  event: () => backdrop({ sky: ['#2F5C5A', '#E8C583'], sun: '#F7E2A8', far: '#356652', mid: '#27503F', ground: '#B99F68' }) + bunting(90) + rect(520, 520, 560, 180, '#F3EBDD', 8) + rect(500, 700, 600, 40, '#7A4A2B') + person(800, 600, 1, { arms: 'up' }) + crowd(8, 880, 180, 1420, 0.85),
  water: () => backdrop({ sky: ['#D3E6EE', '#F7F0DC'], ground: '#C7A874' }) + shape('M420,420 L800,300 L1180,420 Z', '#B4533C') + rect(480, 420, 640, 250, '#EADDC2') + line('M1140,420 v330', '#2E6F8E', 30) + rect(1060, 740, 180, 150, '#5B7A8A', 18) + [1100, 1150, 1200].map((x) => shape(`M${x},300 q22,32 0,48 q-22,-16 0,-48z`, '#2E6F8E')).join('') + person(300, 800, 1.15, { arms: 'forward' }),
};

async function raster(name, markup, w = W, h = H) {
  await sharp(Buffer.from(svg(markup, w, h))).jpeg({ quality: 82, mozjpeg: true }).toFile(path.join(OUT, `${name}.jpg`));
}

function pdf(name, title, paragraphs) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 60 });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c)).on('error', reject).on('end', () => resolve(writeFile(path.join(OUT, `${name}.pdf`), Buffer.concat(chunks))));
    doc.fontSize(11).fillColor('#A33A2B').text('SAMPLE DOCUMENT — FOR DEMONSTRATION ONLY. NOT A GENUINE RECORD.');
    doc.moveDown().fontSize(22).fillColor('#174D3C').text(title);
    for (const p of paragraphs) doc.moveDown().fontSize(11).fillColor('#202B26').text(p, { lineGap: 3 });
    doc.end();
  });
}

await mkdir(OUT, { recursive: true });
for (const [index, [name, draw]] of Object.entries(Object.entries(SCENES))) { seed = 31 + Number(index) * 977; await raster(name, draw()); }

const portraits = [['#DCE8DF', '#174D3C'], ['#F6E3B8', '#B4533C'], ['#DDE6EF', '#2E6F8E'], ['#EFDDE6', '#7A4E7E'], ['#E8E4D2', '#23845B']];
for (const [i, [bg, cloth]] of portraits.entries()) {
  await raster(`person-${i + 1}`, `${rect(0, 0, 900, 1100, bg)}${circle(450, 470, 330, '#fff', 'opacity=".45"')}${person(450, 1210, 4.4, { cloth, skin: SKINS[i % 4], arms: 'down' })}`, 900, 1100);
}

const logo = `${circle(256, 256, 244, '#174D3C')}${shape('M250,392 C250,270 180,210 96,214 C100,320 160,394 250,392Z', '#7FC29B')}${shape('M262,392 C262,248 330,150 424,132 C438,270 376,386 262,392Z', '#E8B85C')}${line('M256,420 L256,300', '#F8F8F3', 18)}`;
await sharp(Buffer.from(svg(logo, 512, 512))).png().toFile(path.join(OUT, 'logo.png'));
await sharp(Buffer.from(svg(logo, 512, 512))).resize(96).png().toFile(path.join(OUT, 'favicon.png'));
await sharp(Buffer.from(svg(line('M20,120 C80,20 110,10 100,90 C92,150 150,40 170,70 C180,100 200,110 230,60 C250,40 260,100 330,80 M60,140 L360,110', '#1C2B3A', 6), 400, 160))).png().toFile(path.join(OUT, 'signature.png'));
// Deliberately not a payment link, so the sample code cannot move money.
await QRCode.toFile(path.join(OUT, 'sample-qr.png'), 'SAMPLE QR CODE - DEMONSTRATION ONLY - DO NOT PAY', { width: 600, margin: 2 });

for (const [name, a, b] of [['video-field', 'trees', 'river'], ['video-community', 'community', 'education']]) {
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-loop', '1', '-t', '5', '-i', path.join(OUT, `${a}.jpg`), '-loop', '1', '-t', '5', '-i', path.join(OUT, `${b}.jpg`),
    '-filter_complex', "[0:v]scale=1920:1200,zoompan=z='1+0.0006*on':d=1:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=960x600:fps=24[a];[1:v]scale=1920:1200,zoompan=z='1.08-0.0006*on':d=1:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=960x600:fps=24[b];[a][b]xfade=transition=fade:duration=1:offset=4,format=yuv420p[v]",
    '-map', '[v]', '-c:v', 'libx264', '-crf', '30', '-movflags', '+faststart', path.join(OUT, `${name}.mp4`)]);
}

const lorem = 'This demonstration file shows how documents appear in the digital library. Replace it from the admin dashboard with an approved document from your organisation.';
await pdf('annual-report', 'Sample Annual Report', [lorem, 'Sections usually include a message from leadership, programme summaries, and audited financial statements. No figures are stated here because this is not a genuine report.']);
await pdf('project-report', 'Sample Project Report', [lorem, 'Describe the problem, activities, participation, spending and lessons learned.']);
await pdf('awareness-guide', 'Sample Awareness Guide: Saving Water at Home', [lorem, 'Fix leaking taps. Collect rainwater where it is safe and permitted. Reuse rinse water for plants.']);
console.log('Sample media written to', OUT);
