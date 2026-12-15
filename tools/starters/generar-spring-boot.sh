#!/bin/bash
# generar-spring-boot.sh <hasta> <zip> [clases]: arma reparto-api con los capítulos 0..<hasta> del curso de Spring Boot,
# comprueba que compila con JDK 25 (y, si se da, el número de clases del .jar) y lo deja en web/public/starters/<zip>.
set -e; cd "$(dirname "$0")/../.."; raiz=$PWD; t=$(mktemp -d); hasta=$1; zipname=$2
[ -s /tmp/inicializr-reparto.zip ] || curl -s https://start.spring.io/starter.zip -d type=gradle-project-kotlin \
  -d language=java -d bootVersion=4.2.0 -d groupId=co.reparto -d artifactId=reparto-api -d name=reparto-api \
  -d packageName=co.reparto.api -d javaVersion=25 -d dependencies=web -o /tmp/inicializr-reparto.zip
unzip -q /tmp/inicializr-reparto.zip -d $t/reparto-api
python3 tools/starters/armar.py spring-boot 0 $hasta $t/reparto-api > /dev/null
# Fuera del proyecto: los ejemplos sueltos del capítulo 0 sobran; servicio-zonas (capítulo 9) va AL LADO de reparto-api
rm -rf $t/reparto-api/{Hola.java,Mesero.java,www,HELP.md}
[ -d $t/reparto-api/servicio-zonas ] && mv $t/reparto-api/servicio-zonas $t/
(cd $t/reparto-api && chmod +x gradlew && JAVA_HOME=${JDK25:-/opt/jdk25} ./gradlew bootJar -q 2>&1 | grep -v "Picked up" || true)
jar=$(ls $t/reparto-api/build/libs/*.jar 2>/dev/null | grep -v plain | head -1); [ -n "$jar" ] || { echo "NO COMPILA (capítulos 0..$hasta)"; exit 1; }
n=$(unzip -l $jar 'BOOT-INF/classes/co/reparto/api/*' | grep -c '\.class$')
[ -z "$3" ] || [ "$n" = "$3" ] || { echo "Se esperaban $3 clases y hay $n"; exit 1; }
rm -rf $t/reparto-api/{build,.gradle}; mkdir -p web/public/starters; rm -f web/public/starters/$zipname
(cd $t && zip -qr "$raiz/web/public/starters/$zipname" reparto-api $( [ -d servicio-zonas ] && echo servicio-zonas ))
echo "listo: $zipname (capítulos 0–$hasta, $n clases)"; rm -rf $t
