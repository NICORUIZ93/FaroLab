# Proyectos de partida

Regla de autonomía (`docs/ESTANDAR.md`): ningún curso depende de otro. Cuando un curso parte de un proyecto
grande, lo recibe completo como descargable en `web/public/starters/`, generado a partir del estado verificado.

- `armar.py <curso> <desde> <hasta> <carpeta>`: aplica en orden los archivos completos de esos capítulos
  (gana la última versión) y quita los que la lección manda borrar («Borra `X.java`»).
- `generar-spring-boot.sh <hasta> <zip> [clases]`: arma `reparto-api` con los capítulos 0..<hasta> de Spring Boot, lo compila con JDK 25 y lo deja como `reparto-api-capN.zip` (el «Punto de partida» del capítulo N+1). Con N ≥ 9 incluye `servicio-zonas` al lado.
- `generar-clean-code.sh <hasta>` y `generar-clean-code-nucleo.sh`: puntos de partida de Clean Code (capítulos 10 a 17); el primero repite el «copia y mueve» de los capítulos 12 y 16.
- `generar-reparto-api.sh`: arma `reparto-api.zip` (Spring Boot, capítulos 0–12) para Spring Microservices y
  comprueba que compila con JDK 25 y que el `.jar` tiene las 56 clases que muestra el capítulo 0 del curso.
- `armar.py` omite los bloques que la lección muestra como demostración de un error (marcados con ✘ o «intencional», o seguidos de una salida que falla) y acepta `--excluir cap:ruta,…`.
