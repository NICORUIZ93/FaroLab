# Estándar de contenido de FaroLab

Este es el estándar vigente para crear y revisar lecciones. Si una guía antigua o una instrucción específica
se contradice con este documento, prevalece este estándar. El plan activo del repositorio está en
[PLAN.md](PLAN.md).

## Formato objetivo

Todo tema nuevo o reescrito usa estas tres secciones, en este orden, dentro de
`web/public/content/<curso>/modulo-N.md`:

```markdown
### Tema N: Nombre oficial · Nivel · minutos min

#### Explicación
#### Ejemplos
#### Comprueba que funciona
```

- **Explicación:** desarrolla la idea con precisión y lenguaje claro. Define los términos técnicos al
  presentarlos y explica para qué sirven. Mantén los párrafos breves y evita contenido de relleno.
- **Ejemplos:** enseña el código o procedimiento completo, en pasos que aumentan gradualmente. En cursos de
  programación incluye la animación requerida por el validador; en matemáticas puede usar pasos, prácticas,
  tablas o diagramas; en cursos de proyecto puede usar diagramas Mermaid o animaciones. Muestra resultados
  ejecutados y comprobados, o aclara honestamente lo que no se pudo ejecutar.
- **Comprueba que funciona:** indica de dos a cuatro acciones concretas, qué resultado observar y cómo corregir
  el fallo más probable. Es una verificación guiada, no un cuestionario ni una lista de ejercicios.

## Metodología visual y aprendizaje consciente (toda la migración)

Todo capítulo nuevo o migrado aplica la metodología validada en `FaroLogística 360` para evitar el aprendizaje por copia y pega:

1. **Evidencia visual real al inicio de `Ejemplos`:** muestra primero qué logrará el estudiante con una captura real (interfaz, reporte HTML de pruebas, terminal verificada o CI en verde) guardada en `web/public/content/<curso>/figures/` y enlazada con `./figures/<archivo>.png`.
2. **Código Vivo con *Error típico → Solución consciente*:** el paso 1 de cada animación `animacion` muestra el fallo real que ocurre al implementar sin entender (o al omitir una validación/seguridad), y los pasos siguientes muestran la pieza exacta que lo corrige y su salida comprobada.
3. **Sin repetir (decisión del 2026-12-24):** cada idea se dice una sola vez. No se usan tablas «Entiende cada pieza» ni frases de relleno («Más ejemplos, de a un escalón»), y `Comprueba que funciona` no repite los pasos de los ejemplos: solo trae algo nuevo y el *Rompe y comprueba*.
   **Ejercicios de escribir (`texto:`):** solo para un nombre o un comando, nunca para una frase; con todas las formas que funcionan de verdad. Si la respuesta es una idea, usa `opciones:`.
4. **Código extenso como *Red de seguridad*:** todo archivo completo de ≥ 45 líneas va dentro de `<details><summary>Red de seguridad: comparar con el archivo completo — …</summary>…</details>` para que el estudiante razone y compare, sin muros de código estático.
5. **Verificación activa (*Rompe y comprueba · 2 min*):** al cierre de `Comprueba que funciona`, un experimento guiado donde el alumno predice qué fallará, provoca un cambio controlado de 1 línea, observa el error real y restaura el estado.
6. **Diagramas Mermaid a color:** usa paleta semántica limpia (`%%{init: {'theme': 'base', ...}}%%`) y valida todos los diagramas con el parser real de Mermaid antes de publicar.
7. **Prueba en caliente obligatoria (no solo tests unitarios):** las pruebas unitarias (`./gradlew test`, `MockMvc`, `InProcessServerBuilder`) validan regresión en CI, pero **NO sustituyen la prueba en caliente**. Todo módulo con servidor o aplicación ejecutable DEBE incluir un tema o paso donde el alumno arranca el proceso real (`./gradlew bootRun`, `ng serve`, `flutter run`, etc.) y lo prueba en vivo desde otra terminal o navegador (`curl`, `curl -N`, página HTML/WS, `grpcurl`, etc.) viendo la respuesta real en pantalla — y el autor debe ejecutar ese flujo en vivo antes de publicar.
8. **Un capítulo por tecnología principal:** nunca comprimir 2 o más tecnologías independientes (por ejemplo gRPC + SOAP + Ollama, o WebSockets + SSE) en un único módulo resumido. Cada tecnología se enseña en su propio capítulo completo y a profundidad.
9. **Código comentado con intención y contratos documentados:** ningún bloque de código didáctico (Java, Kotlin DSL, YAML, TypeScript, Dart, SQL, Dockerfile) se entrega sin explicación interna. Incluye comentarios breves que expliquen el *porqué* de cada anotación, puerto, bean, consulta o regla no obvia, además de JavaDoc/JSDoc en contratos públicos, para evitar que el estudiante transcriba sin comprender.
10. **Herramientas corporativas reales del stack:** cada curso debe cubrir también las herramientas estándar que exigen los equipos empresariales (en Java/Spring: OpenAPI/Swagger, Lombok con criterio, MapStruct, Spotless/Checkstyle/SonarQube; en Frontend: ESLint/Prettier, generación de clientes OpenAPI, Storybook; en DevOps: Trivy, Hadolint, Helm, ArgoCD).

El contenido debe poder entenderse dentro de la página y funcionar sin conexión. Los enlaces externos se reservan
para una línea `**Para ir más allá:**`. No agregues ejercicios, preguntas o retos como secciones independientes.

## Autonomía de cada curso y de cada capítulo

Un estudiante puede abrir **cualquier curso** sin haber hecho otro, y empezar en una carpeta vacía.

1. **Ningún curso depende de otro.** El capítulo 0 de cada curso instala todo lo necesario y crea desde cero
   los proyectos, imágenes y datos que el curso usa. Se puede **mencionar** otro curso para profundizar
   («si quieres saber más, mira el curso de Docker»), pero nunca exigir lo que se hizo allá: carpetas,
   proyectos, imágenes ni instalaciones «como en el capítulo N de otro curso». El validador lo rechaza; los
   casos aún pendientes están en [`autonomia-pendientes.txt`](autonomia-pendientes.txt).
2. **Dentro de un curso, el orden puede ser lineal**, pero cada capítulo que usa trabajo de uno anterior abre
   con un bloque **`**Punto de partida:**`** que dice exactamente qué necesita y cómo tenerlo desde cero:
   - proyectos pequeños (Docker, Kubernetes, Linux, SQL): los archivos completos en la propia lección;
   - proyectos grandes (Spring Boot, Angular, Microservices, Flutter, iOS): el proyecto del final del
     capítulo anterior para descargar, generado a partir del estado ya verificado, más un resumen en la página.
3. **Verificación en frío:** cada capítulo se ejecuta partiendo de una carpeta vacía antes de publicarse. La
   auditoría de todo el catálogo se obtiene con `python3 tools/auditoria/autonomia.py --md informe.md`.

## Calidad técnica y didáctica

- Cubre cada concepto anunciado en el título y el temario, con ejemplos que correspondan a su tecnología.
- Da contexto suficiente para crear y ejecutar los ejemplos desde cero: archivos, versiones, dependencias,
  configuración y comandos cuando sean necesarios.
- No inventes APIs, mensajes, salidas ni resultados. Verifica lo que sea ejecutable y distingue lo observado de
  lo que solo se describe.
- Usa diagramas y animaciones cuando expliquen un mecanismo. Deben ser legibles, accesibles y respetar la
  preferencia de reducir movimiento; consulta [VISUAL_DIAGRAM_GUIDE.md](VISUAL_DIAGRAM_GUIDE.md).
- No incluyas credenciales, secretos, direcciones privadas reales ni rutas locales del equipo.
- Respeta el nivel, el orden y los títulos del curso. No modifiques otros módulos fuera del alcance asignado.

## Formatos anteriores

El validador ya no reconoce el formato anterior de seis temas. El capítulo de variables separables de Ecuaciones
Diferenciales se migró al formato vigente y se retiró esa compatibilidad. [FORMATO_CAPITULO.md](FORMATO_CAPITULO.md)
conserva la estructura anterior solo como referencia histórica. Otros capítulos con estructuras no cubiertas por el
validador permanecen intactos; no se convierten en lote.

Las guías de curso y las instrucciones específicas de [METODO_CURSOS.md](METODO_CURSOS.md) pueden añadir
contexto, pero no crear un estándar global distinto. Las versiones anteriores se conservan en
[historico/](historico/).

## Flujo de verificación

Después de editar contenido, desde `web/`:

```bash
npm run validate:content
npm test -- --watch=false
npm run build
```

Ejecuta también `npm run e2e` cuando el cambio afecte navegación, interacción o renderizado. Comprueba que los
temas y títulos sigan alineados con el track y `web/public/content/topic-index.json`. Reporta los comandos
ejecutados y cualquier limitación de verificación. No hagas commit ni push si no te lo solicitaron.
