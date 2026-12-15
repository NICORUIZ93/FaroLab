#!/bin/bash
# generar-clean-code-nucleo.sh: puntos de partida de Clean Code para los capítulos 11 y 12.
#  - clean-code-dominio-cap10.zip: la carpeta `dominio` del capítulo 10 (siete clases y Main.java).
#  - clean-code-nucleo-cap11.zip: `reparto-nucleo` del capítulo 11 (dominio del 10 + aplicación y adaptadores del 11,
#    con el wrapper de Gradle), comprobado con ./gradlew build.
set -e; cd "$(dirname "$0")/../.."; raiz=$PWD; t=$(mktemp -d)
python3 tools/starters/armar.py clean-code 10 10 $t/dominio > /dev/null
(cd $t/dominio && JAVA_HOME=${JDK25:-/opt/jdk25} $JAVA_HOME/bin/javac -d /tmp/cc10 Main.java co/reparto/pedidos/domain/*.java 2>&1 | grep -v Picked || true)
[ -s /tmp/inicializr-cc.zip ] || { echo "falta /tmp/inicializr-cc.zip (generar-clean-code.sh lo descarga)"; exit 1; }
python3 tools/starters/armar.py clean-code 11 11 $t/reparto-nucleo > /dev/null
mkdir -p $t/reparto-nucleo/src/main/java/co/reparto/pedidos && cp -r $t/dominio/co/reparto/pedidos/domain $t/reparto-nucleo/src/main/java/co/reparto/pedidos/
unzip -q /tmp/inicializr-cc.zip 'gradlew' 'gradlew.bat' 'gradle/*' -d $t/reparto-nucleo
(cd $t/reparto-nucleo && chmod +x gradlew && JAVA_HOME=${JDK25:-/opt/jdk25} ./gradlew build -q 2>&1 | grep -v "Picked up" || true)
[ -d $t/reparto-nucleo/build/classes ] || { echo "NO COMPILA reparto-nucleo"; exit 1; }
rm -rf $t/reparto-nucleo/{build,.gradle}; cd web/public/starters && rm -f clean-code-dominio-cap10.zip clean-code-nucleo-cap11.zip
(cd $t && zip -qr "$raiz/web/public/starters/clean-code-dominio-cap10.zip" dominio && zip -qr "$raiz/web/public/starters/clean-code-nucleo-cap11.zip" reparto-nucleo)
echo "listo: clean-code-dominio-cap10.zip y clean-code-nucleo-cap11.zip"; rm -rf $t
