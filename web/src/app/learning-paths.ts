export interface AcademyStage {
  id: string;
  number: string;
  title: string;
  description: string;
  trackIds: string[];
}

/**
 * Orden académico transversal. No cambia los ids de cursos ni módulos: así las
 * URLs, el progreso y las referencias editoriales siguen siendo estables.
 */
export const ACADEMY_STAGES: AcademyStage[] = [
  {
    id: 'math', number: '01', title: 'Ingeniería · Matemáticas y Física',
    description: 'La base de toda la carrera: matemáticas, álgebra lineal, cálculo y electricidad y magnetismo, cada uno siguiendo su libro de texto.',
    trackIds: ['matematicas-base', 'algebra-lineal', 'calculo', 'ecuaciones-diferenciales', 'fisica-em'],
  },
  {
    id: 'engineering-elec', number: '02', title: 'Ingeniería · Circuitos y Electrónica',
    description: 'Circuitos de corriente directa y alterna, electrónica con op-amps y semiconductores, y electrónica de potencia.',
    trackIds: ['circuitos-i', 'circuitos-ii', 'electronica-i', 'electronica-potencia'],
  },
  {
    id: 'engineering-ctrl', number: '03', title: 'Ingeniería · Señales y Control',
    description: 'Laplace y Fourier, control clásico con Ogata y control digital y moderno.',
    trackIds: ['senales-sistemas', 'control-1', 'control-2'],
  },
  {
    id: 'backend', number: '04', title: 'Backend Java',
    description: 'Linux, SQL, Java, Spring Boot y microservicios, empaquetados con Docker y Kubernetes y desplegados en una nube local con Floci.',
    trackIds: ['linux', 'docker', 'sql', 'mongodb', 'java', 'spring-boot', 'clean-code', 'spring-microservices', 'pruebas-carga', 'kubernetes', 'cloud'],
  },
  {
    id: 'apps', number: '05', title: 'Apps',
    description: 'Aplicaciones web con Angular y móviles con Flutter e iOS, y el stack fullstack Aurora de producción.',
    trackIds: ['angular', 'react', 'flutter', 'ios', 'stack-aurora'],
  },
  {
    id: 'logistics', number: '06', title: 'FaroLogística 360 · Curso independiente',
    description: 'Recorrido autónomo para diseñar un sistema de última milla, desde el pedido hasta la evidencia de entrega.',
    trackIds: ['farologistica-360'],
  },
  {
    id: 'security', number: '07', title: 'Seguridad',
    description: 'Ciberseguridad ofensiva y defensiva en un laboratorio aislado.',
    trackIds: ['ciberseguridad'],
  },
];

export const TRACK_PREREQUISITES: Record<string, string[]> = {
  'matematicas-base': [],
  'algebra-lineal': ['matematicas-base'],
  calculo: ['matematicas-base'],
  'ecuaciones-diferenciales': ['calculo'],
  'fisica-em': ['calculo', 'matematicas-base'],
  'circuitos-i': ['matematicas-base'],
  'circuitos-ii': ['circuitos-i', 'matematicas-base'],
  'electronica-i': ['circuitos-i', 'fisica-em', 'calculo'],
  'electronica-potencia': ['electronica-i', 'circuitos-ii'],
  'senales-sistemas': ['ecuaciones-diferenciales', 'calculo', 'circuitos-ii', 'electronica-i'],
  'control-1': ['senales-sistemas', 'electronica-i'],
  'control-2': ['control-1', 'algebra-lineal'],
  linux: [],
  sql: [],
  mongodb: [],
  react: [],
  java: [],
  'spring-boot': ['java', 'sql'],
  'clean-code': ['java', 'spring-boot'],
  'spring-microservices': ['spring-boot', 'docker'],
  'pruebas-carga': ['docker'],
  docker: ['linux'],
  kubernetes: ['docker'],
  cloud: ['linux', 'docker'],
  angular: [],
  flutter: [],
  ios: [],
  'farologistica-360': [],
  ciberseguridad: ['linux'],
  'stack-aurora': [],
};

/** Rutas: recorridos que encadenan cursos en orden. No tienen contenido propio. */
export interface LearningRoute {
  id: string;
  title: string;
  description: string;
  trackIds: string[];
}

export const LEARNING_ROUTES: LearningRoute[] = [
  { id: 'control', title: 'Ingeniería en Automatización y Control', description: 'Secuencia completa: matemáticas, física, circuitos, electrónica, señales y control, cada curso con su libro.', trackIds: ['matematicas-base', 'algebra-lineal', 'calculo', 'ecuaciones-diferenciales', 'fisica-em', 'circuitos-i', 'circuitos-ii', 'electronica-i', 'electronica-potencia', 'senales-sistemas', 'control-1', 'control-2'] },
  { id: 'backend-java', title: 'Backend Java y Microservicios Spring', description: 'De Linux, SQL y Java a microservicios Spring Boot en contenedores y nube local.', trackIds: ['linux', 'docker', 'sql', 'mongodb', 'java', 'spring-boot', 'clean-code', 'spring-microservices', 'kubernetes', 'cloud'] },
  { id: 'devops', title: 'Contenedores y Cloud', description: 'De la terminal a servicios en Kubernetes y una nube local con Floci.', trackIds: ['linux', 'docker', 'kubernetes', 'cloud'] },
  { id: 'apps', title: 'Apps web y móviles', description: 'Angular para la web; Flutter e iOS para el móvil.', trackIds: ['angular', 'react', 'flutter', 'ios'] },
  { id: 'seguridad-ruta', title: 'Ciberseguridad', description: 'De Linux y contenedores a un laboratorio de Red Team y Blue Team.', trackIds: ['linux', 'docker', 'ciberseguridad'] },
];

const ORDER = ACADEMY_STAGES.flatMap(stage => stage.trackIds);

export const academyTrackPosition = (trackId: string): number => {
  const position = ORDER.indexOf(trackId);
  return position < 0 ? Number.MAX_SAFE_INTEGER : position;
};

export const stageForTrack = (trackId: string): AcademyStage | undefined =>
  ACADEMY_STAGES.find(stage => stage.trackIds.includes(trackId));

/** Color de portada de cada curso: un tono oscuro y apagado por etapa (inicio y página del curso). */
const STAGE_COVERS = ['#1f3a5f', '#2d4a3e', '#3b3561', '#24434f', '#4a3b2a', '#4a2f3a'];
export function stageCover(trackId: string): string {
  const index = ACADEMY_STAGES.findIndex(stage => stage.trackIds.includes(trackId));
  return STAGE_COVERS[index < 0 ? 0 : index % STAGE_COVERS.length];
}
