import * as THREE from 'three';
import type { CoffeeBook } from '../data/coffeeBooks';
import {
  configureCanvasTexture,
  hashSeed,
  seededRandom,
} from './coffeeTextures';

/**
 * Generates high-resolution top-down coffee surface artwork (crema, rosetta latte art,
 * tulip microfoam, amber pour-over clarity, oiled immersion sheen, or kaimaki foam).
 */
export function makeCoffeeSurfaceTexture(
  renderer: THREE.WebGLRenderer,
  book: CoffeeBook
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const r = size * 0.48;
  const random = seededRandom(hashSeed(`${book.id}-surface`) + book.seed);

  if (book.cupStyle === 'demitasse') {
    // Rich tiger-striped golden espresso crema
    const base = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
    base.addColorStop(0, '#c27939');
    base.addColorStop(0.55, '#9d5824');
    base.addColorStop(0.84, '#6e3814');
    base.addColorStop(1, '#3c1b09');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    // Tiger-stripe organic mottling bands
    for (let i = 0; i < 65; i += 1) {
      const angle = random() * Math.PI * 2;
      const dist = random() * r * 0.85;
      const x = cx + Math.cos(angle) * dist;
      const y = cy + Math.sin(angle) * dist;
      const rx = 14 + random() * 44;
      const ry = 5 + random() * 14;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle + (random() - 0.5) * 0.8);
      ctx.fillStyle =
        random() > 0.48
          ? `rgba(54, 24, 9, ${0.14 + random() * 0.22})`
          : `rgba(222, 152, 84, ${0.12 + random() * 0.2})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Fine velvety crema microbubbles
    for (let b = 0; b < 500; b += 1) {
      const a = random() * Math.PI * 2;
      const d = Math.sqrt(random()) * r * 0.94;
      ctx.fillStyle =
        random() > 0.5
          ? `rgba(255, 212, 158, ${0.06 + random() * 0.12})`
          : `rgba(38, 15, 5, ${0.08 + random() * 0.14})`;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 0.8 + random() * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (book.cupStyle === 'fluted-taster') {
    // Clear ruby-amber pour-over surface with gentle spiral bloom shimmer
    const base = ctx.createRadialGradient(cx, cy, r * 0.05, cx, cy, r);
    base.addColorStop(0, '#783214');
    base.addColorStop(0.55, '#511e0a');
    base.addColorStop(0.88, '#361306');
    base.addColorStop(1, '#230b03');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    // Translucent ruby halo near edges
    ctx.strokeStyle = 'rgba(209, 108, 48, 0.24)';
    ctx.lineWidth = 4;
    for (let ring = 1; ring <= 4; ring += 1) {
      ctx.globalAlpha = 0.22 - ring * 0.035;
      ctx.beginPath();
      ctx.arc(cx, cy, r * (0.22 + ring * 0.17), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Delicate specular liquid catchlight
    const gloss = ctx.createRadialGradient(cx - r * 0.28, cy - r * 0.25, 4, cx - r * 0.2, cy - r * 0.2, r * 0.55);
    gloss.addColorStop(0, 'rgba(255, 220, 175, 0.22)');
    gloss.addColorStop(1, 'rgba(255, 220, 175, 0)');
    ctx.fillStyle = gloss;
    ctx.fillRect(0, 0, size, size);
  } else if (book.cupStyle === 'glass-press') {
    // Deep full-immersion French Press with golden coffee oil ring
    const base = ctx.createRadialGradient(cx, cy, r * 0.06, cx, cy, r);
    base.addColorStop(0, '#3a1b0c');
    base.addColorStop(0.7, '#241007');
    base.addColorStop(0.92, '#7d4a1e');
    base.addColorStop(1, '#3b1e0a');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    // Floating botanical coffee oil droplets
    for (let i = 0; i < 42; i += 1) {
      const a = random() * Math.PI * 2;
      const d = (0.35 + random() * 0.56) * r;
      const rad = 3 + random() * 9;
      ctx.strokeStyle = `rgba(218, 162, 92, ${0.14 + random() * 0.22})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, rad, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (book.cupStyle === 'rocks-ice') {
    // Midnight cold brew dark glossy surface with cool edge reflection
    const base = ctx.createRadialGradient(cx, cy, r * 0.06, cx, cy, r);
    base.addColorStop(0, '#2c1409');
    base.addColorStop(0.68, '#190a04');
    base.addColorStop(0.92, '#4a2614');
    base.addColorStop(1, '#120703');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    const sheen = ctx.createRadialGradient(cx + r * 0.18, cy - r * 0.22, 6, cx, cy, r * 0.8);
    sheen.addColorStop(0, 'rgba(195, 224, 248, 0.16)');
    sheen.addColorStop(1, 'rgba(195, 224, 248, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, size, size);
  } else if (book.cupStyle === 'cappuccino-bowl') {
    // Classic warm caramel crema canvas + intricate white milk Rosetta latte art
    const base = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
    base.addColorStop(0, '#c68952');
    base.addColorStop(0.62, '#9e5f30');
    base.addColorStop(0.88, '#7a421b');
    base.addColorStop(1, '#5c2e11');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    // Draw rich cream rosetta leaves
    ctx.save();
    ctx.fillStyle = '#fbf4ea';
    ctx.shadowColor = 'rgba(92, 46, 17, 0.32)';
    ctx.shadowBlur = 8;

    // 5 stacked feathered rosetta wings
    for (let layer = 0; layer < 5; layer += 1) {
      const y = cy + r * (0.42 - layer * 0.19);
      const span = r * (0.58 - layer * 0.075);
      const thickness = r * (0.115 - layer * 0.008);
      ctx.beginPath();
      ctx.moveTo(cx, y + thickness * 0.65);
      ctx.bezierCurveTo(
        cx - span * 0.55,
        y + thickness * 1.15,
        cx - span * 1.05,
        y - thickness * 0.4,
        cx - span * 0.72,
        y - thickness * 1.1
      );
      ctx.bezierCurveTo(
        cx - span * 0.35,
        y - thickness * 0.85,
        cx - span * 0.12,
        y - thickness * 0.15,
        cx,
        y - thickness * 0.35
      );
      ctx.bezierCurveTo(
        cx + span * 0.12,
        y - thickness * 0.15,
        cx + span * 0.35,
        y - thickness * 0.85,
        cx + span * 0.72,
        y - thickness * 1.1
      );
      ctx.bezierCurveTo(
        cx + span * 1.05,
        y - thickness * 0.4,
        cx + span * 0.55,
        y + thickness * 1.15,
        cx,
        y + thickness * 0.65
      );
      ctx.closePath();
      ctx.fill();
    }

    // Crown heart at top
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.4);
    ctx.bezierCurveTo(cx - r * 0.28, cy - r * 0.72, cx - r * 0.04, cy - r * 0.78, cx, cy - r * 0.6);
    ctx.bezierCurveTo(cx + r * 0.04, cy - r * 0.78, cx + r * 0.28, cy - r * 0.72, cx, cy - r * 0.4);
    ctx.fill();

    // Fine espresso pull line through center stem
    ctx.strokeStyle = 'rgba(138, 78, 36, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.62);
    ctx.lineTo(cx, cy + r * 0.56);
    ctx.stroke();
    ctx.restore();
  } else if (book.cupStyle === 'turkish-fincan') {
    // Velvety dark-amber kaimaki foam with fine ground speckles & cardamom swirl
    const base = ctx.createRadialGradient(cx, cy, r * 0.06, cx, cy, r);
    base.addColorStop(0, '#aa6e3e');
    base.addColorStop(0.45, '#864e26');
    base.addColorStop(0.78, '#532912');
    base.addColorStop(1, '#2a1207');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    // Plush foam clouds
    for (let i = 0; i < 45; i += 1) {
      const a = random() * Math.PI * 2;
      const d = random() * r * 0.76;
      ctx.fillStyle = `rgba(222, 168, 118, ${0.08 + random() * 0.16})`;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 12 + random() * 28, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine unfiltered spice/coffee flecks
    for (let s = 0; s < 420; s += 1) {
      const a = random() * Math.PI * 2;
      const d = Math.sqrt(random()) * r * 0.92;
      ctx.fillStyle = `rgba(30, 12, 5, ${0.18 + random() * 0.3})`;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 0.8 + random() * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Flat White: silky golden-caramel crema with triple stacked wet-paint tulip heart
    const base = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
    base.addColorStop(0, '#c89260');
    base.addColorStop(0.68, '#9f6537');
    base.addColorStop(0.92, '#7d4822');
    base.addColorStop(1, '#5e3315');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    // 3 nested silky white tulip crescents
    const stacks = [
      { y: cy + r * 0.16, rx: r * 0.56, ry: r * 0.42 },
      { y: cy - r * 0.04, rx: r * 0.44, ry: r * 0.34 },
      { y: cy - r * 0.22, rx: r * 0.3, ry: r * 0.26 },
    ];
    stacks.forEach((tier, idx) => {
      ctx.fillStyle = idx === 2 ? '#fffaf2' : '#f8efe2';
      ctx.beginPath();
      ctx.arc(cx, tier.y, tier.rx * 0.72, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.quadraticCurveTo(cx - tier.rx * 0.42, tier.y - tier.ry * 0.65, cx, tier.y - tier.ry * 0.22);
      ctx.quadraticCurveTo(cx + tier.rx * 0.42, tier.y - tier.ry * 0.65, cx + tier.rx * 0.68, tier.y + tier.rx * 0.22);
      ctx.closePath();
      ctx.fill();
    });

    // Top micro-heart dot pulled cleanly down
    ctx.fillStyle = '#fffdf8';
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.18);
    ctx.bezierCurveTo(cx - r * 0.28, cy - r * 0.54, cx - r * 0.04, cy - r * 0.64, cx, cy - r * 0.44);
    ctx.bezierCurveTo(cx + r * 0.04, cy - r * 0.64, cx + r * 0.28, cy - r * 0.54, cx, cy - r * 0.18);
    ctx.fill();
    ctx.restore();
  }

  return configureCanvasTexture(renderer, new THREE.CanvasTexture(canvas), {
    color: true,
    anisotropy: 16,
  });
}

/**
 * Generates subtle hand-thrown ceramic glaze micro-texture (normal-like bump + subtle speckle/fluting)
 */
export function makeCeramicGlazeTexture(
  renderer: THREE.WebGLRenderer,
  book: CoffeeBook,
  fluted = false
): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const width = 512;
  const height = 512;
  const colorCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  colorCanvas.width = bumpCanvas.width = width;
  colorCanvas.height = bumpCanvas.height = height;
  const cCtx = colorCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;
  const random = seededRandom(hashSeed(`${book.id}-ceramic`) + book.seed);

  const baseColor = new THREE.Color(book.color);
  const topColor = baseColor.clone().offsetHSL(0, 0.02, 0.04);
  const botColor = baseColor.clone().offsetHSL(0, -0.02, -0.05);

  const grad = cCtx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, `#${topColor.getHexString()}`);
  grad.addColorStop(0.55, `#${baseColor.getHexString()}`);
  grad.addColorStop(1, `#${botColor.getHexString()}`);
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, width, height);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, width, height);

  // Subtle potter's wheel horizontal throwing rings
  for (let y = 0; y < height; y += 3) {
    const shade = Math.round(120 + Math.sin(y * 0.22) * 14 + (random() - 0.5) * 10);
    bCtx.strokeStyle = `rgb(${shade},${shade},${shade})`;
    bCtx.lineWidth = 1.4;
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.lineTo(width, y);
    bCtx.stroke();

    cCtx.strokeStyle =
      random() > 0.5 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.022)';
    cCtx.beginPath();
    cCtx.moveTo(0, y);
    cCtx.lineTo(width, y);
    cCtx.stroke();
  }

  // Optional vertical artisan fluting (for Pour-Over ceramic taster & Turkish hammered zarf)
  if (fluted) {
    const fluteCount = 24;
    const step = width / fluteCount;
    for (let i = 0; i < fluteCount; i += 1) {
      const x = i * step;
      const g = bCtx.createLinearGradient(x, 0, x + step, 0);
      g.addColorStop(0, 'rgba(65,65,65,0.65)');
      g.addColorStop(0.5, 'rgba(205,205,205,0.65)');
      g.addColorStop(1, 'rgba(65,65,65,0.65)');
      bCtx.fillStyle = g;
      bCtx.fillRect(x, 0, step, height);

      const cg = cCtx.createLinearGradient(x, 0, x + step, 0);
      cg.addColorStop(0, 'rgba(0,0,0,0.09)');
      cg.addColorStop(0.5, 'rgba(255,255,255,0.06)');
      cg.addColorStop(1, 'rgba(0,0,0,0.09)');
      cCtx.fillStyle = cg;
      cCtx.fillRect(x, 0, step, height);
    }
  }

  // Natural stoneware mineral flecks
  for (let i = 0; i < 650; i += 1) {
    const x = random() * width;
    const y = random() * height;
    const r = 0.6 + random() * 1.4;
    cCtx.fillStyle =
      random() > 0.55
        ? `rgba(255,248,236,${0.03 + random() * 0.04})`
        : `rgba(22,12,8,${0.04 + random() * 0.07})`;
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.ClampToEdgeWrapping;

  return {
    map: configureCanvasTexture(renderer, map, { color: true, anisotropy: 12 }),
    bump: configureCanvasTexture(renderer, bump, { color: false, anisotropy: 12 }),
  };
}

/**
 * Generates a soft feathered wispy steam ribbon texture for hot coffee cups.
 */
export function makeSteamWispTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Soft S-curve translucent vapor ribbon
  const grad = ctx.createLinearGradient(0, canvas.height, 0, 0);
  grad.addColorStop(0, 'rgba(255, 248, 240, 0)');
  grad.addColorStop(0.22, 'rgba(255, 248, 240, 0.32)');
  grad.addColorStop(0.58, 'rgba(255, 248, 240, 0.22)');
  grad.addColorStop(1, 'rgba(255, 248, 240, 0)');

  ctx.save();
  ctx.strokeStyle = grad;
  ctx.lineCap = 'round';
  ctx.filter = 'blur(10px)';
  ctx.lineWidth = 28;
  ctx.beginPath();
  ctx.moveTo(64, 240);
  ctx.bezierCurveTo(34, 178, 96, 118, 58, 20);
  ctx.stroke();

  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(64, 232);
  ctx.bezierCurveTo(86, 165, 36, 108, 70, 26);
  ctx.stroke();
  ctx.restore();

  return configureCanvasTexture(renderer, new THREE.CanvasTexture(canvas), {
    color: true,
    anisotropy: 4,
  });
}
