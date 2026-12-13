# Instrucciones para agentes de contenido y migración

Aplica el [estándar vigente](ESTANDAR.md) y usa `FaroLogística 360` (`web/public/content/farologistica-360/` + `web/src/app/animations/codigo-vivo/farologistica.ts`) como referencia obligatoria de calidad para toda la migración. Las guías anteriores se conservan en [historial](historico/README.md) y no son instrucciones actuales.

## Flujo obligatorio por módulo migrado

1. Revisa `git status` y no sobrescribas cambios existentes.
2. Lee `docs/ESTANDAR.md`, `docs/PLAN.md` y [cómo se hace cada curso](COMO_SE_HACE_CADA_CURSO.md).
3. Ejecuta de verdad el código, pruebas o flujo del módulo antes de redactar; nunca inventes salidas ni capturas.
4. Aplica los 6 elementos de la metodología consciente en cada módulo migrado:
   - **Evidencia visual real** al inicio de `#### Ejemplos` (`./figures/<nombre>.png`, inspeccionada visualmente).
   - **Código Vivo (`animacion`)** con paso 1 *Error típico* → pasos siguientes *Solución consciente*, registrado en `animation-names.ts`, `animations.ts` y `codigo-vivo-model.spec.ts`.
   - **Tabla *Entiende cada pieza antes de programar*** (`Pieza | Por qué existe | Qué se rompe si la quitas`).
   - **Código largo (≥ 45 líneas)** dentro de `<details><summary>Red de seguridad: comparar con el archivo completo — …</summary>…</details>`.
   - **Diagramas Mermaid a color** validados con el parser real de Mermaid 11.
   - **Reto *Rompe y comprueba (2 min)*** al cierre de `#### Comprueba que funciona`.
5. Valida antes de entregar: `npm --prefix web run validate:content` (`0 errores, 0 advertencias`), `npm --prefix web test -- --watch=false` y `npm --prefix web run build`.
6. No hagas commit ni push sin autorización de quien coordina.

## Siguientes frentes de migración activos

- **Prioridad 1:** `spring-microservices` (módulos 7–11 y 13–15).
- **Prioridad 2:** `flutter` (módulos 0–19).
- **Prioridad 3:** `node-microservices` (0–15), re-verificación de `spring-boot` (M3–M18) y resto de cursos en `docs/PLAN.md`.
