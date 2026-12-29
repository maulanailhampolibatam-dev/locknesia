import * as THREE from 'three';

export interface WatchRig {
  root: THREE.Group;
  crystalGroup: THREE.Group;
  dialGroup: THREE.Group;
  movementGroup: THREE.Group;
  caseGroup: THREE.Group;
  balanceGear: THREE.Group;
  escGear: THREE.Group;
  hourHand: THREE.Group;
  minuteHand: THREE.Group;
  secondHand: THREE.Group;
  subSecondHand: THREE.Group;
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
 * Fine 316L directional satin-brushed stainless steel texture set.
 * Realistic linear micro-grains + subtle tonal variation for crisp specular streaks.
 */
function createSatinSteelTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 512;
  const cMap = document.createElement('canvas');
  cMap.width = w;
  cMap.height = h;
  const ctxM = cMap.getContext('2d')!;

  const cBump = document.createElement('canvas');
  cBump.width = w;
  cBump.height = h;
  const ctxB = cBump.getContext('2d')!;

  const cRough = document.createElement('canvas');
  cRough.width = w;
  cRough.height = h;
  const ctxR = cRough.getContext('2d')!;

  ctxM.fillStyle = '#cdd5e0';
  ctxM.fillRect(0, 0, w, h);

  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, w, h);

  ctxR.fillStyle = '#484848';
  ctxR.fillRect(0, 0, w, h);

  // Horizontal brushed hairline streaks (pseudo-random deterministic pattern)
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 2400; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const len = 30 + rand() * 140;
    const thick = 0.5 + rand() * 1.4;
    const delta = (rand() - 0.5) * 44;

    const mv = Math.max(165, Math.min(238, Math.round(206 + delta * 0.7)));
    ctxM.fillStyle = `rgba(${mv}, ${mv + 4}, ${Math.min(255, mv + 10)}, ${0.22 + rand() * 0.28})`;
    ctxM.fillRect(x, y, len, thick);

    const bv = Math.max(60, Math.min(200, Math.round(128 + delta * 1.4)));
    ctxB.fillStyle = `rgba(${bv}, ${bv}, ${bv}, 0.38)`;
    ctxB.fillRect(x, y, len, thick);

    const rv = Math.max(38, Math.min(125, Math.round(74 - delta * 0.8)));
    ctxR.fillStyle = `rgba(${rv}, ${rv}, ${rv}, 0.32)`;
    ctxR.fillRect(x, y, len, thick);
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

/**
 * Engraved brushed ceramic/steel tachymeter bezel ring texture.
 */
function createBezelTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#070b18';
  ctx.fillRect(0, 0, size, size);

  // Subtle concentric lathe rings on bezel insert
  for (let r = 385; r < 508; r += 3) {
    ctx.strokeStyle = r % 6 === 0 ? 'rgba(148, 163, 184, 0.08)' : 'rgba(255, 255, 255, 0.03)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Crisp inner/outer hairline borders
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 410, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 492, 0, Math.PI * 2);
  ctx.stroke();

  // Tachymeter scale marks & crisp numerals
  const marks: Array<[number, string]> = [
    [0, '60'], [30, '65'], [60, '70'], [90, '75'], [120, '80'],
    [150, '90'], [180, '100'], [210, '120'], [240, '150'], [270, '200'],
    [300, '300'], [330, '400'],
  ];

  marks.forEach(([deg, label]) => {
    const a = ((deg - 90) * Math.PI) / 180;
    const tx = cx + Math.cos(a) * 452;
    const ty = cy + Math.sin(a) * 452;

    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = deg === 0 ? '#38BDF8' : '#E2E8F0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 28px "Space Grotesk", sans-serif';
    ctx.fillText(label, 0, 0);
    ctx.restore();
  });

  // 60 fine perimeter dots/ticks
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    if (i % 5 === 0) continue;
    ctx.fillStyle = 'rgba(203, 213, 225, 0.55)';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 452, cy + Math.sin(a) * 452, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Inverted triangle pip at 12 o'clock
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 418);
  ctx.lineTo(cx - 12, cy - 438);
  ctx.lineTo(cx + 12, cy - 438);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Luxury sunburst midnight-cobalt chronograph dial with guilloché sub-dials.
 */
function createWatchDialTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  // Deep dramatic navy-to-obsidian radial sunburst
  const grad = ctx.createRadialGradient(cx - 90, cy - 130, 20, cx, cy, 512);
  grad.addColorStop(0, '#173896');
  grad.addColorStop(0.28, '#0b1e5c');
  grad.addColorStop(0.62, '#040c29');
  grad.addColorStop(1, '#01040e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Fine radial sunburst light rays
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 360; i++) {
    ctx.rotate(Math.PI / 180);
    const wave = Math.abs(Math.sin(((i - 35) * Math.PI) / 90));
    const alpha = 0.015 + wave * 0.065;
    ctx.strokeStyle = `rgba(186, 230, 253, ${alpha.toFixed(3)})`;
    ctx.lineWidth = i % 2 === 0 ? 1.8 : 1.0;
    ctx.beginPath();
    ctx.moveTo(40, 0);
    ctx.lineTo(506, 0);
    ctx.stroke();
  }
  ctx.restore();

  // Outer minute chapter ring
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 476, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 444, 0, Math.PI * 2);
  ctx.stroke();

  // 60 crisp minute ticks
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const isHour = i % 5 === 0;
    const rOut = 470;
    const rIn = isHour ? 430 : 452;
    ctx.strokeStyle = i === 0 ? '#38BDF8' : isHour ? '#F8FAFC' : 'rgba(226, 232, 240, 0.6)';
    ctx.lineWidth = isHour ? 5.5 : 2.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
    ctx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
    ctx.stroke();
  }

  // Three recessed guilloché chronograph sub-dials
  const subDials: Array<[number, number, string]> = [
    [cx - 196, cy + 8, '60'],
    [cx + 196, cy + 8, '24'],
    [cx, cy + 198, '30'],
  ];

  subDials.forEach(([sx, sy, label]) => {
    const sg = ctx.createRadialGradient(sx, sy, 6, sx, sy, 108);
    sg.addColorStop(0, '#020618');
    sg.addColorStop(0.84, '#07143b');
    sg.addColorStop(1, '#334155');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sx, sy, 108, 0, Math.PI * 2);
    ctx.fill();

    // Metallic rim ring
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.72)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx, sy, 108, 0, Math.PI * 2);
    ctx.stroke();

    // Concentric lathe texture inside sub-dial
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.16)';
    ctx.lineWidth = 1.4;
    for (let r = 20; r < 98; r += 8) {
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (let j = 0; j < 12; j++) {
      const a = (j / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.strokeStyle = j % 3 === 0 ? '#38BDF8' : 'rgba(241, 245, 249, 0.75)';
      ctx.lineWidth = j % 3 === 0 ? 4 : 2.2;
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(a) * 80, sy + Math.sin(a) * 80);
      ctx.lineTo(sx + Math.cos(a) * 98, sy + Math.sin(a) * 98);
      ctx.stroke();
    }

    ctx.fillStyle = '#E0F2FE';
    ctx.textAlign = 'center';
    ctx.font = '700 22px "Space Grotesk", sans-serif';
    ctx.fillText(label, sx, sy - 44);
  });

  // Crisp Swiss-style dial branding
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = '700 46px "Space Grotesk", sans-serif';
  ctx.fillText('LOCKNESIA', cx, cy - 188);

  ctx.fillStyle = '#38BDF8';
  ctx.font = '600 21px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('AUTOMATIC · SERVICE', cx, cy - 140);

  ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('BATAM CHRONO', cx, cy + 368);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createGearMesh(
  outerRadius: number,
  innerRadius: number,
  teethCount: number,
  thickness: number,
  material: THREE.Material
): { geo: THREE.ExtrudeGeometry; mesh: THREE.Mesh } {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teethCount;
  for (let i = 0; i < teethCount; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.45;
    const a3 = a0 + step * 0.72;
    const rRoot = outerRadius * 0.87;
    if (i === 0) {
      shape.moveTo(Math.cos(a0) * rRoot, Math.sin(a0) * rRoot);
    } else {
      shape.lineTo(Math.cos(a0) * rRoot, Math.sin(a0) * rRoot);
    }
    shape.lineTo(Math.cos(a1) * outerRadius, Math.sin(a1) * outerRadius);
    shape.lineTo(Math.cos(a2) * outerRadius, Math.sin(a2) * outerRadius);
    shape.lineTo(Math.cos(a3) * rRoot, Math.sin(a3) * rRoot);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, innerRadius, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geo.center();
  return { geo, mesh: new THREE.Mesh(geo, material) };
}

export function buildWatchRig(maxAnisotropy: number): WatchRig {
  const root = new THREE.Group();
  const caseGroup = new THREE.Group();
  const movementGroup = new THREE.Group();
  const dialGroup = new THREE.Group();
  const crystalGroup = new THREE.Group();
  const balanceGear = new THREE.Group();
  const escGear = new THREE.Group();

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const steelTex = createSatinSteelTextures(maxAnisotropy);
  const bezelTex = createBezelTexture(maxAnisotropy);
  const dialTex = createWatchDialTexture(maxAnisotropy);
  track(steelTex.map);
  track(steelTex.bumpMap);
  track(steelTex.roughnessMap);
  track(bezelTex);
  track(dialTex);

  // Authentic 316L brushed stainless steel (warm cool-silver tone, realistic roughness map)
  const brushedSteelMat = track(
    new THREE.MeshPhysicalMaterial({
      map: steelTex.map,
      bumpMap: steelTex.bumpMap,
      bumpScale: 0.012,
      roughnessMap: steelTex.roughnessMap,
      color: 0xd9e1ec,
      metalness: 0.96,
      roughness: 0.28,
      clearcoat: 0.35,
      clearcoatRoughness: 0.2,
    })
  );

  // Mirror-polished 904L steel center links & chamfers (strong contrast against brushed flanks!)
  const polishedSteelMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4f7fb,
      metalness: 0.99,
      roughness: 0.08,
      clearcoat: 0.85,
      clearcoatRoughness: 0.05,
    })
  );

  // Dark satin gunmetal steel flanks & inner case liner
  const gunmetalMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x1c2538,
      metalness: 0.88,
      roughness: 0.32,
      bumpMap: steelTex.bumpMap,
      bumpScale: 0.008,
    })
  );

  // Engraved tachymeter bezel face
  const bezelFaceMat = track(
    new THREE.MeshPhysicalMaterial({
      map: bezelTex,
      metalness: 0.45,
      roughness: 0.22,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
    })
  );

  const cobaltAccentMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0a24e8,
      metalness: 0.82,
      roughness: 0.2,
      emissive: 0x0a24e8,
      emissiveIntensity: 0.32,
      clearcoat: 0.9,
    })
  );

  const brassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xdcb45c,
      metalness: 0.96,
      roughness: 0.2,
      bumpMap: steelTex.bumpMap,
      bumpScale: 0.006,
    })
  );

  const rubyMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xe11d48,
      metalness: 0.15,
      roughness: 0.08,
      emissive: 0x9f1239,
      emissiveIntensity: 0.45,
      clearcoat: 1.0,
    })
  );

  const dialMat = track(
    new THREE.MeshPhysicalMaterial({
      map: dialTex,
      metalness: 0.42,
      roughness: 0.42,
      clearcoat: 0.2,
      clearcoatRoughness: 0.35,
    })
  );

  const lumeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.75,
      metalness: 0.1,
      roughness: 0.32,
    })
  );

  const cyanSecondMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.65,
      metalness: 0.35,
      roughness: 0.2,
    })
  );

  // Ultra-clear anti-reflective sapphire glass — never washes out the dial!
  const sapphireMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.075,
      roughness: 0.03,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      depthWrite: false,
    })
  );

  // =========================================================
  // 1. HOLLOW MACHINED STAINLESS STEEL WATCH CASE (Never caps the dial!)
  // =========================================================
  const caseRingShape = new THREE.Shape();
  caseRingShape.absarc(0, 0, 1.44, 0, Math.PI * 2, false);
  const caseInnerHole = new THREE.Path();
  caseInnerHole.absarc(0, 0, 1.2, 0, Math.PI * 2, true);
  caseRingShape.holes.push(caseInnerHole);

  const caseGeo = track(
    new THREE.ExtrudeGeometry(caseRingShape, {
      depth: 0.48,
      bevelEnabled: true,
      bevelThickness: 0.055,
      bevelSize: 0.045,
      bevelSegments: 5,
      curveSegments: 64,
    })
  );
  caseGeo.center();
  const caseBody = new THREE.Mesh(caseGeo, brushedSteelMat);
  caseBody.castShadow = true;
  caseBody.receiveShadow = true;
  caseGroup.add(caseBody);

  // Polished chamfered side band around case middle
  const midFlankGeo = track(new THREE.TorusGeometry(1.48, 0.036, 16, 64));
  caseGroup.add(new THREE.Mesh(midFlankGeo, polishedSteelMat));

  // Brushed inner caseback plate sitting cleanly BEHIND the movement (z = -0.26)
  const caseBackGeo = track(new THREE.CylinderGeometry(1.26, 1.18, 0.08, 48));
  caseBackGeo.rotateX(Math.PI / 2);
  const caseBack = new THREE.Mesh(caseBackGeo, gunmetalMat);
  caseBack.position.z = -0.26;
  caseGroup.add(caseBack);

  // Cobalt anodized tension gasket seal ring inside case
  const gasketGeo = track(new THREE.TorusGeometry(1.2, 0.02, 12, 64));
  const gasket = new THREE.Mesh(gasketGeo, cobaltAccentMat);
  gasket.position.z = 0.14;
  caseGroup.add(gasket);

  // Sculpted rounded Crown Guards at 3 o'clock
  const guardShape = makeRoundedRectShape(0.28, 0.22, 0.09);
  const guardGeo = track(
    new THREE.ExtrudeGeometry(guardShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.03,
      bevelSegments: 4,
    })
  );
  guardGeo.center();
  const topGuard = new THREE.Mesh(guardGeo, brushedSteelMat);
  topGuard.position.set(1.48, 0.27, 0);
  topGuard.rotation.z = -0.24;
  const botGuard = new THREE.Mesh(guardGeo, brushedSteelMat);
  botGuard.position.set(1.48, -0.27, 0);
  botGuard.rotation.z = 0.24;
  caseGroup.add(topGuard, botGuard);

  // Knurled Screw-Down Crown (ridged cylinder teeth!)
  const crownBaseGeo = track(new THREE.CylinderGeometry(0.19, 0.19, 0.24, 24));
  crownBaseGeo.rotateZ(Math.PI / 2);
  const crown = new THREE.Mesh(crownBaseGeo, polishedSteelMat);
  crown.position.set(1.59, 0, 0);
  caseGroup.add(crown);

  // Knurling ribs around crown
  const ribGeo = track(new THREE.BoxGeometry(0.2, 0.022, 0.028));
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeo, gunmetalMat);
    rib.position.set(1.59, Math.sin(a) * 0.192, Math.cos(a) * 0.192);
    rib.rotation.x = -a;
    caseGroup.add(rib);
  }

  const crownTipGeo = track(new THREE.CylinderGeometry(0.145, 0.145, 0.036, 24));
  crownTipGeo.rotateZ(Math.PI / 2);
  const crownTip = new THREE.Mesh(crownTipGeo, cobaltAccentMat);
  crownTip.position.set(1.72, 0, 0);
  caseGroup.add(crownTip);

  // Two Sleek Turned Chronograph Pushers (2 & 4 o'clock)
  const pCollarGeo = track(new THREE.CylinderGeometry(0.115, 0.125, 0.14, 24));
  pCollarGeo.rotateZ(Math.PI / 2);
  const pCapGeo = track(new THREE.CylinderGeometry(0.125, 0.11, 0.15, 24));
  pCapGeo.rotateZ(Math.PI / 2);
  [1, -1].forEach((dir) => {
    const pusher = new THREE.Group();
    const col = new THREE.Mesh(pCollarGeo, brushedSteelMat);
    const cap = new THREE.Mesh(pCapGeo, polishedSteelMat);
    cap.position.x = 0.11;
    pusher.add(col, cap);
    pusher.position.set(1.38, dir * 0.68, 0);
    pusher.rotation.z = dir * 0.45;
    caseGroup.add(pusher);
  });

  // 4 Sculpted Tapered Rounded Lugs integrated seamlessly with case
  const lugShape = new THREE.Shape();
  lugShape.moveTo(-0.19, -0.34);
  lugShape.lineTo(0.19, -0.34);
  lugShape.quadraticCurveTo(0.16, 0.12, 0.11, 0.36);
  lugShape.lineTo(-0.11, 0.36);
  lugShape.quadraticCurveTo(-0.16, 0.12, -0.19, -0.34);
  const lugGeo = track(
    new THREE.ExtrudeGeometry(lugShape, {
      depth: 0.28,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.035,
      bevelSegments: 4,
      curveSegments: 16,
    })
  );
  lugGeo.center();

  const lugDefs: Array<[number, number, number, number]> = [
    [-0.64, 1.38, -0.04, 0.08],
    [0.64, 1.38, -0.04, -0.08],
    [-0.64, -1.38, -0.04, -0.08],
    [0.64, -1.38, -0.04, 0.08],
  ];
  lugDefs.forEach(([lx, ly, lz, rz]) => {
    const lug = new THREE.Mesh(lugGeo, brushedSteelMat);
    lug.position.set(lx, ly, lz);
    lug.rotation.z = rz;
    if (ly < 0) lug.rotation.x = Math.PI;
    caseGroup.add(lug);
  });

  // Seamless Curved Solid End-Links bridging between lugs
  const endLinkShape = makeRoundedRectShape(1.06, 0.34, 0.08);
  const endLinkGeo = track(
    new THREE.ExtrudeGeometry(endLinkShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.025,
      bevelSegments: 4,
    })
  );
  endLinkGeo.center();

  // Smooth Rounded Beveled Oyster 3-Piece Stainless Steel Bracelet Links
  const outerLinkShape = makeRoundedRectShape(0.32, 0.3, 0.075);
  const outerLinkGeo = track(
    new THREE.ExtrudeGeometry(outerLinkShape, {
      depth: 0.13,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.022,
      bevelSegments: 4,
    })
  );
  outerLinkGeo.center();

  const centerLinkShape = makeRoundedRectShape(0.4, 0.32, 0.08);
  const centerLinkGeo = track(
    new THREE.ExtrudeGeometry(centerLinkShape, {
      depth: 0.145,
      bevelEnabled: true,
      bevelThickness: 0.038,
      bevelSize: 0.022,
      bevelSegments: 4,
    })
  );
  centerLinkGeo.center();

  const pinGeo = track(new THREE.CylinderGeometry(0.036, 0.036, 1.06, 16));
  pinGeo.rotateZ(Math.PI / 2);

  [1, -1].forEach((dir) => {
    // Solid curved end-link nestled smoothly between the lugs
    const endLink = new THREE.Mesh(endLinkGeo, brushedSteelMat);
    endLink.position.set(0, dir * 1.46, -0.06);
    endLink.rotation.x = dir * 0.18;
    caseGroup.add(endLink);

    // 4 Articulated rounded Oyster bracelet links curving backward realistically!
    for (let i = 0; i < 4; i++) {
      const yPos = 1.78 + i * 0.295 - i * i * 0.024;
      const zCurve = -0.18 - i * 0.18 - i * i * 0.095;
      const xTilt = 0.34 + i * 0.28;
      const taper = 1 - i * 0.048;

      const linkRow = new THREE.Group();
      const mid = new THREE.Mesh(centerLinkGeo, polishedSteelMat);
      const l = new THREE.Mesh(outerLinkGeo, brushedSteelMat);
      l.position.x = -0.37;
      const r = new THREE.Mesh(outerLinkGeo, brushedSteelMat);
      r.position.x = 0.37;
      const pin = new THREE.Mesh(pinGeo, gunmetalMat);
      pin.position.set(0, -0.12 * dir, 0);
      linkRow.add(l, mid, r, pin);
      linkRow.scale.x = taper;
      linkRow.position.set(0, dir * yPos, zCurve);
      linkRow.rotation.x = dir * xTilt;
      caseGroup.add(linkRow);
    }
  });

  root.add(caseGroup);

  // =========================================================
  // 2. INTERNAL MECHANICAL MOVEMENT (Visible clearly on Explode!)
  // =========================================================
  const plateGeo = track(new THREE.CylinderGeometry(1.16, 1.16, 0.075, 48));
  plateGeo.rotateX(Math.PI / 2);
  movementGroup.add(new THREE.Mesh(plateGeo, gunmetalMat));

  const mainGearObj = createGearMesh(0.6, 0.18, 28, 0.055, brassMat);
  track(mainGearObj.geo);
  balanceGear.add(mainGearObj.mesh);
  const spokeGeo = track(new THREE.BoxGeometry(0.42, 0.048, 0.062));
  for (let s = 0; s < 3; s++) {
    const sp = new THREE.Mesh(spokeGeo, brassMat);
    sp.rotation.z = (s * Math.PI) / 3;
    balanceGear.add(sp);
  }
  const rubyGeo = track(new THREE.CylinderGeometry(0.065, 0.065, 0.08, 20));
  rubyGeo.rotateX(Math.PI / 2);
  balanceGear.add(new THREE.Mesh(rubyGeo, rubyMat));
  balanceGear.position.set(-0.28, 0.16, 0.065);
  movementGroup.add(balanceGear);

  const escObj = createGearMesh(0.36, 0.1, 18, 0.05, brushedSteelMat);
  track(escObj.geo);
  escGear.add(escObj.mesh);
  escGear.add(new THREE.Mesh(rubyGeo, rubyMat));
  escGear.position.set(0.48, -0.22, 0.075);
  movementGroup.add(escGear);

  const springBarrelGeo = track(new THREE.CylinderGeometry(0.35, 0.35, 0.085, 32));
  springBarrelGeo.rotateX(Math.PI / 2);
  const barrel = new THREE.Mesh(springBarrelGeo, brassMat);
  barrel.position.set(0.28, 0.48, 0.05);
  movementGroup.add(barrel);

  const bridgeGeo = track(new THREE.BoxGeometry(1.12, 0.2, 0.055));
  const bridge = new THREE.Mesh(bridgeGeo, brushedSteelMat);
  bridge.position.set(-0.1, -0.45, 0.09);
  bridge.rotation.z = 0.28;
  movementGroup.add(bridge);

  movementGroup.position.z = -0.02;
  root.add(movementGroup);

  // =========================================================
  // 3. DEEP SUNBURST DIAL, 3D APPLIED INDICES & TICKING HANDS (Front of hollow cavity!)
  // =========================================================
  const dialGeo = track(new THREE.CircleGeometry(1.19, 64));
  const dial = new THREE.Mesh(dialGeo, dialMat);
  dialGroup.add(dial);

  // Inner angled steel rehaut ring framing dial cleanly
  const rehautGeo = track(new THREE.TorusGeometry(1.18, 0.04, 16, 64));
  const rehaut = new THREE.Mesh(rehautGeo, polishedSteelMat);
  rehaut.position.z = 0.025;
  dialGroup.add(rehaut);

  // 12 Applied 3D Polished Stainless Steel Baton Indices with lume centers
  const batonGeo = track(new THREE.BoxGeometry(0.056, 0.18, 0.036));
  const baton12Geo = track(new THREE.BoxGeometry(0.074, 0.22, 0.04));
  const lumeStripGeo = track(new THREE.BoxGeometry(0.026, 0.12, 0.044));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const isMajor = i % 3 === 0;
    const r = 0.99;
    const holder = new THREE.Group();
    holder.add(new THREE.Mesh(i === 0 ? baton12Geo : batonGeo, polishedSteelMat));
    if (isMajor) {
      holder.add(new THREE.Mesh(lumeStripGeo, lumeMat));
    }
    holder.position.set(Math.sin(a) * r, Math.cos(a) * r, 0.022);
    holder.rotation.z = -a;
    dialGroup.add(holder);
  }

  // Bottom Chronograph Sub-dial Hand
  const subSecondHand = new THREE.Group();
  const subHandMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.018, 0.22, 0.016)), cyanSecondMat);
  subHandMesh.position.y = 0.085;
  subSecondHand.add(subHandMesh);
  subSecondHand.position.set(0, -0.455, 0.032);
  dialGroup.add(subSecondHand);

  // Hour Hand (Beveled Sword Style)
  const hourHand = new THREE.Group();
  const hMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.084, 0.66, 0.028)), polishedSteelMat);
  hMesh.position.y = 0.24;
  const hLume = new THREE.Mesh(track(new THREE.BoxGeometry(0.032, 0.36, 0.034)), lumeMat);
  hLume.position.y = 0.32;
  hourHand.add(hMesh, hLume);
  hourHand.position.z = 0.058;
  hourHand.rotation.z = Math.PI * 0.34;
  dialGroup.add(hourHand);

  // Minute Hand
  const minuteHand = new THREE.Group();
  const mMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.058, 0.94, 0.024)), polishedSteelMat);
  mMesh.position.y = 0.37;
  const mLume = new THREE.Mesh(track(new THREE.BoxGeometry(0.024, 0.48, 0.03)), lumeMat);
  mLume.position.y = 0.49;
  minuteHand.add(mMesh, mLume);
  minuteHand.position.z = 0.082;
  minuteHand.rotation.z = -Math.PI * 0.22;
  dialGroup.add(minuteHand);

  // Electric Cyan Sweeping Second Hand
  const secondHand = new THREE.Group();
  const sMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.024, 1.14, 0.016)), cyanSecondMat);
  sMesh.position.y = 0.35;
  const capGeo = track(new THREE.CylinderGeometry(0.068, 0.068, 0.058, 24));
  capGeo.rotateX(Math.PI / 2);
  secondHand.add(sMesh, new THREE.Mesh(capGeo, polishedSteelMat));
  secondHand.position.z = 0.106;
  dialGroup.add(secondHand);

  dialGroup.position.z = 0.15;
  root.add(dialGroup);

  // =========================================================
  // 4. ENGRAVED TACHYMETER BEZEL & ULTRA-CLEAR SAPPHIRE CRYSTAL
  // =========================================================
  // Stainless outer knurled bezel rim
  const bezelOuterGeo = track(new THREE.TorusGeometry(1.42, 0.088, 20, 64));
  crystalGroup.add(new THREE.Mesh(bezelOuterGeo, brushedSteelMat));

  // Engraved tachymeter flat ring insert (UV mapped cleanly!)
  const ringGeo = track(new THREE.RingGeometry(1.18, 1.42, 64));
  const rPos = ringGeo.attributes.position;
  const rUv = new Float32Array(rPos.count * 2);
  for (let i = 0; i < rPos.count; i++) {
    rUv[i * 2] = (rPos.getX(i) / 1.45 + 1) * 0.5;
    rUv[i * 2 + 1] = (rPos.getY(i) / 1.45 + 1) * 0.5;
  }
  ringGeo.setAttribute('uv', new THREE.BufferAttribute(rUv, 2));
  const bezelInsert = new THREE.Mesh(ringGeo, bezelFaceMat);
  bezelInsert.position.z = 0.07;
  crystalGroup.add(bezelInsert);

  // Subtle crystal disc so dial stays crystal-clear with authentic glare glint
  const glassGeo = track(new THREE.CircleGeometry(1.2, 64));
  const glass = new THREE.Mesh(glassGeo, sapphireMat);
  glass.position.z = 0.105;
  glass.renderOrder = 4;
  crystalGroup.add(glass);

  crystalGroup.position.z = 0.23;
  root.add(crystalGroup);

  return {
    root,
    caseGroup,
    movementGroup,
    dialGroup,
    crystalGroup,
    balanceGear,
    escGear,
    hourHand,
    minuteHand,
    secondHand,
    subSecondHand,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
