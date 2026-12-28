# Módulo 0: Qué es un microservicio

**Objetivo:** entender qué es un microservicio frente a un monolito (y al monolito modular), encontrar los contextos delimitados de Reparto, dibujar el mapa de servicios y crear los dos primeros servicios, `pedidos-service` y `conductores-service`, dentro de un proyecto Gradle multiproyecto llamado `reparto-ms`.

**Punto de partida (este curso empieza aquí, no necesitas ningún otro):**

1. **Instala JDK 25** y comprueba con `java -version` que la primera línea diga `25`:
   - Windows: abre PowerShell y escribe `winget install EclipseAdoptium.Temurin.25.JDK`.
   - macOS: con Homebrew, escribe `brew install --cask temurin@25`.
   - Linux (Ubuntu o Debian): escribe `sudo apt install openjdk-25-jdk`.
2. **Instala Docker:** Docker Desktop en Windows y macOS (`winget install -e --id Docker.DockerDesktop` o `brew install --cask docker`), o Docker Engine con el plugin de Compose en Linux. Comprueba con `docker compose version` y deja Docker abierto.
3. **Descarga el proyecto de partida, [`reparto-api.zip`](/starters/reparto-api.zip)**, y descomprímelo en una carpeta de trabajo, por ejemplo `~/microservicios`: `unzip reparto-api.zip -d ~/microservicios`. Es `reparto-api`, una API de domicilios hecha con Spring Boot 4.2: pedidos, conductores, facturación, notificaciones y eventos en una sola aplicación. Es el mismo proyecto con el que termina el capítulo 12 del curso de Spring Boot de FaroLab, pero aquí lo recibes completo y no necesitas haber hecho ese curso.
4. Al lado de `reparto-api` vas a crear una carpeta nueva, `reparto-ms`. Cada ejemplo dice desde qué carpeta se ejecuta cada comando.

Los comandos son los mismos en Windows, macOS y Linux; en Windows escribe `gradlew.bat` donde aquí dice `./gradlew`. La primera vez que ejecutes `./gradlew`, Gradle descarga sus dependencias: tarda unos minutos.

**Sigues con:** [Módulo 1: Una base de datos por servicio](/curso/spring-microservices/1).


**Si usas Mac (una sola vez en todo el curso):** para que la Terminal ignore comentarios `#` al pegar comandos en cualquier ventana futura, ejecuta una vez:

```bash
echo 'setopt interactivecomments' >> ~/.zshrc && source ~/.zshrc
```

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#java)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este curso usa **Java con Spring**. El código va en IntelliJ IDEA o VS Code, en archivos `.java`, y el proyecto se ejecuta con `mvn` o `./gradlew`. Lo que debes instalar está más abajo en este módulo.

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 10 min

#### Explicación

`reparto-api`, el proyecto que descargaste en el punto de partida, es una sola aplicación que crea pedidos, guarda conductores, factura, manda notificaciones y publica eventos. Todo vive en un solo proyecto y corre en un solo proceso. En este curso vas a partir esa aplicación en varios servicios pequeños que se hablan por la red. Este capítulo crea los dos primeros.

![Fronteras de microservicios: API Gateway, base de datos por servicio y eventos](/content/figures/editorial/microservicios-fronteras.svg)

Observa la regla de oro: cada microservicio es dueño exclusivo de su base de datos y se comunica por contratos HTTP o eventos.

```mermaid
flowchart LR
    mono["reparto-api<br/>(un solo proceso)"] -->|"se parte en"| ped["pedidos-service :8081<br/>(nuevo)"]
    mono -->|"se parte en"| con["conductores-service :8082<br/>(nuevo)"]
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class ped,con nuevo
```

#### Ejemplos

```animacion
ms00-donde-estamos
```

**Ejemplo 1 · El punto de partida: reparto-api**

Desde la carpeta `reparto-api`, mira sus paquetes y empaquétala:

```salida
$ ls src/main/java/co/reparto/api
RepartoApiApplication.java
SaludoController.java
aop
conductor
config
despacho
error
estadisticas
facturacion
mensajeria
notificacion
outbox
pedido
seguridad
tarifa
zona

$ ./gradlew bootJar

BUILD SUCCESSFUL in 6s

$ du -h build/libs/*.jar
93M	build/libs/reparto-api-0.0.1-SNAPSHOT.jar
```

**Nombres que aparecen aquí por primera vez:**

- `du`: dice cuánto espacio ocupa algo.

Un solo `.jar` de 93 MB con todo adentro: pedidos, conductores, facturación, notificaciones, mensajería y seguridad.

**Ejemplo 2 · La meta del capítulo**

Al final del capítulo, desde la carpeta `reparto-ms`, cada servicio arranca por su lado y responde en su propio puerto:

```salida
$ curl -s -X POST localhost:8082/conductores -H 'Content-Type: application/json' -d '{"nombre":"Carlos Ruiz","placa":"ABC123"}'
{"id":1,"nombre":"Carlos Ruiz","placa":"ABC123"}

$ curl -s -X POST localhost:8081/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO"}

$ curl -s localhost:8082/conductores
[{"id":1,"nombre":"Carlos Ruiz","placa":"ABC123"}]

$ curl -s localhost:8081/pedidos
[{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO"}]
```

Los pedidos viven en el puerto 8081 y los conductores en el 8082: son dos programas distintos.

#### Comprueba que funciona

1. Ejecuta `ls src/main/java/co/reparto/api`. Debes ver: entre otras, las carpetas `conductor`, `pedido` y `facturacion`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `./gradlew` dice `Permission denied`, dale permiso con `chmod +x gradlew`. Si no encuentra la carpeta `src`, no estás dentro de `reparto-api`: entra con `cd reparto-api`.

### Tema 2: Monolito y microservicios · Fundamentos · 15 min

#### Explicación

**Qué es:** un **monolito** es como un restaurante donde una sola cocina hace todo: entradas, platos fuertes y postres. Un **microservicio** es una cocina pequeña que solo hace una cosa y se comunica con las demás por pedidos escritos (la red). Entre los dos está el **monolito modular**: una sola cocina, pero con estaciones separadas que no se meten en la estación de al lado.

**Para qué sirve:** en `reparto-api`, cambiar una línea de conductores obliga a volver a desplegar también pedidos y facturación, y si facturación se cuelga, se cae todo el proceso. Con microservicios, cada equipo despliega su servicio solo y una falla queda encerrada en su servicio. A cambio, aparecen la red, los datos repartidos y más piezas que vigilar.

**Cómo se hace:** primero mides cuánto está mezclado el monolito: cuántas clases van en un mismo `.jar` y qué paquetes importan clases de otros. Ese acoplamiento es lo que hay que cortar antes de separar.

#### Ejemplos

```animacion
ms00-monolito
```

**Ejemplo 1 · Todo va en un solo archivo**

Desde `reparto-api`, cuenta las clases de la aplicación que hay dentro del `.jar`:

```salida
$ unzip -l build/libs/reparto-api-0.0.1-SNAPSHOT.jar 'BOOT-INF/classes/co/reparto/api/*' | grep -c '\.class$'
56
```

Las 56 clases se despliegan juntas: no hay forma de actualizar solo los conductores.

**Ejemplo 2 · Los paquetes se conocen entre sí**

Busca qué clases de `pedido` importan algo de `conductor`, y al revés:

```salida
$ grep -rn 'import co.reparto.api.conductor' src/main/java/co/reparto/api/pedido
src/main/java/co/reparto/api/pedido/PedidoService.java:4:import co.reparto.api.conductor.Conductor;
src/main/java/co/reparto/api/pedido/PedidoService.java:5:import co.reparto.api.conductor.ConductorRepository;
src/main/java/co/reparto/api/pedido/Pedido.java:3:import co.reparto.api.conductor.Conductor;

$ grep -rn 'import co.reparto.api.pedido' src/main/java/co/reparto/api/conductor
src/main/java/co/reparto/api/conductor/ConductorRespuesta.java:3:import co.reparto.api.pedido.Pedido;
src/main/java/co/reparto/api/conductor/Conductor.java:3:import co.reparto.api.pedido.Pedido;
```

`Pedido` guarda un objeto `Conductor` completo y `Conductor` guarda la lista de sus `Pedido`. Los dos paquetes se necesitan mutuamente: así no se pueden separar todavía.

**Ejemplo 3 · El monolito modular**

`reparto-api` ya está organizado por negocio (un paquete por tema), no por capas técnicas. Eso es un monolito modular a medias: los paquetes existen, pero se cruzan.

`src/main/java/co/reparto/api/pedido/Pedido.java`

<details>
<summary>Red de seguridad: ver código completo (86 líneas)</summary>

```java
package co.reparto.api.pedido;

import co.reparto.api.conductor.Conductor;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

@Entity
@Table(name = "pedidos")
public class Pedido {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String cliente;

    private String direccion;

    private int valor;

    @Enumerated(EnumType.STRING)
    // Persistir el enum por nombre evita corrupción si se reordenan sus valores
    private EstadoPedido estado;

    private LocalDateTime creadoEn;

    @ManyToOne(fetch = FetchType.LAZY)
    // Carga perezosa: evita traer el conductor si solo consultamos datos del pedido
    @JoinColumn(name = "conductor_id")
    private Conductor conductor;

    // Constructor vacío exigido por JPA para instanciar proxies desde BD
    protected Pedido() {
    }

    public Pedido(String cliente, String direccion, int valor, LocalDateTime creadoEn) {
        this.cliente = cliente;
        this.direccion = direccion;
        this.valor = valor;
        this.estado = EstadoPedido.CREADO;
        this.creadoEn = creadoEn;
    }

    public Long getId() {
        return id;
    }

    public String getCliente() {
        return cliente;
    }

    public String getDireccion() {
        return direccion;
    }

    public int getValor() {
        return valor;
    }

    public EstadoPedido getEstado() {
        return estado;
    }

    public LocalDateTime getCreadoEn() {
        return creadoEn;
    }

    public Conductor getConductor() {
        return conductor;
    }

    public void asignar(Conductor conductor) {
        // Transición acoplada en el monolito: estado y dueño cambian en la misma entidad
        this.conductor = conductor;
        this.estado = EstadoPedido.ASIGNADO;
    }
}
```

</details>

```salida
$ ls src/main/java/co/reparto/api
RepartoApiApplication.java
SaludoController.java
aop
conductor
config
despacho
error
estadisticas
facturacion
mensajeria
notificacion
outbox
pedido
seguridad
tarifa
zona
```

**Nombres que aparecen aquí por primera vez:**

- `@JoinColumn`: la columna que guarda la referencia a la otra tabla.
- `@Entity`: la clase se guarda en una tabla de la base de datos.
- `@Id`: el campo que identifica cada fila.
- `@Enumerated`: dice cómo guardar un `enum`: como texto o como número.
- `@Table`: dice el nombre de esa tabla.
- `@GeneratedValue`: la base de datos pone ese número sola.

Los paquetes `pedido` y `conductor` ya son módulos de negocio. La línea `private Conductor conductor;` con `@ManyToOne` es el cruce: en microservicios, `Pedido` solo guardará el número del conductor.

#### Comprueba que funciona

1. En `reparto-api`, ejecuta el comando `unzip -l … | grep -c '\.class$'` del ejemplo 1. Debes ver: `56`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Monolito y microservicios», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `unzip` dice que no encuentra el archivo, primero corre `./gradlew bootJar`. Si `grep` no muestra nada, revisa que copiaste las comillas simples y que estás en `reparto-api`.

### Tema 3: Bounded Context (contexto delimitado) · Fundamentos · 15 min

#### Explicación

**Qué es:** en una empresa de domicilios, para la persona que recibe pedidos, «conductor» es solo un nombre que se le asigna a un pedido; para la persona que contrata conductores, es alguien con placa, licencia y turnos. Cada área usa las mismas palabras con su propio significado. Un **contexto delimitado** (Bounded Context) es esa frontera: dentro de ella cada palabra significa una sola cosa.

**Para qué sirve:** cada contexto delimitado es el mejor candidato a microservicio. Si `pedidos-service` guarda todo el conductor, cualquier cambio en conductores (una columna nueva) lo rompe. Si solo guarda su número, cada contexto cambia a su ritmo.

**Cómo se hace:** escribes el modelo de cada contexto por separado y miras qué necesita uno del otro. Lo que cruza la frontera debe ser lo mínimo: normalmente un id.

#### Ejemplos

```animacion
ms00-bounded-context
```

**Ejemplo 1 · Un conductor, dos modelos**

Un archivo de Java 25, sin proyecto. Guárdalo en cualquier carpeta y ejecútalo con `java Contextos.java`:

`Contextos.java`

```java
// Contexto de conductores: aquí un conductor tiene todo lo que importa para manejar.
record Conductor(long id, String nombre, String placa, boolean disponible) {
}

// Contexto de pedidos: aquí del conductor solo importa quién es (su id).
record Pedido(long id, String cliente, String direccion, int valor, Long conductorId) {
}

void main() {
    var carlos = new Conductor(1, "Carlos Ruiz", "ABC123", true);
    var pedido = new Pedido(7, "Ana Gómez", "Calle 80 # 15-20", 18000, carlos.id());
    IO.println("Conductores guarda: " + carlos);
    IO.println("Pedidos guarda:     " + pedido);
}
```

```salida
$ java Contextos.java
Conductores guarda: Conductor[id=1, nombre=Carlos Ruiz, placa=ABC123, disponible=true]
Pedidos guarda:     Pedido[id=7, cliente=Ana Gómez, direccion=Calle 80 # 15-20, valor=18000, conductorId=1]
```

El contexto de conductores conoce la placa y si está disponible; el de pedidos solo guarda `conductorId=1`.

**Ejemplo 2 · La misma palabra, dos significados**

«Estado» quiere decir cosas distintas en cada contexto:

`Lenguaje.java`

```java
enum EstadoPedido { CREADO, ASIGNADO, ENTREGADO }

enum EstadoConductor { DISPONIBLE, EN_RUTA, DESCANSANDO }

void main() {
    IO.println("Estados de un pedido:    " + java.util.Arrays.toString(EstadoPedido.values()));
    IO.println("Estados de un conductor: " + java.util.Arrays.toString(EstadoConductor.values()));
}
```

```salida
$ java Lenguaje.java
Estados de un pedido:    [CREADO, ASIGNADO, ENTREGADO]
Estados de un conductor: [DISPONIBLE, EN_RUTA, DESCANSANDO]
```

Si los dos estados vivieran en la misma clase, cada cambio de un área tocaría a la otra. Separados, cada contexto nombra sus cosas a su manera.

#### Comprueba que funciona

1. Guarda `Contextos.java` y ejecuta `java Contextos.java`. Debes ver: `Pedidos guarda:     Pedido[id=7, cliente=Ana Gómez, direccion=Calle 80 # 15-20, valor=18000, conductorId=1]`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Bounded Context (contexto delimitado)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sale `error: unnamed classes are a preview feature and are disabled by default.`, tu Java es el 21 o anterior: revisa `java -version` y usa el JDK 25. Si sale `file not found`, estás en otra carpeta: usa `ls` para ver dónde guardaste el archivo.

### Tema 4: Partir reparto-api: el mapa de servicios · Aplicación · 20 min

#### Explicación

**Qué es:** el **mapa de servicios** es el plano de la ciudad: qué servicio existe, qué rutas atiende, qué datos guarda y con quién habla. Se dibuja antes de escribir código.

**Para qué sirve:** sin mapa, cada persona parte el monolito a su manera y terminan dos servicios escribiendo en la misma tabla. Con el mapa, cada ruta y cada tabla tienen un solo dueño, y los puertos no se repiten.

**Cómo se hace:** listas las rutas HTTP y las tablas del monolito, las agrupas por contexto y le das a cada grupo un servicio con un puerto. En `reparto-ms` habrá cuatro piezas: `gateway` (8080), `pedidos-service` (8081), `conductores-service` (8082) y `notificaciones-service` (8083).

```mermaid
flowchart LR
    cli["Cliente<br/>(curl, app)"] --> gw["gateway :8080<br/>(capítulo 5)"]
    gw --> ped["pedidos-service :8081<br/>/pedidos · tabla pedidos"]
    gw --> con["conductores-service :8082<br/>/conductores · tabla conductores"]
    ped -->|"HTTP (capítulo 2)"| con
    ped -->|"eventos (capítulo 3)"| not["notificaciones-service :8083"]
```

#### Ejemplos

```animacion
ms00-mapa
```

**Ejemplo 1 · Las rutas del monolito**

Desde `reparto-api`, lista todas las rutas que declaran los controladores:

```salida
$ grep -rho '@\(Request\|Get\|Post\|Put\|Delete\)Mapping("[^"]*")' src/main/java | sort | uniq
@DeleteMapping("/zonas/cache")
@DeleteMapping("/{id}")
@GetMapping("/hola")
@GetMapping("/pagina")
@GetMapping("/tarifas")
@GetMapping("/tarifas/comparar")
@GetMapping("/total")
@GetMapping("/{id}")
@PostMapping("/lote")
@PostMapping("/token")
@PutMapping("/{id}/conductor/{conductorId}")
@RequestMapping("/conductores")
@RequestMapping("/pedidos")
```

**Nombres que aparecen aquí por primera vez:**

- `@PostMapping`: atiende las peticiones POST (crear).
- `@GetMapping`: ese método atiende las peticiones GET (leer).
- `@RequestMapping`: la parte de la dirección común a todos sus métodos.

`/pedidos` (con `/{id}`, `/lote`, `/total`, `/pagina` y la asignación de conductor) va a `pedidos-service`; `/conductores` va a `conductores-service`. El resto (`/tarifas`, `/zonas`, `/token`, `/hola`) se queda en el monolito por ahora.

**Ejemplo 2 · Las tablas del monolito**

```salida
$ grep -hi 'create table' src/main/resources/db/migration/*.sql
create table pedidos (
create table conductores (
CREATE TABLE facturas (
CREATE TABLE outbox_eventos (
```

`pedidos` y `outbox_eventos` serán de `pedidos-service`; `conductores`, de `conductores-service`; `facturas`, de un futuro servicio de facturación. Cada tabla, un solo dueño.

**Ejemplo 3 · El mapa hecho proyecto**

El mapa se vuelve la lista de servicios del proyecto `reparto-ms` (lo armas en el tema 6):

`settings.gradle.kts`

```kotlin
rootProject.name = "reparto-ms"

include("pedidos-service", "conductores-service")
```

```salida
$ ./gradlew projects

Projects:

------------------------------------------------------------
Root project 'reparto-ms'
------------------------------------------------------------

Location: ~/reparto-ms

Project hierarchy:

Root project 'reparto-ms'
+--- Project ':conductores-service'
\--- Project ':pedidos-service'

Project locations:

project ':conductores-service' - /conductores-service
project ':pedidos-service' - /pedidos-service

To see a list of the tasks of a project, run gradlew <project-path>:tasks
For example, try running gradlew :conductores-service:tasks

BUILD SUCCESSFUL in 6s
```

Gradle ve dos servicios. `notificaciones-service` y `gateway` se suman en los capítulos 3 y 5.

#### Comprueba que funciona

1. En `reparto-api`, ejecuta el `grep` del ejemplo 1. Debes ver: `@RequestMapping("/conductores")` y `@RequestMapping("/pedidos")` en la lista.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Partir reparto-api: el mapa de servicios», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `grep` no encuentra nada, revisa que estás en `reparto-api` y no en `reparto-ms`. Si te faltan `facturas` y `outbox_eventos`, no estás usando el `reparto-api.zip` del punto de partida: descárgalo otra vez.

### Tema 5: El primer servicio: pedidos-service · Aplicación · 20 min

#### Explicación

**Qué es:** `pedidos-service` es una aplicación Spring Boot completa, con su propio `main`, su propio puerto (8081) y su propio paquete (`co.reparto.pedidos`). No sabe nada de conductores ni de facturación.

**Para qué sirve:** es el primer pedazo que sale del monolito: recibe y lista pedidos. Como corre en su propio proceso, puedes detenerlo, cambiarlo y volver a arrancarlo sin tocar a nadie más.

**Cómo se hace:** creas la carpeta `reparto-ms`, generas el servicio con start.spring.io (Spring Web, Validation y Actuator), cambias `application.properties` por un `application.yml` con el nombre y el puerto, y agregas el paquete `pedido` con su controlador. Por ahora los pedidos se guardan en memoria; en el capítulo 1 tendrán su propia base de datos.

#### Ejemplos

```animacion
ms00-pedidos-service
```

**Ejemplo 1 · Generar el servicio y darle su puerto**

Crea la carpeta y genera el proyecto desde ella:

```salida
$ mkdir reparto-ms && cd reparto-ms
```

```salida
$ curl -s https://start.spring.io/starter.zip -d type=gradle-project-kotlin -d language=java -d bootVersion=4.2.0 -d javaVersion=25 -d groupId=co.reparto -d artifactId=pedidos-service -d name=pedidos-service -d packageName=co.reparto.pedidos -d baseDir=pedidos-service -d dependencies=web,validation,actuator -o pedidos-service.zip && unzip -q pedidos-service.zip && rm pedidos-service.zip

$ find pedidos-service -type f -not -path '*/gradle/*' | sort
pedidos-service/.gitattributes
pedidos-service/.gitignore
pedidos-service/HELP.md
pedidos-service/build.gradle.kts
pedidos-service/gradlew
pedidos-service/gradlew.bat
pedidos-service/settings.gradle.kts
pedidos-service/src/main/java/co/reparto/pedidos/PedidosServiceApplication.java
pedidos-service/src/main/resources/application.properties
pedidos-service/src/test/java/co/reparto/pedidos/PedidosServiceApplicationTests.java
```

**Nombres que aparecen aquí por primera vez:**

- `mkdir`: crea carpetas; con `-p` crea también las intermedias.
- `find`: busca archivos dentro de una carpeta.

Borra `pedidos-service/src/main/resources/application.properties` y crea este archivo:

`pedidos-service/src/main/resources/application.yml`

```yaml
spring:
  application:
    # Identifica este servicio en logs, métricas y futuro descubrimiento
    name: pedidos-service

server:
  # Puerto fijo exclusivo para aislar el proceso de pedidos en local
  port: 8081
```

Desde `reparto-ms/pedidos-service`, arráncalo y, en otra terminal, pregúntale si está vivo:

```salida
$ ./gradlew bootRun
2026-12-09T01:13:01.979-05:00  INFO 32475 --- [pedidos-service] [           main] c.r.pedidos.PedidosServiceApplication    : No active profile set, falling back to 1 default profile: "default"
2026-12-09T01:13:03.987-05:00  INFO 32475 --- [pedidos-service] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8081 (http) with context path '/'
2026-12-09T01:13:03.995-05:00  INFO 32475 --- [pedidos-service] [           main] c.r.pedidos.PedidosServiceApplication    : Started PedidosServiceApplication in 2.483 seconds (process running for 2.864)

$ curl -s localhost:8081/actuator/health
{"groups":["liveness","readiness"],"status":"UP"}

$ curl -s -o /dev/null -w '%{http_code}\n' localhost:8081/pedidos
404
```

`Tomcat started on port 8081`: el servicio ya tiene su puerto. `/pedidos` da 404 porque todavía no hay controlador.

**Ejemplo 2 · Los pedidos**

Agrega el paquete `pedido` con estos cinco archivos:

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/EstadoPedido.java`

```java
package co.reparto.pedidos.pedido;

// Enum acotado a los estados válidos del ciclo de vida del pedido
public enum EstadoPedido {
    CREADO,
    ASIGNADO,
    ENTREGADO
}
```

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/Pedido.java`

```java
package co.reparto.pedidos.pedido;

public record Pedido(long id, String cliente, String direccion, int valor, EstadoPedido estado) {
}
```

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/CrearPedidoRequest.java`

```java
package co.reparto.pedidos.pedido;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

// Reglas de entrada validadas en la frontera HTTP antes de tocar negocio
public record CrearPedidoRequest(
        @NotBlank(message = "el cliente es obligatorio") String cliente,
        @NotBlank(message = "la dirección es obligatoria") String direccion,
        @Positive(message = "el valor debe ser mayor que cero") int valor) {
}
```

**Nombres que aparecen aquí por primera vez:**

- `@NotBlank`: rechaza textos vacíos.
- `@Positive`: exige un número mayor que cero.

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidoService.java`

```java
package co.reparto.pedidos.pedido;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentSkipListMap;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.stereotype.Service;

@Service
public class PedidoService {

    // ConcurrentSkipListMap mantiene orden por ID y seguridad entre hilos HTTP
    private final Map<Long, Pedido> pedidos = new ConcurrentSkipListMap<>();
    // Secuencia atómica sin base de datos para generar IDs únicos en memoria
    private final AtomicLong secuencia = new AtomicLong();

    public Pedido crear(CrearPedidoRequest datos) {
        long id = secuencia.incrementAndGet();
        Pedido pedido = new Pedido(id, datos.cliente(), datos.direccion(), datos.valor(), EstadoPedido.CREADO);
        pedidos.put(id, pedido);
        return pedido;
    }

    public List<Pedido> listar() {
        // Copia defensiva inmutable para no exponer el mapa interno a quien consulta
        return List.copyOf(pedidos.values());
    }
}
```

**Nombres que aparecen aquí por primera vez:**

- `@Service`: la clase con las reglas del negocio; Spring la crea y la entrega.

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidoController.java`

```java
package co.reparto.pedidos.pedido;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/pedidos")
public class PedidoController {

    private final PedidoService servicio;

    public PedidoController(PedidoService servicio) {
        this.servicio = servicio;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    // @Valid rechaza payload inválido con 400 Bad Request antes de invocar al servicio
    public Pedido crear(@Valid @RequestBody CrearPedidoRequest datos) {
        return servicio.crear(datos);
    }

    @GetMapping
    public List<Pedido> listar() {
        // Retorna todos los pedidos actuales; la paginación llegará con persistencia real
        return servicio.listar();
    }
}
```

**Nombres que aparecen aquí por primera vez:**

- `@RestController`: la clase recibe peticiones web y responde datos.
- `@ResponseStatus`: fija el código de respuesta, como 201.

Detén el servicio (Ctrl+C), vuelve a arrancarlo con `./gradlew bootRun` y prueba:

```salida
$ curl -s -X POST localhost:8081/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO"}

$ curl -s -X POST localhost:8081/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000}'
{"id":2,"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000,"estado":"CREADO"}

$ curl -s localhost:8081/pedidos
[{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO"},{"id":2,"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000,"estado":"CREADO"}]
```

Cada pedido recibe su número y queda en estado `CREADO`. Si reinicias el servicio, la lista vuelve a estar vacía: está en memoria.

#### Comprueba que funciona

1. En otra terminal, ejecuta `curl -s localhost:8081/actuator/health`. Debes ver: `{"groups":["liveness","readiness"],"status":"UP"}`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El primer servicio: pedidos-service», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si dice `port 8080`, quedó el `application.properties` o el `application.yml` no se guardó en `src/main/resources`. Si el `POST` da 404, el controlador no está dentro de `co.reparto.pedidos` (Spring solo busca clases debajo del paquete de la clase principal).

### Tema 6: El segundo servicio: conductores-service y el proyecto multiproyecto · Aplicación · 25 min

#### Explicación

**Qué es:** un **proyecto multiproyecto** de Gradle (multi-project build) es una carpeta raíz con un `settings.gradle.kts` que nombra varios subproyectos. Es como un edificio con varios apartamentos: cada servicio tiene su `build.gradle.kts` y su código, pero comparten la entrada (un solo `gradlew`).

**Para qué sirve:** con varios servicios, no quieres un `gradlew` por carpeta ni repetir la versión de Spring Boot en cada uno. Desde la raíz compilas todo con `./gradlew build` o arrancas un servicio con `./gradlew :conductores-service:bootRun`.

**Cómo se hace:** generas `conductores-service` igual que el primero, mueves el wrapper de Gradle a la raíz, borras los `settings.gradle.kts` de cada servicio, escribes el de la raíz con `include(...)` y un `build.gradle.kts` raíz que declara las versiones de los plugins con `apply false`.

#### Ejemplos

```animacion
ms00-multiproyecto
```

**Ejemplo 1 · El segundo servicio y la raíz**

Desde `reparto-ms`, genera el servicio y ordena el wrapper:

```salida
$ curl -s https://start.spring.io/starter.zip -d type=gradle-project-kotlin -d language=java -d bootVersion=4.2.0 -d javaVersion=25 -d groupId=co.reparto -d artifactId=conductores-service -d name=conductores-service -d packageName=co.reparto.conductores -d baseDir=conductores-service -d dependencies=web,validation,actuator -o conductores-service.zip && unzip -q conductores-service.zip && rm conductores-service.zip

$ mv pedidos-service/gradlew pedidos-service/gradlew.bat pedidos-service/gradle . && rm -r conductores-service/gradlew conductores-service/gradlew.bat conductores-service/gradle pedidos-service/settings.gradle.kts conductores-service/settings.gradle.kts
```

Crea estos dos archivos en la raíz de `reparto-ms`:

`settings.gradle.kts`

```kotlin
rootProject.name = "reparto-ms"

include("pedidos-service", "conductores-service")
```

`build.gradle.kts`

```kotlin
plugins {
	id("org.springframework.boot") version "4.2.0" apply false
	id("io.spring.dependency-management") version "1.1.7" apply false
}
```

En los dos `build.gradle.kts` de los servicios, quita las versiones de los plugins (la raíz ya las dice):

`conductores-service/build.gradle.kts`

```kotlin
plugins {
	java
	id("org.springframework.boot")
	id("io.spring.dependency-management")
}

group = "co.reparto"
version = "0.0.1-SNAPSHOT"

java {
	// Fija Java 25 de forma reproducible independiente del JDK instalado por defecto
	toolchain {
		languageVersion = JavaLanguageVersion.of(25)
	}
}

repositories {
	mavenCentral()
}

dependencies {
	// Actuator expone /actuator/health para sondas de disponibilidad del servicio
	implementation("org.springframework.boot:spring-boot-starter-actuator")
	implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	testImplementation("org.springframework.boot:spring-boot-starter-actuator-test")
	testImplementation("org.springframework.boot:spring-boot-starter-validation-test")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.withType<Test> {
	useJUnitPlatform()
}
```

```salida
$ ./gradlew projects

Projects:

------------------------------------------------------------
Root project 'reparto-ms'
------------------------------------------------------------

Location: ~/reparto-ms

Project hierarchy:

Root project 'reparto-ms'
+--- Project ':conductores-service'
\--- Project ':pedidos-service'

Project locations:

project ':conductores-service' - /conductores-service
project ':pedidos-service' - /pedidos-service

To see a list of the tasks of a project, run gradlew <project-path>:tasks
For example, try running gradlew :conductores-service:tasks

BUILD SUCCESSFUL in 6s
```

**Ejemplo 2 · El código de conductores-service**

Borra su `application.properties` y agrega estos archivos:

`conductores-service/src/main/resources/application.yml`

```yaml
spring:
  application:
    # Nombre lógico del microservicio independiente de conductores
    name: conductores-service

server:
  # Puerto 8082 para convivir en local con pedidos-service (8081) sin colisiones
  port: 8082
```

`conductores-service/src/main/java/co/reparto/conductores/conductor/Conductor.java`

```java
package co.reparto.conductores.conductor;

public record Conductor(long id, String nombre, String placa) {
}
```

`conductores-service/src/main/java/co/reparto/conductores/conductor/CrearConductorRequest.java`

```java
package co.reparto.conductores.conductor;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// Contrato de alta validado en la entrada HTTP antes de registrar el conductor
public record CrearConductorRequest(
        @NotBlank(message = "el nombre es obligatorio") String nombre,
        @NotBlank(message = "la placa es obligatoria") @Size(max = 10) String placa) {
}
```

`conductores-service/src/main/java/co/reparto/conductores/conductor/ConductorService.java`

```java
package co.reparto.conductores.conductor;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentSkipListMap;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.stereotype.Service;

@Service
public class ConductorService {

    // Mapa ordenado y seguro en concurrencia sin necesidad de tabla SQL todavía
    private final Map<Long, Conductor> conductores = new ConcurrentSkipListMap<>();
    private final AtomicLong secuencia = new AtomicLong();

    public Conductor crear(CrearConductorRequest datos) {
        long id = secuencia.incrementAndGet();
        Conductor conductor = new Conductor(id, datos.nombre(), datos.placa());
        conductores.put(id, conductor);
        return conductor;
    }

    public List<Conductor> listar() {
        // Devuelve copia inmutable para proteger el estado interno del servicio
        return List.copyOf(conductores.values());
    }
}
```

`conductores-service/src/main/java/co/reparto/conductores/conductor/ConductorController.java`

```java
package co.reparto.conductores.conductor;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/conductores")
public class ConductorController {

    private final ConductorService servicio;

    public ConductorController(ConductorService servicio) {
        this.servicio = servicio;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    // Devuelve 201 Created tras confirmar que nombre y placa cumplen Bean Validation
    public Conductor crear(@Valid @RequestBody CrearConductorRequest datos) {
        return servicio.crear(datos);
    }

    @GetMapping
    public List<Conductor> listar() {
        // Expone el directorio de conductores como endpoint independiente de pedidos
        return servicio.listar();
    }
}
```

Desde la raíz, compila todo y arranca cada servicio en su propia terminal:

```salida
$ ./gradlew build

BUILD SUCCESSFUL in 15s

$ ./gradlew :pedidos-service:bootRun
2026-12-09T01:14:39.347-05:00  INFO 2120 --- [pedidos-service] [           main] c.r.pedidos.PedidosServiceApplication    : No active profile set, falling back to 1 default profile: "default"
2026-12-09T01:14:41.153-05:00  INFO 2120 --- [pedidos-service] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8081 (http) with context path '/'
2026-12-09T01:14:41.165-05:00  INFO 2120 --- [pedidos-service] [           main] c.r.pedidos.PedidosServiceApplication    : Started PedidosServiceApplication in 2.253 seconds (process running for 2.553)

$ ./gradlew :conductores-service:bootRun
2026-12-09T01:14:53.248-05:00  INFO 2338 --- [conductores-service] [           main] c.r.c.ConductoresServiceApplication      : No active profile set, falling back to 1 default profile: "default"
2026-12-09T01:14:55.867-05:00  INFO 2338 --- [conductores-service] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8082 (http) with context path '/'
2026-12-09T01:14:55.880-05:00  INFO 2338 --- [conductores-service] [           main] c.r.c.ConductoresServiceApplication      : Started ConductoresServiceApplication in 3.247 seconds (process running for 3.777)
```

**Ejemplo 3 · Dos servicios, dos puertos**

En una tercera terminal:

```salida
$ curl -s -X POST localhost:8082/conductores -H 'Content-Type: application/json' -d '{"nombre":"Carlos Ruiz","placa":"ABC123"}'
{"id":1,"nombre":"Carlos Ruiz","placa":"ABC123"}

$ curl -s -X POST localhost:8081/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO"}

$ curl -s localhost:8082/conductores
[{"id":1,"nombre":"Carlos Ruiz","placa":"ABC123"}]

$ curl -s localhost:8081/pedidos
[{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO"}]

$ curl -s localhost:8081/conductores
{"timestamp":"2026-12-09T06:14:58.068Z","status":404,"error":"Not Found","path":"/conductores"}

$ curl -s -o /dev/null -w '%{http_code}\n' localhost:8082/pedidos
404
```

Cada servicio solo responde lo suyo: `pedidos-service` no sabe de `/conductores` y `conductores-service` da 404 en `/pedidos`.

#### Comprueba que funciona

1. Arranca los dos servicios en dos terminales. Debes ver: `Tomcat started on port 8081` en una y `Tomcat started on port 8082` en la otra.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El segundo servicio: conductores-service y el proyecto multiproyecto», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si Gradle dice `project 'conductores-service' not found in root project 'reparto-ms'`, falta el servicio en el `include(...)` del `settings.gradle.kts` de la raíz. Si `./gradlew` no existe en la raíz, no moviste el wrapper: repite el `mv` del ejemplo 1.

### Tema 7: El error más común: dos servicios en el mismo puerto · Aplicación · 10 min

#### Explicación

**Qué es:** un puerto es como el número de un apartamento: solo un programa puede vivir en él. Si copias el `application.yml` de `pedidos-service` para crear otro servicio y olvidas cambiar `server.port`, el segundo en arrancar no encuentra lugar.

**Para qué sirve:** reconocer este error te ahorra mucho tiempo, porque en microservicios arrancas varios servicios a la vez y es fácil repetir un número.

**Cómo se hace:** lees el bloque `APPLICATION FAILED TO START`: dice qué puerto está ocupado. Le das al servicio el puerto que le toca según el mapa (8082 para conductores) y vuelves a arrancarlo.

#### Ejemplos

```animacion
ms00-mismo-puerto
```

**Ejemplo 1 · El error**

Con `pedidos-service` corriendo en el 8081, este `application.yml` de conductores tiene el puerto copiado:

`conductores-service/src/main/resources/application.yml`

```yaml
spring:
  application:
    name: conductores-service

server:
  # Fallo deliberado: 8081 ya está ocupado por pedidos-service
  port: 8081
```

```salida
$ ./gradlew :conductores-service:bootRun
2026-12-09T01:15:09.054-05:00  INFO 3071 --- [conductores-service] [           main] c.r.c.ConductoresServiceApplication      : No active profile set, falling back to 1 default profile: "default"
2026-12-09T01:15:11.249-05:00  WARN 3071 --- [conductores-service] [           main] ConfigServletWebServerApplicationContext : Exception encountered during context initialization - cancelling refresh attempt: org.springframework.context.ApplicationContextException: Failed to start bean 'webServerStartStop'
2026-12-09T01:15:11.282-05:00 ERROR 3071 --- [conductores-service] [           main] o.s.b.d.LoggingFailureAnalysisReporter   : 
***************************
APPLICATION FAILED TO START
***************************
Description:
Web server failed to start. Port 8081 was already in use.
Action:
Identify and stop the process that's listening on port 8081 or configure this application to listen on another port.
BUILD FAILED in 5s
```

Spring Boot no arranca y Gradle termina con `BUILD FAILED`.

**Ejemplo 2 · El arreglo**

Vuelve a poner el puerto del mapa:

`conductores-service/src/main/resources/application.yml`

```yaml
spring:
  application:
    name: conductores-service

server:
  # Restaura puerto exclusivo 8082 para resolver el conflicto de arranque
  port: 8082
```

```salida
$ ./gradlew :conductores-service:bootRun
2026-12-09T01:15:22.222-05:00  INFO 5016 --- [conductores-service] [           main] c.r.c.ConductoresServiceApplication      : No active profile set, falling back to 1 default profile: "default"
2026-12-09T01:15:24.873-05:00  INFO 5016 --- [conductores-service] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8082 (http) with context path '/'
2026-12-09T01:15:24.882-05:00  INFO 5016 --- [conductores-service] [           main] c.r.c.ConductoresServiceApplication      : Started ConductoresServiceApplication in 3.232 seconds (process running for 3.869)

$ curl -s localhost:8082/actuator/health
{"groups":["liveness","readiness"],"status":"UP"}

$ curl -s localhost:8081/actuator/health
{"groups":["liveness","readiness"],"status":"UP"}
```

Los dos servicios quedan arriba, cada uno en su puerto.

#### Comprueba que funciona

1. Con `pedidos-service` corriendo, cambia `port: 8082` por `port: 8081` en `conductores-service` y arráncalo. Debes ver: `Web server failed to start. Port 8081 was already in use.`
2. Vuelve a `port: 8082`, guarda y arranca otra vez. Debes ver: `Tomcat started on port 8082 (http) with context path '/'`.
3. Ejecuta `curl -s localhost:8082/actuator/health`. Debes ver: `"status":"UP"`.

**Rompe y comprueba · 2 min:** pon `port: 8081` en `conductores-service` mientras `pedidos-service` ya usa ese puerto y arráncalo. Verás `Port 8081 was already in use`; devuelve `8082` para que ambos convivan.

**Si no ves eso:** si el error sigue con el puerto 8082, otra cosa ya lo usa (por ejemplo, una copia vieja del servicio en otra terminal): ciérrala con Ctrl+C. Si el error no aparece en el paso 1, `pedidos-service` no estaba corriendo.


## Autoevaluación del capítulo

```practica
id: ms0-que
pregunta: ¿Qué caracteriza a un microservicio?
opciones:
- Un servicio enorme que lo hace todo
- [x] Un servicio pequeño, dueño de un dominio, que se despliega de forma independiente
- Una base de datos
- Un archivo de configuración
pista: Independencia de despliegue y un dominio acotado.
paso: Un microservicio cubre una capacidad de negocio.
paso: Se despliega y escala por separado de los demás.
```

```practica
id: ms0-costo
pregunta: ¿Cuál es un COSTO real de los microservicios frente a un monolito?
opciones:
- No tienen ninguno
- [x] La complejidad distribuida: red, latencia, fallos parciales y operación
- Que son más lentos de escribir siempre
- Que no escalan
pista: La red introduce problemas que el monolito no tiene.
paso: En un monolito las llamadas son en memoria y fiables.
paso: Entre servicios hay red: latencia, fallos y más operación.
```
