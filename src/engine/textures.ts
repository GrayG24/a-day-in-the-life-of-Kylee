import * as THREE from 'three';
import { configureTexture } from './renderer';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  g.addColorStop(0, 'rgba(0,0,0,0.58)');
  g.addColorStop(0.5, 'rgba(0,0,0,0.22)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function createSkyGradientTexture(top: string, mid: string, bottom: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, top);
  g.addColorStop(0.52, mid);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSkyDome(top: string, mid: string, bottom: string, radius = 340): THREE.Mesh {
  const geo = new THREE.SphereGeometry(radius, 24, 16);
  const mat = new THREE.MeshBasicMaterial({
    map: createSkyGradientTexture(top, mid, bottom),
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  return new THREE.Mesh(geo, mat);
}

export function createAsphaltTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#252932';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 30 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    ctx.fillRect(x, y, 2, 2);
  }
  // Subtle wear streaks
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(90, 0, 48, 512);
  ctx.fillRect(360, 0, 48, 512);
  // Double yellow center line
  ctx.fillStyle = '#eab308';
  ctx.fillRect(246, 0, 6, 512);
  ctx.fillRect(260, 0, 6, 512);
  // Dashed lane lines
  ctx.fillStyle = '#cbd5e1';
  for (let y = 16; y < 512; y += 64) {
    ctx.fillRect(122, y, 5, 34);
    ctx.fillRect(386, y, 5, 34);
  }
  return configureTexture(new THREE.CanvasTexture(c), renderer, 1, 6);
}

export function createCrosswalkTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = '#252932';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#e2e8f0';
  for (let x = 22; x < 490; x += 58) {
    ctx.fillRect(x, 12, 34, 104);
  }
  return configureTexture(new THREE.CanvasTexture(c), renderer);
}

export function createSidewalkTexture(renderer: THREE.WebGLRenderer, repeatX = 4, repeatY = 8): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#9aa1ad';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const v = 138 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  ctx.strokeStyle = 'rgba(40,45,56,0.35)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  return configureTexture(new THREE.CanvasTexture(c), renderer, repeatX, repeatY);
}

export function createBuildingFacadeTexture(
  renderer: THREE.WebGLRenderer,
  baseColor: string,
  litColor: string,
  darkColor: string,
  cols = 6,
  rows = 12
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 1024);
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 1024);

  // Subtle vertical architectural pilasters
  const cw = 512 / cols;
  const rh = 1024 / rows;
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let col = 0; col < cols; col++) {
    ctx.fillRect(col * cw, 0, 6, 1024);
  }

  for (let r = 0; r < rows; r++) {
    // Spandrel stone band & cornice shadow
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, r * rh, 512, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(0, r * rh + 5, 512, 2);

    const floorLitBias = r > rows - 3 ? 0.72 : r < 2 ? 0.35 : 0.48;
    for (let col = 0; col < cols; col++) {
      const lit = Math.random() < floorLitBias;
      const wx = col * cw + 11;
      const wy = r * rh + 12;
      const ww = cw - 22;
      const wh = rh - 20;

      // Recessed window frame
      ctx.fillStyle = '#0a0d14';
      ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);

      if (lit) {
        const wg = ctx.createLinearGradient(wx, wy, wx, wy + wh);
        wg.addColorStop(0, litColor);
        wg.addColorStop(1, 'rgba(180,145,100,0.32)');
        ctx.fillStyle = wg;
        ctx.fillRect(wx, wy, ww, wh);
        // Subtle blind / interior silhouette
        if (Math.random() < 0.45) {
          ctx.fillStyle = 'rgba(15,20,32,0.38)';
          ctx.fillRect(wx, wy, ww, wh * (0.28 + Math.random() * 0.25));
        }
        // Soft glass reflection diagonal
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + ww * 0.55, wy);
        ctx.lineTo(wx + ww * 0.15, wy + wh);
        ctx.lineTo(wx, wy + wh);
        ctx.closePath();
        ctx.fill();
      } else {
        const dg = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh);
        dg.addColorStop(0, darkColor);
        dg.addColorStop(1, '#0b101b');
        ctx.fillStyle = dg;
        ctx.fillRect(wx, wy, ww, wh);
      }

      // Mullion divider
      ctx.fillStyle = 'rgba(15,20,30,0.65)';
      ctx.fillRect(wx + ww * 0.5 - 1, wy, 2, wh);
      ctx.fillRect(wx, wy + wh * 0.58 - 1, ww, 2);
    }
  }
  return configureTexture(new THREE.CanvasTexture(c), renderer);
}

export type BillboardTheme =
  | 'fashion'
  | 'tech'
  | 'cinema'
  | 'travel'
  | 'sneaker'
  | 'watch'
  | 'jadih'
  | 'bloom'
  | 'crispyAlbum'
  | 'familyFriendly';

export interface BillboardSpec {
  theme: BillboardTheme;
  brand: string;
  headline: string;
  subline: string;
  cta?: string;
}

export function createBillboardTexture(renderer: THREE.WebGLRenderer, spec: BillboardSpec): THREE.CanvasTexture {
  const W = 1024;
  const H = 576;
  const [c, ctx] = makeCanvas(W, H);

  if (spec.theme === 'fashion') {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#18141c');
    g.addColorStop(0.6, '#2b202b');
    g.addColorStop(1, '#4b3338');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Warm editorial spotlight arch
    const sg = ctx.createRadialGradient(730, 290, 40, 730, 290, 320);
    sg.addColorStop(0, 'rgba(244, 211, 181, 0.55)');
    sg.addColorStop(0.6, 'rgba(196, 130, 120, 0.16)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, W, H);

    // Stylized silhouette editorial bust / coat
    ctx.fillStyle = '#0f0c12';
    ctx.beginPath();
    ctx.arc(730, 180, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(645, 576);
    ctx.quadraticCurveTo(655, 290, 730, 255);
    ctx.quadraticCurveTo(805, 290, 815, 576);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 215, 185, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(680, 285);
    ctx.lineTo(730, 360);
    ctx.lineTo(780, 285);
    ctx.stroke();

    // Editorial gold border line
    ctx.strokeStyle = 'rgba(234, 200, 160, 0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    ctx.fillStyle = '#e7c9a9';
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(spec.brand.toUpperCase(), 76, 118);

    ctx.fillStyle = '#faf5f0';
    ctx.font = '700 84px "Bricolage Grotesque", sans-serif';
    ctx.fillText(spec.headline, 74, 286, 520);

    ctx.fillStyle = '#d6c1b2';
    ctx.font = '400 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(spec.subline, 76, 354, 500);

    ctx.fillStyle = '#e7c9a9';
    ctx.fillRect(76, 420, 210, 50);
    ctx.fillStyle = '#18141c';
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText((spec.cta || 'AUTUMN COLLECTION').toUpperCase(), 96, 452);
  } else if (spec.theme === 'tech') {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#071324');
    g.addColorStop(0.55, '#0b2545');
    g.addColorStop(1, '#102f57');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Subtle concentric soundwave rings
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.lineWidth = 2;
    for (let r = 90; r <= 330; r += 48) {
      ctx.beginPath();
      ctx.arc(730, 290, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Illustrated sleek studio headphones
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(730, 270, 128, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(602, 326, 34, 62, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(858, 326, 34, 62, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText(spec.brand.toUpperCase(), 76, 122);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 86px "Bricolage Grotesque", sans-serif';
    ctx.fillText(spec.headline, 74, 278, 490);
    ctx.fillStyle = '#bae6fd';
    ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(spec.subline, 76, 344, 490);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(76, 412, 224, 52);
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText((spec.cta || 'EXPERIENCE NOW').toUpperCase(), 102, 444);
  } else if (spec.theme === 'cinema') {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0f0c18');
    g.addColorStop(0.55, '#2f1935');
    g.addColorStop(1, '#7a2c2f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Horizon sun glow
    const sunG = ctx.createRadialGradient(512, 410, 20, 512, 410, 280);
    sunG.addColorStop(0, 'rgba(253, 224, 155, 0.92)');
    sunG.addColorStop(0.45, 'rgba(244, 114, 90, 0.45)');
    sunG.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sunG;
    ctx.fillRect(0, 0, W, H);

    // Distant skyline silhouette along bottom
    ctx.fillStyle = '#09070f';
    const bars = [0, 70, 140, 210, 275, 360, 440, 520, 595, 675, 760, 840, 920];
    bars.forEach((bx, idx) => {
      const bh = 85 + ((idx * 47) % 130);
      ctx.fillRect(bx, H - bh, 68, bh);
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fcd34d';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText(spec.brand.toUpperCase(), W / 2, 108);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 94px "Bricolage Grotesque", sans-serif';
    ctx.fillText(spec.headline, W / 2, 240, 880);
    ctx.fillStyle = '#fed7aa';
    ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(spec.subline, W / 2, 306, 780);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText((spec.cta || 'IN THEATERS FRIDAY').toUpperCase(), W / 2, 368);
    ctx.textAlign = 'left';
  } else if (spec.theme === 'travel') {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#065f73');
    g.addColorStop(0.55, '#0d9488');
    g.addColorStop(1, '#f59e0b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Sun & gentle ocean waves
    ctx.fillStyle = 'rgba(254, 243, 199, 0.85)';
    ctx.beginPath();
    ctx.arc(780, 190, 88, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#084c61';
    ctx.beginPath();
    ctx.moveTo(0, 420);
    ctx.quadraticCurveTo(260, 360, 520, 420);
    ctx.quadraticCurveTo(780, 480, 1024, 410);
    ctx.lineTo(1024, 576);
    ctx.lineTo(0, 576);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0b6d82';
    ctx.beginPath();
    ctx.moveTo(0, 470);
    ctx.quadraticCurveTo(290, 515, 580, 460);
    ctx.quadraticCurveTo(840, 418, 1024, 475);
    ctx.lineTo(1024, 576);
    ctx.lineTo(0, 576);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fef3c7';
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(spec.brand.toUpperCase(), 76, 128);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 84px "Bricolage Grotesque", sans-serif';
    ctx.fillText(spec.headline, 74, 250, 560);
    ctx.fillStyle = '#e6fffa';
    ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(spec.subline, 76, 316, 520);
  } else if (spec.theme === 'sneaker') {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#18181b');
    g.addColorStop(1, '#312e2b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Angled accent slash
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.moveTo(640, 0);
    ctx.lineTo(1024, 0);
    ctx.lineTo(1024, 576);
    ctx.lineTo(500, 576);
    ctx.closePath();
    ctx.fill();

    // Stylized clean sneaker side silhouette
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(540, 385);
    ctx.lineTo(925, 385);
    ctx.quadraticCurveTo(955, 360, 910, 330);
    ctx.lineTo(790, 290);
    ctx.lineTo(725, 220);
    ctx.lineTo(665, 240);
    ctx.lineTo(625, 295);
    ctx.lineTo(560, 325);
    ctx.quadraticCurveTo(525, 345, 540, 385);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#18181b';
    ctx.fillRect(540, 376, 392, 18);
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.moveTo(640, 335);
    ctx.lineTo(775, 305);
    ctx.lineTo(760, 332);
    ctx.lineTo(648, 355);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fb923c';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText(spec.brand.toUpperCase(), 74, 128);
    ctx.fillStyle = '#fafaf9';
    ctx.font = '900 84px "Bricolage Grotesque", sans-serif';
    ctx.fillText(spec.headline, 72, 268, 450);
    ctx.fillStyle = '#d6d3d1';
    ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(spec.subline, 74, 334, 420);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText((spec.cta || 'LIMITED DROP').toUpperCase(), 74, 434);
  } else if (spec.theme === 'jadih') {
    // GTA 6 inspired Vice sunset poster starring Jason spelled "JADIH"
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#3a1c71');
    g.addColorStop(0.38, '#d76d77');
    g.addColorStop(0.68, '#ff9a8b');
    g.addColorStop(1, '#ffcf86');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Setting Miami sun with horizontal sunset slices
    const sunG = ctx.createLinearGradient(0, 120, 0, 420);
    sunG.addColorStop(0, '#fff4b8');
    sunG.addColorStop(1, '#ff5ea8');
    ctx.fillStyle = sunG;
    ctx.beginPath();
    ctx.arc(690, 275, 165, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(130, 44, 108, 0.36)';
    [300, 330, 358, 382].forEach((sy, idx) => {
      ctx.fillRect(500, sy, 380, 6 + idx * 3);
    });

    // Distant Miami skyline + twilight ocean
    ctx.fillStyle = '#24143e';
    ctx.fillRect(0, 430, W, 146);
    const skyl = [50, 95, 140, 195, 250, 320, 405, 480, 880, 930, 975];
    skyl.forEach((bx, idx) => {
      const bh = 45 + ((idx * 37) % 90);
      ctx.fillRect(bx, 430 - bh, 38, bh);
    });

    // Subtle neon pink horizon highway grid
    ctx.strokeStyle = 'rgba(255, 118, 200, 0.35)';
    ctx.lineWidth = 2;
    for (let gx = -200; gx <= 1224; gx += 110) {
      ctx.beginPath();
      ctx.moveTo(512 + (gx - 512) * 0.2, 430);
      ctx.lineTo(gx, 576);
      ctx.stroke();
    }
    [452, 480, 514, 552].forEach((gy) => {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(W, gy);
      ctx.stroke();
    });

    // Stylized retro convertible parked at right
    ctx.fillStyle = '#181028';
    ctx.beginPath();
    ctx.moveTo(545, 456);
    ctx.lineTo(955, 456);
    ctx.lineTo(942, 412);
    ctx.lineTo(845, 398);
    ctx.lineTo(790, 355);
    ctx.lineTo(665, 358);
    ctx.lineTo(615, 402);
    ctx.lineTo(552, 418);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff6ec7';
    ctx.fillRect(558, 426, 382, 6);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(924, 422, 24, 14);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(552, 424, 22, 12);

    // Stylized character silhouette: Jason ("JADIH") in white tank + gold chain
    ctx.fillStyle = '#2d1c16';
    ctx.beginPath();
    ctx.arc(730, 198, 48, 0, Math.PI * 2); // head
    ctx.fill();
    ctx.fillStyle = '#d9a482'; // sunlit face
    ctx.beginPath();
    ctx.ellipse(732, 204, 38, 45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a3222'; // backward/messy brown hair
    ctx.beginPath();
    ctx.arc(730, 188, 42, Math.PI, Math.PI * 2);
    ctx.fill();
    // sunglasses
    ctx.fillStyle = '#0f0a18';
    ctx.fillRect(700, 195, 26, 13);
    ctx.fillRect(736, 195, 26, 13);
    ctx.fillRect(726, 198, 10, 4);
    // white tank top shoulders
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(648, 435);
    ctx.lineTo(676, 264);
    ctx.lineTo(784, 264);
    ctx.lineTo(816, 435);
    ctx.closePath();
    ctx.fill();
    // muscular arms
    ctx.fillStyle = '#d49d79';
    ctx.fillRect(638, 272, 34, 125);
    ctx.fillRect(790, 272, 34, 125);
    // gold chain
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(730, 278, 30, 0.25, Math.PI - 0.25);
    ctx.stroke();

    // Silhouetted palm fronds framing left & right edges
    const drawPalm = (px: number, dir: number) => {
      ctx.strokeStyle = '#140c24';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(px, 576);
      ctx.quadraticCurveTo(px + dir * 45, 320, px + dir * 92, 120);
      ctx.stroke();
      ctx.fillStyle = '#140c24';
      [-0.8, -0.35, 0.15, 0.65, 1.25].forEach((a) => {
        ctx.save();
        ctx.translate(px + dir * 92, 120);
        ctx.rotate(a * dir);
        ctx.beginPath();
        ctx.ellipse(dir * 75, 0, 82, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    };
    drawPalm(20, 1);
    drawPalm(1004, -1);

    // Big bold Vice poster typography spelling "JADIH"
    ctx.fillStyle = '#ffd6ec';
    ctx.font = '800 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('GRAND THEFT AUTO VI', 78, 126);

    ctx.font = '900 132px "Bricolage Grotesque", sans-serif';
    ctx.fillStyle = '#240f3b';
    ctx.fillText('JADIH', 82, 278);
    const tg = ctx.createLinearGradient(0, 168, 0, 276);
    tg.addColorStop(0, '#ffffff');
    tg.addColorStop(0.55, '#ffd0ea');
    tg.addColorStop(1, '#ff6ec7');
    ctx.fillStyle = tg;
    ctx.fillText('JADIH', 74, 270);

    ctx.fillStyle = '#fef3c7';
    ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('STARRING LUCIA & JADIH', 78, 326);

    ctx.fillStyle = '#ff4da6';
    ctx.fillRect(78, 360, 270, 52);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('VICE CITY · COMING SOON', 98, 393);
  } else if (spec.theme === 'bloom') {
    // Cute, crisp, glossy Bloom Sparkling Energy commercial billboard
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#ffd6e7');
    g.addColorStop(0.52, '#ffe8dc');
    g.addColorStop(1, '#c8f5ea');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Soft pastel halo bubbles behind the can
    const bubbleData: [number, number, number, string][] = [
      [740, 285, 220, 'rgba(255, 165, 200, 0.34)'],
      [885, 145, 76, 'rgba(255, 255, 255, 0.5)'],
      [590, 420, 62, 'rgba(134, 239, 172, 0.35)'],
      [620, 125, 36, 'rgba(255, 255, 255, 0.65)'],
      [910, 420, 48, 'rgba(255, 255, 255, 0.55)'],
      [525, 255, 22, 'rgba(255, 255, 255, 0.7)'],
    ];
    bubbleData.forEach(([bx, by, br, col]) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    });

    // Delicate white blossom petals floating around
    const drawFlower = (fx: number, fy: number, fr: number) => {
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(fx + Math.cos(a) * fr * 0.65, fy + Math.sin(a) * fr * 0.65, fr * 0.55, fr * 0.38, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(fx, fy, fr * 0.32, 0, Math.PI * 2);
      ctx.fill();
    };
    drawFlower(595, 165, 26);
    drawFlower(890, 365, 30);
    drawFlower(875, 155, 18);

    // Glossy tilted metallic Bloom can illustration
    ctx.save();
    ctx.translate(740, 295);
    ctx.rotate(-0.18);
    const canG = ctx.createLinearGradient(-88, 0, 88, 0);
    canG.addColorStop(0, '#f472b6');
    canG.addColorStop(0.32, '#fbcfe8');
    canG.addColorStop(0.65, '#fed7aa');
    canG.addColorStop(1, '#5eead4');
    ctx.fillStyle = canG;
    drawRoundedRect(ctx, -88, -192, 176, 384, 24);
    ctx.fill();
    // metallic top & bottom rims
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-80, -204, 160, 18);
    ctx.fillRect(-76, 184, 152, 14);
    // crisp vertical highlight reflection
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.fillRect(-52, -182, 22, 364);
    // logo on can
    ctx.fillStyle = '#5b1f3b';
    ctx.textAlign = 'center';
    ctx.font = 'italic 700 62px "Fraunces", Georgia, serif';
    ctx.fillText('Bloom', 0, -14);
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('SPARKLING ENERGY', 0, 26);
    ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('RASPBERRY LEMON', 0, 62);
    ctx.fillStyle = 'rgba(91, 31, 59, 0.72)';
    ctx.fillText('180MG · ZERO SUGAR', 0, 134);
    ctx.textAlign = 'left';
    ctx.restore();

    // Cute strawberries
    [[618, 420], [835, 456]].forEach(([sx, sy]) => {
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(sx, sy, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.ellipse(sx, sy - 22, 18, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      [[-8, -2], [8, 0], [0, 10], [-6, 14], [9, 13]].forEach(([dx, dy]) => {
        ctx.fillRect(sx + dx, sy + dy, 3, 4);
      });
    });

    // Editorial left-side lockup
    ctx.strokeStyle = 'rgba(131, 24, 67, 0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(32, 32, W - 64, H - 64);

    ctx.fillStyle = '#9d174d';
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('KYLEE’S OFFICIAL FAVORITE', 76, 128);

    ctx.fillStyle = '#4c102e';
    ctx.font = 'italic 700 128px "Fraunces", Georgia, serif';
    ctx.fillText('Bloom', 70, 272);

    ctx.fillStyle = '#831843';
    ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('SPARKLING ENERGY', 78, 336);

    ctx.fillStyle = '#be185d';
    ctx.fillRect(78, 384, 248, 52);
    ctx.fillStyle = '#fff1f5';
    ctx.font = '700 19px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('SIP. SPARKLE. REPEAT.', 96, 417);
  } else if (spec.theme === 'crispyAlbum') {
    // Crispy Concords new album release promo (accurate white male creator likeness, backwards cap, mustard hoodie)
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#120e0b');
    g.addColorStop(0.55, '#2b1e12');
    g.addColorStop(1, '#543514');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Warm golden vinyl record spinning behind portrait
    const vinylX = 760;
    const vinylY = 285;
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(vinylX, vinylY, 178, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.28)';
    ctx.lineWidth = 2;
    for (let r = 82; r <= 168; r += 14) {
      ctx.beginPath();
      ctx.arc(vinylX, vinylY, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#d9921c';
    ctx.beginPath();
    ctx.arc(vinylX, vinylY, 62, 0, Math.PI * 2);
    ctx.fill();

    // Illustrated Crispy Concords portrait (fair skin, backwards black cap, mustard hoodie)
    ctx.fillStyle = '#d9921c'; // mustard hoodie shoulders
    ctx.beginPath();
    ctx.moveTo(575, 576);
    ctx.quadraticCurveTo(585, 345, 700, 322);
    ctx.quadraticCurveTo(815, 345, 825, 576);
    ctx.closePath();
    ctx.fill();
    // hoodie collar & drawstrings
    ctx.fillStyle = '#b47412';
    ctx.beginPath();
    ctx.ellipse(700, 342, 74, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(680, 355);
    ctx.lineTo(676, 425);
    ctx.moveTo(720, 355);
    ctx.lineTo(724, 425);
    ctx.stroke();
    // face (fair skin)
    ctx.fillStyle = '#f0c4a0';
    ctx.beginPath();
    ctx.ellipse(700, 232, 66, 78, 0, 0, Math.PI * 2);
    ctx.fill();
    // brown peeking hair & smile
    ctx.fillStyle = '#3b2618';
    ctx.beginPath();
    ctx.arc(642, 224, 18, 0, Math.PI * 2);
    ctx.arc(758, 224, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e1b18';
    ctx.beginPath();
    ctx.arc(678, 222, 7, 0, Math.PI * 2);
    ctx.arc(722, 222, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7c3430';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(700, 250, 22, 0.15, Math.PI - 0.15);
    ctx.stroke();
    // backwards black cap with mustard brim
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(700, 200, 72, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9921c';
    ctx.beginPath();
    ctx.ellipse(762, 198, 42, 14, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Album promo typography
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText('OFFICIAL ALBUM DROP', 74, 126);
    ctx.fillStyle = '#fffbeb';
    ctx.font = '900 76px "Bricolage Grotesque", sans-serif';
    ctx.fillText('CRISPY', 72, 232);
    ctx.fillText('CONCORDS', 72, 310);
    ctx.fillStyle = '#fde68a';
    ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('THE NEW ALBUM · STREAMING NOW', 74, 368, 470);
    ctx.fillStyle = '#d9921c';
    ctx.fillRect(74, 414, 248, 52);
    ctx.fillStyle = '#120e0b';
    ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('OUT ON ALL PLATFORMS', 96, 447);
  } else if (spec.theme === 'familyFriendly') {
    // Family Friendly YouTubers group billboard (accurate crew silhouettes: JD, Bazerk, Justin, Joe!)
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#0ea5e9');
    g.addColorStop(0.55, '#38bdf8');
    g.addColorStop(1, '#f472b6');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Sunny burst circle behind crew
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(735, 340, 235, 0, Math.PI * 2);
    ctx.fill();

    // Draw the 4 Family Friendly creators accurately
    const drawCrew = (
      cx: number,
      cy: number,
      skin: string,
      shirt: string,
      hair: string,
      shades = false,
      chain = false
    ) => {
      // shoulders
      ctx.fillStyle = shirt;
      drawRoundedRect(ctx, cx - 56, cy + 56, 112, 165, 28);
      ctx.fill();
      if (chain) {
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy + 68, 22, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
      // head
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 40, 48, 0, 0, Math.PI * 2);
      ctx.fill();
      // hair
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.arc(cx, cy - 16, 42, Math.PI, Math.PI * 2);
      ctx.fill();
      // eyes or shades
      if (shades) {
        ctx.fillStyle = '#050507';
        ctx.fillRect(cx - 28, cy - 8, 22, 12);
        ctx.fillRect(cx + 6, cy - 8, 22, 12);
        ctx.fillRect(cx - 6, cy - 5, 12, 4);
      } else {
        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.arc(cx - 14, cy - 2, 5, 0, Math.PI * 2);
        ctx.arc(cx + 14, cy - 2, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      // smile
      ctx.strokeStyle = shades ? '#7a3430' : '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy + 12, 14, 0.15, Math.PI - 0.15);
      ctx.stroke();
    };
    drawCrew(585, 325, '#4e3020', '#065f46', '#100d0c', false, true); // JD
    drawCrew(685, 290, '#eec4a2', '#2c3e34', '#d9b96d'); // Bazerk (taller, blonde)
    drawCrew(790, 325, '#f0c7a8', '#3a6a9b', '#523724'); // Justin (lean, brown hair)
    drawCrew(890, 305, '#e5b896', '#070709', '#5c3c24', true); // Joe (all-black + brown hair + shades)

    // Playful pop stars
    ctx.fillStyle = '#ffffff';
    [[510, 120], [935, 130], [645, 105], [845, 170]].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.arc(sx, sy, 8, 0, Math.PI * 2);
      ctx.fill();
    });

    // Left typography lockup
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('YOUTUBE CREATORS · 4M+ FANS', 66, 134);

    ctx.font = '900 88px "Bricolage Grotesque", sans-serif';
    ctx.fillStyle = '#0c4a6e';
    ctx.fillText('FAMILY', 70, 250);
    ctx.fillText('FRIENDLY', 70, 336);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('FAMILY', 64, 244);
    ctx.fillText('FRIENDLY', 64, 330);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(66, 378, 286, 54);
    ctx.fillStyle = '#fde047';
    ctx.font = '800 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('NEW VIDEOS EVERY WEEK', 86, 412);
  } else {
    // Watch / luxury timepiece campaign
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#090d16');
    g.addColorStop(1, '#1c2333');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Watch dial
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(750, 288, 138, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(212,175,55,0.6)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(750 + Math.cos(a) * 108, 288 + Math.sin(a) * 108);
      ctx.lineTo(750 + Math.cos(a) * 124, 288 + Math.sin(a) * 124);
      ctx.stroke();
    }
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(750, 288);
    ctx.lineTo(750, 200);
    ctx.moveTo(750, 288);
    ctx.lineTo(816, 326);
    ctx.stroke();

    ctx.fillStyle = '#d4af37';
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(spec.brand.toUpperCase(), 76, 130);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 82px "Bricolage Grotesque", sans-serif';
    ctx.fillText(spec.headline, 74, 272, 480);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '400 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(spec.subline, 76, 342, 480);
  }

  // Subtle LED screen pixel raster & edge vignette (keeps luminance realistic)
  ctx.fillStyle = 'rgba(0,0,0,0.065)';
  for (let y = 0; y < H; y += 6) {
    ctx.fillRect(0, y, W, 2);
  }
  const vig = ctx.createRadialGradient(W / 2, H / 2, W * 0.25, W / 2, H / 2, W * 0.65);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  return configureTexture(new THREE.CanvasTexture(c), renderer);
}

export function createGrassTexture(renderer: THREE.WebGLRenderer, tintA = '#4c8f4f', tintB = '#3c7740'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = tintA;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = i % 3 === 0 ? tintB : i % 3 === 1 ? '#5ea65b' : '#438145';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 7);
  }
  return configureTexture(new THREE.CanvasTexture(c), renderer, 12, 12);
}

export function createPicnicBlanketTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const sq = 32;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const even = (x + y) % 2 === 0;
      ctx.fillStyle = even ? '#f43f5e' : '#fff1f2';
      ctx.fillRect(x * sq, y * sq, sq, sq);
    }
  }
  ctx.strokeStyle = 'rgba(159, 18, 57, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += sq) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  return configureTexture(new THREE.CanvasTexture(c), renderer);
}

export function createWoodGrainTexture(renderer: THREE.WebGLRenderer, base = '#9a6233', dark = '#6d411c'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 80; i++) {
    ctx.strokeStyle = i % 2 === 0 ? dark : 'rgba(255,215,170,0.18)';
    ctx.lineWidth = 1 + Math.random() * 2.5;
    ctx.beginPath();
    const y0 = Math.random() * 256;
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(85, y0 + (Math.random() - 0.5) * 18, 170, y0 + (Math.random() - 0.5) * 18, 256, y0);
    ctx.stroke();
  }
  return configureTexture(new THREE.CanvasTexture(c), renderer);
}

export function createSandTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#f2d39c';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const shade = Math.random();
    ctx.fillStyle = shade > 0.6 ? '#fae5be' : shade > 0.25 ? '#e7c284' : '#d5aa68';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  // Gentle wind ripples
  ctx.strokeStyle = 'rgba(180,130,65,0.22)';
  ctx.lineWidth = 3;
  for (let y = 16; y < 256; y += 36) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y - 6, 170, y + 6, 256, y);
    ctx.stroke();
  }
  return configureTexture(new THREE.CanvasTexture(c), renderer, 8, 8);
}

export function createDreamCheckerTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const sq = 64;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#181422' : '#2d253d';
      ctx.fillRect(x * sq, y * sq, sq, sq);
    }
  }
  ctx.strokeStyle = 'rgba(167, 139, 250, 0.2)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, 256, 256);
  return configureTexture(new THREE.CanvasTexture(c), renderer, 10, 10);
}

/**
 * Tactile woven clothing texture (knit fleece or denim twill) so outfits never look like flat primitives.
 */
export function createFabricTexture(
  renderer: THREE.WebGLRenderer | undefined,
  baseHex: number,
  mode: 'knit' | 'denim' | 'smooth' = 'knit'
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const col = new THREE.Color(baseHex);
  ctx.fillStyle = `#${col.getHexString()}`;
  ctx.fillRect(0, 0, 128, 128);

  if (mode === 'denim') {
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1.5;
    for (let i = -128; i < 256; i += 6) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 128, 128);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.08)';
    for (let i = -128; i < 256; i += 6) {
      ctx.beginPath();
      ctx.moveTo(i + 3, 0);
      ctx.lineTo(i + 131, 128);
      ctx.stroke();
    }
  } else if (mode === 'knit') {
    for (let y = 0; y < 128; y += 4) {
      for (let x = 0; x < 128; x += 6) {
        ctx.fillStyle = (x + y) % 8 === 0 ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.055)';
        ctx.fillRect(x, y, 3, 2);
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  if (renderer) {
    return configureTexture(tex, renderer, 2, 2);
  }
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Glossy cylindrical label wrap texture for Kylee's favorite drink: Bloom Sparkling Energy.
 */
export function createBloomCanTexture(renderer?: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  const g = ctx.createLinearGradient(0, 0, 512, 256);
  g.addColorStop(0, '#fbcfe8');
  g.addColorStop(0.35, '#fecdd3');
  g.addColorStop(0.68, '#fed7aa');
  g.addColorStop(1, '#99f6e4');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle decorative blossom petals on can wrap
  const drawPetalCluster = (px: number, py: number, r: number) => {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(px + Math.cos(a) * r, py + Math.sin(a) * r, r * 0.72, r * 0.45, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(px, py, r * 0.36, 0, Math.PI * 2);
    ctx.fill();
  };
  drawPetalCluster(85, 76, 16);
  drawPetalCluster(430, 178, 18);
  drawPetalCluster(415, 62, 12);

  // Top & bottom delicate rose trim bands
  ctx.fillStyle = 'rgba(190, 24, 93, 0.22)';
  ctx.fillRect(0, 14, 512, 8);
  ctx.fillRect(0, 234, 512, 8);

  // Centered brand wordmark on both front & back of cylinder wrap
  [256].forEach((cx) => {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#5b1f3b';
    ctx.font = 'italic 700 72px "Fraunces", Georgia, serif';
    ctx.fillText('Bloom', cx, 124);
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('SPARKLING ENERGY', cx, 158);
    ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#9d174d';
    ctx.fillText('RASPBERRY LEMON · ZERO SUGAR', cx, 188);
  });
  ctx.textAlign = 'left';

  const tex = new THREE.CanvasTexture(c);
  if (renderer) return configureTexture(tex, renderer);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a tileable grayscale bump or roughness map for PBR micro-surface detail.
 */
export function createNoiseMap(
  renderer: THREE.WebGLRenderer | undefined,
  repeatX = 4,
  repeatY = 4,
  minVal = 90,
  maxVal = 200,
  pattern: 'grain' | 'blocks' | 'wood' | 'ripple' | 'weave' = 'grain'
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const mid = Math.round((minVal + maxVal) * 0.5);
  ctx.fillStyle = `rgb(${mid},${mid},${mid})`;
  ctx.fillRect(0, 0, 256, 256);

  if (pattern === 'blocks') {
    for (let y = 0; y < 256; y += 64) {
      for (let x = 0; x < 256; x += 64) {
        const v = minVal + Math.round(Math.random() * (maxVal - minVal) * 0.65);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x + 2, y + 2, 60, 60);
      }
    }
    ctx.strokeStyle = `rgb(${Math.max(10, minVal - 60)},${Math.max(10, minVal - 60)},${Math.max(10, minVal - 60)})`;
    ctx.lineWidth = 4;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
  } else if (pattern === 'wood') {
    for (let i = 0; i < 110; i++) {
      const v = minVal + Math.round(Math.random() * (maxVal - minVal));
      ctx.strokeStyle = `rgb(${v},${v},${v})`;
      ctx.lineWidth = 1 + Math.random() * 2.5;
      const y0 = Math.random() * 256;
      ctx.beginPath();
      ctx.moveTo(0, y0);
      ctx.bezierCurveTo(85, y0 + (Math.random() - 0.5) * 14, 170, y0 + (Math.random() - 0.5) * 14, 256, y0);
      ctx.stroke();
    }
  } else if (pattern === 'ripple') {
    for (let y = 0; y < 256; y += 16) {
      const v = y % 32 === 0 ? maxVal : minVal;
      ctx.strokeStyle = `rgb(${v},${v},${v})`;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(85, y - 5, 170, y + 5, 256, y);
      ctx.stroke();
    }
  } else if (pattern === 'weave') {
    for (let y = 0; y < 256; y += 6) {
      for (let x = 0; x < 256; x += 6) {
        const v = (x + y) % 12 === 0 ? maxVal : minVal;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, 4, 3);
      }
    }
  } else {
    for (let i = 0; i < 5200; i++) {
      const v = minVal + Math.round(Math.random() * (maxVal - minVal));
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2 + (i % 2), 2);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  if (renderer) {
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  }
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

export function createFacadeRoughnessMap(
  renderer: THREE.WebGLRenderer,
  cols = 6,
  rows = 12
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 512);
  // Rough masonry / steel frame (bright = rough)
  ctx.fillStyle = 'rgb(206,206,206)';
  ctx.fillRect(0, 0, 256, 512);
  const cw = 256 / cols;
  const rh = 512 / rows;
  // Glossy window glass panes (dark = low roughness -> sharp reflections!)
  ctx.fillStyle = 'rgb(28,28,28)';
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      ctx.fillRect(col * cw + 6, r * rh + 6, cw - 12, rh - 10);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  tex.needsUpdate = true;
  return tex;
}

/** Fast deterministic integer hash for tileable procedural noise. */
function tileHash(ix: number, iy: number, periodX: number, periodY: number, seed: number): number {
  const x = ((ix % periodX) + periodX) % periodX;
  const y = ((iy % periodY) + periodY) % periodY;
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function tileValueNoise(u: number, v: number, freqX: number, freqY: number, seed: number): number {
  const x = u * freqX;
  const y = v * freqY;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = fade(x - x0);
  const fy = fade(y - y0);
  const a = tileHash(x0, y0, freqX, freqY, seed);
  const b = tileHash(x0 + 1, y0, freqX, freqY, seed);
  const c = tileHash(x0, y0 + 1, freqX, freqY, seed);
  const d = tileHash(x0 + 1, y0 + 1, freqX, freqY, seed);
  const ab = a + (b - a) * fx;
  const cd = c + (d - c) * fx;
  return ab + (cd - ab) * fy;
}

/** Tileable 2D Fractal Brownian Motion (FBM) value in [0, 1]. */
export function tileFbm2D(u: number, v: number, baseFreq = 8, octaves = 4, seed = 13): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let freq = baseFreq;
  for (let o = 0; o < octaves; o++) {
    sum += tileValueNoise(u, v, freq, freq, seed + o * 31) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

/** Converts a grayscale heightfield buffer [0..1] into a linear tangent-space RGB normal map. */
function heightFieldToNormalTexture(
  height: Float32Array,
  sizeW: number,
  sizeH: number,
  strength: number,
  renderer: THREE.WebGLRenderer | undefined,
  repeatX: number,
  repeatY: number
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(sizeW, sizeH);
  const img = ctx.createImageData(sizeW, sizeH);
  const sample = (x: number, y: number) => {
    const wx = ((x % sizeW) + sizeW) % sizeW;
    const wy = ((y % sizeH) + sizeH) % sizeH;
    return height[wy * sizeW + wx];
  };
  for (let y = 0; y < sizeH; y++) {
    for (let x = 0; x < sizeW; x++) {
      const hL = sample(x - 1, y);
      const hR = sample(x + 1, y);
      const hD = sample(x, y + 1);
      const hU = sample(x, y - 1);
      const dx = (hL - hR) * strength;
      const dy = (hD - hU) * strength;
      const dz = 1.0;
      const invLen = 1.0 / Math.hypot(dx, dy, dz);
      const idx = (y * sizeW + x) * 4;
      img.data[idx] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (renderer) tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  tex.needsUpdate = true;
  return tex;
}

function grayFieldToTexture(
  field: Float32Array,
  sizeW: number,
  sizeH: number,
  renderer: THREE.WebGLRenderer | undefined,
  repeatX: number,
  repeatY: number
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(sizeW, sizeH);
  const img = ctx.createImageData(sizeW, sizeH);
  for (let i = 0; i < sizeW * sizeH; i++) {
    const v = Math.max(0, Math.min(255, Math.round(field[i] * 255)));
    const idx = i * 4;
    img.data[idx] = v;
    img.data[idx + 1] = v;
    img.data[idx + 2] = v;
    img.data[idx + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (renderer) tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  tex.needsUpdate = true;
  return tex;
}

export interface PBRTextureSet {
  normalMap: THREE.CanvasTexture;
  aoMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

export type PBRPatternMode = 'asphalt' | 'sidewalk' | 'grass' | 'sand' | 'wood' | 'checker' | 'stone' | 'bark' | 'nugget' | 'fabric';

/**
 * Generates matched, tileable procedural PBR maps (tangent-space normalMap, crevice aoMap, and roughnessMap)
 * driven by multi-octave FBM noise for crisp physical micro-detail without any external image files.
 */
export function createPBRTextureSet(
  renderer: THREE.WebGLRenderer | undefined,
  mode: PBRPatternMode,
  repeatX = 4,
  repeatY = 4,
  size = 128
): PBRTextureSet {
  const height = new Float32Array(size * size);
  const ao = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  let normalStrength = 2.6;
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const i = y * size + x;
      if (mode === 'asphalt') {
        const coarse = tileFbm2D(u, v, 10, 4, 17);
        const fine = tileValueNoise(u, v, 32, 32, 41);
        const h = coarse * 0.65 + fine * 0.35;
        height[i] = h;
        ao[i] = 0.68 + h * 0.32;
        rough[i] = 0.56 + (1 - h) * 0.34;
        normalStrength = 3.1;
      } else if (mode === 'sidewalk') {
        const n = tileFbm2D(u, v, 8, 4, 23);
        const gx = Math.min((u * 4) % 1, 1 - ((u * 4) % 1));
        const gy = Math.min((v * 4) % 1, 1 - ((v * 4) % 1));
        const seam = Math.min(gx, gy);
        const groove = seam < 0.035 ? seam / 0.035 : 1.0;
        height[i] = groove * 0.68 + n * 0.32;
        ao[i] = 0.42 + groove * 0.44 + n * 0.14;
        rough[i] = 0.7 + (1 - n) * 0.22;
        normalStrength = 3.8;
      } else if (mode === 'stone') {
        const n = tileFbm2D(u, v, 6, 4, 59);
        const row = Math.floor(v * 4);
        const uShift = (u + (row % 2) * 0.125) % 1;
        const gx = Math.min((uShift * 4) % 1, 1 - ((uShift * 4) % 1));
        const gy = Math.min((v * 4) % 1, 1 - ((v * 4) % 1));
        const seam = Math.min(gx * 1.15, gy);
        const mortar = seam < 0.04 ? seam / 0.04 : 1.0;
        height[i] = mortar * 0.7 + n * 0.3;
        ao[i] = 0.36 + mortar * 0.5 + n * 0.14;
        rough[i] = 0.62 + (1 - mortar) * 0.25 + n * 0.12;
        normalStrength = 4.2;
      } else if (mode === 'grass') {
        const n = tileFbm2D(u, v, 12, 4, 71);
        const tuft = tileValueNoise(u, v, 24, 24, 97);
        height[i] = n * 0.55 + tuft * 0.45;
        ao[i] = 0.58 + height[i] * 0.42;
        rough[i] = 0.8 + (1 - n) * 0.16;
        normalStrength = 3.0;
      } else if (mode === 'sand') {
        const n = tileFbm2D(u, v, 8, 3, 103);
        const ripple = Math.sin(v * Math.PI * 10 + n * 2.8) * 0.5 + 0.5;
        height[i] = ripple * 0.68 + n * 0.32;
        ao[i] = 0.68 + ripple * 0.24 + n * 0.08;
        rough[i] = 0.78 + n * 0.18;
        normalStrength = 3.4;
      } else if (mode === 'wood' || mode === 'bark') {
        const warp = tileFbm2D(u, v, 4, 3, mode === 'bark' ? 131 : 83);
        const rings = Math.sin((u * (mode === 'bark' ? 18 : 12) + warp * 3.5) * Math.PI) * 0.5 + 0.5;
        height[i] = rings * 0.62 + warp * 0.38;
        ao[i] = 0.5 + height[i] * 0.5;
        rough[i] = 0.66 + (1 - rings) * 0.26;
        normalStrength = mode === 'bark' ? 4.4 : 2.8;
      } else if (mode === 'checker') {
        const n = tileFbm2D(u, v, 6, 3, 149);
        const gx = Math.min((u * 4) % 1, 1 - ((u * 4) % 1));
        const gy = Math.min((v * 4) % 1, 1 - ((v * 4) % 1));
        const seam = Math.min(gx, gy);
        const bevel = seam < 0.045 ? seam / 0.045 : 1.0;
        height[i] = bevel * 0.85 + n * 0.15;
        ao[i] = 0.45 + bevel * 0.5 + n * 0.05;
        rough[i] = 0.26 + (1 - bevel) * 0.55 + n * 0.12;
        normalStrength = 3.6;
      } else if (mode === 'nugget') {
        const crumb = tileFbm2D(u, v, 14, 4, 173);
        height[i] = crumb;
        ao[i] = 0.45 + crumb * 0.55;
        rough[i] = 0.72 + (1 - crumb) * 0.24;
        normalStrength = 5.2;
      } else {
        // Woven fabric micro-normal + weave AO
        const wx = Math.sin(u * Math.PI * 32) * 0.5 + 0.5;
        const wy = Math.sin(v * Math.PI * 32) * 0.5 + 0.5;
        const n = tileFbm2D(u, v, 8, 2, 199);
        height[i] = (wx * 0.4 + wy * 0.4 + n * 0.2);
        ao[i] = 0.72 + height[i] * 0.28;
        rough[i] = 0.74 + (1 - height[i]) * 0.2;
        normalStrength = 2.0;
      }
    }
  }

  return {
    normalMap: heightFieldToNormalTexture(height, size, size, normalStrength, renderer, repeatX, repeatY),
    aoMap: grayFieldToTexture(ao, size, size, renderer, repeatX, repeatY),
    roughnessMap: grayFieldToTexture(rough, size, size, renderer, repeatX, repeatY),
  };
}

/**
 * Generates matched architectural facade normalMap + aoMap + roughnessMap so skyscraper windows
 * visibly recede behind masonry piers with crevice ambient occlusion and glossy glass reflections.
 */
export function createFacadePBRMaps(
  renderer: THREE.WebGLRenderer,
  cols = 6,
  rows = 12
): PBRTextureSet {
  const w = 128;
  const h = 256;
  const height = new Float32Array(w * h);
  const ao = new Float32Array(w * h);
  const rough = new Float32Array(w * h);

  const cw = 1 / cols;
  const rh = 1 / rows;
  for (let y = 0; y < h; y++) {
    const v = y / h;
    const lv = (v % rh) / rh;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const lu = (u % cw) / cw;
      const i = y * w + x;
      const n = tileFbm2D(u, v, 8, 3, 211);

      const inWinX = lu > 0.14 && lu < 0.86;
      const inWinY = lv > 0.14 && lv < 0.86;
      if (inWinX && inWinY) {
        // Recessed window pane (low height, glossy glass roughness)
        const edgeDist = Math.min(lu - 0.14, 0.86 - lu, lv - 0.14, 0.86 - lv);
        const frameAO = Math.min(1, edgeDist / 0.08);
        const isMullion = Math.abs(lu - 0.5) < 0.025 || Math.abs(lv - 0.56) < 0.025;
        height[i] = isMullion ? 0.65 : 0.16;
        ao[i] = isMullion ? 0.68 : 0.42 + frameAO * 0.52;
        rough[i] = isMullion ? 0.42 : 0.12;
      } else {
        // Raised masonry spandrel / pilaster with micro FBM noise
        const ledge = lv < 0.07 ? 0.96 : 0.82;
        height[i] = ledge + n * 0.12;
        ao[i] = 0.78 + n * 0.22;
        rough[i] = 0.72 + n * 0.18;
      }
    }
  }

  return {
    normalMap: heightFieldToNormalTexture(height, w, h, 4.0, renderer, 1, 1),
    aoMap: grayFieldToTexture(ao, w, h, renderer, 1, 1),
    roughnessMap: grayFieldToTexture(rough, w, h, renderer, 1, 1),
  };
}


