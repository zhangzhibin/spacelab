import * as THREE from 'three';

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Procedural Earth equirectangular texture: oceans, stylized continents, ice caps & subtle clouds */
export function createEarthTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d')!;

  // Ocean depth gradient
  const sea = g.createLinearGradient(0, 0, 0, h);
  sea.addColorStop(0, '#1e4a84');
  sea.addColorStop(0.2, '#164b8c');
  sea.addColorStop(0.5, '#13579e');
  sea.addColorStop(0.8, '#164b8c');
  sea.addColorStop(1, '#1b3e70');
  g.fillStyle = sea;
  g.fillRect(0, 0, w, h);

  // Stylized landmass blobs [lonDeg, latDeg, rxDeg, ryDeg, rot, color]
  const land: Array<[number, number, number, number, number, string]> = [
    // North America
    [-102, 46, 28, 16, -0.25, '#3b8c52'],
    [-114, 56, 22, 11, 0.1, '#4b9b5e'],
    [-94, 28, 13, 10, 0.35, '#5da65b'],
    [-42, 72, 16, 8, -0.2, '#d8e7f2'], // Greenland
    // South America
    [-60, -14, 15, 22, 0.18, '#368a4d'],
    [-68, -36, 8, 14, 0.1, '#5d9658'],
    // Europe
    [16, 51, 20, 11, -0.1, '#4d9859'],
    [18, 63, 12, 7, 0.25, '#599d65'],
    // Africa
    [18, 14, 22, 15, 0.05, '#b69f5c'], // Sahara belt
    [22, -4, 15, 16, -0.05, '#3b8d4f'],
    [24, -22, 10, 12, 0.1, '#689c59'],
    // Asia
    [76, 54, 42, 16, -0.08, '#4e9658'],
    [98, 35, 28, 15, 0.12, '#6ea25c'],
    [112, 24, 14, 10, -0.1, '#3d8f52'],
    [78, 20, 10, 11, 0.05, '#5f9954'], // India
    [52, 24, 11, 9, -0.2, '#bda264'], // Arabia
    [138, 62, 22, 9, 0.15, '#568d5c'],
    // Southeast Asia & Australia
    [114, -2, 14, 6, 0.2, '#348349'],
    [134, -25, 18, 11, -0.1, '#b68952'],
  ];

  const lonToX = (lon: number) => ((lon + 180) / 360) * w;
  const latToY = (lat: number) => ((90 - lat) / 180) * h;

  const rnd = seededRand(2026);
  for (const [lon, lat, rx, ry, rot, col] of land) {
    const cx = lonToX(lon);
    const cy = latToY(lat);
    const rpx = (rx / 360) * w;
    const rpy = (ry / 180) * h;

    // Shallow coastal shelf glow
    g.save();
    g.translate(cx, cy);
    g.rotate(rot);
    g.fillStyle = 'rgba(56, 178, 210, 0.28)';
    g.beginPath();
    g.ellipse(0, 0, rpx * 1.15, rpy * 1.15, 0, 0, Math.PI * 2);
    g.fill();

    // Main landmass with organic sub-lobes
    g.fillStyle = col;
    g.beginPath();
    g.ellipse(0, 0, rpx, rpy, 0, 0, Math.PI * 2);
    g.fill();
    for (let k = 0; k < 5; k++) {
      const a = rnd() * Math.PI * 2;
      const dist = 0.45 + rnd() * 0.42;
      g.beginPath();
      g.ellipse(
        Math.cos(a) * rpx * dist,
        Math.sin(a) * rpy * dist,
        rpx * (0.35 + rnd() * 0.25),
        rpy * (0.35 + rnd() * 0.25),
        rnd() * 3,
        0,
        Math.PI * 2,
      );
      g.fill();
    }
    g.restore();
  }

  // Polar ice caps (North & South)
  const northCap = g.createLinearGradient(0, 0, 0, h * 0.14);
  northCap.addColorStop(0, '#eef6ff');
  northCap.addColorStop(0.65, '#d5e7f7');
  northCap.addColorStop(1, 'rgba(213, 231, 247, 0)');
  g.fillStyle = northCap;
  g.fillRect(0, 0, w, h * 0.14);

  const southCap = g.createLinearGradient(0, h * 0.86, 0, h);
  southCap.addColorStop(0, 'rgba(220, 236, 250, 0)');
  southCap.addColorStop(0.35, '#dcecf9');
  southCap.addColorStop(1, '#f4f9ff');
  g.fillStyle = southCap;
  g.fillRect(0, h * 0.86, w, h * 0.14);

  // Subtle translucent cloud streaks
  for (let i = 0; i < 65; i++) {
    const cx = rnd() * w;
    const cy = h * 0.1 + rnd() * h * 0.8;
    const cw = 26 + rnd() * 74;
    const ch = 4 + rnd() * 11;
    g.fillStyle = `rgba(255, 255, 255, ${0.12 + rnd() * 0.2})`;
    g.beginPath();
    g.ellipse(cx, cy, cw, ch, (rnd() - 0.5) * 0.35, 0, Math.PI * 2);
    g.fill();
  }

  // Subtle latitude guide lines for Equator & Tropics (23.44°N / 23.44°S)
  g.strokeStyle = 'rgba(255, 215, 110, 0.45)';
  g.lineWidth = 1.6;
  g.setLineDash([8, 6]);
  g.beginPath();
  g.moveTo(0, latToY(0));
  g.lineTo(w, latToY(0));
  g.stroke();

  g.strokeStyle = 'rgba(72, 209, 255, 0.35)';
  g.lineWidth = 1.2;
  g.setLineDash([4, 6]);
  for (const tropic of [23.44, -23.44]) {
    g.beginPath();
    g.moveTo(0, latToY(tropic));
    g.lineTo(w, latToY(tropic));
    g.stroke();
  }
  g.setLineDash([]);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/** Procedural Moon texture: distinct dark maria on the near side (u ~ 0.5) + craters so tidal locking is clearly visible */
export function createMoonTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d')!;
  const rnd = seededRand(1969);

  g.fillStyle = '#c2c5cc';
  g.fillRect(0, 0, w, h);

  // Fine regolith mottling
  for (let i = 0; i < 420; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = 3 + rnd() * 14;
    const shade = 175 + Math.floor((rnd() - 0.5) * 38);
    g.fillStyle = `rgba(${shade}, ${shade}, ${shade + 4}, 0.25)`;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }

  // Prominent darker Lunar Maria concentrated on the NEAR SIDE (center of texture u = 0.5)
  const maria: Array<[number, number, number, number]> = [
    [0.44, 0.38, 36, 26], // Mare Imbrium
    [0.54, 0.42, 28, 22], // Mare Serenitatis
    [0.58, 0.53, 30, 20], // Mare Tranquillitatis
    [0.37, 0.52, 34, 28], // Oceanus Procellarum
    [0.51, 0.62, 20, 15], // Mare Nubium
    [0.64, 0.48, 16, 14], // Mare Crisium
  ];
  for (const [u, v, rx, ry] of maria) {
    const gr = g.createRadialGradient(u * w, v * h, 2, u * w, v * h, rx);
    gr.addColorStop(0, 'rgba(84, 89, 102, 0.78)');
    gr.addColorStop(0.75, 'rgba(98, 103, 116, 0.55)');
    gr.addColorStop(1, 'rgba(120, 125, 136, 0)');
    g.fillStyle = gr;
    g.beginPath();
    g.ellipse(u * w, v * h, rx, ry, 0.2, 0, Math.PI * 2);
    g.fill();
  }

  // Crisp impact craters with bright rims
  for (let i = 0; i < 95; i++) {
    const x = rnd() * w;
    const y = 18 + rnd() * (h - 36);
    const r = 2 + rnd() * 8.5;
    g.fillStyle = 'rgba(90, 94, 104, 0.36)';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(235, 238, 244, 0.42)';
    g.lineWidth = 1;
    g.beginPath();
    g.arc(x - 0.5, y - 0.5, r, 0, Math.PI * 2);
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/** Procedural Sun photosphere texture with plasma granulation */
export function createSunTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d')!;
  const rnd = seededRand(888);

  g.fillStyle = '#ffae2b';
  g.fillRect(0, 0, w, h);

  for (let i = 0; i < 550; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = 4 + rnd() * 18;
    const hot = rnd() > 0.42;
    g.fillStyle = hot ? 'rgba(255, 240, 155, 0.32)' : 'rgba(220, 92, 16, 0.28)';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

/** Soft radial glow sprite for the solar corona */
export function createGlowTexture(innerHex: string, midHex: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d')!;
  const gr = g.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  gr.addColorStop(0, innerHex);
  gr.addColorStop(0.32, midHex);
  gr.addColorStop(0.68, 'rgba(255, 130, 30, 0.14)');
  gr.addColorStop(1, 'rgba(255, 100, 10, 0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
