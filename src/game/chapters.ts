export interface EpistolaryClue {
  id: string;
  title: string;
  author: string;
  date: string;
  location: string;
  excerpt: string;
  puzzleHint: string;
  x: number;
  z: number;
}

export interface ChapterRelic {
  id: string;
  name: string;
  description: string;
  x: number;
  z: number;
}

export interface ChapterAltar {
  id: string;
  label: string;
  rolePreference?: 'erudite' | 'promethean';
  requiredRelicId?: string;
  x: number;
  z: number;
}

export interface EnemySpawn {
  id: string;
  name: string;
  archetype: 'hound' | 'bride' | 'stalker';
  isBoss?: boolean;
  x: number;
  z: number;
  patrolRadius: number;
  speed: number;
  damage: number;
  maxHp: number;
}

export interface ChapterPuzzle {
  id: string;
  title: string;
  prompt: string;
  shortHint?: string;
  options: string[];
  expectedIndices: number[];
  requiredRelicId?: string;
  x: number;
  z: number;
}

export interface ChapterConfig {
  index: number;
  roman: string;
  title: string;
  subtitle: string;
  setting: 'transylvania' | 'ingolstadt' | 'london' | 'arctic';
  atmosphereColor: number;
  fogColor: number;
  fogDensity: number;
  keyLightColor: number;
  hemiSkyColor: number;
  hemiGroundColor: number;
  introQuote: string;
  objectiveSummary: string;
  clues: EpistolaryClue[];
  relics: ChapterRelic[];
  altars: ChapterAltar[];
  braziers: Array<{ x: number; z: number }>;
  puzzle: ChapterPuzzle;
  enemies: EnemySpawn[];
  portal: { x: number; z: number; label: string };
}

export const CHAPTERS: ChapterConfig[] = [
  {
    index: 0,
    roman: 'I',
    title: 'El Paso del Borgo y el Castillo de Drácula',
    subtitle: 'Transilvania · Mayo de 1897',
    setting: 'transylvania',
    atmosphereColor: 0x0b0d14,
    fogColor: 0x10131e,
    fogDensity: 0.025,
    keyLightColor: 0xaec6ef,
    hemiSkyColor: 0x26324d,
    hemiGroundColor: 0x14110f,
    introQuote:
      '«Escucho el aullido de los lobos tras los picos de los Cárpatos. El coche se detuvo ante la puerta de piedra negra, y el Conde nos espera sin reflejo en los espejos.» — Jonathan Harker',
    objectiveSummary:
      'Halla el Anillo del Dragón y la Cruz de Plata, descifra los diarios, activa los sellos laterales y derrota a Verona, la Novia Mayor.',
    clues: [
      {
        id: 'ch1_harker_1',
        title: 'Diario de Jonathan Harker (Fragmento I)',
        author: 'Jonathan Harker, Abogado',
        date: '4 de mayo',
        location: 'Patio de Entrada del Castillo',
        excerpt:
          'El anfitrión insiste en que todas las puertas hacia el ala este permanezcan cerradas con llave. En su biblioteca hallé tratados sobre alquimia y cartas dirigidas a un tal «V. Frankenstein» de Ginebra, buscando el secreto para burlar la muerte.',
        puzzleHint:
          'Orden del blasón antiguo: primero la Luna Menguante, luego la Cruz de Plata y por último la Rosa de Hierro.',
        x: -3.8,
        z: 9.0,
      },
      {
        id: 'ch1_mina_1',
        title: 'Carta de Mina Murray a Lucy Westenra',
        author: 'Mina Murray',
        date: '9 de mayo',
        location: 'Galería de los Arcos Góticos',
        excerpt:
          'Temo por Jonathan. Sus cartas breves parecen escritas bajo vigilancia. Usa tu espada de plata [Espacio] y la ballesta de repetición [J / Clic] para abatir a las novias aladas, y esquiva sus esferas de sangre con [Shift].',
        puzzleHint:
          'Secuencia heráldica confirmada: Luna Menguante → Cruz de Plata → Rosa de Hierro.',
        x: 7.2,
        z: -2.0,
      },
    ],
    relics: [
      {
        id: 'ch1_dragon_ring',
        name: 'Anillo del Dragón de Vlad',
        description: 'Sello heráldico necesario para abrir el Relicario Central del Castillo.',
        x: 4.5,
        z: 8.5,
      },
      {
        id: 'ch1_silver_crucifix',
        name: 'Cruz de Plata Consagrada',
        description: 'Reliquia antigua que abre el Sello de la Capilla Oriental.',
        x: -8.5,
        z: 3.5,
      },
    ],
    altars: [
      {
        id: 'ch1_altar_west',
        label: 'Sello del Ala Oeste (Relicario)',
        rolePreference: 'erudite',
        x: -9.5,
        z: -3.0,
      },
      {
        id: 'ch1_altar_east',
        label: 'Sello de la Capilla (Requiere Cruz)',
        rolePreference: 'promethean',
        requiredRelicId: 'ch1_silver_crucifix',
        x: 9.5,
        z: -8.0,
      },
    ],
    braziers: [
      { x: -7.5, z: 12.5 },
      { x: 7.5, z: 12.5 },
      { x: -6.5, z: -6.5 },
      { x: 6.5, z: 4.5 },
    ],
    puzzle: {
      id: 'ch1_puzzle',
      title: 'Relicario del Blasón de los Cárpatos',
      prompt: 'Toca los 3 sellos que abren el paso hacia Galatz:',
      shortHint: 'Luna → Cruz → Rosa',
      options: [
        'Cruz de Plata',
        'Rosa de Hierro',
        'Luna Menguante',
        'Lobo de Sombras',
      ],
      expectedIndices: [2, 0, 1],
      requiredRelicId: 'ch1_dragon_ring',
      x: 0,
      z: -12.0,
    },
    enemies: [
      {
        id: 'ch1_hound_1',
        name: 'Licántropo de los Cárpatos',
        archetype: 'hound',
        x: -4.8,
        z: 1.5,
        patrolRadius: 3.8,
        speed: 2.55,
        damage: 12,
        maxHp: 65,
      },
      {
        id: 'ch1_hound_2',
        name: 'Acechador de Borgo',
        archetype: 'hound',
        x: 6.0,
        z: 1.0,
        patrolRadius: 3.6,
        speed: 2.6,
        damage: 12,
        maxHp: 65,
      },
      {
        id: 'ch1_bride_1',
        name: 'Aleera — Novia de Drácula',
        archetype: 'bride',
        isBoss: true,
        x: 0.5,
        z: -8.5,
        patrolRadius: 5.0,
        speed: 2.3,
        damage: 16,
        maxHp: 135,
      },
    ],
    portal: { x: 0, z: -17.5, label: 'Carruaje hacia Ingolstadt' },
  },
  {
    index: 1,
    roman: 'II',
    title: 'La Torre de Ingolstadt y la Chispa Prometeica',
    subtitle: 'Baviera · Noviembre de 1796',
    setting: 'ingolstadt',
    atmosphereColor: 0x091012,
    fogColor: 0x0d191c,
    fogDensity: 0.024,
    keyLightColor: 0x9ce8d6,
    hemiSkyColor: 0x1e3c42,
    hemiGroundColor: 0x141614,
    introQuote:
      '«Con una ansiedad rayana en la agonía reuní los instrumentos de la vida a mi alrededor para infundir una chispa en la criatura inerte que yacía a mis pies.» — Víctor Frankenstein',
    objectiveSummary:
      'Recupera la Llave Voltaica de Leyden, activa los condensadores, equilibra la consola galvánica y contiene a La Criatura Desatada.',
    clues: [
      {
        id: 'ch2_victor_1',
        title: 'Cuaderno de Víctor Frankenstein',
        author: 'Víctor Frankenstein',
        date: 'Noche de noviembre',
        location: 'Mesa de Disección Central',
        excerpt:
          '¡Maldito sea mi orgullo! Creí vencer a la muerte, y sólo engendré un ser consciente de su soledad y rechazo. No es un monstruo sin alma: busca comprensión, pero mi pavor lo ha empujado a la furia.',
        puzzleHint:
          'Para estabilizar el circuito sin provocar una explosión, conecta únicamente las tres bobinas armónicas: Cobre (I), Ámbar (III) y Platino (IV).',
        x: -5.8,
        z: 6.5,
      },
      {
        id: 'ch2_creature_1',
        title: 'Pliego de Igor y La Criatura',
        author: 'Igor, Ayudante del Laboratorio',
        date: 'Noche de tormenta',
        location: 'Pasillo de las Calderas',
        excerpt:
          '«El amo Víctor huyó, pero yo guardé las bobinas vivas. También oí aullidos de hombre lobo tras la verja del jardín... si me ayudas a contener la furia de la Criatura, te entregaré el paso secreto.»',
        puzzleHint: 'Bobinas seguras: Cobre + Ámbar + Platino.',
        x: 6.5,
        z: -5.0,
      },
    ],
    relics: [
      {
        id: 'ch2_leyden_key',
        name: 'Llave Voltaica de Leyden',
        description: 'Llave aislada en cobre para desbloquear la Consola Galvánica.',
        x: 5.0,
        z: 7.8,
      },
      {
        id: 'ch2_alchemical_vial',
        name: 'Ampolla de Éter Puro',
        description: 'Reactivo alquímico requerido en la Válvula de Vapor.',
        x: -8.5,
        z: 2.0,
      },
    ],
    altars: [
      {
        id: 'ch2_condenser_a',
        label: 'Condensador de Leyden Norte',
        rolePreference: 'promethean',
        x: -9.5,
        z: -6.0,
      },
      {
        id: 'ch2_condenser_b',
        label: 'Válvula de Vapor (Requiere Éter)',
        rolePreference: 'erudite',
        requiredRelicId: 'ch2_alchemical_vial',
        x: 9.5,
        z: 2.0,
      },
    ],
    braziers: [
      { x: -7.5, z: 12.5 },
      { x: 7.5, z: 12.5 },
      { x: -7.5, z: -2.0 },
      { x: 7.5, z: -10.0 },
    ],
    puzzle: {
      id: 'ch2_puzzle',
      title: 'Consola de Descarga Galvánica',
      prompt: 'Elige las 3 bobinas armónicas (sin importar el orden):',
      shortHint: 'Cobre + Ámbar + Platino',
      options: [
        'Bobina de Cobre (I)',
        'Bobina de Plomo (II)',
        'Bobina de Ámbar (III)',
        'Bobina de Platino (IV)',
      ],
      expectedIndices: [0, 2, 3],
      requiredRelicId: 'ch2_leyden_key',
      x: 0,
      z: -12.0,
    },
    enemies: [
      {
        id: 'ch2_hound_2',
        name: 'Sabueso del Osario',
        archetype: 'hound',
        x: -7.0,
        z: -1.5,
        patrolRadius: 4.5,
        speed: 2.65,
        damage: 13,
        maxHp: 70,
      },
      {
        id: 'ch2_bride_2',
        name: 'Espectro de la Torre',
        archetype: 'bride',
        x: 6.5,
        z: -3.5,
        patrolRadius: 4.5,
        speed: 2.3,
        damage: 14,
        maxHp: 85,
      },
      {
        id: 'ch2_stalker_1',
        name: 'El Monstruo de Frankenstein',
        archetype: 'stalker',
        isBoss: true,
        x: 0,
        z: -8.0,
        patrolRadius: 6.5,
        speed: 2.45,
        damage: 18,
        maxHp: 170,
      },
    ],
    portal: { x: 0, z: -17.5, label: 'Muelle del Támesis (Londres)' },
  },
  {
    index: 2,
    roman: 'III',
    title: 'Niebla sobre Londres y la Abadía de Carfax',
    subtitle: 'Londres Victoriano · Octubre de 1897',
    setting: 'london',
    atmosphereColor: 0x0e0c0a,
    fogColor: 0x1a1510,
    fogDensity: 0.026,
    keyLightColor: 0xf2cb8e,
    hemiSkyColor: 0x3b2f24,
    hemiGroundColor: 0x120f0d,
    introQuote:
      '«La niebla amarilla se arrastra por las tumbas de Carfax; cincuenta cajas de tierra de Transilvania reposan aquí mientras el profesor Van Helsing prepara la hostia consagrada.» — Dr. John Seward',
    objectiveSummary:
      'Encuentra la Hostia Consagrada y la Llave de Carfax, purifica las cajas de tierra profana y vence a la Sombra del Conde Drácula.',
    clues: [
      {
        id: 'ch3_seward_1',
        title: 'Bitácora del Barco Demeter (Varna → Whitby)',
        author: 'Capitán del Demeter',
        date: '3 de agosto',
        location: 'Claustro de Carfax',
        excerpt:
          '«Las cincuenta cajas de tierra maldita trajeron la muerte a bordo. Cada noche caía un marinero hasta quedar solo yo atado al timón bajo la tormenta. Que Van Helsing halle este diario antes de que el Conde despierte.»',
        puzzleHint: 'Rito exacto: Ajo → Hostia → Estaca.',
        x: -7.0,
        z: 6.5,
      },
      {
        id: 'ch3_vanhelsing_1',
        title: 'Memorándum de Abraham Van Helsing',
        author: 'Prof. Abraham Van Helsing',
        date: '5 de octubre',
        location: 'Osario de la Abadía',
        excerpt:
          'En la cooperación reside nuestra única defensa: apunta con la ballesta de plata a las novias voladoras y aprovecha tu esquiva [Shift] para burlar las embestidas del Conde antes de purificar su tierra.',
        puzzleHint:
          'Rito exacto: Ajo Silvestre (1) → Hostia Consagrada (2) → Estaca de Fresno (3).',
        x: 7.0,
        z: -5.5,
      },
    ],
    relics: [
      {
        id: 'ch3_carfax_key',
        name: 'Llave Maestra de Carfax',
        description: 'Abre el Altar de Purificación de la cripta londinense.',
        x: 5.2,
        z: 8.2,
      },
      {
        id: 'ch3_consecrated_host',
        name: 'Relicario de la Hostia',
        description: 'Indispensable para sellar la segunda caja de tierra impía.',
        x: -8.8,
        z: 1.5,
      },
    ],
    altars: [
      {
        id: 'ch3_crate_1',
        label: 'Caja de Tierra Profana I',
        rolePreference: 'erudite',
        x: -9.5,
        z: -7.0,
      },
      {
        id: 'ch3_crate_2',
        label: 'Caja Profana II (Requiere Hostia)',
        rolePreference: 'promethean',
        requiredRelicId: 'ch3_consecrated_host',
        x: 9.5,
        z: 3.5,
      },
    ],
    braziers: [
      { x: -7.5, z: 12.5 },
      { x: 7.5, z: 12.5 },
      { x: -5.5, z: 0 },
      { x: 6.0, z: -9.5 },
    ],
    puzzle: {
      id: 'ch3_puzzle',
      title: 'Altar de Purificación de Carfax',
      prompt: 'Toca los elementos del rito de Van Helsing en orden:',
      shortHint: 'Ajo → Hostia → Estaca',
      options: [
        'Estaca de Fresno',
        'Ajo Silvestre',
        'Hostia Consagrada',
        'Plata Fundida',
      ],
      expectedIndices: [1, 2, 0],
      requiredRelicId: 'ch3_carfax_key',
      x: 0,
      z: -12.0,
    },
    enemies: [
      {
        id: 'ch3_hound_3',
        name: 'Sabueso de la Niebla',
        archetype: 'hound',
        x: 7.5,
        z: 1.0,
        patrolRadius: 4.5,
        speed: 2.75,
        damage: 14,
        maxHp: 75,
      },
      {
        id: 'ch3_bride_2',
        name: 'Aparición de Lucy',
        archetype: 'bride',
        x: -7.0,
        z: -3.5,
        patrolRadius: 5.2,
        speed: 2.4,
        damage: 15,
        maxHp: 95,
      },
      {
        id: 'ch3_dracula_shadow',
        name: 'Conde Drácula — Sombra de Carfax',
        archetype: 'stalker',
        isBoss: true,
        x: 0.5,
        z: -8.5,
        patrolRadius: 7.0,
        speed: 2.65,
        damage: 19,
        maxHp: 185,
      },
    ],
    portal: { x: 0, z: -17.5, label: 'Navío hacia el Ártico' },
  },
  {
    index: 3,
    roman: 'IV',
    title: 'El Hielo del Ártico y el Pacto de Cenizas',
    subtitle: 'Mar Polar · Julio de 1797 / Epílogo Convergente',
    setting: 'arctic',
    atmosphereColor: 0x0a111a,
    fogColor: 0x132030,
    fogDensity: 0.022,
    keyLightColor: 0xc8e4ff,
    hemiSkyColor: 0x3b5878,
    hemiGroundColor: 0x162230,
    introQuote:
      '«El hielo nos aprisiona por todos lados. Un trineo cruza la blanca desolación mientras Víctor murmura advertencias sobre el conocimiento sin límite y la sed que nunca sacia.» — Capitán Robert Walton',
    objectiveSummary:
      'Recoge la Brújula de Walton y la Estaca Antigüa, enciende las balizas del casco polar, sella el Obelisco y derrota al Señor de la Bruma.',
    clues: [
      {
        id: 'ch4_walton_1',
        title: 'Carta IV del Capitán Robert Walton',
        author: 'Robert Walton',
        date: '19 de agosto',
        location: 'Proa del Buque Atrapado',
        excerpt:
          'La ambición de descubrir el polo norte palidece frente al drama que presencio: el creador y su criatura, unidos por la culpa, y el vampiro antiguo que pretendía usar el sol perpetuo del invierno ártico como trono eterno.',
        puzzleHint:
          'El Pacto de Cenizas exige aceptar las tres verdades: Compasión (0), Sacrificio (2) y Aurora (3).',
        x: -5.5,
        z: 7.5,
      },
      {
        id: 'ch4_mina_final',
        title: 'Última Entrada de Mina Harker',
        author: 'Mina Harker',
        date: 'Alba Polar',
        location: 'Faro de Hielo Oriental',
        excerpt:
          'Ni la sangre inmortal ni el orgullo científico sobreviven a la verdad compartida. Cuando ambos faroles arden juntos, la niebla se disipa y la criatura encuentra al fin su descanso.',
        puzzleHint:
          'Orden del Pacto: Compasión (0) → Sacrificio (2) → Aurora (3).',
        x: 6.5,
        z: -4.5,
      },
    ],
    relics: [
      {
        id: 'ch4_walton_compass',
        name: 'Brújula Polar de Walton',
        description: 'Alineada con el polo magnético para abrir el Obelisco Final.',
        x: 4.8,
        z: 7.8,
      },
      {
        id: 'ch4_ash_stake',
        name: 'Estaca de Fresno Antiguo',
        description: 'Armada con plata para activar el Generador de Estribor.',
        x: -8.5,
        z: 2.5,
      },
    ],
    altars: [
      {
        id: 'ch4_beacon_1',
        label: 'Baliza Polar de Babor',
        rolePreference: 'erudite',
        x: -9.5,
        z: -5.5,
      },
      {
        id: 'ch4_beacon_2',
        label: 'Generador de Estribor (Requiere Estaca)',
        rolePreference: 'promethean',
        requiredRelicId: 'ch4_ash_stake',
        x: 9.5,
        z: -5.5,
      },
    ],
    braziers: [
      { x: -7.5, z: 12.5 },
      { x: 7.5, z: 12.5 },
      { x: -6.5, z: -2.0 },
      { x: 6.5, z: -2.0 },
    ],
    puzzle: {
      id: 'ch4_puzzle',
      title: 'Obelisco del Pacto de Cenizas',
      prompt: 'Sella la maldición eligiendo la tríada final en orden:',
      shortHint: 'Compasión → Sacrificio → Aurora',
      options: [
        'Compasión ante el Rechazo',
        'Ambición Sin Límite',
        'Sacrificio de la Sangre',
        'Aurora del Perdón',
      ],
      expectedIndices: [0, 2, 3],
      requiredRelicId: 'ch4_walton_compass',
      x: 0,
      z: -12.0,
    },
    enemies: [
      {
        id: 'ch4_hound_final',
        name: 'Lobo Blanco del Ártico',
        archetype: 'hound',
        x: -5.5,
        z: 0.5,
        patrolRadius: 5.0,
        speed: 2.8,
        damage: 15,
        maxHp: 75,
      },
      {
        id: 'ch4_creature_final',
        name: 'Novia de la Desolación',
        archetype: 'bride',
        x: 6.0,
        z: -2.5,
        patrolRadius: 5.5,
        speed: 2.55,
        damage: 16,
        maxHp: 95,
      },
      {
        id: 'ch4_dracula_final',
        name: 'Vlad Drácula — Señor de la Bruma',
        archetype: 'stalker',
        isBoss: true,
        x: 0,
        z: -9.0,
        patrolRadius: 7.5,
        speed: 2.8,
        damage: 22,
        maxHp: 210,
      },
    ],
    portal: { x: 0, z: -17.5, label: 'Horizonte del Amanecer' },
  },
];
