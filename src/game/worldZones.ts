export type ZoneId =
  | 'castle_dracula'
  | 'forbidden_library'
  | 'frankenstein_lab'
  | 'catacombs'
  | 'creature_garden'
  | 'treasure_chamber'
  | 'secret_rooms';

export type ContainerKind =
  | 'drawer'
  | 'wardrobe'
  | 'desk'
  | 'chest_common'
  | 'chest_special'
  | 'chest_legendary';

export type PropKind =
  | 'piano'
  | 'mirror'
  | 'clock'
  | 'book'
  | 'vial'
  | 'lore_table'
  | 'bookshelf_secret'
  | 'painting_switch'
  | 'candelabra_switch'
  | 'lever'
  | 'statue_rotate'
  | 'dracula_coffin';

export type CreatureKind =
  | 'hound'
  | 'bride'
  | 'stalker'
  | 'ghost'
  | 'wraith'
  | 'spider'
  | 'skeleton'
  | 'vampire'
  | 'experiment'
  | 'treasure_guardian';

export type CreatureBehavior = 'chase' | 'kite' | 'ambush' | 'flee' | 'guard';

export interface ZoneDoorLink {
  id: string;
  targetZoneId: ZoneId;
  label: string;
  x: number;
  z: number;
  spawnX: number;
  spawnZ: number;
  wallSide: 'north' | 'east' | 'west' | 'south' | 'secret';
  requiredKeyId?: string;
  requiredMechanismId?: string;
  isSecret?: boolean;
}

export interface ZoneContainer {
  id: string;
  kind: ContainerKind;
  label: string;
  x: number;
  z: number;
  rotY: number;
  requiresKeyId?: string;
  requiresPuzzle?: boolean;
  guaranteedItemId?: string;
  guaranteedGold?: number;
}

export interface ZoneProp {
  id: string;
  kind: PropKind;
  label: string;
  x: number;
  z: number;
  rotY: number;
  loreText?: string;
  unlocksMechanismId?: string;
  unlocksZoneId?: ZoneId;
  rewardItemId?: string;
  rewardGold?: number;
}

export interface ZoneCreatureSpawn {
  id: string;
  name: string;
  kind: CreatureKind;
  behavior: CreatureBehavior;
  isBoss?: boolean;
  isVampire?: boolean;
  x: number;
  z: number;
  patrolRadius: number;
  speed: number;
  damage: number;
  maxHp: number;
}

export interface ZoneDefinition {
  id: ZoneId;
  name: string;
  subtitle: string;
  description: string;
  setting: 'transylvania' | 'ingolstadt' | 'london' | 'arctic';
  atmosphereColor: number;
  fogColor: number;
  fogDensity: number;
  keyLightColor: number;
  hemiSkyColor: number;
  hemiGroundColor: number;
  accentHex: string;
  doors: ZoneDoorLink[];
  containers: ZoneContainer[];
  props: ZoneProp[];
  creatures: ZoneCreatureSpawn[];
}

export interface ContainerLootOutcome {
  title: string;
  message: string;
  gold: number;
  xp: number;
  itemIds: string[];
  ambushCreature?: { name: string; kind: CreatureKind; isVampire?: boolean };
  trapDamage?: number;
}

export const WORLD_ZONES: Record<ZoneId, ZoneDefinition> = {
  castle_dracula: {
    id: 'castle_dracula',
    name: 'Castillo de Drácula',
    subtitle: 'Ala Principal · Salón Victoriano y Cripta del Conde',
    description:
      'Salones victorianos con alfombra carmesí, espejo encantado, piano gótico, reloj antiguo y el ataúd sellado del Conde Drácula.',
    setting: 'transylvania',
    atmosphereColor: 0x0b1628,
    fogColor: 0x162b4d,
    fogDensity: 0.015,
    keyLightColor: 0x99ccff,
    hemiSkyColor: 0x2e5285,
    hemiGroundColor: 0x1c0f16,
    accentHex: '#ff3b4c',
    doors: [
      {
        id: 'door_castle_to_library',
        targetZoneId: 'forbidden_library',
        label: 'Biblioteca Prohibida (Ala Oeste)',
        x: -12.6,
        z: 1.5,
        spawnX: 9.8,
        spawnZ: 1.5,
        wallSide: 'west',
        requiredKeyId: 'key_library_ancient',
      },
      {
        id: 'door_castle_to_lab',
        targetZoneId: 'frankenstein_lab',
        label: '⚡ Laboratorio de Frankenstein (Ala Este)',
        x: 12.6,
        z: 1.5,
        spawnX: -9.8,
        spawnZ: 1.5,
        wallSide: 'east',
      },
      {
        id: 'door_castle_to_catacombs',
        targetZoneId: 'catacombs',
        label: 'Escaleras a las Catacumbas',
        x: -9.5,
        z: -16.8,
        spawnX: -8.5,
        spawnZ: 14.0,
        wallSide: 'north',
      },
      {
        id: 'door_castle_to_garden',
        targetZoneId: 'creature_garden',
        label: 'Portón al Jardín de las Criaturas',
        x: 9.5,
        z: -16.8,
        spawnX: 8.5,
        spawnZ: 14.0,
        wallSide: 'north',
      },
      {
        id: 'door_castle_secret',
        targetZoneId: 'secret_rooms',
        label: 'Pasadizo Tras el Cuadro Antiguo',
        x: -12.4,
        z: -9.5,
        spawnX: 0,
        spawnZ: 12.5,
        wallSide: 'secret',
        requiredMechanismId: 'mech_castle_painting',
        isSecret: true,
      },
    ],
    containers: [
      {
        id: 'castle_desk_1',
        kind: 'desk',
        label: 'Escritorio del Mayordomo',
        x: -9.6,
        z: 10.5,
        rotY: Math.PI / 2,
        guaranteedItemId: 'key_library_ancient',
        guaranteedGold: 35,
      },
      {
        id: 'castle_wardrobe_1',
        kind: 'wardrobe',
        label: 'Armario de Terciopelo Negro',
        x: 10.2,
        z: 10.0,
        rotY: -Math.PI / 2,
        guaranteedItemId: 'weapon_silver_stake',
      },
      {
        id: 'castle_drawer_1',
        kind: 'drawer',
        label: 'Cajón de la Galería Sur',
        x: -9.8,
        z: 6.2,
        rotY: Math.PI / 2,
      },
      {
        id: 'castle_chest_common_1',
        kind: 'chest_common',
        label: 'Cofre de Viaje de Harker',
        x: 9.8,
        z: -3.2,
        rotY: -Math.PI / 2,
        guaranteedItemId: 'potion_health',
        guaranteedGold: 45,
      },
      {
        id: 'castle_chest_special_1',
        kind: 'chest_special',
        label: 'Cofre Sellado del Salón',
        x: -8.8,
        z: -6.2,
        rotY: Math.PI / 2,
        requiresPuzzle: true,
        guaranteedItemId: 'relic_guardian_amulet',
        guaranteedGold: 75,
      },
    ],
    props: [
      {
        id: 'castle_dracula_coffin',
        kind: 'dracula_coffin',
        label: 'Ataúd Sellado del Conde Drácula',
        x: 0,
        z: -5.5,
        rotY: 0,
        loreText:
          'Un sarcófago de roble negro con el blasón de Vlad Tepes. Algo respira en su interior...',
      },
      {
        id: 'castle_piano',
        kind: 'piano',
        label: 'Piano Gótico de Cola',
        x: 8.6,
        z: 6.0,
        rotY: -Math.PI / 3,
        loreText:
          'Las teclas resuenan con un nocturno melancólico; una vibración abre un compartimento con oro.',
        rewardGold: 25,
      },
      {
        id: 'castle_mirror',
        kind: 'mirror',
        label: 'Espejo Veneciano Sin Reflejo',
        x: -11.4,
        z: -0.2,
        rotY: Math.PI / 2,
        loreText:
          'Un espectro atraviesa el cristal helado susurrando: «Mueve el cuadro del norte o ajusta el reloj antiguo...».',
      },
      {
        id: 'castle_clock',
        kind: 'clock',
        label: 'Reloj Antiguo de Péndulo',
        x: 11.4,
        z: -11.0,
        rotY: -Math.PI / 2,
        loreText:
          'Al detener las agujas a medianoche, un chasquido metálico revela una Llave de Catacumbas oculta.',
        rewardItemId: 'key_catacombs_iron',
      },
      {
        id: 'castle_painting',
        kind: 'painting_switch',
        label: 'Cuadro Antiguo de Transilvania',
        x: -11.8,
        z: -9.5,
        rotY: Math.PI / 2,
        unlocksMechanismId: 'mech_castle_painting',
        unlocksZoneId: 'secret_rooms',
        loreText:
          'Giras el marco dorado del retrato ancestral y la pared se desliza revelando una Habitación Secreta.',
      },
      {
        id: 'castle_van_helsing_note',
        kind: 'lore_table',
        label: 'Carta de Abraham Van Helsing',
        x: -4.2,
        z: -8.5,
        rotY: 0.25,
        rewardItemId: 'weapon_silver_stake',
        loreText:
          '«Cazador: las tres Novias protegen el ataúd de Drácula. Equipa la Estaca de Plata [2] para duplicar tu daño contra vampiros, y no olvides revisar la bitácora del barco Demeter en las Catacumbas.» — Prof. Van Helsing',
      },
    ],
    creatures: [
      {
        id: 'castle_wraith_1',
        name: 'Espectro Errante del Pasillo',
        kind: 'wraith',
        behavior: 'chase',
        x: 4.0,
        z: -2.0,
        patrolRadius: 4.5,
        speed: 2.75,
        damage: 11,
        maxHp: 62,
      },
      {
        id: 'castle_bride_marishka',
        name: 'Marishka — Novia de Drácula',
        kind: 'bride',
        behavior: 'kite',
        isVampire: true,
        x: 5.2,
        z: -9.0,
        patrolRadius: 4.8,
        speed: 2.65,
        damage: 14,
        maxHp: 96,
      },
      {
        id: 'castle_ghost_loot',
        name: 'Fantasma Escurridizo de las Llaves',
        kind: 'ghost',
        behavior: 'flee',
        x: -4.5,
        z: 2.5,
        patrolRadius: 5.5,
        speed: 3.1,
        damage: 7,
        maxHp: 45,
      },
      {
        id: 'castle_werewolf_patrol',
        name: 'Hombre Lobo del Patio',
        kind: 'hound',
        behavior: 'chase',
        x: -3.2,
        z: 4.5,
        patrolRadius: 4.5,
        speed: 2.85,
        damage: 14,
        maxHp: 90,
      },
    ],
  },

  forbidden_library: {
    id: 'forbidden_library',
    name: 'Biblioteca Prohibida',
    subtitle: 'Grimorios Malditos, Acertijos y Estanterías Deslizantes',
    description:
      'Altos estantes de roble cargados de libros malditos, escritorios antiguos y un librero oculto hacia cámaras secretas.',
    setting: 'london',
    atmosphereColor: 0x0e0b0a,
    fogColor: 0x18120e,
    fogDensity: 0.023,
    keyLightColor: 0xf2cb8e,
    hemiSkyColor: 0x3b2f24,
    hemiGroundColor: 0x120f0d,
    accentHex: '#f5cf87',
    doors: [
      {
        id: 'door_library_to_castle',
        targetZoneId: 'castle_dracula',
        label: 'Regresar al Castillo de Drácula',
        x: 12.6,
        z: 1.5,
        spawnX: -9.8,
        spawnZ: 1.5,
        wallSide: 'east',
      },
      {
        id: 'door_library_secret',
        targetZoneId: 'secret_rooms',
        label: 'Pasadizo del Librero Deslizante',
        x: 0,
        z: -16.8,
        spawnX: 0,
        spawnZ: 12.5,
        wallSide: 'secret',
        requiredMechanismId: 'mech_library_bookshelf',
        isSecret: true,
      },
    ],
    containers: [
      {
        id: 'lib_desk_1',
        kind: 'desk',
        label: 'Escritorio del Archivero',
        x: -8.5,
        z: 9.0,
        rotY: Math.PI / 2,
        guaranteedItemId: 'special_secret_map',
        guaranteedGold: 45,
      },
      {
        id: 'lib_drawer_1',
        kind: 'drawer',
        label: 'Cajón de Manuscritos',
        x: 8.5,
        z: 8.0,
        rotY: -Math.PI / 2,
        guaranteedItemId: 'key_lab_voltaic',
      },
      {
        id: 'lib_wardrobe_1',
        kind: 'wardrobe',
        label: 'Armario de Pergaminos Sellados',
        x: -9.8,
        z: -5.5,
        rotY: Math.PI / 2,
        guaranteedItemId: 'potion_invisibility',
      },
      {
        id: 'lib_chest_special_1',
        kind: 'chest_special',
        label: 'Cofre de Sabiduría Prohibida',
        x: 9.2,
        z: -8.5,
        rotY: -Math.PI / 2,
        requiresKeyId: 'key_library_ancient',
        guaranteedItemId: 'weapon_silver_stake',
        guaranteedGold: 80,
      },
    ],
    props: [
      {
        id: 'lib_bookshelf_secret',
        kind: 'bookshelf_secret',
        label: 'Librero Antiguo con Tomo Suelto',
        x: 0,
        z: -14.2,
        rotY: 0,
        unlocksMechanismId: 'mech_library_bookshelf',
        unlocksZoneId: 'secret_rooms',
        loreText:
          'Al tirar del volumen «De Vermis Mysteriis», la estantería se desliza descubriendo un pasadizo secreto.',
      },
      {
        id: 'lib_book_cursed',
        kind: 'book',
        label: 'Grimorio Encadenado en Plata',
        x: -4.2,
        z: 2.0,
        rotY: 0.4,
        loreText:
          '«Quien empuñe una Estaca de Plata Consagrada perforará el corazón del Soberano cuando emerja del ataúd.»',
        rewardItemId: 'doc_ancient_letter',
      },
      {
        id: 'lib_lore_table',
        kind: 'lore_table',
        label: 'Mesa de Lectura de Van Helsing',
        x: 4.5,
        z: -1.5,
        rotY: -0.3,
        loreText:
          'Anotaciones sobre las cuatro llaves maestras y el mecanismo de las estatuas del Jardín.',
        rewardGold: 30,
      },
    ],
    creatures: [
      {
        id: 'lib_ghost_1',
        name: 'Aparición del Bibliotecario',
        kind: 'ghost',
        behavior: 'kite',
        x: -4.0,
        z: -4.0,
        patrolRadius: 5.0,
        speed: 2.4,
        damage: 12,
        maxHp: 68,
      },
      {
        id: 'lib_spider_1',
        name: 'Araña Tejedora de Grimorios',
        kind: 'spider',
        behavior: 'ambush',
        x: 5.5,
        z: -5.5,
        patrolRadius: 4.2,
        speed: 3.1,
        damage: 13,
        maxHp: 58,
      },
    ],
  },

  frankenstein_lab: {
    id: 'frankenstein_lab',
    name: 'Laboratorio de Frankenstein',
    subtitle: 'Bobinas Voltaicas, Frascos Alquímicos y Experimentos Vivos',
    description:
      'Máquinas galvánicas chisporroteantes, frascos luminosos recolectables, notas de Víctor Frankenstein y una palanca de seguridad.',
    setting: 'ingolstadt',
    atmosphereColor: 0x100b24,
    fogColor: 0x1d133b,
    fogDensity: 0.015,
    keyLightColor: 0xa6e8ff,
    hemiSkyColor: 0x4a2f7a,
    hemiGroundColor: 0x161229,
    accentHex: '#c864ff',
    doors: [
      {
        id: 'door_lab_to_castle',
        targetZoneId: 'castle_dracula',
        label: 'Salida: Volver al Castillo',
        x: -12.6,
        z: 1.5,
        spawnX: 9.8,
        spawnZ: 1.5,
        wallSide: 'west',
      },
      {
        id: 'door_lab_to_treasure',
        targetZoneId: 'treasure_chamber',
        label: 'Cámara de Tesoros (Palanca Norte)',
        x: 0,
        z: -16.8,
        spawnX: 0,
        spawnZ: 13.5,
        wallSide: 'north',
        requiredMechanismId: 'mech_lab_power',
      },
    ],
    containers: [
      {
        id: 'lab_desk_1',
        kind: 'desk',
        label: 'Mesa de Disección de Víctor',
        x: -7.5,
        z: 6.5,
        rotY: Math.PI / 2,
        guaranteedItemId: 'doc_lab_notes',
        guaranteedGold: 40,
      },
      {
        id: 'lab_wardrobe_1',
        kind: 'wardrobe',
        label: 'Gabinete de Reactivos',
        x: 9.5,
        z: 7.0,
        rotY: -Math.PI / 2,
        guaranteedItemId: 'potion_strength',
      },
      {
        id: 'lab_drawer_1',
        kind: 'drawer',
        label: 'Cajón de Cobre Aislado',
        x: 9.5,
        z: -3.5,
        rotY: -Math.PI / 2,
        guaranteedItemId: 'potion_volta_elixir',
      },
      {
        id: 'lab_chest_special_1',
        kind: 'chest_special',
        label: 'Cofre Galvánico Experimental',
        x: -9.0,
        z: -8.5,
        rotY: Math.PI / 2,
        guaranteedItemId: 'weapon_voltaic_pike',
        guaranteedGold: 65,
      },
    ],
    props: [
      {
        id: 'lab_vial_1',
        kind: 'vial',
        label: 'Frasco de Éter Azulado',
        x: -3.8,
        z: 9.5,
        rotY: 0,
        rewardItemId: 'potion_volta_elixir',
        loreText: 'Éter destilado bajo tormenta eléctrica. Recarga tu Energía Voltaica.',
      },
      {
        id: 'lab_vial_2',
        kind: 'vial',
        label: 'Frasco de Regeneración Celular',
        x: 4.0,
        z: -6.5,
        rotY: 0,
        rewardItemId: 'potion_health',
        loreText: 'Solución reparadora hallada junto a los condensadores de Leyden.',
      },
      {
        id: 'lab_lever_1',
        kind: 'lever',
        label: 'Palanca de Sobrecarga Maestra',
        x: 0,
        z: -11.5,
        rotY: 0,
        unlocksMechanismId: 'mech_lab_power',
        rewardItemId: 'key_catacombs_iron',
        loreText:
          'Bajas la palanca principal: los arcos eléctricos abren la compuerta norte hacia la Cámara de Tesoros y liberan la Llave Férrea de las Catacumbas.',
      },
      {
        id: 'lab_igor_ledger',
        kind: 'lore_table',
        label: 'Rincón y Libreta de Igor',
        x: 6.2,
        z: -7.5,
        rotY: -0.45,
        rewardGold: 45,
        loreText:
          '«¡Shhh! El maestro Frankenstein creó la vida con rayos, pero fue Drácula quien compró las bobinas. Toma este oro y baja la palanca del norte… y cuídate del Hombre Lobo en el Jardín.» — Igor',
      },
    ],
    creatures: [
      {
        id: 'lab_experiment_boss',
        name: 'Sujeto Alpha · Criatura Eléctrica',
        kind: 'experiment',
        behavior: 'chase',
        isBoss: true,
        x: 0,
        z: -4.5,
        patrolRadius: 5.2,
        speed: 2.55,
        damage: 17,
        maxHp: 145,
      },
      {
        id: 'lab_spider_1',
        name: 'Arácnido Mutado del Sótano',
        kind: 'spider',
        behavior: 'ambush',
        x: 6.2,
        z: 2.5,
        patrolRadius: 4.0,
        speed: 3.15,
        damage: 12,
        maxHp: 56,
      },
    ],
  },

  catacombs: {
    id: 'catacombs',
    name: 'Cubierta del Demeter',
    subtitle: 'Barco en Tormenta, Cajas de Varna y Faro en la Niebla',
    description:
      'A bordo del Demeter rodeado por un océano nocturno: mástil y vela rasgada, cajas de tierra transilvana y espectros del mar.',
    setting: 'transylvania',
    atmosphereColor: 0x1a385e,
    fogColor: 0x2c567d,
    fogDensity: 0.014,
    keyLightColor: 0xffd38a,
    hemiSkyColor: 0x5c8ab5,
    hemiGroundColor: 0x2b1d14,
    accentHex: '#ffd166',
    doors: [
      {
        id: 'door_catacombs_to_castle',
        targetZoneId: 'castle_dracula',
        label: 'Subir al Castillo de Drácula',
        x: -8.5,
        z: 16.6,
        spawnX: -9.5,
        spawnZ: -13.5,
        wallSide: 'south',
      },
      {
        id: 'door_catacombs_to_treasure',
        targetZoneId: 'treasure_chamber',
        label: 'Bóveda Inferior: Cámara de Tesoros',
        x: 0,
        z: -16.8,
        spawnX: 0,
        spawnZ: 13.5,
        wallSide: 'north',
        requiredKeyId: 'key_treasure_royal',
      },
      {
        id: 'door_catacombs_secret',
        targetZoneId: 'secret_rooms',
        label: 'Cripta Secreta del Candelabro',
        x: 12.4,
        z: -8.0,
        spawnX: 0,
        spawnZ: 12.5,
        wallSide: 'secret',
        requiredMechanismId: 'mech_catacombs_candelabra',
        isSecret: true,
      },
    ],
    containers: [
      {
        id: 'cat_chest_common_1',
        kind: 'chest_common',
        label: 'Cofre de Huesos Antiguos',
        x: -9.5,
        z: 6.5,
        rotY: Math.PI / 2,
        guaranteedGold: 55,
      },
      {
        id: 'cat_chest_special_1',
        kind: 'chest_special',
        label: 'Cofre del Osario Profundo',
        x: -9.2,
        z: -9.5,
        rotY: Math.PI / 2,
        requiresKeyId: 'key_catacombs_iron',
        guaranteedItemId: 'key_treasure_royal',
        guaranteedGold: 90,
      },
      {
        id: 'cat_drawer_1',
        kind: 'drawer',
        label: 'Nicho Funerario de Piedra',
        x: 9.2,
        z: 5.5,
        rotY: -Math.PI / 2,
        guaranteedItemId: 'weapon_silver_stake',
      },
    ],
    props: [
      {
        id: 'cat_candelabra_secret',
        kind: 'candelabra_switch',
        label: 'Candelabro de Hierro Forjado',
        x: 10.5,
        z: -8.0,
        rotY: -Math.PI / 2,
        unlocksMechanismId: 'mech_catacombs_candelabra',
        unlocksZoneId: 'secret_rooms',
        loreText:
          'Al girar el candelabro antiguo, una losa funeraria cede dejando paso a las Habitaciones Secretas.',
      },
      {
        id: 'cat_coffin_echo',
        kind: 'dracula_coffin',
        label: 'Sarcófago de Tierra de Transilvania',
        x: 0,
        z: -4.0,
        rotY: 0,
        loreText: 'Tierra sagrada profanada; una Novia y el eco de Drácula aguardan en la penumbra.',
      },
      {
        id: 'cat_demeter_log',
        kind: 'lore_table',
        label: 'Bitácora del Barco Demeter',
        x: -7.2,
        z: 3.5,
        rotY: 0.4,
        rewardItemId: 'potion_strength',
        rewardGold: 60,
        loreText:
          '«Zarpamos de Varna con 50 cajas de tierra sellada. Una sombra con forma de lobo y murciélago devoró a la tripulación bajo la tormenta. El capitán se ató al timón hasta encallar en Whitby.» — Diario del Demeter',
      },
    ],
    creatures: [
      {
        id: 'cat_skeleton_1',
        name: 'Esqueleto Guardián de la Cripta',
        kind: 'skeleton',
        behavior: 'guard',
        x: -4.5,
        z: -2.0,
        patrolRadius: 3.5,
        speed: 2.35,
        damage: 14,
        maxHp: 78,
      },
      {
        id: 'cat_bride_verona',
        name: 'Verona — Novia de la Cripta',
        kind: 'bride',
        behavior: 'kite',
        isVampire: true,
        x: -2.5,
        z: -9.0,
        patrolRadius: 4.5,
        speed: 2.6,
        damage: 16,
        maxHp: 118,
      },
      {
        id: 'cat_skeleton_2',
        name: 'Centinela Óseo del Tesoro',
        kind: 'skeleton',
        behavior: 'guard',
        isBoss: true,
        x: 3.5,
        z: -9.5,
        patrolRadius: 4.5,
        speed: 2.5,
        damage: 16,
        maxHp: 130,
      },
      {
        id: 'cat_spider_1',
        name: 'Viuda Gigante de las Tumbas',
        kind: 'spider',
        behavior: 'ambush',
        x: 6.5,
        z: 1.5,
        patrolRadius: 4.5,
        speed: 3.2,
        damage: 12,
        maxHp: 58,
      },
    ],
  },

  creature_garden: {
    id: 'creature_garden',
    name: 'Jardín de las Criaturas',
    subtitle: 'Vegetación Siniestra, Estatuas Rotatorias y Acechadores Nocturnos',
    description:
      'Patio exterior cubierto de niebla lunar, árboles muertos, tumbas antiguas, estatuas con mecanismo y arañas gigantes.',
    setting: 'transylvania',
    atmosphereColor: 0x26151d,
    fogColor: 0x3a2028,
    fogDensity: 0.015,
    keyLightColor: 0xffa67a,
    hemiSkyColor: 0x6e3a42,
    hemiGroundColor: 0x162b1c,
    accentHex: '#ff8a65',
    doors: [
      {
        id: 'door_garden_to_castle',
        targetZoneId: 'castle_dracula',
        label: 'Regresar al Castillo de Drácula',
        x: 8.5,
        z: 16.6,
        spawnX: 9.5,
        spawnZ: -13.5,
        wallSide: 'south',
      },
      {
        id: 'door_garden_to_treasure',
        targetZoneId: 'treasure_chamber',
        label: 'Reja Dorada: Cámara de Tesoros',
        x: 0,
        z: -16.8,
        spawnX: 0,
        spawnZ: 13.5,
        wallSide: 'north',
        requiredMechanismId: 'mech_garden_statue',
      },
    ],
    containers: [
      {
        id: 'garden_chest_common_1',
        kind: 'chest_common',
        label: 'Cofre Musgoso del Sendero',
        x: -9.0,
        z: 5.5,
        rotY: Math.PI / 2,
        guaranteedItemId: 'potion_invisibility',
        guaranteedGold: 50,
      },
      {
        id: 'garden_chest_special_1',
        kind: 'chest_special',
        label: 'Cofre de la Fuente Siniestra',
        x: 9.2,
        z: -5.5,
        rotY: -Math.PI / 2,
        guaranteedItemId: 'weapon_silver_stake',
        guaranteedGold: 85,
      },
    ],
    props: [
      {
        id: 'garden_statue_rotate',
        kind: 'statue_rotate',
        label: 'Estatua de la Gárgola Antigua',
        x: 0,
        z: -11.5,
        rotY: 0,
        unlocksMechanismId: 'mech_garden_statue',
        unlocksZoneId: 'treasure_chamber',
        rewardItemId: 'key_treasure_royal',
        loreText:
          'Giras la estatua hacia la luna llena: la reja de la Cámara de Tesoros se desbloquea con un estruendo.',
      },
      {
        id: 'garden_vial_moon',
        kind: 'vial',
        label: 'Frasco de Savia Nocturna',
        x: -7.5,
        z: -8.0,
        rotY: 0,
        rewardItemId: 'potion_strength',
        loreText: 'Elixir salvaje que multiplica tu fuerza durante el combate.',
      },
      {
        id: 'garden_werewolf_warning',
        kind: 'lore_table',
        label: 'Estela de Plata de Van Helsing',
        x: 5.2,
        z: 6.5,
        rotY: -0.35,
        rewardGold: 30,
        loreText:
          '«Bajo la luna llena ruge el Hombre Lobo. Usa la esquiva [Shift] cuando embista y golpéalo con acero de plata para abrir la senda hacia la Cámara de Tesoros.»',
      },
    ],
    creatures: [
      {
        id: 'garden_spider_1',
        name: 'Araña Gigante de la Maleza',
        kind: 'spider',
        behavior: 'chase',
        x: -4.5,
        z: 1.5,
        patrolRadius: 5.0,
        speed: 3.15,
        damage: 13,
        maxHp: 65,
      },
      {
        id: 'garden_wraith_1',
        name: 'Espectro del Sauce',
        kind: 'wraith',
        behavior: 'kite',
        x: 5.0,
        z: -3.5,
        patrolRadius: 5.5,
        speed: 2.75,
        damage: 14,
        maxHp: 75,
      },
      {
        id: 'garden_hound_1',
        name: 'El Hombre Lobo — Bestia de la Luna Llena',
        kind: 'hound',
        behavior: 'chase',
        isBoss: true,
        x: -1.5,
        z: -7.5,
        patrolRadius: 5.5,
        speed: 3.05,
        damage: 17,
        maxHp: 155,
      },
    ],
  },

  treasure_chamber: {
    id: 'treasure_chamber',
    name: 'Cámara de Tesoros',
    subtitle: 'Bóveda Dorada, Reliquias Únicas y Armas Legendarias',
    description:
      'Santuario custodiado repleto de cofres especiales y legendarios, armas extraordinarias, oro y el Guardián de la Bóveda.',
    setting: 'london',
    atmosphereColor: 0x120d08,
    fogColor: 0x1e160d,
    fogDensity: 0.02,
    keyLightColor: 0xffd88c,
    hemiSkyColor: 0x4d3a1f,
    hemiGroundColor: 0x1a130b,
    accentHex: '#ffd166',
    doors: [
      {
        id: 'door_treasure_to_castle',
        targetZoneId: 'castle_dracula',
        label: 'Portal de Regreso al Castillo',
        x: 0,
        z: 16.6,
        spawnX: 0,
        spawnZ: -12.0,
        wallSide: 'south',
      },
    ],
    containers: [
      {
        id: 'treasure_chest_legendary_1',
        kind: 'chest_legendary',
        label: 'Cofre Legendario de Valaquia',
        x: 0,
        z: -11.5,
        rotY: 0,
        guaranteedItemId: 'weapon_crimson_scythe',
        guaranteedGold: 160,
      },
      {
        id: 'treasure_chest_special_1',
        kind: 'chest_special',
        label: 'Cofre Real de Reliquias',
        x: -8.5,
        z: -6.0,
        rotY: Math.PI / 2,
        guaranteedItemId: 'relic_arcane_ring',
        guaranteedGold: 110,
      },
      {
        id: 'treasure_chest_special_2',
        kind: 'chest_special',
        label: 'Cofre de Armas de Plata',
        x: 8.5,
        z: -6.0,
        rotY: -Math.PI / 2,
        guaranteedItemId: 'weapon_silver_stake',
        guaranteedGold: 95,
      },
    ],
    props: [
      {
        id: 'treasure_lore_pedestal',
        kind: 'lore_table',
        label: 'Registro del Tesoro Real',
        x: -6.0,
        z: 4.5,
        rotY: 0.3,
        loreText:
          '«Solo quienes vencen al Guardián de la Bóveda son dignos de portar la Hoz Carmesí y el Anillo del Eclipse.»',
        rewardGold: 50,
      },
    ],
    creatures: [
      {
        id: 'treasure_guardian_boss',
        name: 'Coloso Dorado — Guardián del Tesoro',
        kind: 'treasure_guardian',
        behavior: 'guard',
        isBoss: true,
        x: 0,
        z: -5.5,
        patrolRadius: 5.5,
        speed: 2.35,
        damage: 20,
        maxHp: 175,
      },
      {
        id: 'treasure_skeleton_1',
        name: 'Escolta Óseo Real',
        kind: 'skeleton',
        behavior: 'guard',
        x: 5.5,
        z: 0,
        patrolRadius: 3.5,
        speed: 2.5,
        damage: 14,
        maxHp: 75,
      },
    ],
  },

  secret_rooms: {
    id: 'secret_rooms',
    name: 'Habitaciones Secretas',
    subtitle: 'Cámara Oculta de The Nocturnal Order',
    description:
      'Recinto olvidado tras los muros del castillo. Alberga un Cofre Legendario, una reliquia maldita de enorme poder y la crónica secreta.',
    setting: 'arctic',
    atmosphereColor: 0x0a0d18,
    fogColor: 0x11172a,
    fogDensity: 0.022,
    keyLightColor: 0xb8d4ff,
    hemiSkyColor: 0x2d3f66,
    hemiGroundColor: 0x101420,
    accentHex: '#63f2cf',
    doors: [
      {
        id: 'door_secret_to_castle',
        targetZoneId: 'castle_dracula',
        label: 'Pasadizo Secreto hacia el Castillo',
        x: 0,
        z: 16.6,
        spawnX: -9.5,
        spawnZ: -9.5,
        wallSide: 'south',
      },
    ],
    containers: [
      {
        id: 'secret_chest_legendary_1',
        kind: 'chest_legendary',
        label: 'Cofre Legendario de la Orden Nocturna',
        x: 0,
        z: -10.5,
        rotY: 0,
        guaranteedItemId: 'relic_cursed_chalice',
        guaranteedGold: 150,
      },
      {
        id: 'secret_desk_1',
        kind: 'desk',
        label: 'Escritorio Oculto del Fundador',
        x: -7.5,
        z: -3.5,
        rotY: Math.PI / 2,
        guaranteedItemId: 'doc_order_chronicle',
        guaranteedGold: 60,
      },
      {
        id: 'secret_wardrobe_1',
        kind: 'wardrobe',
        label: 'Armario de Capas Encantadas',
        x: 7.5,
        z: -3.5,
        rotY: -Math.PI / 2,
        guaranteedItemId: 'potion_invisibility',
      },
    ],
    props: [
      {
        id: 'secret_mirror_vision',
        kind: 'mirror',
        label: 'Espejo Astral del Amanecer 2027',
        x: 6.5,
        z: 6.5,
        rotY: -Math.PI / 3,
        loreText:
          'El cristal muestra una luz serena: «Que cada sombra superada te acerque a un 2027 luminoso.»',
        rewardGold: 45,
      },
      {
        id: 'secret_lever_vault',
        kind: 'lever',
        label: 'Palanca de la Llave del Tesoro',
        x: -7.0,
        z: 6.5,
        rotY: Math.PI / 3,
        unlocksMechanismId: 'mech_secret_vault',
        rewardItemId: 'key_treasure_royal',
        loreText: 'Obtienes la Llave Maestra del Tesoro desde un compartimento oculto.',
      },
    ],
    creatures: [
      {
        id: 'secret_vampire_lord',
        name: 'Barón Nocturno de la Cámara',
        kind: 'vampire',
        behavior: 'kite',
        isBoss: true,
        isVampire: true,
        x: 0,
        z: -4.5,
        patrolRadius: 4.5,
        speed: 2.7,
        damage: 16,
        maxHp: 140,
      },
    ],
  },
};

export const ZONE_ORDER: ZoneId[] = [
  'castle_dracula',
  'forbidden_library',
  'frankenstein_lab',
  'catacombs',
  'creature_garden',
  'treasure_chamber',
  'secret_rooms',
];

/**
 * Generates deterministic-yet-surprising outcomes when opening drawers, wardrobes, desks, or chests.
 */
export function rollContainerOutcome(
  container: ZoneContainer,
  rngValue = Math.random(),
): ContainerLootOutcome {
  const items: string[] = [];
  if (container.guaranteedItemId) {
    items.push(container.guaranteedItemId);
  }

  if (container.kind === 'chest_legendary') {
    const bonusPool = ['weapon_silver_stake', 'potion_strength', 'relic_arcane_ring'];
    const extra = bonusPool[Math.floor(rngValue * bonusPool.length) % bonusPool.length];
    if (!items.includes(extra)) items.push(extra);
    const gold = container.guaranteedGold ?? 140;
    return {
      title: `¡Cofre Legendario Abierto!`,
      message: `Has descubierto reliquias extraordinarias en ${container.label}.`,
      gold,
      xp: 95,
      itemIds: items,
    };
  }

  if (container.kind === 'chest_special') {
    const specialPool = ['potion_strength', 'potion_invisibility', 'weapon_silver_stake', 'potion_health'];
    const extra = specialPool[Math.floor(rngValue * specialPool.length) % specialPool.length];
    if (!items.includes(extra)) items.push(extra);
    const gold = container.guaranteedGold ?? 70;
    return {
      title: `Cofre Especial Desbloqueado`,
      message: `Objetos valiosos aguardan dentro de ${container.label}.`,
      gold,
      xp: 55,
      itemIds: items,
    };
  }

  if (container.kind === 'chest_common') {
    const commonPool = ['potion_health', 'potion_volta_elixir', 'weapon_silver_stake'];
    if (items.length === 0) {
      items.push(commonPool[Math.floor(rngValue * commonPool.length) % commonPool.length]);
    }
    return {
      title: 'Cofre Común Registrado',
      message: `Encuentras provisiones útiles en ${container.label}.`,
      gold: container.guaranteedGold ?? 35,
      xp: 30,
      itemIds: items,
    };
  }

  // Drawers, desks & wardrobes can produce random surprises!
  if (items.length > 0) {
    return {
      title: `${container.label}`,
      message: '¡Hallazgo importante guardado en tu inventario!',
      gold: container.guaranteedGold ?? 25,
      xp: 35,
      itemIds: items,
    };
  }

  if (rngValue < 0.16) {
    return {
      title: '¡Emboscada Inesperada!',
      message: `Una criatura oculta salta desde ${container.label}. ¡Prepárate para luchar!`,
      gold: 15,
      xp: 25,
      itemIds: [],
      ambushCreature: {
        name: 'Araña Oculta del Mueble',
        kind: 'spider',
      },
    };
  }

  if (rngValue < 0.28) {
    return {
      title: '¡Trampa de Agujas Antiguas!',
      message: `Un mecanismo escondido en ${container.label} te hiere levemente, pero recuperas oro.`,
      gold: 30,
      xp: 20,
      itemIds: [],
      trapDamage: 10,
    };
  }

  if (rngValue < 0.4) {
    return {
      title: 'Cajón Vacío',
      message: `Solo polvo antiguo y telarañas en ${container.label}...`,
      gold: 0,
      xp: 10,
      itemIds: [],
    };
  }

  const randomLoot = [
    'potion_health',
    'potion_invisibility',
    'potion_strength',
    'weapon_silver_stake',
    'doc_ancient_letter',
    'potion_volta_elixir',
  ];
  const picked = randomLoot[Math.floor(rngValue * 100) % randomLoot.length];
  return {
    title: `Sorpresa en ${container.label}`,
    message: 'Has encontrado un objeto útil escondido entre papeles viejos.',
    gold: Math.round(18 + rngValue * 30),
    xp: 28,
    itemIds: [picked],
  };
}
