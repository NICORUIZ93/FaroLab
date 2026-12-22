# Módulo 17: Server-Sent Events (SSE) con `SseEmitter`

**Objetivo:** empujar los cambios de estado de un pedido desde el servidor hasta el cliente, en vivo y sobre HTTP normal, con `SseEmitter`; probarlo con dos terminales reales (`curl -N`) y con una página del navegador; y entender por qué un cliente que se va deja una conexión «fantasma» y cómo evitarlo.

**Punto de partida:** este capítulo empieza un proyecto nuevo desde cero (tema 1), así que no necesitas los capítulos anteriores. Necesitas JDK 25 (capítulo 0, tema 1) y `curl`.

**Para practicar:** un proyecto nuevo `reparto-api` (mismo nombre y paquete `co.reparto.api`) dentro de una carpeta de trabajo vacía, por ejemplo `~/labs/spring-boot/aurora`; guarda el `reparto-api` de otros capítulos en otra carpeta. Usarás tres terminales: una para la aplicación, una para escuchar y una para enviar cambios.

**Vienes de:** [Módulo 16: WebSockets bidireccionales con STOMP](/curso/spring-boot/16).

**Sigues con:** [Módulo 18: gRPC y Protocol Buffers sobre HTTP/2](/curso/spring-boot/18).

## Aprende construyendo

### Tema 1: Dónde estamos: un proyecto nuevo · Básico · 10 min

#### Explicación

Hasta ahora, cuando el cliente quería saber si su pedido ya salió, tenía que preguntar una y otra vez: «¿ya?», «¿ya?», «¿ya?». A eso se le llama **polling** y desperdicia peticiones casi siempre: la respuesta es la misma hasta que de repente cambia. **Server-Sent Events** (SSE, «eventos enviados por el servidor») invierte el trato: el cliente abre **una** petición HTTP normal y el servidor no la cierra; cada vez que hay un cambio, escribe una línea más en esa misma respuesta.

**Para qué sirve:** en Reparto, el cliente ve la barra `CREADO → EN_CAMINO → ENTREGADO` moverse sola, sin recargar la página y sin que la API reciba miles de preguntas repetidas. SSE solo manda datos en una dirección (del servidor al cliente), usa HTTP corriente (pasa por proxies y cortafuegos sin trucos) y Spring lo trae incluido.

**Cómo se hace:** vas a generar un proyecto Spring Boot nuevo con el generador oficial (`start.spring.io`) pidiendo solo la dependencia `web` (Spring Web MVC, que ya incluye `SseEmitter`). Todo el capítulo trabaja dentro de ese proyecto.

**Por qué funciona:** `start.spring.io` devuelve un `.zip` con un proyecto Gradle completo (`gradlew` incluido, así que no instalas Gradle) y ya configurado para Java 25 y Spring Boot 4.2.0.

#### Ejemplos

```animacion
sb18-sse
```

**Ejemplo 1 · Generar el proyecto**

`curl` descarga el zip y `unzip` lo abre en la carpeta `reparto-api`. Si `unzip` no existe en tu computador, abre el zip con tu explorador de archivos.

```bash
curl -s https://start.spring.io/starter.zip -d type=gradle-project-kotlin -d language=java -d bootVersion=4.2.0 -d javaVersion=25 -d groupId=co.reparto -d artifactId=reparto-api -d name=reparto-api -d packageName=co.reparto.api -d dependencies=web -o reparto-api.zip
unzip -q reparto-api.zip -d reparto-api
cd reparto-api
find . -type f -not -path './gradle/*' | sort
```

```salida
./.gitattributes
./.gitignore
./HELP.md
./build.gradle.kts
./gradlew
./gradlew.bat
./settings.gradle.kts
./src/main/java/co/reparto/api/RepartoApiApplication.java
./src/main/resources/application.properties
./src/test/java/co/reparto/api/RepartoApiApplicationTests.java
```

**Ejemplo 2 · El `build.gradle.kts` que se generó**

Esto es lo que ya tienes; léelo antes de tocarlo. No necesitas cambiar nada.

```bash
cat build.gradle.kts
```

```salida
plugins {
	java
	id("org.springframework.boot") version "4.2.0"
	id("io.spring.dependency-management") version "1.1.7"
}

group = "co.reparto"
version = "0.0.1-SNAPSHOT"

java {
	toolchain {
		languageVersion = JavaLanguageVersion.of(25)
	}
}

repositories {
	mavenCentral()
}

dependencies {
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.withType<Test> {
	useJUnitPlatform()
}
```

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `org.springframework.boot` (plugin) | Compila la app y agrega la tarea `bootRun` | No puedes arrancar con `./gradlew bootRun` |
| `spring-boot-starter-webmvc` | Servidor web (Tomcat), controladores y `SseEmitter` | No existen `@RestController` ni `SseEmitter` |
| `JavaLanguageVersion.of(25)` | Pide Java 25 | Con un JDK más viejo, Gradle no compila |

**Ejemplo 3 · Comprobar que compila**

```bash
./gradlew -q compileJava && echo "compila bien"
```

```salida
compila bien
```

#### Comprueba que funciona

1. Lista los archivos del proyecto. Debes ver: `./src/main/java/co/reparto/api/RepartoApiApplication.java` y `./build.gradle.kts`.
2. Mira el `build.gradle.kts`. Debes ver: `spring-boot-starter-webmvc` y `JavaLanguageVersion.of(25)`.
3. Compila. Debes ver: `compila bien`.

**Si no ves eso:** `unzip: command not found` → instala `unzip` o abre el zip con tu explorador. `curl` baja un archivo vacío o con un error → revisa que tengas internet y que escribiste `bootVersion=4.2.0` sin espacios. Gradle se queja de la versión de Java → ejecuta `java -version`; debe decir 25, y si no, apunta `JAVA_HOME` al JDK 25.

### Tema 2: `SseEmitter` y la lista de quién está mirando · Intermedio · 25 min

#### Explicación

**`SseEmitter`** es la «manguera» de una conexión SSE: un objeto de Spring que representa una respuesta HTTP que se queda abierta. Tu controlador la devuelve, Spring deja la conexión abierta, y desde cualquier otro lugar del programa puedes llamar `emisor.send(...)` para escribir un evento.

Como varios clientes pueden mirar el mismo pedido, necesitas **una lista de mangueras por pedido**: un servicio que las guarde, las use y, muy importante, **las suelte cuando el cliente se va**.

**Para qué sirve:** sin ese servicio, el controlador no sabría a quién avisar cuando el pedido 7 cambia de estado.

**Cómo se hace:** un `Map` de `pedido → conjunto de SseEmitter`. Para que dos hilos (el que atiende la petición de escuchar y el que atiende el cambio de estado) no se pisen, el mapa es un `ConcurrentHashMap` y cada conjunto es un `CopyOnWriteArraySet`.

**Por qué funciona:** `onCompletion`, `onTimeout` y `onError` son tres avisos que Spring llama cuando la conexión termina por cualquier motivo; en los tres, el servicio saca la manguera de la lista.

#### Ejemplos

```animacion
sb18-sse
```

**Ejemplo 1 · El servicio**

Crea este archivo. Los comentarios explican el porqué de cada línea no obvia.

`reparto-api/src/main/java/co/reparto/api/SeguimientoSseService.java`

```java
package co.reparto.api;

import java.io.IOException;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArraySet;

import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/** Guarda quién está mirando cada pedido y les empuja los cambios de estado. */
@Service
public class SeguimientoSseService {

	// pedido -> conexiones abiertas. CopyOnWriteArraySet: se puede recorrer mientras otro hilo agrega o quita.
	private final Map<Long, Set<SseEmitter>> suscriptores = new ConcurrentHashMap<>();

	public SseEmitter suscribir(long pedidoId) {
		SseEmitter emisor = new SseEmitter(0L); // 0 = sin límite de tiempo; la cierra el cliente
		suscriptores.computeIfAbsent(pedidoId, id -> new CopyOnWriteArraySet<>()).add(emisor);
		// Los tres avisos de salida: sin ellos la conexión muerta se queda guardada para siempre.
		emisor.onCompletion(() -> retirar(pedidoId, emisor));
		emisor.onTimeout(() -> retirar(pedidoId, emisor));
		emisor.onError(error -> retirar(pedidoId, emisor));
		// Primer envío: sin él, el navegador no sabe que la conexión abrió hasta que llegue un evento real.
		// Un comentario (línea que empieza con «:») no cuenta como evento: solo abre el canal.
		try {
			emisor.send(SseEmitter.event().comment("conectado"));
		} catch (IOException | IllegalStateException e) {
			retirar(pedidoId, emisor);
		}
		return emisor;
	}

	public void publicar(long pedidoId, String estado) {
		for (SseEmitter emisor : suscriptores.getOrDefault(pedidoId, Set.of())) {
			try {
				// id: el navegador lo guarda y lo reenvía (Last-Event-ID) si se reconecta.
				// name: el tipo de evento, que el cliente puede escuchar por separado.
				emisor.send(SseEmitter.event().id(estado).name("estado").data(estado));
			} catch (IOException | IllegalStateException e) {
				retirar(pedidoId, emisor); // el cliente ya se fue: se quita de la lista
			}
		}
	}

	public int cantidad(long pedidoId) {
		return suscriptores.getOrDefault(pedidoId, Set.of()).size();
	}

	private void retirar(long pedidoId, SseEmitter emisor) {
		suscriptores.computeIfPresent(pedidoId, (id, grupo) -> {
			grupo.remove(emisor);
			return grupo.isEmpty() ? null : grupo; // si no queda nadie, se borra la entrada del pedido
		});
	}
}
```

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `new SseEmitter(0L)` | Conexión sin límite de tiempo | Con el tiempo por defecto del servidor, la conexión se corta sola y el cliente debe reconectar |
| `CopyOnWriteArraySet` | Recorrer la lista mientras otro hilo la cambia | `ConcurrentModificationException` en el peor momento |
| `onCompletion` / `onTimeout` / `onError` | Soltar la manguera al terminar la conexión | La lista crece con conexiones muertas (tema 6) |
| `comment("conectado")` al suscribir | Abrir el canal de inmediato: el navegador recién avisa «conectado» cuando recibe el primer byte | La página queda en «Conectando…» hasta que llegue un evento real |
| `.id(...)` y `.name("estado")` | Numerar el evento y darle un tipo | El navegador no puede reanudar ni escuchar por tipo |
| `catch (IOException \| IllegalStateException)` | Un cliente que se fue hace fallar `send` | Una conexión muerta tumba la publicación para todos |

**Ejemplo 2 · Comprobar que compila**

```bash
./gradlew -q compileJava && echo "compila bien"
```

```salida
compila bien
```

#### Comprueba que funciona

1. Crea `SeguimientoSseService.java` en `src/main/java/co/reparto/api/` con el código del Ejemplo 1.
2. Compila. Debes ver: `compila bien`.
3. Rompe y comprueba: borra el `import` de `CopyOnWriteArraySet` y compila. Debes ver: `cannot find symbol` y `class CopyOnWriteArraySet`. Vuelve a ponerlo.

**Si no ves eso:** `package org.springframework.web.servlet.mvc.method.annotation does not exist` → el proyecto no tiene la dependencia `web`; vuelve a generarlo con `dependencies=web` (tema 1). El archivo está en otra carpeta → debe quedar en `src/main/java/co/reparto/api/`, junto a `RepartoApiApplication.java`.

### Tema 3: Exponer el stream y publicar cambios de estado · Intermedio · 20 min

#### Explicación

El servicio ya sabe guardar y avisar; falta la puerta de entrada. Un controlador necesita tres rutas: una para **escuchar** (`GET /pedidos/{id}/stream`), una para **publicar** un cambio (`POST /pedidos/{id}/estado`) y una de **diagnóstico** que cuente cuántos están escuchando.

**Para qué sirve:** el cliente abre la primera ruta y se queda esperando; el almacén (o tú, con `curl`) usa la segunda para avisar que el pedido cambió; la tercera te deja ver si el sistema está limpio.

**Cómo se hace:** el `GET` declara `produces = TEXT_EVENT_STREAM_VALUE` y devuelve el `SseEmitter` que le da el servicio; el `POST` lee un JSON `{"estado": "..."}` y llama a `publicar`.

**Por qué funciona:** `text/event-stream` es el tipo de contenido que avisa al cliente «esto es un flujo, no una respuesta completa»; el navegador y `curl -N` lo muestran evento por evento en vez de esperar al final. `SseEmitter` ya marca la respuesta con ese tipo por sí mismo; el `produces` del `@GetMapping` agrega una protección: un cliente que pide otro formato (por ejemplo `Accept: application/json`) recibe `406 Not Acceptable` en vez de un flujo que no entiende.

#### Ejemplos

```animacion
sb17-sse-vivo
```

**Ejemplo 1 · El controlador**

`reparto-api/src/main/java/co/reparto/api/PedidoStreamController.java`

```java
package co.reparto.api;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
public class PedidoStreamController {

	private final SeguimientoSseService seguimiento;

	public PedidoStreamController(SeguimientoSseService seguimiento) {
		this.seguimiento = seguimiento;
	}

	// El cliente abre esta URL y la respuesta no termina: cada evento llega como un bloque nuevo.
	@GetMapping(path = "/pedidos/{id}/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
	public SseEmitter seguir(@PathVariable long id) {
		return seguimiento.suscribir(id);
	}

	public record CambioEstado(String estado) {
	}

	// Un record en vez de un Map: el JSON sale siempre con los campos en el mismo orden.
	public record Publicado(long pedido, String estado, int suscriptores) {
	}

	public record Suscriptores(int suscriptores) {
	}

	// Quien cambia el estado (el almacén, una cola, tú con curl) llama aquí; los que miran lo reciben al instante.
	@PostMapping("/pedidos/{id}/estado")
	public Publicado cambiar(@PathVariable long id, @RequestBody CambioEstado cambio) {
		seguimiento.publicar(id, cambio.estado());
		return new Publicado(id, cambio.estado(), seguimiento.cantidad(id));
	}

	// Diagnóstico: cuántas conexiones guarda el servidor para ese pedido.
	@GetMapping("/pedidos/{id}/suscriptores")
	public Suscriptores suscriptores(@PathVariable long id) {
		return new Suscriptores(seguimiento.cantidad(id));
	}
}
```

**Ejemplo 2 · Arrancar la aplicación**

`bootRun` deja la aplicación corriendo; por eso se lanza en segundo plano y se espera a que responda. En tu computador lo haces en la Terminal 1 con `./gradlew bootRun` y la dejas abierta.

```bash
nohup ./gradlew bootRun > ../app.log 2>&1 &
until curl -sf localhost:8080/pedidos/1/suscriptores; do sleep 2; done; echo
```

```salida
{"suscriptores":0}
```

**Ejemplo 3 · Publicar sin nadie escuchando**

Nadie está suscrito al pedido 1, así que el servidor responde que avisó a cero personas.

```bash
curl -s -X POST -H 'content-type: application/json' -d '{"estado":"CREADO"}' localhost:8080/pedidos/1/estado; echo
```

```salida
{"pedido":1,"estado":"CREADO","suscriptores":0}
```

**Ejemplo 4 · Pedir el stream en otro formato**

```bash
curl -s -o /dev/null -w '%{http_code}\n' -H 'Accept: application/json' localhost:8080/pedidos/1/stream
```

```salida
406
```

#### Comprueba que funciona

1. Crea `PedidoStreamController.java` junto al servicio y arranca con `./gradlew bootRun`. Debes ver en la terminal: `Started RepartoApiApplication`.
2. Llama `curl -s localhost:8080/pedidos/1/suscriptores`. Debes ver: `{"suscriptores":0}`.
3. Rompe y comprueba: pide el stream con `Accept: application/json` (Ejemplo 4). Debes ver: `406`; la ruta solo habla `text/event-stream`.

**Si no ves eso:** `Port 8080 was already in use` → otra aplicación usa el puerto; ciérrala o agrega `server.port=8081` a `application.properties` y cambia el puerto en los `curl`. `404` en las rutas → el controlador no está en el paquete `co.reparto.api` (Spring solo lee de ahí hacia abajo). `415 Unsupported Media Type` en el `POST` → falta `-H 'content-type: application/json'`.

### Tema 4: Prueba en caliente: dos terminales y `curl -N` · Intermedio · 25 min

#### Explicación

Ahora ves SSE de verdad: una terminal **escucha** y otra **publica**, con el servidor real corriendo. `curl -N` apaga el «buffer» de `curl` (que normalmente espera a juntar la respuesta completa) para que cada evento aparezca apenas llega.

**Para qué sirve:** es la forma más rápida de ver qué manda exactamente el servidor, byte por byte, sin escribir ningún cliente. Si algo falla en el navegador, primero lo miras aquí.

**Cómo se hace:** en la Terminal 2 abres la suscripción (queda esperando); en la Terminal 3 envías el `POST`. En los ejemplos de abajo, la escucha se lanza en segundo plano y se guarda en un archivo para poder leerla después.

**Por qué funciona:** el formato de SSE es texto simple: cada evento son líneas `id:`, `event:`, `data:` y una línea en blanco que lo cierra.

#### Ejemplos

```animacion
sb17-sse-vivo
```

**Ejemplo 1 · Escuchar y publicar**

La Terminal 2 es `curl -N` con un límite de 6 segundos para que se cierre sola en este ejemplo (tú la dejas abierta con `Ctrl+C` para salir).

```bash
curl -sN --max-time 6 localhost:8080/pedidos/1/stream > escucha.txt 2>&1 &
sleep 1
curl -s localhost:8080/pedidos/1/suscriptores; echo
curl -s -X POST -H 'content-type: application/json' -d '{"estado":"EN_CAMINO"}' localhost:8080/pedidos/1/estado; echo
curl -s -X POST -H 'content-type: application/json' -d '{"estado":"ENTREGADO"}' localhost:8080/pedidos/1/estado; echo
sleep 1
cat escucha.txt
```

```salida
{"suscriptores":1}
{"pedido":1,"estado":"EN_CAMINO","suscriptores":1}
{"pedido":1,"estado":"ENTREGADO","suscriptores":1}
:conectado

id:EN_CAMINO
event:estado
data: EN_CAMINO

id:ENTREGADO
event:estado
data: ENTREGADO
```

**Ejemplo 2 · Dos pestañas, dos pedidos**

Un evento solo llega a quien mira ese pedido. Escuchamos el 2 y publicamos en el 3: el archivo solo trae el saludo `conectado` y ningún evento `estado`.

```bash
curl -sN --max-time 4 localhost:8080/pedidos/2/stream > pedido2.txt 2>&1 &
sleep 1
curl -s -X POST -H 'content-type: application/json' -d '{"estado":"EN_CAMINO"}' localhost:8080/pedidos/3/estado; echo
sleep 1
grep -c '^event:estado' pedido2.txt
```

```salida
{"pedido":3,"estado":"EN_CAMINO","suscriptores":0}
0
```

#### Comprueba que funciona

1. Con la aplicación corriendo, abre dos terminales y haz lo del Ejemplo 1 a mano: en la primera `curl -N localhost:8080/pedidos/1/stream`, en la segunda un `POST`. Debes ver en la primera las líneas `id:EN_CAMINO`, `event:estado` y `data: EN_CAMINO`.
2. Pon dos terminales escuchando el mismo pedido y publica una vez. Debes ver: `"suscriptores":2` en la respuesta del `POST` y el evento en las dos terminales.
3. Rompe y comprueba: escucha el pedido 2 y publica en el 3 (Ejemplo 2). Debes ver: `0` eventos recibidos; un evento solo llega a quien mira ese pedido.

**Si no ves eso:** el evento no aparece → revisa que el número de pedido es el mismo en la escucha y en el `POST`. `suscriptores` dice `0` con la terminal abierta → la terminal de escucha se cortó (¿proxy o `--max-time`?); ábrela de nuevo.

### Tema 5: Una página en el navegador con `EventSource` · Intermedio · 25 min

#### Explicación

El navegador trae un cliente SSE listo: **`EventSource`**. Le das una URL, y cada evento que el servidor escribe llega a una función tuya. Si la conexión se corta, el navegador **reconecta solo** y reenvía el último `id` recibido en el encabezado `Last-Event-ID`.

**Para qué sirve:** la barra de estado del pedido que se mueve sin recargar, sin librerías y sin escribir código de reconexión.

**Cómo se hace:** una página HTML estática en `src/main/resources/static/` (Spring Boot sirve todo lo que haya ahí, sin configurar nada). La página abre un `EventSource` y agrega cada estado a una lista.

**Por qué funciona:** `EventSource` escucha eventos por **nombre**: como el servidor los llama `estado`, el cliente usa `addEventListener('estado', ...)`.

**SSE, WebSocket o polling: cuál elegir.** SSE si solo el servidor habla (estados, notificaciones, progreso); WebSocket si ambos lados hablan seguido (chat, juegos, telemetría con comandos de vuelta); polling si cada cuántos minutos basta y quieres lo más simple.

#### Ejemplos

```animacion
sb18-elegir-rt
```

**Ejemplo 1 · La página**

`reparto-api/src/main/resources/static/seguimiento.html`

```html
<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <title>Seguimiento del pedido</title>
</head>
<body>
  <h1>Pedido 1</h1>
  <p id="conexion">Conectando…</p>
  <ul id="estados"></ul>
  <script>
    // Abre la conexión SSE: una sola petición GET que queda abierta.
    const fuente = new EventSource('/pedidos/1/stream');
    fuente.onopen = () => { document.getElementById('conexion').textContent = 'Conectado'; };
    // Si se corta, el navegador reintenta solo; aquí solo avisamos.
    fuente.onerror = () => { document.getElementById('conexion').textContent = 'Reconectando…'; };
    // Escucha los eventos que el servidor llama "estado".
    fuente.addEventListener('estado', (evento) => {
      const item = document.createElement('li');
      item.textContent = evento.data;
      document.getElementById('estados').appendChild(item);
    });
  </script>
</body>
</html>
```

Así se ve la página abierta en el navegador después de publicar `CREADO` y `EN_CAMINO` desde una terminal (captura real):

![Página de seguimiento con la conexión «Conectado» y dos estados recibidos](./figures/m17-tema5-navegador.png)

**Ejemplo 2 · Comprobar que el servidor la entrega**

No hace falta reiniciar: Spring Boot sirve los archivos nuevos de `static/` desde la carpeta de recursos compilada, así que primero se copia con `processResources`.

```bash
./gradlew -q processResources && echo "recursos listos"
curl -s -o /dev/null -w '%{http_code} %{content_type}\n' localhost:8080/seguimiento.html
```

```salida
recursos listos
200 text/html
```

#### Comprueba que funciona

1. Abre `http://localhost:8080/seguimiento.html` en el navegador. Debes ver: `Pedido 1` y debajo `Conectado`.
2. Desde una terminal, publica `curl -s -X POST -H 'content-type: application/json' -d '{"estado":"EN_CAMINO"}' localhost:8080/pedidos/1/estado`. Debes ver: `EN_CAMINO` aparecer en la lista sin recargar la página.
3. Rompe y comprueba: detén la aplicación (`Ctrl+C` en la Terminal 1) y míralo en la página. Debes ver: tarda hasta 30 segundos en apagarse (el tema 6 explica por qué y lo arregla); después la página dice `Reconectando…` y no se cae. Al volver a arrancar la aplicación, el texto vuelve a decir `Conectado`.

**Si no ves eso:** la página dice `Conectando…` y nunca cambia → el servidor no está corriendo o la URL del `EventSource` no coincide con la del controlador. `404` en `seguimiento.html` → el archivo debe estar en `src/main/resources/static/`; si lo pusiste con la app corriendo, ejecuta `./gradlew processResources` (como en el Ejemplo 2) o reinicia.

### Tema 6: El error más común: conexiones fantasma y apagado colgado · Avanzado · 35 min

#### Explicación

Un cliente SSE puede desaparecer sin avisar: cierra la pestaña, se le va el wifi, el celular se apaga. El servidor **no se entera** hasta que intenta escribirle. Si el servicio no suelta esas conexiones, la lista de suscriptores crece con «fantasmas»: gasta memoria, cada `publicar` intenta escribirles a todos y, sin cuidado, falla.

**Para qué sirve reconocerlo:** son los dos fallos clásicos de SSE en producción: todo funciona en la demo y a los tres días el servidor tiene miles de conexiones muertas; y cada despliegue tarda 30 segundos en apagar la aplicación vieja.

**Cómo se hace:** primero provocamos el primer fallo a propósito con una versión **ingenua** del servicio (sin los tres avisos de salida y sin `try/catch`) y vemos qué pasa; restauramos la correcta; y luego provocamos el segundo fallo (apagar con un cliente conectado) y lo arreglamos escuchando el cierre de la aplicación. Los corchetes de `'[R]epartoApiApplication'` hacen que `pkill` y `pgrep` no se encuentren a sí mismos.

**Por qué funciona la defensa:** con los tres avisos y el `catch`, la conexión muerta se saca de la lista en el momento en que `send` falla. Un detalle real: el servidor solo detecta que el cliente se fue **al escribir**, y la primera escritura tras el cierre puede «salir bien» (la red la acepta antes de enterarse); la segunda ya falla.

#### Ejemplos

```animacion
sb18-rt-error-fugas
```

**Ejemplo 1 · La versión correcta frente a un cliente que se va**

Con el servicio del tema 2 (el que tienes ahora): un cliente se suscribe y se va; el servidor lo sigue contando hasta que escribe dos veces.

```bash
curl -sN --max-time 2 localhost:8080/pedidos/5/stream > /dev/null; sleep 1
curl -s localhost:8080/pedidos/5/suscriptores; echo
curl -s -X POST -H 'content-type: application/json' -d '{"estado":"A"}' localhost:8080/pedidos/5/estado; echo
curl -s -X POST -H 'content-type: application/json' -d '{"estado":"B"}' localhost:8080/pedidos/5/estado; echo
curl -s localhost:8080/pedidos/5/suscriptores; echo
```

```salida
{"suscriptores":1}
{"pedido":5,"estado":"A","suscriptores":1}
{"pedido":5,"estado":"B","suscriptores":0}
{"suscriptores":0}
```

**Ejemplo 2 · La versión ingenua: sin avisos de salida ni `catch`**

Detén la aplicación y reemplaza solo el cuerpo del servicio por esta versión (así se escribe el servicio «la primera vez», sin pensar en clientes que se van):

`reparto-api/src/main/java/co/reparto/api/SeguimientoSseService.java`

```java
package co.reparto.api;

import java.io.IOException;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArraySet;

import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@Service
public class SeguimientoSseService {

	private final Map<Long, Set<SseEmitter>> suscriptores = new ConcurrentHashMap<>();

	public SseEmitter suscribir(long pedidoId) throws IOException {
		SseEmitter emisor = new SseEmitter(0L);
		suscriptores.computeIfAbsent(pedidoId, id -> new CopyOnWriteArraySet<>()).add(emisor);
		emisor.send(SseEmitter.event().comment("conectado"));
		return emisor; // ¡nunca se retira de la lista!
	}

	public void publicar(long pedidoId, String estado) throws IOException {
		for (SseEmitter emisor : suscriptores.getOrDefault(pedidoId, Set.of())) {
			emisor.send(SseEmitter.event().id(estado).name("estado").data(estado)); // si falla, revienta
		}
	}

	public int cantidad(long pedidoId) {
		return suscriptores.getOrDefault(pedidoId, Set.of()).size();
	}
}
```

El controlador llama a `suscribir` y a `publicar`, que ahora pueden lanzar `IOException`, así que hay que ajustar dos líneas del controlador: agregarles `throws Exception`. Se hace con `sed`:

```bash
pkill -f '[R]epartoApiApplication'; sleep 2
sed -i -e 's/public Publicado cambiar(@PathVariable long id, @RequestBody CambioEstado cambio) {/public Publicado cambiar(@PathVariable long id, @RequestBody CambioEstado cambio) throws Exception {/' -e 's/public SseEmitter seguir(@PathVariable long id) {/public SseEmitter seguir(@PathVariable long id) throws Exception {/' src/main/java/co/reparto/api/PedidoStreamController.java
grep -c "throws Exception" src/main/java/co/reparto/api/PedidoStreamController.java
```

```salida
2
```

Arranca de nuevo y repite la prueba del Ejemplo 1 con el pedido 6:

```bash
nohup ./gradlew bootRun > ../app2.log 2>&1 &
until curl -sf localhost:8080/pedidos/6/suscriptores; do sleep 2; done; echo
curl -sN --max-time 2 localhost:8080/pedidos/6/stream > /dev/null; sleep 1
curl -s -o /dev/null -w 'A: %{http_code}\n' -X POST -H 'content-type: application/json' -d '{"estado":"A"}' localhost:8080/pedidos/6/estado
curl -s -o /dev/null -w 'B: %{http_code}\n' -X POST -H 'content-type: application/json' -d '{"estado":"B"}' localhost:8080/pedidos/6/estado
curl -s -o /dev/null -w 'C: %{http_code}\n' -X POST -H 'content-type: application/json' -d '{"estado":"C"}' localhost:8080/pedidos/6/estado
curl -s localhost:8080/pedidos/6/suscriptores; echo
```

```salida
{"suscriptores":0}
A: 200
B: 200
C: 500
{"suscriptores":1}
```

Mira lo que pasó: las dos primeras publicaciones pasan (la red tarda en enterarse de que el cliente se fue) y la tercera devuelve **error 500**; el cliente que se fue **nunca sale de la lista** (`suscriptores` sigue en 1 para siempre). Un solo fantasma rompe el aviso para todos los que sí están mirando.

**Ejemplo 3 · Restaurar la versión correcta**

Detén la aplicación, vuelve a poner el servicio del tema 2 y el controlador sin `throws Exception`:

```bash
pkill -f '[R]epartoApiApplication'; sleep 2
sed -i 's/ throws Exception {/ {/' src/main/java/co/reparto/api/PedidoStreamController.java
grep -c "throws Exception" src/main/java/co/reparto/api/PedidoStreamController.java
```

```salida
0
```

Y el servicio correcto otra vez (el mismo código del tema 2, ejemplo 1):

`reparto-api/src/main/java/co/reparto/api/SeguimientoSseService.java`

```java
package co.reparto.api;

import java.io.IOException;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArraySet;

import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/** Guarda quién está mirando cada pedido y les empuja los cambios de estado. */
@Service
public class SeguimientoSseService {

	// pedido -> conexiones abiertas. CopyOnWriteArraySet: se puede recorrer mientras otro hilo agrega o quita.
	private final Map<Long, Set<SseEmitter>> suscriptores = new ConcurrentHashMap<>();

	public SseEmitter suscribir(long pedidoId) {
		SseEmitter emisor = new SseEmitter(0L); // 0 = sin límite de tiempo; la cierra el cliente
		suscriptores.computeIfAbsent(pedidoId, id -> new CopyOnWriteArraySet<>()).add(emisor);
		// Los tres avisos de salida: sin ellos la conexión muerta se queda guardada para siempre.
		emisor.onCompletion(() -> retirar(pedidoId, emisor));
		emisor.onTimeout(() -> retirar(pedidoId, emisor));
		emisor.onError(error -> retirar(pedidoId, emisor));
		// Primer envío: sin él, el navegador no sabe que la conexión abrió hasta que llegue un evento real.
		// Un comentario (línea que empieza con «:») no cuenta como evento: solo abre el canal.
		try {
			emisor.send(SseEmitter.event().comment("conectado"));
		} catch (IOException | IllegalStateException e) {
			retirar(pedidoId, emisor);
		}
		return emisor;
	}

	public void publicar(long pedidoId, String estado) {
		for (SseEmitter emisor : suscriptores.getOrDefault(pedidoId, Set.of())) {
			try {
				// id: el navegador lo guarda y lo reenvía (Last-Event-ID) si se reconecta.
				// name: el tipo de evento, que el cliente puede escuchar por separado.
				emisor.send(SseEmitter.event().id(estado).name("estado").data(estado));
			} catch (IOException | IllegalStateException e) {
				retirar(pedidoId, emisor); // el cliente ya se fue: se quita de la lista
			}
		}
	}

	public int cantidad(long pedidoId) {
		return suscriptores.getOrDefault(pedidoId, Set.of()).size();
	}

	private void retirar(long pedidoId, SseEmitter emisor) {
		suscriptores.computeIfPresent(pedidoId, (id, grupo) -> {
			grupo.remove(emisor);
			return grupo.isEmpty() ? null : grupo; // si no queda nadie, se borra la entrada del pedido
		});
	}
}
```

```bash
nohup ./gradlew bootRun > ../app3.log 2>&1 &
until curl -sf localhost:8080/pedidos/7/suscriptores; do sleep 2; done; echo
curl -sN --max-time 2 localhost:8080/pedidos/7/stream > /dev/null; sleep 1
curl -s -o /dev/null -w 'A: %{http_code}\n' -X POST -H 'content-type: application/json' -d '{"estado":"A"}' localhost:8080/pedidos/7/estado
curl -s -o /dev/null -w 'B: %{http_code}\n' -X POST -H 'content-type: application/json' -d '{"estado":"B"}' localhost:8080/pedidos/7/estado
curl -s -o /dev/null -w 'C: %{http_code}\n' -X POST -H 'content-type: application/json' -d '{"estado":"C"}' localhost:8080/pedidos/7/estado
curl -s localhost:8080/pedidos/7/suscriptores; echo
pkill -f '[R]epartoApiApplication'; sleep 2; echo "aplicación detenida"
```

```salida
{"suscriptores":0}
A: 200
B: 200
C: 200
{"suscriptores":0}
aplicación detenida
```

Ahora los tres `POST` responden `200` y la lista queda en cero.

**Ejemplo 4 · El segundo fallo: apagar la aplicación con un cliente conectado**

Con la versión correcta, abre una conexión que se quede escuchando y pide apagar la aplicación (lo mismo que hace `Ctrl+C` o un despliegue). Se mide cuánto tarda en salir:

```bash
nohup ./gradlew bootRun > ../app4.log 2>&1 &
until curl -sf localhost:8080/pedidos/8/suscriptores > /dev/null; do sleep 2; done; echo "arrancó"
curl -sN --max-time 60 localhost:8080/pedidos/8/stream > /dev/null 2>&1 &
sleep 1
inicio=$(date +%s); pkill -f '[R]epartoApiApplication'; while pgrep -f '[R]epartoApiApplication' > /dev/null; do sleep 1; done; fin=$(date +%s)
[ $((fin - inicio)) -ge 25 ] && echo "el apagado tardó más de 25 segundos"
```

```salida
arrancó
el apagado tardó más de 25 segundos
```

Por qué: Spring Boot apaga «con gracia»: antes de cerrar espera a que terminen las peticiones en curso (hasta 30 segundos). Una conexión SSE **es** una petición en curso que no termina sola, así que el apagado espera hasta que el cliente se vaya o se acabe el plazo.

**Ejemplo 5 · La defensa: cerrar las conexiones al apagar**

El servicio escucha el aviso de que la aplicación se está cerrando (`ContextClosedEvent`) y termina cada conexión con `complete()`. Reemplaza el servicio por esta versión final: es la del tema 2 más ese método y sus dos imports. (Un método con `@PreDestroy` no sirve aquí: se ejecuta demasiado tarde, cuando el apagado con gracia ya está esperando.)

`reparto-api/src/main/java/co/reparto/api/SeguimientoSseService.java`

```java
package co.reparto.api;

import java.io.IOException;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArraySet;

import org.springframework.context.event.ContextClosedEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/** Guarda quién está mirando cada pedido y les empuja los cambios de estado. */
@Service
public class SeguimientoSseService {

	// pedido -> conexiones abiertas. CopyOnWriteArraySet: se puede recorrer mientras otro hilo agrega o quita.
	private final Map<Long, Set<SseEmitter>> suscriptores = new ConcurrentHashMap<>();

	public SseEmitter suscribir(long pedidoId) {
		SseEmitter emisor = new SseEmitter(0L); // 0 = sin límite de tiempo; la cierra el cliente
		suscriptores.computeIfAbsent(pedidoId, id -> new CopyOnWriteArraySet<>()).add(emisor);
		// Los tres avisos de salida: sin ellos la conexión muerta se queda guardada para siempre.
		emisor.onCompletion(() -> retirar(pedidoId, emisor));
		emisor.onTimeout(() -> retirar(pedidoId, emisor));
		emisor.onError(error -> retirar(pedidoId, emisor));
		// Primer envío: sin él, el navegador no sabe que la conexión abrió hasta que llegue un evento real.
		// Un comentario (línea que empieza con «:») no cuenta como evento: solo abre el canal.
		try {
			emisor.send(SseEmitter.event().comment("conectado"));
		} catch (IOException | IllegalStateException e) {
			retirar(pedidoId, emisor);
		}
		return emisor;
	}

	public void publicar(long pedidoId, String estado) {
		for (SseEmitter emisor : suscriptores.getOrDefault(pedidoId, Set.of())) {
			try {
				// id: el navegador lo guarda y lo reenvía (Last-Event-ID) si se reconecta.
				// name: el tipo de evento, que el cliente puede escuchar por separado.
				emisor.send(SseEmitter.event().id(estado).name("estado").data(estado));
			} catch (IOException | IllegalStateException e) {
				retirar(pedidoId, emisor); // el cliente ya se fue: se quita de la lista
			}
		}
	}

	// Al apagar: terminar las conexiones abiertas, o el apagado con gracia espera a que cada cliente se vaya.
	@EventListener(ContextClosedEvent.class)
	void cerrarTodas() {
		suscriptores.values().forEach(grupo -> grupo.forEach(SseEmitter::complete));
	}

	public int cantidad(long pedidoId) {
		return suscriptores.getOrDefault(pedidoId, Set.of()).size();
	}

	private void retirar(long pedidoId, SseEmitter emisor) {
		suscriptores.computeIfPresent(pedidoId, (id, grupo) -> {
			grupo.remove(emisor);
			return grupo.isEmpty() ? null : grupo; // si no queda nadie, se borra la entrada del pedido
		});
	}
}
```

Repite la medición del Ejemplo 4:

```bash
nohup ./gradlew bootRun > ../app5.log 2>&1 &
until curl -sf localhost:8080/pedidos/9/suscriptores > /dev/null; do sleep 2; done; echo "arrancó"
curl -sN --max-time 60 localhost:8080/pedidos/9/stream > /dev/null 2>&1 &
sleep 1
inicio=$(date +%s); pkill -f '[R]epartoApiApplication'; while pgrep -f '[R]epartoApiApplication' > /dev/null; do sleep 1; done; fin=$(date +%s)
[ $((fin - inicio)) -le 5 ] && echo "el apagado tardó menos de 5 segundos"
```

```salida
arrancó
el apagado tardó menos de 5 segundos
```

#### Comprueba que funciona

1. Con la versión del tema 2, suscríbete, cierra la escucha y publica dos veces. Debes ver: `suscriptores` en `1` justo después de irse el cliente y en `0` tras la segunda publicación.
2. Con la versión ingenua, repite la prueba. Debes ver: un `500` a partir de la tercera publicación y `suscriptores` en `1` para siempre.
3. Rompe y comprueba: en la versión del tema 2 quita solo el `try/catch` de `publicar`. Debes ver: `unreported exception IOException` al compilar; `send` obliga a manejar el fallo.
4. Con un cliente conectado, apaga la aplicación con la versión del tema 2 y luego con la del Ejemplo 5. Debes ver: más de 25 segundos la primera vez y menos de 5 la segunda.

**Si no ves eso:** tras irte, `suscriptores` baja a `0` en el primer `POST` → tu red cerró la conexión más rápido que la mía; no es un error, es el mismo mecanismo (el servidor se entera al escribir). En producción no se espera a escribir: se manda un comentario de latido (`:ping`) cada 15–30 segundos para detectar a los muertos pronto.

**Para ir más allá:** [`SseEmitter` en la documentación de Spring](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-ann-async.html#mvc-ann-async-sse) · [El formato `text/event-stream` (MDN)](https://developer.mozilla.org/es/docs/Web/API/Server-sent_events/Using_server-sent_events) · [`EventSource` (MDN)](https://developer.mozilla.org/es/docs/Web/API/EventSource)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: sb17-sse
pregunta: Server-Sent Events (SSE) permite que...
opciones:
- El cliente y el servidor hablen en dos direcciones
- [x] El servidor envíe un flujo de eventos al cliente, en UNA sola dirección sobre HTTP
- El cliente envíe archivos
- No haya conexión
pista: Unidireccional: servidor hacia cliente.
paso: El WebSocket es bidireccional; SSE no.
paso: SSE abre un flujo del servidor al cliente sobre HTTP, para notificaciones.
```

```practica
id: sb17-emitter
pregunta: ¿Qué clase de Spring se usa para emitir eventos SSE desde un controlador?
texto: SseEmitter
pista: "SSE emitter".
paso: El controlador necesita ir enviando eventos con el tiempo.
paso: SseEmitter mantiene la conexión y emite cada evento.
```
