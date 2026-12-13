import { CourseModule, createModule } from '../course-module.model';

const m = createModule;
const COLOR = '#e65b3d';

export const FAROLOGISTICA_360_MODULES: CourseModule[] = [
  m(0, 'Producto, operación y alcance', 'Producto y alcance', 'Fundamentos', '2 h', COLOR,
    'Define el problema de última milla, quién usa el sistema y qué significa completar una entrega sin exponer datos personales.',
    [
      'Personas usuarias y límites de acceso',
      'Ciclo de vida de un pedido',
      'Alcance y criterios de aceptación',
    ], [], [], ['Diseño de producto', 'Privacidad'],
    'Mapa de actores, flujo de pedido y criterios de aceptación para la primera versión.'),
  m(1, 'Dominio y contrato de la API', 'Dominio y API', 'Fundamentos', '3 h', COLOR,
    'Modela pedidos y entregas, define transiciones válidas y acuerda un contrato HTTP que permita construir clientes independientes.',
    [
      'Modelo de dominio y propiedad de datos',
      'Estados, idempotencia y auditoría',
      'Contrato REST para los clientes',
    ], [], [], ['REST', 'Idempotencia', 'Modelado de dominio'],
    'Contrato API y modelo de dominio revisables antes de implementar los clientes.'),
  m(2, 'Backend seguro con Spring Boot y PostgreSQL', 'Backend seguro', 'Aplicación', '5 h', COLOR,
    'Implementa el flujo del pedido con persistencia transaccional, autenticación estándar y autorización por propiedad del recurso.',
    [
      'Límites de servicio y persistencia',
      'Inicio de sesión con OIDC',
      'Autorización por recurso y comunicación segura',
    ], [], [], ['Spring Boot', 'PostgreSQL', 'Keycloak', 'OIDC', 'mTLS'],
    'API protegida con pruebas de acceso dueño/no dueño y persistencia local.'),
  m(3, 'Portal de operaciones con Angular', 'Portal Angular', 'Aplicación', '4 h', COLOR,
    'Construye el tablero de despacho para buscar pedidos, asignar conductores y consultar el historial con estados accesibles.',
    [
      'Tablero de despacho y búsqueda',
      'Estados de carga, error y vacío',
      'Accesibilidad y diseño responsive',
    ], [], [], ['Angular', 'TypeScript', 'HTTP'],
    'Portal de operaciones usable en móvil y escritorio, conectado al contrato de la API.'),
  m(4, 'Aplicación Flutter para conductores y modo offline', 'App Flutter', 'Integración', '5 h', COLOR,
    'Crea el recorrido de entrega en campo: consultar asignaciones, registrar cambios sin conexión y sincronizarlos sin duplicados.',
    [
      'Flujo de entrega en el móvil',
      'Cambios offline y sincronización idempotente',
      'Ubicación y evidencia con permiso explícito',
    ], [], [], ['Flutter', 'Dart', 'Almacenamiento local'],
    'Flujo de conductor que conserva cambios pendientes y comunica claramente su sincronización.'),
  m(5, 'Evidencias y procesamiento con S3, SQS y Floci', 'Evidencias y Floci', 'Integración', '4 h', COLOR,
    'Integra carga de evidencia y procesamiento asíncrono primero en local con Floci; limita los mensajes y hace seguros los reintentos.',
    [
      'Carga autorizada de evidencia en S3',
      'Mensajes mínimos en SQS',
      'Worker idempotente, reintentos y cola de fallos',
    ], [], [], ['Floci', 'S3', 'SQS', 'Docker Compose'],
    'Flujo local verificable de evidencia, mensaje, worker y cola de fallos.',
    ['aws']),
  m(6, 'Integración, pruebas y CI/CD', 'Integración y CI', 'Integración', '4 h', COLOR,
    'Conecta los componentes y prepara una entrega repetible con pruebas de contrato, integración y salud antes de publicar artefactos.',
    [
      'Pruebas de contrato e integración',
      'Pipeline CI/CD reproducible',
      'Verificación de salud y recuperación',
    ], [], [], ['GitHub Actions', 'Docker Compose', 'Pruebas de aceptación', 'Floci'],
    'Pipeline que valida los servicios y clientes sin credenciales de producción.'),
  m(7, 'Operación y entrega responsable', 'Operación y cierre', 'Experto', '4 h', COLOR,
    'Cierra el producto en local con observabilidad y recuperación; documenta una opción AWS separada, con costos y despliegue sujetos a aprobación.',
    [
      'Arquitectura local con Floci',
      'Logs, métricas y recuperación',
      'AWS opcional con presupuesto y reversión',
    ], [], [], ['Observabilidad', 'Runbook', 'AWS opcional'],
    'Capstone local reproducible, runbook, estimación de costos y plan de despliegue opcional sin ejecutarlo.',
    ['aws']),
];
