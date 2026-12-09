import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { BlackHoleState } from '../../core/blackhole-sim';
import { createGlowTexture, createSunTexture } from '../sun-earth-moon/textures';
import { createSoftParticleTexture } from '../big-bang/bigbang-textures';

interface BlackHoleCanvasProps {
  state: BlackHoleState;
  showLensing: boolean;
  showJets: boolean;
  lightRayNonce: number;
  feedMatterNonce: number;
  sceneAria: string;
}

interface PhotonRay {
  line: THREE.Line;
  head: THREE.Mesh;
  pts: THREE.Vector3[];
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  captured: boolean;
  age: number;
  maxAge: number;
}

interface TidalChunk {
  mesh: THREE.Mesh;
  r: number;
  angle: number;
  y: number;
  speed: number;
  life: number;
}

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Procedural radial-streaked incandescent accretion disk texture (white-gold inner ISCO -> amber -> crimson outer) */
function createAccretionDiskTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  const rnd = seededRand(2014);

  g.clearRect(0, 0, size, size);

  const grad = g.createRadialGradient(cx, cy, size * 0.16, cx, cy, size * 0.5);
  grad.addColorStop(0.0, 'rgba(255, 255, 240, 0)');
  grad.addColorStop(0.08, 'rgba(255, 250, 215, 0.98)');
  grad.addColorStop(0.24, 'rgba(255, 198, 92, 0.92)');
  grad.addColorStop(0.52, 'rgba(245, 108, 28, 0.72)');
  grad.addColorStop(0.78, 'rgba(145, 32, 16, 0.35)');
  grad.addColorStop(1.0, 'rgba(60, 10, 12, 0)');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(cx, cy, size * 0.5, 0, Math.PI * 2);
  g.fill();

  // Concentric turbulent plasma filaments
  for (let i = 0; i < 110; i++) {
    const r = size * (0.19 + rnd() * 0.27);
    const a0 = rnd() * Math.PI * 2;
    const span = 0.4 + rnd() * 2.1;
    const hot = r < size * 0.27;
    g.strokeStyle = hot
      ? `rgba(255, 252, 224, ${0.22 + rnd() * 0.38})`
      : `rgba(255, 168, 62, ${0.14 + rnd() * 0.28})`;
    g.lineWidth = 1.2 + rnd() * 2.8;
    g.beginPath();
    g.arc(cx, cy, r, a0, a0 + span);
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function BlackHoleCanvas({
  state,
  showLensing,
  showJets,
  lightRayNonce,
  feedMatterNonce,
  sceneAria,
}: BlackHoleCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({ state, showLensing, showJets });
  propsRef.current = { state, showLensing, showJets };

  const pendingRaysRef = useRef(0);
  const pendingFeedRef = useRef(0);

  useEffect(() => {
    if (lightRayNonce > 0) pendingRaysRef.current += 1;
  }, [lightRayNonce]);

  useEffect(() => {
    if (feedMatterNonce > 0) pendingFeedRef.current += 1;
  }, [feedMatterNonce]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#03050c');

    const camera = new THREE.PerspectiveCamera(44, container.clientWidth / container.clientHeight, 0.1, 350);
    camera.position.set(0, 5.4, 18.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 5.5;
    controls.maxDistance = 52;

    scene.add(new THREE.AmbientLight('#405580', 0.65));
    const keyLight = new THREE.PointLight('#ffdca8', 2.4, 90, 0.3);
    keyLight.position.set(14, 12, 16);
    scene.add(keyLight);

    const rnd = seededRand(4096);

    // 1. Deep Starfield Background
    const starCount = 1900;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 68 + rnd() * 120;
      const th = rnd() * Math.PI * 2;
      const ph = Math.acos(2 * rnd() - 1);
      starPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      starPos[i * 3 + 1] = r * Math.cos(ph);
      starPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      const t = rnd();
      starCol[i * 3] = t < 0.3 ? 0.72 : 1.0;
      starCol[i * 3 + 1] = t < 0.3 ? 0.86 : 0.94;
      starCol[i * 3 + 2] = t > 0.7 ? 0.8 : 1.0;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    scene.add(
      new THREE.Points(
        starGeo,
        new THREE.PointsMaterial({ size: 0.38, vertexColors: true, transparent: true, opacity: 0.85 }),
      ),
    );

    // 2. Progenitor Star (Main Sequence Blue Giant -> Red Supergiant -> Translucent Onion Core)
    const starTex = createSunTexture();
    const starMat = new THREE.MeshBasicMaterial({
      map: starTex,
      color: new THREE.Color('#7cc4ff'),
      transparent: true,
      opacity: 1,
    });
    const starMesh = new THREE.Mesh(new THREE.SphereGeometry(2.1, 48, 36), starMat);
    scene.add(starMesh);

    const starCoronaTex = createGlowTexture('rgba(255, 255, 255, 0.95)', 'rgba(130, 195, 255, 0.55)');
    const starCoronaMat = new THREE.SpriteMaterial({
      map: starCoronaTex,
      color: new THREE.Color('#7cc4ff'),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const starCorona = new THREE.Sprite(starCoronaMat);
    starCorona.scale.set(10, 10, 1);
    scene.add(starCorona);

    // Onion-shell iron core visible inside translucent supergiant during Stage 3-4!
    const ironCoreGroup = new THREE.Group();
    const ironCoreMat = new THREE.MeshBasicMaterial({ color: '#ff3b2f', transparent: true, opacity: 0 });
    const ironCore = new THREE.Mesh(new THREE.SphereGeometry(0.75, 28, 22), ironCoreMat);
    ironCoreGroup.add(ironCore);

    const shellColors = ['#fbbf24', '#38bdf8', '#c084fc'];
    const onionShells = shellColors.map((col, idx) => {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(1.15 + idx * 0.42, 24, 18),
        new THREE.MeshBasicMaterial({
          color: col,
          wireframe: true,
          transparent: true,
          opacity: 0,
        }),
      );
      ironCoreGroup.add(m);
      return m;
    });
    scene.add(ironCoreGroup);

    // 3. Dynamic Ejecta / Collapse / Accretion Particle Cloud (2,400 particles)
    const particleTex = createSoftParticleTexture();
    const pCount = 2400;
    const pPos = new Float32Array(pCount * 3);
    const pCol = new Float32Array(pCount * 3);
    const pDir = new Float32Array(pCount * 3);
    const pRad = new Float32Array(pCount);
    const pAng = new Float32Array(pCount);
    const pSeed = new Float32Array(pCount);
    for (let i = 0; i < pCount; i++) {
      const th = rnd() * Math.PI * 2;
      const ph = Math.acos(2 * rnd() - 1);
      pDir[i * 3] = Math.sin(ph) * Math.cos(th);
      pDir[i * 3 + 1] = Math.cos(ph);
      pDir[i * 3 + 2] = Math.sin(ph) * Math.sin(th);
      pRad[i] = 2.4 + Math.pow(rnd(), 0.7) * 9.8;
      pAng[i] = rnd() * Math.PI * 2;
      pSeed[i] = rnd();
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
    const pMat = new THREE.PointsMaterial({
      size: 0.34,
      map: particleTex,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const dynParticles = new THREE.Points(pGeo, pMat);
    scene.add(dynParticles);

    // Supernova Expanding Shockwave Sphere
    const snMat = new THREE.MeshBasicMaterial({
      color: '#ff9640',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const snShell = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), snMat);
    scene.add(snShell);

    // 4A. REMNANT 1: Relativistic Interstellar-style BLACK HOLE
    const bhGroup = new THREE.Group();
    scene.add(bhGroup);

    // Absolute pitch-black Event Horizon (R_s)
    const eventHorizon = new THREE.Mesh(
      new THREE.SphereGeometry(1.62, 48, 36),
      new THREE.MeshBasicMaterial({ color: '#000000' }),
    );
    bhGroup.add(eventHorizon);

    // Razor-sharp glowing Photon Ring right outside the Event Horizon (billboarded sprite!)
    const photonTex = createGlowTexture('rgba(0, 0, 0, 0)', 'rgba(255, 226, 148, 0.92)');
    const photonRingMesh = new THREE.Mesh(
      new THREE.TorusGeometry(1.74, 0.055, 16, 96),
      new THREE.MeshBasicMaterial({
        color: '#fff6d6',
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    bhGroup.add(photonRingMesh);

    const diskTex = createAccretionDiskTexture();
    // Primary Equatorial Accretion Disk
    const diskMat = new THREE.MeshBasicMaterial({
      map: diskTex,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mainDisk = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 14.5), diskMat);
    mainDisk.rotation.x = -Math.PI / 2;
    bhGroup.add(mainDisk);

    // Gargantua Gravitational Lensing Upper & Lower Bent Disk Halos (always face camera horizontally!)
    const lensingGroup = new THREE.Group();
    const lensArcMat = new THREE.MeshBasicMaterial({
      map: diskTex,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    // Vertical lensed backside disk plane
    const lensVertical = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 9.6), lensArcMat);
    lensingGroup.add(lensVertical);

    // Subtle secondary warped lensing ring framing the black shadow
    const lensInnerRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.05, 0.14, 16, 96),
      new THREE.MeshBasicMaterial({
        color: '#ffb84d',
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    lensingGroup.add(lensInnerRing);
    bhGroup.add(lensingGroup);

    // Relativistic Polar Jets (twin ice-blue/violet high-energy beams along +/- Y)
    const jetsGroup = new THREE.Group();
    const jetMat = new THREE.MeshBasicMaterial({
      color: '#60c8ff',
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const jetCoreMat = new THREE.MeshBasicMaterial({
      color: '#e6f7ff',
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (const sign of [1, -1]) {
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.14, 14, 24, 1, true), jetMat);
      cone.position.y = sign * 8.2;
      if (sign < 0) cone.rotation.x = Math.PI;
      jetsGroup.add(cone);

      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.06, 13.5, 16, 1, true), jetCoreMat);
      core.position.y = sign * 8.0;
      if (sign < 0) core.rotation.x = Math.PI;
      jetsGroup.add(core);
    }
    bhGroup.add(jetsGroup);

    // 4B. REMNANT 2: Spinning PULSAR / NEUTRON STAR (8–20 M_sun)
    const pulsarGroup = new THREE.Group();
    scene.add(pulsarGroup);
    const nsCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 32, 24),
      new THREE.MeshBasicMaterial({ color: '#d8f6ff' }),
    );
    pulsarGroup.add(nsCore);
    const nsGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowTexture('rgba(220, 250, 255, 1)', 'rgba(56, 189, 248, 0.65)'),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    nsGlow.scale.set(4.5, 4.5, 1);
    pulsarGroup.add(nsGlow);

    // Tilted magnetic lighthouse beams spinning rapidly!
    const pulsarSpinGroup = new THREE.Group();
    pulsarSpinGroup.rotation.z = 0.52;
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (const sign of [1, -1]) {
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.08, 13, 20, 1, true), beamMat);
      beam.position.y = sign * 6.8;
      if (sign < 0) beam.rotation.x = Math.PI;
      pulsarSpinGroup.add(beam);
    }
    pulsarGroup.add(pulsarSpinGroup);

    // 4C. REMNANT 3: WHITE DWARF + PLANETARY NEBULA (< 8 M_sun, e.g. 1 M_sun Sun)
    const wdGroup = new THREE.Group();
    scene.add(wdGroup);
    const wdCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 32, 24),
      new THREE.MeshBasicMaterial({ color: '#fffdf5' }),
    );
    wdGroup.add(wdCore);
    const wdHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowTexture('rgba(255, 255, 255, 0.95)', 'rgba(186, 230, 253, 0.55)'),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    wdHalo.scale.set(4.0, 4.0, 1);
    wdGroup.add(wdHalo);

    // Translucent cyan + rose planetary nebula rings
    const nebInner = new THREE.Mesh(
      new THREE.SphereGeometry(3.8, 36, 28),
      new THREE.MeshBasicMaterial({
        color: '#2dd4bf',
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    wdGroup.add(nebInner);
    const nebOuter = new THREE.Mesh(
      new THREE.SphereGeometry(5.6, 36, 28),
      new THREE.MeshBasicMaterial({
        color: '#f472b6',
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    wdGroup.add(nebOuter);

    // 5. Interactive Geodesic Curved Light Rays & Tidal Disruption Stream
    const rays: PhotonRay[] = [];
    const tidalChunks: TidalChunk[] = [];
    let feedFlare = 0;

    function spawnLightRayBundle() {
      const impactParams = [-4.6, -3.5, -2.55, -1.65, -0.75, 0.75, 1.65, 2.55, 3.5, 4.6];
      for (const b of impactParams) {
        const start = new THREE.Vector3(-14.5, b, 0);
        const pts = [start.clone(), start.clone()];
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        const isInner = Math.abs(b) < 2.1;
        const mat = new THREE.LineBasicMaterial({
          color: isInner ? '#fb7185' : '#fde047',
          transparent: true,
          opacity: 0.95,
        });
        const line = new THREE.Line(geo, mat);
        scene.add(line);

        const head = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 10, 8),
          new THREE.MeshBasicMaterial({ color: '#fffbeb' }),
        );
        head.position.copy(start);
        scene.add(head);

        rays.push({
          line,
          head,
          pts,
          pos: start.clone(),
          vel: new THREE.Vector3(11.5, 0, 0),
          captured: false,
          age: 0,
          maxAge: 3.8,
        });
      }
    }

    function spawnTidalStream() {
      feedFlare = 1.0;
      const startAngle = Math.random() * Math.PI * 2;
      for (let i = 0; i < 34; i++) {
        const chunkMat = new THREE.MeshBasicMaterial({
          color: i % 3 === 0 ? '#fff3c4' : i % 3 === 1 ? '#fb923c' : '#f43f5e',
          transparent: true,
          opacity: 0.92,
        });
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.14 + (i % 4) * 0.04, 10, 8), chunkMat);
        scene.add(mesh);
        tidalChunks.push({
          mesh,
          r: 8.8 + i * 0.22,
          angle: startAngle - i * 0.06,
          y: (Math.random() - 0.5) * 0.7,
          speed: 2.2 + Math.random() * 0.6,
          life: 1,
        });
      }
    }

    const colorBlue = new THREE.Color('#6dbdff');
    const colorRed = new THREE.Color('#ff4a1c');
    const tmpCol = new THREE.Color();

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const { state: st, showLensing: lensOn, showJets: jetsOn } = propsRef.current;

      if (pendingRaysRef.current > 0) {
        pendingRaysRef.current = 0;
        spawnLightRayBundle();
      }
      if (pendingFeedRef.current > 0) {
        pendingFeedRef.current = 0;
        spawnTidalStream();
      }
      if (feedFlare > 0) feedFlare = Math.max(0, feedFlare - dt * 0.45);

      // 1. Progenitor Star (Stages 1–4)
      starMesh.visible = st.wStar > 0.02;
      starCorona.visible = st.wStar > 0.02;
      if (starMesh.visible) {
        tmpCol.copy(colorBlue).lerp(colorRed, st.starRedness);
        starMat.color.copy(tmpCol);
        // Become translucent when Iron Core crisis hits so user sees the onion layers inside!
        starMat.opacity = st.wStar * (1 - st.wIronCore * 0.68);
        const tremble = st.wCollapse > 0.1 ? Math.sin(elapsed * 45) * 0.08 * st.wCollapse : Math.sin(elapsed * 3) * 0.02;
        const s = Math.max(0.15, st.starExpand + tremble);
        starMesh.scale.setScalar(s);
        starMesh.rotation.y = elapsed * 0.22;

        starCoronaMat.color.copy(tmpCol);
        starCoronaMat.opacity = st.wStar * 0.75;
        starCorona.scale.setScalar(s * 4.4);
      }

      // Iron Core & Onion Shells
      ironCoreGroup.visible = st.wIronCore > 0.02;
      if (ironCoreGroup.visible) {
        ironCoreMat.opacity = st.wIronCore;
        const pulse = 1 + Math.sin(elapsed * 14) * 0.08;
        ironCore.scale.setScalar(pulse * (1 - st.wCollapse * 0.45));
        onionShells.forEach((sh, idx) => {
          (sh.material as THREE.MeshBasicMaterial).opacity = st.wIronCore * 0.32;
          sh.rotation.y = elapsed * (0.35 + idx * 0.18) * (idx % 2 === 0 ? 1 : -1);
          sh.rotation.x = elapsed * 0.2;
        });
      }

      // 2. Supernova Shockwave Shell
      snShell.visible = st.wSupernova > 0.02;
      if (snShell.visible) {
        const snProgress = Math.max(0, (st.progress - 0.65) / 0.33);
        const snRadius = 0.8 + snProgress * 14.5;
        snShell.scale.setScalar(snRadius);
        snMat.opacity = st.wSupernova * (st.remnantKind === 'white-dwarf' ? 0.22 : 0.42);
        snMat.color.set(st.remnantKind === 'white-dwarf' ? '#38bdf8' : '#ff8c38');
      }

      // 3. Dynamic Particles (Inward Collapse -> Outward Supernova -> Orbiting Accretion Sparks)
      const pVis = Math.max(st.wCollapse, st.wSupernova, st.wRemnant * 0.85);
      dynParticles.visible = pVis > 0.02;
      pMat.opacity = Math.min(0.9, pVis);
      if (dynParticles.visible) {
        const posAttr = pGeo.attributes.position as THREE.BufferAttribute;
        const colAttr = pGeo.attributes.color as THREE.BufferAttribute;
        const isBH = st.remnantKind === 'black-hole';
        for (let i = 0; i < pCount; i++) {
          const i3 = i * 3;
          const sv = pSeed[i];
          if (st.wCollapse > 0.35 && st.wSupernova < 0.3) {
            // Violent inward gravitational suction!
            const r = ((pRad[i] - elapsed * 6.5) % 10 + 10) % 10 + 0.4;
            pPos[i3] = pDir[i3] * r;
            pPos[i3 + 1] = pDir[i3 + 1] * r;
            pPos[i3 + 2] = pDir[i3 + 2] * r;
            pCol[i3] = 0.85; pCol[i3 + 1] = 0.45; pCol[i3 + 2] = 1.0;
          } else if (st.wSupernova > 0.35 && st.wRemnant < 0.55) {
            // Explosive outward supernova ejecta
            const exp = Math.max(0.2, (st.progress - 0.65) * 32);
            const r = (1.0 + pRad[i] * 0.75) * Math.min(2.2, 0.3 + exp * 0.25);
            pPos[i3] = pDir[i3] * r;
            pPos[i3 + 1] = pDir[i3 + 1] * r;
            pPos[i3 + 2] = pDir[i3 + 2] * r;
            pCol[i3] = 1.0;
            pCol[i3 + 1] = sv > 0.5 ? 0.72 : 0.35;
            pCol[i3 + 2] = sv > 0.7 ? 0.95 : 0.22;
          } else if (isBH) {
            // Orbiting relativistic accretion disk sparks around Black Hole!
            const r = 2.3 + sv * 5.2;
            const omega = 2.8 / Math.pow(r, 0.75);
            const a = pAng[i] + elapsed * omega;
            pPos[i3] = Math.cos(a) * r;
            pPos[i3 + 1] = (sv - 0.5) * 0.42;
            pPos[i3 + 2] = Math.sin(a) * r;
            const hot = 1 - Math.min(1, (r - 2.3) / 4.5);
            pCol[i3] = 1.0;
            pCol[i3 + 1] = 0.38 + hot * 0.58;
            pCol[i3 + 2] = 0.14 + hot * 0.7;
          } else {
            // Gently expanding nebula shell around White Dwarf / Neutron Star
            const r = 3.2 + sv * 5.8;
            const a = pAng[i] + elapsed * 0.18;
            pPos[i3] = pDir[i3] * r * Math.cos(0.1) + Math.cos(a) * 0.4;
            pPos[i3 + 1] = pDir[i3 + 1] * r;
            pPos[i3 + 2] = pDir[i3 + 2] * r;
            pCol[i3] = 0.38; pCol[i3 + 1] = 0.85; pCol[i3 + 2] = 1.0;
          }
        }
        posAttr.needsUpdate = true;
        colAttr.needsUpdate = true;
      }

      // 4. Final Compact Remnant (Black Hole vs Pulsar vs White Dwarf)
      const remScale = Math.max(0.01, st.wRemnant);
      bhGroup.visible = st.wRemnant > 0.02 && st.remnantKind === 'black-hole';
      pulsarGroup.visible = st.wRemnant > 0.02 && st.remnantKind === 'neutron-star';
      wdGroup.visible = st.wRemnant > 0.02 && st.remnantKind === 'white-dwarf';

      if (bhGroup.visible) {
        const massScale = 0.78 + ((st.initialMassSolar - 20) / 20) * 0.38;
        bhGroup.scale.setScalar(remScale * massScale);
        mainDisk.rotation.z = -elapsed * (1.25 + feedFlare * 0.9);
        diskMat.opacity = Math.min(1, 0.9 + feedFlare * 0.1);

        // Keep gravitational lensing arcs & photon ring aligned toward camera for true Gargantua effect!
        photonRingMesh.lookAt(camera.position);
        lensingGroup.visible = lensOn;
        if (lensOn) {
          lensingGroup.lookAt(camera.position);
          lensVertical.rotation.z = elapsed * 0.95;
          lensArcMat.opacity = 0.68 + feedFlare * 0.25;
        }

        jetsGroup.visible = jetsOn;
        if (jetsOn) {
          jetMat.opacity = 0.38 + feedFlare * 0.38 + Math.sin(elapsed * 9) * 0.04;
          jetCoreMat.opacity = 0.65 + feedFlare * 0.3;
          jetsGroup.scale.set(1 + feedFlare * 0.35, 1 + feedFlare * 0.2, 1 + feedFlare * 0.35);
        }
      }

      if (pulsarGroup.visible) {
        pulsarGroup.scale.setScalar(remScale);
        pulsarSpinGroup.rotation.y = elapsed * 6.5; // rapid millisecond-style pulsar sweep!
      }

      if (wdGroup.visible) {
        wdGroup.scale.setScalar(remScale);
        nebInner.rotation.y = elapsed * 0.14;
        nebOuter.rotation.y = -elapsed * 0.09;
      }

      // 5. Geodesic Curved Photon Light Rays (Gravitational Lensing + Event Horizon Capture!)
      const gravityStrength =
        st.remnantKind === 'black-hole' ? 28.0 : st.remnantKind === 'neutron-star' ? 12.0 : 2.5;
      const captureRadius =
        st.remnantKind === 'black-hole' ? 1.65 : st.remnantKind === 'neutron-star' ? 0.65 : 0.7;

      for (let i = rays.length - 1; i >= 0; i--) {
        const ray = rays[i];
        ray.age += dt;
        if (ray.age >= ray.maxAge) {
          scene.remove(ray.line, ray.head);
          ray.line.geometry.dispose();
          (ray.line.material as THREE.Material).dispose();
          ray.head.geometry.dispose();
          (ray.head.material as THREE.Material).dispose();
          rays.splice(i, 1);
          continue;
        }

        if (!ray.captured && ray.age < 2.6) {
          // Sub-step gravitational deflection so near-horizon bending is smooth & accurate
          const subSteps = 4;
          const h = dt / subSteps;
          for (let s = 0; s < subSteps; s++) {
            const distSq = ray.pos.lengthSq();
            const dist = Math.sqrt(distSq);
            if (dist < captureRadius) {
              ray.captured = true;
              ray.head.visible = false;
              break;
            }
            // General-relativistic enhanced 1/r^2 + 1/r^3 deflection toward origin
            const accelMag = (gravityStrength / Math.max(1.4, distSq)) * (1 + 2.2 / Math.max(1.2, dist));
            ray.vel.addScaledVector(ray.pos, (-accelMag / dist) * h);
            ray.vel.setLength(11.5); // speed of light c stays constant!
            ray.pos.addScaledVector(ray.vel, h);
          }
          ray.head.position.copy(ray.pos);
          ray.pts.push(ray.pos.clone());
          ray.line.geometry.dispose();
          ray.line.geometry = new THREE.BufferGeometry().setFromPoints(ray.pts);
        }

        // Fade trails out gently near end of lifetime
        const fade = ray.age > 2.8 ? 1 - (ray.age - 2.8) / (ray.maxAge - 2.8) : 1;
        (ray.line.material as THREE.LineBasicMaterial).opacity = Math.max(0, fade * 0.92);
      }

      // 6. Animate Companion Tidal Disruption Stream Spiraling into Accretion Disk
      for (let i = tidalChunks.length - 1; i >= 0; i--) {
        const c = tidalChunks[i];
        c.r -= dt * (2.6 + 6.5 / Math.max(1.8, c.r));
        c.angle += dt * (c.speed + 4.2 / Math.max(1.5, c.r));
        c.y *= 1 - dt * 1.4;
        if (c.r <= 1.7) {
          scene.remove(c.mesh);
          c.mesh.geometry.dispose();
          (c.mesh.material as THREE.Material).dispose();
          tidalChunks.splice(i, 1);
          continue;
        }
        c.mesh.position.set(Math.cos(c.angle) * c.r, c.y, Math.sin(c.angle) * c.r);
        // Spaghettification stretch along velocity tangent as it nears the Event Horizon!
        const stretch = 1 + Math.max(0, (5.5 - c.r) * 0.85);
        c.mesh.scale.set(1, 0.75, stretch);
        c.mesh.lookAt(
          Math.cos(c.angle + 0.15) * c.r,
          c.y,
          Math.sin(c.angle + 0.15) * c.r,
        );
      }

      controls.update();
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      renderer.dispose();
      starTex.dispose();
      starCoronaTex.dispose();
      particleTex.dispose();
      diskTex.dispose();
      photonTex.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className="scene-canvas-wrap" aria-label={sceneAria} />;
}
