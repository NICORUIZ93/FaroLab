# Módulo 6: Atascos en procesador, memoria y servicios externos

**Objetivo:** reconocer los tres atascos que no vienen de la base de datos, encontrar su causa con las herramientas de Java y Docker, y proteger la aplicación de un servicio externo lento.

**Para practicar:** una carpeta nueva, `~/labs/carga-recursos`, con Docker. Apaga antes las aplicaciones de los capítulos anteriores (`docker compose down` en cada carpeta), porque usan el mismo puerto 8080.

**Vienes de:** [Módulo 5: Atascos en la base de datos](/curso/pruebas-carga/5).

## Aprende construyendo

### Tema 1: El procesador al máximo · Aplicación · 30 min

#### Explicación

Cada petición que calcula algo ocupa el **procesador**. Cuando está al 100 %, las demás esperan turno, aunque la base de datos y la red estén descansando.

La señal es clara: `docker stats` muestra la aplicación cerca del 100 % de un procesador y las peticiones por segundo dejan de subir aunque entren más usuarios.

Hay dos salidas: **gastar menos** (mejor código, o guardar un resultado que no cambia) o **tener más** procesadores. La primera suele ser más barata.

#### Ejemplos

```animacion
pc06-cpu
```

**Ejemplo 1 · Los archivos**

```bash
mkdir -p ~/labs/carga-recursos/pruebas
cd ~/labs/carga-recursos
```

Guarda esto como `Recursos.java`. Es la aplicación y también un banco de mentira:

<details>
<summary>Red de seguridad: ver código completo (131 líneas)</summary>

```java
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse.BodyHandlers;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Executors;

public class Recursos {
    static final HttpClient cliente = HttpClient.newHttpClient();
    static final List<byte[]> historial = new ArrayList<>();          // crece sin fin
    static final Map<Integer, byte[]> recientes = Collections.synchronizedMap(
        new LinkedHashMap<>() {                                       // como máximo 200
            protected boolean removeEldestEntry(Map.Entry<Integer, byte[]> e) { return size() > 200; }
        });
    static int visitas;
    static volatile String guardado;
    static int fallosSeguidos;
    static long abiertoHasta;
    static volatile int demora = 100;                                  // la usa el banco

    public static void main(String[] args) throws Exception {
        var s = HttpServer.create(new InetSocketAddress(8080), 1000);
        if (args.length > 0 && args[0].equals("banco")) {
            banco(s);
            return;
        }
        // 20 hilos, como un servidor web clásico con un límite
        s.setExecutor(Executors.newFixedThreadPool(20));

        s.createContext("/productos", h -> responde(h, 200, "[\"caja\"]"));

        // PROCESADOR
        s.createContext("/informe", h -> responde(h, 200, calcula()));
        s.createContext("/informe-guardado", h -> {
            if (guardado == null) guardado = calcula();
            responde(h, 200, guardado);
        });

        // MEMORIA
        s.createContext("/fuga", h -> {
            synchronized (historial) {
                historial.add(new byte[100_000]);
                responde(h, 200, "guardados " + historial.size());
            }
        });
        s.createContext("/limitado", h -> {
            synchronized (recientes) { recientes.put(visitas++, new byte[100_000]); }
            responde(h, 200, "guardados " + recientes.size());
        });

        // SERVICIO EXTERNO
        s.createContext("/pago", h -> responde(h, 200, cobrar(Duration.ofSeconds(60))));
        s.createContext("/pago-limite", h -> {
            var r = cobrar(Duration.ofMillis(300));
            responde(h, r.equals("cobrado") ? 200 : 503, r);
        });
        s.createContext("/pago-corte", h -> {
            synchronized (Recursos.class) {
                if (System.currentTimeMillis() < abiertoHasta) {
                    responde(h, 503, "banco no disponible");           // ni lo intenta
                    return;
                }
            }
            var r = cobrar(Duration.ofMillis(300));
            synchronized (Recursos.class) {
                fallosSeguidos = r.equals("cobrado") ? 0 : fallosSeguidos + 1;
                if (fallosSeguidos >= 5) abiertoHasta = System.currentTimeMillis() + 2000;
            }
            responde(h, r.equals("cobrado") ? 200 : 503, r);
        });
        s.start();
        System.out.println("Recursos lista en el puerto 8080");
    }

    // Trabajo de procesador: contar números primos, probando divisor por divisor
    static String calcula() {
        int primos = 0;
        for (int n = 2; n < 150_000; n++) {
            if (esPrimo(n)) primos++;
        }
        return "primos " + primos;
    }

    static boolean esPrimo(int n) {
        for (int d = 2; d * d <= n; d++) {
            if (n % d == 0) return false;
        }
        return true;
    }

    static String cobrar(Duration limite) {
        var pedido = HttpRequest.newBuilder(URI.create("http://banco:8080/cobrar")).timeout(limite).build();
        try {
            return cliente.send(pedido, BodyHandlers.ofString()).body();
        } catch (java.net.http.HttpTimeoutException e) {
            return "el banco no respondió a tiempo";
        } catch (java.io.IOException | InterruptedException e) {
            return "no se pudo hablar con el banco";
        }
    }

    // El banco de mentira: tarda lo que se le diga con /demora?ms=3000
    static void banco(HttpServer s) {
        s.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
        s.createContext("/cobrar", h -> {
            try { Thread.sleep(demora); }
            catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            responde(h, 200, "cobrado");
        });
        s.createContext("/demora", h -> {
            demora = Integer.parseInt(h.getRequestURI().getQuery().substring(3));
            responde(h, 200, "el banco ahora tarda " + demora + " ms");
        });
        s.start();
    }

    static void responde(HttpExchange h, int codigo, String cuerpo) throws java.io.IOException {
        var b = cuerpo.getBytes();
        h.sendResponseHeaders(codigo, b.length);
        h.getResponseBody().write(b);
        h.close();
    }
}
```

</details>

Guarda esto como `compose.yaml`. La aplicación recibe **un** procesador y 128 MB de memoria para Java:

```yaml
services:
  app:
    image: eclipse-temurin:25-jdk
    command: java -Xmx128m -Xlog:gc -XX:+ExitOnOutOfMemoryError /app/Recursos.java
    volumes: ['./Recursos.java:/app/Recursos.java:ro']
    ports: ['127.0.0.1:8080:8080']
    cpus: ${CPUS:-1}
    healthcheck:
      test: ['CMD', 'bash', '-c', 'exec 3<>/dev/tcp/localhost/8080']
      interval: 2s
      retries: 30
    depends_on:
      banco: { condition: service_healthy }
  banco:
    image: eclipse-temurin:25-jdk
    command: java /app/Recursos.java banco
    volumes: ['./Recursos.java:/app/Recursos.java:ro']
    ports: ['127.0.0.1:8081:8080']
    healthcheck:
      test: ['CMD', 'bash', '-c', 'exec 3<>/dev/tcp/localhost/8080']
      interval: 2s
      retries: 30
  k6:
    image: grafana/k6:2.4.0
    profiles: [carga]
    volumes: ['./pruebas:/pruebas:ro']
    depends_on:
      app: { condition: service_healthy }
```

La prueba de un solo tipo de petición, `pruebas/carga.js`:

```javascript
import http from 'k6/http';
import { check } from 'k6';

export const options = {
  vus: Number(__ENV.USUARIOS || 1),
  duration: '10s',
  thresholds: { http_req_failed: ['rate<0.01'], http_req_duration: ['p(95)<300'] },
};

export default function () {
  const r = http.get(`http://app:8080/${__ENV.RUTA || 'productos'}`);
  check(r, { 'responde 200': (x) => x.status === 200 });
}
```

Y la prueba con dos grupos a la vez, `pruebas/mezcla.js`:

```javascript
import http from 'k6/http';
import { sleep } from 'k6';

// Dos grupos a la vez: unos pagan y otros solo miran productos
export const options = {
  scenarios: {
    pagan: { executor: 'constant-vus', vus: 30, duration: '10s', exec: 'pagar' },
    miran: { executor: 'constant-vus', vus: 10, duration: '10s', exec: 'mirar' },
  },
  thresholds: {
    'http_req_duration{scenario:miran}': ['p(95)<300'],
    'http_req_duration{scenario:pagan}': ['p(95)<1000'],
  },
  summaryTrendStats: ['med', 'p(95)', 'max'],
};

export function pagar() {
  http.get(`http://app:8080/${__ENV.PAGO || 'pago'}`);
  sleep(0.1);
}

export function mirar() {
  http.get('http://app:8080/productos');
  sleep(0.1);
}
```

**Ejemplo 2 · Un informe que calcula**

```bash
docker compose up -d --wait
docker compose run --rm -e RUTA=informe -e USUARIOS=20 k6 run --quiet /pruebas/carga.js
```

```salida
    http_reqs......................: 1052   103.212725/s
```

Mientras corre, abre otra terminal y mira el consumo:

```bash
docker stats --no-stream
```

```salida
carga-recursos-app-1   99.84%   134.3MiB / 7.835GiB
```

Lo importante es el porcentaje: la aplicación está usando todo su procesador.

**Ejemplo 3 · Gastar menos o tener más**

```bash
docker compose run --rm -e RUTA=informe-guardado -e USUARIOS=20 k6 run --quiet /pruebas/carga.js
export CPUS=2
docker compose up -d --wait app
docker compose run --rm -e RUTA=informe -e USUARIOS=20 k6 run --quiet /pruebas/carga.js
unset CPUS
docker compose up -d --wait app
```

| Prueba | Por segundo | p95 |
|---|---|---|
| Calcular cada vez, 1 procesador | 103 | 297 ms |
| Calcular cada vez, 2 procesadores | 203 | 150 ms |
| Resultado guardado, 1 procesador | 12.877 | 4 ms |

El doble de procesador dio el doble. No repetir el cálculo dio **más de cien veces**.

#### Comprueba que funciona

`docker stats` marca cerca del 100 % y con 2 procesadores las respuestas por segundo suben casi al doble.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El procesador al máximo», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si tu computador solo tiene un procesador libre, `CPUS=2` no mejorará. Guardar un resultado solo sirve si puede repetirse; si cambia, hay que decidir cada cuánto se renueva.

### Tema 2: Encontrar el código culpable · Integración · 25 min

#### Explicación

Saber que el procesador está lleno no dice **qué** lo llena. Para eso se usa un **perfilador**: mira muchas veces por segundo qué método se está ejecutando.

Java trae uno, **Java Flight Recorder** (JFR). Se enciende sobre la aplicación en marcha con la herramienta `jcmd`, sin reiniciarla.

Grábalo **con la carga puesta**. Sin peticiones solo verás una aplicación esperando.

#### Ejemplos

```animacion
pc06-perfil
```

**Ejemplo 1 · Grabar 10 segundos bajo carga**

En una terminal, una prueba de 30 segundos:

```bash
docker compose run --rm -e RUTA=informe -e USUARIOS=40 k6 run --quiet --duration 30s --vus 40 /pruebas/carga.js
```

En otra terminal, espera unos segundos y graba:

```bash
docker compose exec app jcmd 1 JFR.start duration=10s settings=profile filename=/tmp/cpu.jfr
```

**Ejemplo 2 · Leer la grabación**

Pasados 15 segundos:

```bash
docker compose exec app jfr view hot-methods /tmp/cpu.jfr
```

```salida
Method                                   Samples Percent
---------------------------------------- ------- -------
Recursos.esPrimo(int)                        206  97.63%
```

El 97 % de las muestras cayó en `esPrimo`. Ahí se optimiza; tocar cualquier otra cosa no cambiaría nada que se note.

#### Comprueba que funciona

`esPrimo` aparece en la primera fila con la gran mayoría de las muestras.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Encontrar el código culpable», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `No events found` significa que grabaste sin carga o que aún no había terminado. Repite con la prueba de 30 segundos en marcha.

### Tema 3: La memoria que no se libera · Integración · 30 min

#### Explicación

Java limpia sola la memoria que ya nadie usa. Esa limpieza se llama **recolector de basura**. Pero no puede borrar lo que el programa **sigue guardando**.

Una lista a la que siempre se añade y nunca se quita es una **fuga**. Todo va bien, incluso rápido, hasta que la memoria se llena y la aplicación muere.

Se detecta mirando qué ocupa memoria **dos veces**, con peticiones en medio. Lo que crece sin parar es el sospechoso.

#### Ejemplos

```animacion
pc06-memoria
```

**Ejemplo 1 · Ver crecer la memoria**

```bash
docker compose restart app
docker compose up -d --wait app
for i in $(seq 1 200); do curl -s -o /dev/null localhost:8080/fuga; done
docker compose exec app jcmd 1 GC.class_histogram | head -4
for i in $(seq 1 200); do curl -s -o /dev/null localhost:8080/fuga; done
docker compose exec app jcmd 1 GC.class_histogram | head -4
```

```salida
 num     #instances         #bytes  class name (module)
   1:         33851       22052960  [B (java.base@25.0.5.1)
 num     #instances         #bytes  class name (module)
   1:         34097       42058328  [B (java.base@25.0.5.1)
```

`[B` son listas de bytes. Crecieron 20 MB con 200 peticiones: 100 KB por cada una.

**Ejemplo 2 · Hasta que revienta**

```bash
docker compose run --rm -e RUTA=fuga -e USUARIOS=10 k6 run --quiet /pruebas/carga.js
docker compose ps -a
docker compose logs app | grep -E "Pause Full|OutOfMemory" | tail -3
```

```salida
carga-recursos-app-1   Exited (3)
[3.779s][info][gc] GC(15) Pause Full (Allocation Failure) 119M->119M(123M) 18.203ms
Terminating due to java.lang.OutOfMemoryError: Java heap space
```

`119M->119M` quiere decir que limpió y no recuperó nada. La prueba de carga mostrará errores desde ese momento.

**Ejemplo 3 · La versión con límite**

```bash
docker compose up -d --wait app
docker compose run --rm -e RUTA=limitado -e USUARIOS=10 k6 run --quiet /pruebas/carga.js
```

```salida
    ✓ 'p(95)<300' p(95)=4.61ms
    http_req_failed................: 0.00% 0 out of 59267
```

Guarda solo los 200 elementos más recientes, así que la memoria no pasa de unos 20 MB de datos.

#### Comprueba que funciona

Con `fuga` la aplicación termina con `Exited (3)` y con `limitado` aguanta decenas de miles de peticiones sin errores.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «La memoria que no se libera», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si la aplicación no muere, revisa que el comando lleve `-Xmx128m`. Para volver a encenderla: `docker compose up -d --wait app`.

### Tema 4: Un servicio externo lento · Integración · 25 min

#### Explicación

Tu aplicación depende de otros: un banco, un correo, un mapa. Si uno se vuelve lento, el hilo que espera su respuesta queda **ocupado sin hacer nada**.

Esta aplicación atiende con 20 hilos, como un servidor con un máximo. Cuando los 20 esperan al banco, nadie puede atender **ninguna otra cosa**.

Por eso un fallo ajeno puede tumbar páginas que no tienen nada que ver con él.

#### Ejemplos

```animacion
pc06-externo
```

**Ejemplo 1 · El día normal**

30 usuarios pagan y 10 miran productos. El banco tarda 100 ms:

```bash
docker compose run --rm -e PAGO=pago k6 run --quiet /pruebas/mezcla.js
```

```salida
    ✓ 'p(95)<300' p(95)=5.06ms
    ✓ 'p(95)<1000' p(95)=114.39ms
```

La primera línea es de quienes miran y la segunda de quienes pagan.

**Ejemplo 2 · El banco se vuelve lento**

El banco permite cambiar su demora desde tu computador:

```bash
curl -s "localhost:8081/demora?ms=3000"; echo
docker compose run --rm -e PAGO=pago k6 run --quiet /pruebas/mezcla.js
```

```salida
    ✗ 'p(95)<300' p(95)=3.04s
    ✗ 'p(95)<1000' p(95)=6.26s
```

Mirar productos pasó de 5 milisegundos a **3 segundos**, y esa petición ni siquiera habla con el banco.

#### Comprueba que funciona

Las dos líneas quedan en rojo después de subir la demora.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Un servicio externo lento», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** comprueba la demora repitiendo el `curl`. Si la primera prueba ya sale en rojo, puede quedar la demora anterior: ponla en `ms=100`.

### Tema 5: Límite de espera y cortacircuitos · Máster · 35 min

#### Explicación

La primera protección es un **límite de espera** (*timeout*): si el banco no contesta en 300 ms, se deja de esperar y se responde que no se pudo.

La segunda es un **cortacircuitos** (*circuit breaker*): tras 5 fallos seguidos deja de llamar durante 2 segundos y contesta de inmediato. Después vuelve a probar.

Ninguna de las dos arregla el banco. Los pagos seguirán fallando, pero **el resto de la tienda sigue funcionando**.

El de este ejemplo es una versión corta para entender la idea. En proyectos reales se usa una librería como Resilience4j.

#### Ejemplos

```animacion
pc06-corte
```

**Ejemplo 1 · Con el banco todavía lento**

```bash
docker compose restart app
docker compose up -d --wait app
docker compose run --rm -e PAGO=pago-limite k6 run --quiet /pruebas/mezcla.js
docker compose restart app
docker compose up -d --wait app
docker compose run --rm -e PAGO=pago-corte k6 run --quiet /pruebas/mezcla.js
curl -s "localhost:8081/demora?ms=100"; echo
```

| Con el banco a 3 s | Productos (p95) | Peticiones por segundo |
|---|---|---|
| Sin protección | 3,04 s | 10 |
| Con límite de 300 ms | 149 ms | 122 |
| Límite y cortacircuitos | 157 ms (la mitad en 1 ms) | 335 |

```salida
    ✓ 'p(95)<300' p(95)=157.32ms
    ✓ 'p(95)<1000' p(95)=285.56ms
    http_req_failed................: 73.77% 2498 out of 3386
```

Muchos errores son **lo esperado**: son los pagos rechazados mientras el banco está mal. Hay que mostrarlos con un mensaje claro y no perder el pedido.

#### Comprueba que funciona

Con protección, la línea de productos vuelve a verde aunque el banco siga lento.

**Si no ves eso:** confirma que escribiste `PAGO=pago-limite` o `PAGO=pago-corte`. Al terminar, apaga todo con `docker compose down`.

**Rompe y comprueba · 2 min:** quita `PAGO=pago-limite` y `PAGO=pago-corte` mientras el banco sigue lento y lanza `pruebas/mezcla.js`. Los hilos ocupados esperando al banco terminan degradando también el endpoint de productos; al reactivar la protección, productos vuelve a verde.

### Tema 6: Carga distribuida: cuando el cuello de botella es el generador · Integración · 40 min

#### Explicación

A veces una prueba se estanca en 400 peticiones por segundo y el servidor está al 20 % de CPU: el cuello de botella no es tu aplicación, sino la propia máquina que genera la carga (puertos efímeros agotados, CPU al 100 % o ancho de banda saturado).

La **carga distribuida** separa un coordinador (*master*) que agrega las métricas y varios nodos generadores (*workers*) que disparan en paralelo —por ejemplo con `locust --master` / `--worker` o k6 Operator en Kubernetes—. Nunca promedies percentiles por separado: consolida las muestras o histogramas en un único `p95`.

#### Ejemplos

```animacion
pc6-distribuida
```

Este laboratorio en Python reproduce el patrón de dos generadores (`worker-1` y `worker-2`) disparando en paralelo y consolidando todas las muestras para calcular un `p95` global exacto.

`distribuida.py`

```python
import concurrent.futures, http.server, threading, time, urllib.request

class Handler(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        self.send_response(200); self.end_headers(); self.wfile.write(b"ok")

srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler)
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

def worker(wid, n):
    lat = []
    for _ in range(n):
        t0 = time.perf_counter()
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/") as r:
            r.read()
        lat.append((time.perf_counter() - t0) * 1000)
    return wid, len(lat), lat

with concurrent.futures.ThreadPoolExecutor(max_workers=2) as ex:
    res = list(ex.map(lambda w: worker(w, 40), ["worker-1", "worker-2"]))

todas = sorted(x for _, _, l in res for x in l)
p95 = todas[int(len(todas) * 0.95) - 1]
for wid, count, _ in res:
    print(f"{wid}: {count} peticiones")
print(f"Consolidado: total={len(todas)}, p95={p95:.2f}ms")
srv.shutdown()
```

```bash
python3 distribuida.py
```

```salida
worker-1: 40 peticiones
worker-2: 40 peticiones
Consolidado: total=80, p95=0.47ms
```

#### Comprueba que funciona

1. Ejecuta `python3 distribuida.py` y verifica que ambos workers suman `total=80` con un único `p95` consolidado.
2. **Rompe y comprueba · 2 min:** añade `worker-3` y `worker-4` con `max_workers=4` y vuelve a ejecutar. El total debe subir a `160` peticiones repartidas entre los cuatro generadores.

**Si no ves eso:** en pruebas reales con varios servidores generadores, vigila siempre el uso de CPU y memoria del propio generador: si supera el 80 %, añade otro worker antes de sacar conclusiones sobre la API.

### Tema 7: Probar detrás de un balanceador de carga y comprobar el reparto · Integración · 40 min

#### Explicación

En producción raramente corre una sola instancia de tu API: un **balanceador de carga** (Nginx, HAProxy, ALB) reparte el tráfico entre varias réplicas y saca de rotación a cualquier nodo que deje de responder su chequeo de salud (*health check*).

Al hacer pruebas de carga detrás de un balanceador, debes verificar dos cosas: que el tráfico se reparta de forma equilibrada (si *sticky sessions* o *keep-alive* concentran todo en una réplica, escalar no sirve) y que apagar un nodo en mitad de la prueba no dispare errores `502`.

#### Ejemplos

```animacion
pc6-balanceador
```

`balanceador.mjs`

```javascript
import http from 'node:http';

const crearBackend = (nombre) => {
  const s = http.createServer((_, res) => { res.writeHead(200); res.end(nombre); });
  return new Promise((r) => s.listen(0, '127.0.0.1', () => r({ nombre, srv: s, port: s.address().port, vivo: true })));
};

const backends = [await crearBackend('backend-1'), await crearBackend('backend-2')];
let idx = 0;

const lb = http.createServer(async (req, res) => {
  const vivos = backends.filter((b) => b.vivo);
  const destino = vivos[idx++ % vivos.length];
  const r = await fetch(`http://127.0.0.1:${destino.port}/`);
  res.writeHead(200);
  res.end(await r.text());
});
await new Promise((r) => lb.listen(0, '127.0.0.1', r));
const lbUrl = `http://127.0.0.1:${lb.address().port}/`;

async function probar(etiqueta) {
  const conteo = {};
  for (let i = 0; i < 40; i++) {
    const quien = await (await fetch(lbUrl)).text();
    conteo[quien] = (conteo[quien] || 0) + 1;
  }
  console.log(etiqueta, JSON.stringify(conteo));
}

await probar('Ambos activos:');
backends[1].vivo = false;
await probar('Con backend-2 caido:');
lb.closeAllConnections(); lb.close();
backends.forEach((b) => { b.srv.closeAllConnections(); b.srv.close(); });
```

```bash
node balanceador.mjs
```

```salida
Ambos activos: {"backend-1":20,"backend-2":20}
Con backend-2 caido: {"backend-1":40}
```

#### Comprueba que funciona

1. Ejecuta `node balanceador.mjs` y comprueba el reparto `20 / 20` con ambos nodos y `40` hacia `backend-1` al caer `backend-2`.
2. **Rompe y comprueba · 2 min:** fija `const destino = vivos[0];` (sin `idx++ % vivos.length`) y vuelve a ejecutar. Verás `{"backend-1":40}` incluso con dos nodos vivos, demostrando un desbalanceo que desperdicia la segunda réplica.

**Si no ves eso:** asegúrate de ejecutar con Node.js 22 y extensión `.mjs`.

---

## Autoevaluación del capítulo

```practica
id: pc06-fuga
pregunta: La aplicación responde rápido durante horas y de pronto muere. ¿Qué revisas primero?
opciones:
- Los índices
- [x] La memoria, comparando qué crece con el tiempo
- El tamaño del pool
- El número de usuarios de la prueba
pista: Rápido hasta el último momento.
paso: Lo que se acumula no frena hasta que se llena.
paso: Dos fotos de la memoria muestran qué crece.
```

```practica
id: pc06-banco
pregunta: Un proveedor externo se vuelve lento y tu página principal, que no lo usa, también. ¿Por qué?
opciones:
- [x] Los hilos están todos ocupados esperando al proveedor
- La base de datos está sin índice
- El proveedor usa tu procesador
- Es casualidad
pista: Cuántos hilos hay.
paso: Cada espera retiene un hilo.
paso: Sin hilos libres no se atiende nada más.
```

```practica
id: pc06-perfil
pregunta: El perfilador muestra que el 97 % del tiempo está en un método. ¿Qué haces?
opciones:
- Optimizar otros métodos primero
- [x] Optimizar o evitar ese método y volver a medir
- Añadir memoria
- Ignorarlo
pista: Dónde está casi todo el tiempo.
paso: Mejorar lo que pesa 3 % casi no cambia nada.
paso: Después de cambiar se mide otra vez.
```

## Qué sigue

Continúa con [Módulo 7: Proyecto final](/curso/pruebas-carga/7): comprobar si una tienda aguanta 1.000 usuarios.
