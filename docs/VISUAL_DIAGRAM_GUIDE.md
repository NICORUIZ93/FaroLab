# Guía visual y de diagramas para cursos

Esta guía define **qué visuales usar, cuándo y con qué estándar** en todos los cursos de FaroLab (alineada con [ESTANDAR.md](ESTANDAR.md)). Un visual solo se incluye si explica un mecanismo concreto; si no aporta comprensión, se elimina.

## Principios obligatorios

- **Propósito claro:** cada visual responde «¿qué debe entender el estudiante?».
- **Cero decoración:** sin sombras, gradientes gratuitos ni ruido visual.
- **Densidad baja:** 4–6 elementos clave por diagrama; dividir si hay más carga.
- **Un acento semántico:** resaltar solo el concepto crítico (riesgo, cambio, flujo principal, cuello de botella).
- **Legible en claro y oscuro:** fondo transparente o tarjetas con contraste AA, texto legible y bordes suaves.
- **Lectura guiada en prosa:** antes o después del visual, indicar en 1–2 líneas qué mirar y qué conclusión sacar.
- **Estático primero:** el contenido se entiende sin animación; la animación solo refuerza transiciones o causa-efecto.

## Los 3 tipos visuales aprobados

| Tipo | Formato | Cuándo usarlo | Cuándo evitarlo |
|---|---|---|---|
| **1. Diagrama / Gráfica SVG editorial** | `web/public/content/figures/<curso>/<slug>.svg` | Arquitectura, capas, flujos de red, modelos mentales, curvas matemáticas, circuitos, diagramas de bloques | Cuando una tabla de 3 filas explica mejor lo mismo |
| **2. Animación `codigo-vivo`** | ` ```animacion ` (2–3 pasos: *Error típico → Corrección → Salida real*) | Código ejecutable donde el antes/después demuestra por qué falla y cómo se corrige | Animaciones de 1 paso trivial que solo repiten 2 líneas sin mostrar causalidad |
| **3. Captura real PNG** | `./figures/<archivo>.png` | Interfaces reales (Angular, React, Flutter, iOS), reportes HTML o trazas de herramientas | Para diagramas conceptuales (usar SVG editorial) |

> **Sobre Mermaid:** no se añaden nuevos bloques ` ```mermaid ``` `. Los existentes se sustituyen progresivamente por SVG editoriales autocontenidos.

## Checklist de revisión visual

- [ ] Responde a una pregunta o conclusión concreta.
- [ ] Usa uno de los 3 tipos aprobados (SVG editorial, `codigo-vivo` de 2–3 pasos o captura PNG real).
- [ ] Tiene 4–6 elementos clave con etiquetas concretas y legibles en tema claro y oscuro.
- [ ] Cuenta con 1–2 líneas de lectura guiada en el texto del tema.
- [ ] No duplica párrafos ni introduce afirmaciones no verificadas.
