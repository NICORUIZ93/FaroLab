# Formato histórico de capítulos

El estándar vigente está en [`ESTANDAR.md`](ESTANDAR.md). Este documento conserva la estructura anterior de seis
temas como referencia para capítulos históricos. El validador ya no reconoce ese formato; usa el formato vigente
de tres secciones para todo contenido nuevo o migrado.

## Formato heredado de seis temas

Los capítulos existentes de este formato tienen seis temas, en este orden:

1. **Antes necesitas** — las reglas que usa el capítulo (tabla numerada R1, R2…) y prácticas de diagnóstico.
   Si algo no se ha enseñado antes, se enseña aquí o el tema se mueve a un capítulo posterior. No se supone nada.
2. **Explicación** — video elegido con [los criterios de selección](REFERENCIAS.md#videos-criterios-de-seleccion), definición y método citando el libro
   (enlace `libro:<id>#<página>`), un ejemplo en bloque ```pasos y, si aporta, una **animación**.
3. **Subir de nivel** — 4–6 bloques ```pasos; cada nivel agrega una sola cosa («Lo nuevo»).
4. **Tu práctica** — bloques ```practica calificados, con solución en campos `paso:`.
5. **¿Qué método es?** — prácticas de tipo `mezcla`.
6. **Del libro** — problemas del libro por número y página, y la página de respuestas.

## Reglas de los pasos

- Cada paso hace **una sola operación** y dice qué regla usa.
- Nada de «despejar e integrar», «elevar y simplificar» o «separar y renombrar» en un mismo paso.
- Toda respuesta se verifica con SymPy (o ejecutando el código) antes de publicar.

## Animaciones

Van donde algo **cambia en el tiempo o se mueve** y verlo ayuda más que leerlo: campos de direcciones,
gráficas que se trazan, circuitos que cargan, fasores que giran, respuestas al escalón.

- Se insertan con ```animacion y un nombre registrado en `src/app/animations/animation-names.ts`.
- La lógica va separada de la presentación (`*-model.ts` o `*-simulation.ts`), con pruebas.
- Controles con teclado y etiquetas accesibles; respetan «reducir movimiento».
- Si una animación simplifica la física, lo dice en pantalla.

## Revisión automática

`npm run validate:content` no valida el formato histórico de seis temas. Revisa los capítulos que usan el formato
vigente de tres secciones mediante `web/scripts/quality-rules.mjs`; las reglas exactas dependen de si el curso es de
programación o matemáticas.

## Cursos de programación: así se hacen (modelo: Angular, capítulo 0)

Aprobado por Nicolás el 8 dic 2026 («así se deben hacer las cosas»):

1. **Ver y tocar primero, instalar al final.** El capítulo arranca con algo funcionando dentro de la página.
2. **«Código vivo»** (`src/app/animations/codigo-vivo/`): archivo a la izquierda con la línea que cambió
   resaltada, la página a la derecha, un paso a la vez. Los pasos «Tu turno» dejan escribir y la página
   cambia al instante. Cada nivel de «Subir de nivel» es, de preferencia, un código vivo.
3. **Casi sin texto:** una o dos frases por idea, junto a su animación. Sin tablas de reglas.
4. **El error real:** el error más común se muestra tal cual sale (código y mensaje) y cómo se arregla.
5. **Todo probado de verdad** con la versión actual (por ejemplo, `ng new` y `ng build` con Angular 22):
   nombres de archivos, comandos, mensajes y salidas se copian de lo que dio la herramienta.
6. **Se muestra publicado** en la página real, no en un borrador aparte.
7. La última parte se llama «De la documentación» y enlaza la documentación oficial.

## Formato vigente: Explicación → Ejemplos → Comprueba que funciona

Cada tema tiene exactamente tres secciones `####`, en este orden: **Explicación**, **Ejemplos** y
**Comprueba que funciona**. No agregues ejercicios, preguntas ni retos como secciones independientes.

- Todo está dentro de la página: el estudiante no tiene que salir y el curso funciona sin conexión.
  No se ponen enlaces a lo que se puede explicar aquí; los externos solo van en una línea
  `**Para ir más allá:**`.
- «Comprueba que funciona» indica los pasos observables de verificación; no es un cuestionario.
- Muchos ejemplos que suben de a un escalón.
- En cursos de programación, «Ejemplos» incluye animación de código vivo y los ejemplos muestran código completo
  con su resultado.
- El validador (`web/scripts/quality-rules.mjs`, `revisarTemas`) comprueba estas tres secciones por tema.
