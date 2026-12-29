import * as THREE from 'three';

export interface SafeRig {
  root: THREE.Group;
  doorPivot: THREE.Group;
  wheelGroup: THREE.Group;
  dialKnob: THREE.Group;
  lockingBolts: THREE.Mesh[];
  statusLedMat: THREE.MeshStandardMaterial;
  interiorLight: THREE.PointLight;
  dispose: () => void;
}

function makeRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const hw = w / 2;
  const hh = h / 2;
  const cr = Math.min(r, hw * 0.9, hh * 0.9);
  const s = new THREE.Shape();
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  s.lineTo(hw, hh - cr);
  s.quadraticCurveTo(hw, hh, hw - cr, hh);
  s.lineTo(-hw + cr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  s.lineTo(-hw, -hh + cr);
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return s;
}

/**
 * Tactile matte powder-coated armored steel texture (fine hammer-tone grain)
 * so the vault body reads as real heavy forged steel instead of flat blocks.
 */
function createPowderSteelTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const cMap = document.createElement('canvas');
  cMap.width = size;
  cMap.height = size;
  const ctxM = cMap.getContext('2d')!;

  const cBump = document.createElement('canvas');
  cBump.width = size;
  cBump.height = size;
  const ctxB = cBump.getContext('2d')!;

  const cRough = document.createElement('canvas');
  cRough.width = size;
  cRough.height = size;
  const ctxR = cRough.getContext('2d')!;

  ctxM.fillStyle = '#151e34';
  ctxM.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#8c8c8c';
  ctxR.fillRect(0, 0, size, size);

  let seed = 8821;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 0.8 + rand() * 3.0;
    const d = (rand() - 0.5) * 32;

    const mv = Math.max(12, Math.min(54, Math.round(28 + d * 0.55)));
    ctxM.fillStyle = `rgba(${mv}, ${mv + 8}, ${mv + 26}, 0.28)`;
    ctxM.beginPath();
    ctxM.arc(x, y, rad, 0, Math.PI * 2);
    ctxM.fill();

    const bv = Math.max(70, Math.min(185, Math.round(128 + d * 1.9)));
    ctxB.fillStyle = `rgba(${bv}, ${bv}, ${bv}, 0.35)`;
    ctxB.beginPath();
    ctxB.arc(x, y, rad, 0, Math.PI * 2);
    ctxB.fill();

    const rv = Math.max(100, Math.min(200, Math.round(140 - d * 1.2)));
    ctxR.fillStyle = `rgba(${rv}, ${rv}, ${rv}, 0.28)`;
    ctxR.beginPath();
    ctxR.arc(x, y, rad, 0, Math.PI * 2);
    ctxR.fill();
  }

  const wrap = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = maxAnisotropy;
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  return {
    map: wrap(cMap, true),
    bumpMap: wrap(cBump, false),
    roughnessMap: wrap(cRough, false),
  };
}

function createBrushedFasciaTexture(maxAnisotropy: number): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 2) {
    const v = 108 + Math.floor(Math.sin(y * 1.9) * 14 + Math.random() * 24);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, size, 1.5);
  }
  const bumpMap = new THREE.CanvasTexture(c);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;
  const roughnessMap = new THREE.CanvasTexture(c);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = maxAnisotropy;
  return { bumpMap, roughnessMap };
}

function createDialPlateTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const cx = 256;
  const cy = 256;

  ctx.fillStyle = '#070b18';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 224, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 100; i++) {
    const a = (i / 100) * Math.PI * 2 - Math.PI / 2;
    const isMajor = i % 10 === 0;
    const isMid = i % 5 === 0;
    const rOut = 212;
    const rIn = isMajor ? 168 : isMid ? 186 : 196;
    ctx.strokeStyle = i === 0 ? '#38BDF8' : isMajor ? '#F8FAFC' : 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = isMajor ? 4.5 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
    ctx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
    ctx.stroke();

    if (isMajor) {
      ctx.fillStyle = i === 0 ? '#38BDF8' : '#E2E8F0';
      ctx.font = '700 24px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i), cx + Math.cos(a) * 140, cy + Math.sin(a) * 140);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createKeypadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#060a18';
  ctx.fillRect(0, 0, 256, 384);

  // Subtle LCD display readout at top
  ctx.fillStyle = '#091f38';
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 3;
  ctx.fillRect(24, 24, 208, 56);
  ctx.strokeRect(24, 24, 208, 56);

  ctx.fillStyle = '#7DD3FC';
  ctx.font = '700 22px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('••••••', 128, 52);

  // Tactile illuminated buttons (3x4 grid)
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
  keys.forEach((k, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const bx = 26 + col * 72;
    const by = 104 + row * 66;

    ctx.fillStyle = '#131d38';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
    ctx.lineWidth = 2;
    ctx.fillRect(bx, by, 58, 50);
    ctx.strokeRect(bx, by, 58, 50);

    ctx.fillStyle = k === '#' ? '#38BDF8' : '#E2E8F0';
    ctx.font = '700 22px "Space Grotesk", sans-serif';
    ctx.fillText(k, bx + 29, by + 26);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function buildSafeRig(maxAnisotropy: number): SafeRig {
  const root = new THREE.Group();
  const doorPivot = new THREE.Group();
  const wheelGroup = new THREE.Group();
  const dialKnob = new THREE.Group();
  const lockingBolts: THREE.Mesh[] = [];

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const powderTex = createPowderSteelTextures(maxAnisotropy);
  const fasciaTex = createBrushedFasciaTexture(maxAnisotropy);
  const dialTex = createDialPlateTexture(maxAnisotropy);
  const keypadTex = createKeypadTexture(maxAnisotropy);
  track(powderTex.map);
  track(powderTex.bumpMap);
  track(powderTex.roughnessMap);
  track(fasciaTex.bumpMap);
  track(fasciaTex.roughnessMap);
  track(dialTex);
  track(keypadTex);

  // Authentic powder-coated heavy forged steel
  const armorMat = track(
    new THREE.MeshPhysicalMaterial({
      map: powderTex.map,
      bumpMap: powderTex.bumpMap,
      bumpScale: 0.018,
      roughnessMap: powderTex.roughnessMap,
      color: 0x202b44,
      metalness: 0.68,
      roughness: 0.56,
      clearcoat: 0.25,
      clearcoatRoughness: 0.42,
    })
  );

  // Brushed gunmetal steel fascia & interior lining
  const brushedSteelDarkMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x3b4863,
      metalness: 0.9,
      roughness: 0.3,
      bumpMap: fasciaTex.bumpMap,
      bumpScale: 0.01,
      clearcoat: 0.3,
    })
  );

  // Machined 316L stainless chrome (vault wheel, bolts, hinges, bezel trims)
  const chromeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xe6ecf4,
      metalness: 0.98,
      roughness: 0.12,
      bumpMap: fasciaTex.bumpMap,
      bumpScale: 0.004,
      clearcoat: 0.72,
      clearcoatRoughness: 0.08,
    })
  );

  const cobaltMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0a24e8,
      metalness: 0.82,
      roughness: 0.22,
      emissive: 0x0a24e8,
      emissiveIntensity: 0.32,
      clearcoat: 0.9,
    })
  );

  // Soft velvet charcoal interior lining
  const velvetMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x161f33,
      metalness: 0.08,
      roughness: 0.88,
    })
  );

  const goldMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xdfb85a,
      metalness: 0.96,
      roughness: 0.18,
      clearcoat: 0.5,
    })
  );

  const dialFaceMat = track(
    new THREE.MeshStandardMaterial({
      map: dialTex,
      metalness: 0.48,
      roughness: 0.36,
    })
  );

  const keypadMat = track(
    new THREE.MeshStandardMaterial({
      map: keypadTex,
      emissiveMap: keypadTex,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.25,
    })
  );

  const statusLedMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 2.2,
      metalness: 0.15,
      roughness: 0.2,
    })
  );

  const ledBarMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffedd5,
      emissive: 0xffedd5,
      emissiveIntensity: 1.6,
      roughness: 0.3,
    })
  );

  // =========================================================
  // 1. SEAMLESS CHAMFERED HOLLOW ARMORED CABINET (ExtrudeGeometry!)
  // =========================================================
  const W = 2.86;
  const H = 3.16;
  const D = 2.02;
  const wall = 0.24;

  const outerCabinetShape = makeRoundedRectShape(W, H, 0.22);
  const innerCavityHole = makeRoundedRectShape(W - wall * 2, H - wall * 2, 0.08);
  outerCabinetShape.holes.push(innerCavityHole);

  const cabinetShellGeo = track(
    new THREE.ExtrudeGeometry(outerCabinetShape, {
      depth: D - 0.18,
      bevelEnabled: true,
      bevelThickness: 0.09,
      bevelSize: 0.065,
      bevelSegments: 5,
      curveSegments: 24,
    })
  );
  cabinetShellGeo.center();
  const cabinetShell = new THREE.Mesh(cabinetShellGeo, armorMat);
  cabinetShell.castShadow = true;
  cabinetShell.receiveShadow = true;
  root.add(cabinetShell);

  // Thick armored beveled back panel sealing the hollow shell
  const backShape = makeRoundedRectShape(W - 0.06, H - 0.06, 0.18);
  const backGeo = track(
    new THREE.ExtrudeGeometry(backShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.03,
      bevelSegments: 3,
    })
  );
  backGeo.center();
  const backPanel = new THREE.Mesh(backGeo, armorMat);
  backPanel.position.z = -D / 2 + 0.11;
  root.add(backPanel);

  // Brushed stainless steel recessed interior security lip frame
  const lipShape = makeRoundedRectShape(W - wall * 1.65, H - wall * 1.65, 0.1);
  lipShape.holes.push(makeRoundedRectShape(W - wall * 2.05, H - wall * 2.05, 0.07));
  const lipGeo = track(
    new THREE.ExtrudeGeometry(lipShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 3,
    })
  );
  lipGeo.center();
  const frontLip = new THREE.Mesh(lipGeo, chromeMat);
  frontLip.position.z = D / 2 - 0.05;
  root.add(frontLip);

  // 4 Heavy Lathe-Turned Rubberized Steel Feet
  const footProfile = [
    new THREE.Vector2(0.0, 0),
    new THREE.Vector2(0.24, 0),
    new THREE.Vector2(0.22, 0.09),
    new THREE.Vector2(0.18, 0.18),
    new THREE.Vector2(0.0, 0.18),
  ];
  const footGeo = track(new THREE.LatheGeometry(footProfile, 24));
  [
    [-1.02, -0.68],
    [1.02, -0.68],
    [-1.02, 0.68],
    [1.02, 0.68],
  ].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(footGeo, brushedSteelDarkMat);
    foot.position.set(fx, -H / 2 - 0.16, fz);
    root.add(foot);
  });

  // =========================================================
  // 2. LUXURY INTERIOR CAVITY (Revealed dramatically on swing open!)
  // =========================================================
  const shelfShape = makeRoundedRectShape(W - wall * 2 - 0.04, D - wall - 0.36, 0.04);
  const shelfGeo = track(
    new THREE.ExtrudeGeometry(shelfShape, {
      depth: 0.07,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    })
  );
  shelfGeo.rotateX(Math.PI / 2);
  shelfGeo.center();

  const lowerShelf = new THREE.Mesh(shelfGeo, brushedSteelDarkMat);
  lowerShelf.position.set(0, -0.1, -0.08);
  const upperShelf = new THREE.Mesh(shelfGeo, brushedSteelDarkMat);
  upperShelf.position.set(0, 0.64, -0.08);
  root.add(lowerShelf, upperShelf);

  // Warm recessed ceiling LED light bar + interior point light
  const ledBar = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 0.035, 0.08)), ledBarMat);
  ledBar.position.set(0, H / 2 - wall - 0.03, 0.18);
  root.add(ledBar);

  const interiorLight = new THREE.PointLight(0xffedd5, 0, 6.2, 1.4);
  interiorLight.position.set(0, 1.05, 0.28);
  root.add(interiorLight);

  // Realistic Trapezoidal Beveled Gold Bullion Bars!
  const ingotShape = new THREE.Shape();
  ingotShape.moveTo(-0.24, -0.08);
  ingotShape.lineTo(0.24, -0.08);
  ingotShape.lineTo(0.18, 0.08);
  ingotShape.lineTo(-0.18, 0.08);
  ingotShape.closePath();
  const ingotGeo = track(
    new THREE.ExtrudeGeometry(ingotShape, {
      depth: 0.28,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 3,
    })
  );
  ingotGeo.center();

  const ingot1 = new THREE.Mesh(ingotGeo, goldMat);
  ingot1.position.set(-0.32, 0.02, -0.2);
  ingot1.rotation.y = 0.08;
  const ingot2 = new THREE.Mesh(ingotGeo, goldMat);
  ingot2.position.set(0.3, 0.02, -0.14);
  ingot2.rotation.y = -0.1;
  const ingot3 = new THREE.Mesh(ingotGeo, goldMat);
  ingot3.position.set(-0.02, 0.2, -0.18);
  root.add(ingot1, ingot2, ingot3);

  // Velvet lockbox drawer & luxury cobalt watch collector box
  const boxShape = makeRoundedRectShape(1.18, 0.42, 0.06);
  const boxGeo = track(
    new THREE.ExtrudeGeometry(boxShape, {
      depth: 0.8,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 3,
    })
  );
  boxGeo.center();
  const docBox = new THREE.Mesh(boxGeo, velvetMat);
  docBox.position.set(-0.18, -1.04, -0.18);
  root.add(docBox);
  const clasp = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.08, 0.05)), goldMat);
  clasp.position.set(-0.18, -1.04, 0.24);
  root.add(clasp);

  const watchBoxShape = makeRoundedRectShape(0.92, 0.34, 0.06);
  const watchBoxGeo = track(
    new THREE.ExtrudeGeometry(watchBoxShape, {
      depth: 0.62,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 3,
    })
  );
  watchBoxGeo.center();
  const watchCase = new THREE.Mesh(watchBoxGeo, cobaltMat);
  watchCase.position.set(0.18, 0.88, -0.18);
  watchCase.rotation.y = -0.12;
  root.add(watchCase);

  // =========================================================
  // 3. HEAVY MACHINED STAINLESS STEEL HINGES (Bolted Flanges + Knuckles)
  // =========================================================
  const hingeBarrelGeo = track(new THREE.CylinderGeometry(0.11, 0.11, 0.46, 24));
  const hingeCapGeo = track(new THREE.SphereGeometry(0.11, 16, 12));
  const flangeGeo = track(new THREE.BoxGeometry(0.26, 0.36, 0.08));
  [0.92, -0.92].forEach((hy) => {
    const hGroup = new THREE.Group();
    hGroup.add(new THREE.Mesh(hingeBarrelGeo, chromeMat));
    const capT = new THREE.Mesh(hingeCapGeo, chromeMat);
    capT.position.y = 0.23;
    const capB = new THREE.Mesh(hingeCapGeo, chromeMat);
    capB.position.y = -0.23;
    const fl = new THREE.Mesh(flangeGeo, brushedSteelDarkMat);
    fl.position.set(0.08, 0, -0.08);
    hGroup.add(capT, capB, fl);
    hGroup.position.set(-W / 2 + 0.14, hy, D / 2 + 0.08);
    root.add(hGroup);
  });

  // =========================================================
  // 4. CHAMFERED ARMORED VAULT DOOR (Pivoted strictly on left hinge!)
  // =========================================================
  const doorW = W - wall * 1.4;
  const doorH = H - wall * 1.4;
  const doorThick = 0.22;

  doorPivot.position.set(-W / 2 + 0.14, 0, D / 2 + 0.03);
  const doorCenterX = doorW / 2 + 0.03;

  // Main rounded beveled armored door slab
  const doorShape = makeRoundedRectShape(doorW, doorH, 0.16);
  const doorGeo = track(
    new THREE.ExtrudeGeometry(doorShape, {
      depth: doorThick,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.038,
      bevelSegments: 5,
      curveSegments: 24,
    })
  );
  doorGeo.center();
  const doorPlate = new THREE.Mesh(doorGeo, armorMat);
  doorPlate.position.set(doorCenterX, 0, 0);
  doorPlate.castShadow = true;
  doorPlate.receiveShadow = true;
  doorPivot.add(doorPlate);

  // Raised Brushed Stainless Steel Center Fascia Panel on Door Front
  const fasciaShape = makeRoundedRectShape(doorW - 0.34, doorH - 0.38, 0.12);
  const fasciaGeo = track(
    new THREE.ExtrudeGeometry(fasciaShape, {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 3,
    })
  );
  fasciaGeo.center();
  const fascia = new THREE.Mesh(fasciaGeo, brushedSteelDarkMat);
  fascia.position.set(doorCenterX, 0, doorThick / 2 + 0.045);
  doorPivot.add(fascia);

  // Cobalt anodized trim inlays top & bottom
  const trimGeo = track(new THREE.BoxGeometry(doorW - 0.5, 0.042, 0.03));
  const trimTop = new THREE.Mesh(trimGeo, cobaltMat);
  trimTop.position.set(doorCenterX, doorH / 2 - 0.3, doorThick / 2 + 0.072);
  const trimBot = trimTop.clone();
  trimBot.position.y = -doorH / 2 + 0.3;
  doorPivot.add(trimTop, trimBot);

  // Hex chrome mounting bolts at corners of fascia
  const hexGeo = track(new THREE.CylinderGeometry(0.05, 0.05, 0.045, 6));
  hexGeo.rotateX(Math.PI / 2);
  [
    [-0.88, 1.08],
    [0.88, 1.08],
    [-0.88, -1.08],
    [0.88, -1.08],
  ].forEach(([rx, ry]) => {
    const bolt = new THREE.Mesh(hexGeo, chromeMat);
    bolt.position.set(doorCenterX + rx, ry, doorThick / 2 + 0.07);
    doorPivot.add(bolt);
  });

  // 3 Heavy Machined Chrome Locking Bolts along right door edge (with inner recessed collars!)
  const boltGeo = track(new THREE.CylinderGeometry(0.092, 0.092, 0.44, 24));
  boltGeo.rotateZ(Math.PI / 2);
  const sleeveGeo = track(new THREE.CylinderGeometry(0.118, 0.118, 0.08, 24));
  sleeveGeo.rotateZ(Math.PI / 2);
  [-0.8, 0, 0.8].forEach((by) => {
    const bolt = new THREE.Mesh(boltGeo, chromeMat);
    bolt.position.set(2.534, by, -0.04);
    doorPivot.add(bolt);
    lockingBolts.push(bolt);

    const sleeve = new THREE.Mesh(sleeveGeo, brushedSteelDarkMat);
    sleeve.position.set(doorCenterX + doorW / 2 - 0.01, by, -0.04);
    doorPivot.add(sleeve);
  });

  // Digital Backlit Keypad Module (Upper Left of Fascia)
  const kpFrameShape = makeRoundedRectShape(0.68, 0.96, 0.06);
  const kpFrameGeo = track(
    new THREE.ExtrudeGeometry(kpFrameShape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.016,
      bevelSegments: 3,
    })
  );
  kpFrameGeo.center();
  const kpFrame = new THREE.Mesh(kpFrameGeo, chromeMat);
  kpFrame.position.set(doorCenterX - 0.48, 0.64, doorThick / 2 + 0.08);
  doorPivot.add(kpFrame);

  const kpFace = new THREE.Mesh(track(new THREE.PlaneGeometry(0.56, 0.84)), keypadMat);
  kpFace.position.set(doorCenterX - 0.48, 0.64, doorThick / 2 + 0.125);
  doorPivot.add(kpFace);

  // Status LED Ring above keypad
  const ledRingGeo = track(new THREE.TorusGeometry(0.065, 0.018, 12, 24));
  const ledRing = new THREE.Mesh(ledRingGeo, chromeMat);
  ledRing.position.set(doorCenterX + 0.48, 1.06, doorThick / 2 + 0.085);
  doorPivot.add(ledRing);

  const ledGeo = track(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 18));
  ledGeo.rotateX(Math.PI / 2);
  const ledMesh = new THREE.Mesh(ledGeo, statusLedMat);
  ledMesh.position.set(doorCenterX + 0.48, 1.06, doorThick / 2 + 0.08);
  doorPivot.add(ledMesh);

  // Precision Mechanical Combination Dial (Upper Right of Fascia)
  const dialRingGeo = track(new THREE.CylinderGeometry(0.39, 0.42, 0.06, 48));
  dialRingGeo.rotateX(Math.PI / 2);
  const dialPlate = new THREE.Mesh(dialRingGeo, [chromeMat, dialFaceMat, chromeMat]);
  dialPlate.position.set(doorCenterX + 0.46, 0.56, doorThick / 2 + 0.085);
  doorPivot.add(dialPlate);

  dialKnob.position.set(doorCenterX + 0.46, 0.56, doorThick / 2 + 0.16);
  const knobProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.22, 0),
    new THREE.Vector2(0.19, 0.09),
    new THREE.Vector2(0.15, 0.14),
    new THREE.Vector2(0, 0.14),
  ];
  const knobMesh = new THREE.Mesh(track(new THREE.LatheGeometry(knobProfile, 32)), chromeMat);
  knobMesh.rotation.x = Math.PI / 2;
  dialKnob.add(knobMesh);
  const knobLine = new THREE.Mesh(track(new THREE.BoxGeometry(0.036, 0.13, 0.03)), cobaltMat);
  knobLine.position.set(0, 0.06, 0.145);
  dialKnob.add(knobLine);
  doorPivot.add(dialKnob);

  // Sculpted 5-Spoke Lathe-Machined Stainless Bank-Vault Wheel (Center-Lower Door)
  wheelGroup.position.set(doorCenterX, -0.44, doorThick / 2 + 0.28);

  const hubProfile = [
    new THREE.Vector2(0, -0.18),
    new THREE.Vector2(0.28, -0.18),
    new THREE.Vector2(0.22, -0.05),
    new THREE.Vector2(0.19, 0.04),
    new THREE.Vector2(0.15, 0.09),
    new THREE.Vector2(0, 0.09),
  ];
  const hubMesh = new THREE.Mesh(track(new THREE.LatheGeometry(hubProfile, 32)), chromeMat);
  hubMesh.rotation.x = Math.PI / 2;
  wheelGroup.add(hubMesh);

  const hubCap = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.11, 0.11, 0.035, 24)).rotateX(Math.PI / 2),
    cobaltMat
  );
  hubCap.position.z = 0.095;
  wheelGroup.add(hubCap);

  const rimGeo = track(new THREE.TorusGeometry(0.56, 0.052, 20, 56));
  wheelGroup.add(new THREE.Mesh(rimGeo, chromeMat));

  const spokeGeo = track(new THREE.CylinderGeometry(0.036, 0.046, 0.44, 16));
  const gripGeo = track(new THREE.CapsuleGeometry(0.048, 0.11, 8, 16));
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    const arm = new THREE.Group();
    const sp = new THREE.Mesh(spokeGeo, chromeMat);
    sp.position.y = 0.34;
    const grip = new THREE.Mesh(gripGeo, chromeMat);
    grip.position.set(0, 0.62, 0.045);
    grip.rotation.x = Math.PI / 2;
    arm.add(sp, grip);
    arm.rotation.z = a;
    wheelGroup.add(arm);
  }
  doorPivot.add(wheelGroup);

  root.add(doorPivot);

  return {
    root,
    doorPivot,
    wheelGroup,
    dialKnob,
    lockingBolts,
    statusLedMat,
    interiorLight,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
