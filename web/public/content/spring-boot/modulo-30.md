# Módulo 30: Pruebas de carga: k6, JMeter y Postman

**Objetivo:** averiguar cuántos usuarios aguanta tu API antes de que lo descubran tus clientes: escribir pruebas de carga con k6 y JMeter, saber qué hace Postman, leer los resultados y encontrar y corregir el cuello de botella.

**Vienes de:** [Módulo 29: Consultas geoespaciales: encontrar lo más cercano con PostGIS](/curso/spring-boot/29).

**Sigues con:** [Módulo 31: Proyecto final](/curso/spring-boot/31).

Solo necesitas Docker. El capítulo trae su propia API pequeña, `aurora-carga`, con un problema de rendimiento a propósito. Las herramientas también corren en Docker, así que no instalas nada para empezar.

## Punto de partida

La API responde los últimos pedidos de un cliente. La base arranca con 2 millones de pedidos.

`carga/build.gradle.kts`

```kotlin
plugins {
	java
	id("org.springframework.boot") version "4.2.0"
}

java { toolchain { languageVersion = JavaLanguageVersion.of(25) } }

repositories { mavenCentral() }

dependencies {
	implementation(platform("org.springframework.boot:spring-boot-dependencies:4.2.0"))
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	implementation("org.springframework.boot:spring-boot-starter-jdbc")
	implementation("org.springframework.boot:spring-boot-starter-actuator")
	runtimeOnly("org.postgresql:postgresql")
}
```

`carga/settings.gradle.kts`

```kotlin
rootProject.name = "carga"
```

`carga/src/main/java/co/aurora/carga/CargaApplication.java`

```java
package co.aurora.carga;

import java.util.List;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@SpringBootApplication
public class CargaApplication {
    public static void main(String[] args) {
        SpringApplication.run(CargaApplication.class, args);
    }
}

record Pedido(long id, int cliente, int total) {}

@RestController
class PedidoController {

    private final JdbcClient jdbc;

    PedidoController(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/clientes/{cliente}/pedidos")
    List<Pedido> ultimos(@PathVariable int cliente) {
        return jdbc.sql("SELECT id, cliente, total FROM pedidos WHERE cliente = ? ORDER BY id DESC LIMIT 5")
                .param(cliente).query(Pedido.class).list();
    }
}
```

`carga/src/main/resources/application.yml`

```yaml
spring:
  datasource:
    url: jdbc:postgresql://db:5432/postgres
    username: postgres
    password: laboratorio
management:
  endpoints:
    web:
      exposure:
        include: health,metrics
```

`carga/datos.sql`

```sql
CREATE TABLE pedidos (id bigint PRIMARY KEY, cliente int NOT NULL, total int NOT NULL);
INSERT INTO pedidos SELECT n, n % 100000, 10000 + n % 90000 FROM generate_series(1, 2000000) AS n;
ANALYZE pedidos;
```

`carga/Dockerfile`

```dockerfile
FROM gradle:9-jdk25-alpine AS construir
WORKDIR /app
COPY build.gradle.kts settings.gradle.kts ./
COPY src src
RUN gradle -q bootJar --no-daemon

FROM eclipse-temurin:25-jre-alpine
COPY --from=construir /app/build/libs/carga.jar /app.jar
ENTRYPOINT ["java", "-jar", "/app.jar"]
```

`carga/compose.yaml`

```yaml
name: aurora-carga
services:
  db:
    image: postgres:18-alpine
    environment: { POSTGRES_PASSWORD: laboratorio }
    volumes: ["./datos.sql:/docker-entrypoint-initdb.d/datos.sql:ro"]
    healthcheck: { test: ["CMD-SHELL", "pg_isready -h localhost -U postgres"], interval: 2s, retries: 30 }
  api:
    build: .
    ports: ["8080:8080"]
    depends_on: { db: { condition: service_healthy } }
    healthcheck: { test: ["CMD", "wget", "-qO-", "http://localhost:8080/actuator/health"], interval: 2s, retries: 40 }
```

```bash
cd ~/labs/spring-boot/aurora/carga
docker compose up -d --build --wait > /dev/null 2>&1
curl -s localhost:8080/clientes/7/pedidos; echo
```

```salida
[{"id":1900007,"cliente":7,"total":20007},{"id":1800007,"cliente":7,"total":10007},{"id":1700007,"cliente":7,"total":90007},{"id":1600007,"cliente":7,"total":80007},{"id":1500007,"cliente":7,"total":70007}]
```

La primera vez tarda unos minutos: descarga las imágenes y compila.

## Aprende construyendo

### Tema 1: Qué se mide y por qué el promedio engaña · Intermedio · 25 min

#### Explicación

Que un endpoint responda bien una vez no dice nada de cómo responde con cien personas a la vez. Una **prueba de carga** simula esas personas y mide tres cosas:

- **Tiempo de respuesta:** cuánto espera cada persona.
- **Peticiones por segundo** (rendimiento): cuánto trabajo saca el sistema.
- **Errores:** qué parte falla.

El **promedio** engaña. Si 95 personas esperan 100 ms y 5 esperan 6 segundos, el promedio da 395 ms y parece aceptable. Por eso se usa el **percentil 95** (p95): el 95 % esperó eso o menos. El p99 mira casos aún más raros.

Un **usuario virtual** (VU) es alguien que pide, espera la respuesta y vuelve a pedir. Según cómo los uses, la prueba contesta una pregunta distinta:

| Prueba | Qué hace | Qué pregunta contesta |
| --- | --- | --- |
| Humo | 1 o 2 usuarios, un minuto | ¿El guion y la API funcionan? |
| Carga | Los usuarios de un día normal | ¿Cumplimos lo prometido? |
| Estrés | Sube hasta que algo cede | ¿Dónde está el límite y qué falla primero? |
| Pico | De pocos a muchos de golpe | ¿Aguanta el inicio de una promoción? |
| Resistencia | Carga normal, durante horas | ¿Hay fugas de memoria o de conexiones? |

Antes de empezar, dos reglas. Prueba **solo sistemas tuyos o con permiso escrito**: contra uno ajeno, una prueba de carga es un ataque. Y no la lances contra producción ni contra servicios de terceros que cobran por uso.

#### Ejemplos

```animacion
sb30-percentil
```

**Ejemplo 1 · El promedio contra el p95**

`carga/percentil.py`

```python
# 100 esperas en milisegundos: 95 rápidas y 5 lentas
esperas = sorted([100] * 95 + [6000] * 5)


def percentil(datos, p):
    return datos[min(len(datos) - 1, int(len(datos) * p / 100))]


print("promedio:", sum(esperas) // len(esperas))
print("p50:", percentil(esperas, 50), "· p95:", percentil(esperas, 95), "· máximo:", esperas[-1])
```

```bash
python3 percentil.py
```

```salida
promedio: 395
p50: 100 · p95: 6000 · máximo: 6000
```

Cinco de cada cien personas esperan 6 segundos. El promedio lo esconde; el p95 lo muestra.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Una API responde el 99 % de las veces en 200 ms y recibe un millón de peticiones al día. ¿Cuántas son más lentas? (10 000 al día).
3. **Rompe y comprueba · 2 min:** predice el p95 si solo 4 de las 100 son lentas (96 rápidas). Cámbialo y ejecuta: baja a 100 y el problema desaparece del p95, aunque sigue ahí. Por eso se mira también el p99.

**Si no ves eso:** si `python3` no existe en Windows, usa `py percentil.py`.

### Tema 2: k6: la prueba escrita como código · Intermedio · 45 min

#### Explicación

**k6** ejecuta pruebas escritas en JavaScript. Es la opción cómoda para un equipo de desarrollo: el guion vive en Git junto al código, se revisa como cualquier cambio y corre en la integración continua.

Un guion tiene dos partes. `options` dice **cuánta** carga: etapas con usuarios que suben, se mantienen y bajan. La función `default` dice **qué** hace cada usuario, una y otra vez.

Lo que la convierte en prueba, y no en un simple medidor, son los **umbrales** (`thresholds`): «el p95 debe estar por debajo de 300 ms y los errores por debajo del 1 %». Si no se cumple, k6 termina con código de error y la entrega se detiene.

Los usuarios suben poco a poco, en **rampa**. Java compila su código mientras trabaja, así que los primeros segundos siempre son lentos; medirlos solos daría un resultado injusto.

`sleep(0.1)` es el tiempo que la persona tarda en hacer el siguiente clic. Sin pausa, diez usuarios virtuales golpean tan fuerte como cientos de personas reales.

#### Ejemplos

```animacion
sb30-k6
```

**Ejemplo 1 · Prueba de humo**

`carga/pedidos.js`

```javascript
import http from 'k6/http';
import { check, sleep } from 'k6';

const usuarios = Number(__ENV.USUARIOS || 1);

export const options = {
  stages: [
    { duration: '5s', target: usuarios },   // sube
    { duration: '15s', target: usuarios },  // se mantiene
    { duration: '2s', target: 0 },          // baja
  ],
  thresholds: {
    http_req_duration: ['p(95)<300'],  // milisegundos
    http_req_failed: ['rate<0.01'],    // menos del 1 % de errores
  },
};

export default function () {
  // Un cliente distinto cada vez: si todos piden lo mismo, mides la caché y no tu consulta
  const cliente = Math.floor(Math.random() * 100000);
  const r = http.get(`http://api:8080/clientes/${cliente}/pedidos`, { tags: { name: 'pedidos-de-cliente' } });
  check(r, {
    'responde 200': (x) => x.status === 200,
    'trae pedidos': (x) => x.json().length > 0,
  });
  sleep(0.1);
}

// Resumen corto en español. Sin esta función, k6 imprime su tabla completa
export function handleSummary({ metrics: m }) {
  const cumple = Object.values(m).every((x) => Object.values(x.thresholds || {}).every((t) => t.ok));
  return {
    stdout: [
      `usuarios: ${usuarios}`,
      `p95: ${Math.round(m.http_req_duration.values['p(95)'])} ms`,
      `errores: ${Math.round(m.http_req_failed.values.rate * 100)} %`,
      `rendimiento: ${Math.round(m.http_reqs.values.rate)} por segundo`,
      `umbrales: ${cumple ? 'CUMPLE' : 'NO CUMPLE'}`,
    ].join('\n') + '\n',
  };
}
```

`carga/k6.sh`

```bash
#!/bin/bash
# k6.sh <usuarios> [guion]: corre k6 en la misma red que la API
docker run --rm -i --network aurora-carga_default -e USUARIOS="$1" grafana/k6 run --quiet - < "${2:-pedidos.js}" 2> errores-k6.txt
```

```bash
bash k6.sh 1; echo "código de salida: $?"
```

```salida
usuarios: 1
p95: 104 ms
errores: 0 %
rendimiento: 6 por segundo
umbrales: CUMPLE
código de salida: 0
```

Con una persona todo va bien. Aquí es donde muchos equipos dejan de probar.

**Ejemplo 2 · La carga de una promoción**

```bash
bash k6.sh 60; echo "código de salida: $?"
```

```salida
usuarios: 60
p95: 2410 ms
errores: 0 %
rendimiento: 29 por segundo
umbrales: NO CUMPLE
código de salida: 99
```

El mismo código, la misma consulta. Nada falló con error, pero la gente espera mucho más. El código de salida 99 es el de k6 para «no se cumplieron los umbrales»; cualquier número distinto de cero detiene una entrega automática.

#### Comprueba que funciona

1. Ejecuta los dos ejemplos y compara el p95.
2. Busca el límite: prueba con 5, 10 y 20 usuarios. ¿Desde cuál deja de cumplir en tu computador?
3. **Rompe y comprueba · 3 min:** predice qué pasa si cambias la ruta a `/cliente/` (sin la `s`) y corres `bash k6.sh 1`. La API responde 404 muy rápido: el p95 es excelente y los errores suben al 100 %. Un tiempo bajísimo sin mirar los errores no significa nada.

**Si no ves eso:** si no sale ningún resumen, lee `errores-k6.txt`. Si dice que la red no existe, la API no está arriba: `docker compose up -d --wait`.

### Tema 3: Postman: qué prueba y qué no · Intermedio · 35 min

#### Explicación

En Postman guardas peticiones en una **colección** y les agregas pruebas. Con eso puedes hacer dos cosas distintas, y conviene no confundirlas:

- **Prueba funcional:** ¿la API responde lo correcto? Se ejecuta con el *Collection Runner* o, desde la terminal, con **Newman**. Las peticiones van **una detrás de otra**.
- **Prueba de rendimiento:** ¿aguanta? Está en la aplicación, en la pestaña **Performance** del mismo *Runner*, y ahí sí hay usuarios virtuales en paralelo.

El error clásico es correr Newman con mil repeticiones y decir que se hizo una prueba de carga. Eso es una sola persona pidiendo mil veces: nunca hay dos a la vez.

Postman conviene si el equipo ya tiene la colección y quiere una medida rápida sin escribir código. Para pruebas grandes, versionadas y automáticas, k6 o JMeter.

#### Ejemplos

```animacion
sb30-postman
```

**Ejemplo 1 · Una colección con pruebas**

Este archivo se importa en Postman con **Import**. También lo ejecuta Newman:

`carga/pedidos.postman_collection.json`

```json
{
  "info": { "name": "Pedidos de Aurora", "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json" },
  "variable": [{ "key": "base", "value": "http://localhost:8080" }],
  "item": [
    {
      "name": "Últimos pedidos de un cliente",
      "request": { "method": "GET", "url": "{{base}}/clientes/{{$randomInt}}/pedidos" },
      "event": [{
        "listen": "test",
        "script": { "exec": [
          "pm.test('responde 200', () => pm.response.to.have.status(200));",
          "pm.test('trae 5 pedidos', () => pm.expect(pm.response.json()).to.have.lengthOf(5));",
          "pm.test('del más nuevo al más viejo', () => { const p = pm.response.json(); pm.expect(p[0].id).to.be.above(p[4].id); });"
        ] }
      }]
    }
  ]
}
```

`carga/newman.sh`

```bash
#!/bin/bash
# newman.sh <repeticiones>: corre la colección en la terminal y resume
docker run --rm --network aurora-carga_default -v "$PWD:/etc/newman" postman/newman:alpine run pedidos.postman_collection.json \
  --env-var base=http://api:8080 -n "$1" --reporters json --reporter-json-export newman.json > /dev/null
codigo=$?
python3 -c "
import json; r = json.load(open('newman.json'))['run']; s = r['stats']
print('peticiones:', s['requests']['total'], '· comprobaciones:', s['assertions']['total'], '· fallidas:', s['assertions']['failed'])
print('cumple' if not s['assertions']['failed'] else 'FALLA: ' + r['failures'][0]['error']['test'])"
exit $codigo
```

```bash
bash newman.sh 10; echo "código de salida: $?"
```

```salida
peticiones: 10 · comprobaciones: 30 · fallidas: 0
cumple
código de salida: 0
```

**Ejemplo 2 · Demostrar que Newman no hace carga**

Le preguntamos a la API cuántas peticiones estaba atendiendo a la vez, con cada herramienta:

`carga/a_la_vez.sh`

```bash
#!/bin/bash
# a_la_vez.sh <comando...>: máximo de conexiones a la base en uso mientras corre el comando
"$@" > /dev/null 2>&1 &
p=$!; max=0
while kill -0 $p 2> /dev/null; do
  n=$(curl -s localhost:8080/actuator/metrics/hikaricp.connections.active | grep -oE '"value":[0-9]+' | grep -oE '[0-9]+')
  [ "${n:-0}" -gt $max ] && max=$n
done
echo "$max"
```

```bash
echo "Newman, 200 repeticiones: $(bash a_la_vez.sh bash newman.sh 200) a la vez"
echo "k6, 60 usuarios: $(bash a_la_vez.sh bash k6.sh 60) a la vez"
```

```salida
Newman, 200 repeticiones: 1 a la vez
k6, 60 usuarios: 10 a la vez
```

Newman nunca usó más de una conexión. k6 usó las 10 que tiene la API.

**Ejemplo 3 · Carga desde la aplicación de Postman**

Estos pasos se hacen con el ratón, así que aquí no hay una salida ejecutada por nosotros; los nombres pueden cambiar con la versión:

1. Importa `pedidos.postman_collection.json` y abre la colección.
2. Pulsa **Run** y elige la pestaña **Performance**.
3. En **Load profile** elige **Ramp up**. Pon 60 usuarios virtuales y 1 minuto.
4. Pulsa **Run**. Mira tres números: tiempo de respuesta, peticiones por segundo y porcentaje de error.

Los usuarios los simula tu propio computador. Si se queda sin procesador, medirás tu portátil y no la API.

#### Comprueba que funciona

1. Ejecuta los ejemplos 1 y 2.
2. Si tienes Postman, haz el ejemplo 3 y compara la forma de la gráfica con lo que dijo k6: los números no serán iguales, pero el tiempo debe subir con los usuarios.
3. **Rompe y comprueba · 2 min:** cambia `lengthOf(5)` por `lengthOf(6)` y corre `bash newman.sh 10`. Debe decir 10 fallidas y terminar con código 1.

**Si no ves eso:** en Postman, si la petición falla con `ECONNREFUSED`, la API no está en `localhost:8080`: revisa `docker compose ps`.

### Tema 4: JMeter: el estándar en muchas empresas · Avanzado · 50 min

#### Explicación

**Apache JMeter** lleva más de veinte años en uso y lo encontrarás en bancos y empresas grandes. Se arma en una ventana, sin programar, y además de HTTP prueba bases de datos, colas y otros protocolos.

Una prueba se llama **plan** y se guarda en un archivo `.jmx`. Por dentro es un árbol:

- **Thread Group** (grupo de hilos): cuántos usuarios, en cuánto tiempo suben (*Ramp-up*) y cuánto dura.
- **HTTP Request** (petición): qué se pide.
- **Assertions** (comprobaciones): qué respuesta es correcta.
- **Timers** (pausas): cuánto espera cada usuario entre una petición y otra.

La regla de oro la dice el propio programa al abrirse: **la ventana es para armar el plan, no para medir**. Dibujar los resultados gasta procesador y falsea la medida. Se mide en la terminal con `-n`.

#### Ejemplos

```animacion
sb30-jmeter
```

**Ejemplo 1 · Armar el plan en la ventana**

Descarga JMeter de jmeter.apache.org, descomprímelo y abre `bin/jmeter` (en Windows, `bin/jmeter.bat`). Necesita Java. Así se arma el plan del ejemplo 2:

1. Clic derecho en **Test Plan**, **Add**, **Threads (Users)**, **Thread Group**. Pon 60 en *Number of Threads*, 5 en *Ramp-up period*, marca *Specify Thread lifetime* y pon 20 en *Duration*.
2. Clic derecho en el grupo, **Add**, **Sampler**, **HTTP Request**. Servidor `localhost`, puerto `8080`, ruta `/clientes/${__Random(0,99999)}/pedidos`.
3. Clic derecho en la petición, **Add**, **Assertions**, **Response Assertion**: campo *Response Code*, igual a `200`.
4. Clic derecho en el grupo, **Add**, **Timer**, **Constant Timer**, con `100` milisegundos.
5. Guarda como `pedidos.jmx`.

**Ejemplo 2 · Medir desde la terminal**

Este es el archivo que se guarda. `${__P(usuarios,1)}` lee un valor que le pasas al ejecutarlo:

`carga/pedidos.jmx`

```xml
<?xml version="1.0" encoding="UTF-8"?>
<jmeterTestPlan version="1.2" properties="5.0">
  <hashTree>
    <TestPlan guiclass="TestPlanGui" testclass="TestPlan" testname="Pedidos de Aurora"/>
    <hashTree>
      <ThreadGroup guiclass="ThreadGroupGui" testclass="ThreadGroup" testname="Clientes">
        <stringProp name="ThreadGroup.num_threads">${__P(usuarios,1)}</stringProp>
        <stringProp name="ThreadGroup.ramp_time">5</stringProp>
        <boolProp name="ThreadGroup.scheduler">true</boolProp>
        <stringProp name="ThreadGroup.duration">20</stringProp>
        <elementProp name="ThreadGroup.main_controller" elementType="LoopController" guiclass="LoopControlPanel" testclass="LoopController">
          <intProp name="LoopController.loops">-1</intProp>
        </elementProp>
      </ThreadGroup>
      <hashTree>
        <HTTPSamplerProxy guiclass="HttpTestSampleGui" testclass="HTTPSamplerProxy" testname="Pedidos de un cliente">
          <stringProp name="HTTPSampler.domain">${__P(servidor,localhost)}</stringProp>
          <stringProp name="HTTPSampler.port">8080</stringProp>
          <stringProp name="HTTPSampler.protocol">http</stringProp>
          <stringProp name="HTTPSampler.path">/clientes/${__Random(0,99999)}/pedidos</stringProp>
          <stringProp name="HTTPSampler.method">GET</stringProp>
          <boolProp name="HTTPSampler.use_keepalive">true</boolProp>
          <elementProp name="HTTPsampler.Arguments" elementType="Arguments"><collectionProp name="Arguments.arguments"/></elementProp>
        </HTTPSamplerProxy>
        <hashTree>
          <ResponseAssertion guiclass="AssertionGui" testclass="ResponseAssertion" testname="Responde 200">
            <collectionProp name="Asserion.test_strings"><stringProp name="codigo">200</stringProp></collectionProp>
            <stringProp name="Assertion.test_field">Assertion.response_code</stringProp>
            <intProp name="Assertion.test_type">8</intProp>
          </ResponseAssertion>
          <hashTree/>
        </hashTree>
        <ConstantTimer guiclass="ConstantTimerGui" testclass="ConstantTimer" testname="Pausa">
          <stringProp name="ConstantTimer.delay">100</stringProp>
        </ConstantTimer>
        <hashTree/>
      </hashTree>
    </hashTree>
  </hashTree>
</jmeterTestPlan>
```

`carga/jmeter.sh`

```bash
#!/bin/bash
# jmeter.sh <usuarios>: mide sin ventana (-n), guarda cada petición (-l) y crea el informe web (-e -o)
rm -rf informe resultados.jtl
docker run --rm --network aurora-carga_default -v "$PWD:/prueba" -w /prueba alpine/jmeter \
  -n -t pedidos.jmx -Jusuarios="$1" -Jservidor=api -l resultados.jtl -e -o informe > jmeter.txt 2>&1
python3 - <<'FIN'
import json
t = json.load(open("informe/statistics.json"))["Total"]
print("p95:", round(t["pct2ResTime"]), "ms")
print("errores:", round(t["errorPct"]), "%")
print("rendimiento:", round(t["throughput"]), "por segundo")
FIN
```

```bash
bash jmeter.sh 60
ls informe | head -3
```

```salida
p95: 2485 ms
errores: 0 %
rendimiento: 29 por segundo
content
index.html
sbadmin2-1.0.7
```

La conclusión es la misma que dio k6. Los números no son idénticos, porque cada herramienta reparte la carga a su manera: **compara siempre una herramienta consigo misma**.

Abre `informe/index.html` en el navegador: trae las gráficas de tiempo, percentiles y errores, listas para mostrar.

#### Comprueba que funciona

1. Ejecuta el ejemplo 2 y abre el informe.
2. Repite con 5 usuarios y compara el p95.
3. **Rompe y comprueba · 3 min:** predice qué dice JMeter si cambias `200` por `201` en la comprobación. Corre `bash jmeter.sh 5`: 100 % de errores, aunque la API respondió bien. La herramienta solo sabe lo que tú le dijiste que era correcto.

**Si no ves eso:** lee `jmeter.txt`. Si dice que la carpeta del informe no está vacía, borra `informe` con el mismo usuario que la creó (en Linux puede pedir `sudo`).

### Tema 5: Encontrar el cuello de botella y demostrar el arreglo · Avanzado · 45 min

#### Explicación

Una prueba de carga dice **que** hay un problema. Para saber **dónde** está, mira el sistema por dentro mientras lo cargas. En una API con base de datos, casi siempre es una de estas cosas:

| Lo que ves con carga | Causa probable |
| --- | --- |
| Conexiones esperando turno, base de datos ocupada | Consultas lentas o sin índice |
| Conexiones esperando turno, base de datos tranquila | Pool muy pequeño, o conexiones que no se devuelven |
| Procesador de la API al 100 % | Cálculos o conversión de datos en tu código |
| Todo tranquilo y aun así lento | Esperas a otro servicio |

El **pool** es el grupo de conexiones que la API mantiene abiertas con la base. Spring usa **HikariCP**, con 10 por defecto. Si las 10 están ocupadas, la petición número 11 espera. Cada consulta lenta retiene su conexión más tiempo, y así una consulta mala hace lenta a toda la API.

La tentación es subir el pool. Si la base ya está al límite, darle más trabajo a la vez la empeora. **Primero la consulta, después el pool.**

Cambia **una cosa a la vez** y repite la misma prueba. Si cambias tres, no sabrás cuál sirvió.

#### Ejemplos

```animacion
sb30-indice
```

**Ejemplo 1 · Mirar por dentro durante la carga**

`carga/mirar.sh`

```bash
#!/bin/bash
# mirar.sh <usuarios>: carga la API y, a mitad de la prueba, mira el pool
bash k6.sh "$1" > /dev/null &
sleep 12
medida() { curl -s "localhost:8080/actuator/metrics/hikaricp.connections.$1" | grep -oE '"value":[0-9]+' | grep -oE '[0-9]+'; }
echo "en uso: $(medida active) de $(medida max)"
[ "$(medida pending)" -gt 10 ] && echo "más de 10 peticiones esperando conexión" || echo "sin fila para usar la base"
sleep 14
```

```bash
bash mirar.sh 60
docker compose exec -T db psql -U postgres -Atc "EXPLAIN SELECT id FROM pedidos WHERE cliente = 7 ORDER BY id DESC LIMIT 5" | grep -oE 'Seq Scan|Index Scan[a-zA-Z ]*using [a-z_]+|Filter.*'
```

```salida
en uso: 10 de 10
más de 10 peticiones esperando conexión
Index Scan Backward using pedidos_pkey
Filter: (cliente = 7)
```

La fila está en la base, y el plan de la consulta muestra por qué: para encontrar los pedidos de un cliente recorre la tabla y descarta los de los demás.

**Ejemplo 2 · Una sola corrección y la misma prueba**

```bash
docker compose exec -T db psql -U postgres -qc "CREATE INDEX idx_pedidos_cliente ON pedidos (cliente, id DESC)"
bash k6.sh 60; echo "código de salida: $?"
bash mirar.sh 60
```

```salida
usuarios: 60
p95: 4 ms
errores: 0 %
rendimiento: 494 por segundo
umbrales: CUMPLE
código de salida: 0
en uso: 0 de 10
sin fila para usar la base
```

La API no cambió ni una línea. Con un índice cumple el objetivo con los mismos 60 usuarios, y ya no hay fila.

En un proyecto real, ese `CREATE INDEX` va en una migración de Flyway (capítulo 27), no a mano.

#### Comprueba que funciona

1. Ejecuta los dos ejemplos. Compara el p95 y el rendimiento de antes y después.
2. Con el índice puesto, busca el nuevo límite: prueba 200 y 400 usuarios.
3. **Rompe y comprueba · 4 min:** quita el índice (`DROP INDEX idx_pedidos_cliente`) y prueba el «arreglo» equivocado: agrega `hikari: { maximum-pool-size: 50 }` debajo de `password` en `application.yml`, reconstruye con `docker compose up -d --build --wait api` y corre `bash k6.sh 60`. Sigue sin cumplir: la base hace el mismo trabajo, ahora con más consultas a la vez. Deja todo como estaba y vuelve a crear el índice.

**Si no ves eso:** si después del índice sigue lento, comprueba que se usa: el `EXPLAIN` del ejemplo 1 debe decir `Index`.

### Tema 6: En la entrega continua, y el error más común · Avanzado · 35 min

#### Explicación

Una prueba que se corre una vez envejece. Se pone en la entrega continua para que un cambio que haga lenta la API se detenga solo. No hace falta una prueba enorme: una carga corta con umbrales claros atrapa la mayoría de los retrocesos.

Las máquinas de integración continua varían mucho entre una ejecución y otra. Usa ahí umbrales amplios y deja la medida fina para un entorno estable, parecido a producción.

**El error más común es medir con usuarios que esperan.** Con usuarios virtuales, si la API se pone lenta, los usuarios también se frenan: piden menos y la prueba parece más suave de lo que sería la realidad. La gente de verdad no se coordina: siguen llegando aunque la página esté lenta.

Para simular eso se fija la **llegada**: «50 peticiones por segundo, pase lo que pase». En k6 se llama `constant-arrival-rate`. Las peticiones que no alcanzó a lanzar aparecen como `dropped_iterations`: personas que ni siquiera pudieron entrar.

**¿Cuál herramienta elegir?**

| Situación | Herramienta |
| --- | --- |
| Equipo de desarrollo, pruebas en Git y en la entrega continua | k6 |
| La empresa ya usa JMeter, o hay que probar JDBC, colas u otros protocolos | JMeter |
| Ya hay una colección y quieres una primera idea sin programar | Postman, pestaña Performance |
| Comprobar que la API responde bien, sin medir carga | Newman |

#### Ejemplos

```animacion
sb30-llegada
```

**Ejemplo 1 · Llegada constante, con y sin el índice**

`carga/llegada.js`

```javascript
import http from 'k6/http';

export const options = {
  scenarios: {
    promocion: { executor: 'constant-arrival-rate', rate: 400, timeUnit: '1s', duration: '15s', preAllocatedVUs: 100, maxVUs: 100 },
  },
};

export default function () {
  http.get(`http://api:8080/clientes/${Math.floor(Math.random() * 100000)}/pedidos`, { tags: { name: 'pedidos' } });
}

export function handleSummary({ metrics: m }) {
  const perdidas = m.dropped_iterations ? m.dropped_iterations.values.count : 0;
  const total = m.iterations.values.count + perdidas;
  return { stdout: `querían entrar: ${Math.round(total / 1000)} mil · no pudieron: ${Math.round((perdidas / total) * 100)} %\n` };
}
```

```bash
echo "con índice:"; bash k6.sh 0 llegada.js
docker compose exec -T db psql -U postgres -qc "DROP INDEX idx_pedidos_cliente"
echo "sin índice:"; bash k6.sh 0 llegada.js
```

```salida
con índice:
querían entrar: 6 mil · no pudieron: 0 %
sin índice:
querían entrar: 6 mil · no pudieron: 92 %
```

**Ejemplo 2 · En GitHub Actions**

El mismo guion del tema 2. Si no cumple los umbrales, el paso falla y no se despliega. Es un ejemplo de configuración: no lo ejecutamos aquí.

`carga/.github/workflows/carga.yml`

```yaml
name: Prueba de carga
on: [pull_request]
jobs:
  carga:
    runs-on: ubuntu-24.04
    steps:
      - uses: actions/checkout@v5
      - run: docker compose up -d --build --wait
      - run: bash k6.sh 20
      - if: always()
        run: docker compose logs api --tail 50
```

**Ejemplo 3 · Cerrar**

```bash
docker compose down -v > /dev/null 2>&1
docker ps --format '{{.Names}}' | grep -c aurora-carga || true
```

```salida
0
```

#### Comprueba que funciona

1. Con los resultados del ejemplo 1, explica con tus palabras por qué sin índice hay gente que no pudo entrar.
2. Escribe un objetivo para una API tuya con esta forma: «con N usuarios, el p95 está por debajo de X ms y los errores por debajo de Y %». Si no puedes escribirlo, aún no puedes probarlo.
3. **Rompe y comprueba · 3 min:** antes de cerrar, sube `maxVUs` a 300 con la base sin índice. Predice si mejora. Entran más peticiones a la fila, pero la base atiende al mismo ritmo: la espera crece.

**Si no ves eso:** si con índice también se pierden peticiones, tu computador no alcanza a generar 400 por segundo. Baja `rate` a 200.

**Para ir más allá:** [Documentación de k6](https://grafana.com/docs/k6/latest/) · [Buenas prácticas de JMeter](https://jmeter.apache.org/usermanual/best-practices.html) · [Rendimiento en Postman](https://learning.postman.com/docs/tests-and-scripts/test-apis/performance-testing)

## Autoevaluación del capítulo

```practica
id: sb30-newman
pregunta: Un compañero corrió Newman con 1000 repeticiones y dice que la API «aguanta mil usuarios». ¿Qué le respondes?
opciones:
- Tiene razón
- Debió usar 10 000
- [x] Fue una sola persona pidiendo mil veces, nunca dos a la vez
- Newman no mide tiempos
pista: ¿Cuántas peticiones había al mismo tiempo?
paso: Newman envía una petición, espera la respuesta y envía la siguiente.
paso: Para usuarios a la vez hacen falta k6, JMeter o la pestaña Performance de Postman.
```

```practica
id: sb30-p95
pregunta: El promedio es 250 ms y el p95 es 4 segundos. ¿Qué significa?
opciones:
- La API está bien
- [x] La mayoría espera poco, pero al menos 5 de cada 100 esperan 4 segundos o más
- Hay un 95 % de errores
- El 95 % espera 4 segundos
pista: El p95 separa al 95 % más rápido del resto.
paso: El 95 % de las peticiones tardó 4 segundos o menos.
paso: El otro 5 % tardó eso o más, y el promedio lo esconde.
```

```practica
id: sb30-pool
pregunta: Con carga hay peticiones esperando conexión y la base de datos está al 100 %. ¿Qué haces primero?
opciones:
- Subir el pool a 100
- Agregar otra copia de la API
- [x] Buscar la consulta lenta y corregirla
- Quitar los umbrales
pista: ¿Qué pasa si le das más trabajo a algo que ya no puede más?
paso: Más conexiones o más copias le mandan más consultas a la misma base.
paso: Si cada consulta termina antes, devuelve su conexión antes y la fila desaparece.
```
