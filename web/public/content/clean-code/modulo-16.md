# Módulo 16: Separar en módulos y vigilar las reglas

**Objetivo:** partir el proyecto `reparto` en tres módulos de Gradle (`domain`, `application`, `adapters`) para que el compilador impida que el dominio use Spring o que los casos de uso usen adaptadores, y escribir pruebas de ArchUnit que vigilan las reglas que el compilador no ve.

**Vienes de:** [Módulo 15: Un adaptador hacia afuera: el notificador](/curso/clean-code/15).

**Sigues con:** [Módulo 17: Probar cada capa](/curso/clean-code/17).

**Punto de partida:** si vienes del capítulo 15, sigue con tu carpeta. Si empiezas aquí, descarga [`clean-code-reparto-cap15.zip`](/starters/clean-code-reparto-cap15.zip) (la carpeta `reparto` tal como queda al final del capítulo 15, compilada y comprobada) y descomprímela con `unzip clean-code-reparto-cap15.zip -d ~`. Necesitas JDK 25 (capítulo 0).

**Para practicar:** el proyecto `reparto` como quedó en el capítulo 15. En este capítulo los archivos de Java no cambian de contenido: cambian de carpeta. Cada ejemplo dice qué se mueve y muestra los `build.gradle` completos.

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 5 min

#### Explicación

Las piezas de Reparto ya están en su paquete: `domain`, `application`, `adapter` y `config`. Pero los paquetes son solo carpetas: en un solo módulo de Gradle, cualquier clase puede importar cualquier otra, y Spring está disponible para todas. La regla «todo apunta hacia adentro» depende de que nadie se equivoque. En este capítulo haces que la cumplan el compilador y las pruebas.

```mermaid
flowchart LR
    subgraph adapters["módulo adapters"]
        web["web, JPA, notificación,<br/>config, RepartoApplication"]
    end
    subgraph application["módulo application"]
        uc["puertos y PedidoService"]
    end
    subgraph domain["módulo domain"]
        dom["Pedido, Dinero, ..."]
    end
    adapters --> application --> domain
    adapters --> domain
    style domain fill:#ffe9a8
```

#### Ejemplos

```animacion
cc16-donde-estamos
```

**Ejemplo 1 · Spring se cuela en el dominio y nadie se entera**

Alguien cambia `Pedido.crear` para validar el cliente con `StringUtils.hasText` de Spring, en vez de `isBlank()` de Java:

`src/main/java/co/reparto/pedidos/domain/Pedido.java`

<details>
<summary>Red de seguridad: ver código completo (91 líneas)</summary>

```java
package co.reparto.pedidos.domain;

import java.util.Objects;
// Intrusión no deseada: en un solo módulo, el dominio puede importar Spring sin aviso del compilador
import org.springframework.util.StringUtils;

/** Entidad: un pedido de Reparto. Se reconoce por su id, no por sus datos. */
public class Pedido {

    public static final int PESO_MAXIMO_KG = 50;
    private static final Dinero TARIFA_BASE = Dinero.pesos(6_000);
    private static final Dinero POR_KILO = Dinero.pesos(1_500);

    private final PedidoId id;
    private final String cliente;
    private final Direccion destino;
    private final int pesoKg;
    private EstadoPedido estado;
    private String conductor;

    private Pedido(PedidoId id, String cliente, Direccion destino, int pesoKg,
                   EstadoPedido estado, String conductor) {
        this.id = id;
        this.cliente = cliente;
        this.destino = destino;
        this.pesoKg = pesoKg;
        this.estado = estado;
        this.conductor = conductor;
    }

    /** Un pedido nuevo siempre nace CREADO y cumpliendo las reglas. */
    public static Pedido crear(String cliente, Direccion destino, int pesoKg) {
        if (!StringUtils.hasText(cliente)) {
            throw new ReglaDeNegocioException("El cliente es obligatorio");
        }
        if (pesoKg < 1 || pesoKg > PESO_MAXIMO_KG) {
            throw new ReglaDeNegocioException(
                    "El peso debe estar entre 1 y " + PESO_MAXIMO_KG + " kg: " + pesoKg);
        }
        return new Pedido(PedidoId.nuevo(), cliente.strip(), destino, pesoKg,
                EstadoPedido.CREADO, null);
    }

    /** Vuelve a armar un pedido que ya existía (por ejemplo, leído de la base de datos). */
    public static Pedido reconstruir(PedidoId id, String cliente, Direccion destino, int pesoKg,
                                     EstadoPedido estado, String conductor) {
        return new Pedido(id, cliente, destino, pesoKg, estado, conductor);
    }

    public void asignarConductor(String conductor) {
        if (estado != EstadoPedido.CREADO) {
            throw new ReglaDeNegocioException(
                    "Solo se asigna conductor a un pedido CREADO; este está " + estado);
        }
        if (conductor == null || conductor.isBlank()) {
            throw new ReglaDeNegocioException("El conductor es obligatorio");
        }
        this.conductor = conductor.strip();
        this.estado = EstadoPedido.ASIGNADO;
    }

    public void marcarEntregado() {
        if (estado != EstadoPedido.ASIGNADO) {
            throw new ReglaDeNegocioException(
                    "Solo se entrega un pedido ASIGNADO; este está " + estado);
        }
        this.estado = EstadoPedido.ENTREGADO;
    }

    /** Tarifa: $6.000 de base más $1.500 por kilo. */
    public Dinero tarifa() {
        return TARIFA_BASE.sumar(POR_KILO.por(pesoKg));
    }

    public PedidoId id() { return id; }
    public String cliente() { return cliente; }
    public Direccion destino() { return destino; }
    public int pesoKg() { return pesoKg; }
    public EstadoPedido estado() { return estado; }
    public String conductor() { return conductor; }

    @Override
    public boolean equals(Object otro) {
        return otro instanceof Pedido p && id.equals(p.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
}
```

</details>

```salida
$ ./gradlew compileJava
> Task :compileJava

BUILD SUCCESSFUL in 1m
1 actionable task: 1 executed
```

Compila sin una advertencia: en un solo módulo, Spring está al alcance del dominio. Ahora `Pedido` depende de Spring y ya no es Java puro. Deshaz el cambio (`cliente == null || cliente.isBlank()`) antes de seguir.

#### Comprueba que funciona

1. Con el proyecto del capítulo 15, ejecuta `./gradlew bootRun`, crea, asigna y entrega un pedido. Debes ver: `"estado":"ENTREGADO"` y en el log `Aviso para Ana Gómez: Tu pedido fue entregado en Calle 80 # 15-20, Bogotá`. Apaga con Ctrl+C.
2. Cambia `Pedido.crear` para usar `StringUtils.hasText` de Spring, como en el ejemplo, y ejecuta `./gradlew compileJava`. Debes ver: `BUILD SUCCESSFUL`, sin ninguna advertencia. Ese silencio es el problema que resuelve este capítulo.
3. Deshaz el cambio (vuelve a `cliente == null || cliente.isBlank()` y quita el `import`) y ejecuta `./gradlew compileJava`. Debes ver: otra vez `BUILD SUCCESSFUL`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el aviso del paso 1 llega a `mensajes.py` en vez del log, arrancaste con `--args` → arranca sin argumentos. Si el paso 3 falla con `cannot find symbol: variable StringUtils`, borraste el `import` pero dejaste una llamada a `StringUtils`.


### Tema 2: Gradle multimódulo · Aplicación · 25 min

#### Explicación

**Qué es:** un edificio con apartamentos: cada uno tiene su puerta y su llave, y solo entras a los que te dieron llave. Un **proyecto multimódulo** de Gradle es un proyecto con varios **módulos** (subproyectos), cada uno con su carpeta, su `build.gradle` y sus dependencias. Un módulo solo ve lo que declara con `implementation`.

**Para qué sirve:** si el módulo `domain` no declara Spring, el dominio de Reparto no puede usar Spring aunque alguien quiera. La regla de dependencias deja de ser un acuerdo y se vuelve algo que el compilador revisa.

**Cómo se hace:** `settings.gradle` lista los módulos con `include`; el `build.gradle` de la raíz pone lo común en `subprojects`; cada módulo tiene su `build.gradle` y mueves cada paquete a `<módulo>/src/main/java/...`.

#### Ejemplos

```animacion
cc16-multimodulo
```

**Ejemplo 1 · Primero, el dominio aparte**

Dos módulos: `domain` y `adapters`. Mueve las siete clases de `src/main/java/co/reparto/pedidos/domain/` a `domain/src/main/java/co/reparto/pedidos/domain/`, y todo lo demás de `src/` a `adapters/src/`. El `build.gradle` de la raíz se reemplaza por uno común y cada módulo tiene el suyo:

`settings.gradle`

```groovy
rootProject.name = 'reparto'

// Separa el núcleo puro (domain) de la infraestructura (adapters) en módulos compilables aparte
include 'domain', 'adapters'
```

`build.gradle`

```groovy
// Comparte configuración de Java 25 y JUnit sin propagar Spring ni JPA a todos los módulos
subprojects {
    apply plugin: 'java'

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

    tasks.named('test') {
        useJUnitPlatform()
        testLogging {
            events 'passed', 'failed'
            exceptionFormat = 'full'
        }
    }
}
```

`domain/build.gradle`

```groovy
// El dominio es Java puro: sin Spring, sin JPA, sin nada de afuera.
dependencies {
    testImplementation platform('org.junit:junit-bom:6.1.3')
    testImplementation 'org.junit.jupiter:junit-jupiter'
    testImplementation 'org.assertj:assertj-core:3.27.7'
    testRuntimeOnly 'org.junit.platform:junit-platform-launcher'
}
```

`adapters/build.gradle`

```groovy
plugins {
    id 'org.springframework.boot' version '4.2.0'
    id 'io.spring.dependency-management' version '1.1.7'
}

dependencies {
    // Los adaptadores dependen hacia adentro: conocen :domain pero :domain no los ve a ellos
    implementation project(':domain')

    implementation 'org.springframework.boot:spring-boot-starter-webmvc'
    implementation 'org.springframework.boot:spring-boot-starter-data-jpa'
    runtimeOnly 'com.h2database:h2'

    testImplementation 'org.springframework.boot:spring-boot-starter-webmvc-test'
    testImplementation 'org.springframework.boot:spring-boot-starter-data-jpa-test'
    testRuntimeOnly 'org.junit.platform:junit-platform-launcher'
}
```

```salida
$ ./gradlew build
> Task :domain:compileJava
> Task :adapters:compileJava
BUILD SUCCESSFUL in 6m 5s
9 actionable tasks: 9 executed
```

Gradle compila primero `:domain` y después `:adapters`, porque `adapters` declara `implementation project(':domain')`. `domain/build.gradle` solo trae JUnit y AssertJ para sus pruebas: ni Spring ni JPA.

**Ejemplo 2 · Los tres módulos**

Ahora mueve `src/main/java/co/reparto/pedidos/application/` de `adapters` a `application/src/main/java/co/reparto/pedidos/application/`. Cambian `settings.gradle` y `adapters/build.gradle`, y aparece `application/build.gradle`:

`settings.gradle` <!-- v2 -->

```groovy
rootProject.name = 'reparto'

// Tres módulos para que el compilador garantice domain <- application <- adapters
include 'domain', 'application', 'adapters'
```

`application/build.gradle`

```groovy
// Los casos de uso solo conocen el dominio.
dependencies {
    implementation project(':domain')

    testImplementation platform('org.junit:junit-bom:6.1.3')
    testImplementation 'org.junit.jupiter:junit-jupiter'
    testImplementation 'org.assertj:assertj-core:3.27.7'
    testRuntimeOnly 'org.junit.platform:junit-platform-launcher'
}
```

`adapters/build.gradle` <!-- v2 -->

```groovy
plugins {
    id 'org.springframework.boot' version '4.2.0'
    id 'io.spring.dependency-management' version '1.1.7'
}

dependencies {
    // Las flechas apuntan hacia el centro: adapters ve a ambos módulos internos, nunca al revés
    implementation project(':domain')
    implementation project(':application')

    implementation 'org.springframework.boot:spring-boot-starter-webmvc'
    implementation 'org.springframework.boot:spring-boot-starter-data-jpa'
    runtimeOnly 'com.h2database:h2'

    testImplementation 'org.springframework.boot:spring-boot-starter-webmvc-test'
    testImplementation 'org.springframework.boot:spring-boot-starter-data-jpa-test'
    testRuntimeOnly 'org.junit.platform:junit-platform-launcher'
}
```

```salida
$ ./gradlew build
> Task :domain:compileJava UP-TO-DATE
> Task :application:compileJava
> Task :adapters:compileJava
BUILD SUCCESSFUL in 1m 16s
11 actionable tasks: 7 executed, 4 up-to-date
```

Así quedan las carpetas (solo los archivos de Gradle y de Java):

```salida
$ find . -type f \( -name "*.gradle" -o -name "*.java" \) | sort
./adapters/build.gradle
./adapters/src/main/java/co/reparto/pedidos/RepartoApplication.java
./adapters/src/main/java/co/reparto/pedidos/adapter/in/web/AsignarConductorRequest.java
./adapters/src/main/java/co/reparto/pedidos/adapter/in/web/CrearPedidoRequest.java
./adapters/src/main/java/co/reparto/pedidos/adapter/in/web/ErroresWeb.java
./adapters/src/main/java/co/reparto/pedidos/adapter/in/web/PedidoController.java
./adapters/src/main/java/co/reparto/pedidos/adapter/in/web/PedidoCreadoResponse.java
./adapters/src/main/java/co/reparto/pedidos/adapter/in/web/PedidoResponse.java
./adapters/src/main/java/co/reparto/pedidos/adapter/out/notificacion/NotificadorEnConsola.java
./adapters/src/main/java/co/reparto/pedidos/adapter/out/notificacion/NotificadorRestClient.java
./adapters/src/main/java/co/reparto/pedidos/adapter/out/persistence/PedidoJpaEntity.java
./adapters/src/main/java/co/reparto/pedidos/adapter/out/persistence/PedidoJpaRepository.java
./adapters/src/main/java/co/reparto/pedidos/adapter/out/persistence/PedidoPersistenceAdapter.java
./adapters/src/main/java/co/reparto/pedidos/config/PedidoConfig.java
./adapters/src/test/java/co/reparto/pedidos/RepartoApplicationTests.java
./application/build.gradle
./application/src/main/java/co/reparto/pedidos/application/port/in/AsignarConductorCommand.java
./application/src/main/java/co/reparto/pedidos/application/port/in/AsignarConductorUseCase.java
./application/src/main/java/co/reparto/pedidos/application/port/in/ConsultarPedidoUseCase.java
./application/src/main/java/co/reparto/pedidos/application/port/in/CrearPedidoCommand.java
./application/src/main/java/co/reparto/pedidos/application/port/in/CrearPedidoUseCase.java
./application/src/main/java/co/reparto/pedidos/application/port/in/MarcarEntregadoUseCase.java
./application/src/main/java/co/reparto/pedidos/application/port/in/PedidoCreado.java
./application/src/main/java/co/reparto/pedidos/application/port/out/Notificador.java
./application/src/main/java/co/reparto/pedidos/application/port/out/PedidoRepository.java
./application/src/main/java/co/reparto/pedidos/application/service/PedidoService.java
./build.gradle
./domain/build.gradle
./domain/src/main/java/co/reparto/pedidos/domain/Dinero.java
./domain/src/main/java/co/reparto/pedidos/domain/Direccion.java
./domain/src/main/java/co/reparto/pedidos/domain/EstadoPedido.java
./domain/src/main/java/co/reparto/pedidos/domain/Pedido.java
./domain/src/main/java/co/reparto/pedidos/domain/PedidoId.java
./domain/src/main/java/co/reparto/pedidos/domain/PedidoNoEncontradoException.java
./domain/src/main/java/co/reparto/pedidos/domain/ReglaDeNegocioException.java
./settings.gradle
```

**Ejemplo 3 · Arrancar desde el módulo adapters**

`RepartoApplication` vive en `adapters`, así que la tarea `bootRun` es la de ese módulo:

```salida
$ ./gradlew :adapters:bootRun
2026-12-08T18:12:04.314-05:00  INFO 27650 --- [reparto] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T18:12:04.332-05:00  INFO 27650 --- [reparto] [           main] co.reparto.pedidos.RepartoApplication    : Started RepartoApplication in 21.732 seconds (process running for 23.564)
```

```salida
$ curl -s -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","calle":"Calle 80 # 15-20","ciudad":"Bogotá","pesoKg":2}'
{"id":"6c8c2b66-1c41-46a2-997b-881733c5ab03","tarifa":9000}
$ curl -s localhost:8080/pedidos/6c8c2b66-1c41-46a2-997b-881733c5ab03
{"id":"6c8c2b66-1c41-46a2-997b-881733c5ab03","cliente":"Ana Gómez","destino":"Calle 80 # 15-20, Bogotá","pesoKg":2,"tarifa":9000,"estado":"CREADO","conductor":null}
```

La aplicación funciona igual que en el capítulo 15: no cambió ni una línea de Java, solo dónde vive cada archivo.

#### Comprueba que funciona

1. Ejecuta `./gradlew :adapters:bootRun` y, en otra terminal, crea y consulta un pedido. Debes ver: `Started RepartoApplication` y luego `"estado":"CREADO","conductor":null` en la consulta.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Gradle multimódulo», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si Gradle dice `Project 'domain' not found`, `settings.gradle` no incluye ese módulo o la carpeta tiene otro nombre → deben coincidir letra por letra. Si `./gradlew bootRun` sin prefijo no arranca, es normal: la tarea es `:adapters:bootRun`. Si queda una carpeta `src/` en la raíz, faltó mover algo.

### Tema 3: El compilador vigila las fronteras · Aplicación · 15 min

#### Explicación

**Qué es:** con los apartamentos separados, intentar abrir una puerta sin llave no es una falta de educación: la puerta no abre. Con los módulos, importar algo que el módulo no declara es un **error de compilación**: `package ... does not exist`.

**Para qué sirve:** las dos fallas más graves de una hexagonal se vuelven imposibles: que el dominio use Spring (`Pedido` con `StringUtils`) y que un caso de uso cree un adaptador (`PedidoService` con `new NotificadorEnConsola()`). El error aparece en tu computador, antes de que el código llegue a nadie.

**Cómo se hace:** no se escribe nada nuevo. Ejecutas `./gradlew build`, lees en qué módulo y en qué línea está el `import` prohibido y lo quitas.

#### Ejemplos

```animacion
cc16-compilador
```

**Ejemplo 1 · El dominio importa Spring**

El mismo cambio del tema 1, ahora en `domain/src/main/java/co/reparto/pedidos/domain/Pedido.java`:

```salida
$ ./gradlew build
> Task :domain:compileJava FAILED
~/reparto/domain/src/main/java/co/reparto/pedidos/domain/Pedido.java:4: error: package org.springframework.util does not exist
import org.springframework.util.StringUtils;
                               ^
~/reparto/domain/src/main/java/co/reparto/pedidos/domain/Pedido.java:32: error: cannot find symbol
        if (!StringUtils.hasText(cliente)) {
             ^
  symbol:   variable StringUtils
  location: class Pedido
2 errors
BUILD FAILED in 29s
```

El módulo `domain` no tiene Spring entre sus dependencias, así que `org.springframework.util` no existe para él. El error nombra el archivo y la línea.

**Ejemplo 2 · Un caso de uso crea su adaptador**

Ahora el error de la otra frontera: `PedidoService` crea `NotificadorEnConsola` con `new` en vez de recibir el puerto.

`application/src/main/java/co/reparto/pedidos/application/service/PedidoService.java`

<details>
<summary>Red de seguridad: ver código completo (60 líneas)</summary>

```java
package co.reparto.pedidos.application.service;

import co.reparto.pedidos.adapter.out.notificacion.NotificadorEnConsola;
import co.reparto.pedidos.application.port.in.AsignarConductorCommand;
import co.reparto.pedidos.application.port.in.AsignarConductorUseCase;
import co.reparto.pedidos.application.port.in.ConsultarPedidoUseCase;
import co.reparto.pedidos.application.port.in.CrearPedidoCommand;
import co.reparto.pedidos.application.port.in.CrearPedidoUseCase;
import co.reparto.pedidos.application.port.in.MarcarEntregadoUseCase;
import co.reparto.pedidos.application.port.in.PedidoCreado;
import co.reparto.pedidos.application.port.out.Notificador;
import co.reparto.pedidos.application.port.out.PedidoRepository;
import co.reparto.pedidos.domain.Direccion;
import co.reparto.pedidos.domain.Pedido;
import co.reparto.pedidos.domain.PedidoId;
import co.reparto.pedidos.domain.PedidoNoEncontradoException;

/** Servicio de aplicación: coordina el dominio y los puertos de salida. */
public class PedidoService implements CrearPedidoUseCase, AsignarConductorUseCase,
        MarcarEntregadoUseCase, ConsultarPedidoUseCase {

    private final PedidoRepository repositorio; // En la línea siguiente, violación intencional: instanciar un adaptador en el servicio rompe la inversión de dependencias y falla al compilar :application
    private final Notificador notificador = new NotificadorEnConsola();

    public PedidoService(PedidoRepository repositorio, Notificador notificador) {
        this.repositorio = repositorio;
    }

    @Override
    public PedidoCreado crear(CrearPedidoCommand comando) {
        Direccion destino = new Direccion(comando.calle(), comando.ciudad());
        Pedido pedido = Pedido.crear(comando.cliente(), destino, comando.pesoKg());
        repositorio.guardar(pedido);
        return new PedidoCreado(pedido.id(), pedido.tarifa());
    }

    @Override
    public void asignar(AsignarConductorCommand comando) {
        Pedido pedido = buscarOFallar(comando.pedidoId());
        pedido.asignarConductor(comando.conductor());
        repositorio.guardar(pedido);
    }

    @Override
    public void marcarEntregado(PedidoId id) {
        Pedido pedido = buscarOFallar(id);
        pedido.marcarEntregado();
        repositorio.guardar(pedido);
        notificador.avisar(pedido, "Tu pedido fue entregado en " + pedido.destino());
    }

    @Override
    public Pedido consultar(PedidoId id) {
        return buscarOFallar(id);
    }

    private Pedido buscarOFallar(PedidoId id) {
        return repositorio.buscar(id).orElseThrow(() -> new PedidoNoEncontradoException(id));
    }
}
```

</details>

```salida
$ ./gradlew build
> Task :application:compileJava FAILED
~/reparto/application/src/main/java/co/reparto/pedidos/application/service/PedidoService.java:3: error: package co.reparto.pedidos.adapter.out.notificacion does not exist
import co.reparto.pedidos.adapter.out.notificacion.NotificadorEnConsola;
                                                  ^
~/reparto/application/src/main/java/co/reparto/pedidos/application/service/PedidoService.java:23: error: cannot find symbol
    private final Notificador notificador = new NotificadorEnConsola();
                                                ^
  symbol:   class NotificadorEnConsola
  location: class PedidoService
2 errors
BUILD FAILED in 7s
```

`application` no depende de `adapters` (la flecha va al revés), así que no puede ver sus clases. Deshaz el cambio y `./gradlew build` vuelve a terminar en `BUILD SUCCESSFUL`.

#### Comprueba que funciona

1. Repite el cambio del tema 1 en `domain/src/main/java/co/reparto/pedidos/domain/Pedido.java` y ejecuta `./gradlew build`. Debes ver: `> Task :domain:compileJava FAILED` y `error: package org.springframework.util does not exist`. Deshaz el cambio.

2. Deshaz ese cambio y ejecuta `./gradlew build`. Debes ver: `BUILD SUCCESSFUL`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El compilador vigila las fronteras», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si en el paso 1 compila, `domain/build.gradle` tiene Spring entre sus dependencias o hereda una del `build.gradle` de la raíz → en el ejemplo, `domain` solo trae JUnit y AssertJ. Si en el ejemplo 2 compila, `application/build.gradle` tiene `implementation project(':adapters')`, una flecha hacia afuera que no debe estar.


### Tema 4: ArchUnit: pruebas que vigilan la arquitectura · Integración · 25 min

#### Explicación

**Qué es:** el reglamento del edificio dice cosas que las llaves no controlan, como «no se tiende ropa en el balcón»; alguien tiene que revisarlo. **ArchUnit** es una librería que lee tus clases compiladas y revisa reglas de arquitectura escritas como pruebas de JUnit: «ninguna clase de `..adapter.in..` usa clases de `..application.service..`».

**Para qué sirve:** dentro del módulo `adapters` todo se ve: el controlador podría usar `PedidoService` directo, o el adaptador web tocar el de persistencia. Compila, pero rompe la idea. ArchUnit lo convierte en una prueba que falla.

**Cómo se hace:** agregas `archunit-junit5` a `adapters/build.gradle`, escribes `ArquitecturaTest` con `@AnalyzeClasses` y un campo `@ArchTest` por regla, y ejecutas las pruebas.

#### Ejemplos

```animacion
cc16-archunit
```

**Ejemplo 1 · Cuatro reglas en verde**

Cambia `adapters/build.gradle` (una línea de `testImplementation`) y agrega la prueba:

`adapters/build.gradle` <!-- v3 -->

```groovy
plugins {
    id 'org.springframework.boot' version '4.2.0'
    id 'io.spring.dependency-management' version '1.1.7'
}

dependencies {
    implementation project(':domain')
    implementation project(':application')

    implementation 'org.springframework.boot:spring-boot-starter-webmvc'
    implementation 'org.springframework.boot:spring-boot-starter-data-jpa'
    runtimeOnly 'com.h2database:h2'

    testImplementation 'org.springframework.boot:spring-boot-starter-webmvc-test'
    testImplementation 'org.springframework.boot:spring-boot-starter-data-jpa-test'
    // ArchUnit verifica en pruebas las reglas entre paquetes que Gradle por sí solo no bloquea
    testImplementation 'com.tngtech.archunit:archunit-junit5:1.5.1'
    testRuntimeOnly 'org.junit.platform:junit-platform-launcher'
}
```

`adapters/src/test/java/co/reparto/pedidos/arquitectura/ArquitecturaTest.java`

```java
package co.reparto.pedidos.arquitectura;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

// Analiza solo clases de producción (DoNotIncludeTests) para vigilar fronteras hexagonales
@AnalyzeClasses(packages = "co.reparto.pedidos", importOptions = ImportOption.DoNotIncludeTests.class)
class ArquitecturaTest {

    // Protege la pureza del dominio frente a frameworks o capas externas
    @ArchTest
    static final ArchRule elDominioNoConoceANadie = noClasses()
            .that().resideInAPackage("..domain..")
            .should().dependOnClassesThat()
            .resideInAnyPackage("..application..", "..adapter..", "org.springframework..", "jakarta..");

    // Impide que los casos de uso dependan de adaptadores, Spring o anotaciones JPA
    @ArchTest
    static final ArchRule laAplicacionNoConoceLosAdaptadores = noClasses()
            .that().resideInAPackage("..application..")
            .should().dependOnClassesThat()
            .resideInAnyPackage("..adapter..", "org.springframework..", "jakarta..");

    // Evita atajos donde el controlador consulte repositorios JPA saltándose los casos de uso
    @ArchTest
    static final ArchRule laWebNoTocaLaPersistencia = noClasses()
            .that().resideInAPackage("..adapter.in..")
            .should().dependOnClassesThat().resideInAPackage("..adapter.out..");

    // Obliga a que el adaptador web dependa de puertos de entrada y no de la clase concreta PedidoService
    @ArchTest
    static final ArchRule laWebSoloUsaPuertosDeEntrada = noClasses()
            .that().resideInAPackage("..adapter.in..")
            .should().dependOnClassesThat().resideInAPackage("..application.service..");
}
```

```salida
$ ./gradlew :adapters:test --tests '*ArquitecturaTest'
ArquitecturaTest > elDominioNoConoceANadie PASSED
ArquitecturaTest > laAplicacionNoConoceLosAdaptadores PASSED
ArquitecturaTest > laWebNoTocaLaPersistencia PASSED
ArquitecturaTest > laWebSoloUsaPuertosDeEntrada PASSED
BUILD SUCCESSFUL in 14s
8 actionable tasks: 2 executed, 6 up-to-date
```

`@AnalyzeClasses` lee todas las clases de `co.reparto.pedidos` que ve el módulo `adapters` (también las de `domain` y `application`); `DoNotIncludeTests` deja por fuera las pruebas. Cada `@ArchTest` es una regla con nombre.

**Ejemplo 2 · La regla atrapa al controlador**

El controlador pide `PedidoService` (la clase) en vez del puerto `ConsultarPedidoUseCase`. Compila y la aplicación funciona, pero:

`adapters/src/main/java/co/reparto/pedidos/adapter/in/web/PedidoController.java`

<details>
<summary>Red de seguridad: ver código completo (68 líneas)</summary>

```java
package co.reparto.pedidos.adapter.in.web;

import co.reparto.pedidos.application.port.in.AsignarConductorCommand;
import co.reparto.pedidos.application.port.in.AsignarConductorUseCase;
import co.reparto.pedidos.application.port.in.CrearPedidoCommand;
import co.reparto.pedidos.application.port.in.CrearPedidoUseCase;
import co.reparto.pedidos.application.port.in.MarcarEntregadoUseCase;
import co.reparto.pedidos.application.port.in.PedidoCreado;
import co.reparto.pedidos.application.service.PedidoService;
import co.reparto.pedidos.domain.PedidoId;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Adaptador de entrada: traduce HTTP a casos de uso. */
@RestController
@RequestMapping("/pedidos")
public class PedidoController {

    private final CrearPedidoUseCase crearPedido;
    private final AsignarConductorUseCase asignarConductor;
    private final MarcarEntregadoUseCase marcarEntregado;
    private final PedidoService consultarPedido; // Violación intencional: pedir la clase concreta PedidoService en vez del puerto compila, pero ArchUnit la rechaza

    public PedidoController(CrearPedidoUseCase crearPedido,
                            AsignarConductorUseCase asignarConductor,
                            MarcarEntregadoUseCase marcarEntregado,
                            PedidoService consultarPedido) {
        this.crearPedido = crearPedido;
        this.asignarConductor = asignarConductor;
        this.marcarEntregado = marcarEntregado;
        this.consultarPedido = consultarPedido;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    PedidoCreadoResponse crear(@RequestBody CrearPedidoRequest request) {
        var comando = new CrearPedidoCommand(
                request.cliente(), request.calle(), request.ciudad(), request.pesoKg());
        PedidoCreado creado = crearPedido.crear(comando);
        return PedidoCreadoResponse.desde(creado);
    }

    @GetMapping("/{id}")
    PedidoResponse consultar(@PathVariable String id) {
        return PedidoResponse.desde(consultarPedido.consultar(PedidoId.de(id)));
    }

    @PutMapping("/{id}/conductor")
    PedidoResponse asignar(@PathVariable String id, @RequestBody AsignarConductorRequest request) {
        PedidoId pedidoId = PedidoId.de(id);
        asignarConductor.asignar(new AsignarConductorCommand(pedidoId, request.conductor()));
        return PedidoResponse.desde(consultarPedido.consultar(pedidoId));
    }

    @PostMapping("/{id}/entrega")
    PedidoResponse entregar(@PathVariable String id) {
        PedidoId pedidoId = PedidoId.de(id);
        marcarEntregado.marcarEntregado(pedidoId);
        return PedidoResponse.desde(consultarPedido.consultar(pedidoId));
    }
}
```

</details>

```salida
$ ./gradlew :adapters:test --tests '*ArquitecturaTest'
ArquitecturaTest > elDominioNoConoceANadie PASSED
ArquitecturaTest > laAplicacionNoConoceLosAdaptadores PASSED
ArquitecturaTest > laWebNoTocaLaPersistencia PASSED
ArquitecturaTest > laWebSoloUsaPuertosDeEntrada FAILED
    java.lang.AssertionError: Architecture Violation [Priority: MEDIUM] - Rule 'no classes that reside in a package '..adapter.in..' should depend on classes that reside in a package '..application.service..'' was violated (5 times):
    Constructor <co.reparto.pedidos.adapter.in.web.PedidoController.<init>(co.reparto.pedidos.application.port.in.CrearPedidoUseCase, co.reparto.pedidos.application.port.in.AsignarConductorUseCase, co.reparto.pedidos.application.port.in.MarcarEntregadoUseCase, co.reparto.pedidos.application.service.PedidoService)> has parameter of type <co.reparto.pedidos.application.service.PedidoService> in (PedidoController.java:0)
    Field <co.reparto.pedidos.adapter.in.web.PedidoController.consultarPedido> has type <co.reparto.pedidos.application.service.PedidoService> in (PedidoController.java:0)
    Method <co.reparto.pedidos.adapter.in.web.PedidoController.asignar(java.lang.String, co.reparto.pedidos.adapter.in.web.AsignarConductorRequest)> calls method <co.reparto.pedidos.application.service.PedidoService.consultar(co.reparto.pedidos.domain.PedidoId)> in (PedidoController.java:59)
    Method <co.reparto.pedidos.adapter.in.web.PedidoController.consultar(java.lang.String)> calls method <co.reparto.pedidos.application.service.PedidoService.consultar(co.reparto.pedidos.domain.PedidoId)> in (PedidoController.java:52)
    Method <co.reparto.pedidos.adapter.in.web.PedidoController.entregar(java.lang.String)> calls method <co.reparto.pedidos.application.service.PedidoService.consultar(co.reparto.pedidos.domain.PedidoId)> in (PedidoController.java:66)
4 tests completed, 1 failed
BUILD FAILED in 25s
```

La regla `laWebSoloUsaPuertosDeEntrada` falla y lista cada lugar donde el controlador toca `PedidoService`. Vuelve a `ConsultarPedidoUseCase` y las cuatro reglas pasan otra vez.

#### Comprueba que funciona

1. Agrega la línea de ArchUnit a `adapters/build.gradle`, guarda `ArquitecturaTest.java` y ejecuta `./gradlew :adapters:test --tests '*ArquitecturaTest'`. Debes ver: las cuatro reglas en `PASSED`, de `elDominioNoConoceANadie` a `laWebSoloUsaPuertosDeEntrada`.

2. Vuelve a pedir `ConsultarPedidoUseCase` en el controlador y ejecuta otra vez. Debes ver: las cuatro reglas en `PASSED`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «ArchUnit: pruebas que vigilan la arquitectura», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si Gradle dice que ninguna prueba coincide con `*ArquitecturaTest`, la prueba no está en `adapters/src/test/java/...` o en Windows las comillas simples no funcionan → usa comillas dobles: `--tests "*ArquitecturaTest"`. Si sale `package com.tngtech.archunit... does not exist`, falta la línea de `testImplementation` de ArchUnit.


### Tema 5: El error más común: olvidar implementation project(...) · Integración · 10 min

#### Explicación

**Qué es:** te mudaste al apartamento de al lado y olvidaste pedir la llave del tuyo. Si un módulo usa clases de otro pero su `build.gradle` no lo declara con **`implementation project(':domain')`**, para Gradle ese otro módulo no existe.

**Para qué sirve:** al partir un proyecto es el error que más aparece, y su mensaje se parece al del tema 3. La diferencia: aquí la dependencia es correcta (`application` sí debe ver `domain`) y lo que falta es declararla.

**Cómo se hace:** cuando veas `package co.reparto.pedidos.domain does not exist`, revisa si esa flecha está permitida (hacia adentro). Si lo está, agrega `implementation project(...)` en el `build.gradle` del módulo que falla.

#### Ejemplos

```animacion
cc16-falta-dependencia
```

**Ejemplo 1 · application sin el dominio**

`application/build.gradle` <!-- v2 -->

```groovy
// Los casos de uso solo conocen el dominio.
dependencies {
    // Omisión intencional de implementation project(':domain') para provocar el error de compilación
    testImplementation platform('org.junit:junit-bom:6.1.3')
    testImplementation 'org.junit.jupiter:junit-jupiter'
    testImplementation 'org.assertj:assertj-core:3.27.7'
    testRuntimeOnly 'org.junit.platform:junit-platform-launcher'
}
```

```salida
$ ./gradlew build
> Task :application:compileJava FAILED
~/reparto/application/src/main/java/co/reparto/pedidos/application/port/out/Notificador.java:3: error: package co.reparto.pedidos.domain does not exist
import co.reparto.pedidos.domain.Pedido;
                                ^
~/reparto/application/src/main/java/co/reparto/pedidos/application/port/out/Notificador.java:8: error: cannot find symbol
    void avisar(Pedido pedido, String mensaje);
                ^
  symbol:   class Pedido
35 errors
BUILD FAILED in 6s
```

Todos los puertos y el servicio usan `Pedido`, `PedidoId` o `Dinero`, y ninguno los encuentra. La flecha `application → domain` es correcta: solo falta declararla.

**Ejemplo 2 · La línea de vuelta**

Con `application/build.gradle` como en el tema 2:

```salida
$ ./gradlew build
> Task :application:compileJava
BUILD SUCCESSFUL in 1m 16s
11 actionable tasks: 7 executed, 4 up-to-date
```

Cada `implementation project(...)` es una flecha del diagrama del tema 1. Si una flecha va hacia afuera (de `domain` a `adapters`, por ejemplo), no la agregues: mueve el código.

#### Comprueba que funciona

1. Quita `implementation project(':domain')` de `application/build.gradle`, como en el ejemplo 1, y ejecuta `./gradlew build`. Debes ver: `> Task :application:compileJava FAILED` y `error: package co.reparto.pedidos.domain does not exist`.
2. Vuelve a poner la línea, como en el tema 2, y ejecuta. Debes ver: `> Task :application:compileJava` y `BUILD SUCCESSFUL`.

**Rompe y comprueba · 2 min:** quita `implementation project(':domain')` de `application/build.gradle` y corre `./gradlew build`. Fallará `:application:compileJava` confirmando la frontera de módulos; restáurala para recuperar el verde.

**Si no ves eso:** si en el ejemplo 1 compila igual, el `build.gradle` de la raíz agrega `project(':domain')` a todos los módulos → déjalo como el del ejemplo 1 del tema 2. Si en el paso 1 sigue fallando, escribiste `project('domain')` sin los dos puntos: debe ser `project(':domain')`.


## Autoevaluación del capítulo

```practica
id: cc16-archunit
pregunta: ¿Qué herramienta escribe pruebas que VIGILAN que la arquitectura no se viole (p. ej. que el dominio no importe infraestructura)?
texto: ArchUnit
pista: "Arch" de arquitectura, como una prueba más.
paso: El compilador y los módulos ayudan, pero no cubren todas las reglas.
paso: ArchUnit expresa reglas de arquitectura como pruebas automáticas.
```

```practica
id: cc16-implementation
pregunta: En Gradle multimódulo, el error común es...
opciones:
- Tener muchos módulos
- [x] Olvidar declarar la dependencia entre módulos con implementation project(...)
- Usar Kotlin DSL
- Compilar en Java 25
pista: Un módulo no ve a otro si no lo declara.
paso: Cada módulo solo conoce lo que declara como dependencia.
paso: Sin implementation project(':dominio'), el módulo no compila contra él.
```
