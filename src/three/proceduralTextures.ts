import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function createPcbTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const [c, ctx] = makeCanvas(512, 1024);
  const [ec, ectx] = makeCanvas(512, 1024);
  const [rc, rctx] = makeCanvas(512, 1024);

  // Dark metallic emerald-slate solder mask base
  const grad = ctx.createLinearGradient(0, 0, 512, 1024);
  grad.addColorStop(0, '#072226');
  grad.addColorStop(0.5, '#0b3634');
  grad.addColorStop(1, '#061c22');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 1024);

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, 512, 1024);

  rctx.fillStyle = '#5a5a5a';
  rctx.fillRect(0, 0, 512, 1024);

  // Subtle fiberglass weave grid
  ctx.strokeStyle = 'rgba(20, 90, 82, 0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 512; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 1024);
    ctx.stroke();
  }
  for (let j = 0; j < 1024; j += 16) {
    ctx.beginPath();
    ctx.moveTo(0, j);
    ctx.lineTo(512, j);
    ctx.stroke();
  }

  // Gold PCB border trace
  ctx.strokeStyle = '#d4a64a';
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 24, 464, 976);

  // Copper/gold routing traces
  const traces: Array<[number, number][]> = [
    [[70, 90], [70, 260], [180, 340], [180, 480]],
    [[110, 90], [110, 220], [220, 310], [220, 480]],
    [[440, 120], [440, 300], [330, 380], [330, 480]],
    [[400, 120], [400, 260], [295, 345], [295, 480]],
    [[70, 560], [70, 740], [150, 820], [150, 940]],
    [[140, 560], [140, 680], [210, 740], [210, 920]],
    [[370, 560], [370, 710], [315, 765], [315, 920]],
    [[430, 560], [430, 760], [360, 840], [360, 940]],
    [[256, 150], [256, 360]],
    [[165, 210], [345, 210]],
    [[90, 410], [160, 410]],
    [[352, 410], [422, 410]],
    [[105, 650], [180, 650]],
    [[332, 650], [410, 650]],
  ];

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ectx.lineCap = 'round';
  ectx.lineJoin = 'round';
  rctx.lineCap = 'round';

  traces.forEach((pts, idx) => {
    ctx.strokeStyle = idx % 3 === 0 ? '#e6be6a' : '#1fa69a';
    ctx.lineWidth = idx % 2 === 0 ? 5 : 3;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();

    if (idx % 2 === 0) {
      ectx.strokeStyle = '#1878c9';
      ectx.lineWidth = 3;
      ectx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ectx.moveTo(x, y) : ectx.lineTo(x, y)));
      ectx.stroke();
    }

    rctx.strokeStyle = '#222222';
    rctx.lineWidth = 5;
    rctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? rctx.moveTo(x, y) : rctx.lineTo(x, y)));
    rctx.stroke();
  });

  // RF spiral meander antenna near top
  ctx.strokeStyle = '#e8c16b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(110, 140);
  for (let i = 0; i < 6; i++) {
    const x = 110 + i * 52;
    ctx.lineTo(x, 66);
    ctx.lineTo(x + 26, 66);
    ctx.lineTo(x + 26, 140);
  }
  ctx.stroke();

  // Gold vias & solder pads
  const vias = [
    [70, 90], [110, 90], [440, 120], [400, 120],
    [70, 560], [140, 560], [370, 560], [430, 560],
    [150, 940], [210, 920], [315, 920], [360, 940],
    [95, 290], [415, 290], [95, 760], [415, 760],
    [256, 150], [165, 210], [345, 210],
  ];
  vias.forEach(([x, y]) => {
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#03071E';
    ctx.beginPath();
    ctx.arc(x, y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  });

  // Silkscreen markings
  ctx.fillStyle = 'rgba(226, 242, 255, 0.85)';
  ctx.font = 'bold 26px "Space Grotesk", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LOCKNESIA', 256, 270);
  ctx.font = '600 16px monospace';
  ctx.fillStyle = 'rgba(56, 189, 248, 0.9)';
  ctx.fillText('IMMO-PRO RF433', 256, 298);
  ctx.fillText('CR2032 3V', 256, 906);

  ectx.fillStyle = '#38bdf8';
  ectx.font = '600 16px monospace';
  ectx.textAlign = 'center';
  ectx.fillText('IMMO-PRO RF433', 256, 298);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const emissiveMap = new THREE.CanvasTexture(ec);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, emissiveMap, roughnessMap };
}

export function createBrushedMetalTexture(maxAnisotropy: number): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 2) {
    const shade = 112 + Math.floor(Math.sin(y * 1.7) * 14 + Math.random() * 24);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, 512, 1.5);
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

export function createBatteryTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const g = ctx.createRadialGradient(256, 256, 20, 256, 256, 256);
  g.addColorStop(0, '#f1f5f9');
  g.addColorStop(0.65, '#cbd5e1');
  g.addColorStop(0.92, '#94a3b8');
  g.addColorStop(1, '#64748b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle concentric lathe rings
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  for (let r = 30; r < 245; r += 8) {
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.font = 'bold 46px "Space Grotesk", sans-serif';
  ctx.fillText('CR2032', 256, 236);
  ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('3V LITHIUM', 256, 286);
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('+', 256, 152);
  ctx.font = '600 20px monospace';
  ctx.fillStyle = '#334155';
  ctx.fillText('LOCKNESIA CELL', 256, 355);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export type ButtonIconKind = 'lock' | 'unlock' | 'trunk';

export function createButtonIconTexture(
  kind: ButtonIconKind,
  maxAnisotropy: number
): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(256, 256);
  const [ec, ectx] = makeCanvas(256, 256);

  ctx.fillStyle = '#111936';
  ctx.fillRect(0, 0, 256, 256);

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, 256, 256);

  const drawIcon = (target: CanvasRenderingContext2D, color: string) => {
    target.strokeStyle = color;
    target.fillStyle = color;
    target.lineWidth = 12;
    target.lineCap = 'round';
    target.lineJoin = 'round';

    if (kind === 'lock') {
      // Closed padlock body + shackle
      target.beginPath();
      target.roundRect(78, 118, 100, 78, 16);
      target.stroke();
      target.beginPath();
      target.arc(128, 112, 30, Math.PI, 0, false);
      target.stroke();
      target.beginPath();
      target.arc(128, 150, 9, 0, Math.PI * 2);
      target.fill();
      target.beginPath();
      target.moveTo(128, 156);
      target.lineTo(128, 174);
      target.stroke();
    } else if (kind === 'unlock') {
      // Open padlock body + shifted shackle
      target.beginPath();
      target.roundRect(78, 120, 100, 76, 16);
      target.stroke();
      target.beginPath();
      target.arc(146, 104, 30, Math.PI, 0, false);
      target.stroke();
      target.beginPath();
      target.moveTo(176, 104);
      target.lineTo(176, 122);
      target.stroke();
      target.beginPath();
      target.arc(128, 154, 9, 0, Math.PI * 2);
      target.fill();
    } else {
      // Car trunk / hatchback open icon
      target.beginPath();
      target.moveTo(48, 164);
      target.lineTo(66, 118);
      target.lineTo(138, 118);
      target.lineTo(174, 148);
      target.lineTo(208, 148);
      target.lineTo(208, 168);
      target.lineTo(48, 168);
      target.closePath();
      target.stroke();
      // Open lid arc
      target.beginPath();
      target.moveTo(140, 116);
      target.lineTo(178, 76);
      target.stroke();
      // Wheels
      target.beginPath();
      target.arc(88, 172, 16, 0, Math.PI * 2);
      target.stroke();
      target.beginPath();
      target.arc(178, 172, 16, 0, Math.PI * 2);
      target.stroke();
    }
  };

  drawIcon(ctx, '#bae6fd');
  drawIcon(ectx, '#38bdf8');

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const emissiveMap = new THREE.CanvasTexture(ec);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = maxAnisotropy;
  return { map, emissiveMap };
}

export function createEmblemTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#0c1530';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(128, 128, 96, 0, Math.PI * 2);
  ctx.stroke();

  // Minimal padlock emblem
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(86, 122, 84, 62, 14);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(128, 116, 26, Math.PI, 0, false);
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(128, 148, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(124, 152, 8, 16);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}
