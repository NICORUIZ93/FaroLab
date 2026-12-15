# Verificador de capítulos de Docker

Ejecuta de verdad cada ejemplo de `web/public/content/docker/modulo-N.md` en `~/labs/docker/aurora` (la carpeta
viva única del curso, que se vacía antes de cada corrida) y compara con sus bloques `salida`.

- `verif.py <modulo.md>`: escribe cada archivo declarado con una línea `` `ruta` `` antes de su bloque (ruta desde `~/labs/docker/aurora`), ejecuta los
  `bash` línea a línea (cd y variables persistentes) y compara cada `salida` sin fijarse en identificadores,
  tiempos, tamaños, IP ni fechas. `--fill` rellena las salidas que dicen `PENDIENTE`; `--refill`, todas.
  Los bloques `text` no se ejecutan (sesiones interactivas, que se graban aparte con `script`).
- `config.json`: por capítulo, un comando `antes` (p. ej. borrar una imagen para ver su descarga) y líneas a `ignorar`.
- `registrar.py <codigo-vivo/docker-mNN.ts>`: registra cada `DKNN_NOMBRE` como animación `dkNN-nombre`.
- `term.mjs <texto> <png>`: captura de terminal (líneas `$ …` como comando) con Chromium.
- `ship.sh <N> "<mensaje>"`: si el capítulo cambió desde su última verificación sin fallos (sello en `/tmp/vdock`), la repite; registra las animaciones, comprueba tipos con `tsc` (segundos, en lugar de `ng build`), sincroniza índices, valida y sube a `main`.

Requisitos: Docker Engine 29 con Compose v5; en este entorno el motor usa `mirror.gcr.io` como espejo de Docker Hub.
