# Módulo 12: Llevarlo a Spring Boot

**Objetivo:** crear el proyecto de Spring Boot 4.2 con start.spring.io, mover a él el dominio, los puertos y los adaptadores del capítulo 11 sin cambiarlos, conectarlos con `@Configuration` y `@Bean` sin poner Spring en el dominio, y ver el servicio funcionando con `./gradlew bootRun`.

**Vienes de:** [Módulo 11: Casos de uso y puertos paso a paso](/curso/clean-code/11).

**Sigues con:** [Módulo 13: El adaptador web paso a paso](/curso/clean-code/13).

**Punto de partida:** si vienes del capítulo 11, sigue con tu carpeta. Si empiezas aquí, descarga [`clean-code-nucleo-cap11.zip`](/starters/clean-code-nucleo-cap11.zip) (la carpeta `reparto-nucleo` tal como queda al final del capítulo 11, compilada y comprobada) y descomprímela con `unzip clean-code-nucleo-cap11.zip -d ~`. El proyecto `reparto` de este capítulo se crea nuevo, al lado. Necesitas JDK 25 (capítulo 0).

**Para practicar:** genera el proyecto `reparto` como dice el tema 2, junto a la carpeta `reparto-nucleo` del capítulo 11. En cada ejemplo, escribe o reemplaza los archivos que aparecen con su ruta completa y ejecuta los comandos desde la carpeta `reparto` (en Windows, `gradlew` en vez de `./gradlew`).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 5 min

#### Explicación

En el capítulo 11 conectaste las piezas a mano, en el `main` de la consola. Ahora llevas el mismo código a un proyecto de **Spring Boot**: Spring crea los objetos y los conecta, y `./gradlew bootRun` lo arranca. El dominio, los puertos y el servicio no cambian. Lo nuevo (resaltado) es el proyecto de Spring y la clase `PedidoConfig`, que reemplaza al `main` de la consola.

```mermaid
flowchart LR
    app["RepartoApplication<br/>arranca Spring"] --> config["PedidoConfig<br/>@Configuration"]
    config -->|"@Bean"| servicio["PedidoService"]
    config -->|"@Bean"| mem["PedidoRepositoryEnMemoria"]
    config -->|"@Bean"| cons["NotificadorEnConsola"]
    servicio --> dominio["dominio<br/>(capítulo 10)"]
    mem -.-> repo(["PedidoRepository"])
    cons -.-> notif(["Notificador"])
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class app,config nuevo
```

#### Ejemplos

```animacion
cc12-donde-estamos
```

**Ejemplo 1 · El punto de partida funciona**

Antes de mover nada, abre una terminal en `reparto-nucleo` (el proyecto del capítulo 11) y comprueba que el programa y las pruebas funcionan. No cambia ningún archivo.

```salida
$ ./gradlew -q run
Pedido a4473a2a-2239-41a8-b975-596b2dd0146b, tarifa $9.000
¿Quedó guardado? true
Rechazado: El peso debe estar entre 1 y 50 kg: 51

$ ./gradlew test
PedidoServiceTest > noSeCreaUnPedidoDeMasDe50Kilos() PASSED
PedidoServiceTest > crearGuardaElPedidoYDevuelveSuTarifa() PASSED
BUILD SUCCESSFUL in 10s
```

Esta es la foto de antes. Al final del capítulo, el mismo dominio, los mismos puertos y el mismo servicio estarán dentro de Spring Boot, sin una sola anotación de Spring en ellos.

#### Comprueba que funciona

1. En la carpeta `reparto-nucleo` del capítulo 11 ejecuta `./gradlew -q run`. Debes ver: `Pedido <un id>, tarifa $9.000`, `¿Quedó guardado? true` y `Rechazado: El peso debe estar entre 1 y 50 kg: 51`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sale `NullPointerException ... "this.repositorio" is null`, quedó el error del tema 7 del capítulo 11 → vuelve a poner `new PedidoRepositoryEnMemoria()` en la consola. Si una prueba sale `FAILED` con `expected: $8.000`, quedó el cambio del ejemplo 3 de su tema 6 → vuelve a `9_000`.

### Tema 2: Crear el proyecto con Spring Initializr (start.spring.io) · Fundamentos · 15 min

#### Explicación

**Qué es:** es como comprar un mueble que llega con las piezas cortadas y los tornillos contados. **Spring Initializr** (start.spring.io) es la página oficial que arma un proyecto de Spring Boot listo para abrir: eliges Gradle, Java, la versión y el paquete, y descargas un `.zip`.

**Para qué sirve:** armar a mano un proyecto de Spring Boot exige saber qué plugins y versiones van juntos. Para Reparto, la página entrega el `build.gradle` correcto para Spring Boot 4.2.0, el wrapper de Gradle y la clase que arranca la aplicación.

**Cómo se hace:** eliges las opciones en la página (o las mandas con `curl` a su API), descomprimes el `.zip` y ejecutas `./gradlew bootRun` para ver que arranca.

#### Ejemplos

```animacion
cc12-initializr
```

**Ejemplo 1 · Generar el proyecto**

En la página start.spring.io elige:

1. Project: **Gradle - Groovy**. Language: **Java**. Spring Boot: **4.2.0**.
2. Group: `co.reparto`. Artifact: `reparto`. Package name: `co.reparto.pedidos`. Java: **25**.
3. Dependencies: ninguna por ahora (Spring Web llega en el capítulo 13). Botón **GENERATE**: descarga `reparto.zip`.

La página tiene una API con las mismas opciones; así se ve hecho desde la terminal:

```salida
$ curl -s https://start.spring.io/starter.zip -d type=gradle-project -d language=java -d bootVersion=4.2.0 -d groupId=co.reparto -d artifactId=reparto -d name=reparto -d packageName=co.reparto.pedidos -d javaVersion=25 -o reparto.zip && ls reparto.zip
reparto.zip

$ unzip -q reparto.zip -d reparto && cd reparto && find . -type f -not -path "./gradle/*" | sort
./.gitattributes
./.gitignore
./HELP.md
./build.gradle
./gradlew
./gradlew.bat
./settings.gradle
./src/main/java/co/reparto/pedidos/RepartoApplication.java
./src/main/resources/application.properties
./src/test/java/co/reparto/pedidos/RepartoApplicationTests.java
```

El `.zip` trae el **Gradle Wrapper** (`gradlew` y `gradlew.bat`), así que no necesitas instalar Gradle, una clase `RepartoApplication` con su `main` y una prueba que solo revisa que Spring arranca.

**Ejemplo 2 · El proyecto vacío arranca**

Sin cambiar nada de lo que se descargó, ejecuta el proyecto. Estos son los archivos que generó start.spring.io (con tabulaciones, tal como vienen):

`build.gradle`

```groovy
plugins {
	id 'java'
	// Agrega empaquetado, gestión de dependencias y la tarea bootRun de Spring Boot
	id 'org.springframework.boot' version '4.2.0'
	id 'io.spring.dependency-management' version '1.1.7'
}

group = 'co.reparto'
version = '0.0.1-SNAPSHOT'

java {
	toolchain {
		languageVersion = JavaLanguageVersion.of(25)
	}
}

repositories {
	mavenCentral()
}

dependencies {
	// Starter base sin servidor web: solo crea el contenedor de beans de Spring
	implementation 'org.springframework.boot:spring-boot-starter'
	testImplementation 'org.springframework.boot:spring-boot-starter-test'
	testRuntimeOnly 'org.junit.platform:junit-platform-launcher'
}

tasks.named('test') {
	useJUnitPlatform()
}
```

`src/main/java/co/reparto/pedidos/RepartoApplication.java` <!-- h12-vacio -->

```java
package co.reparto.pedidos;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

// Punto de entrada de Spring Boot: escanea beans dentro de co.reparto.pedidos
@SpringBootApplication
public class RepartoApplication {

	public static void main(String[] args) {
		// Arranca el contexto de Spring y lo cierra al terminar porque aún no hay servidor web
		SpringApplication.run(RepartoApplication.class, args);
	}

}
```

```salida
$ ./gradlew bootRun
> Task :bootRun
 :: Spring Boot ::                (v4.2.0)
2026-12-08T22:04:04.832-05:00  INFO 9868 --- [reparto] [           main] co.reparto.pedidos.RepartoApplication    : Started RepartoApplication in 1.739 seconds (process running for 2.732)
BUILD SUCCESSFUL in 44s
```

**Nombres que aparecen aquí por primera vez:**

- `@SpringBootApplication`: marca la clase que arranca la aplicación.

Aparece el logo de Spring, la versión 4.2.0 y `Started RepartoApplication`. Después el programa termina solo: sin Spring Web no hay un servidor que se quede escuchando. Ese servidor llega en el capítulo 13.

#### Comprueba que funciona

1. Sin cambiar nada, entra a la carpeta `reparto` y ejecuta `./gradlew bootRun`. Debes ver: el logo con ` :: Spring Boot ::                (v4.2.0)`, la línea `Started RepartoApplication in ...` y `BUILD SUCCESSFUL`. El programa termina solo porque aún no hay servidor web.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Crear el proyecto con Spring Initializr (start.spring.io)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el `RepartoApplication.java` aparece en otra ruta, escribiste mal el Package name → debe ser exactamente `co.reparto.pedidos`. Si Gradle dice que la versión de Java no es compatible, tu terminal usa un Java distinto del 25 → revisa con `java -version`.

### Tema 3: Mover el código sin cambiarlo · Fundamentos · 15 min

#### Explicación

**Qué es:** mudarse de casa con las cajas cerradas: los objetos llegan iguales, solo cambia la casa. Aquí la casa nueva es el proyecto de Spring Boot y las cajas son los paquetes `domain`, `application` y `adapter`. Que lleguen sin cambios demuestra que el centro es **independiente del framework** (framework-independent).

**Para qué sirve:** si el dominio de Reparto dependiera de Spring, cambiar de versión o de framework obligaría a reescribir las reglas. Como no depende, se copia tal cual y se sigue probando sin Spring.

**Cómo se hace:** copias las carpetas al mismo paquete `co.reparto.pedidos`, ajustas `build.gradle` y compilas. Solo cambia un adaptador: el notificador pasa a escribir en el log de Spring.

#### Ejemplos

```animacion
cc12-mover
```

**Ejemplo 1 · Copiar las carpetas y compilar**

Copia de `reparto-nucleo/src/main/java/co/reparto/pedidos/` a la misma ruta de `reparto` las carpetas `domain`, `application` y `adapter/out`, sin cambiarles nada. La consola (`adapter/in/consola`) y su prueba no se copian: en Spring, quien arranca es `RepartoApplication`. Reemplaza `build.gradle` por este (el mismo, con espacios y con `testLogging` para ver cada prueba) y deja `RepartoApplication.java` con la misma sangría de espacios que el resto del código:

`build.gradle`

```groovy
plugins {
    id 'java'
    // Gestiona el ciclo de ejecución y pruebas dentro de Spring Boot
    id 'org.springframework.boot' version '4.2.0'
    id 'io.spring.dependency-management' version '1.1.7'
}

group = 'co.reparto'
version = '0.0.1-SNAPSHOT'

java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(25)
    }
}

repositories {
    mavenCentral()
}

dependencies {
    // Mantiene el proyecto liviano hasta agregar Spring Web en el siguiente capítulo
    implementation 'org.springframework.boot:spring-boot-starter'

    testImplementation 'org.springframework.boot:spring-boot-starter-test'
    testRuntimeOnly 'org.junit.platform:junit-platform-launcher'
}

tasks.named('test') {
    useJUnitPlatform()
    // Imprime el resultado de cada prueba para confirmar que el contexto arranca bien
    testLogging {
        events 'passed', 'failed'
        exceptionFormat = 'full'
    }
}
```

`src/main/java/co/reparto/pedidos/RepartoApplication.java` <!-- h12-mover -->

```java
package co.reparto.pedidos;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

// Vive en la raíz del paquete para mantener a Spring fuera de domain y application
@SpringBootApplication
public class RepartoApplication {

    public static void main(String[] args) {
        // Reemplaza al main manual de consola para iniciar el contexto de Spring
        SpringApplication.run(RepartoApplication.class, args);
    }
}
```

```salida
$ find src -name "*.java" | sort
src/main/java/co/reparto/pedidos/RepartoApplication.java
src/main/java/co/reparto/pedidos/adapter/out/notificacion/NotificadorEnConsola.java
src/main/java/co/reparto/pedidos/adapter/out/persistence/PedidoRepositoryEnMemoria.java
src/main/java/co/reparto/pedidos/application/port/in/CrearPedidoCommand.java
src/main/java/co/reparto/pedidos/application/port/in/CrearPedidoUseCase.java
src/main/java/co/reparto/pedidos/application/port/in/PedidoCreado.java
src/main/java/co/reparto/pedidos/application/port/out/Notificador.java
src/main/java/co/reparto/pedidos/application/port/out/PedidoRepository.java
src/main/java/co/reparto/pedidos/application/service/PedidoService.java
src/main/java/co/reparto/pedidos/domain/Dinero.java
src/main/java/co/reparto/pedidos/domain/Direccion.java
src/main/java/co/reparto/pedidos/domain/EstadoPedido.java
src/main/java/co/reparto/pedidos/domain/Pedido.java
src/main/java/co/reparto/pedidos/domain/PedidoId.java
src/main/java/co/reparto/pedidos/domain/PedidoNoEncontradoException.java
src/main/java/co/reparto/pedidos/domain/ReglaDeNegocioException.java
src/test/java/co/reparto/pedidos/RepartoApplicationTests.java

$ ./gradlew build
RepartoApplicationTests > contextLoads() PASSED
BUILD SUCCESSFUL in 30s
```

Las quince clases compilan dentro de un proyecto de Spring Boot sin tocarlas: ninguna sabía que Spring existía. La única prueba es la que trajo start.spring.io, `contextLoads`.

**Ejemplo 2 · El adaptador de consola pasa al log**

Un adaptador sí puede cambiar al llegar a Spring. `NotificadorEnConsola` deja `System.out` y escribe con el **log** (SLF4J), que Spring Boot ya trae y que muestra hora, nivel y clase. El puerto `Notificador` y el servicio no cambian.

`src/main/java/co/reparto/pedidos/adapter/out/notificacion/NotificadorEnConsola.java` <!-- h12-log -->

```java
package co.reparto.pedidos.adapter.out.notificacion;

import co.reparto.pedidos.application.port.out.Notificador;
import co.reparto.pedidos.domain.Pedido;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/** Adaptador de salida para trabajar en tu computador: escribe el aviso en el log. */
public class NotificadorEnConsola implements Notificador {

    private static final Logger log = LoggerFactory.getLogger(NotificadorEnConsola.class);

    @Override
    public void avisar(Pedido pedido, String mensaje) {
        log.info("Aviso para {}: {}", pedido.cliente(), mensaje);
    }
}
```

```salida
$ ./gradlew build
RepartoApplicationTests > contextLoads() PASSED
BUILD SUCCESSFUL in 21s
```

`{}` en `log.info` se reemplaza por cada valor, en orden. Cambiar el adaptador no obligó a abrir ningún archivo de `domain` ni de `application`.

#### Comprueba que funciona

1. Copia `domain`, `application` y `adapter/out` desde `reparto-nucleo`, reemplaza `build.gradle` y `RepartoApplication.java` por los del ejemplo 1, y ejecuta `find src -name "*.java" | sort`. Debes ver: los diecisiete archivos de la lista del ejemplo, sin `adapter/in/consola`.
2. Ejecuta `./gradlew build`. Debes ver: `RepartoApplicationTests > contextLoads() PASSED` y `BUILD SUCCESSFUL`. Las clases compilaron sin tocarlas.
3. Cambia `NotificadorEnConsola.java` por la versión con log del ejemplo 2 y ejecuta `./gradlew build`. Debes ver: otra vez `contextLoads() PASSED` y `BUILD SUCCESSFUL`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Mover el código sin cambiarlo», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el build falla con `cannot find symbol` en `RepartoConsola`, copiaste también `adapter/in/consola` → bórrala de `reparto`. Si falla con `package co.reparto.pedidos.domain does not exist`, copiaste las carpetas un nivel arriba o abajo → deben quedar en `src/main/java/co/reparto/pedidos/`.

### Tema 4: Configuración con @Configuration y @Bean · Aplicación · 20 min

#### Explicación

**Qué es:** el electricista que conecta cada aparato a su toma antes de entregar la casa. En Spring, un **bean** es un objeto que Spring crea y guarda. Una clase con **@Configuration** tiene métodos con **@Bean** que crean esos objetos con `new`; Spring les pasa lo que piden. Eso se llama **inyección de dependencias** (dependency injection).

**Para qué sirve:** alguien tiene que hacer lo que hacía el `main` de la consola: elegir los adaptadores y crear el servicio. Si se anotara `PedidoService` con `@Service`, Spring entraría a la capa de aplicación. Con `PedidoConfig`, el centro de Reparto sigue en Java puro.

**Cómo se hace:** escribes `PedidoConfig` en el paquete `config` con tres métodos `@Bean`, uno por pieza, y una prueba con `@SpringBootTest` comprueba que Spring logra conectarlas.

#### Ejemplos

```animacion
cc12-config
```

**Ejemplo 1 · PedidoConfig conecta las piezas**

Se agrega `PedidoConfig` en el paquete `config`. En la prueba, el método `contextLoads` pasa a llamarse `laAplicacionArranca`, que dice lo que revisa.

`src/main/java/co/reparto/pedidos/config/PedidoConfig.java` <!-- h12-config -->

```java
package co.reparto.pedidos.config;

import co.reparto.pedidos.adapter.out.notificacion.NotificadorEnConsola;
import co.reparto.pedidos.adapter.out.persistence.PedidoRepositoryEnMemoria;
import co.reparto.pedidos.application.port.out.Notificador;
import co.reparto.pedidos.application.port.out.PedidoRepository;
import co.reparto.pedidos.application.service.PedidoService;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Aquí se conectan los puertos con sus adaptadores. El dominio no sabe que Spring existe. */
// @Configuration marca la fábrica de beans fuera del núcleo hexagonal
@Configuration
class PedidoConfig {

    // @Bean registra el servicio y permite que Spring inyecte los puertos por parámetro
    @Bean
    PedidoService pedidoService(PedidoRepository repositorio, Notificador notificador) {
        return new PedidoService(repositorio, notificador);
    }

    // Expone el adaptador en memoria bajo el tipo del puerto PedidoRepository
    @Bean
    PedidoRepository pedidoRepository() {
        return new PedidoRepositoryEnMemoria();
    }

    // Expone el adaptador de log bajo el tipo del puerto Notificador
    @Bean
    Notificador notificador() {
        return new NotificadorEnConsola();
    }
}
```

`src/test/java/co/reparto/pedidos/RepartoApplicationTests.java` <!-- h12-config -->

```java
package co.reparto.pedidos;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

// @SpringBootTest levanta el contexto real para comprobar que todos los beans conectan
@SpringBootTest
class RepartoApplicationTests {

    @Test
    void laAplicacionArranca() {
        // Si falta algún bean o hay conflicto de dependencias, esta prueba falla al iniciar
    }
}
```

```salida
$ ./gradlew test
RepartoApplicationTests > laAplicacionArranca() PASSED
BUILD SUCCESSFUL in 21s
```

`@SpringBootTest` arranca Spring con todos los beans. Para crear `pedidoService`, Spring ve que el método pide un `PedidoRepository` y un `Notificador`, busca los beans de esos tipos y se los pasa: es lo mismo que hacía `main` en la consola, pero automático.

**Ejemplo 2 · Spring se quedó afuera del centro**

¿En qué archivos aparece Spring? `grep` busca el texto `org.springframework` en todo `src/main/java`. No cambia ningún archivo.

```salida
$ grep -rl "org.springframework" src/main/java | sort
src/main/java/co/reparto/pedidos/RepartoApplication.java
src/main/java/co/reparto/pedidos/config/PedidoConfig.java

$ grep -rl "org.springframework" src/main/java/co/reparto/pedidos/domain src/main/java/co/reparto/pedidos/application | wc -l
0
```

Solo dos archivos nombran Spring: el que arranca la aplicación y el que conecta las piezas. El dominio y la aplicación tienen cero: se pueden probar y reusar sin Spring, como en el capítulo 11.

#### Comprueba que funciona

1. Guarda `PedidoConfig.java` en `src/main/java/co/reparto/pedidos/config/`, cambia la prueba por la del ejemplo 1 y ejecuta `./gradlew test`. Debes ver: `RepartoApplicationTests > laAplicacionArranca() PASSED`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Configuración con @Configuration y @Bean», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el segundo `grep` da más de `0`, pusiste una anotación de Spring (`@Service`, `@Component`) en `PedidoService` o en el dominio → quítala; el que conecta es `PedidoConfig`. Si la prueba no encuentra beans, `PedidoConfig` quedó fuera del paquete `co.reparto.pedidos` y Spring no lo ve.

### Tema 5: Ejecutar con ./gradlew bootRun · Aplicación · 15 min

#### Explicación

**Qué es:** prender la máquina y ver que se mueve. **`./gradlew bootRun`** compila y arranca la aplicación de Spring Boot. Un **CommandLineRunner** es un bean cuyo método `run` Spring ejecuta justo después de arrancar: sirve como adaptador de entrada de prueba.

**Para qué sirve:** la prueba del tema 4 dice que Spring conectó las piezas, pero no muestra un pedido. Con un adaptador de entrada de prueba ves en la terminal el caso de uso de Reparto funcionando dentro de Spring, antes de que exista la web.

**Cómo se hace:** agregas `PedidosDeEjemplo` con `@Component`, ejecutas `./gradlew bootRun` y lees la salida. Después lo borras: la web lo reemplaza en el capítulo 13.

#### Ejemplos

```animacion
cc12-bootrun
```

**Ejemplo 1 · Un adaptador de entrada que usa el caso de uso**

Para ver el servicio trabajando dentro de Spring, se agrega un adaptador de entrada de prueba: `PedidosDeEjemplo`. Spring lo crea por su `@Component` y, al arrancar, ejecuta su método `run`.

`src/main/java/co/reparto/pedidos/adapter/in/consola/PedidosDeEjemplo.java` <!-- h12-bootrun -->

```java
package co.reparto.pedidos.adapter.in.consola;

import co.reparto.pedidos.application.port.in.CrearPedidoCommand;
import co.reparto.pedidos.application.port.in.CrearPedidoUseCase;
import co.reparto.pedidos.application.port.in.PedidoCreado;
import co.reparto.pedidos.domain.ReglaDeNegocioException;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

/** Adaptador de entrada de prueba: al arrancar, crea dos pedidos por el puerto de entrada. */
// @Component es válido aquí porque los adaptadores ya viven fuera del hexágono
@Component
class PedidosDeEjemplo implements CommandLineRunner {

    private final CrearPedidoUseCase crearPedido;

    // Recibe el puerto de entrada inyectado automáticamente por Spring
    PedidosDeEjemplo(CrearPedidoUseCase crearPedido) {
        this.crearPedido = crearPedido;
    }

    @Override
    public void run(String... args) {
        PedidoCreado creado = crearPedido.crear(
                new CrearPedidoCommand("Ana Gómez", "Calle 80 # 15-20", "Bogotá", 2));
        System.out.println("Pedido " + creado.id() + ", tarifa " + creado.tarifa());

        try {
            crearPedido.crear(new CrearPedidoCommand("Luis Peña", "Carrera 7 # 72-10", "Bogotá", 51));
        } catch (ReglaDeNegocioException error) {
            System.out.println("Rechazado: " + error.getMessage());
        }
    }
}
```

```salida
$ ./gradlew bootRun
> Task :bootRun
 :: Spring Boot ::                (v4.2.0)
2026-12-08T22:12:38.948-05:00  INFO 24826 --- [reparto] [           main] co.reparto.pedidos.RepartoApplication    : Started RepartoApplication in 1.724 seconds (process running for 3.674)
Pedido a3cc9cb6-f9c1-41b5-bb58-2085dd5ff441, tarifa $9.000
Rechazado: El peso debe estar entre 1 y 50 kg: 51
BUILD SUCCESSFUL in 9s
```

`PedidosDeEjemplo` pide un `CrearPedidoUseCase` y Spring le entrega el `PedidoService` del `@Bean`, porque lo implementa. Los adaptadores sí pueden llevar anotaciones de Spring (`@Component`): ya están afuera del hexágono.

**Ejemplo 2 · Quitar el adaptador de prueba**

En el capítulo 13 la web toma el lugar de este adaptador, así que se borra `PedidosDeEjemplo.java` (y su carpeta `adapter/in/consola`). Nada más cambia.

```salida
$ ./gradlew bootRun
> Task :bootRun
 :: Spring Boot ::                (v4.2.0)
2026-12-08T22:12:48.602-05:00  INFO 25247 --- [reparto] [           main] co.reparto.pedidos.RepartoApplication    : Started RepartoApplication in 2.384 seconds (process running for 3.171)
BUILD SUCCESSFUL in 9s

$ ./gradlew test
RepartoApplicationTests > laAplicacionArranca() PASSED
BUILD SUCCESSFUL in 24s
```

Spring arranca igual y la prueba sigue en verde. Quitar un adaptador de entrada no tocó el dominio, el servicio ni los otros adaptadores: así funciona un hexágono.

#### Comprueba que funciona

1. Guarda `PedidosDeEjemplo.java` en `src/main/java/co/reparto/pedidos/adapter/in/consola/` y ejecuta `./gradlew bootRun`. Debes ver: `Started RepartoApplication`, luego `Pedido <un id>, tarifa $9.000` y `Rechazado: El peso debe estar entre 1 y 50 kg: 51`.
2. Borra `PedidosDeEjemplo.java` y su carpeta `adapter/in/consola`, y ejecuta `./gradlew bootRun`. Debes ver: `Started RepartoApplication` y `BUILD SUCCESSFUL`, sin las líneas del pedido.
3. Ejecuta `./gradlew test`. Debes ver: `RepartoApplicationTests > laAplicacionArranca() PASSED`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Ejecutar con ./gradlew bootRun», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si en el paso 1 Spring arranca pero no salen las líneas del pedido, a `PedidosDeEjemplo` le falta `@Component` → sin la anotación Spring no lo crea. Si en el paso 2 siguen saliendo, el archivo no se borró de verdad o quedó en otra carpeta del proyecto.


### Tema 6: El error más común: falta un bean · Aplicación · 10 min

#### Explicación

**Qué es:** el electricista se olvidó de conectar la nevera y la casa no pasa la inspección. Si un `@Bean` pide un puerto y ningún bean lo cumple, Spring se niega a arrancar con el mensaje **APPLICATION FAILED TO START**.

**Para qué sirve reconocerlo:** en Reparto pasa al borrar o renombrar un método de `PedidoConfig`, o al olvidar el adaptador de un puerto nuevo. El mensaje dice qué método, qué parámetro y qué tipo faltan; leerlo ahorra buscar el error en el servicio.

**Cómo se hace:** borras el bean del repositorio, ejecutas `./gradlew bootRun` y lees el error real; después lo devuelves y el proyecto queda listo para el capítulo 13.

#### Ejemplos

```animacion
cc12-error-bean
```

**Ejemplo 1 · Falta el bean del repositorio**

En `PedidoConfig` se borra el método `pedidoRepository()` (y su `import`). Compila sin errores.

`src/main/java/co/reparto/pedidos/config/PedidoConfig.java` <!-- h12-sin-bean -->

```java
package co.reparto.pedidos.config;

import co.reparto.pedidos.adapter.out.notificacion.NotificadorEnConsola;
import co.reparto.pedidos.application.port.out.Notificador;
import co.reparto.pedidos.application.port.out.PedidoRepository;
import co.reparto.pedidos.application.service.PedidoService;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Aquí se conectan los puertos con sus adaptadores. El dominio no sabe que Spring existe. */
// @Configuration mantiene el cableado explícito; omitir un @Bean rompe el arranque de Spring
@Configuration
class PedidoConfig {

    // Exige PedidoRepository y Notificador: si falta cualquiera, Spring falla al iniciar
    @Bean
    PedidoService pedidoService(PedidoRepository repositorio, Notificador notificador) {
        return new PedidoService(repositorio, notificador);
    }

    @Bean
    Notificador notificador() {
        return new NotificadorEnConsola();
    }
}
```

```salida
$ ./gradlew bootRun
***************************
APPLICATION FAILED TO START
***************************
Description:
Parameter 0 of method pedidoService in co.reparto.pedidos.config.PedidoConfig required a bean of type 'co.reparto.pedidos.application.port.out.PedidoRepository' that could not be found.
Action:
Consider defining a bean of type 'co.reparto.pedidos.application.port.out.PedidoRepository' in your configuration.
BUILD FAILED in 16s
```

Spring no arranca y el mensaje (en inglés) dice exactamente qué pasa: el parámetro 0 del método `pedidoService` necesita un `PedidoRepository` y no hay ninguno. Es el mismo error del capítulo 11 (un puerto sin adaptador), pero ahora aparece al arrancar, no en medio de una venta.

**Ejemplo 2 · El arreglo y el proyecto final del capítulo**

`PedidoConfig.java` vuelve a ser el del tema 4, con sus tres `@Bean`. Así queda el proyecto con el que empieza el capítulo 13.

```salida
$ ./gradlew test
RepartoApplicationTests > laAplicacionArranca() PASSED
BUILD SUCCESSFUL in 38s

$ find src -name "*.java" | sort
src/main/java/co/reparto/pedidos/RepartoApplication.java
src/main/java/co/reparto/pedidos/adapter/out/notificacion/NotificadorEnConsola.java
src/main/java/co/reparto/pedidos/adapter/out/persistence/PedidoRepositoryEnMemoria.java
src/main/java/co/reparto/pedidos/application/port/in/CrearPedidoCommand.java
src/main/java/co/reparto/pedidos/application/port/in/CrearPedidoUseCase.java
src/main/java/co/reparto/pedidos/application/port/in/PedidoCreado.java
src/main/java/co/reparto/pedidos/application/port/out/Notificador.java
src/main/java/co/reparto/pedidos/application/port/out/PedidoRepository.java
src/main/java/co/reparto/pedidos/application/service/PedidoService.java
src/main/java/co/reparto/pedidos/config/PedidoConfig.java
src/main/java/co/reparto/pedidos/domain/Dinero.java
src/main/java/co/reparto/pedidos/domain/Direccion.java
src/main/java/co/reparto/pedidos/domain/EstadoPedido.java
src/main/java/co/reparto/pedidos/domain/Pedido.java
src/main/java/co/reparto/pedidos/domain/PedidoId.java
src/main/java/co/reparto/pedidos/domain/PedidoNoEncontradoException.java
src/main/java/co/reparto/pedidos/domain/ReglaDeNegocioException.java
src/test/java/co/reparto/pedidos/RepartoApplicationTests.java
```

Un solo módulo de Gradle, con los paquetes `domain`, `application`, `adapter` y `config`. En el capítulo 13 se agrega el primer adaptador web: un `@RestController` que llama a `CrearPedidoUseCase`.

#### Comprueba que funciona

1. En `PedidoConfig.java`, borra el método `pedidoRepository()` y su `import`, como en el ejemplo 1, y ejecuta `./gradlew bootRun`. Debes ver: `APPLICATION FAILED TO START` y `Parameter 0 of method pedidoService in co.reparto.pedidos.config.PedidoConfig required a bean of type 'co.reparto.pedidos.application.port.out.PedidoRepository' that could not be found.`
2. Devuelve `PedidoConfig.java` a la versión del tema 4, con sus tres `@Bean`, y ejecuta `./gradlew test`. Debes ver: `RepartoApplicationTests > laAplicacionArranca() PASSED` y `BUILD SUCCESSFUL`.

**Rompe y comprueba · 2 min:** elimina el `@Bean` de `pedidoRepository()` en `PedidoConfig.java` y ejecuta `./gradlew bootRun`. Spring detendrá el arranque avisando que falta el bean requerido por el caso de uso; restáuralo.

**Si no ves eso:** si en el ejemplo 1 el error habla de `Notificador` en vez de `PedidoRepository`, borraste el otro `@Bean` → el ejemplo borra `pedidoRepository()`. Si en el paso 1 sigue `APPLICATION FAILED TO START`, al método que devolviste le falta la anotación `@Bean`.


## Autoevaluación del capítulo

```practica
id: cc12-initializr
pregunta: ¿Qué herramienta genera el esqueleto de un proyecto Spring Boot?
opciones:
- npm create
- [x] Spring Initializr (start.spring.io)
- ng new
- gradle init
pista: Es la web oficial de arranque de Spring.
paso: Spring Initializr arma el proyecto con las dependencias elegidas.
paso: Se descarga desde start.spring.io.
```

```practica
id: cc12-bean
pregunta: Al mover el código a Spring, el error más común es...
opciones:
- Usar demasiados beans
- [x] Que falte declarar un bean, y Spring no sepa cómo inyectar una dependencia
- Compilar en Java
- Usar records
pista: Spring necesita saber cómo construir cada pieza que inyecta.
paso: El contenedor inyecta beans registrados.
paso: Si falta declarar uno (con @Bean o @Component), falla al arrancar.
```
