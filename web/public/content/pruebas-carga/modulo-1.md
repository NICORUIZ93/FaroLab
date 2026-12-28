# Módulo 1: Cómo leer los resultados

**Objetivo:** entender cada número que muestra k6, saber por qué el promedio engaña, calcular cuántos usuarios representa una prueba y encontrar el punto en que la aplicación ya no rinde más.

**Para practicar:** la carpeta `~/labs/carga` tal como quedó en el capítulo 0, con `Tienda.java`, `compose.yaml` y la carpeta `pruebas`. Todos los comandos se ejecutan desde ahí.

**Vienes de:** [Módulo 0: Tu primera prueba de carga](/curso/pruebas-carga/0).

## Aprende construyendo

### Tema 1: Qué dice cada número · Fundamentos · 20 min

#### Explicación

Una prueba sirve para tomar decisiones, y para eso hay que entender lo que imprime. Imagina que anotas cuánto tardó cada pedido y luego resumes esa lista larga en pocos números.

![Curva de carga: zona estable, rodilla de capacidad y saturación](/content/figures/editorial/pruebas-carga-rodilla.svg)

Observa el punto de quiebre (rodilla): antes de la rodilla el p95 apenas sube; después se forma cola y la latencia se dispara.

El **promedio** (`avg`) suma todos los tiempos y divide por la cantidad. La **mediana** (`med`) es el tiempo del medio: la mitad de los pedidos tardó menos y la otra mitad más.

El **percentil 95** (`p(95)`) es el tiempo que no superan 95 de cada 100 pedidos. El `p(99)` hace lo mismo con 99 de cada 100, y `max` es el peor de todos.

`http_reqs` cuenta los pedidos y los divide por segundo. `http_req_failed` es el porcentaje que respondió con error.

#### Ejemplos

```animacion
pc01-numeros
```

**Ejemplo 1 · Una dirección que a veces se demora**

Vas a añadir a la tienda una dirección, `/mixto`, que casi siempre tarda 20 milisegundos y una de cada 50 veces tarda un segundo. Así se comportan muchas aplicaciones reales.

Abre `Tienda.java` y pega estas líneas justo **antes** de `s.start();`:

```java
        var turno = new java.util.concurrent.atomic.AtomicInteger();
        s.createContext("/mixto", h -> {
            // 1 de cada 50 pedidos tarda 1 segundo; el resto, 20 ms
            var espera = turno.incrementAndGet() % 50 == 0 ? 1000 : 20;
            try { Thread.sleep(espera); }
            catch (InterruptedException e) { }
            responde(h, "{\"ok\":true}");
        });
```

**Ejemplo 2 · Una prueba que muestra todos los números**

Guarda esto como `pruebas/leer.js`:

```javascript
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: Number(__ENV.USUARIOS || 10),
  duration: '15s',
  summaryTrendStats: ['avg', 'med', 'p(95)', 'p(99)', 'max'],
  thresholds: {
    http_req_duration: ['p(95)<300', 'p(99)<500'],
    http_req_failed: ['rate<0.01'],        // menos del 1 % de errores
  },
};

export default function () {
  const r = http.get(`http://tienda:8080/${__ENV.RUTA || 'mixto'}`);
  check(r, { 'responde 200': (x) => x.status === 200 });
  sleep(Number(__ENV.PAUSA || 0));        // lo que "piensa" la persona
}
```

**Ejemplo 3 · Ejecútala**

```bash
docker compose up -d --force-recreate --wait tienda
docker compose run --rm k6 run --quiet /pruebas/leer.js
```

```salida
✓ 'p(95)<300' p(95)=22.69ms
✗ 'p(99)<500' p(99)=1s
✓ 'rate<0.01' rate=0.00%
http_req_duration..............: avg=40.56ms med=20.82ms p(95)=22.69ms p(99)=1s max=1s
http_req_failed................: 0.00%  0 out of 3739
http_reqs......................: 3739   236.025633/s
```

#### Comprueba que funciona

La mediana debe rondar los 20 ms, el `p(99)` un segundo, y ese umbral debe salir con `✗`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Qué dice cada número», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si todas las respuestas son errores, la tienda no tiene `/mixto`. Revisa que pegaste las líneas antes de `s.start();` y repite el primer comando, que vuelve a arrancarla. Si no arranca, `docker compose logs tienda` dice en qué línea está el error de escritura.

---

### Tema 2: Por qué el promedio engaña · Aplicación · 20 min

#### Explicación

Mira otra vez la salida. El promedio dice 40 ms. Nadie tardó 40 ms: casi todos tardaron 20 y unos pocos 1.000. El promedio describe a una persona que no existe.

El `p(95)` tampoco avisó. Marcó 22 ms y pasó en verde, porque los lentos son solo 2 de cada 100 y el percentil 95 no los alcanza.

El `p(99)` sí los vio. Por eso conviene mirar varios percentiles: cada uno alcanza a ver hasta cierto punto de la fila.

Un 2 % parece poco. En 3.739 pedidos son unas 74 veces en las que alguien esperó un segundo, en apenas 15 segundos de prueba.

#### Ejemplos

```animacion
pc01-promedio
```

**Ejemplo 1 · Cuántos fueron lentos, con una cuenta**

Si `f` es la parte lenta, el promedio es `rápido × (1 − f) + lento × f`:

```bash
awk 'BEGIN { print 20 * 0.98 + 1000 * 0.02 }'
```

```salida
39.6
```

Coincide con los 40,56 ms medidos. La diferencia es el tiempo que tarda la petición en ir y volver.

#### Comprueba que funciona

Cambia `% 50` por `% 10` en `Tienda.java`, vuelve a crear la tienda y repite la prueba. Ahora los lentos son 10 de cada 100 y el `p(95)` debe saltar a un segundo. Al terminar, deja otra vez `% 50`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Por qué el promedio engaña», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** el cambio no se aplica hasta ejecutar `docker compose up -d --force-recreate --wait tienda`.

---

### Tema 3: Usuarios, pausas y pedidos por segundo · Aplicación · 20 min

#### Explicación

«Necesitamos soportar 1.000 usuarios» no dice cuánto trabajo es. Una persona no hace clic sin parar: lee, piensa y luego pide otra cosa.

Esa pausa se llama **tiempo de reflexión** y en k6 es `sleep`. Cada usuario hace un pedido cada `tiempo de respuesta + pausa` segundos.

De ahí sale la cuenta más útil de todas: `pedidos por segundo = usuarios / (respuesta + pausa)`. Es la **ley de Little** despejada.

Al revés, 1.000 personas que piden algo cada 10 segundos son 100 pedidos por segundo, no 1.000.

#### Ejemplos

```animacion
pc01-pausa
```

**Ejemplo 1 · 50 personas que piensan un segundo**

```bash
docker compose run --rm -e RUTA=productos -e USUARIOS=50 -e PAUSA=1 k6 run --quiet /pruebas/leer.js
```

```salida
✓ 'p(95)<300' p(95)=7.22ms
http_reqs......................: 750   49.804698/s
```

La cuenta da `50 / (0,002 + 1) = 49,9`. La prueba midió 49,8.

Sin pausa, un solo usuario ya lanzaba miles por segundo en el capítulo 0. Olvidar la pausa convierte 50 usuarios en un ataque que no se parece a la realidad.

#### Comprueba que funciona

Con 50 usuarios y 1 segundo de pausa deben salir cerca de 50 pedidos por segundo.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Usuarios, pausas y pedidos por segundo», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si salen miles, faltó `-e PAUSA=1`. Todas las opciones `-e` van antes de la palabra `k6`.

---

### Tema 4: El punto en que ya no rinde más · Integración · 25 min

#### Explicación

Saber cuánto tarda con 50 usuarios es útil. Saber **hasta dónde llega** es lo que permite planear. Para eso se repite la misma prueba subiendo los usuarios de a poco.

Al principio, más usuarios significa más pedidos por segundo y el mismo tiempo. Llega un punto en que los pedidos por segundo dejan de subir y lo único que crece es la espera.

Ese punto se llama **rodilla** de la curva. Más allá, cada usuario extra solo alarga la fila. La capacidad de tu aplicación es lo que rinde en la rodilla.

#### Ejemplos

```animacion
pc01-rodilla
```

**Ejemplo 1 · Seis pruebas seguidas**

```bash
for u in 1 2 4 8 16 32; do
  echo "usuarios: $u"
  docker compose run --rm -e RUTA=reporte -e USUARIOS=$u k6 run --quiet /pruebas/leer.js |
    grep -E 'http_req_duration\.|http_reqs'
done
```

```salida
usuarios: 1
http_req_duration..............: avg=101.2ms  med=101.15ms p(95)=101.45ms p(99)=103.19ms max=104.53ms
http_reqs......................: 148   9.85693/s
usuarios: 4
http_req_duration..............: avg=101.31ms med=101.14ms p(95)=102.26ms p(99)=104.86ms max=106.01ms
http_reqs......................: 592   39.398057/s
usuarios: 32
http_req_duration..............: avg=785.66ms med=803.5ms  p(95)=804.67ms p(99)=805.2ms  max=806.66ms
http_reqs......................: 628   39.805347/s
```

Estas son las seis mediciones juntas:

| Usuarios | Pedidos por segundo | p(95) |
|---|---|---|
| 1 | 9,9 | 101 ms |
| 2 | 19,7 | 102 ms |
| 4 | 39,4 | 102 ms |
| 8 | 39,8 | 202 ms |
| 16 | 39,8 | 403 ms |
| 32 | 39,8 | 805 ms |

La rodilla está en **4 usuarios**: es el número de cupos. Cada vez que duplicas los usuarios después de ahí, la espera se duplica y no sale ni un pedido más.

Con esto puedes responder en serio: la tienda atiende 40 reportes por segundo. Si cada persona pide uno cada 10 segundos, son unas 400 personas, y conviene dejar margen.

#### Comprueba que funciona

Los pedidos por segundo deben subir hasta cerca de 40 y quedarse ahí, mientras el tiempo sigue creciendo.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El punto en que ya no rinde más», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si siguen subiendo, quedó `CUPOS` en 50 desde el capítulo anterior. Ejecuta `unset CUPOS` y vuelve a crear la tienda.

---

### Tema 5: Decidir si pasa o no pasa · Integración · 15 min

#### Explicación

Un número sin una meta no dice nada. Antes de probar, acuerda qué es aceptable, por ejemplo: `p(95)` bajo 300 ms, `p(99)` bajo 500 ms y menos del 1 % de errores.

Esa meta es tu **objetivo de servicio**. Si la escribes como umbral, k6 la revisa solo y termina con el código `99` cuando no se cumple.

Ese código permite que un proceso automático detenga una publicación que dejó la aplicación lenta, sin que nadie lea la salida.

#### Ejemplos

```animacion
pc01-umbral
```

**Ejemplo 1 · El código de salida**

```bash
docker compose run --rm k6 run --quiet /pruebas/leer.js > resultado.txt 2>&1
echo "código: $?"
grep -E '✓ .p|✗ .p' resultado.txt
```

```salida
código: 99
✓ 'p(95)<300' p(95)=22.69ms
✗ 'p(99)<500' p(99)=1s
```

Un `0` significa que todos los umbrales pasaron. Al terminar la práctica, apaga con `docker compose down`.

#### Comprueba que funciona

Con `/mixto` el código es 99. Con `-e RUTA=productos -e PAUSA=1` es 0.

**Si no ves eso:** `$?` guarda el resultado del último comando. Escribe el `echo` inmediatamente después de la prueba, sin nada en medio.

**Rompe y comprueba · 2 min:** endurece temporalmente el umbral de `pruebas/leer.js` para que no se cumpla y revisa `echo $?` justo después de la corrida. Debes ver un código distinto de `0` (la señal con la que un pipeline de CI detiene un despliegue lento); luego restáuralo.

## Autoevaluación del capítulo

```practica
id: pc01-percentil
pregunta: Una prueba muestra p(95)=30 ms y p(99)=2 s. ¿Qué está pasando?
opciones:
- Todo está lento
- [x] Casi todos van rápido, pero algunos pedidos (menos del 5 %) tardan mucho
- k6 midió mal
- El promedio es 2 s
pista: Cada percentil ve hasta cierto punto de la fila.
paso: El p(95) dice que 95 de cada 100 tardan 30 ms o menos.
paso: El p(99) muestra que dentro del 5 % restante hay esperas de segundos.
```

```practica
id: pc01-little
pregunta: 600 personas piden una página cada 6 segundos (contando la respuesta). ¿Cuántos pedidos por segundo son?
opciones:
- 600
- 3600
- [x] 100
- 6
pista: Reparte las personas entre los segundos de cada ciclo.
paso: Pedidos por segundo es usuarios dividido por respuesta más pausa.
paso: 600 / 6 = 100.
```

```practica
id: pc01-rodilla
pregunta: Al pasar de 20 a 40 usuarios los pedidos por segundo no cambian y el p(95) se duplica. ¿Qué indica?
opciones:
- [x] La aplicación ya pasó su punto de capacidad
- Faltan usuarios para medir
- La red se cayó
- La aplicación mejoró
pista: Compara lo que sale con lo que se espera.
paso: Si sale la misma cantidad por segundo, no hay más capacidad.
paso: Los usuarios extra solo alargan la fila.
```

## Qué sigue

Continúa con [Módulo 2: Tipos de prueba](/curso/pruebas-carga/2).
