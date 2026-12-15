#!/bin/bash
# generar-reparto-api.sh: rearma web/public/starters/reparto-api.zip (punto de partida de Spring Microservices)
# a partir de los capítulos 0 a 12 del curso de Spring Boot, y comprueba que compila con JDK 25 (56 clases).
# Requisitos: JDK 25 en $JDK25 (o /opt/jdk25) y salida a start.spring.io y Maven Central (o su espejo).
set -e; cd "$(dirname "$0")/../.."; raiz=$PWD; t=$(mktemp -d)
curl -s https://start.spring.io/starter.zip -d type=gradle-project-kotlin -d language=java -d bootVersion=4.2.0 \
  -d groupId=co.reparto -d artifactId=reparto-api -d name=reparto-api -d packageName=co.reparto.api \
  -d javaVersion=25 -d dependencies=web -o $t/inicial.zip
unzip -q $t/inicial.zip -d $t/reparto-api
python3 tools/starters/armar.py spring-boot 0 12 $t/reparto-api > /dev/null
# Fuera del proyecto: ejemplos de otras carpetas que el capítulo 0 y el 9 crean al lado (no los usa Microservices)
rm -rf $t/reparto-api/{Hola.java,Mesero.java,servicio-zonas,www,HELP.md}
(cd $t/reparto-api && chmod +x gradlew && JAVA_HOME=${JDK25:-/opt/jdk25} ./gradlew bootJar -q 2>&1 | grep -v "Picked up" || true)
n=$(unzip -l $t/reparto-api/build/libs/reparto-api-0.0.1-SNAPSHOT.jar 'BOOT-INF/classes/co/reparto/api/*' | grep -c '\.class$')
[ "$n" = 56 ] || { echo "Se esperaban 56 clases y hay $n"; exit 1; }
rm -rf $t/reparto-api/{build,.gradle}; rm -f web/public/starters/reparto-api.zip
(cd $t && zip -qr "$raiz/web/public/starters/reparto-api.zip" reparto-api)
echo "listo: web/public/starters/reparto-api.zip ($n clases compiladas)"
