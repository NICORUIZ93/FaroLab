import { CourseModule, createModule as m } from '../course-module.model';

export const STACK_AURORA_MODULES: CourseModule[] = [
  m(0, 'Orientación: el stack Aurora de punta a punta', 'Orientación', 'Fundamentos', '1 h', '#065f46',
    'Panorama de un stack de producción moderno: un backend de microservicios en Node.js + TypeScript, pasarelas de pago, un front en React y una app móvil en Flutter, desplegado en AWS. Mapa de arquitectura, hoja de ruta del curso y cómo se conecta con los cursos de Docker, Kubernetes, Cloud, Ciberseguridad y Flutter que ya tienes.',
    ['Orientación: el stack Aurora de punta a punta'],
    ['Lee el mapa de arquitectura y ubica cada servicio', 'Identifica qué módulos de este curso viven también en otros cursos'],
    ['¿Qué papel cumple cada capa: backend, pagos, front y móvil?', '¿Por qué una arquitectura por dominios y no un monolito?'],
    ['Cuaderno', 'Node.js 22', 'TypeScript'],
    'Mapa mental del stack Aurora y la hoja de ruta de los 10 módulos siguientes'),
  m(1, 'Backend con Node.js + TypeScript', 'Backend Node/TS', 'Fundamentos', '2 h 15 min', '#065f46',
    'Levanta el primer microservicio: un servidor Express tipado con TypeScript, rutas que devuelven JSON, validación de contratos con express-validator y manejo centralizado de errores con una clase propia y un middleware final.',
    ['Tu primer servicio en Node.js + TypeScript', 'Validación de contratos HTTP', 'Manejo centralizado de errores'],
    ['Levanta el servicio de pedidos y consúltalo con curl', 'Rechaza un cuerpo inválido con 400 y maneja un 404 desde el middleware central'],
    ['¿Por qué se valida el cuerpo antes de tocar la base de datos?', '¿Qué ventaja da centralizar los errores en un solo middleware?'],
    ['Node.js 22', 'TypeScript', 'Express', 'express-validator'],
    'Un servicio de pedidos en Node.js + TypeScript con rutas JSON, validación de contratos y errores centralizados, probado con curl'),
];
