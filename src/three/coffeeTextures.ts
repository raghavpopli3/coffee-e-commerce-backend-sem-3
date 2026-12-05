import * as THREE from 'three';

export function hashSeed(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function seededRandom(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let result = value;
    result = Math.imul(result ^ (result >>> 15), result | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

export function pad(value: number): string {
  return String(value).padStart(2, '0');
}

export function configureCanvasTexture(
  renderer: THREE.WebGLRenderer,
  texture: THREE.CanvasTexture,
  { color = true, anisotropy = 16 }: { color?: boolean; anisotropy?: number } = {}
): THREE.CanvasTexture {
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(anisotropy, renderer.capabilities.getMaxAnisotropy());
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export function makeWalnutTexture(
  renderer: THREE.WebGLRenderer,
  repeatX = 7,
  repeatY = 1.65
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const random = seededRandom(hashSeed('roastery-walnut-shelf'));

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, '#5a3624');
  grad.addColorStop(0.5, '#4c2c1d');
  grad.addColorStop(1, '#3f2317');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 180; i += 1) {
    const baseY = (i / 180) * canvas.height;
    const freq = 0.004 + random() * 0.008;
    const amp = 4 + random() * 14;
    const phase = random() * Math.PI * 2;
    const dark = random() > 0.35;
    ctx.strokeStyle = dark
      ? `rgba(22, 10, 6, ${0.09 + random() * 0.16})`
      : `rgba(138, 86, 54, ${0.08 + random() * 0.12})`;
    ctx.lineWidth = 0.8 + random() * 2.4;
    ctx.beginPath();
    for (let x = 0; x <= canvas.width; x += 16) {
      const y = baseY + Math.sin(x * freq + phase) * amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  for (let p = 0; p < 1600; p += 1) {
    const x = random() * canvas.width;
    const y = random() * canvas.height;
    const len = 6 + random() * 26;
    ctx.strokeStyle = `rgba(18, 9, 5, ${0.08 + random() * 0.14})`;
    ctx.lineWidth = 0.5 + random() * 0.7;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (random() - 0.5) * 1.2);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.name = 'procedural-walnut';
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  return configureCanvasTexture(renderer, texture, {
    color: true,
    anisotropy: 8,
  });
}

export function makeContactShadowTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(256, 64, 10, 256, 64, 254);
  gradient.addColorStop(0, 'rgba(255,255,255,0.95)');
  gradient.addColorStop(0.38, 'rgba(255,255,255,0.62)');
  gradient.addColorStop(0.72, 'rgba(255,255,255,0.18)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const texture = configureCanvasTexture(renderer, new THREE.CanvasTexture(canvas), {
    color: false,
    anisotropy: 8,
  });
  texture.name = 'soft-contact-shadow';
  return texture;
}
