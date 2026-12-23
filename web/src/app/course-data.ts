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

export interface ServiceGroup {
  name: string;
  description: string;
  color: string;
  services: string[];
}

export { CLOUD_MODULES as COURSE_MODULES };

export const SERVICE_GROUPS: ServiceGroup[] = [
  { name: 'Identidad y seguridad', color: '#bd4b72', description: 'Gestiona acceso, secretos, cifrado y autenticación.', services: ['IAM', 'STS', 'KMS', 'Cognito', 'Secrets Manager', 'SSM', 'ACM', 'AWS Config'] },
  { name: 'Almacenamiento y bases de datos', color: '#2f6f9f', description: 'Persiste objetos, documentos, relaciones e índices.', services: ['S3', 'DynamoDB', 'DynamoDB Streams', 'RDS', 'ElastiCache', 'Neptune', 'OpenSearch', 'AWS Backup'] },
  { name: 'Mensajería y eventos', color: '#8167a9', description: 'Desacopla, enruta, programa y transmite.', services: ['SQS', 'SNS', 'EventBridge', 'Scheduler', 'EventBridge Pipes', 'Kinesis', 'Firehose', 'MSK'] },
  { name: 'Cómputo y contenedores', color: '#e85d4a', description: 'Ejecuta código, contenedores y máquinas virtuales.', services: ['Lambda', 'ECS', 'EKS', 'EC2', 'ECR', 'Auto Scaling', 'CodeBuild', 'CodeDeploy'] },
  { name: 'API y orquestación', color: '#137c8b', description: 'Expón, enruta y coordina servicios.', services: ['API Gateway v1', 'API Gateway v2', 'Step Functions', 'AppSync', 'AppConfig', 'AppConfigData', 'EventBridge Pipes'] },
  { name: 'Red y distribución', color: '#4f7a5d', description: 'Gestiona tráfico, DNS y distribución de contenido.', services: ['CloudFront', 'Route53', 'ELB v2', 'Transfer Family'] },
  { name: 'Analítica, IA y observabilidad', color: '#e9a23b', description: 'Cataloga, consulta, procesa y observa a escala.', services: ['CloudWatch', 'CloudFormation', 'Athena', 'Glue', 'Bedrock Runtime', 'Textract', 'Transcribe', 'SES', 'Pricing', 'Cost Explorer', 'CUR'] },
];

// ── Multi-cloud comparison ───────────────────────────────────────────────────

export interface CloudComparison {
  categoria: string;
  descripcion: string;
  aws: string;
  azure: string;
  gcp: string;
  modulo: number;
}

export interface AltCloudGroup {
  nombre: string;
  descripcion: string;
  color: string;
  servicios: string[];
}

export const CLOUD_COMPARISON: CloudComparison[] = [
  { categoria: 'Almacenamiento de objetos', descripcion: 'Guarda archivos, imágenes y backups sin gestionar servidores.', aws: 'S3 (puerto 4566)', azure: 'Blob Storage (puerto 4577)', gcp: 'Cloud Storage (puerto 4588)', modulo: 2 },
  { categoria: 'Colas de mensajes', descripcion: 'Desacopla productores y consumidores con entrega garantizada.', aws: 'SQS', azure: 'Service Bus Queues (AMQP 5673)', gcp: 'Pub/Sub + Cloud Tasks', modulo: 3 },
  { categoria: 'Base de datos NoSQL', descripcion: 'Clave-valor y documentos con escala automática.', aws: 'DynamoDB', azure: 'Cosmos DB', gcp: 'Firestore / Datastore', modulo: 4 },
  { categoria: 'Secretos y credenciales', descripcion: 'Almacena y rota contraseñas, API keys y certificados.', aws: 'Secrets Manager + KMS', azure: 'Key Vault (puerto 4577)', gcp: 'Secret Manager (puerto 4588)', modulo: 10 },
  { categoria: 'Cómputo serverless', descripcion: 'Ejecuta código sin aprovisionar servidores.', aws: 'Lambda (Docker real en cloud local)', azure: 'Azure Functions (HTTP + Timer)', gcp: 'Cloud Functions / Cloud Run', modulo: 5 },
  { categoria: 'API HTTP / REST', descripcion: 'Expone funciones como endpoints HTTP seguros.', aws: 'API Gateway v1 y v2', azure: 'API Management', gcp: 'Cloud Endpoints', modulo: 6 },
  { categoria: 'Notificaciones push (fan-out)', descripcion: 'Distribuye mensajes a múltiples suscriptores a la vez.', aws: 'SNS', azure: 'Event Grid', gcp: 'Pub/Sub Topics', modulo: 11 },
  { categoria: 'Bus de eventos de dominio', descripcion: 'Enruta eventos con filtros y transformaciones declarativas.', aws: 'EventBridge', azure: 'Event Hubs (AMQP 5672)', gcp: 'Eventarc', modulo: 11 },
  { categoria: 'Streaming en tiempo real', descripcion: 'Procesa flujos de datos con múltiples consumidores paralelos.', aws: 'Kinesis + MSK (Kafka real)', azure: 'Event Hubs + Kafka', gcp: 'Pub/Sub + Managed Kafka', modulo: 17 },
  { categoria: 'Observabilidad y logs', descripcion: 'Logs, métricas y alarmas de toda la arquitectura.', aws: 'CloudWatch', azure: 'Azure Monitor', gcp: 'Cloud Monitoring + Logging', modulo: 12 },
  { categoria: 'Base de datos relacional', descripcion: 'PostgreSQL/MySQL gestionado con backups automáticos.', aws: 'RDS (PostgreSQL real en cloud local)', azure: 'Azure SQL / PostgreSQL Flexible', gcp: 'Cloud SQL / AlloyDB', modulo: 13 },
  { categoria: 'Contenedores gestionados', descripcion: 'Corre contenedores con orquestación sin gestionar nodos.', aws: 'ECS / EKS (Docker real en cloud local)', azure: 'AKS / Container Apps', gcp: 'GKE Autopilot / Cloud Run', modulo: 14 },
  { categoria: 'Infraestructura como código', descripcion: 'Describe y versiona tu infraestructura en archivos de texto.', aws: 'CloudFormation', azure: 'Bicep / ARM Templates', gcp: 'Deployment Manager / Terraform', modulo: 15 },
  { categoria: 'Orquestación de flujos', descripcion: 'Coordina pasos con lógica condicional y reintentos.', aws: 'Step Functions', azure: 'Logic Apps / Durable Functions', gcp: 'Workflows', modulo: 16 },
  { categoria: 'Autenticación de usuarios', descripcion: 'Registro, login y sesiones para usuarios finales.', aws: 'Cognito (OAuth 2.0 real)', azure: 'Entra ID B2C', gcp: 'Identity Platform', modulo: 18 },
  { categoria: 'Consultas SQL analíticas', descripcion: 'SQL sobre datos en object storage sin moverlos.', aws: 'Athena (DuckDB en cloud local)', azure: 'Synapse Serverless', gcp: 'BigQuery', modulo: 19 },
  { categoria: 'ETL y catálogo de datos', descripcion: 'Descubre, transforma y prepara datos para analítica.', aws: 'Glue Catalog + Crawler', azure: 'Data Factory', gcp: 'Dataflow / Data Catalog', modulo: 19 },
  { categoria: 'IA generativa (LLMs)', descripcion: 'Accede a modelos de lenguaje grande con API REST.', aws: 'Bedrock Runtime (stub en cloud local)', azure: 'Azure OpenAI Service', gcp: 'Vertex AI / Gemini API', modulo: 20 },
  { categoria: 'OCR / Extracción de documentos', descripcion: 'Extrae texto y datos de imágenes y PDFs.', aws: 'Textract (cloud local)', azure: 'Document Intelligence', gcp: 'Document AI', modulo: 20 },
  { categoria: 'Registro de imágenes Docker', descripcion: 'Almacena y versiona imágenes de contenedor privadas.', aws: 'ECR (cloud local)', azure: 'Container Registry', gcp: 'Artifact Registry', modulo: 14 },
  { categoria: 'Caché en memoria', descripcion: 'Acelera lecturas con Redis real gestionado.', aws: 'ElastiCache (Redis real en cloud local)', azure: 'Azure Cache for Redis', gcp: 'Memorystore', modulo: 13 },
  { categoria: 'Configuración externalizada', descripcion: 'Parámetros de app sin reiniciar ni tocar código.', aws: 'SSM Parameter Store', azure: 'App Configuration local', gcp: 'Runtime Configurator', modulo: 10 },
  { categoria: 'Correo electrónico transaccional', descripcion: 'Envía y recibe correos desde tu aplicación.', aws: 'SES (cloud local)', azure: 'Communication Services', gcp: 'Gmail API (Workspace)', modulo: 11 },
  { categoria: 'DNS gestionado', descripcion: 'Gestiona registros DNS con alta disponibilidad.', aws: 'Route 53 (cloud local)', azure: 'Azure DNS', gcp: 'Cloud DNS', modulo: 14 },
];

export const AZURE_GROUPS: AltCloudGroup[] = [
  { nombre: 'Identidad y seguridad', color: '#0078d4', descripcion: 'Gestiona acceso, secretos y cumplimiento — disponible en Azure local (puerto 4577).', servicios: ['Key Vault (Secrets/Keys/Certs)', 'Entra ID / Azure AD', 'Azure RBAC', 'Azure Policy'] },
  { nombre: 'Almacenamiento y datos', color: '#00b4d8', descripcion: 'Persiste objetos, tablas, documentos y colas — disponible en Azure local.', servicios: ['Blob Storage', 'Queue Storage', 'Table Storage', 'Cosmos DB (SQL/Mongo/Cassandra/Gremlin)'] },
  { nombre: 'Mensajería y eventos', color: '#7209b7', descripcion: 'Desacopla, enruta y transmite — disponible en Azure local (AMQP: 5672/5673).', servicios: ['Service Bus (Queues + Topics)', 'Event Hubs (AMQP + Kafka + REST)'] },
  { nombre: 'Cómputo', color: '#e63946', descripcion: 'Ejecuta código sin gestionar servidores — disponible en Azure local.', servicios: ['Azure Functions (HTTP Trigger)', 'Azure Functions (Timer Trigger)', 'AKS (k3s/mocked)'] },
  { nombre: 'Configuración', color: '#2ec4b6', descripcion: 'Externaliza configuración de la app — disponible en Azure local.', servicios: ['App Configuration (con Labels)', 'Azure SQL (en progreso)'] },
];

export const GCP_GROUPS: AltCloudGroup[] = [
  { nombre: 'Almacenamiento', color: '#34a853', descripcion: 'Persiste objetos y documentos — disponible en GCP local (puerto 4588).', servicios: ['Cloud Storage (REST JSON/XML)', 'Firestore (gRPC)', 'Datastore (REST JSON)'] },
  { nombre: 'Mensajería', color: '#a142f4', descripcion: 'Desacopla y procesa eventos — disponible en GCP local.', servicios: ['Pub/Sub (gRPC)', 'Cloud Tasks (en progreso)', 'Managed Kafka (Redpanda)'] },
  { nombre: 'Identidad y secretos', color: '#4285f4', descripcion: 'Gestiona acceso y secretos — disponible en GCP local.', servicios: ['Secret Manager (gRPC)', 'IAM (REST JSON)'] },
];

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

/** Todos los cursos cuentan con logotipo SVG propio en public/brands/. */
export const TRACKS_WITHOUT_LOGO = new Set<string>(['stack-aurora', 'mongodb', 'react']);
export const trackLogo = (trackId: string): string | null => TRACKS_WITHOUT_LOGO.has(trackId) ? null : `brands/${trackId}.svg`;
