# Verificador de capítulos de Angular

Ejecuta de verdad cada ejemplo de un capítulo (`web/public/content/angular/modulo-N.md`) en un proyecto
limpio de Angular 22 y compara con lo que muestra la lección.

- `fresh.sh <dir>`: crea `~/labs/angular/<dir>` a partir de `~/labs/angular/pristine` (salida de `ng new`).
- `verif.py <modulo.md> <proyecto>`: aplica los archivos de cada ejemplo, ejecuta los `ng g c` de la lección,
  compila (`CONF=production` para que `@defer` cargue aparte), sirve `dist/` en el puerto 4301 y compara
  cada bloque `resultado` (con clics, texto, tiempos, red lenta y desconexión que describe la lección)
  y los códigos `NGxxxx`/`TSxxxx` de cada bloque `salida`.
- `verifjs.py <modulo.md> <carpeta>`: lo mismo para capítulos de JavaScript/TypeScript con `node` y `tsc`.
- `rompe.py`: aplica un tema hasta un ejemplo, cambia un texto, compila y muestra errores y la página
  (sirve para comprobar cada «Rompe y comprueba» antes de escribirlo).
- `v4.py <modulo.md> <datos.json>`: inserta las tablas «Entiende cada pieza» y los pasos «Rompe y comprueba».
- `ship2.sh <N> "<mensaje>"`: verifica el capítulo de nuevo, valida y sube a `main`.

Requisitos: Node 22, `npx @angular/cli@22.3.1 new pristine --defaults --skip-git` en `~/labs/angular/`,
y `npx playwright install chromium` dentro de `web/`.

Capítulos con servidor de práctica (M16 en adelante): el verificador escribe `api/servidor.mjs`, lo enciende,
lo reinicia cuando la lección dice «Reinicia el servidor» y lo apaga para los resultados «con el servidor apagado».

- `vtest.py <modulo.md> <proyecto>`: capítulos de pruebas unitarias; corre el `ng test` de cada bloque salida y compara nombres y cuentas.
- `pwtest.py <modulo.md> <proyecto>`: capítulos E2E; compila, sirve en 4200 y corre cada `npx playwright test` de los bloques salida.

Capítulos SSR (M29): `fresh-ssr.sh <dir>` parte de `~/labs/angular/ssrbase` (proyecto con `ng add @angular/ssr` hecho);
el verificador construye y enciende `dist/<app>/server/server.mjs` en el 4301 en vez del servidor estático.
- `ntest.py <modulo.md> <proyecto-expo>`: capítulo de Angular Native; aplica src/app y corre los vitest/typecheck de cada salida (proyecto de `create-expo-app --template @ng-native/template`).
