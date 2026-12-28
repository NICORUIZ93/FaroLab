# Módulo 4: JMeter

**Objetivo:** ejecutar pruebas de carga con JMeter, leer su informe, comprobar respuestas, encadenar pasos, probar límites de peticiones (429), usar Postman y evitar las trampas que hacen parecer correcta una prueba que falló.

**Para practicar:** la carpeta `~/labs/carga` de los capítulos anteriores, con `Tienda.java` (incluidas las rutas `/login` y `/pedidos` del capítulo 3) y `compose.yaml`. Todos los comandos se ejecutan desde ahí.

**Vienes de:** [Módulo 3: Escenarios parecidos a usuarios reales](/curso/pruebas-carga/3).

## Aprende construyendo

### Tema 1: El primer plan de JMeter · Aplicación · 30 min

#### Explicación

**Apache JMeter** hace lo mismo que k6: finge ser muchos usuarios y mide cuánto tarda el servidor. Lleva muchos años en uso y es probable que lo encuentres en el trabajo.

La prueba no se escribe en JavaScript. Es un **plan de pruebas**: un archivo `.jmx` escrito en XML, que se puede armar con una ventana o a mano.

El plan es un árbol. Arriba está el plan, dentro un **grupo de hilos** (cada hilo es un usuario) y dentro las peticiones. Cada elemento va seguido de un `hashTree` con sus hijos, aunque esté vacío.

`${__P(usuarios,1)}` significa: usa el valor que te pasen con `-Jusuarios=…` y, si no pasan nada, usa 1. Así un mismo archivo sirve para muchas pruebas.

#### Ejemplos

```animacion
pc04-plan
```

**Ejemplo 1 · JMeter dentro de Docker**

No tienes que instalar Java ni JMeter. Crea las carpetas:

```bash
cd ~/labs/carga
mkdir -p jmeter pruebas resultados
```

Guarda esto como `jmeter/Dockerfile`. Descarga JMeter de la web oficial de Apache y la línea `--checksum` comprueba que el archivo sea exactamente el esperado:

```dockerfile
# syntax=docker/dockerfile:1.7
FROM eclipse-temurin:25-jdk
ADD --checksum=sha256:f68efc17fe060f698c48a6abe2599a933927486bda2924dbe14c74895318ddde \
    https://archive.apache.org/dist/jmeter/binaries/apache-jmeter-5.6.3.tgz /tmp/jmeter.tgz
RUN tar xzf /tmp/jmeter.tgz -C /opt && rm /tmp/jmeter.tgz
ENTRYPOINT ["/opt/apache-jmeter-5.6.3/bin/jmeter"]
```

Añade este servicio **al final** de `compose.yaml`, con dos espacios delante de `jmeter:` para que quede dentro de `services`:

```yaml
  jmeter:
    build: ./jmeter
    profiles: [carga]
    volumes: ['./pruebas:/pruebas:ro', './resultados:/resultados']
    depends_on:
      tienda: { condition: service_healthy }
```

**Ejemplo 2 · El plan**

Guarda esto como `pruebas/basico.jmx`. Pide una página durante 10 segundos y revisa que la respuesta contenga un texto. El nombre `Asserion.test_strings` está mal escrito en el propio JMeter: cópialo así.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<jmeterTestPlan version="1.2">
  <hashTree>
    <TestPlan guiclass="TestPlanGui" testclass="TestPlan" testname="Basico"/>
    <hashTree>
      <!-- Grupo de hilos: cada hilo es un usuario -->
      <ThreadGroup guiclass="ThreadGroupGui" testclass="ThreadGroup" testname="Usuarios">
        <stringProp name="ThreadGroup.num_threads">${__P(usuarios,1)}</stringProp>
        <stringProp name="ThreadGroup.ramp_time">1</stringProp>
        <boolProp name="ThreadGroup.scheduler">true</boolProp>
        <stringProp name="ThreadGroup.duration">10</stringProp>
        <elementProp name="ThreadGroup.main_controller" elementType="LoopController" guiclass="LoopControlPanel" testclass="LoopController">
          <intProp name="LoopController.loops">-1</intProp>
        </elementProp>
      </ThreadGroup>
      <hashTree>
        <HTTPSamplerProxy guiclass="HttpTestSampleGui" testclass="HTTPSamplerProxy" testname="pagina">
          <stringProp name="HTTPSampler.domain">tienda</stringProp>
          <stringProp name="HTTPSampler.port">8080</stringProp>
          <stringProp name="HTTPSampler.method">GET</stringProp>
          <stringProp name="HTTPSampler.path">/${__P(ruta,productos)}</stringProp>
        </HTTPSamplerProxy>
        <hashTree>
          <ResponseAssertion guiclass="AssertionGui" testclass="ResponseAssertion" testname="contiene lo esperado">
            <collectionProp name="Asserion.test_strings">
              <stringProp name="1">${__P(espera,caja)}</stringProp>
            </collectionProp>
            <stringProp name="Assertion.test_field">Assertion.response_data</stringProp>
            <intProp name="Assertion.test_type">16</intProp>
          </ResponseAssertion>
          <hashTree/>
        </hashTree>
      </hashTree>
    </hashTree>
  </hashTree>
</jmeterTestPlan>
```

**Ejemplo 3 · Ejecutarlo**

```bash
docker compose build jmeter
docker compose up -d --wait tienda
docker compose run --rm jmeter -n -f -t /pruebas/basico.jmx -l /resultados/basico.jtl
```

```salida
summary =  16661 in 00:00:10 = 1659.1/s Avg:     0 Min:     0 Max:    90 Err:     0 (0.00%)
```

| Parte | Qué hace |
|---|---|
| `-n` | Sin ventana. Las pruebas de carga se ejecutan siempre así |
| `-t` | El plan que se va a ejecutar |
| `-l` | El archivo donde se guarda cada petición |
| `-f` | Borra los resultados anteriores antes de empezar |

Un solo usuario hizo más de 16.000 peticiones porque no espera entre una y otra. En el capítulo 2 viste que una persona real hace pausas.

#### Comprueba que funciona

La última línea empieza por `summary =` y termina en `Err: 0 (0.00%)`. Tus cantidades serán distintas, porque dependen de tu computador.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El primer plan de JMeter», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `guiclass attribute is not found` indica que a algún elemento le falta ese atributo. Un `Err` del 100 % suele ser que la tienda no tiene la ruta o que el texto esperado no aparece.

### Tema 2: Leer el informe · Aplicación · 20 min

#### Explicación

El archivo `.jtl` es una tabla de texto: una línea por petición, con la hora, cuánto tardó (`elapsed`), el código de respuesta y si salió bien (`success`).

Con `-e -o carpeta`, JMeter convierte esa tabla en un **informe web** con gráficas. La carpeta debe estar vacía; `-f` la limpia.

Las ideas del capítulo 2 no cambian. El **p95** se llama aquí `pct2ResTime` o *95th pct*, y las peticiones por segundo se llaman `throughput`.

#### Ejemplos

```animacion
pc04-resumen
```

**Ejemplo 1 · 50 usuarios contra el reporte**

Con `-J` cambias los valores del plan sin editarlo:

```bash
docker compose run --rm jmeter -n -f -t /pruebas/basico.jmx -l /resultados/r50.jtl -Jusuarios=50 -Jruta=reporte -Jespera=total -e -o /resultados/informe
grep -A16 '"Total"' resultados/informe/statistics.json
```

```salida
summary =    442 in 00:00:11 =   38.9/s Avg:  1150 Min:   129 Max:  1311 Err:     0 (0.00%)
    "sampleCount" : 442,
    "errorPct" : 0.0,
    "medianResTime" : 1212.0,
    "pct2ResTime" : 1308.0,
    "throughput" : 39.453717754172985,
```

Son los mismos números que dio k6 en el capítulo 1: cerca de 40 por segundo y un p95 de 1,3 segundos. La herramienta cambia; el atasco de la tienda es el mismo.

Abre `resultados/informe/index.html` con tu navegador para ver las gráficas.

#### Comprueba que funciona

Existe el archivo `resultados/informe/index.html` y el p95 es parecido a 1.300 milisegundos.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Leer el informe», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `Cannot write to '/resultados/informe' as folder is not empty` significa que quitaste `-f`. En Linux los archivos de `resultados` quedan a nombre de `root`: para borrarlos usa `sudo`.

### Tema 3: Comprobar y no fiarse del final · Integración · 25 min

#### Explicación

La **afirmación** (*assertion*) es la comprobación de JMeter: igual que `check` en k6. Si la respuesta no contiene lo esperado, la petición cuenta como error.

Hay una trampa importante. JMeter termina **sin avisar de fallo** aunque todas las peticiones hayan salido mal: su código de salida es 0.

Un sistema automático que solo mire ese código dará por buena una prueba totalmente rota. Hay que contar los errores en el archivo de resultados.

#### Ejemplos

```animacion
pc04-afirmacion
```

**Ejemplo 1 · Pedir un texto que no existe**

```bash
docker compose run --rm jmeter -n -f -t /pruebas/basico.jmx -l /resultados/mal.jtl -Jespera=zapato
echo "codigo de salida: $?"
awk -F, 'NR>1 && $8=="false"{e++} END{print e+0, "errores"}' resultados/mal.jtl
```

```salida
summary =  31248 in 00:00:10 = 3111.4/s Avg:     0 Min:     0 Max:    31 Err: 31248 (100.00%)
codigo de salida: 0
31248 errores
```

`$8` es la octava columna de la tabla, `success`. El comando `awk` cuenta las líneas donde vale `false`.

**Ejemplo 2 · Hacer que el fallo se note**

```bash
errores=$(awk -F, 'NR>1 && $8=="false"{e++} END{print e+0}' resultados/mal.jtl)
if [ "$errores" -eq 0 ]; then echo "APROBADA"; else echo "RECHAZADA: $errores errores"; fi
```

```salida
RECHAZADA: 31248 errores
```

#### Comprueba que funciona

El código de salida es 0 y, aun así, tu comando responde `RECHAZADA`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Comprobar y no fiarse del final», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** revisa que `-l` apunte a `mal.jtl` y que hayas escrito `-Jespera=zapato` sin espacios alrededor del signo igual.

### Tema 4: Encadenar pasos con token y datos · Integración · 35 min

#### Explicación

Es el recorrido del capítulo 3 con las piezas de JMeter. **CSV Data Set** reparte un usuario distinto a cada hilo desde un archivo.

El **extractor JSON** lee un dato de la respuesta y lo guarda en una variable. `$.token` significa: el campo `token` del objeto recibido.

El **gestor de cabeceras** (*Header Manager*) añade `Authorization` a la petición donde está colgado.

Al extractor se le da un valor por defecto, `NO_ENCONTRADO`. Si el paso anterior falla, verás ese texto en la dirección y sabrás dónde se rompió la cadena.

#### Ejemplos

```animacion
pc04-correlacion
```

**Ejemplo 1 · Los usuarios y el plan**

```bash
printf 'ana\nbeto\ncaro\ndani\n' > pruebas/usuarios.csv
```

Guarda esto como `pruebas/compra.jmx`. Tiene tres peticiones: entrar, crear el pedido y verlo.

<details>
<summary>Red de seguridad: ver código completo (105 líneas)</summary>

```xml
<?xml version="1.0" encoding="UTF-8"?>
<jmeterTestPlan version="1.2">
  <hashTree>
    <TestPlan guiclass="TestPlanGui" testclass="TestPlan" testname="Compra"/>
    <hashTree>
      <!-- Grupo de hilos: cada hilo es un usuario -->
      <ThreadGroup guiclass="ThreadGroupGui" testclass="ThreadGroup" testname="Usuarios">
        <stringProp name="ThreadGroup.num_threads">${__P(usuarios,1)}</stringProp>
        <stringProp name="ThreadGroup.ramp_time">1</stringProp>
        <boolProp name="ThreadGroup.scheduler">true</boolProp>
        <stringProp name="ThreadGroup.duration">10</stringProp>
        <elementProp name="ThreadGroup.main_controller" elementType="LoopController" guiclass="LoopControlPanel" testclass="LoopController">
          <intProp name="LoopController.loops">-1</intProp>
        </elementProp>
      </ThreadGroup>
      <hashTree>
        <CSVDataSet guiclass="TestBeanGUI" testclass="CSVDataSet" testname="usuarios">
          <stringProp name="filename">/pruebas/usuarios.csv</stringProp>
          <stringProp name="variableNames">usuario</stringProp>
          <boolProp name="recycle">true</boolProp>
          <stringProp name="shareMode">shareMode.all</stringProp>
        </CSVDataSet>
        <hashTree/>
        <HTTPSamplerProxy guiclass="HttpTestSampleGui" testclass="HTTPSamplerProxy" testname="1 entrar">
          <stringProp name="HTTPSampler.domain">tienda</stringProp>
          <stringProp name="HTTPSampler.port">8080</stringProp>
          <stringProp name="HTTPSampler.method">POST</stringProp>
          <stringProp name="HTTPSampler.path">/login</stringProp>
          <boolProp name="HTTPSampler.postBodyRaw">true</boolProp>
          <elementProp name="HTTPsampler.Arguments" elementType="Arguments">
            <collectionProp name="Arguments.arguments">
              <elementProp name="" elementType="HTTPArgument">
                <stringProp name="Argument.value">{&quot;usuario&quot;:&quot;${usuario}&quot;}</stringProp>
              </elementProp>
            </collectionProp>
          </elementProp>
        </HTTPSamplerProxy>
        <hashTree>
          <JSONPostProcessor guiclass="JSONPostProcessorGui" testclass="JSONPostProcessor" testname="guarda token">
            <stringProp name="JSONPostProcessor.referenceNames">token</stringProp>
            <stringProp name="JSONPostProcessor.jsonPathExprs">$.token</stringProp>
            <stringProp name="JSONPostProcessor.defaultValues">NO_ENCONTRADO</stringProp>
          </JSONPostProcessor>
          <hashTree/>
        </hashTree>
        <HTTPSamplerProxy guiclass="HttpTestSampleGui" testclass="HTTPSamplerProxy" testname="2 crear pedido">
          <stringProp name="HTTPSampler.domain">tienda</stringProp>
          <stringProp name="HTTPSampler.port">8080</stringProp>
          <stringProp name="HTTPSampler.method">POST</stringProp>
          <stringProp name="HTTPSampler.path">/pedidos</stringProp>
          <boolProp name="HTTPSampler.postBodyRaw">true</boolProp>
          <elementProp name="HTTPsampler.Arguments" elementType="Arguments">
            <collectionProp name="Arguments.arguments">
              <elementProp name="" elementType="HTTPArgument">
                <stringProp name="Argument.value">{}</stringProp>
              </elementProp>
            </collectionProp>
          </elementProp>
        </HTTPSamplerProxy>
        <hashTree>
        <HeaderManager guiclass="HeaderPanel" testclass="HeaderManager" testname="cabecera con el token">
          <collectionProp name="HeaderManager.headers">
            <elementProp name="" elementType="Header">
              <stringProp name="Header.name">Authorization</stringProp>
              <stringProp name="Header.value">Bearer ${token}</stringProp>
            </elementProp>
          </collectionProp>
        </HeaderManager>
        <hashTree/>
          <JSONPostProcessor guiclass="JSONPostProcessorGui" testclass="JSONPostProcessor" testname="guarda id">
            <stringProp name="JSONPostProcessor.referenceNames">id</stringProp>
            <stringProp name="JSONPostProcessor.jsonPathExprs">$.id</stringProp>
            <stringProp name="JSONPostProcessor.defaultValues">NO_ENCONTRADO</stringProp>
          </JSONPostProcessor>
          <hashTree/>
        </hashTree>
        <HTTPSamplerProxy guiclass="HttpTestSampleGui" testclass="HTTPSamplerProxy" testname="3 ver pedido">
          <stringProp name="HTTPSampler.domain">tienda</stringProp>
          <stringProp name="HTTPSampler.port">8080</stringProp>
          <stringProp name="HTTPSampler.method">GET</stringProp>
          <stringProp name="HTTPSampler.path">/pedidos/${id}</stringProp>
        </HTTPSamplerProxy>
        <hashTree>
        <HeaderManager guiclass="HeaderPanel" testclass="HeaderManager" testname="cabecera con el token">
          <collectionProp name="HeaderManager.headers">
            <elementProp name="" elementType="Header">
              <stringProp name="Header.name">Authorization</stringProp>
              <stringProp name="Header.value">Bearer ${token}</stringProp>
            </elementProp>
          </collectionProp>
        </HeaderManager>
        <hashTree/>
          <ResponseAssertion guiclass="AssertionGui" testclass="ResponseAssertion" testname="contiene lo esperado">
            <collectionProp name="Asserion.test_strings">
              <stringProp name="1">CREADO</stringProp>
            </collectionProp>
            <stringProp name="Assertion.test_field">Assertion.response_data</stringProp>
            <intProp name="Assertion.test_type">16</intProp>
          </ResponseAssertion>
          <hashTree/>
        </hashTree>
      </hashTree>
    </hashTree>
  </hashTree>
</jmeterTestPlan>
```

</details>

```bash
docker compose run --rm jmeter -n -f -t /pruebas/compra.jmx -l /resultados/compra.jtl -Jusuarios=4
awk -F, 'NR>1{t[$3]++; if($8=="false") e[$3]++} END{for(k in t) print k": "t[k]" peticiones, "e[k]+0" errores"}' resultados/compra.jtl | sort
```

```salida
summary =  29622 in 00:00:10 = 2941.3/s Avg:     1 Min:     0 Max:    30 Err:     0 (0.00%)
1 entrar: 9875 peticiones, 0 errores
2 crear pedido: 9874 peticiones, 0 errores
3 ver pedido: 9873 peticiones, 0 errores
```

Este plan inicia sesión en cada vuelta, para que la cadena sea fácil de leer. Para medir compras sin medir el inicio de sesión, pon la petición de entrar dentro de un **Once Only Controller**.

**Ejemplo 2 · Ver cómo se rompe la cadena**

Este comando hace una copia del plan con la ruta del inicio de sesión mal escrita:

```bash
sed 's#/login<#/noexiste<#' pruebas/compra.jmx > pruebas/roto.jmx
docker compose run --rm jmeter -n -f -t /pruebas/roto.jmx -l /resultados/roto.jtl
sed -n 2,4p resultados/roto.jtl | cut -d, -f3,4,14
```

```salida
1 entrar,404,http://tienda:8080/noexiste
2 crear pedido,401,http://tienda:8080/pedidos
3 ver pedido,401,http://tienda:8080/pedidos/NO_ENCONTRADO
```

El primer error es la causa; los otros dos son consecuencia. Empieza siempre por el primero.

#### Comprueba que funciona

El plan bueno da `0 errores` en los tres pasos y el roto muestra `404`, `401` y `401`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Encadenar pasos con token y datos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** un `401` en el plan bueno indica que falta `/login` o que el token no se guardó. Revisa que la tienda tenga las rutas del capítulo 3 y reiníciala con `docker compose restart tienda`.

### Tema 5: Controlar el ritmo · Máster · 25 min

#### Explicación

Sin pausas, cada hilo envía tan rápido como le responden. Para probar una meta concreta, como 30 peticiones por segundo, se usa el **Constant Throughput Timer**, que frena los hilos.

Ese temporizador se configura en peticiones **por minuto**: 1800 por minuto son 30 por segundo.

Tiene un límite que conviene conocer. Solo puede **frenar**: si el servidor no da abasto, los hilos están ocupados esperando y el ritmo pedido no se alcanza. Es la prueba cerrada del capítulo 3.

#### Ejemplos

```animacion
pc04-ritmo
```

**Ejemplo 1 · Añadir el temporizador**

Copia el plan y abre `pruebas/ritmo.jmx`:

```bash
cp pruebas/basico.jmx pruebas/ritmo.jmx
```

Pega este bloque justo **antes** de la línea que empieza por `<HTTPSamplerProxy`:

```xml
        <ConstantThroughputTimer guiclass="TestBeanGUI" testclass="ConstantThroughputTimer" testname="ritmo">
          <intProp name="calcMode">2</intProp>
          <stringProp name="throughput">${__P(porminuto,600)}</stringProp>
        </ConstantThroughputTimer>
        <hashTree/>
```

`calcMode` 2 reparte el ritmo entre todos los hilos, no uno por hilo.

**Ejemplo 2 · Pedir un ritmo posible y uno imposible**

```bash
docker compose run --rm jmeter -n -f -t /pruebas/ritmo.jmx -l /resultados/ritmo.jtl -Jusuarios=50 -Jruta=reporte -Jespera=total -Jporminuto=1800
docker compose run --rm jmeter -n -f -t /pruebas/ritmo.jmx -l /resultados/ritmo.jtl -Jusuarios=50 -Jruta=reporte -Jespera=total -Jporminuto=3000
```

```salida
summary =    331 in 00:00:10 =   31.9/s Avg:   279 Min:   101 Max:   781 Err:     0 (0.00%)
summary =    438 in 00:00:11 =   38.6/s Avg:  1107 Min:   126 Max:  1306 Err:     0 (0.00%)
```

La primera cumplió: cerca de 30 por segundo. La segunda pidió 50 y se quedó en 39, porque la tienda solo atiende unas 40. Mira siempre el ritmo **logrado**, no el pedido.

**Ejemplo 3 · La ventana de JMeter**

En muchos equipos arman los planes con la ventana gráfica de JMeter, que se instala en el computador y necesita Java. Sirve para crear y revisar; la carga se lanza con `-n`, porque dibujar la ventana consume recursos y altera las medidas.

#### Comprueba que funciona

La primera línea queda cerca de 30 por segundo y la segunda no pasa de 40.

**Si no ves eso:** si las dos dan el mismo ritmo, el temporizador no quedó antes de la petición o le falta su `<hashTree/>`.

**Rompe y comprueba · 2 min:** quita temporalmente el temporizador de ritmo (o déjalo fuera del alcance de la petición) y vuelve a ejecutar la prueba. El tráfico dejará de limitarse cerca de 30–40 por segundo y golpeará la tienda sin freno; luego restáuralo.

### Tema 6: Cuando el servidor dice basta: el 429 · Máster · 30 min

#### Explicación

Un servidor puede atender rápido y aun así negarse a atenderte. Se llama **límite de peticiones** (*rate limit*): solo acepta cierta cantidad por segundo y al resto les responde **429 Too Many Requests**, "demasiadas peticiones".

Sirve para que un solo cliente, un error en bucle o un abuso no dejen sin servicio a los demás. Junto al 429 suele ir la cabecera **`Retry-After`**, que dice cuántos segundos esperar antes de volver a intentar.

En una prueba de carga esto importa por una razón: un 429 no es un servidor caído, es un servidor que cumple su regla. Si no separas los códigos, el informe dice "31 % de errores" y no sabes cuál de las dos cosas pasó.

#### Ejemplos

```animacion
pc04-429
```

**Ejemplo 1 · Ponerle un límite a la tienda**

En `Tienda.java`, pega esto justo **antes** de la línea `s.start();`:

```java
        s.createContext("/cupo", h -> {
            if (hayCupo()) responde(h, "{\"ok\":true}");
            else {
                h.getResponseHeaders().set("Retry-After", "1");
                h.sendResponseHeaders(429, -1);   // -1: sin cuerpo
                h.close();
            }
        });
```

Y esto justo **antes** de la línea que empieza por `static void responde(`:

```java
    static final int LIMITE = 20;   // peticiones permitidas por segundo
    static long segundo = 0;
    static int usadas = 0;

    static synchronized boolean hayCupo() {
        long ahora = System.currentTimeMillis() / 1000;
        if (ahora != segundo) { segundo = ahora; usadas = 0; }
        return ++usadas <= LIMITE;
    }
```

La tienda cuenta cuántas peticiones llegaron en el segundo actual y, cuando pasan de `LIMITE`, responde 429. Reiníciala y pide la ruta una vez:

```bash
docker compose up -d --wait tienda
docker compose restart tienda
docker compose up -d --wait tienda
curl -s localhost:8080/cupo; echo
```

```salida
{"ok":true}
```

**Ejemplo 2 · Pasarse del límite**

Usa el plan `ritmo.jmx` del tema anterior. Primero pides 30 por segundo y después 15:

```bash
docker compose run --rm jmeter -n -f -t /pruebas/ritmo.jmx -l /resultados/limite.jtl -Jusuarios=10 -Jruta=cupo -Jespera=ok -Jporminuto=1800
cut -d, -f4 resultados/limite.jtl | sort | uniq -c
```

```salida
summary =    302 in 00:00:10 =   30.0/s Avg:     5 Min:     2 Max:   147 Err:    95 (31.46%)
    207 200
     95 429
      1 responseCode
```

La cuarta columna del archivo `.jtl` es el código de respuesta. La tienda dejó pasar unas 20 por segundo y rechazó el resto. La línea `responseCode` es el encabezado de la tabla.

```bash
docker compose run --rm jmeter -n -f -t /pruebas/ritmo.jmx -l /resultados/limite.jtl -Jusuarios=10 -Jruta=cupo -Jespera=ok -Jporminuto=900
```

```salida
summary =    158 in 00:00:10 =   15.7/s Avg:     3 Min:     1 Max:    28 Err:     0 (0.00%)
```

Por debajo del límite no hay ningún rechazo.

**Ejemplo 3 · Decir que el 429 es una respuesta esperada**

Si lo que pruebas es que el límite funcione, el 429 no es una falla. Copia el plan:

```bash
cp pruebas/ritmo.jmx pruebas/esperado.jmx
```

En `pruebas/esperado.jmx`, reemplaza todo el bloque `ResponseAssertion` (hasta su `<hashTree/>`) por este:

```xml
          <ResponseAssertion guiclass="AssertionGui" testclass="ResponseAssertion" testname="200 o 429">
            <collectionProp name="Asserion.test_strings">
              <stringProp name="1">200|429</stringProp>
            </collectionProp>
            <stringProp name="Assertion.test_field">Assertion.response_code</stringProp>
            <boolProp name="Assertion.assume_success">true</boolProp>
            <intProp name="Assertion.test_type">1</intProp>
          </ResponseAssertion>
          <hashTree/>
```

`response_code` mira el código en lugar del texto y `assume_success` olvida que JMeter marca como falla todo 4xx. Desde ahí solo falla lo que no sea 200 ni 429.

```bash
docker compose run --rm jmeter -n -f -t /pruebas/esperado.jmx -l /resultados/limite.jtl -Jusuarios=10 -Jruta=cupo -Jporminuto=1800
```

```salida
summary =    306 in 00:00:10 =   30.4/s Avg:     3 Min:     1 Max:    44 Err:     0 (0.00%)
```

Un `Err: 0` aquí no significa que todos fueron atendidos. Cuenta los códigos con `cut` para saber cuántos rechazó.

#### Comprueba que funciona

A 30 por segundo aparecen códigos 429 y a 15 por segundo no.

**Si no ves eso:** si todo da 404, la tienda no se reinició con el código nuevo. Si no aparece ningún 429 a 30 por segundo, revisa que el plan tenga el temporizador y que pasaste `-Jruta=cupo`.

**Rompe y comprueba · 3 min:** cambia `LIMITE = 20` por `LIMITE = 100`, ejecuta `docker compose restart tienda` y repite la prueba de 30 por segundo. Ya no habrá ningún 429. Luego vuelve a dejarlo en 20 y reinicia.

### Tema 7: La misma prueba con Postman · Integración · 25 min

#### Explicación

**Postman** es un programa para enviar peticiones a una API y comprobar sus respuestas. Las peticiones se guardan en una **colección**, y cada una puede llevar **pruebas** escritas en JavaScript.

**Newman** ejecuta esas colecciones desde la terminal. Sirve para automatizar, pero envía una petición tras otra: no simula usuarios al mismo tiempo. Para eso, Postman tiene la pestaña **Performance** en su aplicación de escritorio.

#### Ejemplos

```animacion
pc04-postman
```

**Ejemplo 1 · La colección**

Guarda esto como `pruebas/limite.json`:

```json
{
  "info": { "name": "Limite", "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json" },
  "item": [{
    "name": "cupo",
    "request": { "method": "GET", "url": "http://tienda:8080/cupo" },
    "event": [{ "listen": "test", "script": { "exec": [
      "pm.test('responde 200', () => pm.response.to.have.status(200));",
      "if (pm.response.code === 429) {",
      "  pm.test('el 429 dice cuándo volver', () => pm.response.to.have.header('Retry-After'));",
      "}"
    ] } }]
  }]
}
```

Añade este servicio **al final** de `compose.yaml`, con dos espacios delante de `newman:`:

```yaml
  newman:
    image: postman/newman:6-alpine
    profiles: [carga]
    volumes: ['./pruebas:/etc/newman:ro']
    depends_on:
      tienda: { condition: service_healthy }
```

**Ejemplo 2 · Sin pausas y con pausas**

`-n 60` repite la colección 60 veces:

```bash
docker compose run --rm newman run limite.json -n 60
```

```salida
│              iterations │               60 │               0 │
│                requests │               60 │               0 │
│              assertions │               80 │              20 │
```

Las 60 salieron en segundo y medio. Las que pasaron del límite fallaron la prueba `responde 200` y, además, se comprobó que traían `Retry-After`. Por eso hay 80 comprobaciones y no 60.

```bash
docker compose run --rm newman run limite.json -n 60 --delay-request 100
```

```salida
│              iterations │               60 │               0 │
│                requests │               60 │               0 │
│              assertions │               60 │               0 │
```

Con 100 milisegundos entre peticiones son unas 10 por segundo, por debajo del límite. Tus cantidades de la primera ejecución pueden variar un poco.

A diferencia de JMeter, Newman termina con un código distinto de 0 cuando una comprobación falla, así que tu automatización se entera sola.

**Ejemplo 3 · Carga desde la aplicación de Postman**

Este paso es con ventana. Importa `limite.json`, cambia en la petición `tienda` por `localhost` (la aplicación corre fuera de Docker), pulsa **Run** sobre la colección y elige la pestaña **Performance**. Indicas cuántos usuarios virtuales y cuántos minutos, y al terminar muestra tiempos y errores. Los pasos vienen de la documentación oficial y no los ejecutamos al escribir este curso; los menús pueden cambiar entre versiones.

#### Comprueba que funciona

La ejecución sin pausas tiene comprobaciones fallidas y la que lleva `--delay-request 100` tiene 0.

**Si no ves eso:** `ENOTFOUND tienda` indica que ejecutaste Newman fuera de Docker. Si las dos ejecuciones dan 0 fallas, la tienda tiene un `LIMITE` mayor que 20.

**Rompe y comprueba · 3 min:** en `Tienda.java`, borra la línea que pone `Retry-After`, ejecuta `docker compose restart tienda` y repite sin pausas. Ahora falla también `el 429 dice cuándo volver`. Vuelve a poner la línea y reinicia.

### Tema 8: La misma prueba con Locust en Python · Integración · 40 min

#### Explicación

Además de k6 y JMeter, **Locust** permite escribir pruebas de carga en Python puro —muy cómodo si tu equipo ya usa Python— y ejecutarlas con interfaz web o en modo terminal (`--headless`) para CI. (En el ecosistema JVM, **Gatling** cumple un papel similar con escenarios en Java/Scala.)

Cada clase que hereda de `HttpUser` representa un usuario virtual: `wait_time` define la pausa entre acciones y `@task` marca cada petición que Locust mide con promedio, mediana y percentiles.

#### Ejemplos

```animacion
pc4-locust
```

Instala Locust en un entorno virtual (`python3 -m venv .venv && .venv/bin/pip install locust`), define `locustfile.py` y ejecútalo en modo `--headless` contra tu servicio local en `/productos`.

`locustfile.py`

```python
from locust import HttpUser, task, between

class ClienteTienda(HttpUser):
    wait_time = between(0.1, 0.2)

    @task
    def listar_productos(self):
        self.client.get("/productos")
```

```bash
.venv/bin/locust -f locustfile.py --headless -u 10 -r 5 -t 3s --host http://127.0.0.1:8080 --only-summary
```

```salida
Type     Name           # reqs      # fails |    Avg     Min     Max    Med |   req/s  failures/s
--------|------------|-------|-------------|-------|-------|-------|-------|--------|-----------
GET      /productos        161     0(0.00%) |      2       0       6      2 |   55.82        0.00
         Aggregated        161     0(0.00%) |      2       0       6      2 |   55.82        0.00

Response time percentiles (approximated)
Type     Name            50%    66%    75%    80%    90%    95%    98%    99%   100% # reqs
GET      /productos        2      3      3      3      4      4      5      6      6    161
```

#### Comprueba que funciona

1. Ejecuta Locust con `-u 10 -r 5 -t 3s` y comprueba `0(0.00%)` fallos y el percentil `95%` en la tabla final.
2. **Rompe y comprueba · 2 min:** cambia `/productos` por `/no-existe` en `locustfile.py` y repite el comando. Locust marcará el 100 % en `# fails` y terminará con código de salida distinto de cero.

**Si no ves eso:** asegúrate de tener levantado el servidor HTTP local en el puerto indicado en `--host` antes de lanzar Locust.

---

## Autoevaluación del capítulo

```practica
id: pc04-salida
pregunta: Tu automatización ejecuta JMeter y el comando termina con código 0. ¿Qué sabes?
opciones:
- Que no hubo ningún error
- [x] Que JMeter se ejecutó; los errores hay que contarlos en los resultados
- Que el p95 cumplió la meta
- Que la tienda está apagada
pista: El código habla de la herramienta, no de las respuestas.
paso: JMeter termina con 0 aunque las peticiones fallen.
paso: Se revisa la columna success del archivo jtl.
```

```practica
id: pc04-cadena
pregunta: En una prueba encadenada ves 404 en el primer paso y 401 en los siguientes. ¿Por dónde empiezas?
opciones:
- Por el último paso
- Subiendo el número de usuarios
- [x] Por el primer paso, porque los demás dependen de él
- Quitando las comprobaciones
pista: El token sale del primer paso.
paso: Sin respuesta válida no hay token.
paso: Los 401 son consecuencia del primer error.
```

```practica
id: pc04-ritmo
pregunta: Pides 50 peticiones por segundo y el informe muestra 39. ¿Qué significa?
opciones:
- [x] Que el sistema no alcanzó a atender el ritmo pedido
- Que el informe redondea
- Que sobran servidores
- Que la meta se cumplió
pista: El temporizador solo frena.
paso: Si los hilos esperan respuesta, no pueden enviar más.
paso: El ritmo logrado es la capacidad real de esa prueba.
```

## Qué sigue

Continúa con [Módulo 5: Atascos en la base de datos](/curso/pruebas-carga/5), una de las causas más frecuentes de lentitud.
