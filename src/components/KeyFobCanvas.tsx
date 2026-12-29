import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildSmartKeyRig } from '../three/buildKeyFob';

export type InspectMode = 'scroll' | 'assembled' | 'exploded' | 'core' | 'blade';

interface KeyFobCanvasProps {
  inspectMode: InspectMode;
  onScrollStageChange?: (progress: number) => void;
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

export function KeyFobCanvas({ inspectMode, onScrollStageChange }: KeyFobCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const modeRef = useRef<InspectMode>(inspectMode);
  const onProgressRef = useRef(onScrollStageChange);

  useEffect(() => {
    modeRef.current = inspectMode;
  }, [inspectMode]);

  useEffect(() => {
    onProgressRef.current = onScrollStageChange;
  }, [onScrollStageChange]);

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
        alpha: false,
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.28;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x03071e, 1);
    renderer.setSize(initial.w, initial.h);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x03071e);
    scene.fog = new THREE.FogExp2(0x03071e, 0.036);

    const camera = new THREE.PerspectiveCamera(38, initial.w / initial.h, 0.1, 100);
    camera.position.set(0, 0.25, 8.2);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const ambient = new THREE.AmbientLight(0x213270, 0.58);
    scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x060b2a, 1.15);
    hemi.position.set(0, 12, 0);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7e8, 2.75);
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

    const cobaltRim = new THREE.DirectionalLight(0x1d4ed8, 5.2);
    cobaltRim.position.set(-6.2, 2.8, -4.5);
    scene.add(cobaltRim);

    const cyanRim = new THREE.DirectionalLight(0x38bdf8, 2.8);
    cyanRim.position.set(6.2, -1.2, -3.5);
    scene.add(cyanRim);

    const cyanAccent = new THREE.PointLight(0x38bdf8, 6.2, 20, 1.5);
    cyanAccent.position.set(2.4, 2.0, 4.4);
    scene.add(cyanAccent);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const rig = buildSmartKeyRig(maxAniso);
    scene.add(rig.root);
    scene.add(rig.floorGrid);
    scene.add(rig.particles);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Track scroll strictly across the sticky Hero scroll wrapper (#beranda)
    const heroScroll = { ratio: 0, passed: false, prevExplode: 0, flash: 0, lastReported: -1 };
    const computeHeroScroll = () => {
      const track = document.getElementById('beranda');
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
      const raw = -rect.top / scrollable;
      const clamped = Math.max(0, Math.min(1, raw));
      heroScroll.ratio = clamped;
      heroScroll.passed = raw > 1.05;
      if (Math.abs(clamped - heroScroll.lastReported) > 0.005) {
        heroScroll.lastReported = clamped;
        onProgressRef.current?.(clamped);
      }
    };
    window.addEventListener('scroll', computeHeroScroll, { passive: true });
    computeHeroScroll();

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
      computeHeroScroll();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    window.addEventListener('resize', resize);

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const startDesktop = initial.w >= 1024;
    const cur = {
      rootX: 0,
      rootY: startDesktop ? 0.3 : 0.42,
      rootZ: 0,
      rotX: 0.14,
      rotY: -0.4,
      rotZ: -0.02,
      camZ: startDesktop ? 8.1 : 11.4,
      explode: 0,
      bladeY: -1.6,
      scale: startDesktop ? 0.94 : 0.66,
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

      // Pause GPU draws cleanly when user scrolled past the sticky Hero
      if (heroScroll.passed && !isSoftwareGl) {
        frameId = requestAnimationFrame(tick);
        return;
      }

      pointer.x = THREE.MathUtils.damp(pointer.x, pointer.tx, 5.5, dt);
      pointer.y = THREE.MathUtils.damp(pointer.y, pointer.ty, 5.5, dt);

      const { w } = getSize();
      const isDesktop = w >= 1024;
      const isTablet = w >= 640 && w < 1024;
      const mode = modeRef.current;

      // Raised center Y so blade tip stays well clear above the bottom caption & tab dock
      const baseY = isDesktop ? 0.28 : isTablet ? 0.36 : 0.48;
      let targetX = 0;
      let targetY = baseY;
      let targetZ = 0;
      let targetRotX = 0.14;
      let targetRotY = -0.4;
      let targetRotZ = -0.02;
      let targetCamZ = isDesktop ? 8.1 : isTablet ? 9.8 : 11.4;
      let targetExplode = 0;
      let targetBladeY = -1.6;
      let targetScale = isDesktop ? 0.94 : isTablet ? 0.74 : 0.66;

      if (mode === 'scroll') {
        // Pure Scroll-Driven Choreography (0 -> 1 across sticky Hero):
        // 0.00 - 0.10: Assembled / Utuh
        // 0.10 - 0.40: Smooth Explode open
        // 0.40 - 0.68: Wide Exploded showcase (slow orbit driven by scroll)
        // 0.68 - 0.96: Smooth Reassemble with bright cobalt/cyan flash
        const p = heroScroll.ratio;
        let eScroll = 0;
        if (p < 0.1) {
          eScroll = 0;
        } else if (p < 0.4) {
          eScroll = (p - 0.1) / 0.3;
        } else if (p < 0.68) {
          eScroll = 1;
        } else {
          eScroll = Math.max(0, 1 - (p - 0.68) / 0.28);
        }

        // Trigger electric-blue reassembly flash when closing back down
        if (heroScroll.prevExplode > 0.22 && eScroll <= 0.22 && p > 0.68) {
          heroScroll.flash = 1;
        }
        heroScroll.prevExplode = eScroll;

        targetExplode = eScroll;
        targetRotY = THREE.MathUtils.lerp(-0.38, -0.78, Math.sin(p * Math.PI)) + p * 0.6;
        targetRotX = 0.12 + eScroll * 0.08;
        targetBladeY = THREE.MathUtils.lerp(-1.58, -2.28, eScroll);
        targetCamZ = (isDesktop ? 7.9 : isTablet ? 9.6 : 11.2) + eScroll * (isDesktop ? 1.1 : 1.5);
        targetY = baseY + eScroll * (isDesktop ? 0.1 : 0.26);
      } else if (mode === 'assembled') {
        targetExplode = 0;
        targetRotX = 0.1;
        targetRotY = -0.32 + Math.sin(elapsed * 0.55) * 0.35;
        targetCamZ = isDesktop ? 7.8 : isTablet ? 9.4 : 10.9;
        targetBladeY = -1.58;
      } else if (mode === 'exploded') {
        targetExplode = 1;
        targetRotX = 0.18;
        targetRotY = -0.64;
        targetCamZ = isDesktop ? 8.95 : isTablet ? 10.8 : 12.6;
        targetBladeY = -2.28;
        targetY = baseY + (isDesktop ? 0.1 : 0.26);
      } else if (mode === 'core') {
        targetExplode = 1;
        targetZ = 0.7;
        targetRotX = 0.04;
        targetRotY = 0.12;
        targetCamZ = isDesktop ? 7.6 : isTablet ? 9.4 : 11.2;
        targetBladeY = -1.95;
      } else if (mode === 'blade') {
        targetExplode = 0.5;
        targetY = isDesktop ? 1.45 : 1.42;
        targetZ = 0.55;
        targetRotX = -0.06;
        targetRotY = 0.24;
        targetCamZ = isDesktop ? 7.8 : isTablet ? 9.6 : 11.2;
        targetBladeY = -2.55;
      }

      // Flash decay
      if (heroScroll.flash > 0.005) {
        heroScroll.flash = THREE.MathUtils.damp(heroScroll.flash, 0, 3.2, dt);
      } else {
        heroScroll.flash = 0;
      }

      cur.explode = THREE.MathUtils.damp(cur.explode, targetExplode, 5.2, dt);
      cur.rootX = THREE.MathUtils.damp(cur.rootX, targetX, 4.4, dt);
      cur.rootY = THREE.MathUtils.damp(cur.rootY, targetY, 4.4, dt);
      cur.rootZ = THREE.MathUtils.damp(cur.rootZ, targetZ, 4.4, dt);
      cur.rotX = THREE.MathUtils.damp(cur.rotX, targetRotX + pointer.y * 0.15, 4.6, dt);
      cur.rotY = THREE.MathUtils.damp(cur.rotY, targetRotY + pointer.x * 0.26, 4.6, dt);
      cur.rotZ = THREE.MathUtils.damp(cur.rotZ, targetRotZ - pointer.x * 0.04, 4.0, dt);
      cur.camZ = THREE.MathUtils.damp(cur.camZ, targetCamZ, 4.2, dt);
      cur.bladeY = THREE.MathUtils.damp(cur.bladeY, targetBladeY, 5.2, dt);
      cur.scale = THREE.MathUtils.damp(cur.scale, targetScale, 4.2, dt);

      const floatY = Math.sin(elapsed * 1.35) * 0.08;
      rig.root.position.set(cur.rootX, cur.rootY + floatY, cur.rootZ);
      rig.root.rotation.set(cur.rotX, cur.rotY, cur.rotZ);
      rig.root.scale.setScalar(cur.scale);

      const e = cur.explode;
      rig.topShell.position.set(
        THREE.MathUtils.lerp(0, -1.5, e),
        THREE.MathUtils.lerp(0, 0.08, e),
        THREE.MathUtils.lerp(0.24, 1.32, e)
      );
      rig.innerCore.position.set(0, 0, THREE.MathUtils.lerp(0, 0.05, e));
      rig.bottomShell.position.set(
        THREE.MathUtils.lerp(0, 1.5, e),
        THREE.MathUtils.lerp(0, -0.08, e),
        THREE.MathUtils.lerp(-0.24, -1.24, e)
      );
      rig.bladeGroup.position.y = cur.bladeY;

      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.1);
      rig.chipGlowMat.emissiveIntensity = 1.9 + e * 2.2 + pulse * 0.8 + heroScroll.flash * 4.5;
      rig.chipPointLight.intensity = 3.2 + e * 7.5 + pulse * 1.2 + heroScroll.flash * 14.0;
      rig.buttonGlowMats.forEach((m, idx) => {
        m.emissiveIntensity = 1.3 + 0.4 * Math.sin(elapsed * 2.4 + idx * 0.8) + heroScroll.flash * 2.8;
      });

      camera.position.z = cur.camZ;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, pointer.x * 0.22, 3.0, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.24 - pointer.y * 0.14, 3.0, dt);
      camera.lookAt(0, 0.15, 0);

      rig.signalRings.forEach((ring, i) => {
        const phase = (elapsed * 0.68 + i * 0.25) % 1;
        const s = 0.65 + phase * 2.9;
        ring.scale.set(s, 1, s);
        ring.position.y = 2.1 + phase * 1.4;
        const mat = ring.material as THREE.MeshBasicMaterial;
        mat.opacity = (1 - phase) * (0.55 + e * 0.25 + heroScroll.flash * 0.35);
      });

      const gridPeriod = 56 / 36;
      rig.floorGrid.position.z = -6 + ((elapsed * 1.2) % gridPeriod);

      rig.particles.rotation.y = elapsed * 0.04;
      rig.particles.position.y = Math.sin(elapsed * 0.4) * 0.3;

      cyanAccent.position.x = Math.sin(elapsed * 0.7) * 2.4;
      cyanAccent.intensity = 6.2 + heroScroll.flash * 10;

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
      ro.disconnect();
      window.removeEventListener('scroll', computeHeroScroll);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', resize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      rig.dispose();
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
      className="absolute inset-0 z-0 pointer-events-none"
      style={{
        background:
          'radial-gradient(circle at 50% 44%, rgba(10,36,232,0.36) 0%, rgba(56,189,248,0.09) 30%, rgba(3,7,30,1) 68%)',
      }}
    />
  );
}
