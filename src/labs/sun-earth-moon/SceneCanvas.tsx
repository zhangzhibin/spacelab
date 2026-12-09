import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  AXIAL_TILT_DEG,
  SCENE_EARTH_ORBIT_RADIUS,
  SCENE_EARTH_RADIUS,
  SCENE_MOON_ORBIT_RADIUS,
  SCENE_MOON_RADIUS,
  SCENE_SUN_RADIUS,
  type SunEarthMoonState,
} from '../../core/astro-sim';
import {
  createEarthTexture,
  createGlowTexture,
  createMoonTexture,
  createSunTexture,
} from './textures';

export type CameraMode = 'overview' | 'earth' | 'north' | 'side';

export interface SceneLabels {
  vernal: string;
  summer: string;
  autumnal: string;
  winter: string;
}

interface SceneCanvasProps {
  state: SunEarthMoonState;
  cameraMode: CameraMode;
  cameraResetNonce: number;
  showOrbits: boolean;
  showAxis: boolean;
  showTides: boolean;
  showShadows: boolean;
  useRealInclination: boolean;
  axialTiltEnabled: boolean;
  sceneLabels: SceneLabels;
  sceneAria: string;
}

const DEG2RAD = Math.PI / 180;

function makeCircleLine(radius: number, segments: number, color: number, opacity: number): THREE.LineLoop {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, -Math.sin(a) * radius));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  return new THREE.LineLoop(geo, mat);
}

function paintLabelTexture(text: string, color = '#dbeafe'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 64;
  const g = canvas.getContext('2d')!;
  g.font = '600 24px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = 'rgba(7, 13, 28, 0.74)';
  g.beginPath();
  g.roundRect(14, 12, 292, 40, 20);
  g.fill();
  g.strokeStyle = 'rgba(126, 188, 255, 0.42)';
  g.lineWidth = 2;
  g.stroke();
  g.fillStyle = color;
  g.fillText(text, 160, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTextSprite(text: string, color = '#dbeafe'): THREE.Sprite {
  const tex = paintLabelTexture(text, color);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(4.4, 0.88, 1);
  return sprite;
}

export function SceneCanvas(props: SceneCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const latestPropsRef = useRef(props);
  latestPropsRef.current = props;

  const cameraModeRef = useRef<CameraMode>(props.cameraMode);
  const cameraResetNeededRef = useRef(true);
  const seasonSpritesRef = useRef<Array<{ key: keyof SceneLabels; color: string; sprite: THREE.Sprite }>>([]);

  useEffect(() => {
    cameraModeRef.current = props.cameraMode;
    cameraResetNeededRef.current = true;
  }, [props.cameraMode, props.cameraResetNonce]);

  // Update 3D seasonal sprite textures live whenever language switches
  useEffect(() => {
    for (const item of seasonSpritesRef.current) {
      const mat = item.sprite.material as THREE.SpriteMaterial;
      const oldMap = mat.map;
      mat.map = paintLabelTexture(props.sceneLabels[item.key], item.color);
      mat.needsUpdate = true;
      oldMap?.dispose();
    }
  }, [props.sceneLabels]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040712');

    const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 400);
    camera.position.set(0, 24, 38);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4.2;
    controls.maxDistance = 85;

    // 1. Deep-space starfield
    const starCount = 2200;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 95 + Math.random() * 140;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const tint = Math.random();
      if (tint < 0.25) {
        starCol[i * 3] = 0.72; starCol[i * 3 + 1] = 0.85; starCol[i * 3 + 2] = 1.0;
      } else if (tint < 0.45) {
        starCol[i * 3] = 1.0; starCol[i * 3 + 1] = 0.91; starCol[i * 3 + 2] = 0.76;
      } else {
        starCol[i * 3] = 0.92; starCol[i * 3 + 1] = 0.95; starCol[i * 3 + 2] = 1.0;
      }
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    const starPoints = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ size: 0.48, vertexColors: true, transparent: true, opacity: 0.88 }),
    );
    scene.add(starPoints);

    // 2. Lights: Powerful central Sun point light + subtle space fill so night hemisphere stays legible
    const sunLight = new THREE.PointLight('#fff4df', 3.8, 160, 0.2);
    sunLight.position.set(0, 0, 0);
    scene.add(sunLight);

    const ambient = new THREE.AmbientLight('#3d5890', 0.62);
    scene.add(ambient);

    // 3. Sun mesh + luminous corona sprite
    const sunTex = createSunTexture();
    const sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(SCENE_SUN_RADIUS, 48, 36),
      new THREE.MeshBasicMaterial({ map: sunTex }),
    );
    scene.add(sunMesh);

    const glowTex = createGlowTexture('rgba(255, 245, 195, 0.95)', 'rgba(255, 175, 55, 0.55)');
    const sunCorona = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    sunCorona.scale.set(SCENE_SUN_RADIUS * 5.2, SCENE_SUN_RADIUS * 5.2, 1);
    scene.add(sunCorona);

    // 4. Earth Orbit Ring + 4 Seasonal Solar Term Markers (text sprites shown only in overview/north views)
    const orbitGroup = new THREE.Group();
    const seasonSpritesGroup = new THREE.Group();
    const earthOrbitRing = makeCircleLine(SCENE_EARTH_ORBIT_RADIUS, 160, 0x4895ef, 0.34);
    orbitGroup.add(earthOrbitRing);

    const seasonMarks: Array<[number, keyof SceneLabels, string]> = [
      [0, 'vernal', '#86efac'],
      [Math.PI * 0.5, 'summer', '#fde047'],
      [Math.PI, 'autumnal', '#fdba74'],
      [Math.PI * 1.5, 'winter', '#93c5fd'],
    ];
    seasonSpritesRef.current = [];
    for (const [ang, key, color] of seasonMarks) {
      const mx = Math.cos(ang) * (SCENE_EARTH_ORBIT_RADIUS + 2.8);
      const mz = -Math.sin(ang) * (SCENE_EARTH_ORBIT_RADIUS + 2.8);
      const sp = makeTextSprite(latestPropsRef.current.sceneLabels[key], color);
      sp.position.set(mx, 1.0, mz);
      seasonSpritesGroup.add(sp);
      seasonSpritesRef.current.push({ key, color, sprite: sp });

      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 12, 12),
        new THREE.MeshBasicMaterial({ color }),
      );
      dot.position.set(Math.cos(ang) * SCENE_EARTH_ORBIT_RADIUS, 0, -Math.sin(ang) * SCENE_EARTH_ORBIT_RADIUS);
      orbitGroup.add(dot);
    }
    orbitGroup.add(seasonSpritesGroup);
    scene.add(orbitGroup);

    // 5. Earth System Group (tracks earthPos)
    const earthSystem = new THREE.Group();
    scene.add(earthSystem);

    // Earth axial tilt container (tilted +23.44 deg around X so North Pole leans toward +Z)
    const earthTiltGroup = new THREE.Group();
    earthSystem.add(earthTiltGroup);

    const earthTex = createEarthTexture();
    const earthMesh = new THREE.Mesh(
      new THREE.SphereGeometry(SCENE_EARTH_RADIUS, 48, 36),
      new THREE.MeshStandardMaterial({
        map: earthTex,
        roughness: 0.72,
        metalness: 0.06,
      }),
    );
    earthTiltGroup.add(earthMesh);

    // Earth atmospheric blue halo
    const atmoMesh = new THREE.Mesh(
      new THREE.SphereGeometry(SCENE_EARTH_RADIUS * 1.055, 36, 28),
      new THREE.MeshBasicMaterial({
        color: '#4db8ff',
        transparent: true,
        opacity: 0.14,
        side: THREE.BackSide,
      }),
    );
    earthTiltGroup.add(atmoMesh);

    // Earth rotational axis rod + N/S pole markers + Equatorial ring
    const axisGroup = new THREE.Group();
    const axisPts = [
      new THREE.Vector3(0, -SCENE_EARTH_RADIUS * 1.65, 0),
      new THREE.Vector3(0, SCENE_EARTH_RADIUS * 1.75, 0),
    ];
    const axisLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(axisPts),
      new THREE.LineBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.85 }),
    );
    axisGroup.add(axisLine);

    const northTip = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.34, 12),
      new THREE.MeshBasicMaterial({ color: '#fde047' }),
    );
    northTip.position.set(0, SCENE_EARTH_RADIUS * 1.82, 0);
    axisGroup.add(northTip);

    const eqRing = makeCircleLine(SCENE_EARTH_RADIUS * 1.08, 72, 0xfde047, 0.42);
    axisGroup.add(eqRing);
    earthTiltGroup.add(axisGroup);

    // Ocean Tidal Bulge Ellipsoid (aligned toward Moon in earthSystem)
    const tideMesh = new THREE.Mesh(
      new THREE.SphereGeometry(SCENE_EARTH_RADIUS * 1.04, 36, 28),
      new THREE.MeshPhysicalMaterial({
        color: '#38bdf8',
        emissive: '#0c4a6e',
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.34,
        roughness: 0.25,
        depthWrite: false,
      }),
    );
    earthSystem.add(tideMesh);

    // Solar-Eclipse Umbra Dark Spot on Earth's Sunlit Side (visible during solar eclipse!)
    const solarSpot = new THREE.Mesh(
      new THREE.CircleGeometry(0.36, 28),
      new THREE.MeshBasicMaterial({
        color: '#05070e',
        transparent: true,
        opacity: 0.86,
        depthWrite: false,
      }),
    );
    earthSystem.add(solarSpot);

    // Earth's Conical Umbra Shadow (extends away from Sun, showing why lunar eclipses happen!)
    const earthShadowLen = SCENE_MOON_ORBIT_RADIUS * 1.48;
    const earthShadowGeo = new THREE.CylinderGeometry(
      SCENE_EARTH_RADIUS * 0.42,
      SCENE_EARTH_RADIUS * 0.98,
      earthShadowLen,
      36,
      1,
      true,
    );
    earthShadowGeo.translate(0, earthShadowLen / 2, 0);
    earthShadowGeo.rotateX(Math.PI / 2); // now extends along +Z
    const earthShadowCone = new THREE.Mesh(
      earthShadowGeo,
      new THREE.MeshBasicMaterial({
        color: '#1b1124',
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    earthSystem.add(earthShadowCone);

    // Moon Orbit Ring (white inclined orbit + ecliptic reference ring for contrast!)
    const moonOrbitVisual = makeCircleLine(SCENE_MOON_ORBIT_RADIUS, 96, 0xe2e8f0, 0.55);
    earthSystem.add(moonOrbitVisual);

    const moonEclipticRef = makeCircleLine(SCENE_MOON_ORBIT_RADIUS, 96, 0x64748b, 0.2);
    earthSystem.add(moonEclipticRef);

    // Line from Sun to Earth (subtle ray showing subsolar direction)
    const sunEarthLineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(SCENE_EARTH_ORBIT_RADIUS, 0, 0),
    ]);
    const sunEarthLine = new THREE.Line(
      sunEarthLineGeo,
      new THREE.LineBasicMaterial({ color: '#ffbb44', transparent: true, opacity: 0.25 }),
    );
    scene.add(sunEarthLine);

    // 6. Moon Mesh (with tidal locking + dynamic copper-red Blood Moon tint during total lunar eclipse!)
    const moonTex = createMoonTexture();
    const moonMat = new THREE.MeshStandardMaterial({
      map: moonTex,
      roughness: 0.92,
      metalness: 0.02,
      emissive: new THREE.Color('#000000'),
      emissiveIntensity: 0,
    });
    const moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(SCENE_MOON_RADIUS, 36, 28),
      moonMat,
    );
    earthSystem.add(moonMesh);

    // Moon's shadow cone extending away from Sun (visually strikes Earth during Solar Eclipse!)
    const moonShadowLen = SCENE_MOON_ORBIT_RADIUS * 1.12;
    const moonShadowGeo = new THREE.CylinderGeometry(0.06, SCENE_MOON_RADIUS * 0.95, moonShadowLen, 24, 1, true);
    moonShadowGeo.translate(0, moonShadowLen / 2, 0);
    moonShadowGeo.rotateX(Math.PI / 2);
    const moonShadowCone = new THREE.Mesh(
      moonShadowGeo,
      new THREE.MeshBasicMaterial({
        color: '#080b14',
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    earthSystem.add(moonShadowCone);

    // Reusable scratch vectors
    const prevEarthPos = new THREE.Vector3();
    const curEarthPos = new THREE.Vector3();
    const sunToEarthDir = new THREE.Vector3();
    const moonRelVec = new THREE.Vector3();
    const earthToSunDir = new THREE.Vector3();
    const desiredTarget = new THREE.Vector3();
    let initializedTarget = false;

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const p = latestPropsRef.current;
      const st = p.state;

      // Rotate sun plasma gently
      sunMesh.rotation.y += 0.0018;

      // Place Earth system
      curEarthPos.set(st.earthPos.x, st.earthPos.y, st.earthPos.z);
      earthSystem.position.copy(curEarthPos);

      // Update Sun-Earth ray
      const posAttr = sunEarthLineGeo.attributes.position as THREE.BufferAttribute;
      posAttr.setXYZ(1, st.earthPos.x, 0, st.earthPos.z);
      posAttr.needsUpdate = true;

      // Earth axial tilt (+23.44 deg around X so North Pole leans toward +Z) & daily spin
      earthTiltGroup.rotation.x = p.axialTiltEnabled ? AXIAL_TILT_DEG * DEG2RAD : 0;
      earthMesh.rotation.y = st.earthSpinRad;

      // Visibility toggles
      const modeNow = cameraModeRef.current;
      orbitGroup.visible = p.showOrbits;
      seasonSpritesGroup.visible = p.showOrbits && (modeNow === 'overview' || modeNow === 'north');
      moonOrbitVisual.visible = p.showOrbits;
      moonEclipticRef.visible = p.showOrbits && p.useRealInclination;
      sunEarthLine.visible = p.showOrbits;
      axisGroup.visible = p.showAxis;
      tideMesh.visible = p.showTides;

      // Moon orbital plane inclination (visual 13.5 deg when real 5.14 deg inclination is enabled, 0 when off)
      moonOrbitVisual.rotation.x = p.useRealInclination ? 13.5 * DEG2RAD : 0;

      // Moon position & synchronous tidal locking (near side faces Earth!)
      moonRelVec.set(st.moonRelPos.x, st.moonRelPos.y, st.moonRelPos.z);
      moonMesh.position.copy(moonRelVec);
      moonMesh.lookAt(curEarthPos);
      // Offset Y so texture u=0.5 (Maria near side) faces directly toward Earth
      moonMesh.rotateY(-Math.PI * 0.5);

      // Blood Moon copper-red glow during Total/Partial Lunar Eclipse!
      if (st.eclipse === 'lunar-total') {
        moonMat.color.set('#b8442a');
        moonMat.emissive.set('#9c2414');
        moonMat.emissiveIntensity = 0.65;
      } else if (st.eclipse === 'lunar-partial') {
        moonMat.color.set('#c49080');
        moonMat.emissive.set('#4a140c');
        moonMat.emissiveIntensity = 0.22;
      } else {
        moonMat.color.set('#ffffff');
        moonMat.emissive.set('#000000');
        moonMat.emissiveIntensity = 0;
      }

      // Ocean tidal bulge aligned along Earth-Moon axis, stretched by Spring/Neap strength
      if (p.showTides) {
        tideMesh.lookAt(st.moonWorldPos.x, st.moonWorldPos.y, st.moonWorldPos.z);
        const sLong = st.tideBulgeScale;
        const sLat = 1 / Math.sqrt(sLong);
        tideMesh.scale.set(sLat, sLat, sLong);
      }

      // Shadow cones (point away from Sun = along sunToEarthDir)
      sunToEarthDir.copy(curEarthPos).normalize();
      earthToSunDir.copy(sunToEarthDir).negate();

      const showUmbra = p.showShadows || st.eclipse !== 'none';
      earthShadowCone.visible = showUmbra;
      if (showUmbra) {
        earthShadowCone.position.set(0, 0, 0);
        earthShadowCone.lookAt(
          curEarthPos.x + sunToEarthDir.x * 10,
          curEarthPos.y + sunToEarthDir.y * 10,
          curEarthPos.z + sunToEarthDir.z * 10,
        );
      }

      const isSolarEclipse = st.eclipse === 'solar-total' || st.eclipse === 'solar-partial';
      moonShadowCone.visible = showUmbra && (isSolarEclipse || p.showShadows);
      if (moonShadowCone.visible) {
        moonShadowCone.position.copy(moonRelVec);
        moonShadowCone.lookAt(
          st.moonWorldPos.x + sunToEarthDir.x * 10,
          st.moonWorldPos.y + sunToEarthDir.y * 10,
          st.moonWorldPos.z + sunToEarthDir.z * 10,
        );
      }

      // Project dark umbra spot onto Earth's sunlit surface during Solar Eclipse
      solarSpot.visible = isSolarEclipse;
      if (isSolarEclipse) {
        const spotDist = SCENE_EARTH_RADIUS + 0.03;
        solarSpot.position.copy(earthToSunDir).multiplyScalar(spotDist);
        solarSpot.lookAt(
          curEarthPos.x + earthToSunDir.x * 6,
          curEarthPos.y + earthToSunDir.y * 6,
          curEarthPos.z + earthToSunDir.z * 6,
        );
        const scale = st.eclipse === 'solar-total' ? 1.0 : 0.6;
        solarSpot.scale.setScalar(scale);
      }

      // Camera mode handling (always frames Earth's sunlit side cleanly on preset/mode switch!)
      const mode = cameraModeRef.current;
      if (cameraResetNeededRef.current || !initializedTarget) {
        cameraResetNeededRef.current = false;
        initializedTarget = true;
        if (mode === 'overview') {
          controls.target.set(0, 0, 0);
          camera.position.set(0, 52, 74);
        } else if (mode === 'earth') {
          controls.target.copy(curEarthPos);
          // Sunlit 3/4 side view: clearly displays bright continents, day/night terminator, 23.44° tilt & full Moon orbit
          camera.position.set(
            curEarthPos.x + earthToSunDir.x * 9.5 + sunToEarthDir.z * 12.5,
            6.8,
            curEarthPos.z + earthToSunDir.z * 9.5 - sunToEarthDir.x * 12.5,
          );
        } else if (mode === 'north') {
          controls.target.set(0, 0, 0);
          camera.position.set(0, 72, 0.01);
        } else if (mode === 'side') {
          controls.target.copy(curEarthPos);
          // Ecliptic edge-on view perpendicular to Sun-Earth line to inspect 23.44° tilt & 5.14° lunar inclination!
          camera.position.set(
            curEarthPos.x + sunToEarthDir.z * 16.5,
            0.5,
            curEarthPos.z - sunToEarthDir.x * 16.5,
          );
        }
        prevEarthPos.copy(curEarthPos);
      } else if (mode === 'earth' || mode === 'side') {
        // Carry camera + target smoothly along with Earth's orbital motion while preserving user's manual orbit!
        desiredTarget.copy(curEarthPos).sub(prevEarthPos);
        camera.position.add(desiredTarget);
        controls.target.add(desiredTarget);
        prevEarthPos.copy(curEarthPos);
      } else {
        prevEarthPos.copy(curEarthPos);
      }

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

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
      sunTex.dispose();
      earthTex.dispose();
      moonTex.dispose();
      glowTex.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className="scene-canvas-wrap" aria-label={props.sceneAria} />;
}
