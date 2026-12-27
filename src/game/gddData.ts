export interface GddSection {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  blocks: Array<{
    heading: string;
    paragraphs: string[];
    bullets?: string[];
    table?: {
      headers: string[];
      rows: string[][];
    };
  }>;
}

export const GDD_SECTIONS: GddSection[] = [
  {
    id: 'concepto',
    number: '01',
    title: 'Concepto General',
    subtitle: 'Premisa, tono literario, personajes y fidelidad temática',
    blocks: [
      {
        heading: 'Premisa y Síntesis Literaria',
        paragraphs: [
          '«Drácula: Soberano de la Noche» (banda sonora original de The Nocturnal Order) es una aventura interactiva en 3D de terror psicológico, exploración y sigilo cooperativo que entrelaza las tragedias paralelas de Drácula (Bram Stoker, 1897) y Frankenstein o el moderno Prometeo (Mary Shelley, 1818).',
          'Lejos de simplificar los mitos en acción gratuita, la historia respeta el carácter epistolar, filosófico y moral de ambas obras: el Conde Drácula busca trascender las limitaciones biológicas financiando en secreto la investigación galvánica europea, mientras la culpa de Víctor Frankenstein y la soledad de su Criatura sirven como espejo de la sed insaciable y la condena del vampiro.',
        ],
        bullets: [
          'Tono: Suspenso gótico contenido, horror psicológico basado en la vulnerabilidad, la culpa moral y el temor a lo desconocido. Cero gore gratuito.',
          'Protagonistas jugables: El Erudito (Jonathan Harker / Mina Murray, expertos en sigilo, descifrado epistolar y reliquias sagradas) y El Prometeo (Víctor Frankenstein / legado de la Criatura, especialista en condensadores galvánicos, mecánica y repulsión voltaica).',
          'Temas centrales: La ambición científica sin ética, el deseo frente a la maldición, la memoria epistolar y la redención mediante la cooperación humana.',
        ],
      },
      {
        heading: 'Reparto y Lugares Canónicos',
        paragraphs: [
          'Cada escenario reconstruye fielmente la iconografía de los textos originales, conectando la Europa central romántica con la metrópoli victoriana y la desolación polar.',
        ],
        table: {
          headers: ['Obra Base', 'Personajes Clave', 'Escenarios Emblemáticos', 'Eje Temático'],
          rows: [
            ['Drácula (Stoker)', 'Jonathan Harker, Mina Murray, Van Helsing, Dr. Seward, Conde Drácula, Las Tres Novias', 'Paso del Borgo, Castillo de Drácula, Muelles del Támesis y Abadía de Carfax', 'Deseo, superstición frente a razón moderna, vínculo de sangre'],
            ['Frankenstein (Shelley)', 'Víctor Frankenstein, La Criatura, Elizabeth Lavenza, Capitán Robert Walton', 'Torre de Ingolstadt, Pasillos de Calderas, Buque atrapado en el Ártico', 'Culpa del creador, rechazo social, límite del conocimiento'],
          ],
        },
      },
    ],
  },
  {
    id: 'modos',
    number: '02',
    title: 'Modos de Juego',
    subtitle: 'Solitario vs. Cooperativo en pareja (Online y Local) — Decisión y justificación',
    blocks: [
      {
        heading: 'Justificación del Enfoque Cooperativo frente al Competitivo',
        paragraphs: [
          'Se opta de forma decidida por un diseño Cooperativo Asimétrico para 2 jugadores (en línea o en pantalla dividida local), descartando el modo competitivo PvP. Tanto Stoker como Shelley demuestran que el aislamiento destruye al individuo (Víctor muere consumido por guardar su secreto; Harker casi perece encerrado en Transilvania), mientras que sólo la alianza epistolar y solidaria de Mina, Jonathan, Seward y Van Helsing logra detener a Drácula.',
        ],
        bullets: [
          'Modo Solitario (1 Jugador): El jugador controla un perfil híbrido con eficiencia equilibrada (-15% consumo de aceite y cordura), alternando entre pistas de ambos arquetipos y enfrentando patrullas escaladas para un único farol.',
          'Modo Cooperativo Online (2 Jugadores): Conexión en tiempo real mediante código de sala de 4 caracteres sobre WebSockets (y Netcode for GameObjects + Relay en la arquitectura Unity). Cada jugador encarna un rol complementario (El Erudito vs. El Prometeo).',
          'Modo Cooperativo Local (Misma Pantalla / Split-Screen): En la versión Unity completa, cámara dividida verticalmente con escucha espacial mezclada. La dificultad aumenta (+20% velocidad de patrulla y +1 entidad acosadora en el Cap. III y IV) exigiendo coordinación de luces y sellos simultáneos.',
        ],
      },
      {
        heading: 'Asimetría de Roles en Pareja',
        paragraphs: [
          'Los dos jugadores no tienen habilidades redundantes; dependen mutuamente para sobrevivir y descifrar los acertijos:',
        ],
        table: {
          headers: ['Rol', 'Referente Literario', 'Ventaja Táctica', 'Dependencia del Compañero'],
          rows: [
            ['El Erudito', 'Jonathan Harker y Mina Murray', 'Farol de aceite de alta duración (-20% consumo) y mayor alcance del Pulso Sagrado (7.5 m) que ciega espectros.', 'Depende de El Prometeo para sobrecargar válvulas y bobinas pesadas.'],
            ['El Prometeo', 'Víctor Frankenstein y la Criatura', 'Regeneración rápida de Energía Galvánica (+60%) y Pulso Voltaico potente (45 de repulsión) que aturde a acosadores físicos.', 'Su farol consume aceite rápido; requiere que El Erudito ilumine las zonas de lectura.'],
          ],
        },
      },
    ],
  },
  {
    id: 'mecanicas',
    number: '03',
    title: 'Mecánicas Principales',
    subtitle: 'Exploración 3D, sigilo, defensa no letal, acertijos y gestión de recursos',
    blocks: [
      {
        heading: 'Bucle Central de Supervivencia Psicológica',
        paragraphs: [
          'La experiencia evita armas de fuego convencionales para mantener la vulnerabilidad gótica. El jugador explora entornos tridimensionales interconectados recopilando cartas y cilindros fonográficos que revelan el trasfondo y las claves de los mecanismos.',
        ],
        bullets: [
          'Sigilo Dinámico (C / Shift): Agacharse reduce el radio de detección en un 48%. Apagar el farol (F) disminuye drásticamente la visibilidad ante enemigos, pero expone la cordura a la oscuridad.',
          'Combate Defensivo y Repulsión (Q / Espacio): En lugar de matar enemigos inmortales, el jugador canaliza Energía Galvánica o Reliquias Sagradas para emitir un pulso de rechazo que aturde y aleja temporalmente a la entidad.',
          'Acertijos Epistolares y Mecánicos: Cada capítulo culmina en un altar combinatorio (blasones heráldicos, balanceo de bobinas de cobre/ámbar/platino, rito de Van Helsing, obelisco polar) cuyas respuestas se deducen leyendo las cartas dispersas en el nivel.',
          'Progresión entre Capítulos: Al activar los sellos de ala y resolver el altar mayor, se abre el portal narrativo hacia el siguiente acto conservando las anotaciones del diario.',
        ],
      },
      {
        heading: 'Economía de Recursos Interdependientes',
        paragraphs: [
          'Cuatro medidores determinan la tensión constante en cada expedición:',
        ],
        table: {
          headers: ['Recurso', 'Consumo / Riesgo', 'Recuperación', 'Consecuencia Crítica'],
          rows: [
            ['Vitalidad', 'Contacto directo con sabuesos, novias o acosadores tras telegrafía de ataque.', 'Al completar capítulos o descansar brevemente junto a pebeteros.', 'Si llega a 0, derrota de la expedición y reinicio del capítulo.'],
            ['Aceite de Farol', 'Consumo continuo mientras la luz está encendida.', 'Apagar el farol y acercarse a pebeteros seguros.', 'Sin aceite, el jugador queda a oscuras y la cordura cae rápidamente.'],
            ['Cordura', 'Permanecer a oscuras o bajo proximidad prolongada (< 8 m) de entidades.', 'Luz del farol propia, farol del compañero o pebeteros.', 'Por debajo del 30%, la respiración agitada delata la posición al enemigo.'],
            ['Energía Galvánica', 'Emisión de Pulso de Repulsión (28–35 pts).', 'Regeneración pasiva constante (más veloz en El Prometeo).', 'Impide repeler emboscadas hasta recargar el condensador.'],
          ],
        },
      },
    ],
  },
  {
    id: 'ambientacion',
    number: '04',
    title: 'Ambientación Gótica',
    subtitle: 'Arquitectura, iluminación tenebrista, música personalizable y bestiario fiel',
    blocks: [
      {
        heading: 'Dirección Artística, Iluminación y Clima',
        paragraphs: [
          'Inspirada en el tenebrismo romántico de Caspar David Friedrich y el grabado victoriano, cada escena contrasta luces cálidas de aceite y ámbar (2400K) contra niebla exponencial fría azul pizarra o gris carbón.',
        ],
        bullets: [
          'Arquitectura: Arcos ojivales con nervaduras en Transilvania, torres de ladrillo húmedo y tuberías de cobre en Ingolstadt, claustros en ruinas en Carfax y cuadernas de madera escarchada en el Ártico.',
          'Documentos Epistolares: Diarios de Jonathan Harker, cartas de Mina Murray, cuadernos de Víctor, pliegos de la Criatura, cilindros fonográficos del Dr. Seward y cartas de Robert Walton integrados físicamente en atriles iluminados.',
          'Audio y Música Dinámica + Pistas Personalizadas: El juego incluye un sintetizador musical Web Audio en tiempo real (órgano tubular en Re menor, chelo trémolo, caja de música victoriana y vientos árticos) que reacciona a la cercanía del peligro, además de un gestor de lista de reproducción que permite al usuario agregar sus propios archivos de música (.mp3, .wav, .ogg).',
        ],
      },
      {
        heading: 'Bestiario Coherente con Ambos Universos',
        paragraphs: [
          'Cada criatura responde a una política de comportamiento y silueta distinta, con advertencia visual y sonora antes de golpear:',
        ],
        bullets: [
          'Sabuesos / Lobos de los Cárpatos (Perseguidores): Patrullan rutas exteriores y aceleran si detectan paso firme o luz directa.',
          'Novias Espectrales / Aparición de Lucy (Orbitadoras): Flotan en arcos circulares alrededor de los altares y retroceden ante el pulso sagrado.',
          'La Criatura / Sombra de Drácula (Acosadores): Patrullan zonas centrales con anillo de telegrafía previo al ataque; la Criatura sufre al aproximarse al fuego, mientras el Conde se fortalece en la bruma densa.',
        ],
      },
    ],
  },
  {
    id: 'multijugador',
    number: '05',
    title: 'Sistema Multijugador',
    subtitle: 'Arquitectura cliente-servidor autoritativa, sincronización, latencia y pistas',
    blocks: [
      {
        heading: 'Arquitectura de Red Recomendada (Unity + Prototipo Web)',
        paragraphs: [
          'Para garantizar partidas limpias sin desincronización de acertijos ni trampas en el estado de la puerta final, se implementa una topología Cliente-Servidor Autoritativa por Salas (Host-Relay en Unity con Netcode for GameObjects + Unity Relay, y servidor Express + WebSockets en el prototipo web jugable).',
        ],
        bullets: [
          'Estado Autoritativo en Servidor: El servidor mantiene la verdad única de la sala: índice de capítulo, inventario compartido de cartas, sellos activados y estado del portal.',
          'Sincronización de Movimiento: Los clientes envían deltas de posición, rotación yaw, estado del farol y postura agachada a 20 Hz; los clientes remotos aplican interpolación exponencial (snapshot interpolation) para suavizar la marcha incluso con jitter de red.',
          'Manejo de Latencia y Reconexión: Si un jugador pierde conexión, la sala conserva su asiento durante 60 segundos, reasignando temporalmente el liderazgo de IA si el anfitrión cae y enviando un snapshot completo `room:state` idempotente al reconectarse.',
          'Reparto Asimétrico de Pistas y Objetivos: Aunque los diarios son compartidos al recogerse, cada capítulo posee dos sellos laterales etiquetados por afinidad (Relicario para El Erudito, Condensador para El Prometeo) y un sistema de señales tácticas (`Ping` en pantalla) para indicar peligros o pedir luz al compañero.',
        ],
      },
    ],
  },
  {
    id: 'niveles',
    number: '06',
    title: 'Estructura de Niveles',
    subtitle: 'Cuatro capítulos progresivos y puntos de convergencia narrativa',
    blocks: [
      {
        heading: 'Progresión Campaña en 4 Actos',
        paragraphs: [
          'La campaña enlaza cronológicamente las dos novelas en un arco ascendente de dificultad, densidad de patrullas y complejidad de acertijos:',
        ],
        table: {
          headers: ['Capítulo', 'Escenario', 'Objetivo Central', 'Conexión entre Historias'],
          rows: [
            ['I. El Paso del Borgo', 'Patio y Salón del Castillo de Drácula', 'Hallar los diarios de Harker/Mina, activar los 2 sellos laterales y alinear el blasón heráldico.', 'Harker descubre en la biblioteca del Conde cartas dirigidas a Víctor Frankenstein buscando vencer a la muerte.'],
            ['II. La Torre de Ingolstadt', 'Laboratorio Anatómico y Calderas', 'Activar condensadores de Leyden, evadir a La Criatura y equilibrar las 3 bobinas armónicas.', 'Las notas de Víctor revelan que un noble de Valaquia intentó comprar sus planos de reanimación galvánica.'],
            ['III. Niebla sobre Londres', 'Claustros y Osario de Carfax', 'Purificar 2 cajas de tierra impía y ejecutar el rito de Van Helsing bajo acoso triple.', 'Mina usa su vínculo telepático para conectar la ciencia profana con la maldición de sangre del Conde.'],
            ['IV. El Hielo del Ártico', 'Buque de Walton y Planicie Polar', 'Encender las balizas de proa y sellar el Obelisco del Pacto de Cenizas entre dos acosadores.', 'El buque de Robert Walton se convierte en el cruce final donde el sacrificio disuelve ambas condenas.'],
          ],
        },
      },
    ],
  },
  {
    id: 'controles',
    number: '07',
    title: 'Controles y Cámara',
    subtitle: 'Esquema multiplataforma y justificación de perspectiva dual',
    blocks: [
      {
        heading: 'Elección de Cámara: Tercera Persona sobre el Hombro con Alternancia a Primera Persona',
        paragraphs: [
          'La cámara principal recomendada es Tercera Persona cercana sobre el hombro derecho con suavizado exponencial y retracción automática ante muros (raycast pull-in), combinada con alternancia instantánea a Primera Persona (tecla V).',
          'Justificación: La tercera persona permite leer la postura sigilosa del personaje, la silueta del farol proyectando sombras sobre la piedra y la ubicación espacial de un compañero en cooperativo; mientras que la primera persona maximiza la claustrofobia al inspeccionar diarios, tableros eléctricos o recorrer criptas estrechas.',
        ],
        table: {
          headers: ['Acción', 'Teclado y Ratón', 'Mando (Xbox / DualSense)', 'Móvil / Táctil'],
          rows: [
            ['Desplazamiento', 'W A S D / Flechas', 'Stick Izquierdo', 'Joystick virtual izquierdo'],
            ['Rotar Cámara', 'Ratón / Q-E o Flechas', 'Stick Derecho', 'Deslizar mitad derecha'],
            ['Encender / Apagar Farol', 'F', 'Botón Superior Izq. (LB / L1)', 'Botón táctil Farol'],
            ['Agacharse (Sigilo)', 'C o Shift Izquierdo', 'Botón B / Círculo', 'Botón táctil Sigilo'],
            ['Pulso Galvánico / Sagrado', 'Espacio', 'Gatillo Derecho (RT / R2)', 'Botón táctil Pulso'],
            ['Interactuar / Leer Diario', 'E', 'Botón A / Cruz', 'Botón contextual E'],
            ['Alternar 1ª / 3ª Persona', 'V', 'Presionar Stick Der. (R3)', 'Selector en barra HUD'],
          ],
        },
      },
    ],
  },
  {
    id: 'tecnicos',
    number: '08',
    title: 'Requisitos Técnicos',
    subtitle: 'Motor Unity 6, prototipo web Three.js, assets y presupuestos de rendimiento',
    blocks: [
      {
        heading: 'Stack de Producción (Unity 6) y Prototipo Web en Vivo',
        paragraphs: [
          'Para el lanzamiento comercial en PC y consolas se especifica Unity 6 LTS con Universal Render Pipeline (URP) en modo Forward+ para soportar múltiples luces puntuales de farol y niebla volumétrica sin penalización severa de sombreado diferido.',
          'Simultáneamente, esta aplicación web ejecuta un prototipo jugable real en Three.js + WebGL2 + Web Audio API + Express/WebSockets que implementa las mecánicas principales, la música personalizable y el multijugador en línea.',
        ],
        bullets: [
          'Motor y Lenguajes (Producción): Unity 6 (C# 11), URP 17, Unity Input System, Cinemachine 3, Netcode for GameObjects + Unity Relay/Lobby, FMOD Studio para audio adaptativo.',
          'Assets Necesarios: Arquitectura modular gótica (bóvedas, arcos, columnas, criptas), materiales PBR 2K (piedra húmeda, latón envejecido, madera carbonizada, hielo translúcido), rig humanoide con IK para farol y animación procedural de capa, sistema de partículas de niebla y chispas.',
          'Rendimiento y Optimización: Máximo 1 luz direccional con sombras PCF suaves + hasta 4 luces puntuales activas simultáneas; Occlusion Culling por salas, LOD0–LOD2 en arquitectura, instanciado GPU para pilares/árboles y pooling estricto de partículas para mantener 60 FPS estables en gama media (GTX 1660 / Steam Deck) y 30+ FPS en navegadores.',
        ],
      },
    ],
  },
];
