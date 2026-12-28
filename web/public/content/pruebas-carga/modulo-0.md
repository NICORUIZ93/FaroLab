# Módulo 0: Tu primera prueba de carga

**Objetivo:** montar una tienda de práctica en tu computador, lanzarle usuarios con k6, ver cómo se atasca al subir de 1 a 50, encontrar la causa y demostrar el arreglo con números.

**Punto de partida (este curso empieza aquí, no necesitas ningún otro):**

1. **Instala Docker:** Docker Desktop en Windows y macOS (`winget install -e --id Docker.DockerDesktop` o `brew install --cask docker`), o Docker Engine con el plugin de Compose en Linux.
2. **Ábrelo** y comprueba en una terminal que `docker compose version` responde con un número de versión.
3. **No instales Java ni k6.** Los dos vienen dentro de contenedores, que son programas empaquetados con todo lo que necesitan.
4. **Crea la carpeta del curso** con `mkdir -p ~/labs/carga/pruebas` y entra con `cd ~/labs/carga`. Todos los comandos se ejecutan desde ahí.

En Windows usa la terminal Ubuntu de WSL. La primera vez, Docker descarga las imágenes y tarda varios minutos según tu conexión.

**Sigues con:** [Módulo 1: Cómo leer los resultados](/curso/pruebas-carga/1).

## Aprende construyendo

### Tema 1: La tienda que vamos a poner a prueba · Fundamentos · 15 min

#### Explicación

Una **prueba de carga** es pedirle muchas cosas a la vez a un programa para ver cómo responde antes de que lo hagan las personas de verdad.

Necesitas algo que probar. Vas a usar una tienda muy pequeña con dos direcciones: `/productos`, que responde de inmediato, y `/reporte`, que tarda 100 milisegundos en calcularse.

Además, la tienda solo calcula unos pocos reportes al mismo tiempo. Ese límite se llama `CUPOS` y vale 4. Los demás pedidos esperan su turno, como en una fila de banco con cuatro cajeros.

#### Ejemplos

```animacion
pc00-tienda
```

**Ejemplo 1 · Los dos archivos**

Guarda este programa como `Tienda.java` dentro de `~/labs/carga`:

```java
import com.sun.net.httpserver.*;
import java.net.InetSocketAddress;
import java.util.concurrent.*;

public class Tienda {
    // Cuántos reportes se pueden calcular al mismo tiempo
    static final int CUPOS = Integer.parseInt(System.getenv().getOrDefault("CUPOS", "4"));
    static final Semaphore cupos = new Semaphore(CUPOS, true);

    public static void main(String[] args) throws Exception {
        var s = HttpServer.create(new InetSocketAddress(8080), 1000);
        s.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
        s.createContext("/productos", h -> responde(h, "[\"caja\",\"sobre\"]"));
        s.createContext("/reporte", h -> {
            cupos.acquireUninterruptibly();
            try { Thread.sleep(100); }          // el reporte tarda 100 ms
            catch (InterruptedException e) { }
            finally { cupos.release(); }
            responde(h, "{\"total\":18000}");
        });
        s.start();
        System.out.println("Tienda lista con " + CUPOS + " cupos");
    }

    static void responde(HttpExchange h, String json) throws java.io.IOException {
        var b = json.getBytes();
        h.getResponseHeaders().set("Content-Type", "application/json");
        h.sendResponseHeaders(200, b.length);
        try (var o = h.getResponseBody()) { o.write(b); }
    }
}
```

Y este como `compose.yaml`, en la misma carpeta. Le dice a Docker que arranque la tienda y deja preparado k6, la herramienta que simulará a los usuarios:

```yaml
services:
  tienda:
    image: eclipse-temurin:25-jdk
    command: java /app/Tienda.java
    environment:
      CUPOS: ${CUPOS:-4}
    volumes: ['./Tienda.java:/app/Tienda.java:ro']
    ports: ['127.0.0.1:8080:8080']
    healthcheck:
      test: ['CMD', 'bash', '-c', 'exec 3<>/dev/tcp/localhost/8080']
      interval: 2s
      retries: 30
  k6:
    image: grafana/k6:2.4.0
    profiles: [carga]
    volumes: ['./pruebas:/pruebas:ro']
    depends_on:
      tienda: { condition: service_healthy }
```

**Ejemplo 2 · Enciéndela**

```bash
docker compose up -d --wait tienda
curl -s localhost:8080/productos; echo
```

```salida
["caja","sobre"]
```

#### Comprueba que funciona

Debes ver la lista con `caja` y `sobre`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «La tienda que vamos a poner a prueba», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** ejecuta `docker compose logs tienda`. Si dice que el puerto 8080 está ocupado, cierra el programa que lo use. Si no encuentra `Tienda.java`, revisa que estés dentro de `~/labs/carga`.

---

### Tema 2: Un solo usuario · Fundamentos · 15 min

#### Explicación

k6 ejecuta un archivo escrito en JavaScript. Cada **usuario virtual** repite la función una y otra vez: pide una página, comprueba la respuesta y vuelve a empezar.

El bloque `options` dice cuántos usuarios hay, cuánto dura la prueba y qué se considera aceptable. Esa última parte es el **umbral** (`thresholds`).

Aquí pedimos que el **p(95)** sea menor de 300 ms. Significa que 95 de cada 100 respuestas deben llegar antes de ese tiempo.

#### Ejemplos

```animacion
pc00-un-usuario
```

**Ejemplo 1 · La prueba**

Guarda este archivo como `pruebas/carga.js`:

```javascript
import http from 'k6/http';
import { check } from 'k6';

export const options = {
  vus: Number(__ENV.USUARIOS || 1),     // usuarios a la vez
  duration: '10s',
  summaryTrendStats: ['avg', 'med', 'p(95)', 'max'],
  thresholds: { http_req_duration: ['p(95)<300'] },
};

export default function () {
  const r = http.get(`http://tienda:8080/${__ENV.RUTA || 'productos'}`);
  check(r, { 'responde 200': (x) => x.status === 200 });
}
```

**Ejemplo 2 · Primero la página rápida y luego el reporte**

```bash
docker compose run --rm k6 run --quiet /pruebas/carga.js
docker compose run --rm -e RUTA=reporte k6 run --quiet /pruebas/carga.js
```

```salida
✓ 'p(95)<300' p(95)=305.39µs
http_reqs......................: 49456  4944.781265/s

✓ 'p(95)<300' p(95)=102.04ms
http_reqs......................: 99     9.836109/s
```

Son los dos renglones que importan de cada ejecución. `µs` son millonésimas de segundo. `http_reqs` es el total de pedidos y, al lado, cuántos por segundo.

#### Comprueba que funciona

El reporte debe rondar los 100 ms y unos 10 pedidos por segundo: un usuario no puede pedir más rápido si cada respuesta tarda la décima parte de un segundo. Tus cifras exactas serán distintas.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Un solo usuario», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si aparece `connection refused`, la tienda no está encendida; repite el `docker compose up` del tema anterior.

---

### Tema 3: Cincuenta usuarios y el primer atasco · Aplicación · 20 min

#### Explicación

Ahora suben a 50 usuarios a la vez. La tienda no cambió y el código tampoco. Lo único distinto es cuánta gente pide al mismo tiempo.

Antes de ejecutar, haz la cuenta. Hay 4 cupos y cada reporte ocupa uno durante 0,1 segundos. Salen como máximo `4 / 0,1 = 40` reportes por segundo.

Si hay 50 usuarios esperando y salen 40 por segundo, cada uno espera algo más de un segundo. A ese lugar donde todos se frenan se le llama **cuello de botella**.

#### Ejemplos

```animacion
pc00-atasco
```

**Ejemplo 1 · La misma prueba con 50 usuarios**

```bash
docker compose run --rm -e RUTA=reporte -e USUARIOS=50 k6 run --quiet /pruebas/carga.js
```

```salida
✗ 'p(95)<300' p(95)=1.3s
checks_succeeded...: 100.00% 446 out of 446
http_reqs......................: 446   39.52071/s
level=error msg="thresholds on metrics 'http_req_duration' have been crossed"
```

Fíjate en que **no hubo ningún error**: las 446 respuestas fueron correctas. Llegaron tarde. Por eso mirar solo los errores no sirve.

Y los 39,5 por segundo coinciden con la cuenta de 40.

#### Comprueba que funciona

Debes ver `✗` en el umbral y cerca de 40 pedidos por segundo.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Cincuenta usuarios y el primer atasco», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si salen unos 10 por segundo, faltó `-e USUARIOS=50` antes de la palabra `k6`.

---

### Tema 4: Arreglarlo y demostrarlo · Aplicación · 20 min

#### Explicación

Un arreglo de rendimiento solo cuenta si repites **la misma prueba** y el número mejora. Cambia una sola cosa cada vez; si cambias tres, no sabrás cuál sirvió.

El límite está en los cupos, así que los subimos a 50. La cuenta nueva es `50 / 0,1 = 500` reportes por segundo como máximo.

En un sistema real los cupos son conexiones a la base de datos o hilos de trabajo. Subirlos cuesta memoria y carga a la base, por eso no se ponen en un millón.

#### Ejemplos

```animacion
pc00-arreglo
```

**Ejemplo 1 · Más cupos, misma prueba**

```bash
export CUPOS=50
docker compose up -d --wait tienda
docker compose run --rm -e RUTA=reporte -e USUARIOS=50 k6 run --quiet /pruebas/carga.js
```

```salida
✓ 'p(95)<300' p(95)=108.48ms
checks_succeeded...: 100.00% 4866 out of 4866
http_reqs......................: 4866   482.657909/s
```

Con el mismo número de usuarios, la tienda pasó de 39 a 482 pedidos por segundo y el p(95) bajó de 1,3 s a 108 ms.

**El error más común:** escribir `CUPOS=50` delante de un solo comando. El siguiente `docker compose run` no lo recibe y vuelve a crear la tienda con 4 cupos, así que la prueba sale igual de mal. Con `export` el valor dura mientras la ventana siga abierta.

Al terminar, apaga todo y borra la variable:

```bash
docker compose down
unset CUPOS
```

#### Comprueba que funciona

El umbral vuelve a `✓`. Puedes confirmar los cupos con `docker compose logs tienda`, que debe decir `Tienda lista con 50 cupos`.

**Si no ves eso:** ejecuta `echo $CUPOS`. Si no muestra 50, repite el `export` en esa misma ventana.

**Rompe y comprueba · 2 min:** baja `CUPOS` a un valor menor (por ejemplo `export CUPOS=5`) y vuelve a correr `pruebas/carga.js` sin cambiar la prueba. El umbral vuelve a fallar porque la tienda se queda sin cupos; luego restaura `CUPOS=50` y repite para verlo volver a verde.

## Autoevaluación del capítulo

```practica
id: pc00-techo
pregunta: Hay 8 cupos y cada tarea ocupa uno durante 0,2 segundos. ¿Cuántas tareas por segundo salen como máximo?
opciones:
- 8
- 16
- [x] 40
- 160
pista: Cuántas veces por segundo se libera cada cupo.
paso: Cada cupo atiende 1 / 0,2 = 5 tareas por segundo.
paso: 8 cupos por 5 son 40.
```

```practica
id: pc00-sin-errores
pregunta: Una prueba termina con 100% de respuestas correctas y el umbral de tiempo en rojo. ¿Qué significa?
opciones:
- La prueba está mal escrita
- [x] Las respuestas fueron correctas pero llegaron demasiado tarde
- El servidor se cayó
- k6 perdió pedidos
pista: Son dos comprobaciones distintas.
paso: Los checks miran si la respuesta es correcta.
paso: El umbral mira cuánto tardó.
```

## Qué sigue

El siguiente capítulo del curso enseña a leer el resto de los números: promedio, mediana, percentiles y pedidos por segundo.
