import * as THREE from 'three';

export interface ProceduralSurfaceSet {
  floorMap: THREE.CanvasTexture;
  floorBump: THREE.CanvasTexture;
  floorRoughness: THREE.CanvasTexture;
  stoneMap: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  carpetMap: THREE.CanvasTexture;
  stainedGlassMap: THREE.CanvasTexture;
  woodPanelMap: THREE.CanvasTexture;
  mistMap: THREE.CanvasTexture;
  moonMap: THREE.CanvasTexture;
  shadowDiscMap: THREE.CanvasTexture;
  grassMap: THREE.CanvasTexture;
  plankDeckMap: THREE.CanvasTexture;
  labTileMap: THREE.CanvasTexture;
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

// Deterministic pseudo-random so textures look crisp & consistent across reloads
function mulberry32(seed: number) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createGothicTextures(
  setting: 'transylvania' | 'ingolstadt' | 'london' | 'arctic',
  maxAnisotropy: number,
): ProceduralSurfaceSet {
  const rand = mulberry32(
    setting === 'transylvania'
      ? 1897
      : setting === 'ingolstadt'
        ? 1796
        : setting === 'london'
          ? 1899
          : 1797,
  );

  // 1. Wet Cobblestone / Flagstone Floor (Albedo + Bump + Roughness for realistic puddle sheen)
  const [fCanvas, fCtx] = makeCanvas(512);
  const [fbCanvas, fbCtx] = makeCanvas(512);
  const [frCanvas, frCtx] = makeCanvas(512);

  fCtx.fillStyle = setting === 'arctic' ? '#131e29' : '#0d0e12';
  fCtx.fillRect(0, 0, 512, 512);
  fbCtx.fillStyle = '#242424';
  fbCtx.fillRect(0, 0, 512, 512);
  frCtx.fillStyle = '#e5e5e5';
  frCtx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const cols = 8;
  const cellW = 512 / cols;
  const cellH = 512 / rows;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cellW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const tx = c * cellW + offset;
      const ty = r * cellH;
      const shade = Math.floor((rand() - 0.5) * 20);
      const isWet = rand() > 0.55;

      let cr = 34 + shade;
      let cg = 36 + shade;
      let cb = 44 + shade;
      if (setting === 'arctic') {
        cr = 38 + shade;
        cg = 56 + shade;
        cb = 76 + shade;
      } else if (setting === 'london') {
        cr = 38 + shade;
        cg = 34 + shade;
        cb = 30 + shade;
      } else if (setting === 'ingolstadt') {
        cr = 30 + shade;
        cg = 38 + shade;
        cb = 39 + shade;
      }

      fCtx.fillStyle = `rgb(${Math.max(10, cr - 10)}, ${Math.max(10, cg - 10)}, ${Math.max(10, cb - 10)})`;
      fCtx.fillRect(tx + 2, ty + 2, cellW - 4, cellH - 4);
      fCtx.fillStyle = `rgb(${cr}, ${cg}, ${cb})`;
      fCtx.fillRect(tx + 5, ty + 5, cellW - 10, cellH - 10);

      const bVal = 135 + shade * 2;
      fbCtx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
      fbCtx.fillRect(tx + 3, ty + 3, cellW - 6, cellH - 6);

      const rVal = isWet ? 70 + Math.floor(rand() * 35) : 175 + Math.floor(rand() * 45);
      frCtx.fillStyle = `rgb(${rVal}, ${rVal}, ${rVal})`;
      frCtx.fillRect(tx + 4, ty + 4, cellW - 8, cellH - 8);

      for (let i = 0; i < 18; i++) {
        const sx = tx + 5 + rand() * (cellW - 10);
        const sy = ty + 5 + rand() * (cellH - 10);
        fCtx.fillStyle =
          rand() > 0.65
            ? 'rgba(255,255,255,0.04)'
            : rand() > 0.35
              ? 'rgba(0,0,0,0.22)'
              : 'rgba(24,38,24,0.16)';
        fCtx.fillRect(sx, sy, 2 + rand() * 4, 2);
      }

      if (rand() > 0.6) {
        fCtx.strokeStyle = 'rgba(0,0,0,0.35)';
        fCtx.lineWidth = 1;
        fCtx.beginPath();
        fCtx.moveTo(tx + 10 + rand() * 20, ty + 8);
        fCtx.lineTo(tx + 14 + rand() * 28, ty + cellH - 8);
        fCtx.stroke();
      }
    }
  }

  for (let p = 0; p < 5; p++) {
    const px = rand() * 512;
    const py = rand() * 512;
    const pr = 36 + rand() * 55;
    const pGrad = frCtx.createRadialGradient(px, py, 4, px, py, pr);
    pGrad.addColorStop(0, 'rgba(26,26,26,0.95)');
    pGrad.addColorStop(1, 'rgba(26,26,26,0)');
    frCtx.fillStyle = pGrad;
    frCtx.beginPath();
    frCtx.arc(px, py, pr, 0, Math.PI * 2);
    frCtx.fill();

    const cGrad = fCtx.createRadialGradient(px, py, 4, px, py, pr);
    cGrad.addColorStop(0, 'rgba(8,10,14,0.45)');
    cGrad.addColorStop(1, 'rgba(8,10,14,0)');
    fCtx.fillStyle = cGrad;
    fCtx.beginPath();
    fCtx.arc(px, py, pr, 0, Math.PI * 2);
    fCtx.fill();
  }

  const floorMap = new THREE.CanvasTexture(fCanvas);
  floorMap.colorSpace = THREE.SRGBColorSpace;
  floorMap.wrapS = THREE.RepeatWrapping;
  floorMap.wrapT = THREE.RepeatWrapping;
  floorMap.repeat.set(7, 10);
  floorMap.anisotropy = maxAnisotropy;

  const floorBump = new THREE.CanvasTexture(fbCanvas);
  floorBump.wrapS = THREE.RepeatWrapping;
  floorBump.wrapT = THREE.RepeatWrapping;
  floorBump.repeat.set(7, 10);
  floorBump.anisotropy = maxAnisotropy;

  const floorRoughness = new THREE.CanvasTexture(frCanvas);
  floorRoughness.wrapS = THREE.RepeatWrapping;
  floorRoughness.wrapT = THREE.RepeatWrapping;
  floorRoughness.repeat.set(7, 10);
  floorRoughness.anisotropy = maxAnisotropy;

  // 2. Gothic Weathered Ashlar Masonry (Walls & Pillars)
  const [sCanvas, sCtx] = makeCanvas(512);
  const [sbCanvas, sbCtx] = makeCanvas(512);
  sCtx.fillStyle = setting === 'arctic' ? '#1c2a38' : '#14151a';
  sCtx.fillRect(0, 0, 512, 512);
  sbCtx.fillStyle = '#202020';
  sbCtx.fillRect(0, 0, 512, 512);

  for (let row = 0; row < 10; row++) {
    const ry = row * 51.2;
    const shift = (row % 2) * 48;
    for (let col = -1; col < 6; col++) {
      const rx = col * 96 + shift;
      const v = Math.floor(rand() * 18) - 6;
      sCtx.fillStyle =
        setting === 'arctic'
          ? `rgb(${44 + v}, ${62 + v}, ${82 + v})`
          : setting === 'london'
            ? `rgb(${42 + v}, ${38 + v}, ${35 + v})`
            : `rgb(${38 + v}, ${40 + v}, ${48 + v})`;
      sCtx.fillRect(rx + 3, ry + 3, 90, 45);
      sbCtx.fillStyle = `rgb(${155 + v * 2}, ${155 + v * 2}, ${155 + v * 2})`;
      sbCtx.fillRect(rx + 3, ry + 3, 90, 45);

      for (let k = 0; k < 6; k++) {
        const dx = rx + 8 + rand() * 76;
        sCtx.fillStyle = 'rgba(0,0,0,0.22)';
        sCtx.fillRect(dx, ry + 3, 2, 18 + rand() * 24);
      }
    }
  }
  const wallGrad = sCtx.createLinearGradient(0, 280, 0, 512);
  wallGrad.addColorStop(0, 'rgba(0,0,0,0)');
  wallGrad.addColorStop(1, setting === 'arctic' ? 'rgba(18,32,46,0.55)' : 'rgba(12,18,12,0.55)');
  sCtx.fillStyle = wallGrad;
  sCtx.fillRect(0, 280, 512, 232);

  const stoneMap = new THREE.CanvasTexture(sCanvas);
  stoneMap.colorSpace = THREE.SRGBColorSpace;
  stoneMap.wrapS = THREE.RepeatWrapping;
  stoneMap.wrapT = THREE.RepeatWrapping;
  stoneMap.anisotropy = maxAnisotropy;

  const stoneBump = new THREE.CanvasTexture(sbCanvas);
  stoneBump.wrapS = THREE.RepeatWrapping;
  stoneBump.wrapT = THREE.RepeatWrapping;
  stoneBump.anisotropy = maxAnisotropy;

  // 3. Ornate Worn Velvet Runner Carpet (with Gold Gothic Trim)
  const [cCanvas, cCtx] = makeCanvas(256);
  cCtx.fillStyle =
    setting === 'arctic'
      ? '#1d3247'
      : setting === 'ingolstadt'
        ? '#1a2e2c'
        : '#3d1218';
  cCtx.fillRect(0, 0, 256, 256);

  cCtx.fillStyle = '#8c6b32';
  cCtx.fillRect(10, 0, 8, 256);
  cCtx.fillRect(238, 0, 8, 256);
  cCtx.fillStyle = '#240b0e';
  cCtx.fillRect(22, 0, 4, 256);
  cCtx.fillRect(230, 0, 4, 256);

  for (let y = 0; y < 256; y += 32) {
    cCtx.strokeStyle = 'rgba(196, 155, 80, 0.16)';
    cCtx.lineWidth = 2;
    cCtx.beginPath();
    cCtx.moveTo(128, y + 4);
    cCtx.lineTo(156, y + 16);
    cCtx.lineTo(128, y + 28);
    cCtx.lineTo(100, y + 16);
    cCtx.closePath();
    cCtx.stroke();
  }
  for (let i = 0; i < 900; i++) {
    cCtx.fillStyle = rand() > 0.5 ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.04)';
    cCtx.fillRect(rand() * 256, rand() * 256, 2, 2);
  }
  const carpetMap = new THREE.CanvasTexture(cCanvas);
  carpetMap.colorSpace = THREE.SRGBColorSpace;
  carpetMap.wrapS = THREE.RepeatWrapping;
  carpetMap.wrapT = THREE.RepeatWrapping;
  carpetMap.repeat.set(1, 8);
  carpetMap.anisotropy = maxAnisotropy;

  // 4. Gothic Cathedral Rose Stained Glass Texture (Dracula Resurrection / Last Sanctuary)
  const [sgCanvas, sgCtx] = makeCanvas(256);
  sgCtx.fillStyle = '#0c0d14';
  sgCtx.fillRect(0, 0, 256, 256);
  const roseGrad = sgCtx.createRadialGradient(128, 92, 8, 128, 92, 82);
  if (setting === 'ingolstadt') {
    roseGrad.addColorStop(0, '#78ffe4');
    roseGrad.addColorStop(0.5, '#1f706b');
    roseGrad.addColorStop(1, '#102429');
  } else if (setting === 'arctic') {
    roseGrad.addColorStop(0, '#d2ecff');
    roseGrad.addColorStop(0.5, '#3b6a96');
    roseGrad.addColorStop(1, '#132136');
  } else {
    roseGrad.addColorStop(0, '#ffb45c');
    roseGrad.addColorStop(0.45, '#8f1f2b');
    roseGrad.addColorStop(0.8, '#263a66');
    roseGrad.addColorStop(1, '#10121f');
  }
  sgCtx.fillStyle = roseGrad;
  sgCtx.beginPath();
  sgCtx.arc(128, 92, 80, 0, Math.PI * 2);
  sgCtx.fill();

  // Lower lancet panes
  for (let l = 0; l < 3; l++) {
    const lx = 44 + l * 62;
    sgCtx.fillStyle = l === 1 ? 'rgba(166,42,50,0.72)' : 'rgba(54,88,142,0.68)';
    sgCtx.fillRect(lx, 172, 46, 76);
  }
  // Lead tracery mullions & rose spokes
  sgCtx.strokeStyle = '#0b0c10';
  sgCtx.lineWidth = 5;
  for (let s = 0; s < 12; s++) {
    const a = (s / 12) * Math.PI * 2;
    sgCtx.beginPath();
    sgCtx.moveTo(128, 92);
    sgCtx.lineTo(128 + Math.cos(a) * 80, 92 + Math.sin(a) * 80);
    sgCtx.stroke();
  }
  sgCtx.beginPath();
  sgCtx.arc(128, 92, 42, 0, Math.PI * 2);
  sgCtx.stroke();
  sgCtx.beginPath();
  sgCtx.arc(128, 92, 80, 0, Math.PI * 2);
  sgCtx.stroke();

  const stainedGlassMap = new THREE.CanvasTexture(sgCanvas);
  stainedGlassMap.colorSpace = THREE.SRGBColorSpace;
  stainedGlassMap.anisotropy = maxAnisotropy;

  // 5. Carved Dark Oak Grain Texture (Sarcophagi, Lecterns, Coffers)
  const [wCanvas, wCtx] = makeCanvas(256);
  wCtx.fillStyle = '#291a12';
  wCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    wCtx.fillStyle = rand() > 0.5 ? 'rgba(0,0,0,0.22)' : 'rgba(105,68,40,0.12)';
    wCtx.fillRect(0, y, 256, 1 + rand() * 2);
  }
  wCtx.strokeStyle = 'rgba(0,0,0,0.45)';
  wCtx.lineWidth = 4;
  wCtx.strokeRect(10, 10, 236, 236);
  const woodPanelMap = new THREE.CanvasTexture(wCanvas);
  woodPanelMap.colorSpace = THREE.SRGBColorSpace;
  woodPanelMap.anisotropy = maxAnisotropy;

  // 6. Soft Volumetric Mist Sprite Texture
  const [mCanvas, mCtx] = makeCanvas(128);
  const mGrad = mCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  mGrad.addColorStop(0, 'rgba(200, 212, 228, 0.32)');
  mGrad.addColorStop(0.5, 'rgba(170, 185, 205, 0.12)');
  mGrad.addColorStop(1, 'rgba(170, 185, 205, 0)');
  mCtx.fillStyle = mGrad;
  mCtx.fillRect(0, 0, 128, 128);
  const mistMap = new THREE.CanvasTexture(mCanvas);
  mistMap.colorSpace = THREE.SRGBColorSpace;

  // 7. Cratered Pale Moon + Smooth Radial Corona Halo
  const [mnCanvas, mnCtx] = makeCanvas(256);
  const corona = mnCtx.createRadialGradient(128, 128, 30, 128, 128, 124);
  if (setting === 'ingolstadt') {
    corona.addColorStop(0, 'rgba(170, 232, 218, 0.55)');
    corona.addColorStop(0.38, 'rgba(90, 175, 160, 0.2)');
    corona.addColorStop(1, 'rgba(30, 70, 68, 0)');
  } else {
    corona.addColorStop(0, 'rgba(218, 228, 245, 0.55)');
    corona.addColorStop(0.38, 'rgba(120, 148, 190, 0.2)');
    corona.addColorStop(1, 'rgba(40, 56, 84, 0)');
  }
  mnCtx.fillStyle = corona;
  mnCtx.fillRect(0, 0, 256, 256);

  mnCtx.save();
  mnCtx.beginPath();
  mnCtx.arc(128, 128, 36, 0, Math.PI * 2);
  mnCtx.clip();
  mnCtx.fillStyle = setting === 'ingolstadt' ? '#c2eee4' : '#e4ecf7';
  mnCtx.fillRect(90, 90, 76, 76);
  for (let c = 0; c < 14; c++) {
    const cx = 102 + rand() * 52;
    const cy = 102 + rand() * 52;
    const cr = 3 + rand() * 8;
    mnCtx.fillStyle = 'rgba(70, 82, 102, 0.28)';
    mnCtx.beginPath();
    mnCtx.arc(cx, cy, cr, 0, Math.PI * 2);
    mnCtx.fill();
  }
  mnCtx.restore();
  const moonMap = new THREE.CanvasTexture(mnCanvas);
  moonMap.colorSpace = THREE.SRGBColorSpace;

  // 8. Soft radial contact shadow disc
  const [shCanvas, shCtx] = makeCanvas(128);
  const grad = shCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.88)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.4)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 128, 128);
  const shadowDiscMap = new THREE.CanvasTexture(shCanvas);
  shadowDiscMap.colorSpace = THREE.SRGBColorSpace;

  // 9. Lush Mossy Forest Floor (Werewolf Clearing — grass blades, clover, dirt & golden fallen leaves)
  const [gCanvas, gCtx] = makeCanvas(512);
  gCtx.fillStyle = '#1b3826';
  gCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 650; i++) {
    const gx = rand() * 512;
    const gy = rand() * 512;
    const gr = 10 + rand() * 28;
    const shade = rand();
    gCtx.fillStyle =
      shade > 0.68
        ? 'rgba(54, 108, 62, 0.35)'
        : shade > 0.35
          ? 'rgba(30, 68, 42, 0.42)'
          : 'rgba(66, 52, 34, 0.25)';
    gCtx.beginPath();
    gCtx.arc(gx, gy, gr, 0, Math.PI * 2);
    gCtx.fill();
  }
  // Tiny grass strokes
  for (let i = 0; i < 1600; i++) {
    const gx = rand() * 512;
    const gy = rand() * 512;
    gCtx.strokeStyle = rand() > 0.5 ? 'rgba(92, 168, 92, 0.45)' : 'rgba(20, 48, 28, 0.5)';
    gCtx.lineWidth = 1.5;
    gCtx.beginPath();
    gCtx.moveTo(gx, gy);
    gCtx.lineTo(gx + (rand() - 0.5) * 6, gy - 4 - rand() * 6);
    gCtx.stroke();
  }
  // Scattered golden-amber autumn leaves
  for (let i = 0; i < 110; i++) {
    const lx = rand() * 512;
    const ly = rand() * 512;
    gCtx.fillStyle = rand() > 0.45 ? 'rgba(214, 148, 54, 0.65)' : 'rgba(176, 86, 44, 0.55)';
    gCtx.beginPath();
    gCtx.ellipse(lx, ly, 4 + rand() * 4, 2 + rand() * 2, rand() * Math.PI, 0, Math.PI * 2);
    gCtx.fill();
  }
  const grassMap = new THREE.CanvasTexture(gCanvas);
  grassMap.colorSpace = THREE.SRGBColorSpace;
  grassMap.wrapS = THREE.RepeatWrapping;
  grassMap.wrapT = THREE.RepeatWrapping;
  grassMap.repeat.set(5, 5);
  grassMap.anisotropy = maxAnisotropy;

  // 10. Warm Honey-Oak Ship Plank Deck (Demeter Schooner — distinct planks, caulked seams & iron nails)
  const [pCanvas, pCtx] = makeCanvas(512);
  pCtx.fillStyle = '#4a2e1a';
  pCtx.fillRect(0, 0, 512, 512);
  const plankCount = 12;
  const plankW = 512 / plankCount;
  for (let i = 0; i < plankCount; i++) {
    const px = i * plankW;
    const tone = Math.floor((rand() - 0.5) * 28);
    pCtx.fillStyle = `rgb(${124 + tone}, ${82 + Math.floor(tone * 0.7)}, ${48 + Math.floor(tone * 0.5)})`;
    pCtx.fillRect(px + 2, 0, plankW - 4, 512);
    // Wood grain streaks
    for (let s = 0; s < 26; s++) {
      pCtx.fillStyle = rand() > 0.5 ? 'rgba(55, 30, 14, 0.22)' : 'rgba(212, 162, 108, 0.14)';
      pCtx.fillRect(px + 3 + rand() * (plankW - 8), rand() * 512, 1.5, 45 + rand() * 90);
    }
    // Horizontal butt-joints & iron nails
    const jointY = Math.floor(rand() * 380) + 60;
    pCtx.fillStyle = '#24140a';
    pCtx.fillRect(px, jointY, plankW, 3);
    pCtx.fillRect(px, 0, 3, 512);
    pCtx.fillStyle = '#1b1b1e';
    for (const ny of [jointY - 9, jointY + 11]) {
      pCtx.beginPath();
      pCtx.arc(px + 9, ny, 2.2, 0, Math.PI * 2);
      pCtx.arc(px + plankW - 9, ny, 2.2, 0, Math.PI * 2);
      pCtx.fill();
    }
  }
  const plankDeckMap = new THREE.CanvasTexture(pCanvas);
  plankDeckMap.colorSpace = THREE.SRGBColorSpace;
  plankDeckMap.wrapS = THREE.RepeatWrapping;
  plankDeckMap.wrapT = THREE.RepeatWrapping;
  plankDeckMap.repeat.set(3, 5);
  plankDeckMap.anisotropy = maxAnisotropy;

  // 11. Industrial Steel Lab Grid Tiles (Frankenstein Lab — riveted slate plates & glowing cyan grooves)
  const [lCanvas, lCtx] = makeCanvas(512);
  lCtx.fillStyle = '#0e2226';
  lCtx.fillRect(0, 0, 512, 512);
  const grid = 4;
  const tile = 512 / grid;
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const tx = c * tile;
      const ty = r * tile;
      const v = Math.floor((rand() - 0.5) * 16);
      lCtx.fillStyle = `rgb(${38 + v}, ${62 + v}, ${70 + v})`;
      lCtx.fillRect(tx + 4, ty + 4, tile - 8, tile - 8);
      lCtx.strokeStyle = 'rgba(72, 232, 206, 0.35)';
      lCtx.lineWidth = 2;
      lCtx.strokeRect(tx + 4, ty + 4, tile - 8, tile - 8);
      // Inner diamond steel plate pattern
      lCtx.strokeStyle = 'rgba(180, 235, 235, 0.14)';
      lCtx.lineWidth = 2;
      lCtx.beginPath();
      lCtx.moveTo(tx + 18, ty + tile / 2);
      lCtx.lineTo(tx + tile / 2, ty + 18);
      lCtx.lineTo(tx + tile - 18, ty + tile / 2);
      lCtx.lineTo(tx + tile / 2, ty + tile - 18);
      lCtx.closePath();
      lCtx.stroke();
      // Corner rivets
      lCtx.fillStyle = '#8cb4b8';
      for (const [rx, ry] of [
        [tx + 12, ty + 12],
        [tx + tile - 12, ty + 12],
        [tx + 12, ty + tile - 12],
        [tx + tile - 12, ty + tile - 12],
      ]) {
        lCtx.beginPath();
        lCtx.arc(rx, ry, 3, 0, Math.PI * 2);
        lCtx.fill();
      }
    }
  }
  const labTileMap = new THREE.CanvasTexture(lCanvas);
  labTileMap.colorSpace = THREE.SRGBColorSpace;
  labTileMap.wrapS = THREE.RepeatWrapping;
  labTileMap.wrapT = THREE.RepeatWrapping;
  labTileMap.repeat.set(4, 6);
  labTileMap.anisotropy = maxAnisotropy;

  return {
    floorMap,
    floorBump,
    floorRoughness,
    stoneMap,
    stoneBump,
    carpetMap,
    stainedGlassMap,
    woodPanelMap,
    mistMap,
    moonMap,
    shadowDiscMap,
    grassMap,
    plankDeckMap,
    labTileMap,
  };
}
