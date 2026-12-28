# FaroLab

[![Código: MIT](https://img.shields.io/badge/c%C3%B3digo-MIT-blue)](LICENSE)
[![Contenido: CC BY 4.0](https://img.shields.io/badge/contenido-CC%20BY%204.0-lightgrey)](web/public/content/LICENCIA-CONTENIDO.md)

Academia en español para aprender programación de cero a experto. Es una aplicación Angular que muestra
lecciones escritas en Markdown, guarda el progreso en el navegador y trae laboratorios que se ejecutan en
tu computador, incluida una **nube local con Floci** (AWS, Azure, GCP y OCI sin cuenta ni costo).

**Estado (27 dic 2026):** 30 cursos técnicos, 466 módulos de libro y 2.031 temas indexados, organizados en 5 rutas de aprendizaje (Ingeniería en Automatización y Control, Backend Java y Microservicios Spring, Contenedores y Cloud, Apps web y móviles, y Ciberseguridad), además de los cursos de proyecto (FaroLogística 360, Stack Aurora, React, MongoDB y Pruebas de carga).

## Empezar

Necesitas Node.js 22 o superior.

```bash
cd web
npm ci
npm start            # abre http://localhost:4200
```

## Desarrollo

```bash
cd web
npm ci
npm start            # http://localhost:4200
npm test -- --watch=false
npm run e2e
```

## Estructura

| Ruta | Qué es |
|---|---|
| `web/` | aplicación Angular |
| `web/public/content/<curso>/modulo-N.md` | lecciones en Markdown |
| `web/src/app/tracks/*.track.ts` | definición de módulos por curso |
| `web/public/content/topic-index.json` | índice de temas por curso y módulo |
| `docs/ESTADO_Y_CONTEXTO_IA.md` | estado de cada curso y contexto para retomar el trabajo (lectura obligatoria para agentes) |
| `docs/INSTRUCCIONES_AGENTE.md` | flujo obligatorio para migrar un módulo |
| `docs/ESTANDAR.md` | estándar vigente para crear y revisar contenido |
| `docs/PLAN.md` | plan activo y tareas pendientes del repositorio |
| `docs/COMO_SE_HACE_CADA_CURSO.md` | flujo de trabajo y estado por curso |
| `docs/METODO_CURSOS.md` | instrucciones históricas por curso (contexto, no reglas vigentes) |
| `docs/REFERENCIAS.md` | libros, recursos, repositorios y material de referencia |
| `docs/PROJECT_FAROLOGISTICA_360.md` | arquitectura y ruta transversal del proyecto logístico en los cursos |

## Operación en Orange Pi

- [Guía operativa](infra/GUIA_ORANGE_PI_KALI.md): acceso, puertos, despliegues, parámetros, diagnóstico y recuperación.
- [Manual de infraestructura](infra/MANUAL_INFRAESTRUCTURA.md): arquitectura y responsabilidades de cada archivo.
- [Guía completa en PDF](docs/GUIA_ORANGE_PI_FAROLAB.pdf): versión consolidada para consultar o imprimir.

## Licencia

Código bajo MIT ([LICENSE](LICENSE)); contenido bajo CC BY 4.0
([LICENCIA-CONTENIDO.md](web/public/content/LICENCIA-CONTENIDO.md)).
