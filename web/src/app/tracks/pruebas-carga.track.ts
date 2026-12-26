import { CourseModule, createModule as m } from '../course-module.model';

export const PRUEBAS_CARGA_MODULES: CourseModule[] = [
  m(0, 'Tu primera prueba de carga', 'Primera prueba', 'Fundamentos', '1 h 10 min', '#b45309',
    'Una tienda de práctica en Docker, usuarios simulados con k6, tu primer cuello de botella y el arreglo demostrado con números.',
    ['La tienda que vamos a poner a prueba', 'Un solo usuario', 'Cincuenta usuarios y el primer atasco', 'Arreglarlo y demostrarlo'],
    ['Repite los ejemplos en tu computador'],
    [],
    ['k6 2.4', 'Docker Compose'],
    'Dominar: tu primera prueba de carga.'),
  m(1, 'Cómo leer los resultados', 'Leer resultados', 'Fundamentos', '1 h 40 min', '#b45309',
    'Promedio, mediana y percentiles, ley de Little, tiempo de reflexión, la rodilla de capacidad y umbrales que detienen una publicación.',
    ['Qué dice cada número', 'Por qué el promedio engaña', 'Usuarios, pausas y pedidos por segundo', 'El punto en que ya no rinde más', 'Decidir si pasa o no pasa'],
    ['Repite los ejemplos en tu computador'],
    [],
    ['k6 2.4', 'Docker Compose'],
    'Dominar: leer los resultados de una prueba de carga.'),
];
