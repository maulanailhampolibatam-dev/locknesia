import * as THREE from 'three';
import {
  createBatteryTexture,
  createBrushedMetalTexture,
  createButtonIconTexture,
  createEmblemTexture,
  createPcbTextures,
} from './proceduralTextures';

export interface SmartKeyRig {
  root: THREE.Group;
  topShell: THREE.Group;
  innerCore: THREE.Group;
  bottomShell: THREE.Group;
  bladeGroup: THREE.Group;
  signalRings: THREE.Mesh[];
  chipGlowMat: THREE.MeshStandardMaterial;
  buttonGlowMats: THREE.MeshStandardMaterial[];
  chipPointLight: THREE.PointLight;
  floorGrid: THREE.LineSegments;
  particles: THREE.Points;
  dispose: () => void;
}

function createFobShape(w: number, h: number, rTop: number, rBot: number): THREE.Shape {
  const hw = w / 2;
  const hh = h / 2;
  const s = new THREE.Shape();
  // Slight automotive taper (wider top shoulders, sleek narrow bottom)
  const topW = hw;
  const botW = hw * 0.84;

  s.moveTo(-botW + rBot, -hh);
  s.lineTo(botW - rBot, -hh);
  s.quadraticCurveTo(botW, -hh, botW, -hh + rBot);
  s.bezierCurveTo(topW * 1.02, -hh * 0.1, topW, hh * 0.45, topW, hh - rTop);
  s.quadraticCurveTo(topW, hh, topW - rTop, hh);
  s.lineTo(-topW + rTop, hh);
  s.quadraticCurveTo(-topW, hh, -topW, hh - rTop);
  s.bezierCurveTo(-topW, hh * 0.45, -topW * 1.02, -hh * 0.1, -botW, -hh + rBot);
  s.quadraticCurveTo(-botW, -hh, -botW + rBot, -hh);
  return s;
}

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const hw = w / 2;
  const hh = h / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

function createScrollingGrid(size: number, divisions: number): THREE.LineSegments {
  const step = size / divisions;
  const half = size / 2;
  const positions: number[] = [];
  const colors: number[] = [];
  const primaryColor = new THREE.Color('#0A24E8');
  const accentColor = new THREE.Color('#38BDF8');

  for (let i = 0; i <= divisions; i++) {
    const p = -half + i * step;
    const isMajor = i % 4 === 0;
    const col = isMajor ? accentColor : primaryColor;
    const fade = isMajor ? 0.85 : 0.48;

    // Z line
    positions.push(p, 0, -half, p, 0, half);
    colors.push(col.r * fade, col.g * fade, col.b * fade, col.r * fade, col.g * fade, col.b * fade);

    // X line
    positions.push(-half, 0, p, half, 0, p);
    colors.push(col.r * fade, col.g * fade, col.b * fade, col.r * fade, col.g * fade, col.b * fade);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

  const mat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });

  return new THREE.LineSegments(geo, mat);
}

export function buildSmartKeyRig(maxAnisotropy: number): SmartKeyRig {
  const root = new THREE.Group();
  const topShell = new THREE.Group();
  const innerCore = new THREE.Group();
  const bottomShell = new THREE.Group();
  const bladeGroup = new THREE.Group();

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Procedural textures
  const pcbTex = createPcbTextures(maxAnisotropy);
  const metalTex = createBrushedMetalTexture(maxAnisotropy);
  const batteryTex = createBatteryTexture(maxAnisotropy);
  const emblemTex = createEmblemTexture(maxAnisotropy);
  const lockIconTex = createButtonIconTexture('lock', maxAnisotropy);
  const unlockIconTex = createButtonIconTexture('unlock', maxAnisotropy);
  const trunkIconTex = createButtonIconTexture('trunk', maxAnisotropy);
  track(pcbTex.map);
  track(pcbTex.emissiveMap);
  track(pcbTex.roughnessMap);
  track(metalTex.bumpMap);
  track(metalTex.roughnessMap);
  track(batteryTex);
  track(emblemTex);
  track(lockIconTex.map);
  track(lockIconTex.emissiveMap);
  track(unlockIconTex.map);
  track(unlockIconTex.emissiveMap);
  track(trunkIconTex.map);
  track(trunkIconTex.emissiveMap);

  // Calibrated PBR Material Library (varied metalness & roughness >= 0.25 contrast)
  const matteObsidianMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0b1124,
      metalness: 0.12,
      roughness: 0.56,
      clearcoat: 0.28,
      clearcoatRoughness: 0.35,
    })
  );

  const pianoBlackMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x050814,
      metalness: 0.25,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    })
  );

  const chromeTrimMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      metalness: 0.96,
      roughness: 0.16,
      bumpMap: metalTex.bumpMap,
      bumpScale: 0.004,
      clearcoat: 0.5,
      clearcoatRoughness: 0.12,
    })
  );

  const brushedSteelBladeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xcbd5e1,
      metalness: 0.94,
      roughness: 0.24,
      bumpMap: metalTex.bumpMap,
      bumpScale: 0.008,
    })
  );

  const darkGrooveMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.85,
      roughness: 0.55,
    })
  );

  const cobaltAccentMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0a24e8,
      metalness: 0.72,
      roughness: 0.22,
      emissive: 0x0a24e8,
      emissiveIntensity: 0.45,
      clearcoat: 0.8,
    })
  );

  const pcbMat = track(
    new THREE.MeshStandardMaterial({
      map: pcbTex.map,
      emissiveMap: pcbTex.emissiveMap,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.75,
      roughnessMap: pcbTex.roughnessMap,
      roughness: 0.38,
      metalness: 0.55,
    })
  );

  const chipBodyMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x070c1a,
      metalness: 0.3,
      roughness: 0.42,
    })
  );

  const chipGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 2.2,
      metalness: 0.15,
      roughness: 0.2,
    })
  );

  const copperMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      metalness: 0.92,
      roughness: 0.28,
    })
  );

  const goldPinMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      metalness: 0.95,
      roughness: 0.2,
    })
  );

  const batterySideMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      metalness: 0.94,
      roughness: 0.18,
    })
  );

  const batteryTopMat = track(
    new THREE.MeshStandardMaterial({
      map: batteryTex,
      metalness: 0.86,
      roughness: 0.22,
    })
  );

  const buttonGlowMats: THREE.MeshStandardMaterial[] = [];

  // =========================================================
  // LAYER A: TOP SHELL (Casing Atas + 3 Tombol Emboss + Trim)
  // =========================================================
  const outerShape = createFobShape(1.92, 3.6, 0.54, 0.44);
  const topShellGeo = track(
    new THREE.ExtrudeGeometry(outerShape, {
      depth: 0.26,
      bevelEnabled: true,
      bevelThickness: 0.09,
      bevelSize: 0.075,
      bevelSegments: 6,
      curveSegments: 24,
    })
  );
  topShellGeo.center();
  const topShellMesh = new THREE.Mesh(topShellGeo, matteObsidianMat);
  topShellMesh.castShadow = true;
  topShellMesh.receiveShadow = true;
  topShell.add(topShellMesh);

  // Outer brushed chrome perimeter collar frame
  const collarShape = createFobShape(2.04, 3.7, 0.58, 0.47);
  const collarHole = createFobShape(1.82, 3.46, 0.48, 0.39);
  collarShape.holes.push(collarHole);
  const collarGeo = track(
    new THREE.ExtrudeGeometry(collarShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 4,
      curveSegments: 24,
    })
  );
  collarGeo.center();
  const collarMesh = new THREE.Mesh(collarGeo, chromeTrimMat);
  collarMesh.position.z = -0.08;
  topShell.add(collarMesh);

  // Piano-black recessed button deck on front face
  const deckShape = createRoundedRectShape(1.32, 2.28, 0.26);
  const deckGeo = track(
    new THREE.ExtrudeGeometry(deckShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.025,
      bevelSegments: 4,
      curveSegments: 16,
    })
  );
  deckGeo.center();
  const deckMesh = new THREE.Mesh(deckGeo, pianoBlackMat);
  deckMesh.position.set(0, 0.16, 0.22);
  topShell.add(deckMesh);

  // Thin cobalt LED contour strip framing button deck
  const stripShape = createRoundedRectShape(1.4, 2.36, 0.29);
  stripShape.holes.push(createRoundedRectShape(1.33, 2.29, 0.26));
  const stripGeo = track(
    new THREE.ExtrudeGeometry(stripShape, {
      depth: 0.025,
      bevelEnabled: false,
      curveSegments: 16,
    })
  );
  stripGeo.center();
  const stripMesh = new THREE.Mesh(stripGeo, cobaltAccentMat);
  stripMesh.position.set(0, 0.16, 0.225);
  topShell.add(stripMesh);

  // 3 Embossed backlit buttons (Lock, Unlock, Trunk)
  const buttonDefs: Array<{
    y: number;
    h: number;
    tex: { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture };
  }> = [
    { y: 0.84, h: 0.56, tex: lockIconTex },
    { y: 0.16, h: 0.56, tex: unlockIconTex },
    { y: -0.52, h: 0.56, tex: trunkIconTex },
  ];

  buttonDefs.forEach(({ y, h, tex }) => {
    const bShape = createRoundedRectShape(1.06, h, 0.14);
    const bGeo = track(
      new THREE.ExtrudeGeometry(bShape, {
        depth: 0.075,
        bevelEnabled: true,
        bevelThickness: 0.022,
        bevelSize: 0.02,
        bevelSegments: 4,
        curveSegments: 14,
      })
    );
    bGeo.center();

    const btnRimMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x162247,
        metalness: 0.55,
        roughness: 0.34,
      })
    );
    const btnMesh = new THREE.Mesh(bGeo, btnRimMat);
    btnMesh.position.set(0, y, 0.265);
    topShell.add(btnMesh);

    const iconMat = track(
      new THREE.MeshStandardMaterial({
        map: tex.map,
        emissiveMap: tex.emissiveMap,
        emissive: new THREE.Color(0x38bdf8),
        emissiveIntensity: 1.5,
        roughness: 0.22,
        metalness: 0.2,
      })
    );
    buttonGlowMats.push(iconMat);
    const faceGeo = track(new THREE.PlaneGeometry(0.46, 0.46));
    const faceMesh = new THREE.Mesh(faceGeo, iconMat);
    faceMesh.position.set(0, y, 0.326);
    topShell.add(faceMesh);
  });

  // Top RF signal status LED pinhole
  const ledGeo = track(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 18));
  ledGeo.rotateX(Math.PI / 2);
  const ledMesh = new THREE.Mesh(ledGeo, chipGlowMat);
  ledMesh.position.set(0, 1.48, 0.215);
  topShell.add(ledMesh);

  // Sculpted lower padlock badge accent on front chin
  const chinEmblemGeo = track(new THREE.CircleGeometry(0.24, 32));
  const chinEmblemMat = track(
    new THREE.MeshStandardMaterial({
      map: emblemTex,
      metalness: 0.72,
      roughness: 0.24,
      emissive: 0x0a24e8,
      emissiveIntensity: 0.35,
    })
  );
  const chinEmblem = new THREE.Mesh(chinEmblemGeo, chinEmblemMat);
  chinEmblem.position.set(0, -1.32, 0.225);
  topShell.add(chinEmblem);

  // Chrome keyring loop arch at top edge
  const loopGeo = track(new THREE.TorusGeometry(0.32, 0.068, 16, 36, Math.PI));
  const loopMesh = new THREE.Mesh(loopGeo, chromeTrimMat);
  loopMesh.position.set(0, 1.78, -0.04);
  topShell.add(loopMesh);

  // Chrome side chamfers
  const sideBarGeo = track(new THREE.CapsuleGeometry(0.055, 1.9, 6, 12));
  const leftBar = new THREE.Mesh(sideBarGeo, chromeTrimMat);
  leftBar.position.set(-0.98, 0.1, -0.05);
  topShell.add(leftBar);
  const rightBar = new THREE.Mesh(sideBarGeo, chromeTrimMat);
  rightBar.position.set(0.98, 0.1, -0.05);
  topShell.add(rightBar);

  // =========================================================
  // LAYER B: INNER CORE (PCB + Transponder Chip + Battery)
  // =========================================================
  const pcbShape = createFobShape(1.56, 3.04, 0.36, 0.3);
  const pcbGeo = track(
    new THREE.ExtrudeGeometry(pcbShape, {
      depth: 0.075,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
      curveSegments: 20,
    })
  );
  pcbGeo.center();
  // Re-map planar UVs so CanvasTexture maps crisply across the PCB front/back
  const posAttr = pcbGeo.attributes.position;
  const uvArr = new Float32Array(posAttr.count * 2);
  for (let i = 0; i < posAttr.count; i++) {
    uvArr[i * 2] = (posAttr.getX(i) + 0.8) / 1.6;
    uvArr[i * 2 + 1] = (posAttr.getY(i) + 1.54) / 3.08;
  }
  pcbGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  const pcbMesh = new THREE.Mesh(pcbGeo, pcbMat);
  innerCore.add(pcbMesh);

  // Glowing Neon Transponder / Immobilizer IC Chip (Centerpiece)
  const chipGeo = track(new THREE.BoxGeometry(0.68, 0.68, 0.11));
  const chipMesh = new THREE.Mesh(chipGeo, chipBodyMat);
  chipMesh.position.set(0, 0.18, 0.085);
  innerCore.add(chipMesh);

  // Glowing neon transponder die core & circuit halo frame on chip top
  const dieGeo = track(new THREE.BoxGeometry(0.36, 0.36, 0.032));
  const dieMesh = new THREE.Mesh(dieGeo, chipGlowMat);
  dieMesh.position.set(0, 0.18, 0.138);
  innerCore.add(dieMesh);

  const haloShape = createRoundedRectShape(0.6, 0.6, 0.06);
  haloShape.holes.push(createRoundedRectShape(0.51, 0.51, 0.04));
  const haloGeo = track(
    new THREE.ExtrudeGeometry(haloShape, { depth: 0.02, bevelEnabled: false })
  );
  haloGeo.center();
  const haloMesh = new THREE.Mesh(haloGeo, chipGlowMat);
  haloMesh.position.set(0, 0.18, 0.14);
  innerCore.add(haloMesh);

  // Instanced gull-wing gold pins around IC package (24 pins total)
  const pinGeo = track(new THREE.BoxGeometry(0.035, 0.08, 0.04));
  const pinInst = new THREE.InstancedMesh(pinGeo, goldPinMat, 24);
  const dummy = new THREE.Object3D();
  let pIdx = 0;
  for (let i = 0; i < 6; i++) {
    const offset = -0.225 + i * 0.09;
    // Top side pins
    dummy.position.set(offset, 0.18 + 0.37, 0.065);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    pinInst.setMatrixAt(pIdx++, dummy.matrix);
    // Bottom side pins
    dummy.position.set(offset, 0.18 - 0.37, 0.065);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    pinInst.setMatrixAt(pIdx++, dummy.matrix);
    // Left side pins
    dummy.position.set(-0.37, 0.18 + offset, 0.065);
    dummy.rotation.set(0, 0, Math.PI / 2);
    dummy.updateMatrix();
    pinInst.setMatrixAt(pIdx++, dummy.matrix);
    // Right side pins
    dummy.position.set(0.37, 0.18 + offset, 0.065);
    dummy.rotation.set(0, 0, Math.PI / 2);
    dummy.updateMatrix();
    pinInst.setMatrixAt(pIdx++, dummy.matrix);
  }
  pinInst.instanceMatrix.needsUpdate = true;
  pinInst.computeBoundingSphere();
  innerCore.add(pinInst);

  // Ferrite LF Transponder Antenna Coil wound in copper wire near top
  const ferriteGeo = track(new THREE.CylinderGeometry(0.11, 0.11, 0.72, 16));
  ferriteGeo.rotateZ(Math.PI / 2);
  const ferriteMesh = new THREE.Mesh(ferriteGeo, chipBodyMat);
  ferriteMesh.position.set(0, 1.05, 0.12);
  innerCore.add(ferriteMesh);

  for (let i = 0; i < 9; i++) {
    const coilGeo = track(new THREE.TorusGeometry(0.118, 0.014, 8, 22));
    coilGeo.rotateY(Math.PI / 2);
    const coilMesh = new THREE.Mesh(coilGeo, copperMat);
    coilMesh.position.set(-0.24 + i * 0.06, 1.05, 0.12);
    innerCore.add(coilMesh);
  }

  // Quartz Crystal Oscillator metallic can
  const xtalGeo = track(new THREE.CylinderGeometry(0.065, 0.065, 0.28, 16));
  xtalGeo.rotateZ(Math.PI / 2);
  const xtalMesh = new THREE.Mesh(xtalGeo, chromeTrimMat);
  xtalMesh.position.set(0.45, 0.72, 0.1);
  innerCore.add(xtalMesh);

  // 3 Tactile micro-switches aligned under the front shell buttons
  [0.84, 0.16, -0.52].forEach((by, i) => {
    if (i === 1) return; // Center IC holds the middle space dramatically
    const swGeo = track(new THREE.BoxGeometry(0.18, 0.14, 0.065));
    const sw = new THREE.Mesh(swGeo, chromeTrimMat);
    sw.position.set(-0.48, by, 0.075);
    innerCore.add(sw);
    const capGeo = track(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 14));
    capGeo.rotateX(Math.PI / 2);
    const cap = new THREE.Mesh(capGeo, chipGlowMat);
    cap.position.set(-0.48, by, 0.115);
    innerCore.add(cap);
  });

  // Coin Battery CR2032 mounted on lower inner deck (prominent on front & back!)
  const batteryGroup = new THREE.Group();
  const batBodyGeo = track(new THREE.CylinderGeometry(0.48, 0.48, 0.14, 40));
  batBodyGeo.rotateX(Math.PI / 2);
  const batMesh = new THREE.Mesh(batBodyGeo, [batterySideMat, batteryTopMat, batteryTopMat]);
  batteryGroup.add(batMesh);

  // Gold spring retention clip ring holding CR2032
  const clipGeo = track(new THREE.TorusGeometry(0.51, 0.028, 10, 36, Math.PI * 1.45));
  const clipMesh = new THREE.Mesh(clipGeo, goldPinMat);
  clipMesh.rotation.z = Math.PI * 0.28;
  clipMesh.position.z = 0.04;
  batteryGroup.add(clipMesh);

  batteryGroup.position.set(0, -0.82, 0.1);
  innerCore.add(batteryGroup);

  // Local cyan PointLight radiating from transponder IC chip
  const chipPointLight = new THREE.PointLight(0x38bdf8, 4.5, 6.5, 1.8);
  chipPointLight.position.set(0, 0.18, 0.6);
  innerCore.add(chipPointLight);

  // =========================================================
  // LAYER C: BOTTOM SHELL + CNC EMERGENCY KEY BLADE
  // =========================================================
  const backGeo = track(
    new THREE.ExtrudeGeometry(outerShape, {
      depth: 0.25,
      bevelEnabled: true,
      bevelThickness: 0.085,
      bevelSize: 0.072,
      bevelSegments: 6,
      curveSegments: 24,
    })
  );
  backGeo.center();
  const backMesh = new THREE.Mesh(backGeo, matteObsidianMat);
  backMesh.castShadow = true;
  backMesh.receiveShadow = true;
  bottomShell.add(backMesh);

  // Internal milled bay frame visible from front when exploded
  const cavityShape = createRoundedRectShape(1.42, 2.86, 0.28);
  cavityShape.holes.push(createRoundedRectShape(1.22, 2.66, 0.22));
  const cavityGeo = track(
    new THREE.ExtrudeGeometry(cavityShape, { depth: 0.05, bevelEnabled: false })
  );
  cavityGeo.center();
  const cavityMesh = new THREE.Mesh(cavityGeo, cobaltAccentMat);
  cavityMesh.position.z = 0.19;
  bottomShell.add(cavityMesh);

  // Rear circular chrome emblem badge
  const rearRingGeo = track(new THREE.TorusGeometry(0.42, 0.032, 12, 36));
  const rearRing = new THREE.Mesh(rearRingGeo, chromeTrimMat);
  rearRing.position.set(0, 0.35, -0.21);
  bottomShell.add(rearRing);
  const rearEmblemGeo = track(new THREE.CircleGeometry(0.4, 36));
  rearEmblemGeo.rotateY(Math.PI);
  const rearEmblem = new THREE.Mesh(rearEmblemGeo, chinEmblemMat);
  rearEmblem.position.set(0, 0.35, -0.215);
  bottomShell.add(rearEmblem);

  // Side chrome release latch button for emergency blade
  const latchGeo = track(new THREE.BoxGeometry(0.14, 0.38, 0.18));
  const latchMesh = new THREE.Mesh(latchGeo, chromeTrimMat);
  latchMesh.position.set(0.95, -1.28, 0.02);
  bottomShell.add(latchMesh);

  // Precision CNC-milled Emergency Metal Key Blade sliding out from bottom
  const bladeHeadShape = createRoundedRectShape(0.86, 0.44, 0.08);
  const bladeHeadGeo = track(
    new THREE.ExtrudeGeometry(bladeHeadShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.018,
      bevelSegments: 3,
    })
  );
  bladeHeadGeo.center();
  const bladeHead = new THREE.Mesh(bladeHeadGeo, brushedSteelBladeMat);
  bladeHead.position.set(0, -0.05, 0);
  bladeGroup.add(bladeHead);

  // Laser-cut key blade profile shaft
  const shaftShape = new THREE.Shape();
  shaftShape.moveTo(-0.2, 0);
  shaftShape.lineTo(0.2, 0);
  shaftShape.lineTo(0.2, -1.68);
  shaftShape.lineTo(0.09, -1.94);
  shaftShape.lineTo(-0.09, -1.94);
  shaftShape.lineTo(-0.2, -1.68);
  shaftShape.closePath();

  const shaftGeo = track(
    new THREE.ExtrudeGeometry(shaftShape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 2,
    })
  );
  shaftGeo.center();
  const shaftMesh = new THREE.Mesh(shaftGeo, brushedSteelBladeMat);
  shaftMesh.position.set(0, -1.16, 0);
  shaftMesh.castShadow = true;
  bladeGroup.add(shaftMesh);

  // Precision CNC wave laser-track groove carved along both sides of the blade
  const grooveCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.04, -0.45, 0.062),
    new THREE.Vector3(0.06, -0.74, 0.062),
    new THREE.Vector3(-0.07, -1.04, 0.062),
    new THREE.Vector3(0.05, -1.36, 0.062),
    new THREE.Vector3(-0.03, -1.65, 0.062),
    new THREE.Vector3(0.02, -1.9, 0.062),
  ]);
  const grooveGeo = track(new THREE.TubeGeometry(grooveCurve, 28, 0.034, 8, false));
  const frontGroove = new THREE.Mesh(grooveGeo, darkGrooveMat);
  bladeGroup.add(frontGroove);
  const backGroove = new THREE.Mesh(grooveGeo, darkGrooveMat);
  backGroove.position.z = -0.124;
  bladeGroup.add(backGroove);

  // Cyan laser-scan reflection strip along groove
  const bladeHighlightGeo = track(new THREE.BoxGeometry(0.016, 1.48, 0.018));
  const bladeHighlight = new THREE.Mesh(bladeHighlightGeo, chipGlowMat);
  bladeHighlight.position.set(0.205, -1.16, 0);
  bladeGroup.add(bladeHighlight);

  bladeGroup.position.set(0, -1.6, 0);
  bottomShell.add(bladeGroup);

  // Assemble the 3 layers inside root group
  root.add(topShell);
  root.add(innerCore);
  root.add(bottomShell);

  // =========================================================
  // 3D SIGNAL WAVE RINGS (Radiating from antenna top)
  // =========================================================
  const signalRings: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const ringGeo = track(new THREE.TorusGeometry(0.45, 0.016, 12, 56));
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = track(
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x38bdf8 : 0x3b82f6,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      })
    );
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(0, 2.25, 0);
    root.add(ring);
    signalRings.push(ring);
  }

  // Perspective wireframe cobalt/cyan grid floor below the scene
  const floorGrid = createScrollingGrid(56, 36);
  floorGrid.position.set(0, -4.6, -6);
  track(floorGrid.geometry);
  track(floorGrid.material as THREE.Material);

  // Ambient floating RF dust particles
  const count = 180;
  const pPos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 26;
    pPos[i * 3 + 1] = (Math.random() - 0.5) * 16;
    pPos[i * 3 + 2] = (Math.random() - 0.5) * 18 - 2;
  }
  const pGeo = track(new THREE.BufferGeometry());
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = track(
    new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.065,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    })
  );
  const particles = new THREE.Points(pGeo, pMat);

  return {
    root,
    topShell,
    innerCore,
    bottomShell,
    bladeGroup,
    signalRings,
    chipGlowMat,
    buttonGlowMats,
    chipPointLight,
    floorGrid,
    particles,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
