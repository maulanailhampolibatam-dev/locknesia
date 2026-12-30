import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { buildSmartKeyRig } from '../three/buildKeyFob';
import { buildWatchRig } from '../three/buildWatch';
import { buildSafeRig } from '../three/buildSafe';

gsap.registerPlugin(ScrollTrigger);

export type InspectMode = 'scroll' | 'key' | 'watch' | 'safe';
export type SubActionState = boolean;

interface KeyFobCanvasProps {
  inspectMode: InspectMode;
  actionActive: SubActionState;
  onScrollStageChange?: (progress: number) => void;
  onPointerParallax?: (x: number, y: number) => void;
}

const isSoftwareGl = (() => {
  if (typeof document === 'undefined') return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
})();

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function KeyFobCanvas({
  inspectMode,
  actionActive,
  onScrollStageChange,
  onPointerParallax,
}: KeyFobCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const modeRef = useRef<InspectMode>(inspectMode);
  const actionRef = useRef<boolean>(actionActive);
  const onProgressRef = useRef(onScrollStageChange);
  const onParallaxRef = useRef(onPointerParallax);

  useEffect(() => {
    modeRef.current = inspectMode;
  }, [inspectMode]);

  useEffect(() => {
    actionRef.current = actionActive;
  }, [actionActive]);

  useEffect(() => {
    onProgressRef.current = onScrollStageChange;
  }, [onScrollStageChange]);

  useEffect(() => {
    onParallaxRef.current = onPointerParallax;
  }, [onPointerParallax]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const getSize = () => ({
      w: Math.max(1, mount.clientWidth || window.innerWidth),
      h: Math.max(1, mount.clientHeight || window.innerHeight),
    });

    const initial = getSize();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: true,
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // Transparent clear so giant editorial headline renders cleanly BEHIND the 3D objects
    renderer.setClearColor(0x000000, 0);
    renderer.setSize(initial.w, initial.h);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(36, initial.w / initial.h, 0.1, 100);
    camera.position.set(0, 0.25, 8.6);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const ambient = new THREE.AmbientLight(0x213270, 0.62);
    scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x060b2a, 1.25);
    hemi.position.set(0, 12, 0);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7e8, 2.85);
    keyLight.position.set(5.5, 6.8, 7.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 24;
    keyLight.shadow.camera.left = -5;
    keyLight.shadow.camera.right = 5;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const cobaltRim = new THREE.DirectionalLight(0x1d4ed8, 5.4);
    cobaltRim.position.set(-6.2, 2.8, -4.5);
    scene.add(cobaltRim);

    const cyanRim = new THREE.DirectionalLight(0x38bdf8, 3.0);
    cyanRim.position.set(6.2, -1.2, -3.5);
    scene.add(cyanRim);

    const movingAccent = new THREE.PointLight(0x38bdf8, 6.0, 20, 1.5);
    movingAccent.position.set(2.4, 2.0, 4.6);
    scene.add(movingAccent);

    const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    const keyRig = buildSmartKeyRig(maxAniso);
    const watchRig = buildWatchRig(maxAniso);
    const safeRig = buildSafeRig(maxAniso);

    scene.add(keyRig.root);
    scene.add(watchRig.root);
    scene.add(safeRig.root);
    scene.add(keyRig.floorGrid);
    scene.add(keyRig.particles);

    // Subtle matte studio floor grid & minimal ambient dust (no cyberpunk glow)
    (keyRig.floorGrid.material as THREE.LineBasicMaterial).opacity = 0.11;
    (keyRig.particles.material as THREE.PointsMaterial).opacity = 0.1;

    watchRig.root.visible = false;
    safeRig.root.visible = false;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // GSAP ScrollTrigger drives raw normalized hero progress smoothly
    const heroScroll = { rawRatio: 0, passed: false, lastReported: -1 };
    const trackEl = document.getElementById('beranda');

    let st: ScrollTrigger | null = null;
    if (trackEl) {
      st = ScrollTrigger.create({
        trigger: trackEl,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.45,
        onUpdate: (self) => {
          heroScroll.rawRatio = self.progress;
          heroScroll.passed = self.progress >= 1 && trackEl.getBoundingClientRect().bottom <= 40;
          if (Math.abs(self.progress - heroScroll.lastReported) > 0.004) {
            heroScroll.lastReported = self.progress;
            onProgressRef.current?.(self.progress);
          }
        },
      });
    }

    const onScrollFallback = () => {
      if (!trackEl) return;
      const rect = trackEl.getBoundingClientRect();
      heroScroll.passed = rect.bottom < -40;
    };
    window.addEventListener('scroll', onScrollFallback, { passive: true });

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointer.ty = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const resize = () => {
      const { w, h } = getSize();
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      st?.refresh();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    window.addEventListener('resize', resize);

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const lockedCyan = new THREE.Color(0x38bdf8);
    const unlockedEmerald = new THREE.Color(0x10b981);
    const tempLedColor = new THREE.Color();

    // Smooth damped simulation state
    const cur = {
      p: 0,
      camZ: 8.6,
      fov: 36,
      // Key state
      keyX: 0,
      keyY: 0.25,
      keyScale: 0.9,
      keyRotX: 0.12,
      keyRotY: -0.36,
      keyExplode: 0,
      // Watch state
      watchX: 5.5,
      watchY: 0.25,
      watchScale: 0.001,
      watchRotX: 0.08,
      watchRotY: 0.4,
      watchExplode: 0,
      // Safe state
      safeX: 5.5,
      safeY: 0.1,
      safeScale: 0.001,
      safeRotX: 0.08,
      safeRotY: -0.24,
      safeWheel: 0,
      safeDial: 0,
      safeBoltRetract: 0,
      safeDoorAngle: 0,
      safeUnlockMix: 0,
      safeLight: 0,
    };

    let lastTime = performance.now();
    let elapsed = 0;
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick(now: number) {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      if (!reducedMotion) elapsed += dt;

      if (heroScroll.passed && !isSoftwareGl) {
        frameId = requestAnimationFrame(tick);
        return;
      }

      pointer.x = THREE.MathUtils.damp(pointer.x, pointer.tx, 5.2, dt);
      pointer.y = THREE.MathUtils.damp(pointer.y, pointer.ty, 5.2, dt);
      onParallaxRef.current?.(pointer.x, pointer.y);

      const { w } = getSize();
      const isDesktop = w >= 1024;
      const isTablet = w >= 640 && w < 1024;
      const mode = modeRef.current;
      const act = actionRef.current;

      const baseScaleKey = isDesktop ? 0.9 : isTablet ? 0.72 : 0.58;
      const baseScaleWatch = isDesktop ? 0.86 : isTablet ? 0.68 : 0.52;
      const baseScaleSafe = isDesktop ? 0.86 : isTablet ? 0.7 : 0.58;
      const baseY = isDesktop ? 0.22 : isTablet ? 0.2 : 0.16;

      // Damped master progress for ultra-smooth wheel response
      cur.p = THREE.MathUtils.damp(cur.p, heroScroll.rawRatio, 6.2, dt);
      const p = cur.p;

      // Default targets (offscreen cleanly)
      let tKeyX = 0;
      let tKeyY = baseY;
      let tKeyScale = 0.001;
      let tKeyRotX = 0.12;
      let tKeyRotY = -0.35;
      let tKeyExplode = 0;

      let tWatchX = 5.5;
      let tWatchY = baseY;
      let tWatchScale = 0.001;
      let tWatchRotX = 0.08;
      let tWatchRotY = -0.18;
      let tWatchExplode = 0;

      let tSafeX = 5.5;
      let tSafeY = baseY - 0.14;
      let tSafeScale = 0.001;
      let tSafeRotX = 0.08;
      let tSafeRotY = -0.28;
      let tSafeWheel = 0;
      let tSafeDial = 0;
      let tSafeBolt = 0;
      let tSafeDoor = 0;
      let tSafeUnlock = 0;
      let tSafeLight = 0;

      let tCamZ = isDesktop ? 8.6 : isTablet ? 10.2 : 11.8;
      let tFov = 36;

      if (mode === 'scroll') {
        // Chapter 01: Smart Key (0.00 -> 0.35)
        const keyOut = smoothstep(0.24, 0.36, p);
        const keyExplodeIn = smoothstep(0.06, 0.18, p);
        const keyExplodeHold = 1 - smoothstep(0.24, 0.33, p);
        tKeyScale = baseScaleKey * (1 - keyOut);
        tKeyX = -keyOut * (isDesktop ? 5.2 : 3.8);
        tKeyY = baseY + keyExplodeIn * keyExplodeHold * 0.08;
        tKeyExplode = keyExplodeIn * keyExplodeHold;
        tKeyRotY = -0.36 + keyExplodeIn * -0.32 + keyOut * 1.1;
        tKeyRotX = 0.12 + keyExplodeIn * 0.06;

        // Chapter 02: Luxury Watch (0.28 -> 0.69)
        const watchIn = smoothstep(0.27, 0.39, p);
        const watchOut = smoothstep(0.58, 0.69, p);
        const watchVis = watchIn * (1 - watchOut);
        const watchExIn = smoothstep(0.41, 0.51, p);
        const watchExOut = 1 - smoothstep(0.56, 0.64, p);
        tWatchScale = baseScaleWatch * watchVis;
        tWatchX = (1 - watchIn) * (isDesktop ? 5.4 : 4.0) - watchOut * (isDesktop ? 5.4 : 4.0);
        tWatchY = baseY + (isDesktop ? 0 : 0.04);
        tWatchExplode = watchExIn * watchExOut;
        tWatchRotY = -0.28 + watchExIn * -0.4 + watchOut * 0.8;
        tWatchRotX = 0.16 + watchExIn * 0.08;

        // Chapter 03: Armored Safe Unlock & Open (0.61 -> 1.00)
        const safeIn = smoothstep(0.61, 0.72, p);
        const wheelTurn = smoothstep(0.72, 0.82, p);
        const boltRetract = smoothstep(0.78, 0.85, p);
        const doorSwing = smoothstep(0.81, 0.96, p);
        tSafeScale = baseScaleSafe * safeIn;
        tSafeX = (1 - safeIn) * (isDesktop ? 5.4 : 4.2) + doorSwing * (isDesktop ? 0.38 : 0.16);
        tSafeY = baseY - (isDesktop ? 0.14 : 0.08);
        tSafeRotY = -0.28 + doorSwing * 0.18;
        tSafeRotX = 0.08;
        tSafeWheel = wheelTurn * Math.PI * 1.35;
        tSafeDial = wheelTurn * Math.PI * 2.4;
        tSafeBolt = boltRetract;
        tSafeDoor = -doorSwing * 1.76; // Swing wide open outward on left hinge (-101 deg)
        tSafeUnlock = smoothstep(0.74, 0.81, p);
        tSafeLight = doorSwing * 6.8;

        // Real-lens optical breathing (subtle telephoto for watch, wide reveal for open vault!)
        const watchFocus = smoothstep(0.34, 0.48, p) * (1 - smoothstep(0.58, 0.67, p));
        const safeReveal = smoothstep(0.78, 0.96, p);
        tFov = 36 - watchFocus * 3.5 + safeReveal * 3.2;
        tCamZ =
          (isDesktop ? 8.6 : isTablet ? 10.2 : 11.8) +
          tKeyExplode * (isDesktop ? 0.9 : 1.2) -
          watchFocus * 0.45 +
          safeReveal * 0.55;
      } else if (mode === 'key') {
        tKeyScale = baseScaleKey * 1.04;
        tKeyX = 0;
        tKeyY = baseY + (act ? 0.1 : 0);
        tKeyExplode = act ? 1 : 0;
        tKeyRotY = act ? -0.62 : -0.32 + Math.sin(elapsed * 0.5) * 0.28;
        tKeyRotX = act ? 0.16 : 0.1;
        tCamZ = (isDesktop ? 8.2 : isTablet ? 9.8 : 11.4) + (act ? 0.9 : 0);
        tFov = act ? 35 : 36;
      } else if (mode === 'watch') {
        tWatchScale = baseScaleWatch * 1.08;
        tWatchX = 0;
        tWatchY = baseY + (isDesktop ? 0 : 0.04);
        tWatchExplode = act ? 1 : 0;
        tWatchRotY = act ? -0.62 : -0.24 + Math.sin(elapsed * 0.45) * 0.24;
        tWatchRotX = act ? 0.18 : 0.14;
        tCamZ = (isDesktop ? 8.1 : isTablet ? 9.6 : 11.4) + (act ? 0.65 : 0);
        tFov = act ? 33 : 35;
      } else if (mode === 'safe') {
        tSafeScale = baseScaleSafe * 1.02;
        tSafeX = act ? (isDesktop ? 0.36 : 0.14) : 0;
        tSafeY = baseY - (isDesktop ? 0.14 : 0.08);
        tSafeRotY = act ? -0.14 : -0.28 + Math.sin(elapsed * 0.4) * 0.1;
        tSafeRotX = 0.08;
        tSafeWheel = act ? Math.PI * 1.35 : 0;
        tSafeDial = act ? Math.PI * 2.4 : 0;
        tSafeBolt = act ? 1 : 0;
        tSafeDoor = act ? -1.78 : 0;
        tSafeUnlock = act ? 1 : 0;
        tSafeLight = act ? 7.2 : 0;
        tCamZ = (isDesktop ? 8.9 : isTablet ? 10.6 : 12.2) + (act ? 0.45 : 0);
        tFov = act ? 39 : 36;
      }

      // Smooth damped interpolation for every degree of freedom
      cur.camZ = THREE.MathUtils.damp(cur.camZ, tCamZ, 4.4, dt);
      cur.fov = THREE.MathUtils.damp(cur.fov, tFov, 4.4, dt);

      cur.keyX = THREE.MathUtils.damp(cur.keyX, tKeyX, 5.0, dt);
      cur.keyY = THREE.MathUtils.damp(cur.keyY, tKeyY, 5.0, dt);
      cur.keyScale = THREE.MathUtils.damp(cur.keyScale, tKeyScale, 5.2, dt);
      cur.keyRotX = THREE.MathUtils.damp(cur.keyRotX, tKeyRotX + pointer.y * 0.14, 4.8, dt);
      cur.keyRotY = THREE.MathUtils.damp(cur.keyRotY, tKeyRotY + pointer.x * 0.24, 4.8, dt);
      cur.keyExplode = THREE.MathUtils.damp(cur.keyExplode, tKeyExplode, 5.2, dt);

      cur.watchX = THREE.MathUtils.damp(cur.watchX, tWatchX, 5.0, dt);
      cur.watchY = THREE.MathUtils.damp(cur.watchY, tWatchY, 5.0, dt);
      cur.watchScale = THREE.MathUtils.damp(cur.watchScale, tWatchScale, 5.2, dt);
      cur.watchRotX = THREE.MathUtils.damp(cur.watchRotX, tWatchRotX + pointer.y * 0.14, 4.8, dt);
      cur.watchRotY = THREE.MathUtils.damp(cur.watchRotY, tWatchRotY + pointer.x * 0.24, 4.8, dt);
      cur.watchExplode = THREE.MathUtils.damp(cur.watchExplode, tWatchExplode, 5.2, dt);

      cur.safeX = THREE.MathUtils.damp(cur.safeX, tSafeX, 4.8, dt);
      cur.safeY = THREE.MathUtils.damp(cur.safeY, tSafeY, 4.8, dt);
      cur.safeScale = THREE.MathUtils.damp(cur.safeScale, tSafeScale, 5.2, dt);
      cur.safeRotX = THREE.MathUtils.damp(cur.safeRotX, tSafeRotX + pointer.y * 0.1, 4.6, dt);
      cur.safeRotY = THREE.MathUtils.damp(cur.safeRotY, tSafeRotY + pointer.x * 0.2, 4.6, dt);
      cur.safeWheel = THREE.MathUtils.damp(cur.safeWheel, tSafeWheel, 4.2, dt);
      cur.safeDial = THREE.MathUtils.damp(cur.safeDial, tSafeDial, 4.5, dt);
      cur.safeBoltRetract = THREE.MathUtils.damp(cur.safeBoltRetract, tSafeBolt, 5.8, dt);
      cur.safeDoorAngle = THREE.MathUtils.damp(cur.safeDoorAngle, tSafeDoor, 3.6, dt);
      cur.safeUnlockMix = THREE.MathUtils.damp(cur.safeUnlockMix, tSafeUnlock, 6.0, dt);
      cur.safeLight = THREE.MathUtils.damp(cur.safeLight, tSafeLight, 4.2, dt);

      const floatY = Math.sin(elapsed * 1.25) * 0.065;

      // Apply Smart Key Fob transform
      keyRig.root.visible = cur.keyScale > 0.015;
      if (keyRig.root.visible) {
        keyRig.root.position.set(cur.keyX, cur.keyY + floatY, 0);
        keyRig.root.rotation.set(cur.keyRotX, cur.keyRotY, -pointer.x * 0.03);
        keyRig.root.scale.setScalar(cur.keyScale);

        const ke = cur.keyExplode;
        keyRig.topShell.position.set(
          THREE.MathUtils.lerp(0, -1.45, ke),
          THREE.MathUtils.lerp(0, 0.08, ke),
          THREE.MathUtils.lerp(0.24, 1.3, ke)
        );
        keyRig.innerCore.position.set(0, 0, THREE.MathUtils.lerp(0, 0.05, ke));
        keyRig.bottomShell.position.set(
          THREE.MathUtils.lerp(0, 1.45, ke),
          THREE.MathUtils.lerp(0, -0.08, ke),
          THREE.MathUtils.lerp(-0.24, -1.2, ke)
        );
        keyRig.bladeGroup.position.y = THREE.MathUtils.lerp(-1.58, -2.28, ke);

        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.1);
        keyRig.chipGlowMat.emissiveIntensity = 1.9 + ke * 2.1 + pulse * 0.7;
        keyRig.chipPointLight.intensity = 3.0 + ke * 6.5 + pulse;
        keyRig.signalRings.forEach((ring, i) => {
          const phase = (elapsed * 0.68 + i * 0.25) % 1;
          const s = 0.65 + phase * 2.6;
          ring.scale.set(s, 1, s);
          ring.position.y = 2.1 + phase * 1.25;
          const mat = ring.material as THREE.MeshBasicMaterial;
          mat.opacity = (1 - phase) * (0.48 + ke * 0.2);
        });
      }

      // Apply Luxury Watch transform & exposed mechanical gear reveal
      watchRig.root.visible = cur.watchScale > 0.015;
      if (watchRig.root.visible) {
        watchRig.root.position.set(cur.watchX, cur.watchY + floatY, 0);
        watchRig.root.rotation.set(cur.watchRotX, cur.watchRotY, -pointer.x * 0.025);
        watchRig.root.scale.setScalar(cur.watchScale);

        const we = cur.watchExplode;
        watchRig.caseGroup.position.z = THREE.MathUtils.lerp(0, -0.78, we);
        watchRig.movementGroup.position.z = THREE.MathUtils.lerp(-0.02, -0.1, we);
        watchRig.dialGroup.position.z = THREE.MathUtils.lerp(0.15, 0.72, we);
        watchRig.crystalGroup.position.z = THREE.MathUtils.lerp(0.23, 1.46, we);

        // Live mechanical ticking gears & watch hands
        watchRig.balanceGear.rotation.z = elapsed * 1.1;
        watchRig.escGear.rotation.z = -elapsed * 1.8;
        const secAngle = elapsed * ((Math.PI * 2) / 60);
        watchRig.secondHand.rotation.z = -secAngle;
        watchRig.subSecondHand.rotation.z = -secAngle * 1.0;
        watchRig.minuteHand.rotation.z = -Math.PI * 0.22 - secAngle / 60;
        watchRig.hourHand.rotation.z = Math.PI * 0.34 - secAngle / 720;
      }

      // Apply Armored Safe transform & physical wheel / bolt / door opening mechanics
      safeRig.root.visible = cur.safeScale > 0.015;
      if (safeRig.root.visible) {
        safeRig.root.position.set(cur.safeX, cur.safeY + floatY * 0.45, 0);
        safeRig.root.rotation.set(cur.safeRotX, cur.safeRotY, 0);
        safeRig.root.scale.setScalar(cur.safeScale);

        safeRig.wheelGroup.rotation.z = -cur.safeWheel;
        safeRig.dialKnob.rotation.z = cur.safeDial;
        safeRig.doorPivot.rotation.y = cur.safeDoorAngle;

        safeRig.lockingBolts.forEach((bolt) => {
          // Physically retract bolts inward into the steel door before swinging open
          bolt.position.x = 2.534 - cur.safeBoltRetract * 0.34;
        });

        tempLedColor.lerpColors(lockedCyan, unlockedEmerald, cur.safeUnlockMix);
        safeRig.statusLedMat.color.copy(tempLedColor);
        safeRig.statusLedMat.emissive.copy(tempLedColor);
        safeRig.statusLedMat.emissiveIntensity = 2.0 + cur.safeUnlockMix * 1.2;
        safeRig.interiorLight.intensity = cur.safeLight;
      }

      // Update camera real-lens breathing & parallax
      if (Math.abs(camera.fov - cur.fov) > 0.02) {
        camera.fov = cur.fov;
        camera.updateProjectionMatrix();
      }
      camera.position.z = cur.camZ;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, pointer.x * 0.28, 3.0, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.22 - pointer.y * 0.16, 3.0, dt);
      camera.lookAt(0, 0.12, 0);

      // Ambient studio perspective grid & RF particles
      const gridPeriod = 56 / 36;
      keyRig.floorGrid.position.z = -6 + ((elapsed * 0.9) % gridPeriod);
      keyRig.particles.rotation.y = elapsed * 0.032;
      keyRig.particles.position.y = Math.sin(elapsed * 0.35) * 0.25;
      movingAccent.position.x = Math.sin(elapsed * 0.6) * 2.8;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(() => tick(performance.now()));
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      st?.kill();
      ro.disconnect();
      window.removeEventListener('scroll', onScrollFallback);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', resize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      keyRig.dispose();
      watchRig.dispose();
      safeRig.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="absolute inset-0 z-[2] pointer-events-none"
    />
  );
}
