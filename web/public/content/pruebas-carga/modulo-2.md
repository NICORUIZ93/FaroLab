# Módulo 2: Tipos de prueba: humo, carga, estrés, picos y resistencia

**Objetivo:** saber qué pregunta responde cada tipo de prueba, escribirlas en k6, distinguir el modelo abierto del cerrado y leer cómo se recupera una aplicación.

**Para practicar:** la carpeta `~/labs/carga` del capítulo 1, con `Tienda.java`, `compose.yaml` y la carpeta `pruebas`. Todos los comandos se ejecutan desde ahí.

**Vienes de:** [Módulo 1: Cómo leer los resultados](/curso/pruebas-carga/1).

## Aprende construyendo

### Tema 1: Prueba de humo · Fundamentos · 15 min

#### Explicación

No existe «la» prueba de carga. Hay varias y cada una responde una pregunta distinta. La primera es la de **humo** (*smoke test*): ¿funciona con casi nada de carga?

Usa un usuario durante unos segundos. Sirve para descubrir que la dirección está mal o que la aplicación no arrancó, antes de gastar diez minutos en una prueba grande.

En k6 cada tipo se describe como un **escenario**: cuántos usuarios hay, cómo cambian y durante cuánto tiempo. El **ejecutor** (`executor`) es la regla que sigue el escenario.

#### Ejemplos

```animacion
pc02-humo
```

**Ejemplo 1 · Todos los tipos en un archivo**

Guarda esto como `pruebas/tipos.js`. La variable `TIPO` elige cuál ejecutar; las irás usando una a una:

<details>
<summary>Red de seguridad: ver código completo (50 líneas)</summary>

```javascript
import http from 'k6/http';
import exec from 'k6/execution';

const abierto = (rate, duration) => ({
  executor: 'constant-arrival-rate', rate, duration,
  timeUnit: '1s', preAllocatedVUs: 50, maxVUs: 400,
});

const escenarios = {
  humo: { executor: 'constant-vus', vus: 1, duration: '10s' },
  carga: { executor: 'ramping-vus', stages: [
    { duration: '10s', target: 4 },      // subir de a poco
    { duration: '20s', target: 4 },      // sostener
    { duration: '5s', target: 0 },       // bajar
  ] },
  cerrado: { executor: 'constant-vus', vus: 80, duration: '20s' },
  ritmo: abierto(Number(__ENV.RITMO || 30), '20s'),
  pico: { executor: 'ramping-arrival-rate', startRate: 20, timeUnit: '1s',
    preAllocatedVUs: 100, maxVUs: 600, stages: [
    { duration: '10s', target: 20 },
    { duration: '1s', target: 120 },
    { duration: '5s', target: 120 },     // el pico
    { duration: '1s', target: 20 },
    { duration: '23s', target: 20 },
  ] },
  resistencia: abierto(50, '60s'),
};

const tipo = __ENV.TIPO || 'humo';
export const options = {
  scenarios: { [tipo]: escenarios[tipo] },
  summaryTrendStats: ['med', 'p(95)', 'max'],
  thresholds: tipo !== 'pico' ? {} : {
    'http_req_duration{fase:antes}': ['p(95)<300'],
    'http_req_duration{fase:pico}': ['p(95)<300'],
    'http_req_duration{fase:cola}': ['p(95)<300'],
    'http_req_duration{fase:recuperado}': ['p(95)<300'],
  },
};

function fase() {
  const s = exec.instance.currentTestRunDuration / 1000;
  if (s < 10) return 'antes';
  if (s < 17) return 'pico';
  return s < 30 ? 'cola' : 'recuperado';
}

export default function () {
  http.get(`http://tienda:8080/${__ENV.RUTA || 'reporte'}`, { tags: { fase: fase() } });
}
```

</details>

**Ejemplo 2 · Añade a la tienda la dirección que usarás al final**

Pega estas líneas en `Tienda.java`, antes de `s.start();`:

```java
        var basura = new java.util.ArrayList<byte[]>();
        s.createContext("/fuga", h -> {
            synchronized (basura) { basura.add(new byte[100_000]); }   // nunca se borra
            var rt = Runtime.getRuntime();
            var usados = (rt.totalMemory() - rt.freeMemory()) / 1_000_000;
            responde(h, "{\"mb\":" + usados + "}");
        });
```

**Ejemplo 3 · La prueba de humo**

```bash
unset CUPOS
docker compose up -d --force-recreate --wait tienda
docker compose run --rm -e TIPO=humo k6 run --quiet /pruebas/tipos.js
```

```salida
http_req_duration..............: med=102.3ms  p(95)=103.62ms max=167.26ms
http_req_failed................: 0.00%  0 out of 97
http_reqs......................: 97     9.66941/s
```

#### Comprueba que funciona

`http_req_failed` debe ser 0 %. Si el humo falla, no sigas con las demás.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Prueba de humo», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `connection refused` significa que la tienda está apagada. Errores 404 significan que la dirección no existe: revisa `RUTA` y `Tienda.java`.

---

### Tema 2: Prueba de carga · Aplicación · 20 min

#### Explicación

La prueba de **carga** (*load test*) responde: ¿aguanta el día normal? Se usa el número de usuarios que esperas de verdad, no el máximo que se te ocurra.

No se lanzan todos de golpe. Se **sube** de a poco, se **sostiene** y se **baja**. Subir despacio deja que la aplicación caliente: Java, por ejemplo, va optimizando el código mientras se usa.

En `tipos.js` esto es `ramping-vus` con tres etapas (`stages`): 10 segundos de subida hasta 4 usuarios, 20 sostenidos y 5 de bajada.

En la vida real el tramo sostenido dura varios minutos; aquí es corto para que no esperes.

#### Ejemplos

```animacion
pc02-carga
```

**Ejemplo 1 · La carga normal**

```bash
docker compose run --rm -e TIPO=carga k6 run --quiet /pruebas/tipos.js
```

```salida
http_req_duration..............: med=101.51ms p(95)=102.63ms max=106.11ms
http_reqs......................: 1106   31.532739/s
vus_max........................: 4      min=4         max=4
```

Salen 31 por segundo y no 40 porque el promedio incluye la subida y la bajada.

#### Comprueba que funciona

El `p(95)` debe seguir cerca de 100 ms: 4 usuarios caben en los 4 cupos.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Prueba de carga», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el tiempo se dispara, algo más está usando tu computador o quedaron otras pruebas en marcha. Revisa con `docker ps`.

---

### Tema 3: Prueba de estrés y el modelo abierto · Integración · 25 min

#### Explicación

La prueba de **estrés** busca el punto de rotura: ¿qué pasa por encima de lo esperado? Para eso hay que entender dos formas de generar carga.

En el **modelo cerrado** hay usuarios fijos y cada uno espera su respuesta antes de pedir otra. Si la aplicación se frena, los usuarios piden menos. La prueba afloja sola.

En el **modelo abierto** los pedidos llegan a un ritmo fijo, contesten o no. Así llega la gente desde internet: nadie deja de entrar porque tu servidor esté lento.

Para estrés usa el abierto: `constant-arrival-rate`, donde `rate` es pedidos por segundo. k6 crea usuarios según los necesite, hasta `maxVUs`.

#### Ejemplos

```animacion
pc02-estres
```

**Ejemplo 1 · Antes y después del límite**

La tienda aguanta 40 reportes por segundo. Prueba a 38 y a 50:

```bash
docker compose run --rm -e TIPO=ritmo -e RITMO=38 k6 run --quiet /pruebas/tipos.js
docker compose run --rm -e TIPO=ritmo -e RITMO=50 k6 run --quiet /pruebas/tipos.js
```

```salida
http_req_duration..............: med=101.1ms  p(95)=101.4ms  max=116.75ms
http_reqs......................: 760    37.856653/s

http_req_duration..............: med=1.9s p(95)=3.08s max=3.22s
http_reqs......................: 922    39.699557/s
dropped_iterations.............: 79     3.401589/s
```

Con 38 todo va perfecto. Con 50 llegan 10 de más cada segundo, se amontonan y el tiempo crece mientras dure la prueba.

`dropped_iterations` son pedidos que k6 no alcanzó a lanzar porque todos sus usuarios estaban esperando. Si aparece, la carga real fue menor que la pedida.

**Ejemplo 2 · La misma tienda con 80 usuarios en modelo cerrado**

```bash
docker compose run --rm -e TIPO=cerrado k6 run --quiet /pruebas/tipos.js
docker compose run --rm -e TIPO=ritmo -e RITMO=80 k6 run --quiet /pruebas/tipos.js
```

```salida
http_req_duration..............: med=2s p(95)=2.01s max=2.01s
http_reqs......................: 872    39.784359/s

http_req_duration..............: med=5.48s p(95)=9.99s max=10.04s
dropped_iterations.............: 408    13.579734/s
```

La tienda es la misma. El modelo cerrado muestra esperas estables; el abierto muestra que la fila crece sin parar. Si pruebas solo en cerrado, creerás que estás mejor de lo que estás.

#### Comprueba que funciona

A 38 el tiempo se queda en 100 ms; a 50 supera el segundo aunque no haya errores.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Prueba de estrés y el modelo abierto», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si a 38 ya se dispara, tu computador genera la carga y atiende la tienda a la vez y no le alcanza. Cierra otros programas.

---

### Tema 4: Prueba de picos y recuperación · Integración · 20 min

#### Explicación

La prueba de **picos** (*spike test*) imita una promoción o una noticia: la carga se multiplica en un segundo y vuelve a bajar. La pregunta importante es cuánto tarda en recuperarse.

Aquí el ritmo pasa de 20 a 120 por segundo durante 5 segundos. La prueba marca cada pedido con una etiqueta `fase` según el momento en que salió.

Un umbral por etiqueta, como `http_req_duration{fase:pico}`, hace que k6 muestre los tiempos de cada fase por separado.

#### Ejemplos

```animacion
pc02-pico
```

**Ejemplo 1 · El pico**

```bash
docker compose run --rm -e TIPO=pico k6 run --quiet /pruebas/tipos.js
```

```salida
{ fase:antes }...............: med=101.05ms p(95)=101.41ms max=104.15ms
{ fase:pico }................: med=3.9s     p(95)=7.01s    max=7.14s
{ fase:cola }................: med=3.85s    p(95)=6.75s    max=7.07s
{ fase:recuperado }..........: med=100.93ms p(95)=363.02ms max=602.13ms
```

El pico duró unos 7 segundos, pero el daño siguió en la fase `cola`, con la carga ya de vuelta en 20.

La cuenta lo explica: se juntaron unos 480 pedidos esperando. Después sobran 40 − 20 = 20 cupos de atención por segundo, así que vaciar la fila toma más de 20 segundos.

Ni siquiera la fase `recuperado` cumple la meta: todavía quedaba fila cuando empezó.

#### Comprueba que funciona

`antes` cumple, `pico` y `cola` no. Tus tiempos variarán, pero la `cola` debe seguir lenta.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Prueba de picos y recuperación», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si todo sale en verde, la tienda quedó con `CUPOS=50`. Ejecuta `unset CUPOS` y vuelve a crearla.

---

### Tema 5: Prueba de resistencia · Máster · 25 min

#### Explicación

La prueba de **resistencia** (*soak test*) mantiene una carga normal durante horas. Busca problemas que solo aparecen con el tiempo: memoria que no se libera, conexiones que no se cierran o discos que se llenan.

La dirección `/fuga` guarda 100.000 bytes en cada pedido y nunca los borra. Es una **fuga de memoria** hecha a propósito, y responde cuántos megabytes está usando Java.

La trampa es que los tiempos se ven perfectos hasta que la memoria se acaba. En esta prueba no basta mirar k6: hay que mirar la memoria.

#### Ejemplos

```animacion
pc02-resistencia
```

**Ejemplo 1 · Memoria antes, un minuto de carga y memoria después**

```bash
docker compose up -d --force-recreate --wait tienda
curl -s localhost:8080/fuga; echo
docker compose run --rm -e TIPO=resistencia -e RUTA=fuga k6 run --quiet /pruebas/tipos.js
curl -s localhost:8080/fuga; echo
```

```salida
{"mb":28}
http_req_duration..............: med=990.51µs p(95)=1.73ms max=30.95ms
http_req_failed................: 0.00%  0 out of 3001
{"mb":333}
```

El `p(95)` no llega a 2 milisegundos y no hay errores. Sin embargo, la memoria creció unos 300 MB en un minuto, que es `3.000 pedidos × 100.000 bytes`.

A ese ritmo, por cuenta y sin haberlo ejecutado hasta el final, 2 GB se llenan en unos 7 minutos. Una prueba de un minuto habría dado el visto bueno.

Para vigilar la memoria mientras corre, abre otra terminal y ejecuta `docker stats`. Al terminar, `docker compose down`.

#### Comprueba que funciona

El segundo número debe ser unos 300 más que el primero.

**Si no ves eso:** si no crece, estás llamando a otra dirección. Revisa que escribiste `-e RUTA=fuga`.

**Rompe y comprueba · 2 min:** cambia `-e RUTA=fuga` por una ruta sin fuga y vuelve a medir la memoria antes y después. El segundo número ya no sube unos 300 MB, confirmando que la fuga venía del endpoint que retiene objetos en memoria.

## Autoevaluación del capítulo

```practica
id: pc02-tipo
pregunta: Mañana habrá una oferta que se anuncia a las 12:00 en punto. ¿Qué prueba es la más urgente?
opciones:
- Humo
- [x] Picos
- Resistencia
- Ninguna
pista: Piensa en cómo llega la gente.
paso: Todos entran casi al mismo tiempo.
paso: La prueba de picos mide la subida brusca y la recuperación.
```

```practica
id: pc02-modelo
pregunta: ¿Por qué el modelo cerrado puede esconder un problema?
opciones:
- Porque usa menos memoria
- [x] Porque cuando la aplicación se frena, los usuarios envían menos pedidos
- Porque no mide percentiles
- Porque solo sirve para Java
pista: Cada usuario espera antes de seguir.
paso: Respuestas lentas significan menos pedidos por segundo.
paso: La carga baja justo cuando la aplicación sufre.
```

```practica
id: pc02-fuga
pregunta: Cada pedido deja 50.000 bytes sin liberar y llegan 20 por segundo. ¿Cuánto se pierde en 10 minutos?
opciones:
- 1 MB
- 60 MB
- [x] 600 MB
- 6 GB
pista: Bytes por segundo y luego segundos.
paso: 50.000 por 20 es 1.000.000 de bytes por segundo.
paso: En 600 segundos son 600 MB.
```

## Qué sigue

Continúa con [Módulo 3: Escenarios parecidos a usuarios reales](/curso/pruebas-carga/3).
