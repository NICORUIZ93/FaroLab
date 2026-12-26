import { CourseModule, Track, createModule } from './course-module.model';
import { ANGULAR_MODULES } from './tracks/angular.track';
import { JAVA_MODULES } from './tracks/java.track';
import { SPRING_BOOT_MODULES } from './tracks/spring-boot.track';
import { CLEAN_CODE_MODULES } from './tracks/clean-code.track';
import { IOS_MODULES } from './tracks/ios.track';
import { FLUTTER_MODULES } from './tracks/flutter.track';
import { CONTROL_1_MODULES } from './tracks/control-1.track';
import { CIRCUITOS_I_MODULES } from './tracks/circuitos-i.track';
import { ECUACIONES_DIFERENCIALES_MODULES } from './tracks/ecuaciones-diferenciales.track';
import { CIRCUITOS_II_MODULES } from './tracks/circuitos-ii.track';
import { ELECTRONICA_I_MODULES } from './tracks/electronica-i.track';
import { CONTROL_2_MODULES } from './tracks/control-2.track';
import { ELECTRONICA_POTENCIA_MODULES } from './tracks/electronica-potencia.track';
import { CALCULO_MODULES } from './tracks/calculo.track';
import { MATEMATICAS_BASE_MODULES } from './tracks/matematicas-base.track';
import { SENALES_SISTEMAS_MODULES } from './tracks/senales-sistemas.track';
import { LINUX_MODULES } from './tracks/linux.track';
import { SQL_MODULES } from './tracks/sql.track';
import { CIBERSEGURIDAD_MODULES } from './tracks/ciberseguridad.track';
import { DOCKER_MODULES } from './tracks/docker.track';
import { KUBERNETES_MODULES } from './tracks/kubernetes.track';
import { PRUEBAS_CARGA_MODULES } from './tracks/pruebas-carga.track';
import { SPRING_MICROSERVICES_MODULES } from './tracks/spring-microservices.track';
import { CLOUD_MODULES } from './tracks/cloud.track';
import { ALGEBRA_LINEAL_MODULES } from './tracks/algebra-lineal.track';
import { FISICA_EM_MODULES } from './tracks/fisica-em.track';
import { FAROLOGISTICA_360_MODULES } from './tracks/farologistica-360.track';
import { STACK_AURORA_MODULES } from './tracks/stack-aurora.track';
import { MONGODB_MODULES } from './tracks/mongodb.track';
import { REACT_MODULES } from './tracks/react.track';

export type { CourseModule, Track };
export { createModule };

export { CLOUD_MODULES as COURSE_MODULES };

// ── Multi-track registry ─────────────────────────────────────────────────────
// Cada track es un "libro": reutiliza el mismo CourseModule que ya valida
// Cloud. El contenido detallado (challenges/questions) de los tracks nuevos
// se redacta por etapas; mientras tanto el módulo ya es navegable con su
// descripción, conceptos clave y entregable previstos.

export const TRACKS: Track[] = [
  // Orden académico limpio por etapas (01 Bases → 07 Ingeniería)
  // 01 · Bases
  { id: 'linux', name: 'Linux y terminal', shortName: 'Linux', tagline: 'Shell, procesos, permisos, scripts y un servidor propio endurecido.', color: '#44403c', icon: 'terminal', modules: LINUX_MODULES },
  { id: 'sql', name: 'Bases de datos y SQL', shortName: 'SQL', tagline: 'Modelado, consultas, índices, transacciones y persistencia con PostgreSQL.', color: '#0e7490', icon: 'database', modules: SQL_MODULES },
  { id: 'mongodb', name: 'MongoDB y bases de datos documentales', shortName: 'MongoDB', tagline: 'NoSQL documental de cero a experto: CRUD, modelado, agregaciones, índices, transacciones y escalado.', color: '#10803d', icon: 'file-json', modules: MONGODB_MODULES },
  // 02 · Lenguajes
  { id: 'java', name: 'Java: fundamentos y temas avanzados', shortName: 'Java', tagline: 'POO, colecciones, concurrencia y JVM moderna hasta Java 25 LTS.', color: '#92400e', icon: 'coffee', modules: JAVA_MODULES },
  // 03 · Aplicaciones (Backend, Web y Móvil)
  { id: 'spring-boot', name: 'Spring Boot', shortName: 'Spring Boot', tagline: 'APIs, datos, seguridad, mensajería y arquitectura limpia con Spring Boot 4.', color: '#4d7c0f', icon: 'leaf', modules: SPRING_BOOT_MODULES },
  { id: 'angular', name: 'Angular — última versión y migraciones', shortName: 'Angular', tagline: 'Componentes standalone, maquetación moderna, signals y arquitectura sin NgModules.', color: '#be123c', icon: 'shield', modules: ANGULAR_MODULES },
  { id: 'ios', name: 'iOS con SwiftUI', shortName: 'iOS', tagline: 'Apps iOS nativas con Swift, SwiftUI y concurrencia moderna.', color: '#334155', icon: 'apple', modules: IOS_MODULES },
  { id: 'flutter', name: 'Flutter', shortName: 'Flutter', tagline: 'Una base de código para Android, iOS y web con Dart.', color: '#1e40af', icon: 'smartphone', modules: FLUTTER_MODULES },
  // 04 · Arquitectura y Microservicios
  { id: 'clean-code', name: 'Clean Code y Arquitectura Hexagonal con Java y Spring', shortName: 'Clean Code', tagline: 'Código limpio, SOLID, pruebas y arquitectura hexagonal con Java 25 y Spring Boot 4.2.', color: '#6d28d9', icon: 'sparkles', modules: CLEAN_CODE_MODULES },
  { id: 'spring-microservices', name: 'Microservicios con Spring Boot — de cero a profesional', shortName: 'Microservicios Spring', tagline: 'De tu primer servicio Spring Boot a Outbox, Sagas, Gateway, Resilience4j y Kubernetes.', color: '#15803d', icon: 'boxes', modules: SPRING_MICROSERVICES_MODULES },
  { id: 'pruebas-carga', name: 'Pruebas de carga y cuellos de botella', shortName: 'Pruebas de carga', tagline: 'Simula usuarios, encuentra dónde se atasca tu aplicación y demuestra el arreglo con números.', color: '#b45309', icon: 'activity', modules: PRUEBAS_CARGA_MODULES },
  { id: 'farologistica-360', name: 'FaroLogística 360: producto de última milla', shortName: 'FaroLogística 360', tagline: 'Curso independiente: del pedido al despacho, la entrega móvil y la evidencia procesada localmente con Floci.', color: '#e65b3d', icon: 'truck', modules: FAROLOGISTICA_360_MODULES },
  // 05 · Infraestructura y Cloud
  { id: 'docker', name: 'Docker y contenedores', shortName: 'Docker', tagline: 'Imágenes, BuildKit, redes, volúmenes, Compose y seguridad de contenedores.', color: '#0369a1', icon: 'container', modules: DOCKER_MODULES },
  { id: 'kubernetes', name: 'Kubernetes', shortName: 'Kubernetes', tagline: 'Pods, servicios, estrategias de despliegue, Helm, Ingress y operación del clúster.', color: '#1e3a8a', icon: 'ship', modules: KUBERNETES_MODULES },
  { id: 'cloud', name: 'Cloud Local — AWS con Floci', shortName: 'Cloud', tagline: 'AWS real en tu computador con Floci, sin pagar ni crear cuentas: de S3 a un proyecto final.', color: '#3f6212', icon: 'cloud-cog', modules: CLOUD_MODULES },
  { id: 'react', name: 'React: interfaces web con componentes', shortName: 'React', tagline: 'De cero a experto en React: componentes, estado, efectos, Redux Toolkit, rutas y testing.', color: '#0ea5e9', icon: 'atom', modules: REACT_MODULES },
  { id: 'stack-aurora', name: 'Stack Aurora (Node, React, Flutter)', shortName: 'Stack Aurora', tagline: 'Un stack de producción moderno de punta a punta: microservicios Node.js + TypeScript, MongoDB, pasarelas de pago, Kafka, React y Flutter, desplegado en Kubernetes.', color: '#065f46', icon: 'layers', modules: STACK_AURORA_MODULES },
  // 06 · Seguridad y Ciberseguridad
  { id: 'ciberseguridad', name: 'Ciberseguridad — Red Team y Blue Team desde cero', shortName: 'Ciberseguridad', tagline: 'Redes, laboratorio aislado, pentesting ético, Nmap, logs SOC, SIEM, MITRE ATT&CK, hardening y forense.', color: '#0f766e', icon: 'lock', modules: CIBERSEGURIDAD_MODULES },
  // 07 · Ingeniería: De cero a Ogata
  { id: 'matematicas-base', name: 'Matemáticas Base para Ingeniería', shortName: 'Matemáticas Base', tagline: 'De signos y fracciones a complejos, exponenciales, fasores, identidades y cónicas, aplicados a circuitos y control.', color: '#0284c7', icon: 'calculator', modules: MATEMATICAS_BASE_MODULES },
  { id: 'algebra-lineal', name: 'Álgebra Lineal para Ingeniería y Software', shortName: 'Álgebra Lineal', tagline: 'Vectores, matrices, sistemas, rango, determinantes, autovalores y diagonalización sin saltos.', color: '#0284c7', icon: 'grid', modules: ALGEBRA_LINEAL_MODULES },
  { id: 'calculo', name: 'Cálculo — de cero a experto', shortName: 'Cálculo', tagline: 'Límites, derivadas, técnicas completas de integración, EDOs de 1.º/2.º orden, multivariable y Fourier.', color: '#2563eb', icon: 'sigma', modules: CALCULO_MODULES },
  { id: 'ecuaciones-diferenciales', name: 'Ecuaciones Diferenciales', shortName: 'EDO', tagline: 'Siguiendo a Zill con el método escalera: un ejercicio fácil para arrancar, poca teoría, escalones resueltos de dificultad creciente y prácticas que se califican solas.', color: '#7c3aed', icon: 'spline', modules: ECUACIONES_DIFERENCIALES_MODULES },
  { id: 'senales-sistemas', name: 'Señales y Sistemas', shortName: 'Señales y sistemas', tagline: 'Señales, sistemas LTI, convolución, Laplace, Fourier, muestreo, Transformada Z y el puente al modelado de Ogata.', color: '#4f46e5', icon: 'waves', modules: SENALES_SISTEMAS_MODULES },
  { id: 'control-1', name: 'Control 1 — Sistemas de control desde cero', shortName: 'Control 1', tagline: 'Laplace, funciones de transferencia, respuesta temporal, estabilidad, PID y diseño, con cada fórmula demostrada.', color: '#1d4ed8', icon: 'sliders', modules: CONTROL_1_MODULES },
  { id: 'fisica-em', name: 'Física: Electricidad y Magnetismo para Circuitos', shortName: 'Física E&M', tagline: 'Siguiendo a Serway & Jewett: campo eléctrico, Gauss, potencial, capacitancia, circuitos CD, magnetismo, inducción, corriente alterna y ondas.', color: '#0f766e', icon: 'magnet', modules: FISICA_EM_MODULES },
  { id: 'circuitos-i', name: 'Circuitos Eléctricos I (DC)', shortName: 'Circuitos I', tagline: 'Siguiendo a Alexander y Sadiku: magnitudes, Ohm y Kirchhoff, divisores, nodos y mallas, superposición, Thévenin/Norton y máxima potencia, con prácticas que se califican solas.', color: '#0f766e', icon: 'circuit-board', modules: CIRCUITOS_I_MODULES },
  { id: 'circuitos-ii', name: 'Circuitos Eléctricos II (AC y Potencia)', shortName: 'Circuitos II', tagline: 'Senoides, fasores, impedancias AC, potencia P/Q/S, trifásica, resonancia y filtros pasivos.', color: '#0284c7', icon: 'zap', modules: CIRCUITOS_II_MODULES },
  { id: 'electronica-i', name: 'Electrónica I: Transitorios, Op-Amps y Semiconductores', shortName: 'Electrónica I', tagline: 'Op-Amp ideal, capacitores, inductores, RC/RL/RLC, diodos, BJT y MOSFET.', color: '#0f766e', icon: 'cpu', modules: ELECTRONICA_I_MODULES },
  { id: 'control-2', name: 'Control 2 — Control Digital y Moderno', shortName: 'Control 2', tagline: 'Muestreo ZOH, plano z, Jury, PID digital, espacio de estados, LQR y Filtro de Kalman.', color: '#4338ca', icon: 'gauge', modules: CONTROL_2_MODULES },
  { id: 'electronica-potencia', name: 'Electrónica de Potencia y Conversión', shortName: 'Potencia', tagline: 'Interruptores de potencia (MOSFET/IGBT/SiC), rectificadores, convertidores DC-DC (Buck, Boost, Buck-Boost), PWM e inversores.', color: '#b45309', icon: 'power', modules: ELECTRONICA_POTENCIA_MODULES },
];

export const findTrack = (trackId: string): Track | undefined => TRACKS.find(t => t.id === trackId);

