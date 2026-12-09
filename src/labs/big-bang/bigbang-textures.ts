import * as THREE from 'three';

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Soft circular radial glow sprite so WebGL particles read as luminous stars/plasma instead of squares */
export function createSoftParticleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d')!;
  const gr = g.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  gr.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gr.addColorStop(0.28, 'rgba(255, 255, 255, 0.85)');
  gr.addColorStop(0.65, 'rgba(255, 255, 255, 0.22)');
  gr.addColorStop(1, 'rgba(255, 255, 255, 0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Planck-style Cosmic Microwave Background (CMB) thermal fluctuation texture */
export function createCmbTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d')!;
  const rnd = seededRand(380000);

  g.fillStyle = '#185c8a';
  g.fillRect(0, 0, w, h);

  const palette = [
    'rgba(18, 56, 132, 0.45)',
    'rgba(32, 152, 178, 0.48)',
    'rgba(116, 214, 156, 0.42)',
    'rgba(246, 206, 78, 0.46)',
    'rgba(232, 114, 42, 0.44)',
  ];

  for (let i = 0; i < 650; i++) {
    const cx = rnd() * w;
    const cy = rnd() * h;
    const rx = 8 + rnd() * 26;
    const ry = 6 + rnd() * 18;
    const col = palette[Math.floor(rnd() * palette.length)];
    g.fillStyle = col;
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, rnd() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

/** Molten lava-crusted Hadean Proto-Earth texture (dark volcanic basalt + glowing magma fissures) */
export function createLavaEarthTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d')!;
  const rnd = seededRand(4540);

  // Dark cooling basalt crust
  g.fillStyle = '#1d1212';
  g.fillRect(0, 0, w, h);

  // Glowing magma seas
  for (let i = 0; i < 85; i++) {
    const cx = rnd() * w;
    const cy = rnd() * h;
    const r = 8 + rnd() * 34;
    const gr = g.createRadialGradient(cx, cy, 1, cx, cy, r);
    gr.addColorStop(0, 'rgba(255, 224, 102, 0.92)');
    gr.addColorStop(0.38, 'rgba(255, 106, 22, 0.72)');
    gr.addColorStop(0.75, 'rgba(138, 28, 12, 0.42)');
    gr.addColorStop(1, 'rgba(30, 14, 14, 0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();
  }

  // Crustal dark rock plates overlaid so magma glows cleanly through tectonic cracks
  for (let i = 0; i < 60; i++) {
    const cx = rnd() * w;
    const cy = rnd() * h;
    const rx = 10 + rnd() * 28;
    const ry = 8 + rnd() * 18;
    g.fillStyle = `rgba(34, 22, 22, ${0.65 + rnd() * 0.25})`;
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, rnd() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }

  // Bright molten crack filaments
  g.strokeStyle = 'rgba(255, 168, 48, 0.75)';
  g.lineWidth = 1.6;
  for (let i = 0; i < 55; i++) {
    let x = rnd() * w;
    let y = rnd() * h;
    g.beginPath();
    g.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rnd() - 0.5) * 42;
      y += (rnd() - 0.5) * 28;
      g.lineTo(x, y);
    }
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}
