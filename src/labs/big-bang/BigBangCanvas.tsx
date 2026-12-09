import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { BigBangState } from '../../core/bigbang-sim';
import {
  createEarthTexture,
  createGlowTexture,
  createMoonTexture,
  createSunTexture,
} from '../sun-earth-moon/textures';
import {
  createCmbTexture,
  createLavaEarthTexture,
  createSoftParticleTexture,
} from './bigbang-textures';

interface BigBangCanvasProps {
  state: BigBangState;
  bangPulseNonce: number;
  supernovaNonce: number;
  cometNonce: number;
  sceneAria: string;
}

interface BurstEffect {
  mesh: THREE.Mesh;
  ring: THREE.Mesh;
  age: number;
  maxAge: number;
  origin: THREE.Vector3;
}

interface CometEffect {
  head: THREE.Mesh;
  tail: THREE.Mesh;
  splash: THREE.Mesh;
  start: THREE.Vector3;
  target: THREE.Vector3;
  age: number;
  flightTime: number;
}

const PARTICLE_COUNT = 4200;

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function BigBangCanvas({
  state,
  bangPulseNonce,
  supernovaNonce,
  cometNonce,
  sceneAria,
}: BigBangCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const pendingBangRef = useRef(0);
  const pendingSupernovaRef = useRef(0);
  const pendingCometRef = useRef(0);

  useEffect(() => {
    if (bangPulseNonce > 0) pendingBangRef.current += 1;
  }, [bangPulseNonce]);

  useEffect(() => {
    if (supernovaNonce > 0) pendingSupernovaRef.current += 1;
  }, [supernovaNonce]);

  useEffect(() => {
    if (cometNonce > 0) pendingCometRef.current += 1;
  }, [cometNonce]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040610');

    const camera = new THREE.PerspectiveCamera(44, container.clientWidth / container.clientHeight, 0.1, 350);
    camera.position.set(0, 7.5, 22);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 6;
    controls.maxDistance = 60;

    // Lights
    const sunDirLight = new THREE.PointLight('#fff4dc', 3.4, 120, 0.15);
    sunDirLight.position.set(22, 8, 16);
    scene.add(sunDirLight);

    const ambient = new THREE.AmbientLight('#364d80', 0.65);
    scene.add(ambient);

    const rnd = seededRand(13800);

    // 1. Deep background distant starfield
    const bgCount = 1400;
    const bgPos = new Float32Array(bgCount * 3);
    for (let i = 0; i < bgCount; i++) {
      const r = 75 + rnd() * 110;
      const th = rnd() * Math.PI * 2;
      const ph = Math.acos(2 * rnd() - 1);
      bgPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      bgPos[i * 3 + 1] = r * Math.cos(ph);
      bgPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    const bgGeo = new THREE.BufferGeometry();
    bgGeo.setAttribute('position', new THREE.BufferAttribute(bgPos, 3));
    const bgStars = new THREE.Points(
      bgGeo,
      new THREE.PointsMaterial({ color: '#c8dcff', size: 0.35, transparent: true, opacity: 0.45 }),
    );
    scene.add(bgStars);

    // 2. 4,200 Morphing Cosmic Particles (Singularity -> Plasma -> Cosmic Web -> Proto-Disk -> Debris Ring)
    const particleTex = createSoftParticleTexture();
    const curPos = new Float32Array(PARTICLE_COUNT * 3);
    const curCol = new Float32Array(PARTICLE_COUNT * 3);

    // Pre-computed canonical positions for smooth zero-allocation morphing
    const shellDir = new Float32Array(PARTICLE_COUNT * 3);
    const shellRad = new Float32Array(PARTICLE_COUNT);
    const webPos = new Float32Array(PARTICLE_COUNT * 3);
    const diskRad = new Float32Array(PARTICLE_COUNT);
    const diskAng = new Float32Array(PARTICLE_COUNT);
    const diskHeight = new Float32Array(PARTICLE_COUNT);
    const seedVal = new Float32Array(PARTICLE_COUNT);

    // Build 14 cosmic-web filament hubs so Epoch 4–5 reads as authentic luminous galactic filaments
    const hubs: Array<[number, number, number]> = [];
    for (let h = 0; h < 14; h++) {
      const r = 4.5 + rnd() * 11;
      const th = rnd() * Math.PI * 2;
      const ph = Math.acos(2 * rnd() - 1);
      hubs.push([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) * 0.72, r * Math.sin(ph) * Math.sin(th)]);
    }

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      seedVal[i] = rnd();

      // Spherical inflation direction & shell radius
      const th = rnd() * Math.PI * 2;
      const ph = Math.acos(2 * rnd() - 1);
      shellDir[i * 3] = Math.sin(ph) * Math.cos(th);
      shellDir[i * 3 + 1] = Math.cos(ph);
      shellDir[i * 3 + 2] = Math.sin(ph) * Math.sin(th);
      shellRad[i] = 2.5 + Math.pow(rnd(), 0.55) * 14.5;

      // Cosmic web filament coordinate (interpolated between two hubs + soft scatter)
      const hA = hubs[i % hubs.length];
      const hB = hubs[(i * 7 + 3) % hubs.length];
      const u = rnd();
      const spread = 0.65 + rnd() * 1.45;
      webPos[i * 3] = hA[0] + (hB[0] - hA[0]) * u + (rnd() - 0.5) * spread;
      webPos[i * 3 + 1] = hA[1] + (hB[1] - hA[1]) * u + (rnd() - 0.5) * spread;
      webPos[i * 3 + 2] = hA[2] + (hB[2] - hA[2]) * u + (rnd() - 0.5) * spread;

      // Protoplanetary accretion disk polar coordinates
      diskRad[i] = 2.6 + Math.pow(rnd(), 0.72) * 12.2;
      diskAng[i] = rnd() * Math.PI * 2;
      diskHeight[i] = (rnd() - 0.5) * (0.28 + (diskRad[i] / 14) * 1.15);
    }

    const morphGeo = new THREE.BufferGeometry();
    morphGeo.setAttribute('position', new THREE.BufferAttribute(curPos, 3));
    morphGeo.setAttribute('color', new THREE.BufferAttribute(curCol, 3));
    const morphMat = new THREE.PointsMaterial({
      size: 0.44,
      map: particleTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const morphPoints = new THREE.Points(morphGeo, morphMat);
    scene.add(morphPoints);

    // 3. Central Singularity Core + Expanding Inflation Shockwave Ring
    const glowTex = createGlowTexture('rgba(255, 250, 255, 1)', 'rgba(216, 118, 255, 0.7)');
    const singularityCore = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    scene.add(singularityCore);

    const shockRing = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.07, 16, 80),
      new THREE.MeshBasicMaterial({
        color: '#f0abfc',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    shockRing.rotation.x = Math.PI * 0.45;
    scene.add(shockRing);

    // 4. Cosmic Microwave Background (CMB) Mottled Sphere (Epoch 3)
    const cmbTex = createCmbTexture();
    const cmbMat = new THREE.MeshBasicMaterial({
      map: cmbTex,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const cmbSphere = new THREE.Mesh(new THREE.SphereGeometry(9.5, 48, 36), cmbMat);
    scene.add(cmbSphere);

    // 5. Protosun + Solar Corona (Epoch 6 center -> moves sunward in Epochs 7-8)
    const sunTex = createSunTexture();
    const sunMat = new THREE.MeshBasicMaterial({ map: sunTex, transparent: true, opacity: 0 });
    const protoSun = new THREE.Mesh(new THREE.SphereGeometry(1.9, 40, 32), sunMat);
    scene.add(protoSun);

    const sunGlowTex = createGlowTexture('rgba(255, 244, 192, 0.95)', 'rgba(255, 162, 42, 0.55)');
    const protoSunCorona = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: sunGlowTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    protoSunCorona.scale.set(9.5, 9.5, 1);
    protoSun.add(protoSunCorona);

    // 6. Proto-Earth (Lava) -> Cooled Blue Earth (Epochs 7-8) + Atmosphere + Theia / Newborn Moon
    const planetGroup = new THREE.Group();
    scene.add(planetGroup);

    const lavaTex = createLavaEarthTexture();
    const lavaMat = new THREE.MeshStandardMaterial({
      map: lavaTex,
      emissiveMap: lavaTex,
      emissive: new THREE.Color('#ff6a18'),
      emissiveIntensity: 1.25,
      roughness: 0.78,
      transparent: true,
      opacity: 0,
    });
    const lavaEarth = new THREE.Mesh(new THREE.SphereGeometry(2.65, 48, 36), lavaMat);
    planetGroup.add(lavaEarth);

    const earthTex = createEarthTexture();
    const blueEarthMat = new THREE.MeshStandardMaterial({
      map: earthTex,
      roughness: 0.68,
      metalness: 0.06,
      transparent: true,
      opacity: 0,
    });
    const blueEarth = new THREE.Mesh(new THREE.SphereGeometry(2.67, 48, 36), blueEarthMat);
    blueEarth.rotation.x = 23.44 * (Math.PI / 180);
    planetGroup.add(blueEarth);

    const earthAtmoMat = new THREE.MeshBasicMaterial({
      color: '#4dc4ff',
      transparent: true,
      opacity: 0,
      side: THREE.BackSide,
      depthWrite: false,
    });
    const earthAtmo = new THREE.Mesh(new THREE.SphereGeometry(2.9, 40, 32), earthAtmoMat);
    planetGroup.add(earthAtmo);

    // Theia (Mars-sized impactor) / Newborn Moon orbiting Earth
    const moonTex = createMoonTexture();
    const moonMat = new THREE.MeshStandardMaterial({
      map: moonTex,
      roughness: 0.88,
      emissive: new THREE.Color('#ff5518'),
      emissiveIntensity: 0,
      transparent: true,
      opacity: 0,
    });
    const newbornMoon = new THREE.Mesh(new THREE.SphereGeometry(0.74, 32, 24), moonMat);
    planetGroup.add(newbornMoon);

    // Dynamic Supernova Burst & Icy Comet Pools
    const bursts: BurstEffect[] = [];
    const comets: CometEffect[] = [];

    function spawnSupernova(origin?: THREE.Vector3) {
      const pos =
        origin ??
        new THREE.Vector3(
          (Math.random() - 0.5) * 11,
          (Math.random() - 0.5) * 6,
          (Math.random() - 0.5) * 9,
        );
      const hueColor = ['#f43f5e', '#38bdf8', '#f59e0b', '#c084fc'][Math.floor(Math.random() * 4)];
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.6, 28, 20),
        new THREE.MeshBasicMaterial({
          color: hueColor,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      mesh.position.copy(pos);
      scene.add(mesh);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.9, 0.08, 12, 48),
        new THREE.MeshBasicMaterial({
          color: '#fff3c4',
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      ring.position.copy(pos);
      ring.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
      scene.add(ring);

      bursts.push({ mesh, ring, age: 0, maxAge: 2.2, origin: pos });
    }

    function spawnIcyCometSalvo() {
      for (let k = 0; k < 4; k++) {
        const angle = Math.random() * Math.PI * 2;
        const elev = (Math.random() - 0.5) * 1.1;
        const start = new THREE.Vector3(
          Math.cos(angle) * Math.cos(elev) * 15,
          Math.sin(elev) * 12,
          Math.sin(angle) * Math.cos(elev) * 15,
        );
        const target = start.clone().normalize().multiplyScalar(2.68);

        const head = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 12, 10),
          new THREE.MeshBasicMaterial({ color: '#e0f7ff' }),
        );
        head.position.copy(start);
        scene.add(head);

        const tailGeo = new THREE.ConeGeometry(0.16, 2.6, 10, 1, true);
        tailGeo.translate(0, 1.3, 0);
        tailGeo.rotateX(Math.PI / 2);
        const tail = new THREE.Mesh(
          tailGeo,
          new THREE.MeshBasicMaterial({
            color: '#38bdf8',
            transparent: true,
            opacity: 0.72,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        );
        scene.add(tail);

        const splash = new THREE.Mesh(
          new THREE.RingGeometry(0.12, 0.28, 24),
          new THREE.MeshBasicMaterial({
            color: '#7dd3fc',
            transparent: true,
            opacity: 0,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        );
        splash.position.copy(target);
        splash.lookAt(target.clone().multiplyScalar(2));
        scene.add(splash);

        comets.push({ head, tail, splash, start, target, age: -k * 0.22, flightTime: 1.05 + k * 0.12 });
      }
    }

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let bangFlash = 0;
    let autoSupernovaTimer = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const st = stateRef.current;

      // Consume interactive triggers
      if (pendingBangRef.current > 0) {
        pendingBangRef.current = 0;
        bangFlash = 1.0;
        spawnSupernova(new THREE.Vector3(0, 0, 0));
      }
      if (pendingSupernovaRef.current > 0) {
        pendingSupernovaRef.current = 0;
        spawnSupernova();
        spawnSupernova();
      }
      if (pendingCometRef.current > 0) {
        pendingCometRef.current = 0;
        spawnIcyCometSalvo();
      }
      if (bangFlash > 0) bangFlash = Math.max(0, bangFlash - dt * 0.85);

      // Periodic ambient supernovae during Epoch 5 (Supernovae)
      if (st.wSupernova > 0.45) {
        autoSupernovaTimer += dt;
        if (autoSupernovaTimer > 1.7) {
          autoSupernovaTimer = 0;
          spawnSupernova();
        }
      }

      // 1. Update 4,200 Morphing Cosmic Particles
      const pAttr = morphGeo.attributes.position as THREE.BufferAttribute;
      const cAttr = morphGeo.attributes.color as THREE.BufferAttribute;

      const wSing = st.wSingularity;
      const wWeb = Math.max(st.wCosmicWeb, st.wSupernova);
      const wDisk = st.wProtoDisk;
      const wPlanet = Math.max(st.wProtoEarth, st.wBlueEarth);
      const radExpand = 0.25 + st.progress * 1.9 + bangFlash * 0.45;

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const i3 = i * 3;
        const sv = seedVal[i];

        // Mode A: Expanding inflationary fireball / plasma cloud
        const rA = shellRad[i] * Math.min(1.18, radExpand) * (1 - wSing * 0.88);
        const swirl = elapsed * (0.28 + (1 - sv) * 0.25);
        const sx0 = shellDir[i3] * rA;
        const sy0 = shellDir[i3 + 1] * rA;
        const sz0 = shellDir[i3 + 2] * rA;
        const cosS = Math.cos(swirl * 0.35);
        const sinS = Math.sin(swirl * 0.35);
        let x = sx0 * cosS - sz0 * sinS;
        let y = sy0;
        let z = sx0 * sinS + sz0 * cosS;

        // Blend -> Mode B: Cosmic Web Filaments (Epochs 4-5)
        if (wWeb > 0.001) {
          const rotW = elapsed * 0.06;
          const wx = webPos[i3] * Math.cos(rotW) - webPos[i3 + 2] * Math.sin(rotW);
          const wy = webPos[i3 + 1];
          const wz = webPos[i3] * Math.sin(rotW) + webPos[i3 + 2] * Math.cos(rotW);
          x += (wx - x) * wWeb;
          y += (wy - y) * wWeb;
          z += (wz - z) * wWeb;
        }

        // Blend -> Mode C: Spinning Protoplanetary Accretion Disk (Epoch 6)
        if (wDisk > 0.001) {
          const r = diskRad[i];
          const omega = 1.65 / Math.pow(r, 0.75); // Keplerian inner-faster orbit!
          const ang = diskAng[i] + elapsed * omega;
          const dx = Math.cos(ang) * r;
          const dy = diskHeight[i];
          const dz = Math.sin(ang) * r;
          x += (dx - x) * wDisk;
          y += (dy - y) * wDisk;
          z += (dz - z) * wDisk;
        }

        // Blend -> Mode D: Earth-Moon Debris Ring & Ambient Stardust (Epochs 7-8)
        if (wPlanet > 0.001) {
          const isRing = i % 3 === 0;
          const r = isRing ? 4.4 + sv * 3.8 : 9.5 + sv * 14;
          const ang = diskAng[i] + elapsed * (isRing ? 0.52 : 0.05);
          const px = Math.cos(ang) * r;
          const py = isRing ? (sv - 0.5) * (1.2 - st.wBlueEarth * 0.85) : shellDir[i3 + 1] * r * 0.65;
          const pz = Math.sin(ang) * r;
          x += (px - x) * wPlanet;
          y += (py - y) * wPlanet;
          z += (pz - z) * wPlanet;
        }

        curPos[i3] = x;
        curPos[i3 + 1] = y;
        curPos[i3 + 2] = z;

        // Per-particle cosmic color shift across epochs
        let rC = 0.95;
        let gC = 0.88;
        let bC = 1.0;

        if (st.progress < 0.14) {
          // Blinding violet-white quantum inflation
          rC = 0.95;
          gC = 0.65 + sv * 0.35;
          bC = 1.0;
        } else if (st.progress < 0.28) {
          // Quark plasma & nucleosynthesis (fiery orange-magenta-gold)
          rC = 1.0;
          gC = 0.42 + sv * 0.48;
          bC = 0.25 + (sv > 0.72 ? 0.6 : 0.05);
        } else if (st.progress < 0.4) {
          // CMB clearing (amber to teal-blue)
          rC = 0.95 - sv * 0.5;
          gC = 0.75 + sv * 0.15;
          bC = 0.35 + sv * 0.6;
        } else if (st.progress < 0.63) {
          // First stars (blue-white) + supernova heavy element hues (crimson/cyan/gold)
          if (st.wSupernova > 0.25 && sv > 0.65) {
            rC = sv > 0.82 ? 1.0 : 0.3;
            gC = sv > 0.82 ? 0.35 : 0.88;
            bC = sv > 0.82 ? 0.5 : 1.0;
          } else {
            rC = 0.62 + sv * 0.35;
            gC = 0.8 + sv * 0.2;
            bC = 1.0;
          }
        } else if (st.progress < 0.82) {
          // Solar protoplanetary disk (hot gold inside -> icy blue-white outside)
          const inner = 1 - Math.min(1, (diskRad[i] - 2.6) / 11);
          rC = 0.45 + inner * 0.55;
          gC = 0.68 + inner * 0.22;
          bC = 1.0 - inner * 0.65;
        } else {
          // Proto-Earth molten debris -> cool starlight & icy blue ring
          const cool = st.wBlueEarth;
          rC = 0.95 * (1 - cool) + 0.68 * cool;
          gC = 0.52 * (1 - cool) + 0.85 * cool;
          bC = 0.25 * (1 - cool) + 1.0 * cool;
        }

        curCol[i3] = rC;
        curCol[i3 + 1] = gC;
        curCol[i3 + 2] = bC;
      }
      pAttr.needsUpdate = true;
      cAttr.needsUpdate = true;

      // 2. Singularity Core & Inflation Shock Ring
      const coreVis = Math.max(wSing, bangFlash);
      singularityCore.visible = coreVis > 0.02;
      const coreScale = 2.4 + (1 - wSing) * 6.5 + Math.sin(elapsed * 8) * 0.35 + bangFlash * 7;
      singularityCore.scale.set(coreScale, coreScale, 1);
      (singularityCore.material as THREE.SpriteMaterial).opacity = Math.min(1, coreVis * 1.15);

      const shockVis = Math.max(st.wPlasma * 0.85, bangFlash);
      shockRing.visible = shockVis > 0.02;
      const sRad = 1.4 + (st.progress * 42) + (1 - bangFlash) * 3;
      shockRing.scale.setScalar(Math.min(14, sRad));
      (shockRing.material as THREE.MeshBasicMaterial).opacity = shockVis * 0.55;

      // 3. CMB Shell (Epoch 3)
      cmbSphere.visible = st.wCmbShell > 0.02;
      cmbMat.opacity = st.wCmbShell * 0.62;
      cmbSphere.rotation.y = elapsed * 0.09;
      cmbSphere.scale.setScalar(0.85 + st.epochLocalT * 0.35);

      // 4. Protosun (centered in Epoch 6 protoplanetary disk, slides sunward in Epochs 7-8!)
      const sunVis = Math.max(st.wProtoDisk, st.wProtoEarth * 0.85, st.wBlueEarth * 0.85);
      protoSun.visible = sunVis > 0.02;
      sunMat.opacity = sunVis;
      (protoSunCorona.material as THREE.SpriteMaterial).opacity = sunVis * 0.92;
      protoSun.rotation.y = elapsed * 0.22;

      const shiftSun = Math.max(st.wProtoEarth, st.wBlueEarth);
      protoSun.position.set(shiftSun * 17, shiftSun * 4.5, shiftSun * 11);
      const sunScale = 1.0 - shiftSun * 0.25;
      protoSun.scale.setScalar(sunScale);

      // 5. Molten Proto-Earth -> Cooled Blue Earth + Theia / Newborn Moon (Epochs 7-8)
      const earthVis = Math.max(st.wProtoEarth, st.wBlueEarth);
      planetGroup.visible = earthVis > 0.02;

      const growth = Math.min(1, earthVis * 1.15);
      lavaEarth.visible = st.wProtoEarth > 0.02;
      lavaMat.opacity = st.wProtoEarth;
      lavaEarth.scale.setScalar(growth);
      lavaEarth.rotation.y = elapsed * 0.28;

      blueEarth.visible = st.wBlueEarth > 0.02;
      blueEarthMat.opacity = st.wBlueEarth;
      blueEarth.scale.setScalar(growth);
      blueEarth.rotation.y = elapsed * 0.24;

      earthAtmo.visible = st.wBlueEarth > 0.08;
      earthAtmoMat.opacity = st.wBlueEarth * 0.26;
      earthAtmo.scale.setScalar(growth);

      // Theia swings close during Epoch 7 impact -> settles into steady Moon orbit in Epoch 8
      newbornMoon.visible = earthVis > 0.08;
      moonMat.opacity = Math.min(1, earthVis * 1.2);
      moonMat.emissiveIntensity = st.wProtoEarth * 0.45;
      const moonOrbitR = 4.6 + st.wBlueEarth * 2.2;
      const moonAng = elapsed * 0.55;
      newbornMoon.position.set(
        Math.cos(moonAng) * moonOrbitR,
        Math.sin(moonAng) * 0.85,
        Math.sin(moonAng) * moonOrbitR,
      );
      newbornMoon.lookAt(0, 0, 0);

      // 6. Animate Supernova Burst Effects
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.age += dt;
        const u = b.age / b.maxAge;
        if (u >= 1) {
          scene.remove(b.mesh);
          scene.remove(b.ring);
          b.mesh.geometry.dispose();
          (b.mesh.material as THREE.Material).dispose();
          b.ring.geometry.dispose();
          (b.ring.material as THREE.Material).dispose();
          bursts.splice(i, 1);
          continue;
        }
        const ease = 1 - Math.pow(1 - u, 3);
        b.mesh.scale.setScalar(1 + ease * 8.5);
        (b.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - u) * 0.65;
        b.ring.scale.setScalar(1 + ease * 11.5);
        (b.ring.material as THREE.MeshBasicMaterial).opacity = (1 - u) * 0.85;
      }

      // 7. Animate Icy Comets Streaking onto Earth
      for (let i = comets.length - 1; i >= 0; i--) {
        const c = comets[i];
        c.age += dt;
        if (c.age < 0) {
          c.head.visible = false;
          c.tail.visible = false;
          continue;
        }
        if (c.age < c.flightTime) {
          const u = c.age / c.flightTime;
          c.head.visible = true;
          c.tail.visible = true;
          c.head.position.lerpVectors(c.start, c.target, u);
          c.tail.position.copy(c.head.position);
          c.tail.lookAt(c.start);
        } else {
          c.head.visible = false;
          c.tail.visible = false;
          const su = (c.age - c.flightTime) / 0.8;
          if (su >= 1) {
            scene.remove(c.head, c.tail, c.splash);
            c.head.geometry.dispose();
            (c.head.material as THREE.Material).dispose();
            c.tail.geometry.dispose();
            (c.tail.material as THREE.Material).dispose();
            c.splash.geometry.dispose();
            (c.splash.material as THREE.Material).dispose();
            comets.splice(i, 1);
            continue;
          }
          c.splash.scale.setScalar(1 + su * 5.2);
          (c.splash.material as THREE.MeshBasicMaterial).opacity = (1 - su) * 0.85;
        }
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
      particleTex.dispose();
      glowTex.dispose();
      cmbTex.dispose();
      sunTex.dispose();
      sunGlowTex.dispose();
      lavaTex.dispose();
      earthTex.dispose();
      moonTex.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className="scene-canvas-wrap" aria-label={sceneAria} />;
}
