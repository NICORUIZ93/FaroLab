# Módulo 16: WebSockets bidireccionales con STOMP

**Objetivo:** montar en `reparto-api` una conexión WebSocket con el protocolo STOMP para que el conductor envíe su posición GPS y todos los que miran el pedido la reciban al instante; probarla en vivo con clientes reales, probarla con una prueba automática y cerrar el error de seguridad más común (aceptar conexiones de cualquier origen).

**Punto de partida:** este capítulo empieza un proyecto nuevo desde cero (tema 1), así que no necesitas los capítulos anteriores. Necesitas JDK 25 (capítulo 0, tema 1), `curl` y Node.js 22 o más nuevo (`node --version`), que trae un cliente WebSocket incluido.

**Para practicar:** un proyecto nuevo `reparto-api` (mismo nombre y paquete `co.reparto.api`) dentro de una carpeta de trabajo vacía, por ejemplo `~/labs/spring-boot/aurora`. Usarás varias terminales: una para la aplicación y otras para los clientes.

**Vienes de:** [Módulo 15: Spring for GraphQL](/curso/spring-boot/15).

**Sigues con:** [Módulo 17: Server-Sent Events (SSE) con `SseEmitter`](/curso/spring-boot/17).

**Si usas Mac:** el `sed` de macOS no acepta los comandos `sed -i` de este capítulo. Instala la versión de Linux con `brew install gnu-sed` y, en cada terminal que abras, ejecuta `alias sed=gsed` antes de empezar.

## Aprende construyendo

### Tema 1: Dónde estamos: un proyecto nuevo · Fundamentos · 10 min

#### Explicación

Una petición HTTP normal es como una carta: el cliente pregunta, el servidor responde y la conversación termina. Para que el conductor mande su posición cada pocos segundos y el cliente la vea moverse en el mapa, preguntar una y otra vez desperdicia mucho. Un **WebSocket** abre **una** conexión y la deja abierta: los dos lados pueden hablar cuando quieran, en cualquier dirección.

**Para qué sirve:** en Reparto, el conductor envía su posición y todos los que miran ese pedido la reciben al instante, sin recargar ni preguntar. A diferencia de SSE (capítulo 17), aquí el cliente también habla: el conductor **envía** datos por la misma conexión.

**Cómo se hace:** un WebSocket solo transporta mensajes sueltos y no dice qué significan. **STOMP** es un protocolo de texto sencillo que se monta encima y agrega lo que falta: «suscríbeme a este canal» y «envía esto a este destino». Spring trae un servidor STOMP con un intermediario (broker) en memoria. Vas a generar un proyecto con las dependencias `websocket` y `web`.

**Por qué funciona:** el generador oficial (`start.spring.io`) devuelve un proyecto Gradle completo, con `gradlew` incluido y configurado para Java 25 y Spring Boot 4.2.0.

#### Ejemplos

```animacion
sb18-rt-donde-estamos
```

**Ejemplo 1 · Generar el proyecto**

```bash
curl -s https://start.spring.io/starter.zip -d type=gradle-project-kotlin -d language=java -d bootVersion=4.2.0 -d javaVersion=25 -d groupId=co.reparto -d artifactId=reparto-api -d name=reparto-api -d packageName=co.reparto.api -d dependencies=websocket,web -o reparto-api.zip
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

**Ejemplo 2 · Las dependencias que se generaron**

```bash
sed -n '/^dependencies/,/^}/p' build.gradle.kts
```

```salida
dependencies {
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	implementation("org.springframework.boot:spring-boot-starter-websocket")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testImplementation("org.springframework.boot:spring-boot-starter-websocket-test")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}
```

**Nombres que aparecen aquí por primera vez:**

- `sed`: cambia o recorta líneas de texto según una regla.

**Ejemplo 3 · Comprobar que compila**

```bash
./gradlew -q compileJava && echo "compila bien"
```

```salida
compila bien
```

#### Comprueba que funciona

1. Lista los archivos del proyecto. Debes ver: `./src/main/java/co/reparto/api/RepartoApiApplication.java`.

**Si no ves eso:** `unzip: command not found` → instala `unzip` o abre el zip con tu explorador de archivos. Gradle se queja de la versión de Java → ejecuta `java -version`; debe decir 25, y si no, apunta `JAVA_HOME` al JDK 25. Falta `spring-boot-starter-websocket` → pusiste `dependencies=web` sin `websocket`; vuelve a generar con `dependencies=websocket,web`.

### Tema 2: Configurar el servidor STOMP (`/ws-reparto`) · Aplicación · 20 min

#### Explicación

Spring necesita saber tres cosas: en qué URL aceptar la conexión WebSocket, a qué destinos puede suscribirse la gente, y a cuáles puede enviar datos la aplicación.

**Para qué sirve:** sin esta configuración no existe ninguna puerta de entrada: el servidor arranca, pero nadie puede conectarse.

**Cómo se hace:** una clase de configuración con `@EnableWebSocketMessageBroker` que implementa `WebSocketMessageBrokerConfigurer`. En ella: `addEndpoint("/ws-reparto")` define la URL de conexión; `enableSimpleBroker("/topic")` activa el broker en memoria para los destinos que empiezan por `/topic` (lo que los clientes **escuchan**); `setApplicationDestinationPrefixes("/app")` marca los destinos que empiezan por `/app` (lo que los clientes **envían** a tu código).

**Por qué funciona:** la separación `/topic` (salida) y `/app` (entrada) evita que un cliente se salte tu código y escriba directo en un canal ajeno.

#### Ejemplos

```animacion
sb18-websockets
```

**Ejemplo 1 · La configuración**

`reparto-api/src/main/java/co/reparto/api/WebSocketConfig.java`

```java
package co.reparto.api;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

	@Override
	public void registerStompEndpoints(StompEndpointRegistry registry) {
		// La URL donde los clientes abren el WebSocket. Solo se aceptan páginas servidas desde localhost
		// (el tema 6 explica por qué no se deja abierto a cualquier origen).
		registry.addEndpoint("/ws-reparto").setAllowedOriginPatterns("http://localhost:*");
	}

	@Override
	public void configureMessageBroker(MessageBrokerRegistry registry) {
		registry.setApplicationDestinationPrefixes("/app"); // lo que el cliente ENVÍA a tu código
		registry.enableSimpleBroker("/topic");              // lo que el cliente ESCUCHA
	}
}
```

**Ejemplo 2 · Arrancar y comprobar el saludo de conexión**

Se lanza en segundo plano (en tu computador, en la Terminal 1: `./gradlew bootRun`). Luego se pide la conexión a mano con `curl`: debe responder `101` («cambio de protocolo»: de HTTP a WebSocket).

```bash
nohup ./gradlew bootRun > ../app.log 2>&1 &
until curl -s -o /dev/null localhost:8080/; do sleep 2; done; echo "arrancó"
curl -s -o /dev/null -w '%{http_code}\n' --max-time 2 -H "Connection: Upgrade" -H "Upgrade: websocket" -H "Sec-WebSocket-Version: 13" -H "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==" -H "Origin: http://localhost:8080" http://localhost:8080/ws-reparto
```

```salida
arrancó
101
```

**Nombres que aparecen aquí por primera vez:**

- `until`: repite un bloque hasta que un comando salga bien.
- `nohup`: deja un programa corriendo aunque cierres la terminal.

#### Comprueba que funciona

1. Crea `WebSocketConfig.java` y arranca con `./gradlew bootRun`. Debes ver en la terminal: `Started RepartoApiApplication`.
2. Rompe y comprueba: pide la misma conexión a una URL que no existe, `/ws-otro`. Debes ver: `404`.

**Si no ves eso:** `404` en `/ws-reparto` → la clase de configuración no está en `co.reparto.api` (Spring solo lee de ahí hacia abajo) o falta `@Configuration`. `Port 8080 was already in use` → otra aplicación usa el puerto; ciérrala o agrega `server.port=8081` a `application.properties` y cambia el puerto en los comandos.

### Tema 3: `@MessageMapping` y `@SendTo`: la telemetría GPS · Aplicación · 20 min

#### Explicación

Ya hay puerta; falta quién atienda lo que llegue por ella. Con `@MessageMapping` un método recibe lo que el cliente envía a un destino `/app/...`, y con `@SendTo` lo que devuelve se reenvía a todos los suscritos a un canal `/topic/...`. Es como un controlador REST, pero para mensajes.

**Para qué sirve:** el conductor envía `{"lat":4.711,"lng":-74.0721}` a `/app/gps/7`; el método lo recibe, le agrega el número de pedido y lo publica en `/topic/pedidos.7`. Todos los que escuchan el pedido 7 lo reciben; los que escuchan el 8, no. El número va separado con punto y no con barra porque en el tema 7 estos destinos pasan por RabbitMQ, que rechaza `/topic/pedidos/7` con `Invalid destination`.

**Cómo se hace:** `{pedidoId}` en la ruta es una variable (como en REST), que se lee con `@DestinationVariable`. El cuerpo JSON se convierte solo en un `record`.

**Por qué funciona:** Spring convierte el JSON entrante en el `record Posicion` y el `record Telemetria` saliente en JSON. Así el cliente nunca puede inventar el número de pedido del mensaje publicado: lo pone el servidor.

#### Ejemplos

```animacion
sb18-rt-telemetria
```

**Ejemplo 1 · El controlador**

`reparto-api/src/main/java/co/reparto/api/TelemetriaController.java`

```java
package co.reparto.api;

import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.stereotype.Controller;

@Controller
public class TelemetriaController {

	// Lo que el conductor envía.
	public record Posicion(double lat, double lng) {
	}

	// Lo que reciben los observadores: el pedido lo agrega el servidor, no el cliente.
	public record Telemetria(long pedidoId, double lat, double lng) {
	}

	// El conductor envía a /app/gps/7 (el prefijo /app lo quita Spring); el resultado va a /topic/pedidos.7.
	@MessageMapping("/gps/{pedidoId}")
	@SendTo("/topic/pedidos.{pedidoId}")
	public Telemetria recibir(@DestinationVariable long pedidoId, @Payload Posicion posicion) {
		return new Telemetria(pedidoId, posicion.lat(), posicion.lng());
	}
}
```

**Ejemplo 2 · Compilar**

```bash
pkill -f '[R]epartoApiApplication'; sleep 2
./gradlew -q compileJava && echo "compila bien"
```

```salida
compila bien
```

**Nombres que aparecen aquí por primera vez:**

- `pkill`: detiene los programas cuyo nombre coincide.

#### Comprueba que funciona

1. Crea `TelemetriaController.java` junto a la configuración. Compila. Debes ver: `compila bien`.
2. Rompe y comprueba: cambia `@SendTo("/topic/pedidos.{pedidoId}")` por `@SendTo("/queue/pedidos.{pedidoId}")` y arranca otra vez; en el tema 4 los observadores no recibirán nada (el broker solo conoce `/topic`). Vuelve a ponerlo.

**Si no ves eso:** `cannot find symbol` en `DestinationVariable` → falta el `import` del paquete `org.springframework.messaging.handler.annotation`. El tema 4 mostrará los mensajes de verdad; aquí solo se compila.

### Tema 4: Prueba en caliente: observadores y conductor reales · Aplicación · 25 min

#### Explicación

Ahora ves el sistema funcionando: un **observador** que escucha el pedido 7 y un **conductor** que envía su posición. Son dos programas de Node.js de 20 líneas que hablan STOMP «a mano»: así ves las tramas reales, sin librerías.

**Para qué sirve:** es la forma más directa de comprobar que el servidor hace lo que dice, antes de escribir ninguna página web.

**Cómo se hace:** una trama STOMP es texto: la primera línea es el comando (`CONNECT`, `SUBSCRIBE`, `SEND`, `MESSAGE`), después las cabeceras, una línea en blanco, el cuerpo y un carácter nulo (`\0`) al final. El observador manda `CONNECT`, espera `CONNECTED`, manda `SUBSCRIBE` y escribe en pantalla lo que llegue. El conductor manda `CONNECT` y luego `SEND`.

**Por qué funciona:** el servidor Spring entiende STOMP sobre el WebSocket en `/ws-reparto`; los scripts usan el `WebSocket` que Node 22 trae incluido.

#### Ejemplos

```animacion
sb16-ws-vivo
```

**Ejemplo 1 · Los dos clientes**

El número de pedido se recibe como argumento. Ambos scripts se cierran solos si pasan 8 segundos, para no dejar procesos colgados.

`reparto-api/clientes/observador.mjs`

```javascript
// Escucha el pedido que se pase como argumento y muestra cada posición que llegue.
const pedido = process.argv[2];
const ws = new WebSocket('ws://localhost:8080/ws-reparto');
const trama = (comando, cabeceras = {}, cuerpo = '') =>
  comando + '\n' + Object.entries(cabeceras).map(([k, v]) => `${k}:${v}`).join('\n') + '\n\n' + cuerpo + '\0';

ws.onopen = () => ws.send(trama('CONNECT', { 'accept-version': '1.2', host: 'localhost' }));
ws.onmessage = (evento) => {
  const [cabecera, cuerpo] = String(evento.data).split('\n\n');
  const comando = cabecera.split('\n')[0];
  if (comando === 'CONNECTED') {
    ws.send(trama('SUBSCRIBE', { id: 'sub-0', destination: `/topic/pedidos.${pedido}` }));
    console.log('suscrito al pedido', pedido);
  } else if (comando === 'MESSAGE') {
    console.log('recibido:', cuerpo.replace('\0', ''));
  }
};
setTimeout(() => process.exit(0), 8000); // no dejar el proceso colgado
```

`reparto-api/clientes/conductor.mjs`

```javascript
// Hace de conductor: envía una posición al pedido que se pase como argumento.
const pedido = process.argv[2];
const ws = new WebSocket('ws://localhost:8080/ws-reparto');
const trama = (comando, cabeceras = {}, cuerpo = '') =>
  comando + '\n' + Object.entries(cabeceras).map(([k, v]) => `${k}:${v}`).join('\n') + '\n\n' + cuerpo + '\0';

ws.onopen = () => ws.send(trama('CONNECT', { 'accept-version': '1.2', host: 'localhost' }));
ws.onmessage = (evento) => {
  if (String(evento.data).startsWith('CONNECTED')) {
    const posicion = JSON.stringify({ lat: 4.711, lng: -74.0721 });
    ws.send(trama('SEND', { destination: `/app/gps/${pedido}`, 'content-type': 'application/json' }, posicion));
    console.log('posición enviada al pedido', pedido);
    setTimeout(() => process.exit(0), 300);
  }
};
setTimeout(() => process.exit(1), 8000);
```

**Ejemplo 2 · Un observador y un conductor**

Primero se arranca la aplicación otra vez (tema 3 la detuvo). Después, en una terminal el observador y en otra el conductor; aquí el observador va en segundo plano y su salida a un archivo.

```bash
nohup ./gradlew bootRun > ../app2.log 2>&1 &
until curl -s -o /dev/null localhost:8080/; do sleep 2; done; echo "arrancó"
node clientes/observador.mjs 7 > obs7.txt 2>&1 &
sleep 1
node clientes/conductor.mjs 7
sleep 1
cat obs7.txt
```

```salida
arrancó
posición enviada al pedido 7
suscrito al pedido 7
recibido: {"pedidoId":7,"lat":4.711,"lng":-74.0721}
```

**Nombres que aparecen aquí por primera vez:**

- `cat`: muestra el contenido de un archivo.

**Ejemplo 3 · Dos observadores, dos pedidos**

Todos los suscritos al pedido 7 reciben el mensaje; el que mira el pedido 8 no recibe nada.

```bash
node clientes/observador.mjs 7 > a.txt 2>&1 &
node clientes/observador.mjs 7 > b.txt 2>&1 &
node clientes/observador.mjs 8 > c.txt 2>&1 &
sleep 1
node clientes/conductor.mjs 7
sleep 1
grep -c recibido a.txt b.txt c.txt
```

```salida
posición enviada al pedido 7
a.txt:1
b.txt:1
c.txt:0
```

#### Comprueba que funciona

1. Rompe y comprueba: pon el conductor en un pedido distinto (`node clientes/conductor.mjs 9`) con un observador en el 7. Debes ver: el observador no imprime ningún `recibido`.

**Si no ves eso:** `WebSocket is not defined` → tu Node es anterior a la versión 22; actualízalo. `ECONNREFUSED` → la aplicación no está corriendo o usa otro puerto. El observador no recibe nada → arrancó después del conductor (se suscribe tarde) o el número de pedido no coincide.

### Tema 5: Prueba automática de regresión con `WebSocketStompClient` · Aplicación · 25 min

#### Explicación

Probar a mano sirve para entender; una prueba automática sirve para que, dentro de seis meses, si alguien rompe la telemetría, lo descubra el computador y no el cliente. Spring trae un cliente STOMP para Java: `WebSocketStompClient`.

**Para qué sirve:** la prueba arranca la aplicación entera en un puerto libre, se conecta como lo haría un observador, envía una posición y comprueba que llega.

**Cómo se hace:** `@SpringBootTest(webEnvironment = RANDOM_PORT)` arranca el servidor; el cliente se suscribe a `/topic/pedidos.7`, envía a `/app/gps/7` y espera el mensaje en una cola con límite de 5 segundos.

**Por qué funciona:** la cola (`LinkedBlockingQueue`) conecta el hilo del cliente con el hilo de la prueba; si el mensaje no llega, `poll` devuelve `null` y la prueba falla en vez de quedarse esperando para siempre.

#### Ejemplos

```animacion
sb18-rt-telemetria
```

**Ejemplo 1 · La prueba**

`reparto-api/src/test/java/co/reparto/api/TelemetriaWebSocketTests.java`

<details>
<summary>Red de seguridad: ver código completo (52 líneas)</summary>

```java
package co.reparto.api;

import static org.assertj.core.api.Assertions.assertThat;

import java.lang.reflect.Type;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.messaging.converter.JacksonJsonMessageConverter;
import org.springframework.messaging.simp.stomp.StompFrameHandler;
import org.springframework.messaging.simp.stomp.StompHeaders;
import org.springframework.messaging.simp.stomp.StompSession;
import org.springframework.messaging.simp.stomp.StompSessionHandlerAdapter;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.messaging.WebSocketStompClient;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class TelemetriaWebSocketTests {

	@LocalServerPort
	int puerto; // el puerto libre que eligió Spring para esta prueba

	@Test
	void elObservadorRecibeLaPosicionDelConductor() throws Exception {
		WebSocketStompClient cliente = new WebSocketStompClient(new StandardWebSocketClient());
		cliente.setMessageConverter(new JacksonJsonMessageConverter()); // JSON <-> records
		StompSession sesion = cliente.connectAsync("ws://localhost:" + puerto + "/ws-reparto",
				new StompSessionHandlerAdapter() { }).get(5, TimeUnit.SECONDS);

		BlockingQueue<TelemetriaController.Telemetria> recibidos = new LinkedBlockingQueue<>();
		sesion.subscribe("/topic/pedidos.7", new StompFrameHandler() {
			@Override
			public Type getPayloadType(StompHeaders cabeceras) {
				return TelemetriaController.Telemetria.class;
			}

			@Override
			public void handleFrame(StompHeaders cabeceras, Object cuerpo) {
				recibidos.add((TelemetriaController.Telemetria) cuerpo);
			}
		});
		Thread.sleep(300); // la suscripción viaja por la red: se espera a que el servidor la registre
		sesion.send("/app/gps/7", new TelemetriaController.Posicion(4.711, -74.0721));

		TelemetriaController.Telemetria mensaje = recibidos.poll(5, TimeUnit.SECONDS);
		assertThat(mensaje).isEqualTo(new TelemetriaController.Telemetria(7, 4.711, -74.0721));
	}
}
```

</details>

**Nombres que aparecen aquí por primera vez:**

- `@LocalServerPort`: entrega el puerto que se abrió para la prueba.

**Ejemplo 2 · Correr las pruebas**

Se detiene la aplicación (la prueba arranca la suya) y se corren. La salida de Gradle se descarta: solo importa si terminó bien.

```bash
pkill -f '[R]epartoApiApplication'; sleep 2
./gradlew -q test > ../test.log 2>&1 && echo "las pruebas pasan"
```

```salida
las pruebas pasan
```

**Ejemplo 3 · Una prueba que falla de verdad**

Se cambia a propósito la longitud esperada, se corre y se vuelve a dejar como estaba:

```bash
sed -i '/isEqualTo/s/-74.0721/-74.0000/' src/test/java/co/reparto/api/TelemetriaWebSocketTests.java
./gradlew -q test > ../test.log 2>&1 || echo "la prueba falla"
grep -m1 -o "[0-9] tests completed, [0-9] failed" ../test.log
sed -i '/isEqualTo/s/-74.0000/-74.0721/' src/test/java/co/reparto/api/TelemetriaWebSocketTests.java
./gradlew -q test > ../test.log 2>&1 && echo "las pruebas pasan otra vez"
```

```salida
la prueba falla
2 tests completed, 1 failed
las pruebas pasan otra vez
```

#### Comprueba que funciona

1. Crea la prueba y corre `./gradlew test`. Debes ver: `BUILD SUCCESSFUL`.
2. Rompe y comprueba: comenta la línea `sesion.send(...)` y corre. Debes ver: la prueba falla porque `poll` devuelve `null` tras 5 segundos.

**Si no ves eso:** `cannot find symbol` en `JacksonJsonMessageConverter` → falta `spring-boot-starter-websocket-test` o la dependencia de Jackson; mira el tema 1. La prueba falla a veces con `null` → la suscripción tardó más que el `Thread.sleep(300)`; en un computador lento sube a 1000.

### Tema 6: El error más común: aceptar cualquier origen (`*`) · Integración · 20 min

#### Explicación

Un WebSocket **no** tiene la protección de «mismo origen» que sí tienen las peticiones `fetch` de los navegadores: cualquier página web puede abrir una conexión a tu servidor desde el navegador de **tu usuario**, con sus cookies. Lo único que lo impide es que el servidor mire la cabecera `Origin` (quién es la página que pide la conexión) y rechace los que no conoce.

**Para qué sirve reconocerlo:** si por comodidad se configura `setAllowedOriginPatterns("*")`, cualquier página maliciosa que el usuario visite podría conectarse a `reparto-api` en su nombre y leer o enviar mensajes. Es el atajo de «con `*` funciona todo» que se queda en producción.

**Cómo se hace:** probamos los dos casos a mano: una página legítima (`http://localhost:8080`) y una ajena (`http://malo.example`), primero con la configuración del tema 2 y después con `*`.

**Por qué funciona la defensa:** con la lista cerrada, Spring responde `403` a los orígenes que no están, antes de abrir la conexión.

#### Ejemplos

```animacion
sb18-rt-error-fugas
```

**Ejemplo 1 · Con la lista cerrada (la correcta)**

```bash
nohup ./gradlew bootRun > ../app3.log 2>&1 &
until curl -s -o /dev/null localhost:8080/; do sleep 2; done; echo "arrancó"
curl -s -o /dev/null -w 'propio: %{http_code}\n' --max-time 2 -H "Connection: Upgrade" -H "Upgrade: websocket" -H "Sec-WebSocket-Version: 13" -H "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==" -H "Origin: http://localhost:8080" http://localhost:8080/ws-reparto
curl -s -o /dev/null -w 'ajeno: %{http_code}\n' --max-time 2 -H "Connection: Upgrade" -H "Upgrade: websocket" -H "Sec-WebSocket-Version: 13" -H "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==" -H "Origin: http://malo.example" http://localhost:8080/ws-reparto
```

```salida
arrancó
propio: 101
ajeno: 403
```

**Ejemplo 2 · Con `*` (el atajo peligroso)**

Se cambia una línea de la configuración, se reinicia y se repite la prueba con el origen ajeno:

```bash
pkill -f '[R]epartoApiApplication'; sleep 2
sed -i 's|setAllowedOriginPatterns("http://localhost:\*")|setAllowedOriginPatterns("*")|' src/main/java/co/reparto/api/WebSocketConfig.java
grep -c 'setAllowedOriginPatterns("\*")' src/main/java/co/reparto/api/WebSocketConfig.java
nohup ./gradlew bootRun > ../app4.log 2>&1 &
until curl -s -o /dev/null localhost:8080/; do sleep 2; done; echo "arrancó"
curl -s -o /dev/null -w 'ajeno con *: %{http_code}\n' --max-time 2 -H "Connection: Upgrade" -H "Upgrade: websocket" -H "Sec-WebSocket-Version: 13" -H "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==" -H "Origin: http://malo.example" http://localhost:8080/ws-reparto
```

```salida
1
arrancó
ajeno con *: 101
```

La página ajena ahora sí se conecta (`101`). Se deja todo como estaba:

```bash
pkill -f '[R]epartoApiApplication'; sleep 2
sed -i 's|setAllowedOriginPatterns("\*")|setAllowedOriginPatterns("http://localhost:*")|' src/main/java/co/reparto/api/WebSocketConfig.java
grep -c 'setAllowedOriginPatterns("http://localhost:\*")' src/main/java/co/reparto/api/WebSocketConfig.java
```

```salida
1
```

#### Comprueba que funciona

1. Con la lista cerrada, pide la conexión con `Origin: http://localhost:8080` y con `Origin: http://malo.example`. Debes ver: `101` la primera y `403` la segunda.
2. Cambia a `"*"`, reinicia y repite la del origen ajeno. Debes ver: `101`: ya cualquiera se conecta.
3. Rompe y comprueba: vuelve a la lista cerrada y agrega tu dominio real en producción (por ejemplo `https://reparto.example`) en vez de `*`. Debes ver: `403` para los demás.

**Si no ves eso:** el origen ajeno da `101` con la lista cerrada → olvidaste reiniciar la aplicación después de cambiar la configuración. En producción la lista debe tener los dominios reales con `https`, nunca `*`.

**Para ir más allá:** [WebSocket en la documentación de Spring](https://docs.spring.io/spring-framework/reference/web/websocket.html) · [El protocolo STOMP](https://stomp.github.io/stomp-specification-1.2.html) · [Seguridad de WebSocket y el origen (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html#websocket-implementation-hints)

### Tema 7: Varias copias y broker externo con enableStompBrokerRelay · Integración · 25 min

#### Explicación

`enableSimpleBroker("/topic")` guarda las suscripciones en la RAM de **una sola** instancia de `reparto-api`. Cuando despliegas dos o más copias detrás de un balanceador, un conductor conectado a la copia B envía una posición que el observador conectado a la copia A nunca recibe.

**Para qué sirve:** permitir escalar horizontalmente el servidor WebSocket sin perder mensajes entre réplicas.

**Cómo se hace:** se reemplaza el broker en memoria por un **broker STOMP externo** (por ejemplo RabbitMQ con el plugin `rabbitmq_stomp` en el puerto `61613`) usando `enableStompBrokerRelay("/topic")`. Todas las copias se conectan al mismo broker mediante TCP (`io.projectreactor.netty:reactor-netty`).

**Por qué importa el balanceador:** el WebSocket vive sobre una conexión TCP larga, pero si además habilitas fallbacks HTTP/SockJS debes activar *sticky sessions* durante el handshake.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'primaryColor': '#e0f2fe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#0284c7', 'lineColor': '#334155', 'secondaryColor': '#fef3c7', 'tertiaryColor': '#dcfce7'}}}%%
flowchart LR
    LB["Balanceador (sticky handshake)"] --> A["Copia A (:18081)"]
    LB --> B["Copia B (:18082)"]
    A <-->|"STOMP relay :61613"| RMQ["RabbitMQ STOMP (externo)"]
    B <-->|"STOMP relay :61613"| RMQ
    OBS["Observador (pedido 7)"] --- A
    COND["Conductor (pedido 7)"] --- B
```

#### Ejemplos

```animacion
sb16-ws-broker
```

**Ejemplo 1 · Reproducir el fallo con dos copias en vivo**

Los dos clientes solo saben conectarse al puerto 8080. Primero se les agrega un tercer argumento, el puerto, y se muestra en sus mensajes. Después se construye el `jar` (con `./gradlew bootJar`), se levantan dos copias en `:18081` y `:18082` y se espera a que respondan. El observador se conecta a una copia y el conductor envía a la otra:

```bash
pkill -f '[R]epartoApiApplication'; sleep 2
sed -i -e 's|^const pedido = process.argv\[2\];|&\nconst puerto = process.argv[3] \|\| 8080;|' \
  -e "s|'ws://localhost:8080/ws-reparto'|\`ws://localhost:\${puerto}/ws-reparto\`|" \
  -e "s|al pedido', pedido)|al pedido', pedido, 'en :' + puerto)|" clientes/observador.mjs clientes/conductor.mjs
./gradlew -q bootJar
java -jar build/libs/reparto-api-0.0.1-SNAPSHOT.jar --server.port=18081 > ../copia1.log 2>&1 &
java -jar build/libs/reparto-api-0.0.1-SNAPSHOT.jar --server.port=18082 > ../copia2.log 2>&1 &
until curl -s -o /dev/null localhost:18081/ && curl -s -o /dev/null localhost:18082/; do sleep 2; done
node clientes/observador.mjs 7 18081 > obs-18081.txt 2>&1 &
sleep 1
node clientes/conductor.mjs 7 18082
sleep 1
cat obs-18081.txt
grep -c recibido obs-18081.txt
pkill -f '[r]eparto-api-0.0.1'; sleep 3
```

```salida
posición enviada al pedido 7 en :18082
suscrito al pedido 7 en :18081
0
```

El `0` es el fallo: cada copia solo conoce a sus propios suscriptores, así que la posición que llegó a `:18082` nunca salió hacia el cliente de `:18081`.

**Ejemplo 2 · Activar `enableStompBrokerRelay` con Reactor Netty**

Spring necesita un cliente TCP para hablar con el broker externo. En `build.gradle.kts` se añade `reactor-netty`. Abajo está solo el bloque `dependencies`: reemplaza ese bloque y deja igual el resto del archivo.

`reparto-api/build.gradle.kts`

```kotlin
dependencies {
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	implementation("org.springframework.boot:spring-boot-starter-websocket")
	// Cliente TCP requerido por enableStompBrokerRelay para conectarse al broker STOMP
	implementation("io.projectreactor.netty:reactor-netty")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testImplementation("org.springframework.boot:spring-boot-starter-websocket-test")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}
```

`reparto-api/src/main/java/co/reparto/api/WebSocketConfig.java`

<details>
<summary>Red de seguridad: ver código completo (52 líneas)</summary>

```java
package co.reparto.api;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

	// Conserva el broker en memoria en pruebas locales y activa el relay solo cuando hay broker externo.
	@Value("${reparto.ws.broker:simple}")
	private String tipoBroker;

	@Value("${reparto.ws.relay-host:localhost}")
	private String relayHost;

	@Value("${reparto.ws.relay-port:61613}")
	private int relayPort;

	@Value("${reparto.ws.relay-user:guest}")
	private String relayUser;

	@Value("${reparto.ws.relay-pass:guest}")
	private String relayPass;

	@Override
	public void registerStompEndpoints(StompEndpointRegistry registry) {
		// Solo se aceptan orígenes explícitos; nunca "*".
		registry.addEndpoint("/ws-reparto").setAllowedOriginPatterns("http://localhost:*");
	}

	@Override
	public void configureMessageBroker(MessageBrokerRegistry registry) {
		registry.setApplicationDestinationPrefixes("/app");
		if ("relay".equalsIgnoreCase(tipoBroker)) {
			// Todas las copias reenvían suscripciones y publicaciones al mismo broker STOMP externo.
			registry.enableStompBrokerRelay("/topic")
					.setRelayHost(relayHost)
					.setRelayPort(relayPort)
					.setClientLogin(relayUser)
					.setClientPasscode(relayPass)
					.setSystemLogin(relayUser)
					.setSystemPasscode(relayPass);
		} else {
			registry.enableSimpleBroker("/topic");
		}
	}
}
```

</details>

La compilación y las pruebas existentes con `reparto.ws.broker=simple` se verificaron en verde con `./gradlew test` (`BUILD SUCCESSFUL`).

**Ejemplo 3 · Broker RabbitMQ con STOMP (requiere Docker)**

Este paso **no se ejecutó** en el entorno de verificación (sin Docker/RabbitMQ instalados). En tu máquina con Docker, guarda `compose.yaml` y activa `rabbitmq_stomp` para probar ambas copias con `--reparto.ws.broker=relay`:

`reparto-api/compose.yaml`

```yaml
services:
  rabbitmq:
    # Imagen oficial con panel web en :15672; habilita STOMP en :61613 al arrancar
    image: rabbitmq:4-management
    ports:
      - "61613:61613"
      - "15672:15672"
    # Activa el plugin STOMP antes de lanzar el servidor de mensajería
    command: sh -c "rabbitmq-plugins enable --offline rabbitmq_stomp && exec rabbitmq-server"
```

Con el código ya cambiado se construye otra vez el `jar`, se levanta RabbitMQ y se repite la misma prueba con `--reparto.ws.broker=relay`:

```bash
docker compose up -d
sleep 15
./gradlew -q bootJar
java -jar build/libs/reparto-api-0.0.1-SNAPSHOT.jar --server.port=18081 --reparto.ws.broker=relay > ../copia1.log 2>&1 &
java -jar build/libs/reparto-api-0.0.1-SNAPSHOT.jar --server.port=18082 --reparto.ws.broker=relay > ../copia2.log 2>&1 &
until curl -s -o /dev/null localhost:18081/ && curl -s -o /dev/null localhost:18082/; do sleep 2; done
sleep 3
node clientes/observador.mjs 7 18081 > obs-18081.txt 2>&1 &
sleep 1
node clientes/conductor.mjs 7 18082
sleep 1
cat obs-18081.txt
grep -c recibido obs-18081.txt
pkill -f '[r]eparto-api-0.0.1'; sleep 3
docker compose down
```

```salida
posición enviada al pedido 7 en :18082
suscrito al pedido 7 en :18081
recibido: {"pedidoId":7,"lat":4.711,"lng":-74.0721}
1
```

*(En producción, reemplaza `guest`/`guest` por credenciales dedicadas leídas desde variables de entorno y cifra el canal interno con TLS.)*

#### Comprueba que funciona

1. Con `enableSimpleBroker` y dos copias en `:18081` y `:18082`, repite la prueba del Ejemplo 1: `grep -c recibido obs-18081.txt` devuelve `0`.
2. Añade `reactor-netty`, actualiza `WebSocketConfig.java` y ejecuta `./gradlew test`. Debes ver: `BUILD SUCCESSFUL`.
3. **Rompe y comprueba · 2 min:** arranca una copia con `--reparto.ws.broker=relay --reparto.ws.relay-port=61699` (sin ningún broker escuchando en ese puerto). Verás en el log los errores de conexión TCP del `StompBrokerRelayMessageHandler` porque no existe el broker externo.

**Si no ves eso:** `NoClassDefFoundError` de Netty al usar `enableStompBrokerRelay` → falta `implementation("io.projectreactor.netty:reactor-netty")` en `build.gradle.kts`. Si en Docker RabbitMQ rechaza la conexión desde `localhost`, confirma que `rabbitmq_stomp` quedó habilitado y que el puerto `61613` está publicado.

**Para ir más allá:** [Broker relay externo en Spring WebSocket](https://docs.spring.io/spring-framework/reference/web/websocket/stomp/handle-broker-relay.html) · [Plugin STOMP de RabbitMQ](https://www.rabbitmq.com/docs/stomp)

## Autoevaluación del capítulo

```practica
id: sb16-websocket
pregunta: Un WebSocket (con STOMP) se diferencia de HTTP normal en que...
opciones:
- Es más lento
- [x] Mantiene un canal bidireccional abierto: el servidor puede empujar mensajes al cliente
- Solo sirve imágenes
- No necesita servidor
pista: Doble vía y persistente.
paso: HTTP es pregunta-respuesta y se cierra.
paso: El WebSocket deja un canal abierto donde el servidor también empuja.
```

```practica
id: sb16-stomp
pregunta: STOMP sobre WebSocket aporta...
opciones:
- Cifrado
- [x] Un protocolo de mensajería con destinos (suscribirse a /topic/...) sobre el canal
- Persistencia en base de datos
- Balanceo de carga
pista: Da estructura de "temas" al canal crudo.
paso: Un WebSocket crudo solo pasa bytes.
paso: STOMP añade destinos y suscripciones, como una mensajería.
```

```practica
id: sb16-broker-externo
pregunta: Si despliegas dos copias de reparto-api con WebSockets STOMP, ¿por qué enableSimpleBroker falla?
opciones:
- Porque no soporta JSON
- [x] Porque cada copia guarda sus suscripciones en su propia RAM y los mensajes no cruzan entre copias
- Porque bloquea el puerto 8080
- Porque STOMP no permite más de un usuario
pista: Piensa dónde viven los suscriptores cuando hay dos procesos distintos.
paso: Cada copia tiene su propia memoria aislada.
paso: Un broker STOMP externo (enableStompBrokerRelay) centraliza suscripciones y entregas entre todas las copias.
```
