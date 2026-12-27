import * as THREE from 'three';
import { ContainerKind, CreatureKind, PropKind, ZoneDoorLink } from '../game/worldZones';
import { buildEnemyRig } from './models';

export interface InteractiveContainerRig {
  group: THREE.Group;
  lidOrDrawer: THREE.Object3D;
  beacon: THREE.Mesh;
  isDrawer: boolean;
  isWardrobe: boolean;
}

export interface DraculaCoffinRig {
  group: THREE.Group;
  lid: THREE.Group;
  draculaActor: THREE.Group;
  mistRing: THREE.Mesh;
}

export interface InteractivePropRig {
  group: THREE.Group;
  animPart: THREE.Object3D;
  ghostOverlay?: THREE.Mesh;
  beacon: THREE.Mesh;
}

export interface ZoneDoorRig {
  group: THREE.Group;
  veil: THREE.Mesh;
}

export function buildInteractiveContainerRig(
  kind: ContainerKind,
  woodMat: THREE.Material,
  brassMat: THREE.Material,
  ironMat: THREE.Material,
): InteractiveContainerRig {
  const group = new THREE.Group();
  const isDrawer = kind === 'drawer' || kind === 'desk';
  const isWardrobe = kind === 'wardrobe';

  const beaconHex =
    kind === 'chest_legendary'
      ? 0xffc845
      : kind === 'chest_special'
        ? 0x52f2d0
        : kind === 'chest_common'
          ? 0xd49b4e
          : 0x9ec4f0;

  const beaconMat = new THREE.MeshBasicMaterial({
    color: beaconHex,
    transparent: true,
    opacity: 0.85,
  });
  const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), beaconMat);

  if (isDrawer) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.86, 0.78), woodMat);
    body.position.y = 0.43;
    group.add(body);

    const topSlab = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 0.86), woodMat);
    topSlab.position.y = 0.89;
    group.add(topSlab);

    const drawerGroup = new THREE.Group();
    drawerGroup.position.set(0, 0.62, 0.14);
    const drawerFace = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.24, 0.58), woodMat);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.08), brassMat);
    handle.position.set(0, 0, 0.31);
    drawerGroup.add(drawerFace, handle);
    group.add(drawerGroup);

    if (kind === 'desk') {
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.18, 6), brassMat);
      candle.position.set(-0.48, 1.01, 0.1);
      group.add(candle);
    }

    beacon.position.set(0, 1.32, 0);
    group.add(beacon);
    return { group, lidOrDrawer: drawerGroup, beacon, isDrawer: true, isWardrobe: false };
  }

  if (isWardrobe) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 2.25, 0.76), woodMat);
    frame.position.y = 1.125;
    group.add(frame);

    const cornice = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, 0.88), woodMat);
    cornice.position.y = 2.3;
    group.add(cornice);

    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.62, 1.1, 0.39);
    const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.98, 0.06), woodMat);
    doorMesh.position.x = 0.61;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), brassMat);
    knob.position.set(1.1, 0, 0.06);
    doorPivot.add(doorMesh, knob);
    group.add(doorPivot);

    beacon.position.set(0, 2.65, 0);
    group.add(beacon);
    return { group, lidOrDrawer: doorPivot, beacon, isDrawer: false, isWardrobe: true };
  }

  // Ornate Chest (Common / Special / Legendary)
  const chestColorMat =
    kind === 'chest_legendary'
      ? new THREE.MeshStandardMaterial({
          color: 0x6b141c,
          emissive: 0x3b080d,
          emissiveIntensity: 0.45,
          roughness: 0.42,
          metalness: 0.4,
        })
      : kind === 'chest_special'
        ? new THREE.MeshStandardMaterial({
            color: 0x162b38,
            emissive: 0x0a1c26,
            emissiveIntensity: 0.4,
            roughness: 0.45,
            metalness: 0.35,
          })
        : woodMat;

  const trimMat = kind === 'chest_common' ? ironMat : brassMat;

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.56, 0.78), chestColorMat);
  base.position.y = 0.28;
  group.add(base);

  const bandL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.6, 0.82), trimMat);
  bandL.position.set(-0.42, 0.29, 0);
  const bandR = bandL.clone();
  bandR.position.x = 0.42;
  group.add(bandL, bandR);

  const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.08), trimMat);
  lockPlate.position.set(0, 0.46, 0.4);
  group.add(lockPlate);

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.56, -0.38);
  const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.24, 0.8), chestColorMat);
  lidMesh.position.set(0, 0.12, 0.38);
  const lidTrim = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.06, 0.14), trimMat);
  lidTrim.position.set(0, 0.25, 0.38);
  lidPivot.add(lidMesh, lidTrim);
  group.add(lidPivot);

  beacon.position.set(0, 1.25, 0);
  group.add(beacon);

  return { group, lidOrDrawer: lidPivot, beacon, isDrawer: false, isWardrobe: false };
}

export function buildDraculaCoffinRig(
  stoneMat: THREE.Material,
  woodMat: THREE.Material,
  brassMat: THREE.Material,
): DraculaCoffinRig {
  const group = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.22, 2.8), stoneMat);
  plinth.position.y = 0.11;
  group.add(plinth);

  const boxL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.65, 2.45), woodMat);
  boxL.position.set(-0.62, 0.52, 0);
  const boxR = boxL.clone();
  boxR.position.x = 0.62;
  const boxHead = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.65, 0.16), woodMat);
  boxHead.position.set(0, 0.52, -1.14);
  const boxFoot = boxHead.clone();
  boxFoot.position.z = 1.14;
  group.add(boxL, boxR, boxHead, boxFoot);

  const velvetBed = new THREE.Mesh(
    new THREE.BoxGeometry(1.08, 0.12, 2.12),
    new THREE.MeshStandardMaterial({ color: 0x5c0c14, roughness: 0.85 }),
  );
  velvetBed.position.y = 0.28;
  group.add(velvetBed);

  // Sliding / hinged Coffin Lid
  const lid = new THREE.Group();
  lid.position.set(0, 0.86, 0);
  const lidWood = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.18, 2.48), woodMat);
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 1.35), brassMat);
  crossV.position.y = 0.11;
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.05, 0.14), brassMat);
  crossH.position.set(0, 0.11, -0.3);
  lid.add(lidWood, crossV, crossH);
  group.add(lid);

  // Dracula Emerging Silhouette inside the coffin
  const draculaActor = new THREE.Group();
  draculaActor.position.set(0, 0.42, 0.1);
  draculaActor.rotation.x = -Math.PI / 2;
  draculaActor.visible = false;

  const cloakMat = new THREE.MeshStandardMaterial({ color: 0x10131b, roughness: 0.78 });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0x8c101b,
    emissive: 0x3b040a,
    emissiveIntensity: 0.5,
    roughness: 0.65,
  });
  const paleMat = new THREE.MeshStandardMaterial({ color: 0xd4cbc6, roughness: 0.6 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2b38 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.44, 1.35, 10), cloakMat);
  body.position.y = 0.68;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.34, 10, 1, true), crimsonMat);
  collar.position.y = 1.46;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), paleMat);
  head.position.y = 1.6;
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), eyeMat);
  eyeL.position.set(-0.06, 1.62, 0.16);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.06;
  draculaActor.add(body, collar, head, eyeL, eyeR);
  group.add(draculaActor);

  const mistRing = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.85, 24),
    new THREE.MeshBasicMaterial({
      color: 0xb82230,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  mistRing.rotation.x = -Math.PI / 2;
  mistRing.position.y = 0.04;
  group.add(mistRing);

  return { group, lid, draculaActor, mistRing };
}

export function buildInteractivePropRig(
  kind: PropKind,
  stoneMat: THREE.Material,
  woodMat: THREE.Material,
  brassMat: THREE.Material,
  ironMat: THREE.Material,
): InteractivePropRig {
  const group = new THREE.Group();
  let animPart: THREE.Object3D = new THREE.Group();
  let ghostOverlay: THREE.Mesh | undefined;

  const beacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.11, 0),
    new THREE.MeshBasicMaterial({ color: 0x72d4ff }),
  );

  if (kind === 'piano') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.56, 1.25), woodMat);
    body.position.y = 0.92;
    group.add(body);

    [
      [-0.82, 0.5],
      [0.82, 0.5],
      [0, -0.5],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.68, 7), woodMat);
      leg.position.set(lx, 0.34, lz);
      group.add(leg);
    });

    const keys = new THREE.Mesh(
      new THREE.BoxGeometry(1.62, 0.06, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xf0eadc, roughness: 0.35 }),
    );
    keys.position.set(0, 0.88, 0.58);
    group.add(keys);

    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.06, 1.15), woodMat);
    lid.position.set(0, 1.38, -0.2);
    lid.rotation.x = -0.35;
    group.add(lid);
    animPart = lid;
    beacon.position.y = 1.85;
  } else if (kind === 'mirror') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.35, 0.16), brassMat);
    frame.position.y = 1.25;
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 2.02),
      new THREE.MeshStandardMaterial({
        color: 0x3b4d66,
        metalness: 0.9,
        roughness: 0.08,
      }),
    );
    glass.position.set(0, 1.25, 0.09);
    ghostOverlay = new THREE.Mesh(
      new THREE.PlaneGeometry(0.88, 1.88),
      new THREE.MeshBasicMaterial({
        color: 0x7cf5ff,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
      }),
    );
    ghostOverlay.position.set(0, 1.25, 0.11);
    group.add(frame, glass, ghostOverlay);
    animPart = glass;
    beacon.position.y = 2.68;
  } else if (kind === 'clock') {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.76, 2.35, 0.56), woodMat);
    tower.position.y = 1.18;
    const dial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.06, 16),
      new THREE.MeshStandardMaterial({ color: 0xefe3c6, roughness: 0.4 }),
    );
    dial.rotation.x = Math.PI / 2;
    dial.position.set(0, 1.86, 0.28);
    const pendulum = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, 0.72, 8), brassMat);
    pendulum.position.set(0, 1.05, 0.28);
    group.add(tower, dial, pendulum);
    animPart = pendulum;
    beacon.position.y = 2.65;
  } else if (kind === 'bookshelf_secret') {
    const shelf = new THREE.Group();
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.8, 0.55), woodMat);
    back.position.y = 1.4;
    shelf.add(back);
    const bookColors = [0x7a1c24, 0x1c3d59, 0x2a4d36, 0x5c421e];
    for (let r = 0; r < 4; r++) {
      for (let b = -3; b <= 3; b++) {
        const bk = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.42, 0.36),
          new THREE.MeshStandardMaterial({
            color: bookColors[(r + b + 8) % bookColors.length],
            roughness: 0.8,
          }),
        );
        bk.position.set(b * 0.3, 0.45 + r * 0.62, 0.16);
        shelf.add(bk);
      }
    }
    group.add(shelf);
    animPart = shelf;
    beacon.position.y = 3.05;
  } else if (kind === 'painting_switch') {
    const pivot = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.15, 0.14), brassMat);
    frame.position.y = 1.75;
    const canvas = new THREE.Mesh(
      new THREE.PlaneGeometry(1.42, 1.82),
      new THREE.MeshStandardMaterial({
        color: 0x451218,
        emissive: 0x240609,
        emissiveIntensity: 0.4,
        roughness: 0.7,
      }),
    );
    canvas.position.set(0, 1.75, 0.08);
    pivot.add(frame, canvas);
    group.add(pivot);
    animPart = pivot;
    beacon.position.y = 3.05;
  } else if (kind === 'candelabra_switch') {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, 1.45, 8), ironMat);
    stem.position.y = 0.725;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.08), brassMat);
    arm.position.y = 1.48;
    const flames = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.MeshStandardMaterial({
        color: 0xffaa44,
        emissive: 0xff7722,
        emissiveIntensity: 1.8,
      }),
    );
    flames.position.y = 1.74;
    group.add(stem, arm, flames);
    animPart = arm;
    beacon.position.y = 2.1;
  } else if (kind === 'lever') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.48, 0.75), stoneMat);
    base.position.y = 0.24;
    const handlePivot = new THREE.Group();
    handlePivot.position.y = 0.48;
    handlePivot.rotation.z = -0.5;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 8), ironMat);
    rod.position.y = 0.48;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), brassMat);
    knob.position.y = 0.96;
    handlePivot.add(rod, knob);
    group.add(base, handlePivot);
    animPart = handlePivot;
    beacon.position.y = 1.65;
  } else if (kind === 'statue_rotate') {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.9, 10), stoneMat);
    ped.position.y = 0.45;
    group.add(ped);

    const statuePivot = new THREE.Group();
    statuePivot.position.y = 0.9;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.1, 8), stoneMat);
    body.position.y = 0.55;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), stoneMat);
    head.position.y = 1.24;
    const wingL = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.85, 4), stoneMat);
    wingL.position.set(-0.34, 0.85, -0.14);
    wingL.rotation.z = 0.55;
    const wingR = wingL.clone();
    wingR.position.x = 0.34;
    wingR.rotation.z = -0.55;
    statuePivot.add(body, head, wingL, wingR);
    group.add(statuePivot);
    animPart = statuePivot;
    beacon.position.y = 2.45;
  } else if (kind === 'vial') {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 0.85, 8), ironMat);
    stand.position.y = 0.425;
    const flask = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.2, 1),
      new THREE.MeshStandardMaterial({
        color: 0x55ffe0,
        emissive: 0x26bfa0,
        emissiveIntensity: 2.0,
        roughness: 0.15,
      }),
    );
    flask.position.y = 1.12;
    group.add(stand, flask);
    animPart = flask;
    beacon.position.y = 1.65;
  } else {
    // book / lore_table
    const table = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.82, 0.86), woodMat);
    table.position.y = 0.41;
    const tome = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.1, 0.36),
      new THREE.MeshStandardMaterial({
        color: 0x6b1822,
        emissive: 0x330a10,
        emissiveIntensity: 0.45,
        roughness: 0.7,
      }),
    );
    tome.position.y = 0.87;
    group.add(table, tome);
    animPart = tome;
    beacon.position.y = 1.35;
  }

  group.add(beacon);
  return { group, animPart, ghostOverlay, beacon };
}

function createDoorLabelSprite(text: string, variant: 'exit' | 'secret' | 'normal'): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const borderColor =
      variant === 'exit' ? '#63f2b8' : variant === 'secret' ? '#63f2cf' : '#8ac4ff';
    const bgColor =
      variant === 'exit'
        ? 'rgba(10, 36, 26, 0.92)'
        : variant === 'secret'
          ? 'rgba(10, 34, 34, 0.92)'
          : 'rgba(12, 22, 38, 0.92)';

    ctx.fillStyle = bgColor;
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(12, 12, 488, 72, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = variant === 'exit' ? '#d8fff0' : '#f4f7fb';
    ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const display = text.length > 36 ? `${text.slice(0, 35)}…` : text;
    ctx.fillText(display, 256, 49);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(4.6, 0.86, 1);
  sprite.position.set(0, 4.45, 0);
  sprite.renderOrder = 20;
  return sprite;
}

export function buildZoneDoorRig(
  door: ZoneDoorLink,
  stoneMat: THREE.Material,
  brassMat: THREE.Material,
): ZoneDoorRig {
  const group = new THREE.Group();
  const isExitToCastle = door.targetZoneId === 'castle_dracula';
  const frameMat = door.isSecret || isExitToCastle ? brassMat : stoneMat;

  const colL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.6, 0.45), frameMat);
  colL.position.set(-1.15, 1.8, 0);
  const colR = colL.clone();
  colR.position.x = 1.15;
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.48, 0.55), frameMat);
  top.position.set(0, 3.7, 0);

  const veil = new THREE.Mesh(
    new THREE.PlaneGeometry(1.85, 3.3),
    new THREE.MeshStandardMaterial({
      color: isExitToCastle ? 0x35d694 : door.isSecret ? 0x255e54 : 0x2b3c5c,
      emissive: isExitToCastle ? 0x1ea870 : door.isSecret ? 0x1c7a69 : 0x1b2c4d,
      emissiveIntensity: isExitToCastle ? 1.3 : 1.0,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
    }),
  );
  veil.position.set(0, 1.7, 0);

  const threshold = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 2.1),
    new THREE.MeshBasicMaterial({
      color: isExitToCastle ? 0x52f2b3 : door.isSecret ? 0x63f2cf : 0x5ca8ff,
      transparent: true,
      opacity: isExitToCastle ? 0.42 : 0.24,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  threshold.rotation.x = -Math.PI / 2;
  threshold.position.set(0, 0.04, 1.05);

  const plaque = createDoorLabelSprite(
    door.label,
    isExitToCastle ? 'exit' : door.isSecret ? 'secret' : 'normal',
  );

  group.add(colL, colR, top, veil, threshold, plaque);
  group.position.set(door.x, 0, door.z);
  if (door.wallSide === 'east') group.rotation.y = -Math.PI / 2;
  else if (door.wallSide === 'west' || door.wallSide === 'secret') {
    group.rotation.y = Math.abs(door.x) > 10 ? (door.x < 0 ? Math.PI / 2 : -Math.PI / 2) : 0;
  } else if (door.wallSide === 'south') {
    group.rotation.y = Math.PI;
  }

  return { group, veil };
}

export function buildExtendedCreatureRig(
  kind: CreatureKind,
  shadowMap: THREE.Texture,
  isBoss = false,
  setting: 'transylvania' | 'ingolstadt' | 'london' | 'arctic' = 'transylvania',
  enemyIndex = 0,
) {
  if (kind === 'hound' || kind === 'bride' || kind === 'stalker') {
    return buildEnemyRig(kind, shadowMap, isBoss, setting, enemyIndex);
  }
  if (kind === 'vampire') {
    return buildEnemyRig('stalker', shadowMap, isBoss, 'transylvania', enemyIndex);
  }
  if (kind === 'experiment') {
    return buildEnemyRig('stalker', shadowMap, isBoss, 'ingolstadt', enemyIndex);
  }

  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const shadowDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(isBoss ? 2.4 : 1.7, isBoss ? 2.4 : 1.7),
    new THREE.MeshBasicMaterial({
      map: shadowMap,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  group.add(shadowDisc);

  const hitMaterials: THREE.MeshStandardMaterial[] = [];

  if (kind === 'spider') {
    const chitinMat = new THREE.MeshStandardMaterial({ color: 0x18131d, roughness: 0.65 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x6ef556 });
    hitMaterials.push(chitinMat);

    const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), chitinMat);
    abdomen.scale.set(1.0, 0.85, 1.35);
    abdomen.position.set(0, 0.55, 0.36);
    const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), chitinMat);
    thorax.position.set(0, 0.5, -0.22);
    body.add(abdomen, thorax);

    for (let e = -1; e <= 1; e++) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), eyeMat);
      eye.position.set(e * 0.09, 0.56, -0.48);
      body.add(eye);
    }

    const legGeo = new THREE.CylinderGeometry(0.035, 0.02, 0.92, 6);
    for (let s = -1; s <= 1; s += 2) {
      for (let l = 0; l < 4; l++) {
        const leg = new THREE.Mesh(legGeo, chitinMat);
        const zOff = -0.3 + l * 0.22;
        leg.position.set(s * 0.52, 0.42, zOff);
        leg.rotation.z = s * -0.95;
        leg.rotation.y = (l - 1.5) * 0.25 * s;
        body.add(leg);
      }
    }
  } else if (kind === 'skeleton') {
    const boneMat = new THREE.MeshStandardMaterial({ color: 0xd8d0bc, roughness: 0.62 });
    const clothMat = new THREE.MeshStandardMaterial({ color: 0x2b242a, roughness: 0.9 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x8e99a6, metalness: 0.85, roughness: 0.35 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff6230 });
    hitMaterials.push(boneMat, clothMat);

    const legGeo = new THREE.CylinderGeometry(0.055, 0.045, 0.86, 6);
    const legL = new THREE.Mesh(legGeo, boneMat);
    legL.position.set(-0.15, 0.43, 0);
    const legR = legL.clone();
    legR.position.x = 0.15;
    const ribcage = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.62, 8), boneMat);
    ribcage.position.y = 1.2;
    const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.78, 8, 1, true), clothMat);
    cloak.position.set(0, 1.08, 0.08);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), boneMat);
    skull.position.y = 1.72;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), eyeMat);
    eyeL.position.set(-0.06, 1.74, -0.15);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.06;
    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.88), steelMat);
    sword.position.set(-0.34, 1.15, -0.45);
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 10), steelMat);
    shield.rotation.x = Math.PI / 2;
    shield.position.set(0.34, 1.18, -0.25);
    body.add(legL, legR, ribcage, cloak, skull, eyeL, eyeR, sword, shield);
  } else if (kind === 'treasure_guardian') {
    const armorMat = new THREE.MeshStandardMaterial({
      color: 0x241d15,
      metalness: 0.7,
      roughness: 0.35,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xe6b54c,
      emissive: 0x5c3e08,
      emissiveIntensity: 0.4,
      metalness: 0.9,
      roughness: 0.22,
    });
    hitMaterials.push(armorMat, goldMat);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.38, 1.35, 10), armorMat);
    torso.position.y = 1.25;
    const pauldronL = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), goldMat);
    pauldronL.position.set(-0.56, 1.78, 0);
    const pauldronR = pauldronL.clone();
    pauldronR.position.x = 0.56;
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.42, 8), goldMat);
    helm.position.y = 2.16;
    const halberd = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.2, 0.24), goldMat);
    halberd.position.set(-0.62, 1.45, -0.35);
    body.add(torso, pauldronL, pauldronR, helm, halberd);
  } else {
    // 'ghost' or 'wraith'
    const isWraith = kind === 'wraith';
    const specterMat = new THREE.MeshStandardMaterial({
      color: isWraith ? 0x281c3b : 0x86e8ff,
      emissive: isWraith ? 0x521d7a : 0x2c8ca8,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: isWraith ? 0.85 : 0.65,
      roughness: 0.3,
      side: THREE.DoubleSide,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: isWraith ? 0xff4057 : 0xe0ffff });
    hitMaterials.push(specterMat);

    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.58, 10, 1, true), specterMat);
    robe.position.y = 1.05;
    const cowl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), specterMat);
    cowl.position.y = 1.85;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), eyeMat);
    eyeL.position.set(-0.06, 1.86, -0.17);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.06;
    body.add(robe, cowl, eyeL, eyeR);
  }

  if (isBoss) {
    body.scale.setScalar(1.2);
  }

  const detectRing = new THREE.Mesh(
    new THREE.RingGeometry(0.96, 1.0, 28),
    new THREE.MeshBasicMaterial({
      color: isBoss ? 0xffcc55 : 0xb8382c,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }),
  );
  detectRing.rotation.x = -Math.PI / 2;
  detectRing.position.y = 0.03;
  group.add(detectRing);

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

  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.y = kind === 'spider' ? 1.35 : isBoss ? 2.95 : 2.35;
  const barW = isBoss ? 1.5 : 1.05;
  const hpBg = new THREE.Mesh(
    new THREE.PlaneGeometry(barW + 0.08, 0.16),
    new THREE.MeshBasicMaterial({ color: 0x111318, side: THREE.DoubleSide }),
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
    wings: undefined,
    arcaneRings: [] as THREE.Mesh[],
    lightningArcs: [] as THREE.Mesh[],
  };
}
