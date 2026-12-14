# Instrucciones para agentes de contenido y migración

Aplica el [estándar vigente](ESTANDAR.md), lee primero el [contexto maestro de continuidad](ESTADO_Y_CONTEXTO_IA.md) y usa `FaroLogística 360` (`web/public/content/farologistica-360/` + `web/src/app/animations/codigo-vivo/farologistica.ts`) y `Flutter` (`web/public/content/flutter/`) como referencias obligatorias de calidad para toda la migración. Las guías anteriores se conservan en [historial](historico/README.md) y no son instrucciones actuales.

## Flujo obligatorio por módulo migrado

1. Revisa `git status` y no sobrescribas cambios existentes.
2. Lee `docs/ESTADO_Y_CONTEXTO_IA.md`, `docs/ESTANDAR.md`, `docs/PLAN.md` y [cómo se hace cada curso](COMO_SE_HACE_CADA_CURSO.md).
3. Ejecuta de verdad el código, pruebas o flujo del módulo **en caliente** (`bootRun`, `flutter run`, `ng serve`, `curl`, etc., Regla 7) antes de redactar; nunca inventes salidas ni capturas.
4. Aplica las 10 reglas de `ESTANDAR.md` en cada módulo migrado:
   - **Evidencia visual real** al inicio de `#### Ejemplos` (`./figures/<nombre>.png`, inspeccionada visualmente).
   - **Código Vivo (`animacion`)** con paso 1 *Error típico* → pasos siguientes *Solución consciente*, registrado en `animation-names.ts`, `animations.ts` y `codigo-vivo-model.spec.ts`.
   - **Tabla *Entiende cada pieza antes de programar*** (`Pieza | Por qué existe | Qué se rompe si la quitas`).
   - **Código largo (≥ 45 líneas)** dentro de `<details><summary>Red de seguridad: comparar con el archivo completo — …</summary>…</details>`.
   - **100 % código comentado con intención** explicando el *porqué* de cada pieza y **herramientas corporativas reales** del stack (Reglas 9 y 10).
   - **Diagramas Mermaid a color** validados con el parser real de Mermaid 11 (etiquetas entre comillas dobles).
   - **Reto *Rompe y comprueba (2 min)*** + prueba en caliente dentro de `#### Comprueba que funciona`.
5. Valida antes de entregar: `npm --prefix web run sync:indices`, `npm --prefix web run validate:content` (`0 errores, 0 advertencias`), `npm --prefix web test -- --watch=false`, `npm --prefix web run build` y Playwright desktop cuando toques contenido/render.
6. No hagas commit ni push sin autorización de quien coordina.

## Siguientes frentes de migración activos

- **Prioridad 1:** nivelar `clean-code` (M0–M18) y `angular` (M0–M34) con comentarios al 100 % (Regla 9), capturas reales (Regla 1) y herramientas corporativas (Regla 10).
- **Prioridad 2:** capturas reales y re-verificación en caliente de `java`, `spring-boot` (M3–M18) y `spring-microservices`.
- **Prioridad 3:** migrar a v4 `docker`, `sql`, `kubernetes`, `linux`, `cloud`, `ciberseguridad`, `ios` y el bloque de ingeniería/matemáticas en `docs/PLAN.md`.
