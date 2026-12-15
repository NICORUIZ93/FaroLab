#!/bin/bash
# generar-clean-code.sh <hasta> [-v]: arma el proyecto `reparto` de Clean Code con los capítulos 12..<hasta>, más lo que el capítulo 12 manda copiar (domain del 10; application y adapter/out del 11)
# (el 12 lo genera con start.spring.io como dice su tema 2), lo compila con JDK 25 y lo deja como
# web/public/starters/clean-code-reparto-cap<hasta>.zip (el «Punto de partida» del capítulo siguiente).
set -e; cd "$(dirname "$0")/../.."; raiz=$PWD; t=$(mktemp -d); hasta=$1; zipname=clean-code-reparto-cap$hasta.zip
[ -s /tmp/inicializr-cc.zip ] || curl -s https://start.spring.io/starter.zip -d type=gradle-project -d language=java \
  -d bootVersion=4.2.0 -d groupId=co.reparto -d artifactId=reparto -d name=reparto -d packageName=co.reparto.pedidos \
  -d javaVersion=25 -o /tmp/inicializr-cc.zip
unzip -q /tmp/inicializr-cc.zip -d $t/reparto; rm -f $t/reparto/HELP.md
# Capítulo 12, ejemplo 1: copiar domain (capítulo 10), application y adapter/out (capítulo 11) al proyecto nuevo
python3 tools/starters/armar.py clean-code 10 10 $t/d10 > /dev/null; python3 tools/starters/armar.py clean-code 11 11 $t/d11 > /dev/null
base=$t/reparto/src/main/java/co/reparto/pedidos; mkdir -p $base/adapter
cp -r $t/d10/co/reparto/pedidos/domain $base/; cp -r $t/d11/src/main/java/co/reparto/pedidos/application $base/
cp -r $t/d11/src/main/java/co/reparto/pedidos/adapter/out $base/adapter/
python3 tools/starters/armar.py clean-code 12 $(( hasta < 15 ? hasta : 15 )) $t/reparto > $t/armado.txt
if [ $hasta -ge 16 ]; then
  # Capítulo 16: los archivos de Java no cambian, cambian de carpeta (dominio → domain/, application → application/, resto → adapters/)
  r=$t/reparto; mkdir -p $r/domain/src/main/java/co/reparto/pedidos $r/application/src/main/java/co/reparto/pedidos $r/adapters
  mv $r/src/main/java/co/reparto/pedidos/domain $r/domain/src/main/java/co/reparto/pedidos/
  mv $r/src/main/java/co/reparto/pedidos/application $r/application/src/main/java/co/reparto/pedidos/
  mv $r/src $r/adapters/
  # El PedidoService y el Pedido del capítulo 16 son demostraciones de lo que rompe la arquitectura, no el estado final
  python3 tools/starters/armar.py clean-code 16 $hasta $r --excluir 16:application/src/main/java/co/reparto/pedidos/application/service/PedidoService.java,16:src/main/java/co/reparto/pedidos/domain/Pedido.java >> $t/armado.txt
fi
salida=$(cd $t/reparto && chmod +x gradlew && JAVA_HOME=${JDK25:-/opt/jdk25} ./gradlew build -x test -q 2>&1 | grep -v "Picked up" || true)
if [ -n "$1" ] && echo "$salida" | grep -qE "error:|FAILED|What went wrong"; then echo "NO COMPILA (12..$hasta)"; echo "$salida" | head -20; [ "$2" = -v ] && cat $t/armado.txt; exit 1; fi
find $t/reparto -name build -type d -prune -exec rm -rf {} +; rm -rf $t/reparto/.gradle; rm -f web/public/starters/$zipname
(cd $t && zip -qr "$raiz/web/public/starters/$zipname" reparto); echo "listo: $zipname"; rm -rf $t
