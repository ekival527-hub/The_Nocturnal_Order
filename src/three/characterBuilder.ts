import * as THREE from 'three';
import { HeroPersona } from '../game/inspirations';

export interface CharacterMaterialSet {
  skin: THREE.MeshStandardMaterial;
  cloak: THREE.MeshStandardMaterial;
  crimsonVelvet: THREE.MeshStandardMaterial;
  armor: THREE.MeshStandardMaterial;
  trim: THREE.MeshStandardMaterial;
  leather: THREE.MeshStandardMaterial;
  satchel: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  ironChain: THREE.MeshStandardMaterial;
  silver: THREE.MeshStandardMaterial;
  wingMembrane: THREE.MeshStandardMaterial;
  wingBone: THREE.MeshStandardMaterial;
  hairDark: THREE.MeshStandardMaterial;
  hairSilver: THREE.MeshStandardMaterial;
}

interface CachedTextures {
  paleSkinMap: THREE.CanvasTexture;
  creatureSkinMap: THREE.CanvasTexture;
  skinBump: THREE.CanvasTexture;
  clothMap: THREE.CanvasTexture;
  clothBump: THREE.CanvasTexture;
  velvetMap: THREE.CanvasTexture;
  leatherMap: THREE.CanvasTexture;
  armorMap: THREE.CanvasTexture;
}

let cachedTex: CachedTextures | null = null;

function makeTexCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return [c, c.getContext('2d')!];
}

function getCharacterTextures(): CachedTextures {
  if (cachedTex) return cachedTex;

  // 1. Pale aristocratic skin vs stitched creature skin
  const [psC, psCtx] = makeTexCanvas(256);
  const [csC, csCtx] = makeTexCanvas(256);
  const [sbC, sbCtx] = makeTexCanvas(256);

  psCtx.fillStyle = '#ddd3ce';
  psCtx.fillRect(0, 0, 256, 256);
  csCtx.fillStyle = '#8b9ba6';
  csCtx.fillRect(0, 0, 256, 256);
  sbCtx.fillStyle = '#808080';
  sbCtx.fillRect(0, 0, 256, 256);

  let seed = 4217;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 1600; i++) {
    const x = rnd() * 256;
    const y = rnd() * 256;
    const a = 0.04 + rnd() * 0.07;
    psCtx.fillStyle = rnd() > 0.5 ? `rgba(95,70,70,${a})` : `rgba(255,248,245,${a})`;
    psCtx.fillRect(x, y, 2, 2);

    csCtx.fillStyle = rnd() > 0.45 ? `rgba(42,58,64,${a * 1.6})` : `rgba(175,195,215,${a})`;
    csCtx.fillRect(x, y, 2.5, 2.5);

    const bv = 116 + Math.floor(rnd() * 26);
    sbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    sbCtx.fillRect(x, y, 2, 2);
  }

  // Faint veins & surgical patch lines on Creature skin
  csCtx.strokeStyle = 'rgba(72, 46, 108, 0.35)';
  csCtx.lineWidth = 1.6;
  for (let v = 0; v < 9; v++) {
    csCtx.beginPath();
    let vx = rnd() * 256;
    let vy = rnd() * 256;
    csCtx.moveTo(vx, vy);
    for (let s = 0; s < 5; s++) {
      vx += (rnd() - 0.5) * 32;
      vy += 12 + rnd() * 18;
      csCtx.lineTo(vx, vy);
    }
    csCtx.stroke();
  }

  // 2. Woven Victorian Cloth & Bump
  const [clC, clCtx] = makeTexCanvas(256);
  const [cbC, cbCtx] = makeTexCanvas(256);
  clCtx.fillStyle = '#14151c';
  clCtx.fillRect(0, 0, 256, 256);
  cbCtx.fillStyle = '#7c7c7c';
  cbCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    clCtx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.22)';
    clCtx.fillRect(0, y, 256, 2);
    cbCtx.fillStyle = y % 8 === 0 ? '#969696' : '#656565';
    cbCtx.fillRect(0, y, 256, 2);
  }
  for (let x = 0; x < 256; x += 4) {
    clCtx.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.16)';
    clCtx.fillRect(x, 0, 2, 256);
  }

  // 3. Crushed Crimson Velvet
  const [vlC, vlCtx] = makeTexCanvas(256);
  vlCtx.fillStyle = '#730c17';
  vlCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1200; i++) {
    vlCtx.fillStyle = rnd() > 0.5 ? 'rgba(180,26,42,0.18)' : 'rgba(26,2,6,0.25)';
    vlCtx.fillRect(rnd() * 256, rnd() * 256, 3, 2);
  }

  // 4. Aged Leather Grain
  const [ltC, ltCtx] = makeTexCanvas(256);
  ltCtx.fillStyle = '#291c16';
  ltCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    ltCtx.fillStyle = rnd() > 0.5 ? 'rgba(92,62,44,0.18)' : 'rgba(10,6,5,0.24)';
    ltCtx.fillRect(rnd() * 256, rnd() * 256, 4 + rnd() * 5, 2);
  }

  // 5. Brushed Dark Steel / Obsidian Armor
  const [arC, arCtx] = makeTexCanvas(256);
  arCtx.fillStyle = '#1b202b';
  arCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    arCtx.fillStyle = rnd() > 0.5 ? 'rgba(130,155,195,0.08)' : 'rgba(0,0,0,0.18)';
    arCtx.fillRect(0, y, 256, 1);
  }
  arCtx.strokeStyle = 'rgba(180,145,85,0.16)';
  arCtx.lineWidth = 2;
  arCtx.strokeRect(8, 8, 240, 240);

  const toTex = (canvas: HTMLCanvasElement, srgb = true) => {
    const t = new THREE.CanvasTexture(canvas);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    return t;
  };

  cachedTex = {
    paleSkinMap: toTex(psC),
    creatureSkinMap: toTex(csC),
    skinBump: toTex(sbC, false),
    clothMap: toTex(clC),
    clothBump: toTex(cbC, false),
    velvetMap: toTex(vlC),
    leatherMap: toTex(ltC),
    armorMap: toTex(arC),
  };
  return cachedTex;
}

export function createPersonaMaterials(persona: HeroPersona): CharacterMaterialSet {
  const tex = getCharacterTextures();
  const cloakTint =
    persona === 'crown_dracula'
      ? 0x16171f
      : persona === 'nocturnal_winged'
        ? 0x121621
        : 0x171a22;
  const trimTint = persona === 'crown_dracula' ? 0x61121a : 0x3b4d63;

  return {
    skin: new THREE.MeshStandardMaterial({
      map: persona === 'anatomy_creature' ? tex.creatureSkinMap : tex.paleSkinMap,
      bumpMap: tex.skinBump,
      bumpScale: 0.01,
      color: persona === 'anatomy_creature' ? 0x8ea4b0 : 0xcbbcb4,
      roughness: persona === 'anatomy_creature' ? 0.66 : 0.68,
      metalness: 0.03,
    }),
    cloak: new THREE.MeshStandardMaterial({
      map: tex.clothMap,
      bumpMap: tex.clothBump,
      bumpScale: 0.012,
      color: cloakTint,
      roughness: 0.84,
      metalness: 0.08,
      side: THREE.DoubleSide,
    }),
    crimsonVelvet: new THREE.MeshStandardMaterial({
      map: tex.velvetMap,
      color: 0x8b111e,
      emissive: 0x2d0409,
      emissiveIntensity: 0.28,
      roughness: 0.72,
      metalness: 0.06,
      side: THREE.DoubleSide,
    }),
    armor: new THREE.MeshStandardMaterial({
      map: tex.armorMap,
      bumpMap: tex.clothBump,
      bumpScale: 0.008,
      color: persona === 'nocturnal_winged' ? 0x252d3d : 0x212631,
      roughness: 0.34,
      metalness: 0.68,
    }),
    trim: new THREE.MeshStandardMaterial({
      map: tex.clothMap,
      color: trimTint,
      roughness: 0.55,
      metalness: 0.28,
    }),
    leather: new THREE.MeshStandardMaterial({
      map: tex.leatherMap,
      bumpMap: tex.clothBump,
      bumpScale: 0.01,
      color: 0x2b1d17,
      roughness: 0.66,
      metalness: 0.14,
    }),
    satchel: new THREE.MeshStandardMaterial({
      map: tex.leatherMap,
      color: 0x70482b,
      roughness: 0.72,
      metalness: 0.1,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xdba94e,
      roughness: 0.24,
      metalness: 0.9,
    }),
    ironChain: new THREE.MeshStandardMaterial({
      color: 0x525b69,
      roughness: 0.32,
      metalness: 0.88,
    }),
    silver: new THREE.MeshStandardMaterial({
      color: persona === 'crown_dracula' ? 0xffe9e9 : 0xe2f2ff,
      emissive:
        persona === 'crown_dracula'
          ? 0xbf1e2e
          : persona === 'anatomy_creature'
            ? 0x9b5eff
            : 0x3da8ff,
      emissiveIntensity: 0.72,
      roughness: 0.16,
      metalness: 0.92,
    }),
    wingMembrane: new THREE.MeshStandardMaterial({
      map: tex.leatherMap,
      color: 0x21171b,
      roughness: 0.68,
      metalness: 0.08,
      side: THREE.DoubleSide,
    }),
    wingBone: new THREE.MeshStandardMaterial({
      color: 0x332825,
      roughness: 0.58,
      metalness: 0.22,
    }),
    hairDark: new THREE.MeshStandardMaterial({
      map: tex.clothMap,
      color: 0x13151c,
      roughness: 0.62,
      metalness: 0.12,
    }),
    hairSilver: new THREE.MeshStandardMaterial({
      color: 0x7d889c,
      roughness: 0.54,
      metalness: 0.22,
    }),
  };
}

/**
 * Hip-pivoted anatomical leg (thigh -> patella knee -> tapered calf -> cuffed Gothic boot + heel + contoured toe).
 */
export function buildAnatomicalLeg(
  side: -1 | 1,
  persona: HeroPersona,
  mats: CharacterMaterialSet,
  castShadow: boolean,
): THREE.Group {
  const hipX = side * (persona === 'anatomy_creature' ? 0.185 : 0.145);
  const legGroup = new THREE.Group();
  legGroup.position.set(hipX, 0.78, 0);

  const thighTop = persona === 'anatomy_creature' ? 0.122 : 0.095;
  const thighKnee = persona === 'anatomy_creature' ? 0.094 : 0.072;
  const trousersMat =
    persona === 'anatomy_creature' ? mats.armor : mats.cloak;

  // Thigh
  const thigh = new THREE.Mesh(
    new THREE.CylinderGeometry(thighTop, thighKnee, 0.36, 14),
    trousersMat,
  );
  thigh.position.y = -0.18;
  thigh.castShadow = castShadow;
  legGroup.add(thigh);

  // Sculpted Knee Guard / Joint
  const knee = new THREE.Mesh(
    new THREE.SphereGeometry(thighKnee * 1.06, 12, 10),
    persona === 'nocturnal_winged' ? mats.armor : mats.leather,
  );
  knee.scale.set(1, 1.05, 1.12);
  knee.position.set(0, -0.37, -0.015);
  legGroup.add(knee);

  // Calf & Boot Shaft (using Lathe profile for anatomical calf swell)
  const scaleC = persona === 'anatomy_creature' ? 1.18 : 1.0;
  const calfPts = [
    new THREE.Vector2(0.056 * scaleC, -0.71),
    new THREE.Vector2(0.068 * scaleC, -0.62),
    new THREE.Vector2(0.079 * scaleC, -0.5),
    new THREE.Vector2(0.069 * scaleC, -0.38),
  ];
  const bootShaft = new THREE.Mesh(new THREE.LatheGeometry(calfPts, 14), mats.leather);
  bootShaft.castShadow = castShadow;
  legGroup.add(bootShaft);

  // Folded Boot Cuff & Brass Buckle
  const cuff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.078 * scaleC, 0.069 * scaleC, 0.065, 14),
    mats.leather,
  );
  cuff.position.y = -0.41;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.02), mats.brass);
  buckle.position.set(0, -0.41, -0.075 * scaleC);
  legGroup.add(cuff, buckle);

  // Contoured Foot + Heel + Rounded Toe Cap (NOT a rectangular brick)
  const heel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055 * scaleC, 0.058 * scaleC, 0.068, 12),
    mats.leather,
  );
  heel.position.set(0, -0.745, 0.018);
  legGroup.add(heel);

  const footMid = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.048 * scaleC, 0.13, 6, 12),
    mats.leather,
  );
  footMid.rotation.x = Math.PI / 2;
  footMid.scale.set(1.06, 1, 0.72);
  footMid.position.set(0, -0.735, -0.058);
  footMid.castShadow = castShadow;
  legGroup.add(footMid);

  return legGroup;
}

/**
 * Shoulder-pivoted anatomical arm (deltoid cap -> tapered bicep -> elbow -> forearm -> sculpted wrist cuff -> palm & curled fingers).
 */
export function buildAnatomicalArmShell(
  side: -1 | 1,
  persona: HeroPersona,
  mats: CharacterMaterialSet,
  castShadow: boolean,
): THREE.Group {
  const armGroup = new THREE.Group();
  const shoulderX = side * (persona === 'anatomy_creature' ? 0.39 : 0.295);
  armGroup.position.set(shoulderX, 1.39, 0);

  const isBareCreature = persona === 'anatomy_creature';
  const sleeveMat = isBareCreature ? mats.skin : mats.cloak;
  const rBase = isBareCreature ? 0.088 : 0.068;

  // Rounded Deltoid Muscle Cap
  const deltoid = new THREE.Mesh(
    new THREE.SphereGeometry(rBase * 1.18, 14, 12),
    persona === 'nocturnal_winged' ? mats.armor : sleeveMat,
  );
  deltoid.scale.set(0.96, 1.12, 1.02);
  deltoid.castShadow = castShadow;
  armGroup.add(deltoid);

  // Upper Arm (bicep)
  const upper = new THREE.Mesh(
    new THREE.CylinderGeometry(rBase * 0.96, rBase * 0.82, 0.28, 12),
    sleeveMat,
  );
  upper.position.set(0, -0.14, -0.04);
  upper.rotation.x = 0.32;
  upper.castShadow = castShadow;
  armGroup.add(upper);

  // Elbow Joint
  const elbow = new THREE.Mesh(
    new THREE.SphereGeometry(rBase * 0.8, 10, 10),
    persona === 'nocturnal_winged' ? mats.armor : sleeveMat,
  );
  elbow.position.set(0, -0.26, -0.095);
  armGroup.add(elbow);

  // Forearm angled slightly forward
  const forearm = new THREE.Mesh(
    new THREE.CylinderGeometry(rBase * 0.84, rBase * 0.62, 0.27, 12),
    isBareCreature ? mats.skin : persona === 'nocturnal_winged' ? mats.armor : sleeveMat,
  );
  forearm.position.set(0, -0.32, -0.22);
  forearm.rotation.x = Math.PI / 2.65;
  forearm.castShadow = castShadow;
  armGroup.add(forearm);

  // Wrist Cuff / Iron Shackle
  const cuff = new THREE.Mesh(
    new THREE.CylinderGeometry(rBase * 0.72, rBase * 0.68, 0.065, 12),
    isBareCreature ? mats.ironChain : persona === 'crown_dracula' ? mats.brass : mats.leather,
  );
  cuff.position.set(0, -0.35, -0.32);
  cuff.rotation.x = Math.PI / 2.65;
  armGroup.add(cuff);

  // Sculpted Hand (palm + thumb + curled fingers)
  const handGroup = new THREE.Group();
  handGroup.position.set(0, -0.365, -0.375);
  const handMat = mats.skin;

  const palm = new THREE.Mesh(new THREE.SphereGeometry(rBase * 0.64, 10, 10), handMat);
  palm.scale.set(0.88, 0.72, 1.15);
  handGroup.add(palm);

  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.036, 4, 8), handMat);
  thumb.position.set(side * -0.032, 0.02, -0.025);
  thumb.rotation.set(0.7, 0, side * 0.5);
  handGroup.add(thumb);

  for (let f = 0; f < 4; f++) {
    const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.038, 4, 6), handMat);
    finger.position.set((f - 1.5) * 0.018, -0.015, -0.048);
    finger.rotation.x = 1.15;
    handGroup.add(finger);
  }
  armGroup.add(handGroup);

  return armGroup;
}

/**
 * Anatomical Neck, Jawline, Cheekbones, Brow Ridge, Nose Bridge, Eyes & Sculpted Hair/Hood.
 */
export function buildSculptedHead(
  persona: HeroPersona,
  mats: CharacterMaterialSet,
  castShadow: boolean,
): THREE.Group {
  const headRoot = new THREE.Group();
  const isCreature = persona === 'anatomy_creature';
  const isWanderer = persona === 'arcane_wanderer';
  const headScale = isCreature ? 1.07 : 1.0;

  // Muscular Neck Column transitioning into collar/clavicle
  const neckPts = [
    new THREE.Vector2(0.095 * headScale, 1.47),
    new THREE.Vector2(0.072 * headScale, 1.55),
    new THREE.Vector2(0.068 * headScale, 1.62),
  ];
  const neck = new THREE.Mesh(
    new THREE.LatheGeometry(neckPts, 14),
    isWanderer ? mats.trim : mats.skin,
  );
  headRoot.add(neck);

  // Face & Skull Container centered around y = 1.71
  const skullGroup = new THREE.Group();
  skullGroup.position.set(0, 1.71, -0.01);
  skullGroup.scale.setScalar(headScale);
  headRoot.add(skullGroup);

  const faceSkinMat = isWanderer
    ? new THREE.MeshStandardMaterial({ color: 0x10131a, roughness: 0.92 })
    : mats.skin;

  // Cranium (oval human skull proportions)
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.142, 22, 18), faceSkinMat);
  cranium.scale.set(0.88, 1.08, 0.98);
  cranium.position.set(0, 0.025, 0.012);
  cranium.castShadow = castShadow;
  skullGroup.add(cranium);

  // Sculpted Cheekbones & Lower Jaw / Chin
  const jawPts = [
    new THREE.Vector2(0.042, -0.142),
    new THREE.Vector2(0.078, -0.1),
    new THREE.Vector2(0.108, -0.025),
    new THREE.Vector2(0.118, 0.02),
  ];
  const jaw = new THREE.Mesh(new THREE.LatheGeometry(jawPts, 16), faceSkinMat);
  jaw.scale.set(isCreature ? 1.04 : 0.86, 1.0, 1.02);
  jaw.position.set(0, 0.0, -0.015);
  jaw.castShadow = castShadow;
  skullGroup.add(jaw);

  // Chin prominence
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), faceSkinMat);
  chin.scale.set(isCreature ? 1.25 : 0.85, 0.82, 0.95);
  chin.position.set(0, -0.115, -0.095);
  skullGroup.add(chin);

  // Prominent Brow Ridge (high enough to frame glowing eyes without hiding them)
  const brow = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.017, 0.12, 6, 10),
    faceSkinMat,
  );
  brow.rotation.z = Math.PI / 2;
  brow.scale.set(1, 0.9, 0.72);
  brow.position.set(0, 0.039, -0.122);
  skullGroup.add(brow);

  // Sculpted Nose Bridge + Tip
  const noseBridge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.015, 0.064, 8),
    faceSkinMat,
  );
  noseBridge.position.set(0, -0.015, -0.128);
  noseBridge.rotation.x = -0.26;
  skullGroup.add(noseBridge);

  // Mouth / Lips (and ivory vampire fangs on Dracula & Winged)
  if (!isWanderer) {
    const lipMat = new THREE.MeshStandardMaterial({
      color: isCreature ? 0x3b4852 : 0x5c1f26,
      roughness: 0.6,
    });
    const lips = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.048, 4, 8), lipMat);
    lips.rotation.z = Math.PI / 2;
    lips.position.set(0, -0.072, -0.118);
    skullGroup.add(lips);

    if (persona === 'crown_dracula' || persona === 'nocturnal_winged') {
      const fangMat = new THREE.MeshStandardMaterial({ color: 0xfbf8f3, roughness: 0.25 });
      for (const side of [-1, 1]) {
        const fang = new THREE.Mesh(new THREE.ConeGeometry(0.0055, 0.018, 6), fangMat);
        fang.rotation.x = Math.PI;
        fang.position.set(side * 0.016, -0.077, -0.122);
        skullGroup.add(fang);
      }
    }
  }

  // Deep-set Eye Sockets + Clearly Visible Glowing Irises
  const socketMat = new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 0.92 });
  const irisColor =
    persona === 'crown_dracula' || persona === 'nocturnal_winged'
      ? 0xff2b2b
      : persona === 'anatomy_creature'
        ? 0x7ae8ff
        : 0x5cc4ff;
  const irisMat = new THREE.MeshStandardMaterial({
    color: irisColor,
    emissive: irisColor,
    emissiveIntensity: 3.1,
    roughness: 0.2,
  });

  for (const side of [-1, 1]) {
    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), socketMat);
    socket.scale.set(1.18, 0.78, 0.45);
    socket.position.set(side * 0.044, 0.008, -0.118);
    skullGroup.add(socket);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0155, 10, 8), irisMat);
    eye.scale.set(1.08, 0.78, 0.58);
    eye.position.set(side * 0.044, 0.008, -0.132);
    skullGroup.add(eye);
  }

  // Sculpted Ears (no jutting Lego cones)
  if (!isWanderer) {
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(
        new THREE.SphereGeometry(0.028, 10, 8),
        faceSkinMat,
      );
      ear.scale.set(0.45, 1.25, 0.8);
      ear.position.set(side * 0.126, -0.005, 0.01);
      ear.rotation.z = side * (persona === 'nocturnal_winged' ? -0.25 : -0.12);
      skullGroup.add(ear);
    }
  }

  // Hair / Suture Scars / Galvanic Neck Bolts / Hood
  if (persona === 'crown_dracula') {
    const hairBack = new THREE.Mesh(
      new THREE.SphereGeometry(0.146, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
      mats.hairDark,
    );
    hairBack.scale.set(0.92, 1.06, 1.02);
    hairBack.position.set(0, 0.04, 0.032);
    hairBack.rotation.x = 0.52;
    skullGroup.add(hairBack);

    // Flush Swept Widow's Peak + Aristocratic Forehead Hairline + Silver Temples
    const hairlineCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.144, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.42),
      mats.hairDark,
    );
    hairlineCap.scale.set(0.92, 1.0, 0.98);
    hairlineCap.position.set(0, 0.042, 0.012);
    skullGroup.add(hairlineCap);

    const peak = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.072, 6), mats.hairDark);
    peak.scale.set(1.15, 1.0, 0.42);
    peak.position.set(0, 0.088, -0.104);
    peak.rotation.set(0.75, 0, Math.PI);
    skullGroup.add(peak);

    for (const side of [-1, 1]) {
      const sweepCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.018, 0.118, -0.092),
        new THREE.Vector3(side * 0.092, 0.094, -0.036),
        new THREE.Vector3(side * 0.124, 0.032, 0.062),
      ]);
      skullGroup.add(
        new THREE.Mesh(new THREE.TubeGeometry(sweepCurve, 10, 0.024, 7, false), mats.hairDark),
      );

      const temple = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.015, 0.092, 6, 10),
        mats.hairSilver,
      );
      temple.position.set(side * 0.114, 0.024, -0.018);
      temple.rotation.set(1.22, 0, side * 0.16);
      skullGroup.add(temple);
    }
  } else if (persona === 'anatomy_creature') {
    // Matted asymmetrical dark hair + surgical brow suture + neck electrodes
    const hairCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.146, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
      mats.hairDark,
    );
    hairCrown.scale.set(0.92, 0.92, 1.0);
    hairCrown.position.set(0, 0.052, 0.018);
    hairCrown.rotation.x = 0.2;
    skullGroup.add(hairCrown);

    // Brow & cheek sutures
    const sutureMat = new THREE.MeshStandardMaterial({ color: 0x1d2028, roughness: 0.8 });
    const seam = new THREE.Mesh(new THREE.CapsuleGeometry(0.005, 0.12, 4, 8), sutureMat);
    seam.rotation.z = 1.38;
    seam.position.set(-0.01, 0.068, -0.122);
    skullGroup.add(seam);
    for (let t = -2; t <= 2; t++) {
      const stitch = new THREE.Mesh(new THREE.CapsuleGeometry(0.004, 0.02, 4, 6), sutureMat);
      stitch.position.set(-0.01 + t * 0.024, 0.068 + t * 0.004, -0.125);
      skullGroup.add(stitch);
    }

    // Galvanic Brass & Iron Neck Electrodes
    for (const side of [-1, 1]) {
      const bolt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.026, 0.022, 0.12, 10),
        mats.ironChain,
      );
      bolt.rotation.z = Math.PI / 2;
      bolt.position.set(side * 0.115, -0.115, 0.0);
      skullGroup.add(bolt);

      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), mats.brass);
      cap.position.set(side * 0.17, -0.115, 0.0);
      skullGroup.add(cap);
    }
  } else if (persona === 'nocturnal_winged') {
    const hairMain = new THREE.Mesh(
      new THREE.SphereGeometry(0.149, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.72),
      mats.hairDark,
    );
    hairMain.scale.set(0.96, 1.06, 1.08);
    hairMain.position.set(0, 0.036, 0.034);
    hairMain.rotation.x = 0.56;
    skullGroup.add(hairMain);

    // Swept shoulder-length raven-silver locks framing both face and back of collar
    for (const side of [-1, 1]) {
      const frontLock = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.03, 0.128, -0.088),
        new THREE.Vector3(side * 0.115, 0.065, -0.045),
        new THREE.Vector3(side * 0.132, -0.08, -0.025),
        new THREE.Vector3(side * 0.126, -0.21, 0.02),
      ]);
      skullGroup.add(
        new THREE.Mesh(new THREE.TubeGeometry(frontLock, 12, 0.024, 7, false), mats.hairDark),
      );

      const silverStreak = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.055, 0.122, -0.068),
        new THREE.Vector3(side * 0.126, 0.045, -0.01),
        new THREE.Vector3(side * 0.142, -0.11, 0.055),
      ]);
      skullGroup.add(
        new THREE.Mesh(new THREE.TubeGeometry(silverStreak, 10, 0.016, 6, false), mats.hairSilver),
      );
    }

    for (let s = -2; s <= 2; s++) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.036, 0.11, 0.01),
        new THREE.Vector3(s * 0.052, 0.01, 0.155),
        new THREE.Vector3(s * 0.068, -0.22, 0.195),
      ]);
      const lock = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 10, 0.028, 7, false),
        s % 2 === 0 ? mats.hairSilver : mats.hairDark,
      );
      skullGroup.add(lock);
    }
  } else {
    // Open-fronted Pointed Scholar-Assassin Hood with brighter cyan eyes peering cleanly out
    const cowlPoints = [
      new THREE.Vector2(0.195, -0.13),
      new THREE.Vector2(0.21, 0.02),
      new THREE.Vector2(0.185, 0.14),
      new THREE.Vector2(0.11, 0.22),
      new THREE.Vector2(0.012, 0.285),
    ];
    const cowl = new THREE.Mesh(
      new THREE.LatheGeometry(cowlPoints, 20, Math.PI * 0.28, Math.PI * 1.44),
      mats.cloak,
    );
    cowl.position.set(0, 0.02, 0.015);
    cowl.rotation.y = Math.PI;
    cowl.rotation.x = -0.12;
    skullGroup.add(cowl);

    // Pointed hood peak arching clearly over the brow without blocking the eyes
    const hoodArchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.15, -0.1, -0.085),
      new THREE.Vector3(-0.14, 0.075, -0.125),
      new THREE.Vector3(0, 0.21, -0.17),
      new THREE.Vector3(0.14, 0.075, -0.125),
      new THREE.Vector3(0.15, -0.1, -0.085),
    ]);
    skullGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(hoodArchCurve, 18, 0.026, 8, false), mats.trim),
    );
  }

  return headRoot;
}

/**
 * Curved TubeGeometry Bat Wings with muscular struts and claws.
 */
export function buildSculptedBatWings(
  wingMat: THREE.Material,
  boneMat: THREE.Material,
  spanScale = 1.0,
): { left: THREE.Group; right: THREE.Group } {
  const buildWing = (): THREE.Group => {
    const wing = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(0.45, 0.65, 0.86, 0.94);
    shape.quadraticCurveTo(1.25, 0.82, 1.68, 0.54);
    shape.quadraticCurveTo(1.32, 0.08, 1.18, -0.38);
    shape.quadraticCurveTo(0.92, -0.16, 0.68, -0.54);
    shape.quadraticCurveTo(0.44, -0.2, 0.2, -0.46);
    shape.lineTo(0, -0.14);
    shape.closePath();

    const membrane = new THREE.Mesh(new THREE.ShapeGeometry(shape, 12), wingMat);
    wing.add(membrane);

    const addCurvedBone = (pts: THREE.Vector3[], radius: number) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      wing.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 10, radius, 7, false), boneMat));
    };

    addCurvedBone(
      [
        new THREE.Vector3(0, 0, 0.015),
        new THREE.Vector3(0.44, 0.58, 0.025),
        new THREE.Vector3(0.86, 0.94, 0.02),
      ],
      0.032,
    );
    addCurvedBone(
      [
        new THREE.Vector3(0.86, 0.94, 0.02),
        new THREE.Vector3(1.28, 0.78, 0.015),
        new THREE.Vector3(1.68, 0.54, 0.01),
      ],
      0.022,
    );
    addCurvedBone(
      [
        new THREE.Vector3(0.86, 0.94, 0.02),
        new THREE.Vector3(1.06, 0.3, 0.018),
        new THREE.Vector3(1.18, -0.38, 0.01),
      ],
      0.018,
    );
    addCurvedBone(
      [
        new THREE.Vector3(0.86, 0.94, 0.02),
        new THREE.Vector3(0.8, 0.24, 0.018),
        new THREE.Vector3(0.68, -0.54, 0.01),
      ],
      0.016,
    );

    const claw = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.13, 8), boneMat);
    claw.position.set(0.86, 1.0, 0.02);
    wing.add(claw);

    wing.scale.setScalar(spanScale);
    return wing;
  };

  const right = buildWing();
  right.position.set(0.18, 1.44, 0.21);
  right.rotation.set(-0.08, -0.42, 0.05);

  const left = buildWing();
  left.scale.x = -spanScale;
  left.position.set(-0.18, 1.44, 0.21);
  left.rotation.set(-0.08, 0.42, -0.05);

  return { left, right };
}

/**
 * Alternating heavy chain links wrapping the Creature's torso/waist cleanly.
 */
export function buildLinkedIronChain(
  radiusX: number,
  radiusZ: number,
  yCenter: number,
  tiltX: number,
  tiltZ: number,
  linkCount: number,
  mat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  g.position.y = yCenter;
  g.rotation.set(tiltX, 0, tiltZ);
  const linkGeo = new THREE.TorusGeometry(0.036, 0.011, 6, 12);
  for (let i = 0; i < linkCount; i++) {
    const a = (i / linkCount) * Math.PI * 2;
    const link = new THREE.Mesh(linkGeo, mat);
    link.position.set(Math.cos(a) * radiusX, 0, Math.sin(a) * radiusZ);
    link.rotation.y = -a + (i % 2 === 0 ? 0.35 : Math.PI / 2);
    link.rotation.x = i % 2 === 0 ? Math.PI / 2 : 0.25;
    g.add(link);
  }
  return g;
}
