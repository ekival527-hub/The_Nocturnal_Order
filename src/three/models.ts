import * as THREE from 'three';
import { HeroPersona } from '../game/inspirations';
import {
  buildAnatomicalArmShell,
  buildAnatomicalLeg,
  buildLinkedIronChain,
  buildSculptedBatWings,
  buildSculptedHead,
  createPersonaMaterials,
} from './characterBuilder';

export interface PlayerRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  lanternGroup: THREE.Group;
  lanternLight: THREE.PointLight;
  flashlightSpot: THREE.SpotLight;
  lanternBeam: THREE.Mesh;
  lanternGlass: THREE.Mesh;
  slashArc: THREE.Mesh;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  wings?: { left: THREE.Group; right: THREE.Group };
  arcaneRings: THREE.Mesh[];
  lightningArcs: THREE.Mesh[];
  handFlame?: THREE.Mesh;
}

function buildBatWings(
  wingMat: THREE.Material,
  boneMat: THREE.Material,
  spanScale = 1.0,
): { left: THREE.Group; right: THREE.Group } {
  const buildSingleWing = (): THREE.Group => {
    const wing = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(0.86, 0.92);
    shape.lineTo(1.66, 0.56);
    shape.quadraticCurveTo(1.32, 0.08, 1.18, -0.36);
    shape.quadraticCurveTo(0.92, -0.18, 0.68, -0.52);
    shape.quadraticCurveTo(0.45, -0.22, 0.22, -0.44);
    shape.lineTo(0, -0.12);
    shape.closePath();

    const membrane = new THREE.Mesh(new THREE.ShapeGeometry(shape), wingMat);
    wing.add(membrane);

    const addStrut = (x1: number, y1: number, x2: number, y2: number, r = 0.026) => {
      const len = Math.hypot(x2 - x1, y2 - y1);
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r, len, 6), boneMat);
      strut.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, 0.015);
      strut.rotation.z = Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2;
      wing.add(strut);
    };

    addStrut(0, 0, 0.86, 0.92, 0.032);
    addStrut(0.86, 0.92, 1.66, 0.56, 0.024);
    addStrut(0.86, 0.92, 1.18, -0.36, 0.02);
    addStrut(0.86, 0.92, 0.68, -0.52, 0.018);

    const apexClaw = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.14, 5), boneMat);
    apexClaw.position.set(0.86, 1.0, 0.02);
    wing.add(apexClaw);

    wing.scale.setScalar(spanScale);
    return wing;
  };

  const right = buildSingleWing();
  right.position.set(0.18, 1.45, 0.2);
  right.rotation.set(-0.08, -0.32, 0.06);

  const left = buildSingleWing();
  left.scale.x = -spanScale;
  left.position.set(-0.18, 1.45, 0.2);
  left.rotation.set(-0.08, 0.32, -0.06);

  return { left, right };
}

function buildArcaneRings(
  count: number,
  radiusBase: number,
  colorA = 0x62d2ff,
  colorB = 0x99e8ff,
): THREE.Mesh[] {
  const rings: THREE.Mesh[] = [];
  const tilts: Array<[number, number, number]> = [
    [1.15, 0.2, 0.48],
    [1.32, -0.35, -0.55],
    [0.92, 0.45, 0.82],
  ];
  for (let i = 0; i < count; i++) {
    const ringMat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? colorA : colorB,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const r = radiusBase + i * 0.13;
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(r, 0.013, 6, 40), ringMat);
    const [rx, ry, rz] = tilts[i % tilts.length];
    mesh.position.y = 0.96 + i * 0.17;
    mesh.rotation.set(rx, ry, rz);
    rings.push(mesh);
  }
  return rings;
}

function buildGalvanicLightningArcs(count: number, radius = 0.56): THREE.Mesh[] {
  const arcs: THREE.Mesh[] = [];
  for (let i = 0; i < count; i++) {
    const isViolet = i % 2 === 1;
    const mat = new THREE.MeshBasicMaterial({
      color: isViolet ? 0xa36bff : 0x5cd2ff,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(
      new THREE.TorusKnotGeometry(radius * (0.72 + (i % 3) * 0.12), 0.009, 34, 5, 2, 3),
      mat,
    );
    mesh.position.set(0, 1.08 + (i % 2) * 0.25, 0);
    mesh.rotation.set(i * 0.9, i * 1.1, i * 0.6);
    arcs.push(mesh);
  }
  return arcs;
}

export function createContactShadow(shadowMap: THREE.Texture, radius = 0.7): THREE.Mesh {
  const geo = new THREE.CircleGeometry(radius, 20);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: shadowMap,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.015;
  return mesh;
}

/**
 * Playable 3D Characters Faithfully Crafted After User's Artworks:
 * - 'crown_dracula': Sovereign Of Night - Crown of Ancient Stone (black Victorian frock coat, crimson-velvet cape & high collar, gold chain clasp, ruby blood chalice)
 * - 'anatomy_creature': Anatomy of Sorrow (muscular stitched Frankenstein Creature, galvanic neck bolts, iron chains & shackles, violet + electric-blue lightning arcs)
 * - 'nocturnal_winged': The Nocturnal Order Winged Vampire Lord (obsidian armor, bat wings, crimson eyes, swept silver-dark hair, electric-blue hand fire)
 * - 'arcane_wanderer': The Nocturnal Order Hooded Arcane Wanderer (deep tattered hood, brown leather cross-body satchel with brass clasp, 3 electric-blue rings)
 */
export function buildPlayerRig(
  persona: HeroPersona,
  shadowMap: THREE.Texture,
  isSoftwareGl: boolean,
): PlayerRig {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);
  group.add(createContactShadow(shadowMap, persona === 'anatomy_creature' ? 1.02 : 0.88));

  const castShadow = !isSoftwareGl;
  const auraHex =
    persona === 'crown_dracula'
      ? 0xd94848
      : persona === 'anatomy_creature'
        ? 0x9d7bff
        : persona === 'nocturnal_winged'
          ? 0x5cc4ff
          : 0x63d2ba;
  const heroRingGeo = new THREE.RingGeometry(0.46, 0.56, 32);
  heroRingGeo.rotateX(-Math.PI / 2);
  const heroRingMat = new THREE.MeshBasicMaterial({
    color: auraHex,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const heroRing = new THREE.Mesh(heroRingGeo, heroRingMat);
  heroRing.position.y = 0.025;
  bodyGroup.add(heroRing);

  const heroRimLight = new THREE.PointLight(auraHex, 1.55, 4.8, 2.0);
  heroRimLight.position.set(0, 1.55, -0.62);
  bodyGroup.add(heroRimLight);

  const mats = createPersonaMaterials(persona);
  const cloakMat = mats.cloak;
  const crimsonVelvetMat = mats.crimsonVelvet;
  const armorMat = mats.armor;
  const trimMat = mats.trim;
  const leatherBootsMat = mats.leather;
  const satchelMat = mats.satchel;
  const brassMat = mats.brass;
  const ironChainMat = mats.ironChain;
  const silverMat = mats.silver;
  const paleSkinMat = mats.skin;
  const wingMembraneMat = mats.wingMembrane;
  const wingBoneMat = mats.wingBone;

  // Sculpted Anatomical Legs & Contoured Leather Boots (pivoted cleanly from hip)
  const leftLeg = buildAnatomicalLeg(-1, persona, mats, castShadow);
  const rightLeg = buildAnatomicalLeg(1, persona, mats, castShadow);
  bodyGroup.add(leftLeg, rightLeg);

  // Sculpted Anatomical Head, Face, Eyes, Hair / Hood
  const sculptedHead = buildSculptedHead(persona, mats, castShadow);
  bodyGroup.add(sculptedHead);

  let wings: { left: THREE.Group; right: THREE.Group } | undefined;
  let arcaneRings: THREE.Mesh[] = [];
  let lightningArcs: THREE.Mesh[] = [];
  let handFlame: THREE.Mesh | undefined;

  if (persona === 'crown_dracula') {
    // ── COUNT DRACULA ("Sovereign Of Night: Crown of Ancient Stone") ──
    const coatPoints = [
      new THREE.Vector2(0.41, 0.28),
      new THREE.Vector2(0.32, 0.62),
      new THREE.Vector2(0.2, 1.02),
      new THREE.Vector2(0.26, 1.38),
      new THREE.Vector2(0.18, 1.5),
      new THREE.Vector2(0.11, 1.54),
    ];
    const torso = new THREE.Mesh(new THREE.LatheGeometry(coatPoints, 24), cloakMat);
    torso.scale.set(1.06, 1.0, 0.82);
    torso.castShadow = castShadow;
    bodyGroup.add(torso);

    // Sculpted Crimson Waistcoat & Satin Cravat Folds
    const waistcoat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.145, 0.44, 14),
      crimsonVelvetMat,
    );
    waistcoat.scale.set(1.0, 1.0, 0.72);
    waistcoat.position.set(0, 1.24, -0.09);
    bodyGroup.add(waistcoat);

    const cravatPts = [
      new THREE.Vector2(0.015, 0),
      new THREE.Vector2(0.065, 0.08),
      new THREE.Vector2(0.045, 0.22),
      new THREE.Vector2(0.055, 0.26),
    ];
    const cravat = new THREE.Mesh(
      new THREE.LatheGeometry(cravatPts, 10),
      new THREE.MeshStandardMaterial({ color: 0xf4efe8, roughness: 0.48 }),
    );
    cravat.scale.set(1.0, 1.0, 0.55);
    cravat.position.set(0, 1.25, -0.205);
    bodyGroup.add(cravat);

    // Curved Crimson Shoulder Lapels
    for (const side of [-1, 1]) {
      const lapelCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.1, 1.49, -0.15),
        new THREE.Vector3(side * 0.18, 1.36, -0.19),
        new THREE.Vector3(side * 0.09, 1.12, -0.2),
      ]);
      const lapel = new THREE.Mesh(
        new THREE.TubeGeometry(lapelCurve, 10, 0.036, 8, false),
        crimsonVelvetMat,
      );
      bodyGroup.add(lapel);
    }

    // Twin Engraved Gold Medallions & Draped Clasp Chain
    for (const side of [-1, 1]) {
      const brooch = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042, 0.042, 0.022, 14),
        brassMat,
      );
      brooch.rotation.x = Math.PI / 2;
      brooch.position.set(side * 0.145, 1.4, -0.21);
      bodyGroup.add(brooch);
    }
    const chainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.14, 1.4, -0.215),
      new THREE.Vector3(-0.06, 1.34, -0.235),
      new THREE.Vector3(0, 1.32, -0.24),
      new THREE.Vector3(0.06, 1.34, -0.235),
      new THREE.Vector3(0.14, 1.4, -0.215),
    ]);
    bodyGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(chainCurve, 14, 0.011, 6, false), brassMat),
    );

    // Flowing Pleated Aristocratic Cape (black outer + glowing crimson velvet inner lining)
    const capePts = [
      new THREE.Vector2(0.58, 0.2),
      new THREE.Vector2(0.46, 0.62),
      new THREE.Vector2(0.32, 1.06),
      new THREE.Vector2(0.24, 1.44),
    ];
    const outerCape = new THREE.Mesh(
      new THREE.LatheGeometry(capePts, 20, Math.PI * 0.54, Math.PI * 0.92),
      cloakMat,
    );
    outerCape.position.set(0, 0.02, 0.08);
    outerCape.rotation.x = 0.16;
    outerCape.castShadow = castShadow;
    bodyGroup.add(outerCape);

    const crimsonLining = new THREE.Mesh(
      new THREE.LatheGeometry(capePts, 20, Math.PI * 0.57, Math.PI * 0.86),
      crimsonVelvetMat,
    );
    crimsonLining.scale.set(0.96, 0.99, 0.96);
    crimsonLining.position.set(0, 0.02, 0.065);
    crimsonLining.rotation.x = 0.16;
    bodyGroup.add(crimsonLining);

    // Flared Dramatic Vampire Collar framing head cleanly
    const collarPts = [
      new THREE.Vector2(0.16, 0),
      new THREE.Vector2(0.22, 0.16),
      new THREE.Vector2(0.28, 0.3),
    ];
    const highCollarOuter = new THREE.Mesh(
      new THREE.LatheGeometry(collarPts, 18, Math.PI * 0.22, Math.PI * 1.56),
      cloakMat,
    );
    highCollarOuter.position.set(0, 1.46, 0.04);
    highCollarOuter.rotation.y = Math.PI;
    const highCollarInner = new THREE.Mesh(
      new THREE.LatheGeometry(collarPts, 18, Math.PI * 0.24, Math.PI * 1.52),
      crimsonVelvetMat,
    );
    highCollarInner.scale.set(0.97, 0.98, 0.97);
    highCollarInner.position.set(0, 1.46, 0.036);
    highCollarInner.rotation.y = Math.PI;
    bodyGroup.add(highCollarOuter, highCollarInner);

    arcaneRings = buildArcaneRings(2, 0.72, 0xd92834, 0xf2b857);
    for (const r of arcaneRings) bodyGroup.add(r);
  } else if (persona === 'anatomy_creature') {
    // ── VICTOR FRANKENSTEIN'S CREATURE ("Anatomy of Sorrow") ──
    bodyGroup.scale.set(1.08, 1.1, 1.08);

    // Sculpted Athletic V-Taper Muscular Torso
    const torsoPts = [
      new THREE.Vector2(0.22, 0.78),
      new THREE.Vector2(0.25, 0.96),
      new THREE.Vector2(0.31, 1.24),
      new THREE.Vector2(0.34, 1.44),
      new THREE.Vector2(0.21, 1.52),
    ];
    const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 20), paleSkinMat);
    torso.scale.set(1.12, 1.0, 0.78);
    torso.castShadow = castShadow;
    bodyGroup.add(torso);

    // Pectoral Muscles & Trapezius Bridge
    for (const side of [-1, 1]) {
      const pec = new THREE.Mesh(new THREE.SphereGeometry(0.132, 14, 12), paleSkinMat);
      pec.scale.set(1.08, 0.78, 0.56);
      pec.position.set(side * 0.13, 1.32, -0.172);
      bodyGroup.add(pec);

      const trap = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.17, 6, 10), paleSkinMat);
      trap.rotation.z = side * 1.08;
      trap.position.set(side * 0.2, 1.46, 0);
      bodyGroup.add(trap);
    }

    // Leather Belt & Brass Clasp
    const belt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.255, 0.27, 0.11, 16),
      leatherBootsMat,
    );
    belt.scale.set(1.1, 1, 0.82);
    belt.position.y = 0.84;
    bodyGroup.add(belt);

    // Surgical Suture Scars across chest
    const stitchMat = new THREE.MeshStandardMaterial({ color: 0x222630, roughness: 0.82 });
    const scarCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.22, 1.22, -0.22),
      new THREE.Vector3(-0.04, 1.27, -0.265),
      new THREE.Vector3(0.16, 1.36, -0.235),
    ]);
    bodyGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(scarCurve, 12, 0.009, 6, false), stitchMat),
    );
    for (let s = -2; s <= 2; s++) {
      const tick = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.036, 4, 6), stitchMat);
      tick.position.set(-0.03 + s * 0.068, 1.27 + s * 0.024, -0.258 + Math.abs(s) * 0.008);
      tick.rotation.z = -0.35;
      bodyGroup.add(tick);
    }

    // Heavy Linked Iron Chains wrapping chest & waist
    bodyGroup.add(buildLinkedIronChain(0.35, 0.26, 1.26, 0.42, 0.36, 18, ironChainMat));
    bodyGroup.add(buildLinkedIronChain(0.35, 0.26, 1.22, 0.42, -0.36, 18, ironChainMat));
    bodyGroup.add(buildLinkedIronChain(0.285, 0.225, 0.94, 0.04, 0, 16, ironChainMat));

    arcaneRings = buildArcaneRings(2, 0.74, 0xa16bff, 0x5cc6ff);
    for (const r of arcaneRings) bodyGroup.add(r);
    lightningArcs = buildGalvanicLightningArcs(2, 0.56);
    for (const arc of lightningArcs) bodyGroup.add(arc);
  } else {
    // ── NOCTURNAL WINGED SOVEREIGN or HOODED ARCANE WANDERER ──
    const coatPoints = [
      new THREE.Vector2(0.42, 0.26),
      new THREE.Vector2(0.34, 0.6),
      new THREE.Vector2(0.21, 1.02),
      new THREE.Vector2(0.27, 1.38),
      new THREE.Vector2(0.18, 1.5),
      new THREE.Vector2(0.11, 1.53),
    ];
    const torso = new THREE.Mesh(new THREE.LatheGeometry(coatPoints, 24), cloakMat);
    torso.scale.set(1.06, 1.0, 0.84);
    torso.castShadow = castShadow;
    bodyGroup.add(torso);

    // Pleated Flowing Cloak
    const capePts = [
      new THREE.Vector2(0.54, 0.22),
      new THREE.Vector2(0.43, 0.64),
      new THREE.Vector2(0.3, 1.08),
      new THREE.Vector2(0.23, 1.44),
    ];
    const backCape = new THREE.Mesh(
      new THREE.LatheGeometry(capePts, 20, Math.PI * 0.58, Math.PI * 0.84),
      cloakMat,
    );
    backCape.position.set(0, 0.02, 0.08);
    backCape.rotation.x = 0.18;
    backCape.castShadow = castShadow;
    bodyGroup.add(backCape);

    const belt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.225, 0.235, 0.075, 18),
      leatherBootsMat,
    );
    belt.scale.set(1.06, 1, 0.84);
    belt.position.y = 1.02;
    const beltBuckle = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.009, 6, 12), brassMat);
    beltBuckle.position.set(0, 1.02, -0.2);
    bodyGroup.add(belt, beltBuckle);

    if (persona === 'arcane_wanderer') {
      // Draped Scarf Mantle + Curved Leather Cross-Body Strap + Contoured Satchel
      const mantlePts = [
        new THREE.Vector2(0.33, 1.24),
        new THREE.Vector2(0.28, 1.38),
        new THREE.Vector2(0.18, 1.52),
      ];
      const scarfMantle = new THREE.Mesh(
        new THREE.LatheGeometry(mantlePts, 18),
        trimMat,
      );
      scarfMantle.scale.set(1.06, 1, 0.88);
      bodyGroup.add(scarfMantle);

      const strapCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.22, 1.48, -0.05),
        new THREE.Vector3(0.02, 1.28, -0.235),
        new THREE.Vector3(-0.2, 1.02, -0.19),
        new THREE.Vector3(-0.18, 1.02, 0.22),
        new THREE.Vector3(0.12, 1.34, 0.23),
      ]);
      bodyGroup.add(
        new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 22, 0.021, 8, true), satchelMat),
      );

      // Beveled Rounded Leather Satchel with Stitched Flap & Brass Clasp
      const satchel = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.085, 0.1, 6, 12),
        satchelMat,
      );
      satchel.scale.set(1.15, 1.0, 0.56);
      satchel.position.set(-0.2, 0.96, -0.21);
      satchel.rotation.y = 0.34;
      const satchelClasp = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 6, 12), brassMat);
      satchelClasp.position.set(-0.21, 0.96, -0.258);
      satchelClasp.rotation.y = 0.34;
      bodyGroup.add(satchel, satchelClasp);

      arcaneRings = buildArcaneRings(3, 0.68);
      for (const r of arcaneRings) bodyGroup.add(r);
    } else {
      // 'nocturnal_winged' — Sculpted Obsidian Cuirass, Layered Pauldrons & Curved Bat Wings
      const cuirassPts = [
        new THREE.Vector2(0.19, 1.04),
        new THREE.Vector2(0.24, 1.26),
        new THREE.Vector2(0.27, 1.42),
        new THREE.Vector2(0.16, 1.5),
      ];
      const breastplate = new THREE.Mesh(
        new THREE.LatheGeometry(cuirassPts, 18),
        armorMat,
      );
      breastplate.scale.set(1.08, 1, 0.84);
      breastplate.castShadow = castShadow;
      bodyGroup.add(breastplate);

      // Engraved silver sternum filigree
      const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 1), brassMat);
      crest.scale.set(0.6, 1.4, 0.35);
      crest.position.set(0, 1.33, -0.22);
      bodyGroup.add(crest);

      for (const side of [-1, 1]) {
        const pauldron = new THREE.Mesh(
          new THREE.SphereGeometry(0.145, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
          armorMat,
        );
        pauldron.position.set(side * 0.285, 1.43, 0);
        pauldron.rotation.z = side * -0.32;
        bodyGroup.add(pauldron);
      }

      const collarPts = [
        new THREE.Vector2(0.15, 0),
        new THREE.Vector2(0.22, 0.16),
        new THREE.Vector2(0.26, 0.27),
      ];
      const collar = new THREE.Mesh(
        new THREE.LatheGeometry(collarPts, 16, Math.PI * 0.25, Math.PI * 1.5),
        armorMat,
      );
      collar.position.set(0, 1.46, 0.04);
      collar.rotation.y = Math.PI;
      bodyGroup.add(collar);

      wings = buildSculptedBatWings(wingMembraneMat, wingBoneMat, 0.88);
      bodyGroup.add(wings.left, wings.right);

      arcaneRings = buildArcaneRings(2, 0.68);
      for (const r of arcaneRings) bodyGroup.add(r);
    }
  }

  // Articulated Anatomical Left Arm wielding Tapered Silver Sword
  const leftArm = buildAnatomicalArmShell(-1, persona, mats, castShadow);

  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.22, 10), leatherBootsMat);
  hilt.rotation.x = Math.PI / 2;
  hilt.position.set(0, -0.365, -0.39);
  leftArm.add(hilt);

  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), brassMat);
  pommel.position.set(0, -0.365, -0.28);
  leftArm.add(pommel);

  const crossguardCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.11, -0.365, -0.47),
    new THREE.Vector3(0, -0.365, -0.5),
    new THREE.Vector3(0.11, -0.365, -0.47),
  ]);
  leftArm.add(
    new THREE.Mesh(new THREE.TubeGeometry(crossguardCurve, 10, 0.016, 8, false), brassMat),
  );

  // Tapered Double-Edged Silver Blade
  const bladePts = [
    new THREE.Vector2(0.024, 0),
    new THREE.Vector2(0.022, 0.62),
    new THREE.Vector2(0.002, 0.92),
  ];
  const blade = new THREE.Mesh(new THREE.LatheGeometry(bladePts, 4), silverMat);
  blade.scale.set(0.42, 1, 1.4);
  blade.rotation.x = -Math.PI / 2;
  blade.position.set(0, -0.365, -0.5);
  leftArm.add(blade);
  bodyGroup.add(leftArm);

  // Articulated Anatomical Right Arm wielding Goblet (Dracula) or Galvanic Fist / Hand Flame + Lantern
  const rightArm = buildAnatomicalArmShell(1, persona, mats, castShadow);

  if (persona === 'crown_dracula') {
    const chalicePts = [
      new THREE.Vector2(0.055, 0),
      new THREE.Vector2(0.018, 0.03),
      new THREE.Vector2(0.016, 0.11),
      new THREE.Vector2(0.042, 0.14),
      new THREE.Vector2(0.072, 0.22),
    ];
    const chalice = new THREE.Mesh(new THREE.LatheGeometry(chalicePts, 16), brassMat);
    chalice.position.set(0, -0.32, -0.38);
    const rubyBlood = new THREE.Mesh(
      new THREE.SphereGeometry(0.056, 12, 8),
      new THREE.MeshStandardMaterial({
        color: 0xe61c2b,
        emissive: 0xc90e1c,
        emissiveIntensity: 2.3,
        roughness: 0.12,
      }),
    );
    rubyBlood.scale.set(1.05, 0.48, 1.05);
    rubyBlood.position.set(0, -0.13, -0.38);
    rightArm.add(chalice, rubyBlood);

    handFlame = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.1, 1),
      new THREE.MeshBasicMaterial({
        color: 0xff424e,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    handFlame.position.set(0, -0.09, -0.38);
    rightArm.add(handFlame);
  } else {
    handFlame = new THREE.Mesh(
      new THREE.OctahedronGeometry(persona === 'anatomy_creature' ? 0.15 : 0.13, 1),
      new THREE.MeshBasicMaterial({
        color: persona === 'anatomy_creature' ? 0xa36bff : 0x66ceff,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    handFlame.position.set(0, -0.31, -0.4);
    rightArm.add(handFlame);
  }

  const lanternGroup = new THREE.Group();
  lanternGroup.position.set(0.02, -0.31, -0.45);

  const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.105, 0.045, 8), brassMat);
  lanternGroup.add(lBase);

  const flameHex =
    persona === 'crown_dracula'
      ? 0xf5cf87
      : persona === 'anatomy_creature'
        ? 0x9b72ff
        : 0x62caff;
  const lGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.072, 0.17, 8),
    new THREE.MeshStandardMaterial({
      color: 0xc2ecff,
      emissive: flameHex,
      emissiveIntensity: 2.4,
      roughness: 0.12,
      metalness: 0.1,
    }),
  );
  lGlass.position.y = 0.105;
  lanternGroup.add(lGlass);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.19, 4), brassMat);
    bar.position.set(Math.cos(a) * 0.082, 0.105, Math.sin(a) * 0.082);
    lanternGroup.add(bar);
  }

  const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.09, 8), brassMat);
  lCap.position.y = 0.23;
  lanternGroup.add(lCap);

  const lanternLight = new THREE.PointLight(flameHex, 3.3, 14, 1.55);
  lanternLight.position.y = 0.16;
  lanternGroup.add(lanternLight);

  const lanternBeam = new THREE.Mesh(
    new THREE.ConeGeometry(1.4, 5.2, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: flameHex,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  lanternBeam.visible = false;
  lanternGroup.add(lanternBeam);

  rightArm.add(lanternGroup);
  bodyGroup.add(rightArm);

  // Sweeping Slash Arc Crescent
  const slashGeo = new THREE.RingGeometry(1.35, 2.15, 28, 1, Math.PI * 0.15, Math.PI * 0.72);
  slashGeo.rotateX(-Math.PI / 2);
  const slashArc = new THREE.Mesh(
    slashGeo,
    new THREE.MeshBasicMaterial({
      color:
        persona === 'crown_dracula'
          ? 0xff5a66
          : persona === 'anatomy_creature'
            ? 0xa97cff
            : 0x72d4ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  slashArc.position.y = 1.15;
  slashArc.visible = false;
  group.add(slashArc);

  const flashlightSpot = new THREE.SpotLight(
    0x9ee0ff,
    6.8,
    25,
    Math.PI / 4.2,
    0.58,
    1.35,
  );
  flashlightSpot.position.set(0.24, 1.48, -0.25);
  flashlightSpot.target.position.set(0, 0.85, -9);
  group.add(flashlightSpot);
  group.add(flashlightSpot.target);

  return {
    group,
    bodyGroup,
    lanternGroup,
    lanternLight,
    flashlightSpot,
    lanternBeam,
    lanternGlass: lGlass,
    slashArc,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    wings,
    arcaneRings,
    lightningArcs,
    handFlame,
  };
}

/**
 * Composite Gothic Pillar (plinth + base torus + ribbed shaft + capital + arch springer).
 */
export function buildGothicPillar(
  stoneMat: THREE.Material,
  trimMat: THREE.Material,
  height = 5.4,
): THREE.Group {
  const g = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.48, 1.22), stoneMat);
  plinth.position.y = 0.24;
  g.add(plinth);

  const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.58, 0.3, 12), trimMat);
  baseRing.position.y = 0.62;
  g.add(baseRing);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, height - 1.2, 12), stoneMat);
  shaft.position.y = 0.76 + (height - 1.2) / 2;
  g.add(shaft);

  const ribGeo = new THREE.CylinderGeometry(0.08, 0.09, height - 1.25, 6);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeo, trimMat);
    rib.position.set(Math.cos(a) * 0.37, 0.76 + (height - 1.2) / 2, Math.sin(a) * 0.37);
    g.add(rib);
  }

  const capital = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.38, 0.48, 12), trimMat);
  capital.position.y = height - 0.36;
  g.add(capital);

  const abacus = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.24, 1.28), stoneMat);
  abacus.position.y = height - 0.08;
  g.add(abacus);
  return g;
}

/**
 * Dracula: Resurrection / Last Sanctuary Gothic Rose Stained Glass Window.
 */
export function buildStainedGlassWindow(
  stoneMat: THREE.Material,
  stainedGlassMap: THREE.Texture,
): THREE.Group {
  const g = new THREE.Group();
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.8, 0.36), stoneMat);
  frameL.position.set(-1.38, 2.3, 0);
  const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.8, 0.36), stoneMat);
  frameR.position.set(1.38, 2.3, 0);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.3, 0.42), stoneMat);
  sill.position.set(0, 0.45, 0);
  const topCornice = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.34, 0.42), stoneMat);
  topCornice.position.set(0, 4.28, 0);
  const upperLintel = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.32, 0.36), stoneMat);
  upperLintel.position.set(0, 4.6, 0);

  const pane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.45, 3.55),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: stainedGlassMap,
      emissive: 0xffffff,
      emissiveMap: stainedGlassMap,
      emissiveIntensity: 0.95,
      roughness: 0.25,
    }),
  );
  pane.position.set(0, 2.35, 0.05);

  g.add(frameL, frameR, sill, topCornice, upperLintel, pane);
  return g;
}

/**
 * Ornate Stone & Oak Sarcophagus / Crypt (Dracula 1/2 prop).
 */
export function buildSarcophagus(
  stoneMat: THREE.Material,
  woodMat: THREE.Material,
  brassMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.65, 2.3), stoneMat);
  base.position.y = 0.325;
  g.add(base);

  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.22, 2.12), woodMat);
  lid.position.y = 0.76;
  g.add(lid);

  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 1.15), brassMat);
  crossV.position.y = 0.88;
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, 0.12), brassMat);
  crossH.position.set(0, 0.88, -0.25);
  g.add(crossV, crossH);
  return g;
}

/**
 * Winged Stone Gargoyle on Plinth guarding the North Sanctuary.
 */
export function buildGargoylePlinth(stoneMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.35, 1.1), stoneMat);
  plinth.position.y = 0.675;
  g.add(plinth);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), stoneMat);
  torso.scale.set(0.9, 1.25, 0.85);
  torso.position.y = 1.72;
  g.add(torso);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.34), stoneMat);
  head.position.set(0, 2.16, 0.12);
  g.add(head);

  const hornGeo = new THREE.ConeGeometry(0.06, 0.28, 5);
  const hornL = new THREE.Mesh(hornGeo, stoneMat);
  hornL.position.set(-0.12, 2.38, 0.08);
  hornL.rotation.z = 0.25;
  const hornR = hornL.clone();
  hornR.position.x = 0.12;
  hornR.rotation.z = -0.25;
  g.add(hornL, hornR);

  const wingGeo = new THREE.ConeGeometry(0.45, 0.95, 4);
  const wingL = new THREE.Mesh(wingGeo, stoneMat);
  wingL.position.set(-0.42, 1.98, -0.18);
  wingL.rotation.set(-0.3, 0.2, 0.65);
  const wingR = wingL.clone();
  wingR.position.x = 0.42;
  wingR.rotation.z = -0.65;
  wingR.rotation.y = -0.2;
  g.add(wingL, wingR);

  return g;
}

/**
 * Gnarled Dead Gothic Tree & Tombstone for courtyard atmosphere.
 */
export function buildDeadTree(barkMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 3.6, 7), barkMat);
  trunk.position.y = 1.8;
  trunk.rotation.z = 0.06;
  g.add(trunk);

  const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.14, 2.2, 6), barkMat);
  b1.position.set(-0.55, 3.1, 0.2);
  b1.rotation.z = 0.72;
  g.add(b1);

  const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.13, 2.0, 6), barkMat);
  b2.position.set(0.5, 3.3, -0.25);
  b2.rotation.z = -0.68;
  b2.rotation.x = 0.25;
  g.add(b2);

  const b3 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.09, 1.5, 5), barkMat);
  b3.position.set(0.1, 3.9, 0.45);
  b3.rotation.x = -0.6;
  g.add(b3);
  return g;
}

export function buildTombstone(stoneMat: THREE.Material, tilt = 0.08): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.18, 0.45), stoneMat);
  base.position.y = 0.09;
  g.add(base);

  const slab = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.05, 0.18), stoneMat);
  slab.position.y = 0.68;
  slab.rotation.z = tilt;
  g.add(slab);

  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.14), stoneMat);
  crossV.position.set(0, 1.36, 0);
  crossV.rotation.z = tilt;
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.14), stoneMat);
  crossH.position.set(0, 1.44, 0);
  crossH.rotation.z = tilt;
  g.add(crossV, crossH);
  return g;
}

/**
 * Composite Wrought-Iron Brazier (safe light refuge) with multi-tongue fire.
 */
export function buildBrazier(
  ironMat: THREE.Material,
  isSoftwareGl: boolean,
  flameColor = 0xff8c32,
): { group: THREE.Group; flameMesh: THREE.Mesh } {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.56, 0.22, 8), ironMat);
  base.position.y = 0.11;
  g.add(base);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.21, 0.92, 8), ironMat);
  stem.position.y = 0.65;
  g.add(stem);

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.24, 0.34, 10), ironMat);
  bowl.position.y = 1.24;
  g.add(bowl);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.26, 4), ironMat);
    spike.position.set(Math.cos(a) * 0.5, 1.48, Math.sin(a) * 0.5);
    g.add(spike);
  }

  const coals = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.32, 0.08, 10),
    new THREE.MeshStandardMaterial({
      color: 0x5c180c,
      emissive: flameColor,
      emissiveIntensity: 1.3,
      roughness: 0.9,
    }),
  );
  coals.position.y = 1.4;
  g.add(coals);

  const flameMat = new THREE.MeshStandardMaterial({
    color: flameColor,
    emissive: flameColor,
    emissiveIntensity: 2.8,
    roughness: 0.2,
    transparent: true,
    opacity: 0.9,
  });
  const flameMesh = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.62, 7), flameMat);
  flameMesh.position.y = 1.68;

  const subFlameA = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 6), flameMat);
  subFlameA.position.set(-0.12, -0.06, 0.08);
  subFlameA.rotation.z = 0.22;
  const subFlameB = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.38, 6), flameMat);
  subFlameB.position.set(0.11, -0.08, -0.07);
  subFlameB.rotation.z = -0.2;
  flameMesh.add(subFlameA, subFlameB);
  g.add(flameMesh);

  if (!isSoftwareGl) {
    const pt = new THREE.PointLight(flameColor, 2.2, 10, 1.8);
    pt.position.y = 1.85;
    g.add(pt);
  }
  return { group: g, flameMesh };
}

/**
 * Relic Pedestal & Hovering Artifact (Dracula: Resurrection / Last Sanctuary collectible).
 */
export function buildRelicPedestal(
  ironMat: THREE.Material,
  brassMat: THREE.Material,
): { group: THREE.Group; artifact: THREE.Group; beam: THREE.Mesh } {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.56), ironMat);
  base.position.y = 0.11;
  g.add(base);

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.78, 8), ironMat);
  ped.position.y = 0.61;
  g.add(ped);

  const cushion = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.1, 0.46),
    new THREE.MeshStandardMaterial({ color: 0x4a1219, roughness: 0.85 }),
  );
  cushion.position.y = 1.05;
  g.add(cushion);

  const artifact = new THREE.Group();
  artifact.position.y = 1.5;

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.04, 8, 16),
    new THREE.MeshStandardMaterial({
      color: 0xffe08a,
      emissive: 0xd99b2e,
      emissiveIntensity: 1.5,
      metalness: 0.9,
      roughness: 0.18,
    }),
  );
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.12, 0),
    new THREE.MeshStandardMaterial({
      color: 0x63f2cf,
      emissive: 0x2ec497,
      emissiveIntensity: 2.0,
      roughness: 0.15,
    }),
  );
  artifact.add(ring, gem);
  g.add(artifact);

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.3, 6.2, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x63f2cf,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  beam.position.y = 3.1;
  g.add(beam);

  return { group: g, artifact, beam };
}

/**
 * Composite Epistolary Lectern (carved stand + weathered parchment + wax seal + golden shaft).
 */
export function buildClueLectern(
  woodMat: THREE.Material,
  brassMat: THREE.Material,
): { group: THREE.Group; beacon: THREE.Mesh; beam: THREE.Mesh } {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.18, 8), woodMat);
  base.position.y = 0.09;
  g.add(base);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.0, 8), woodMat);
  post.position.y = 0.62;
  g.add(post);

  const desk = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.07, 0.54), woodMat);
  desk.position.set(0, 1.15, 0);
  desk.rotation.x = 0.36;
  g.add(desk);

  const paper = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.03, 0.4),
    new THREE.MeshStandardMaterial({
      color: 0xe8dcc2,
      emissive: 0x6b532e,
      emissiveIntensity: 0.6,
      roughness: 0.85,
    }),
  );
  paper.position.set(0, 1.19, -0.01);
  paper.rotation.x = 0.36;
  g.add(paper);

  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 10), brassMat);
  seal.position.set(0.18, 1.21, 0.08);
  seal.rotation.x = 0.36;
  g.add(seal);

  const beacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.15, 0),
    new THREE.MeshStandardMaterial({
      color: 0xf5cf87,
      emissive: 0xf5cf87,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    }),
  );
  beacon.position.y = 1.68;
  g.add(beacon);

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.36, 6.5, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xf2c97d,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  beam.position.y = 3.25;
  g.add(beam);

  return { group: g, beacon, beam };
}

/**
 * Composite Chapter Altar / Condenser / Seal Pedestal.
 */
export function buildAltarRig(
  stoneMat: THREE.Material,
  brassMat: THREE.Material,
): { group: THREE.Group; crystal: THREE.Mesh; ring: THREE.Mesh; beam: THREE.Mesh } {
  const g = new THREE.Group();
  const step = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 1.05, 0.25, 8), stoneMat);
  step.position.y = 0.125;
  g.add(step);

  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.54, 0.96, 8), stoneMat);
  col.position.y = 0.72;
  g.add(col);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.055, 8, 20), brassMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 1.23;
  g.add(ring);

  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.26, 0),
    new THREE.MeshStandardMaterial({
      color: 0xa83232,
      emissive: 0x801a1a,
      emissiveIntensity: 1.6,
      roughness: 0.2,
      metalness: 0.3,
    }),
  );
  crystal.position.y = 1.64;
  g.add(crystal);

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.52, 7.2, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xd9483b,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  beam.position.y = 3.6;
  g.add(beam);

  return { group: g, crystal, ring, beam };
}

/**
 * Anatomically detailed Horror Creature Rigs:
 * - 'hound': Dire Wolf / Lycan (Crown of Ancient Stone)
 * - 'bride': Three Brides of Dracula (Black, Crimson, Midnight-Blue gowns + bat wings)
 * - 'stalker': Chapter Bosses (Cap. II Frankenstein's Creature w/ chains & violet-blue lightning; Dracula w/ crimson-velvet cape & chalice)
 */
export function buildEnemyRig(
  archetype: 'hound' | 'bride' | 'stalker',
  shadowMap: THREE.Texture,
  isBoss = false,
  chapterSetting: 'transylvania' | 'ingolstadt' | 'london' | 'arctic' = 'transylvania',
  enemyIndex = 0,
): {
  group: THREE.Group;
  body: THREE.Group;
  telegraphRing: THREE.Mesh;
  detectRing: THREE.Mesh;
  hpBarGroup: THREE.Group;
  hpFill: THREE.Mesh;
  hitMaterials: THREE.MeshStandardMaterial[];
  wings?: { left: THREE.Group; right: THREE.Group };
  arcaneRings: THREE.Mesh[];
  lightningArcs: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  group.add(createContactShadow(shadowMap, isBoss ? 1.35 : archetype === 'stalker' ? 1.2 : 0.85));

  const hitMaterials: THREE.MeshStandardMaterial[] = [];
  let wings: { left: THREE.Group; right: THREE.Group } | undefined;
  let arcaneRings: THREE.Mesh[] = [];
  let lightningArcs: THREE.Mesh[] = [];

  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff1a10,
    emissiveIntensity: 3.4,
  });
  const wingMembraneMat = new THREE.MeshStandardMaterial({
    color: 0x1a1316,
    roughness: 0.76,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const wingBoneMat = new THREE.MeshStandardMaterial({
    color: 0x2b2220,
    roughness: 0.65,
  });

  if (archetype === 'hound') {
    // Tall hunched bipedal Werewolf (Hombre Lobo) so it reads unmistakably in moonlit dark scenes
    const s = isBoss ? 1.24 : 1.04;
    const furMat = new THREE.MeshStandardMaterial({
      color: isBoss ? 0x5c4f61 : 0x4b4252,
      emissive: isBoss ? 0x1e1424 : 0x120e17,
      emissiveIntensity: 0.35,
      roughness: 0.86,
      metalness: 0.08,
    });
    const chestFurMat = new THREE.MeshStandardMaterial({
      color: isBoss ? 0x7d7080 : 0x69606e,
      roughness: 0.9,
    });
    const clawMat = new THREE.MeshStandardMaterial({
      color: 0xe6dfd0,
      roughness: 0.45,
      metalness: 0.15,
    });
    const wolfEyeMat = new THREE.MeshBasicMaterial({
      color: isBoss ? 0xffb830 : 0xffcc44,
    });
    hitMaterials.push(furMat, chestFurMat);

    const wolf = new THREE.Group();
    wolf.scale.setScalar(s);

    // Powerful hunched torso & broad muscular shoulders
    const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), furMat);
    pelvis.scale.set(0.95, 0.88, 0.88);
    pelvis.position.set(0, 0.92, 0.08);
    wolf.add(pelvis);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.28, 0.72, 10), furMat);
    torso.scale.set(1.06, 1.0, 0.82);
    torso.position.set(0, 1.32, -0.02);
    torso.rotation.x = 0.26;
    wolf.add(torso);

    const mane = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), chestFurMat);
    mane.scale.set(1.1, 0.72, 0.85);
    mane.position.set(0, 1.56, -0.1);
    wolf.add(mane);

    // Back fur ridge spines
    for (let i = 0; i < 3; i++) {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 5), chestFurMat);
      tuft.position.set(0, 1.56 - i * 0.18, 0.22 + i * 0.06);
      tuft.rotation.x = 1.1;
      wolf.add(tuft);
    }

    // Wolf head, long snarling snout, tall ears, amber eyes & white fangs
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 10), furMat);
    head.position.set(0, 1.84, -0.2);
    wolf.add(head);

    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 0.42, 8), chestFurMat);
    snout.rotation.x = Math.PI / 2 + 0.12;
    snout.position.set(0, 1.79, -0.46);
    wolf.add(snout);

    const nose = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0x161218 }),
    );
    nose.position.set(0, 1.81, -0.66);
    wolf.add(nose);

    const fangL = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.11, 5), clawMat);
    fangL.position.set(-0.055, 1.72, -0.58);
    fangL.rotation.x = Math.PI;
    const fangR = fangL.clone();
    fangR.position.x = 0.055;
    wolf.add(fangL, fangR);

    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.34, 5), furMat);
    earL.position.set(-0.15, 2.12, -0.16);
    earL.rotation.z = 0.24;
    const earR = earL.clone();
    earR.position.x = 0.15;
    earR.rotation.z = -0.24;
    wolf.add(earL, earR);

    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.044, 6, 6), wolfEyeMat);
    eyeL.position.set(-0.1, 1.89, -0.4);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.1;
    wolf.add(eyeL, eyeR);

    // Outstretched muscular arms + ivory claws
    for (const side of [-1, 1]) {
      const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.56, 7), furMat);
      upperArm.position.set(side * 0.48, 1.32, -0.14);
      upperArm.rotation.z = side * 0.28;
      upperArm.rotation.x = 0.6;
      const foreArm = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.065, 0.52, 7), chestFurMat);
      foreArm.position.set(side * 0.52, 1.06, -0.46);
      foreArm.rotation.x = 1.05;
      wolf.add(upperArm, foreArm);

      for (let c = -1; c <= 1; c++) {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.16, 4), clawMat);
        claw.position.set(side * 0.52 + c * 0.036, 0.96, -0.74);
        claw.rotation.x = -Math.PI / 2 - 0.2;
        wolf.add(claw);
      }
    }

    // Muscular digitigrade wolf legs
    for (const side of [-1, 1]) {
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.095, 0.54, 7), furMat);
      thigh.position.set(side * 0.22, 0.66, 0.02);
      thigh.rotation.x = -0.22;
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.065, 0.52, 7), chestFurMat);
      shin.position.set(side * 0.22, 0.28, 0.12);
      shin.rotation.x = 0.2;
      const paw = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.1, 0.28), furMat);
      paw.position.set(side * 0.22, 0.05, -0.02);
      wolf.add(thigh, shin, paw);
    }

    // Thick bushy wolf tail
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.85, 7), chestFurMat);
    tail.position.set(0, 0.88, 0.52);
    tail.rotation.x = 1.05;
    wolf.add(tail);

    body.add(wolf);
  } else if (archetype === 'bride') {
    // Three Brides from Crown of Ancient Stone: Crimson, Midnight-Blue, Obsidian Black
    const brideVariant = enemyIndex % 3;
    const gownColor = isBoss
      ? 0x6b1220
      : brideVariant === 0
        ? 0x16141c
        : brideVariant === 1
          ? 0x5c1422
          : 0x142442;
    const gownMat = new THREE.MeshStandardMaterial({
      color: gownColor,
      emissive: isBoss ? 0x3b0912 : brideVariant === 2 ? 0x0a1730 : 0x180a16,
      emissiveIntensity: 0.45,
      roughness: 0.75,
    });
    const bloodHemMat = new THREE.MeshStandardMaterial({
      color: 0x3b1218,
      roughness: 0.85,
    });
    const paleSkin = new THREE.MeshStandardMaterial({ color: 0xc8c0c4, roughness: 0.65 });
    const veilMat = new THREE.MeshStandardMaterial({
      color: 0x1e1824,
      transparent: true,
      opacity: 0.76,
      roughness: 0.9,
      side: THREE.DoubleSide,
    });
    hitMaterials.push(gownMat, bloodHemMat);

    const skirtPoints = [
      new THREE.Vector2(0.56, 0.06),
      new THREE.Vector2(0.42, 0.55),
      new THREE.Vector2(0.18, 1.05),
      new THREE.Vector2(0.22, 1.48),
      new THREE.Vector2(0.11, 1.6),
    ];
    const dress = new THREE.Mesh(new THREE.LatheGeometry(skirtPoints, 16), gownMat);
    body.add(dress);

    const corset = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 0.42, 12), bloodHemMat);
    corset.position.y = 1.24;
    body.add(corset);

    wings = buildBatWings(wingMembraneMat, wingBoneMat, isBoss ? 0.96 : 0.78);
    body.add(wings.left, wings.right);

    const armGeo = new THREE.CylinderGeometry(0.042, 0.03, 0.68, 7);
    const armL = new THREE.Mesh(armGeo, paleSkin);
    armL.position.set(-0.24, 1.38, -0.22);
    armL.rotation.x = 1.1;
    armL.rotation.z = -0.15;
    const armR = new THREE.Mesh(armGeo, paleSkin);
    armR.position.set(0.24, 1.38, -0.22);
    armR.rotation.x = 1.1;
    armR.rotation.z = 0.15;
    body.add(armL, armR);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), paleSkin);
    head.position.y = 1.78;
    body.add(head);

    const veil = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.2, 10, 1, true), veilMat);
    veil.position.set(0, 1.42, 0.14);
    veil.rotation.x = 0.22;
    body.add(veil);

    const crown = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.025, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0xb89650, metalness: 0.85, roughness: 0.3 }),
    );
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 1.93;
    body.add(crown);

    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), eyeMat);
    eyeL.position.set(-0.06, 1.79, -0.145);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.06;
    body.add(eyeL, eyeR);

    if (isBoss) {
      arcaneRings = buildArcaneRings(2, 0.75);
      for (const r of arcaneRings) body.add(r);
    }
  } else if (chapterSetting === 'ingolstadt') {
    // ── CHAPTER II BOSS: VICTOR FRANKENSTEIN'S CREATURE ("Anatomy of Sorrow") ──
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x8ea0b2, roughness: 0.7 });
    const ironChainMat = new THREE.MeshStandardMaterial({
      color: 0x454d59,
      roughness: 0.35,
      metalness: 0.88,
    });
    const stitchMat = new THREE.MeshStandardMaterial({ color: 0x262933, roughness: 0.85 });
    const boltEyeMat = new THREE.MeshStandardMaterial({
      color: 0x99f0ff,
      emissive: 0x5cc6ff,
      emissiveIntensity: 3.4,
    });
    hitMaterials.push(skinMat, ironChainMat);

    const legGeo = new THREE.CylinderGeometry(0.16, 0.14, 0.92, 10);
    const legL = new THREE.Mesh(legGeo, new THREE.MeshStandardMaterial({ color: 0x16171d, roughness: 0.88 }));
    legL.position.set(-0.24, 0.46, 0);
    const legR = legL.clone();
    legR.position.x = 0.24;
    body.add(legL, legR);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.35, 0.92, 12), skinMat);
    torso.position.y = 1.38;
    const shoulders = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.34, 0.48), skinMat);
    shoulders.position.y = 1.74;
    body.add(torso, shoulders);

    const chestScar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.03, 0.05), stitchMat);
    chestScar.position.set(0, 1.5, -0.4);
    chestScar.rotation.z = 0.24;
    body.add(chestScar);

    const chainA = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.042, 7, 20), ironChainMat);
    chainA.position.set(0, 1.48, 0);
    chainA.rotation.set(1.22, 0.3, 0.42);
    const chainB = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.042, 7, 20), ironChainMat);
    chainB.position.set(0, 1.44, 0);
    chainB.rotation.set(1.22, -0.3, -0.42);
    body.add(chainA, chainB);

    const armGeo = new THREE.CylinderGeometry(0.12, 0.1, 0.85, 8);
    const armL = new THREE.Mesh(armGeo, skinMat);
    armL.position.set(-0.56, 1.48, -0.18);
    armL.rotation.x = 0.65;
    const armR = new THREE.Mesh(armGeo, skinMat);
    armR.position.set(0.56, 1.52, -0.26);
    armR.rotation.x = 0.9;
    body.add(armL, armR);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.42, 0.36), skinMat);
    head.position.y = 2.12;
    body.add(head);

    const boltGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.22, 8);
    boltGeo.rotateZ(Math.PI / 2);
    const boltL = new THREE.Mesh(boltGeo, ironChainMat);
    boltL.position.set(-0.23, 1.98, 0);
    const boltR = boltL.clone();
    boltR.position.x = 0.23;
    body.add(boltL, boltR);

    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), boltEyeMat);
    eyeL.position.set(-0.075, 2.14, -0.185);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.075;
    body.add(eyeL, eyeR);

    arcaneRings = buildArcaneRings(2, 0.94, 0xa16bff, 0x5cc6ff);
    for (const r of arcaneRings) {
      r.position.y = 1.48;
      body.add(r);
    }
    lightningArcs = buildGalvanicLightningArcs(2, 0.72);
    for (const arc of lightningArcs) {
      arc.position.y = 1.45;
      body.add(arc);
    }
  } else {
    // ── COUNT DRACULA / SOVEREIGN BOSS (Crown of Ancient Stone Crimson Velvet + Nocturnal Wings) ──
    const coatMat = new THREE.MeshStandardMaterial({
      color: 0x10131b,
      roughness: 0.84,
      side: THREE.DoubleSide,
    });
    const crimsonVelvet = new THREE.MeshStandardMaterial({
      color: 0x7c0e18,
      emissive: 0x3b040a,
      emissiveIntensity: 0.38,
      roughness: 0.72,
      side: THREE.DoubleSide,
    });
    const armorMat = new THREE.MeshStandardMaterial({
      color: 0x1c212e,
      roughness: 0.42,
      metalness: 0.56,
    });
    const fleshMat = new THREE.MeshStandardMaterial({ color: 0xcbc3c0, roughness: 0.68 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x20232b, roughness: 0.7 });
    const fangMat = new THREE.MeshStandardMaterial({ color: 0xf4efe8, roughness: 0.35 });
    hitMaterials.push(coatMat, armorMat, crimsonVelvet);

    const coatPoints = [
      new THREE.Vector2(0.72, 0.08),
      new THREE.Vector2(0.58, 0.82),
      new THREE.Vector2(0.36, 1.45),
      new THREE.Vector2(0.45, 1.85),
      new THREE.Vector2(0.22, 1.98),
    ];
    const torso = new THREE.Mesh(new THREE.LatheGeometry(coatPoints, 14), coatMat);
    body.add(torso);

    const cape = new THREE.Mesh(
      new THREE.ConeGeometry(0.86, 1.88, 10, 1, true, -Math.PI * 0.35, Math.PI * 0.7),
      coatMat,
    );
    cape.position.set(0, 1.14, 0.25);
    cape.rotation.x = 0.26;
    const crimsonCapeInner = new THREE.Mesh(
      new THREE.ConeGeometry(0.82, 1.82, 10, 1, true, -Math.PI * 0.32, Math.PI * 0.64),
      crimsonVelvet,
    );
    crimsonCapeInner.position.set(0, 1.15, 0.22);
    crimsonCapeInner.rotation.x = 0.26;
    body.add(cape, crimsonCapeInner);

    const breastplate = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.42, 0.44), armorMat);
    breastplate.position.y = 1.74;
    body.add(breastplate);

    const highCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.24, 0.42, 12, 1, true, Math.PI * 0.2, Math.PI * 1.6),
      crimsonVelvet,
    );
    highCollar.position.set(0, 2.04, 0.06);
    highCollar.rotation.y = Math.PI;
    body.add(highCollar);

    wings = buildBatWings(wingMembraneMat, wingBoneMat, isBoss ? 1.32 : 1.05);
    wings.left.position.set(-0.24, 1.88, 0.24);
    wings.right.position.set(0.24, 1.88, 0.24);
    body.add(wings.left, wings.right);

    const hArmGeo = new THREE.CylinderGeometry(0.11, 0.085, 0.86, 8);
    const hArmL = new THREE.Mesh(hArmGeo, coatMat);
    hArmL.position.set(-0.56, 1.44, -0.14);
    hArmL.rotation.x = 0.65;
    const hArmR = new THREE.Mesh(hArmGeo, coatMat);
    hArmR.position.set(0.56, 1.48, -0.26);
    hArmR.rotation.x = 1.05;
    body.add(hArmL, hArmR);

    const sovereignHandGlow = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.2, 1),
      new THREE.MeshBasicMaterial({
        color: chapterSetting === 'arctic' ? 0x5cc6ff : 0xff3d4a,
        transparent: true,
        opacity: 0.86,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    sovereignHandGlow.position.set(0.56, 1.36, -0.68);
    body.add(sovereignHandGlow);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), fleshMat);
    head.position.y = 2.18;
    body.add(head);

    const earGeo = new THREE.ConeGeometry(0.055, 0.2, 5);
    const earL = new THREE.Mesh(earGeo, fleshMat);
    earL.position.set(-0.22, 2.2, 0.02);
    earL.rotation.z = 0.92;
    const earR = earL.clone();
    earR.position.x = 0.22;
    earR.rotation.z = -0.92;
    body.add(earL, earR);

    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.225, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairMat,
    );
    hairCap.position.set(0, 2.22, 0.04);
    hairCap.rotation.x = 0.36;
    body.add(hairCap);
    const hairMane = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.56, 7), hairMat);
    hairMane.position.set(0, 2.02, 0.2);
    hairMane.rotation.x = 2.68;
    body.add(hairMane);

    const fangL = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.07, 5), fangMat);
    fangL.position.set(-0.045, 2.08, -0.195);
    fangL.rotation.x = Math.PI;
    const fangR = fangL.clone();
    fangR.position.x = 0.045;
    body.add(fangL, fangR);

    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), eyeMat);
    eyeL.position.set(-0.075, 2.2, -0.195);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.075;
    body.add(eyeL, eyeR);

    arcaneRings = buildArcaneRings(2, 0.88, 0xd92834, 0xf2b857);
    for (const r of arcaneRings) {
      r.position.y = 1.45;
      body.add(r);
    }
  }

  if (isBoss) {
    body.scale.setScalar(1.16);
  }

  // Visible stealth detection floor ring
  const detectRing = new THREE.Mesh(
    new THREE.RingGeometry(0.96, 1.0, 36),
    new THREE.MeshBasicMaterial({
      color: isBoss ? 0x5cc6ff : 0xb8382c,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
  );
  detectRing.rotation.x = -Math.PI / 2;
  detectRing.position.y = 0.03;
  group.add(detectRing);

  // Visible ground telegraph warning ring
  const telegraphRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.3, 24),
    new THREE.MeshBasicMaterial({
      color: 0xff4538,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.045;
  group.add(telegraphRing);

  // Floating 3D health bar above creature
  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.y =
    archetype === 'hound'
      ? isBoss
        ? 3.1
        : 2.65
      : archetype === 'bride'
        ? isBoss
          ? 2.65
          : 2.32
        : 3.22;
  const barW = isBoss ? 1.5 : 1.1;
  const hpBg = new THREE.Mesh(
    new THREE.PlaneGeometry(barW + 0.08, 0.16),
    new THREE.MeshBasicMaterial({ color: isBoss ? 0x162638 : 0x111318, side: THREE.DoubleSide }),
  );
  const hpFill = new THREE.Mesh(
    new THREE.PlaneGeometry(barW, 0.09),
    new THREE.MeshBasicMaterial({ color: isBoss ? 0xe5a93c : 0xd9483b, side: THREE.DoubleSide }),
  );
  hpFill.position.z = 0.01;
  hpBarGroup.add(hpBg, hpFill);
  group.add(hpBarGroup);

  return {
    group,
    body,
    telegraphRing,
    detectRing,
    hpBarGroup,
    hpFill,
    hitMaterials,
    wings,
    arcaneRings,
    lightningArcs,
  };
}

/**
 * Composite Portal Gate (Exit to next chapter).
 */
export function buildPortalArch(
  stoneMat: THREE.Material,
  brassMat: THREE.Material,
): { group: THREE.Group; veil: THREE.Mesh; light: THREE.PointLight } {
  const g = new THREE.Group();
  const colGeo = new THREE.BoxGeometry(0.8, 4.8, 0.85);
  const leftCol = new THREE.Mesh(colGeo, stoneMat);
  leftCol.position.set(-1.65, 2.4, 0);
  const rightCol = new THREE.Mesh(colGeo, stoneMat);
  rightCol.position.set(1.65, 2.4, 0);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.78, 0.95), stoneMat);
  lintel.position.set(0, 4.9, 0);

  const gable = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.8, 4), stoneMat);
  gable.rotation.y = Math.PI / 4;
  gable.position.set(0, 6.1, 0);

  const keystone = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), brassMat);
  keystone.position.set(0, 4.9, 0.54);

  const veil = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 4.4),
    new THREE.MeshStandardMaterial({
      color: 0x264d45,
      emissive: 0x1d6b5b,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    }),
  );
  veil.position.set(0, 2.2, 0);

  const light = new THREE.PointLight(0x52e0c4, 2.4, 12, 1.5);
  light.position.set(0, 2.6, 1.4);

  g.add(leftCol, rightCol, lintel, gable, keystone, veil, light);
  return { group: g, veil, light };
}
