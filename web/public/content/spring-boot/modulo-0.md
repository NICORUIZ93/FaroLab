# Módulo 0: Spring Boot desde cero

**Objetivo:** entender qué es un servidor web y una API, instalar el JDK 25, crear el proyecto `reparto-api` con Spring Initializr, arrancarlo con `./gradlew bootRun` y responder tu primera petición con un `@RestController`.

**Para practicar:** todo el curso construye un solo proyecto, `reparto-api`: la API de pedidos de una empresa de domicilios. Lo creas en el tema 4 dentro de tu carpeta personal (`~/reparto-api`). Ejecuta los comandos desde esa carpeta (en Windows, `gradlew` en vez de `./gradlew`).

**Sigues con:** [Módulo 1: Inversión de control (IoC) y beans](/curso/spring-boot/1).

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#java)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este curso usa **Java con Spring**. El código va en IntelliJ IDEA o VS Code, en archivos `.java`, y el proyecto se ejecuta con `mvn` o `./gradlew`. Lo que debes instalar está más abajo en este módulo.

## Aprende construyendo

### Tema 1: Dónde estamos · Básico · 5 min

#### Explicación

Este es el primer capítulo: no hay nada todavía. Al terminar tendrás el proyecto `reparto-api` funcionando en tu computador, con dos direcciones que responden: `/hola` (un texto) y `/pedidos` (una lista en JSON). Todo lo que sigue en el curso (base de datos, pruebas, seguridad, mensajería) se le agrega a este mismo proyecto. Lo nuevo de este capítulo está resaltado.

```mermaid
flowchart LR
    cliente["curl o el navegador"] -->|"GET /hola<br/>GET /pedidos"| app["reparto-api<br/>Spring Boot :8080"]
    app --> saludo["SaludoController"]
    app --> pedidos["PedidoController"]
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class app,saludo,pedidos nuevo
```

#### Ejemplos

```animacion
sb00-donde-estamos
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · A dónde vas a llegar**

Así responde `reparto-api` al final del capítulo. No tienes que escribir nada todavía: es la meta.

```salida
$ ./gradlew bootRun
 :: Spring Boot ::                (v4.2.0)
2026-12-08T22:50:39.181-05:00  INFO 7253 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : No active profile set, falling back to 1 default profile: "default"
2026-12-08T22:50:41.339-05:00  INFO 7253 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T22:50:41.347-05:00  INFO 7253 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 3.306 seconds (process running for 4.765)

$ curl -s -i localhost:8080/pedidos
HTTP/1.1 200 
Content-Type: application/json
Content-Length: 47
Date: Wed, 09 Dec 2026 03:50:43 GMT

["Pedido 1: Ana Gómez","Pedido 2: Luis Peña"]
```

`Started RepartoApiApplication` dice que la aplicación arrancó, y `curl` (un programa que hace peticiones desde la terminal) recibe la lista de pedidos en formato JSON.

#### Comprueba que funciona

1. Este capítulo arranca de cero: la salida del Ejemplo 1 es la meta. Cuando termines el tema 7, ejecuta `./gradlew bootRun` dentro de `~/reparto-api`. Debes ver: `Tomcat started on port 8080 (http) with context path '/'` y luego `Started RepartoApiApplication in …`.
2. En otra terminal, ejecuta `curl -s -i localhost:8080/pedidos`. Debes ver: `HTTP/1.1 200`, `Content-Type: application/json` y `["Pedido 1: Ana Gómez","Pedido 2: Luis Peña"]`.

**Si no ves eso:** la terminal dice que no encuentra `./gradlew` → no estás dentro de `~/reparto-api`; entra con `cd ~/reparto-api`. `curl` no muestra nada → la aplicación no está corriendo; arráncala primero en la otra terminal.

### Tema 2: Instalar el JDK 25 · Básico · 15 min

#### Explicación

**Qué es:** para ver una película en un formato raro necesitas el reproductor que la entiende. El **JDK** (Java Development Kit) es el kit para programar en Java: trae `javac`, que traduce tu código, y `java`, que lo ejecuta. Spring Boot 4.2 es Java, así que sin JDK no arranca nada.

**Para qué sirve:** `reparto-api` se compila y se ejecuta con Java 25, la versión de soporte largo (LTS) que usa este curso. Si tienes otra versión instalada, Gradle no encontrará la que pide el proyecto y el arranque falla.

**Cómo se hace:** instalas Temurin 25 (la distribución gratuita de Eclipse Adoptium) con el instalador de tu sistema, abres una terminal nueva y compruebas con `java -version`. Después ejecutas un archivo Java de prueba.

#### Ejemplos

```animacion
sb00-jdk
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · Instalar y comprobar la versión**

1. Windows: abre PowerShell y escribe `winget install EclipseAdoptium.Temurin.25.JDK`.
2. macOS: con Homebrew, escribe `brew install --cask temurin@25`.
3. Linux (Ubuntu o Debian): escribe `sudo apt install openjdk-25-jdk`.
4. Cierra la terminal, abre una nueva y escribe los dos comandos de abajo.

```salida
$ java -version
openjdk version "25.0.5.1" 2026-11-17
OpenJDK Runtime Environment (build 25.0.5.1+2-1-24.04.1-Ubuntu)
OpenJDK 64-Bit Server VM (build 25.0.5.1+2-1-24.04.1-Ubuntu, mixed mode, sharing)

$ javac -version
javac 25.0.5.1
```

La primera línea debe decir `25`. El nombre de la distribución (aquí `Ubuntu`, en tu equipo quizá `Temurin`) cambia; el número es lo que importa. Si la terminal dice «command not found», el instalador no agregó Java al `PATH`: cierra y abre la terminal otra vez.

**Ejemplo 2 · Tu primer programa en Java**

Crea una carpeta `~/primeros-pasos` y dentro el archivo `Hola.java`. Desde Java 25, un archivo puede tener solo un método `main` (sin clase) e imprimir con `IO.println`.

`Hola.java`

```java
void main() {
    IO.println("Hola, Reparto: Java " + Runtime.version().feature() + " funciona");
}
```

```salida
$ java Hola.java
Hola, Reparto: Java 25 funciona
```

`java Hola.java` compila y ejecuta el archivo en un solo paso. `Runtime.version().feature()` devuelve el número de la versión de Java que lo está ejecutando: 25.

#### Comprueba que funciona

1. Abre una terminal nueva y ejecuta `java -version`. Debes ver: una primera línea con `version "25` (por ejemplo `openjdk version "25.0.5.1"`).
2. Ejecuta `javac -version`. Debes ver: `javac 25` seguido del resto del número.
3. En `~/primeros-pasos`, guarda `Hola.java` y ejecuta `java Hola.java`. Debes ver: `Hola, Reparto: Java 25 funciona`.

**Si no ves eso:** dice «command not found» → abriste la terminal antes de instalar; ciérrala y abre una nueva. Sale `version "21` u otro número → tienes otro JDK primero en el `PATH`; instala el 25 y abre otra terminal. `java Hola.java` falla en `void main()` → ese JDK no es el 25.

### Tema 3: Qué es un servidor web y una API · Básico · 15 min

#### Explicación

**Qué es:** en un restaurante, el comensal no entra a la cocina: le pide al mesero, el mesero va a la cocina y vuelve con el plato. Un **servidor web** es un programa que se queda escuchando en un **puerto** (una puerta numerada del computador, como la 8080) y responde peticiones **HTTP**. Una **API** es el menú de ese mesero: las direcciones que acepta y los datos que devuelve, casi siempre en **JSON**.

**Para qué sirve:** la app del celular de Reparto no lee la base de datos; le pide a la API «dame los pedidos» con `GET /pedidos`. La API decide qué responder y con qué **código de estado**: `200` (todo bien) o `404` (no existe).

**Cómo se hace:** primero ves un servidor que entrega un archivo, luego escribes un mesero de 20 líneas con Java puro. Ese trabajo es el que Spring Boot hará por ti.

#### Ejemplos

```animacion
sb00-servidor-api
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · Un servidor web que entrega un archivo**

El JDK trae `jwebserver`, un servidor web mínimo. En `~/primeros-pasos/www` crea `index.html` y ponlo a servir. En otra terminal, pídele el archivo con `curl -i` (la `-i` muestra también la cabecera de la respuesta).

`www/index.html`

```text
<h1>Domicilios Reparto</h1>
```

```salida
$ jwebserver -p 8000 -d ~/primeros-pasos/www
Binding to loopback by default. For all interfaces use "-b 0.0.0.0" or "-b ::".
Serving ~/primeros-pasos/www and subdirectories on 127.0.0.1 port 8000
URL http://127.0.0.1:8000/

$ curl -s -i localhost:8000/index.html
HTTP/1.1 200 OK
Date: Wed, 09 Dec 2026 03:48:44 GMT
Last-modified: Wed, 9 Dec 2026 03:48:22 GMT
Content-type: text/html
Content-length: 28

<h1>Domicilios Reparto</h1>
```

`HTTP/1.1 200 OK` es el código de estado: la petición salió bien. Debajo van las cabeceras (`Content-type: text/html` dice qué tipo de contenido es) y, después de la línea en blanco, el contenido. Detén el servidor con `Ctrl+C`.

**Ejemplo 2 · Un mesero que responde JSON: una API**

`Mesero.java` usa el servidor HTTP que trae Java (`HttpServer`) para atender la dirección `/pedidos` en el puerto 8080 y responder una lista en JSON.

`Mesero.java`

```java
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;

void main() throws Exception {
    HttpServer servidor = HttpServer.create(new InetSocketAddress(8080), 0);
    servidor.createContext("/pedidos", intercambio -> {
        byte[] cuerpo = """
                ["Pedido 1: Ana Gómez", "Pedido 2: Luis Peña"]
                """.strip().getBytes(StandardCharsets.UTF_8);
        intercambio.getResponseHeaders().add("Content-Type", "application/json");
        intercambio.sendResponseHeaders(200, cuerpo.length);
        intercambio.getResponseBody().write(cuerpo);
        intercambio.close();
    });
    servidor.start();
    IO.println("El mesero atiende en http://localhost:8080/pedidos");
}
```

```salida
$ java Mesero.java
El mesero atiende en http://localhost:8080/pedidos

$ curl -s -i localhost:8080/pedidos
HTTP/1.1 200 OK
Date: Wed, 09 Dec 2026 03:48:50 GMT
Content-type: application/json
Content-length: 48

["Pedido 1: Ana Gómez", "Pedido 2: Luis Peña"]

$ curl -s -i localhost:8080/clientes
HTTP/1.1 404 Not Found
Content-Length: 50
Content-Type: text/html
Connection: close

<h1>404 Not Found</h1>No context found for request
```

`/pedidos` responde `200` con `Content-type: application/json`. `/clientes` no está en el menú, así que el servidor responde `404 Not Found`. Detén el mesero con `Ctrl+C`: en el tema 7, Spring Boot hace este mismo trabajo con tres líneas.

#### Comprueba que funciona

1. Guarda `www/index.html`, arranca `jwebserver -p 8000 -d ~/primeros-pasos/www` y en otra terminal ejecuta `curl -s -i localhost:8000/index.html`. Debes ver: `HTTP/1.1 200 OK`, `Content-type: text/html` y `<h1>Domicilios Reparto</h1>`.
2. Detén `jwebserver` con `Ctrl+C`, ejecuta `java Mesero.java` y luego `curl -s -i localhost:8080/pedidos`. Debes ver: `HTTP/1.1 200 OK`, `Content-type: application/json` y `["Pedido 1: Ana Gómez", "Pedido 2: Luis Peña"]`.
3. Pide una dirección que no está en el menú: `curl -s -i localhost:8080/clientes`. Debes ver: `HTTP/1.1 404 Not Found`.

**Si no ves eso:** `curl` no muestra nada → el servidor no está corriendo o lo detuviste; arráncalo en la otra terminal. `jwebserver` dice que la carpeta no existe → escribiste mal la ruta de `-d`; revisa que `~/primeros-pasos/www` exista.

### Tema 4: Spring Initializr (start.spring.io) · Básico · 15 min

#### Explicación

**Qué es:** como pedir un mueble que llega con las piezas cortadas y los tornillos contados. **Spring Initializr** (start.spring.io) es la página oficial que arma un proyecto de Spring Boot listo para abrir: eliges el sistema de construcción, la versión de Java, el paquete y las **dependencias** (librerías), y descargas un `.zip`.

**Para qué sirve:** armar a mano un proyecto exige saber qué versiones van juntas. Para `reparto-api`, la página entrega el `build.gradle.kts` correcto para Spring Boot 4.2.0, el wrapper de Gradle y la clase que arranca la aplicación.

**Cómo se hace:** eliges las opciones en la página (o las mandas con `curl` a su API), descomprimes el `.zip` y revisas qué archivos llegaron.

#### Ejemplos

```animacion
sb00-initializr
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · Elegir las opciones en la página**

En start.spring.io elige:

1. Project: **Gradle - Kotlin**. Language: **Java**. Spring Boot: **4.2.0**.
2. Group: `co.reparto`. Artifact: `reparto-api`. Package name: `co.reparto.api`. Java: **25**.
3. Dependencies: **Spring Web**.
4. Toca **GENERATE**: se descarga `reparto-api.zip`. Guárdalo en tu carpeta personal (`~`).

**Ejemplo 2 · Lo mismo desde la terminal**

La página tiene una API con las mismas opciones. Este comando descarga el mismo `.zip`; el segundo lo descomprime y lista sus archivos (sin la carpeta interna `gradle/`).

```salida
$ curl -s https://start.spring.io/starter.zip -d type=gradle-project-kotlin -d language=java -d bootVersion=4.2.0 -d groupId=co.reparto -d artifactId=reparto-api -d name=reparto-api -d packageName=co.reparto.api -d javaVersion=25 -d dependencies=web -o reparto-api.zip && du -h reparto-api.zip
60K	reparto-api.zip

$ unzip -q reparto-api.zip -d reparto-api && cd reparto-api && find . -type f -not -path "./gradle/*" | sort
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

`gradlew` y `gradlew.bat` son el **Gradle Wrapper**: descargan la versión correcta de Gradle la primera vez, así que no tienes que instalar Gradle. `HELP.md` trae enlaces de ayuda y `.gitignore` le dice a Git qué no guardar.

#### Comprueba que funciona

1. Descarga el proyecto (desde la página o con el `curl` del Ejemplo 2) y ejecuta `du -h reparto-api.zip`. Debes ver: un tamaño cercano a `60K`.
2. Descomprime y lista los archivos con el comando `find` del Ejemplo 2. Debes ver: entre otros, `./build.gradle.kts`, `./gradlew` y `./src/main/java/co/reparto/api/RepartoApiApplication.java`.

**Si no ves eso:** aparece `pom.xml` en vez de `build.gradle.kts` → elegiste Maven; vuelve a generar con **Gradle - Kotlin**. La ruta dice otro paquete (por ejemplo `com/example/demo`) → no cambiaste Group, Artifact y Package name; genera de nuevo con `co.reparto`, `reparto-api` y `co.reparto.api`.

### Tema 5: La estructura del proyecto y build.gradle.kts · Básico · 15 min

#### Explicación

**Qué es:** como la lista de ingredientes de una receta. **`build.gradle.kts`** es el archivo que le dice a **Gradle** (la herramienta que compila, prueba y empaqueta) qué plugins usar, qué versión de Java pedir y qué dependencias descargar. El `.kts` indica que está escrito en Kotlin.

**Para qué sirve:** en `reparto-api`, una sola línea (`spring-boot-starter-webmvc`) trae el servidor Tomcat, Spring MVC y Jackson para el JSON. Un **starter** es un paquete de dependencias que ya funcionan juntas. El código va en `src/main/java`, la configuración en `src/main/resources` y las pruebas en `src/test/java`.

**Cómo se hace:** lees los dos archivos de Gradle, compilas con `./gradlew build` y miras el árbol de dependencias.

#### Ejemplos

```animacion
sb00-gradle
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · Los archivos de Gradle**

Así llegan de start.spring.io, con tabulaciones. `settings.gradle.kts` solo da el nombre del proyecto.

`settings.gradle.kts`

```kotlin
rootProject.name = "reparto-api"
```

`build.gradle.kts`

```kotlin
plugins {
	java
	// Gestiona versiones compatibles de todas las dependencias de Spring
	id("org.springframework.boot") version "4.2.0"
	id("io.spring.dependency-management") version "1.1.7"
}

group = "co.reparto"
version = "0.0.1-SNAPSHOT"

java {
	toolchain {
		// Fija el JDK esperado sin depender del Java por defecto del sistema
		languageVersion = JavaLanguageVersion.of(25)
	}
}

repositories {
	mavenCentral()
}

dependencies {
	// Separa las dependencias de producción de las exclusivas para pruebas
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.withType<Test> {
	// Habilita JUnit 5 como motor de ejecución de pruebas
	useJUnitPlatform()
}
```

```salida
$ ./gradlew build
BUILD SUCCESSFUL in 5s

$ ls build/libs
reparto-api-0.0.1-SNAPSHOT-plain.jar
reparto-api-0.0.1-SNAPSHOT.jar
```

`plugins` activa Java y Spring Boot 4.2.0. `toolchain` pide Java 25. En `dependencies`, `implementation` es para el programa, `testImplementation` solo para las pruebas. `./gradlew build` compiló, ejecutó la prueba que trae el proyecto y dejó en `build/libs` el `.jar` listo para ejecutar.

**Ejemplo 2 · Lo que trae el starter**

`./gradlew dependencies` muestra el árbol: cada línea con `+---` o `\---` es una dependencia, y debajo, las que esa trae.

```salida
$ ./gradlew -q dependencies --configuration runtimeClasspath | head -12
------------------------------------------------------------
Root project 'reparto-api'
------------------------------------------------------------

runtimeClasspath - Runtime classpath of source set 'main'.
\--- org.springframework.boot:spring-boot-starter-webmvc -> 4.2.0
     +--- org.springframework.boot:spring-boot-starter:4.2.0
     |    +--- org.springframework.boot:spring-boot-starter-logging:4.2.0
     |    |    +--- ch.qos.logback:logback-classic:1.6.6
     |    |    |    +--- ch.qos.logback:logback-core:1.6.6
     |    |    |    \--- org.slf4j:slf4j-api:2.0.19 -> 2.0.20
```

Una línea en `build.gradle.kts` trajo el starter base de Spring Boot, el sistema de logs (Logback) y, más abajo en el árbol, Tomcat y Jackson. Por eso nunca escribes sus versiones: el plugin de Spring Boot las elige.

#### Comprueba que funciona

1. Abre `build.gradle.kts` y busca la línea de dependencias. Debes ver: `implementation("org.springframework.boot:spring-boot-starter-webmvc")` y `languageVersion = JavaLanguageVersion.of(25)`.
2. Ejecuta `./gradlew build` dentro de `~/reparto-api`. Debes ver: `BUILD SUCCESSFUL`.
3. Ejecuta `ls build/libs`. Debes ver: `reparto-api-0.0.1-SNAPSHOT.jar` y `reparto-api-0.0.1-SNAPSHOT-plain.jar`.
4. Ejecuta el comando `dependencies` del Ejemplo 2. Debes ver: `\--- org.springframework.boot:spring-boot-starter-webmvc -> 4.2.0` y debajo `spring-boot-starter:4.2.0`.

**Si no ves eso:** falla diciendo que no encuentra una instalación de Java que cumpla `languageVersion=25` → Gradle no encuentra el JDK 25; vuelve al tema 2. Dice que no encuentra `./gradlew` → no estás en la carpeta del proyecto; entra con `cd ~/reparto-api`.

### Tema 6: @SpringBootApplication y ./gradlew bootRun · Básico · 15 min

#### Explicación

**Qué es:** es el interruptor general de la casa. **`@SpringBootApplication`** marca la clase principal: le dice a Spring que busque las piezas del proyecto en ese paquete y sus subpaquetes, y que configure solo lo que encuentra (por ejemplo, un servidor web si está Spring Web). `SpringApplication.run` lo enciende todo.

**Para qué sirve:** con esa clase y Spring Web, `reparto-api` ya es un servidor que escucha en el puerto 8080, sin escribir nada más. **`./gradlew bootRun`** compila y arranca la aplicación desde la terminal.

**Cómo se hace:** abres la clase `RepartoApiApplication`, ejecutas `./gradlew bootRun` y, en otra terminal, le haces una petición con `curl`. La detienes con `Ctrl+C`.

#### Ejemplos

```animacion
sb00-bootrun
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · Arrancar el proyecto vacío**

Sin cambiar nada de lo que llegó en el `.zip`:

`src/main/java/co/reparto/api/RepartoApiApplication.java`

```java
package co.reparto.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

// Activa la autoconfiguración y el escaneo de componentes bajo co.reparto.api
@SpringBootApplication
public class RepartoApiApplication {

	public static void main(String[] args) {
		// Arranca el contenedor de Spring y el servidor web embebido
		SpringApplication.run(RepartoApiApplication.class, args);
	}

}
```

```salida
$ ./gradlew bootRun
 :: Spring Boot ::                (v4.2.0)
2026-12-08T22:46:41.878-05:00  INFO 2382 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : No active profile set, falling back to 1 default profile: "default"
2026-12-08T22:46:44.178-05:00  INFO 2382 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T22:46:44.187-05:00  INFO 2382 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 2.643 seconds (process running for 2.934)
```

El logo de Spring dice la versión (4.2.0). `Tomcat started on port 8080` dice que el servidor está escuchando, y `Started RepartoApiApplication` que todo arrancó. La terminal se queda ocupada: el servidor sigue vivo hasta que oprimas `Ctrl+C`.

**Ejemplo 2 · Una petición al proyecto vacío**

Con el servidor arrancado, abre otra terminal y pide la raíz (`/`).

```salida
$ curl -s -i localhost:8080/
HTTP/1.1 404 
Content-Type: application/json
Transfer-Encoding: chunked
Date: Wed, 09 Dec 2026 03:46:46 GMT

{"timestamp":"2026-12-09T03:46:46.133Z","status":404,"error":"Not Found","path":"/"}
```

Responde `404`: el servidor funciona, pero todavía no hay ninguna dirección en el menú. Spring Boot arma solo esta respuesta de error en JSON con la hora, el estado y la ruta pedida.

#### Comprueba que funciona

1. Sin cambiar nada, ejecuta `./gradlew bootRun`. Debes ver: `:: Spring Boot ::                (v4.2.0)`, `Tomcat started on port 8080` y `Started RepartoApiApplication`.
2. En otra terminal, ejecuta `curl -s -i localhost:8080/`. Debes ver: `HTTP/1.1 404` y un JSON que termina en `"error":"Not Found","path":"/"}`.
3. Vuelve a la primera terminal y oprime `Ctrl+C`. Debes ver: que la terminal queda libre otra vez y `curl -s -i localhost:8080/` ya no responde.

**Si no ves eso:** sale «Port 8080 was already in use» → hay otra aplicación arrancada; mira el tema 8. `curl` no muestra nada → la aplicación aún no terminó de arrancar; espera la línea `Started RepartoApiApplication` y repite.

### Tema 7: El primer @RestController con @GetMapping · Básico · 20 min

#### Explicación

**Qué es:** el mesero de verdad, con su menú. Un **`@RestController`** es una clase cuyos métodos responden peticiones HTTP; lo que el método devuelve es la respuesta. **`@GetMapping("/hola")`** dice qué dirección atiende ese método cuando la petición es `GET` (la de leer).

**Para qué sirve:** es la puerta de entrada de `reparto-api`. Lo que en el tema 3 eran 20 líneas con `HttpServer`, aquí son tres. Si el método devuelve un texto, responde texto; si devuelve una lista, Spring la convierte en JSON con Jackson.

**Cómo se hace:** creas `SaludoController` junto a la clase principal, arrancas y pruebas con `curl`. Después creas `PedidoController` en el paquete `pedido`, que devuelve una lista.

#### Ejemplos

```animacion
sb00-rest-controller
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · GET /hola responde un texto**

Crea este archivo en la misma carpeta que `RepartoApiApplication.java`:

`src/main/java/co/reparto/api/SaludoController.java`

```java
package co.reparto.api;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

// Expone endpoints HTTP devolviendo el resultado directo en el cuerpo de respuesta
@RestController
public class SaludoController {

    // Mapea peticiones GET a /hola sin configuración de rutas externa
    @GetMapping("/hola")
    public String hola() {
        return "Hola desde reparto-api";
    }
}
```

```salida
$ ./gradlew bootRun
 :: Spring Boot ::                (v4.2.0)
2026-12-08T22:50:20.722-05:00  INFO 6393 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : No active profile set, falling back to 1 default profile: "default"
2026-12-08T22:50:21.831-05:00  INFO 6393 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T22:50:21.837-05:00  INFO 6393 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 1.538 seconds (process running for 1.949)

$ curl -s localhost:8080/hola
Hola desde reparto-api

$ curl -s -i localhost:8080/hola
HTTP/1.1 200 
Content-Type: text/plain;charset=UTF-8
Content-Length: 22
Date: Wed, 09 Dec 2026 03:50:23 GMT

Hola desde reparto-api
```

El texto que devuelve `hola()` es el cuerpo de la respuesta, con `Content-Type: text/plain`. Si cambias el texto, debes detener (`Ctrl+C`) y volver a arrancar para ver el cambio.

**Ejemplo 2 · GET /pedidos responde una lista en JSON**

Crea el paquete `pedido` (la carpeta `src/main/java/co/reparto/api/pedido`) y dentro este controlador. Cada funcionalidad de `reparto-api` vivirá en su propio paquete.

`src/main/java/co/reparto/api/pedido/PedidoController.java`

```java
package co.reparto.api.pedido;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

// Agrupa las rutas de pedidos dentro de su propio paquete de dominio
@RestController
public class PedidoController {

    // Jackson convierte la colección en JSON automáticamente al serializar
    @GetMapping("/pedidos")
    public List<String> listar() {
        return List.of("Pedido 1: Ana Gómez", "Pedido 2: Luis Peña");
    }
}
```

```salida
$ ./gradlew bootRun
 :: Spring Boot ::                (v4.2.0)
2026-12-08T22:50:39.181-05:00  INFO 7253 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : No active profile set, falling back to 1 default profile: "default"
2026-12-08T22:50:41.339-05:00  INFO 7253 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T22:50:41.347-05:00  INFO 7253 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 3.306 seconds (process running for 4.765)

$ curl -s -i localhost:8080/pedidos
HTTP/1.1 200 
Content-Type: application/json
Content-Length: 47
Date: Wed, 09 Dec 2026 03:50:43 GMT

["Pedido 1: Ana Gómez","Pedido 2: Luis Peña"]
```

Spring convirtió la `List<String>` en un arreglo JSON y puso `Content-Type: application/json`. El paquete `co.reparto.api.pedido` está debajo de `co.reparto.api`, así que `@SpringBootApplication` encontró el controlador sin que lo registraras.

#### Comprueba que funciona

1. Guarda `SaludoController.java`, detén la aplicación con `Ctrl+C` y arráncala de nuevo con `./gradlew bootRun`. Ejecuta `curl -s -i localhost:8080/hola`. Debes ver: `HTTP/1.1 200`, `Content-Type: text/plain;charset=UTF-8` y `Hola desde reparto-api`.
2. Guarda `PedidoController.java` en la carpeta `pedido`, reinicia y ejecuta `curl -s -i localhost:8080/pedidos`. Debes ver: `Content-Type: application/json` y `["Pedido 1: Ana Gómez","Pedido 2: Luis Peña"]`.

**Si no ves eso:** responde `404` con `"path":"/hola"` → no reiniciaste después de guardar, o el controlador quedó fuera de `co.reparto.api`; revisa la línea `package` y vuelve a arrancar. No compila porque no reconoce `GetMapping` o `RestController` → falta un `import` de `GetMapping` o `RestController`; cópialos del ejemplo.

### Tema 8: El error más común: el puerto 8080 ya está en uso · Básico · 10 min

#### Explicación

**Qué es:** dos meseros no pueden pararse en la misma puerta. Un puerto solo lo puede usar un programa a la vez. Si ya hay algo escuchando en el 8080 (casi siempre, otra terminal con `bootRun` que olvidaste), el segundo arranque falla con **APPLICATION FAILED TO START** y «Port 8080 was already in use».

**Para qué sirve reconocerlo:** en `reparto-api` vas a arrancar y detener la aplicación muchas veces por capítulo. Este mensaje no es un error de tu código: el código está bien, la puerta está ocupada.

**Cómo se hace:** provocas el error con dos arranques a la vez, lees el mensaje y lo arreglas de dos formas: detener el otro programa o arrancar en otro puerto con `--server.port`.

#### Ejemplos

```animacion
sb00-puerto-ocupado
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · Dos arranques a la vez**

Con `./gradlew bootRun` corriendo en una terminal, abre otra y vuelve a escribir el mismo comando.

```salida
$ ./gradlew bootRun
 :: Spring Boot ::                (v4.2.0)
2026-12-08T22:50:57.724-05:00  INFO 8052 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : No active profile set, falling back to 1 default profile: "default"
2026-12-08T22:50:59.458-05:00  WARN 8052 --- [reparto-api] [           main] ConfigServletWebServerApplicationContext : Exception encountered during context initialization - cancelling refresh attempt: org.springframework.context.ApplicationContextException: Failed to start bean 'webServerStartStop'
2026-12-08T22:50:59.498-05:00 ERROR 8052 --- [reparto-api] [           main] o.s.b.d.LoggingFailureAnalysisReporter   : 
***************************
APPLICATION FAILED TO START
***************************
Description:
Web server failed to start. Port 8080 was already in use.
Action:
Identify and stop the process that's listening on port 8080 or configure this application to listen on another port.
BUILD FAILED in 4s
```

El código compiló y Spring empezó a arrancar, pero el servidor web no pudo abrir el puerto. La sección `Action` sugiere las dos salidas: detener el proceso que usa el 8080 o configurar otro puerto. El arreglo más común: ve a la primera terminal y oprime `Ctrl+C`.

**Ejemplo 2 · Arrancar en otro puerto**

Si de verdad necesitas dos copias a la vez, la segunda puede usar otro puerto. `--args` le pasa opciones a la aplicación; `--server.port=8081` cambia el puerto solo para esa ejecución, sin tocar archivos.

```salida
$ ./gradlew bootRun --args='--server.port=8081'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T22:51:14.320-05:00  INFO 8511 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : No active profile set, falling back to 1 default profile: "default"
2026-12-08T22:51:15.397-05:00  INFO 8511 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8081 (http) with context path '/'
2026-12-08T22:51:15.403-05:00  INFO 8511 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 1.453 seconds (process running for 1.808)

$ curl -s localhost:8081/hola
Hola desde reparto-api

$ curl -s localhost:8080/hola
Hola desde reparto-api
```

Las dos copias responden: una en el 8080 y otra en el 8081. En el capítulo 1 verás cómo dejar opciones como esta guardadas en `application.yml`. Detén las dos con `Ctrl+C` antes de seguir.

#### Comprueba que funciona

1. Con `./gradlew bootRun` corriendo en una terminal, ejecuta el mismo comando en otra. Debes ver: `APPLICATION FAILED TO START` y `Web server failed to start. Port 8080 was already in use.`
2. Arréglalo arrancando la segunda copia con `./gradlew bootRun --args='--server.port=8081'`. Debes ver: `Tomcat started on port 8081 (http) with context path '/'`.
3. Ejecuta `curl -s localhost:8081/hola` y luego `curl -s localhost:8080/hola`. Debes ver: `Hola desde reparto-api` en las dos.
4. Detén las dos copias con `Ctrl+C`. Debes ver: que `curl -s localhost:8080/hola` ya no responde.

**Si no ves eso:** el error sale aunque no tienes otra terminal abierta → quedó un `bootRun` vivo en una pestaña o en el IDE; ciérralo allí. El puerto sigue en `8080` → escribiste `--args` sin las comillas simples; cópialo igual al ejemplo.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: sb0-autoconfig
pregunta: ¿Qué hace que Spring Boot configure gran parte de la aplicación por ti según las dependencias presentes?
opciones:
- Un archivo XML enorme
- [x] La autoconfiguración (auto-configuration)
- Escribir cada bean a mano
- El compilador de Java
pista: Boot "asume" configuración sensata según lo que encuentra en el classpath.
paso: Spring puro exige configurar casi todo a mano.
paso: Spring Boot detecta las dependencias y autoconfigura valores por defecto.
```

```practica
id: sb0-starter
pregunta: Una dependencia como spring-boot-starter-web, ¿qué es?
opciones:
- Un servidor externo
- [x] Un "starter": un paquete que agrupa las dependencias típicas de una tarea
- Un plugin de Gradle
- Un archivo de configuración
pista: Agrupa librerías que normalmente van juntas.
paso: Sin starters habría que listar muchas librerías compatibles a mano.
paso: Un starter las agrupa (web, JSON, servidor) en una sola dependencia.
```
