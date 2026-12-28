# Módulo 15: Spring for GraphQL

**Objetivo:** escribir el esquema GraphQL de los pedidos, responder consultas con `@QueryMapping`, resolver campos con `@SchemaMapping`, crear pedidos con `@MutationMapping`, evitar el problema N+1 con `@BatchMapping` y reconocer el error de pedir un campo que no está en el esquema.

**Punto de partida:** este capítulo empieza un proyecto nuevo desde cero (tema 1), así que no necesitas los capítulos anteriores. Solo necesitas JDK 25 (capítulo 0, tema 1).

**Para practicar:** un proyecto nuevo `reparto-api` (mismo nombre y paquete `co.reparto.api`) generado como dice el tema 1; guarda el del capítulo 12 en otra carpeta. Deja la aplicación corriendo (`./gradlew bootRun`) y ejecuta los `curl` en otra terminal; después de cambiar un archivo, reiníciala. Los pedidos viven en memoria: al reiniciar vuelven a ser los tres del principio.

**Vienes de:** [Módulo 14: Spring WebFlux](/curso/spring-boot/14).

**Sigues con:** [Módulo 16: WebSockets bidireccionales con STOMP](/curso/spring-boot/16).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 5 min

#### Explicación

Con REST, cada URL devuelve una forma fija: `/pedidos/1` trae todos los campos, los necesites o no, y para ver el conductor haces otra petición. **GraphQL** es otra forma de hacer APIs: un solo endpoint, `/graphql`, y el cliente escribe una consulta con exactamente los campos que quiere, incluso de objetos relacionados. En este capítulo los pedidos y sus conductores se publican con **Spring for GraphQL**.

```mermaid
flowchart LR
    app["app del cliente"] -->|"POST /graphql<br/>{ pedidos { cliente conductor { nombre } } }"| gql["/graphql<br/>(nuevo)"]
    gql --> esquema["schema.graphqls<br/>(nuevo)"]
    esquema --> ctrl["PedidoGraphqlController<br/>@QueryMapping @BatchMapping (nuevo)"]
    ctrl --> pedidos["PedidoRepositorio"]
    ctrl --> conductores["ConductorRepositorio"]
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class gql,esquema,ctrl nuevo
```

#### Ejemplos

```animacion
sb15-donde-estamos
```

**Ejemplo 1 · Generar el proyecto con GraphQL**

Las dependencias son `graphql` (Spring for GraphQL) y `web` (Spring Web MVC, que recibe las peticiones HTTP).

```salida
$ curl -s https://start.spring.io/starter.zip -d type=gradle-project-kotlin -d language=java -d bootVersion=4.2.0 -d groupId=co.reparto -d artifactId=reparto-api -d name=reparto-api -d packageName=co.reparto.api -d javaVersion=25 -d dependencies=graphql,web -o reparto-api.zip && unzip -q reparto-api.zip -d reparto-api && cd reparto-api && find . -type f -not -path "./gradle/*" | sort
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

`build.gradle.kts`

```kotlin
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
	// Motor GraphQL y endpoint /graphql sobre Spring
	implementation("org.springframework.boot:spring-boot-starter-graphql")
	// Transporte HTTP Servlet necesario para exponer POST /graphql
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	// Habilita GraphQlTester para probar consultas sin levantar HTTP
	testImplementation("org.springframework.boot:spring-boot-starter-graphql-test")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.withType<Test> {
	useJUnitPlatform()
}
```

Además de los archivos, el `.zip` trae la carpeta vacía `src/main/resources/graphql`: ahí va el esquema.

**Ejemplo 2 · Sin esquema no hay /graphql**

Arranca el proyecto sin cambiar nada y, en otra terminal, haz una consulta:

```salida
$ curl -s -i localhost:8080/graphql -H 'Content-Type: application/json' -d '{"query": "{ pedidos { id } }"}'
HTTP/1.1 404 
Content-Type: application/json
Transfer-Encoding: chunked
Date: Wed, 09 Dec 2026 04:08:53 GMT

{"timestamp":"2026-12-09T04:08:52.918Z","status":404,"error":"Not Found","path":"/graphql"}
```

Tomcat arrancó, pero `/graphql` responde 404: Spring for GraphQL solo publica el endpoint cuando encuentra un esquema. Eso es lo primero que escribes.

#### Comprueba que funciona

1. Guarda el proyecto del capítulo 12 en otra carpeta, genera el nuevo con el `curl` del Ejemplo 1 y lista sus archivos. Debes ver: `./build.gradle.kts` y `./src/main/java/co/reparto/api/RepartoApiApplication.java`.
2. Arranca con `./gradlew bootRun` y, en otra terminal, manda la consulta `{ pedidos { id } }` del Ejemplo 2. Debes ver: `HTTP/1.1 404` y `"path":"/graphql"`: sin esquema no hay endpoint.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** responde algo distinto de `404` en `/graphql` → estás en otro proyecto; revisa con `pwd` que estés en la carpeta nueva. La aplicación no arranca por el puerto → el proyecto viejo sigue corriendo; detenlo con `Ctrl+C`.

### Tema 2: El esquema GraphQL (schema.graphqls) · Fundamentos · 15 min

#### Explicación

**Qué es:** la carta del restaurante: dice qué platos existen y qué trae cada uno, y nadie puede pedir algo que no esté ahí. El **esquema** (schema) es un archivo `.graphqls` que declara los **tipos** (como `Pedido`), sus campos y las operaciones de entrada: `type Query` para leer y `type Mutation` para cambiar datos.

**Para qué sirve:** es el contrato entre Reparto y las aplicaciones que lo usan. Con `!` dices que un campo nunca es nulo; con `[Pedido!]!`, una lista. Spring compara el esquema con tu código al arrancar y avisa qué campos no tienen quién los responda.

**Cómo se hace:** creas `src/main/resources/graphql/schema.graphqls` con `type Query` y los tipos, arrancas la aplicación y lees en el log el reporte **GraphQL schema inspection**.

#### Ejemplos

```animacion
sb15-esquema
```

**Ejemplo 1 · El primer esquema**

`src/main/resources/graphql/schema.graphqls`

```graphql
type Query {
    pedidos: [Pedido!]!
}

type Pedido {
    id: ID!
    cliente: String!
    direccion: String!
}
```

```salida
$ ./gradlew bootRun
2026-12-08T23:05:19.573-05:00  INFO 13245 --- [reparto-api] [           main] efaultSchemaResourceGraphQlSourceBuilder : Loaded 1 resource(s) in the GraphQL schema.
2026-12-08T23:05:20.003-05:00  INFO 13245 --- [reparto-api] [           main] o.s.b.g.a.GraphQlAutoConfiguration       : GraphQL schema inspection:
	Unmapped fields: {Query=[pedidos]}
	Unmapped registrations: {}
	Unmapped arguments: {}
2026-12-08T23:05:20.204-05:00  INFO 13245 --- [reparto-api] [           main] s.b.g.a.s.GraphQlWebMvcAutoConfiguration : GraphQL endpoint HTTP [POST] /graphql
```

El esquema se cargó y apareció el endpoint `POST /graphql`. Pero el reporte avisa: `Unmapped fields: {Query=[pedidos]}`, nadie responde el campo `pedidos`.

**Ejemplo 2 · La consulta sin quién la responda**

```salida
$ curl -s localhost:8080/graphql -H 'Content-Type: application/json' -d '{"query":"{ pedidos { id cliente } }"}'
{"errors":[{"message":"The field at path '/pedidos' was declared as a non null type, but the code involved in retrieving data has wrongly returned a null value.  The graphql specification requires that the parent field be set to null, or if that is non nullable that it bubble up null to its parent and so on. The non-nullable type is '[Pedido!]' within parent type 'Query'","path":["pedidos"],"extensions":{"classification":"NullValueInNonNullableField"}}],"data":null}
```

La consulta es válida (el campo existe en el esquema), pero como nadie lo resolvió llegó `null`, y el esquema dice `[Pedido!]!`: nunca nulo. GraphQL responde con `errors` y `"data": null`. En el tema 3 escribes quién lo responde.

#### Comprueba que funciona

1. Manda la consulta `{ pedidos { id cliente } }`. Debes ver: `{"errors":[{"message":"The field at path '/pedidos' was declared as a non null type` …: el campo existe, pero nadie lo responde todavía.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El esquema GraphQL (schema.graphqls)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** sigue el `404` → el archivo no está en `src/main/resources/graphql` o su extensión no es `.graphqls` (con `s` al final). El log no muestra el reporte → no reiniciaste después de crear el esquema.

### Tema 3: @QueryMapping · Fundamentos · 15 min

#### Explicación

**Qué es:** el cocinero encargado de un plato de la carta. **@QueryMapping** marca un método de un `@Controller` como el que responde el campo de `Query` con el mismo nombre. **@Argument** le pasa los argumentos de la consulta, como el `id`.

**Para qué sirve:** cada campo de `Query` en Reparto (`pedidos`, `pedido(id)`) necesita un método que traiga los datos. Lo demás lo hace Spring: lee la consulta, llama al método y devuelve solo los campos que el cliente pidió.

**Cómo se hace:** escribes un `@Controller` (no `@RestController`) con un método por campo de `Query`, con el mismo nombre. Si el campo tiene argumentos, los recibes con `@Argument`.

#### Ejemplos

```animacion
sb15-query-mapping
```

**Ejemplo 1 · Listar pedidos**

Los pedidos viven en memoria. `conductorId` se usa en el tema 4.

`src/main/java/co/reparto/api/pedido/Pedido.java`

```java
package co.reparto.api.pedido;

public record Pedido(Long id, String cliente, String direccion, Long conductorId) {
}
```

`src/main/java/co/reparto/api/pedido/PedidoRepositorio.java`

```java
package co.reparto.api.pedido;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentSkipListMap;
import org.springframework.stereotype.Component;

/** Pedidos en memoria, para practicar GraphQL sin base de datos. */
@Component
public class PedidoRepositorio {

    private final Map<Long, Pedido> pedidos = new ConcurrentSkipListMap<>(Map.of(
            1L, new Pedido(1L, "Ana Gómez", "Calle 80 # 15-20", 10L),
            2L, new Pedido(2L, "Luis Peña", "Carrera 7 # 72-10", 20L),
            3L, new Pedido(3L, "Marta Ríos", "Avenida 68 # 22-31", 10L)));

    public List<Pedido> todos() {
        return new ArrayList<>(pedidos.values());
    }

    public Optional<Pedido> buscar(Long id) {
        return Optional.ofNullable(pedidos.get(id));
    }

    public Pedido guardar(String cliente, String direccion) {
        long id = pedidos.size() + 1L;
        Pedido nuevo = new Pedido(id, cliente, direccion, null);
        pedidos.put(id, nuevo);
        return nuevo;
    }
}
```

`src/main/java/co/reparto/api/pedido/PedidoGraphqlController.java`

```java
package co.reparto.api.pedido;

import java.util.List;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.stereotype.Controller;

// GraphQL usa @Controller en lugar de @RestController para sus resolvers
@Controller
class PedidoGraphqlController {

    private final PedidoRepositorio repositorio;

    PedidoGraphqlController(PedidoRepositorio repositorio) {
        this.repositorio = repositorio;
    }

    // Enlaza el método pedidos() con el campo Query.pedidos del esquema
    @QueryMapping
    List<Pedido> pedidos() {
        return repositorio.todos();
    }
}
```

```salida
$ curl -s localhost:8080/graphql -H 'Content-Type: application/json' -d '{"query": "{ pedidos { id cliente } }"}'
{"data":{"pedidos":[{"id":"1","cliente":"Ana Gómez"},{"id":"2","cliente":"Luis Peña"},{"id":"3","cliente":"Marta Ríos"}]}}
$ curl -s localhost:8080/graphql -H 'Content-Type: application/json' -d '{"query": "{ pedidos { cliente direccion } }"}'
{"data":{"pedidos":[{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20"},{"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10"},{"cliente":"Marta Ríos","direccion":"Avenida 68 # 22-31"}]}}
```

Dos consultas al mismo método, dos respuestas distintas: cada una trae solo los campos que pidió. El `id` sale como texto (`"1"`) porque el tipo `ID` de GraphQL se escribe como cadena.

**Ejemplo 2 · Un pedido por id con @Argument**

Agrega al esquema `pedido(id: ID!): Pedido` (sin `!`: puede no existir) y su método:

`src/main/resources/graphql/schema.graphqls` <!-- sb15-253 -->

```graphql
type Query {
    pedidos: [Pedido!]!
    pedido(id: ID!): Pedido
}

type Pedido {
    id: ID!
    cliente: String!
    direccion: String!
}
```

`src/main/java/co/reparto/api/pedido/PedidoGraphqlController.java` <!-- sb15-268 -->

```java
package co.reparto.api.pedido;

import java.util.List;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.stereotype.Controller;

@Controller
class PedidoGraphqlController {

    private final PedidoRepositorio repositorio;

    PedidoGraphqlController(PedidoRepositorio repositorio) {
        this.repositorio = repositorio;
    }

    // Resuelve la lista raíz definida en Query.pedidos
    @QueryMapping
    List<Pedido> pedidos() {
        return repositorio.todos();
    }

    @QueryMapping
    Pedido pedido(@Argument Long id) {
        // Válido retornar null porque Query.pedido es anulable en el esquema
        return repositorio.buscar(id).orElse(null);
    }
}
```

```salida
$ curl -s localhost:8080/graphql -H 'Content-Type: application/json' -d '{"query": "{ pedido(id: 2) { id cliente direccion } }"}'
{"data":{"pedido":{"id":"2","cliente":"Luis Peña","direccion":"Carrera 7 # 72-10"}}}
$ curl -s localhost:8080/graphql -H 'Content-Type: application/json' -d '{"query": "{ pedido(id: 9) { id cliente } }"}'
{"data":{"pedido":null}}
```

Spring convierte el `ID` `2` en el `Long` del parámetro. El pedido 9 no existe y la respuesta es `null`, sin error, porque el campo `pedido` permite nulos.

#### Comprueba que funciona

1. Guarda `Pedido`, `PedidoRepositorio` y `PedidoGraphqlController`, reinicia y manda `{ pedidos { id cliente } }`. Debes ver: `{"data":{"pedidos":[{"id":"1","cliente":"Ana Gómez"},…]}}`.
2. Manda `{ pedidos { cliente direccion } }`. Debes ver: los mismos pedidos, ahora con `"direccion"` y sin `"id"`: cada consulta trae solo lo que pide.
3. Agrega `pedido(id: ID!): Pedido` y su método, reinicia y manda `{ pedido(id: 9) { id cliente } }`. Debes ver: `{"data":{"pedido":null}}`. Con `id: 2`, `"cliente":"Luis Peña"`.
4. **Rompe y comprueba · 2 min:** en `schema.graphqls`, cambia `pedido(id: ID!): Pedido` por `pedido(id: ID!): Pedido!`, reinicia y consulta `{ pedido(id: 9) { id cliente } }`; en vez de `{"data":{"pedido":null}}`, GraphQL devuelve `errors` con `NullValueInNonNullableField` y `"data":null` porque el contrato prohibió valores nulos. Quita el `!` final y reinicia.

**Si no ves eso:** sigue el error de `non null type` → la clase tiene `@RestController` en vez de `@Controller`, o el método no se llama igual que el campo (`pedidos`). El reporte de inspección sigue listando `pedido` como campo sin mapear → el método no tiene `@QueryMapping` o el parámetro no tiene `@Argument`.

### Tema 4: @SchemaMapping · Aplicación · 15 min

#### Explicación

**Qué es:** en la carta, el plato trae un acompañante que prepara otra estación de la cocina. **@SchemaMapping** marca el método que resuelve un campo de un tipo (no de `Query`), por ejemplo el `conductor` de un `Pedido`. Recibe el objeto padre y devuelve el valor del campo.

**Para qué sirve:** el pedido de Reparto solo guarda `conductorId`, pero el cliente quiere ver el nombre y la placa del conductor. Con `@SchemaMapping` ese dato se busca solo cuando la consulta lo pide; si no lo pide, no se consulta nada.

**Cómo se hace:** agregas el tipo `Conductor` y el campo `conductor` al esquema, y en el controlador un método `@SchemaMapping(typeName = "Pedido")` con el mismo nombre del campo, que recibe el `Pedido`.

#### Ejemplos

```animacion
sb15-schema-mapping
```

**Ejemplo 1 · El conductor de cada pedido**

El repositorio de conductores escribe en el log cada búsqueda, como si fuera una consulta a la base de datos.

`src/main/java/co/reparto/api/conductor/Conductor.java`

```java
package co.reparto.api.conductor;

public record Conductor(Long id, String nombre, String placa) {
}
```

`src/main/java/co/reparto/api/conductor/ConductorRepositorio.java`

```java
package co.reparto.api.conductor;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/** Conductores en memoria. Cada búsqueda queda en el log, como si fuera una consulta a la base. */
@Component
public class ConductorRepositorio {

    private static final Logger log = LoggerFactory.getLogger(ConductorRepositorio.class);

    private final Map<Long, Conductor> conductores = Map.of(
            10L, new Conductor(10L, "Jorge Díaz", "ABC123"),
            20L, new Conductor(20L, "Lucía Mora", "XYZ789"));

    public Conductor buscar(Long id) {
        log.info("Consulta: conductor {}", id);
        return conductores.get(id);
    }

    public List<Conductor> buscarVarios(Collection<Long> ids) {
        log.info("Consulta: conductores {}", ids);
        return ids.stream().map(conductores::get).toList();
    }
}
```

`src/main/resources/graphql/schema.graphqls` <!-- sb15-370 -->

```graphql
type Query {
    pedidos: [Pedido!]!
    pedido(id: ID!): Pedido
}

type Pedido {
    id: ID!
    cliente: String!
    direccion: String!
    conductor: Conductor
}

type Conductor {
    id: ID!
    nombre: String!
    placa: String!
}
```

`src/main/java/co/reparto/api/pedido/PedidoGraphqlController.java` <!-- sb15-392 -->

```java
package co.reparto.api.pedido;

import co.reparto.api.conductor.Conductor;
import co.reparto.api.conductor.ConductorRepositorio;
import java.util.List;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.graphql.data.method.annotation.SchemaMapping;
import org.springframework.stereotype.Controller;

// Agrupa resolvers de Query y campos anidados de Pedido
@Controller
class PedidoGraphqlController {

    private final PedidoRepositorio repositorio;
    private final ConductorRepositorio conductores;

    PedidoGraphqlController(PedidoRepositorio repositorio, ConductorRepositorio conductores) {
        this.repositorio = repositorio;
        this.conductores = conductores;
    }

    @QueryMapping
    List<Pedido> pedidos() {
        return repositorio.todos();
    }

    // Resuelve pedido por id desde el repositorio
    @QueryMapping
    Pedido pedido(@Argument Long id) {
        return repositorio.buscar(id).orElse(null);
    }

    // Solo se invoca si la consulta pide el subcampo conductor
    @SchemaMapping(typeName = "Pedido")
    Conductor conductor(Pedido pedido) {
        return pedido.conductorId() == null ? null : conductores.buscar(pedido.conductorId());
    }
}
```

```salida
$ curl -s localhost:8080/graphql -H 'Content-Type: application/json' -d '{"query": "{ pedido(id: 1) { cliente conductor { nombre placa } } }"}'
{"data":{"pedido":{"cliente":"Ana Gómez","conductor":{"nombre":"Jorge Díaz","placa":"ABC123"}}}}
```

Y en el log de la aplicación:

```salida
$ ./gradlew bootRun
2026-12-08T23:06:40.423-05:00  INFO 17505 --- [reparto-api] [nio-8080-exec-1] c.r.api.conductor.ConductorRepositorio   : Consulta: conductor 10
```

`Pedido` no tiene un campo `conductor` en Java; lo arma el método `conductor(Pedido pedido)`, que recibió el pedido 1 y buscó el conductor 10.

**Ejemplo 2 · Si no se pide, no se busca**

Con la misma aplicación corriendo, consulta el pedido sin el conductor:

```salida
$ curl -s localhost:8080/graphql -H 'Content-Type: application/json' -d '{"query": "{ pedido(id: 1) { cliente } }"}'
{"data":{"pedido":{"cliente":"Ana Gómez"}}}
```

El log no tiene ninguna línea nueva de `Consulta`: el método `conductor` no se llamó. Cada campo cuesta solo si alguien lo pide.

#### Comprueba que funciona

1. Guarda `Conductor`, `ConductorRepositorio`, el esquema y el método `@SchemaMapping`, reinicia y manda `{ pedido(id: 1) { cliente conductor { nombre placa } } }`. Debes ver: `"conductor":{"nombre":"Jorge Díaz","placa":"ABC123"}` y en el log `Consulta: conductor 10`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «@SchemaMapping», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `conductor` llega en `null` y el reporte de inspección lista `conductor` como campo sin mapear → falta `typeName = "Pedido"` en `@SchemaMapping`, o el método no se llama `conductor`. Falla la validación del campo → no agregaste `conductor: Conductor` al tipo `Pedido` en el esquema.

### Tema 5: @MutationMapping · Aplicación · 15 min

#### Explicación

**Qué es:** el formulario para hacer un pedido nuevo en el restaurante. Una **mutación** (mutation) es una operación que cambia datos; se declara en `type Mutation`. **@MutationMapping** marca el método que la ejecuta. Los datos de entrada se agrupan en un tipo `input`.

**Para qué sirve:** la aplicación de Reparto debe poder crear pedidos por GraphQL, no solo leerlos. Y como la mutación devuelve un `Pedido`, el cliente pide de una vez los campos que quiere del pedido recién creado.

**Cómo se hace:** declaras `type Mutation` y un `input` en el esquema, escribes un record con los mismos campos y un método `@MutationMapping` que lo recibe con `@Argument`. Desde el cliente, los valores pueden ir dentro de la consulta o aparte, en `variables`.

#### Ejemplos

```animacion
sb15-mutation-mapping
```

**Ejemplo 1 · Crear un pedido**

`src/main/resources/graphql/schema.graphqls` <!-- sb15-476 -->

```graphql
type Query {
    pedidos: [Pedido!]!
    pedido(id: ID!): Pedido
}

type Mutation {
    crearPedido(entrada: CrearPedidoEntrada!): Pedido!
}

input CrearPedidoEntrada {
    cliente: String!
    direccion: String!
}

type Pedido {
    id: ID!
    cliente: String!
    direccion: String!
    conductor: Conductor
}

type Conductor {
    id: ID!
    nombre: String!
    placa: String!
}
```

`src/main/java/co/reparto/api/pedido/CrearPedidoEntrada.java`

```java
package co.reparto.api.pedido;

public record CrearPedidoEntrada(String cliente, String direccion) {
}
```

`src/main/java/co/reparto/api/pedido/PedidoGraphqlController.java` <!-- sb15-516 -->

<details>
<summary>Red de seguridad: ver código completo (45 líneas)</summary>

```java
package co.reparto.api.pedido;

import co.reparto.api.conductor.Conductor;
import co.reparto.api.conductor.ConductorRepositorio;
import java.util.List;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.MutationMapping;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.graphql.data.method.annotation.SchemaMapping;
import org.springframework.stereotype.Controller;

// Controlador GraphQL que unifica lecturas, mutaciones y subcampos
@Controller
class PedidoGraphqlController {

    private final PedidoRepositorio repositorio;
    private final ConductorRepositorio conductores;

    PedidoGraphqlController(PedidoRepositorio repositorio, ConductorRepositorio conductores) {
        this.repositorio = repositorio;
        this.conductores = conductores;
    }

    @QueryMapping
    List<Pedido> pedidos() {
        return repositorio.todos();
    }

    @QueryMapping
    Pedido pedido(@Argument Long id) {
        return repositorio.buscar(id).orElse(null);
    }

    // Mapea Mutation.crearPedido y vincula el input CrearPedidoEntrada
    @MutationMapping
    Pedido crearPedido(@Argument CrearPedidoEntrada entrada) {
        return repositorio.guardar(entrada.cliente(), entrada.direccion());
    }

    // Resolución perezosa del conductor solo cuando el cliente lo solicita
    @SchemaMapping(typeName = "Pedido")
    Conductor conductor(Pedido pedido) {
        return pedido.conductorId() == null ? null : conductores.buscar(pedido.conductorId());
    }
}
```

</details>

```salida
$ curl -s localhost:8080/graphql -H 'Content-Type: application/json' -d '{"query": "mutation { crearPedido(entrada: {cliente: \"Pedro Gil\", direccion: \"Calle 26 # 40-11\"}) { id cliente conductor { nombre } } }"}'
{"data":{"crearPedido":{"id":"4","cliente":"Pedro Gil","conductor":null}}}
$ curl -s localhost:8080/graphql -H 'Content-Type: application/json' -d '{"query": "{ pedidos { id cliente } }"}'
{"data":{"pedidos":[{"id":"1","cliente":"Ana Gómez"},{"id":"2","cliente":"Luis Peña"},{"id":"3","cliente":"Marta Ríos"},{"id":"4","cliente":"Pedro Gil"}]}}
```

La mutación devolvió el pedido 4 con los campos pedidos; su `conductor` es `null` porque aún no tiene uno asignado. La consulta siguiente ya lo incluye.

**Ejemplo 2 · Los datos en variables**

Las aplicaciones reales no pegan los valores dentro del texto de la consulta: los mandan aparte, en `variables`, y la consulta declara `$e` con su tipo. Con la misma aplicación corriendo:

```salida
$ curl -s localhost:8080/graphql -H 'Content-Type: application/json' -d '{"query": "mutation($e: CrearPedidoEntrada!) { crearPedido(entrada: $e) { id cliente } }", "variables": {"e": {"cliente": "Sofía Lara", "direccion": "Calle 53 # 9-14"}}}'
{"data":{"crearPedido":{"id":"5","cliente":"Sofía Lara"}}}
```

La consulta queda fija y solo cambian las variables. Así se evitan errores al escapar comillas dentro del texto.

#### Comprueba que funciona

1. Agrega `type Mutation` y el `input` al esquema, guarda `CrearPedidoEntrada` y el método `@MutationMapping`, reinicia y manda la mutación de Pedro Gil. Debes ver: `{"data":{"crearPedido":{"id":"4","cliente":"Pedro Gil","conductor":null}}}`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «@MutationMapping», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** la mutación falla con un error de comillas → en la terminal, las comillas del texto van escapadas (`\"Pedro Gil\"`); cópiala igual o usa la versión con `variables`. `crearPedido` no responde → el nombre del record no coincide con el del `input` del esquema (`CrearPedidoEntrada`) o falta `@Argument` en el parámetro `entrada`.

### Tema 6: @BatchMapping contra el problema N+1 · Integración · 20 min

#### Explicación

**Qué es:** el mesero que va a la cocina una vez por cada plato de la mesa, en vez de llevar la lista completa de una vez. Eso es el **problema N+1**: una consulta trae N pedidos y después se hace una consulta más por cada uno. **@BatchMapping** junta todos los pedidos y resuelve el campo con una sola llamada.

**Para qué sirve:** si la aplicación de Reparto lista 100 pedidos con su conductor, `@SchemaMapping` haría 100 búsquedas de conductores. Con `@BatchMapping` hace una, con todos los ids. Por dentro usa un **DataLoader**, el mecanismo de GraphQL Java para agrupar.

**Cómo se hace:** cambias el `@SchemaMapping` por `@BatchMapping(typeName = "Pedido")`: el método recibe la lista de pedidos y devuelve un `Map<Pedido, Conductor>`. Cuentas las consultas en el log antes y después.

#### Ejemplos

```animacion
sb15-batch-mapping
```

**Ejemplo 1 · Contar las consultas con @SchemaMapping**

Con el controlador del tema 5 (que todavía usa `@SchemaMapping`), reinicia la aplicación para volver a los 3 pedidos iniciales (los que creaste vivían en memoria) y lístalos con su conductor:

```salida
$ curl -s localhost:8080/graphql -H 'Content-Type: application/json' -d '{"query": "{ pedidos { cliente conductor { nombre } } }"}'
{"data":{"pedidos":[{"cliente":"Ana Gómez","conductor":{"nombre":"Jorge Díaz"}},{"cliente":"Luis Peña","conductor":{"nombre":"Lucía Mora"}},{"cliente":"Marta Ríos","conductor":{"nombre":"Jorge Díaz"}}]}}
```

```salida
$ ./gradlew bootRun
2026-12-08T23:07:27.627-05:00  INFO 19576 --- [reparto-api] [nio-8080-exec-1] c.r.api.conductor.ConductorRepositorio   : Consulta: conductor 10
2026-12-08T23:07:27.629-05:00  INFO 19576 --- [reparto-api] [nio-8080-exec-1] c.r.api.conductor.ConductorRepositorio   : Consulta: conductor 20
2026-12-08T23:07:27.629-05:00  INFO 19576 --- [reparto-api] [nio-8080-exec-1] c.r.api.conductor.ConductorRepositorio   : Consulta: conductor 10
```

Tres pedidos, tres consultas, y el conductor 10 se buscó dos veces. Con 100 pedidos serían 100.

**Ejemplo 2 · Una sola consulta con @BatchMapping**

Reemplaza el método `conductor` por la versión por lotes:

`src/main/java/co/reparto/api/pedido/PedidoGraphqlController.java` <!-- sb15-616 -->

<details>
<summary>Red de seguridad: ver código completo (64 líneas)</summary>

```java
package co.reparto.api.pedido;

import co.reparto.api.conductor.Conductor;
import co.reparto.api.conductor.ConductorRepositorio;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.BatchMapping;
import org.springframework.graphql.data.method.annotation.MutationMapping;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.stereotype.Controller;

@Controller
class PedidoGraphqlController {

    private final PedidoRepositorio repositorio;
    private final ConductorRepositorio conductores;

    PedidoGraphqlController(PedidoRepositorio repositorio, ConductorRepositorio conductores) {
        this.repositorio = repositorio;
        this.conductores = conductores;
    }

    @QueryMapping
    List<Pedido> pedidos() {
        return repositorio.todos();
    }

    @QueryMapping
    Pedido pedido(@Argument Long id) {
        return repositorio.buscar(id).orElse(null);
    }

    // Expone la operación de escritura declarada en type Mutation
    @MutationMapping
    Pedido crearPedido(@Argument CrearPedidoEntrada entrada) {
        return repositorio.guardar(entrada.cliente(), entrada.direccion());
    }

    // Agrupa todos los pedidos del nivel para evitar N+1 consultas
    @BatchMapping(typeName = "Pedido")
    Map<Pedido, Conductor> conductor(List<Pedido> pedidos) {
        List<Long> ids = pedidos.stream()
                .map(Pedido::conductorId)
                .filter(Objects::nonNull)
                // Evita pedir repetidamente el mismo conductor en una sola consulta
                .distinct()
                .toList();
        Map<Long, Conductor> porId = new HashMap<>();
        conductores.buscarVarios(ids).forEach(c -> porId.put(c.id(), c));

        Map<Pedido, Conductor> resultado = new LinkedHashMap<>();
        for (Pedido pedido : pedidos) {
            // Omitir pedidos sin conductor para que GraphQL devuelva null limpio
            if (pedido.conductorId() != null) {
                resultado.put(pedido, porId.get(pedido.conductorId()));
            }
        }
        return resultado;
    }
}
```

</details>

```salida
$ curl -s localhost:8080/graphql -H 'Content-Type: application/json' -d '{"query": "{ pedidos { cliente conductor { nombre } } }"}'
{"data":{"pedidos":[{"cliente":"Ana Gómez","conductor":{"nombre":"Jorge Díaz"}},{"cliente":"Luis Peña","conductor":{"nombre":"Lucía Mora"}},{"cliente":"Marta Ríos","conductor":{"nombre":"Jorge Díaz"}}]}}
```

```salida
$ ./gradlew bootRun
2026-12-08T23:07:41.164-05:00  INFO 19723 --- [reparto-api] [nio-8080-exec-1] c.r.api.conductor.ConductorRepositorio   : Consulta: conductores [10, 20]
```

La respuesta es idéntica, pero hubo una sola consulta con los ids sin repetir, `[10, 20]`. El `Map` dice qué conductor le toca a cada pedido; los pedidos sin conductor simplemente no van en el mapa y quedan en `null`.

#### Comprueba que funciona

1. Con el `@SchemaMapping` del tema 5, manda `{ pedidos { cliente conductor { nombre } } }`. Debes ver: en el log, tres líneas: `Consulta: conductor 10`, `Consulta: conductor 20` y `Consulta: conductor 10`.
2. Cámbialo por `@BatchMapping`, reinicia y repite. Debes ver: la misma respuesta, con `"nombre":"Jorge Díaz"` y `"nombre":"Lucía Mora"`, y una sola línea en el log: `Consulta: conductores [10, 20]`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «@BatchMapping contra el problema N+1», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** siguen saliendo tres consultas → quedaron los dos métodos (`@SchemaMapping` y `@BatchMapping`) o no reiniciaste; deja solo el de lotes.

### Tema 7: El error más común: el campo no está en el esquema · Integración · 10 min

#### Explicación

**Qué es:** pedir en el restaurante un plato que no está en la carta: el mesero ni siquiera va a la cocina. Si una consulta pide un campo que el esquema no declara, GraphQL la rechaza antes de ejecutarla con un **error de validación** `FieldUndefined`.

**Para qué sirve reconocerlo:** en Reparto pasa cuando la aplicación móvil pide un campo nuevo (el `telefono` del conductor) que alguien agregó al record de Java pero no al esquema, o al revés. El mensaje dice el campo, el tipo y la posición exacta en la consulta.

**Cómo se hace:** provocas el error pidiendo `telefono`, lo agregas al esquema y lees el reporte de inspección, y lo agregas al record para que el campo tenga quién lo responda.

#### Ejemplos

```animacion
sb15-error-campo
```

**Ejemplo 1 · Pedir el teléfono del conductor**

Con el código del tema 6:

```salida
$ curl -s localhost:8080/graphql -H 'Content-Type: application/json' -d '{"query": "{ pedido(id: 1) { cliente conductor { nombre telefono } } }"}'
{"errors":[{"message":"Validation error (FieldUndefined@[pedido/conductor/telefono]) : Field 'telefono' in type 'Conductor' is undefined","locations":[{"line":1,"column":46}],"extensions":{"classification":"ValidationError"}}]}
```

No hay `data`: la consulta ni se ejecutó. El mensaje dice que el campo `telefono` del tipo `Conductor` no está definido, en la ruta `pedido/conductor/telefono`.

**Ejemplo 2 · Agregarlo solo al esquema**

Agrega `telefono: String!` al tipo `Conductor`:

`src/main/resources/graphql/schema.graphqls` <!-- sb15-724 -->

```graphql
type Query {
    pedidos: [Pedido!]!
    pedido(id: ID!): Pedido
}

type Mutation {
    crearPedido(entrada: CrearPedidoEntrada!): Pedido!
}

input CrearPedidoEntrada {
    cliente: String!
    direccion: String!
}

type Pedido {
    id: ID!
    cliente: String!
    direccion: String!
    conductor: Conductor
}

type Conductor {
    id: ID!
    nombre: String!
    placa: String!
    telefono: String!
}
```

```salida
$ ./gradlew bootRun
2026-12-08T23:08:05.786-05:00  INFO 20453 --- [reparto-api] [           main] o.s.b.g.a.GraphQlAutoConfiguration       : GraphQL schema inspection:
	Unmapped fields: {Conductor=[telefono]}
```

```salida
$ curl -s localhost:8080/graphql -H 'Content-Type: application/json' -d '{"query": "{ pedido(id: 1) { cliente conductor { nombre telefono } } }"}'
{"errors":[{"message":"The field at path '/pedido/conductor/telefono' was declared as a non null type, but the code involved in retrieving data has wrongly returned a null value.  The graphql specification requires that the parent field be set to null, or if that is non nullable that it bubble up null to its parent and so on. The non-nullable type is 'String' within parent type 'Conductor'","path":["pedido","conductor","telefono"],"extensions":{"classification":"NullValueInNonNullableField"}}],"data":{"pedido":{"cliente":"Ana Gómez","conductor":null}}}
```

La consulta ya es válida, pero el reporte de arranque avisa `Unmapped fields: {Conductor=[telefono]}`: el record `Conductor` no tiene ese campo, llega `null` a un campo que no admite nulos y el conductor entero queda en `null`.

**Ejemplo 3 · El arreglo: esquema y record de acuerdo**

`src/main/java/co/reparto/api/conductor/Conductor.java` <!-- sb15-769 -->

```java
package co.reparto.api.conductor;

public record Conductor(Long id, String nombre, String placa, String telefono) {
}
```

`src/main/java/co/reparto/api/conductor/ConductorRepositorio.java` <!-- sb15-778 -->

```java
package co.reparto.api.conductor;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/** Conductores en memoria. Cada búsqueda queda en el log, como si fuera una consulta a la base. */
@Component
public class ConductorRepositorio {

    private static final Logger log = LoggerFactory.getLogger(ConductorRepositorio.class);

    private final Map<Long, Conductor> conductores = Map.of(
            10L, new Conductor(10L, "Jorge Díaz", "ABC123", "3001234567"),
            20L, new Conductor(20L, "Lucía Mora", "XYZ789", "3109876543"));

    public Conductor buscar(Long id) {
        log.info("Consulta: conductor {}", id);
        return conductores.get(id);
    }

    public List<Conductor> buscarVarios(Collection<Long> ids) {
        log.info("Consulta: conductores {}", ids);
        return ids.stream().map(conductores::get).toList();
    }
}
```

```salida
$ ./gradlew bootRun
2026-12-08T23:08:26.682-05:00  INFO 21650 --- [reparto-api] [           main] o.s.b.g.a.GraphQlAutoConfiguration       : GraphQL schema inspection:
	Unmapped fields: {}
```

```salida
$ curl -s localhost:8080/graphql -H 'Content-Type: application/json' -d '{"query": "{ pedido(id: 1) { cliente conductor { nombre telefono } } }"}'
{"data":{"pedido":{"cliente":"Ana Gómez","conductor":{"nombre":"Jorge Díaz","telefono":"3001234567"}}}}
```

El reporte queda vacío y la consulta trae el teléfono. Regla: cada campo del esquema necesita quién lo responda (un campo del record o un método), y lee el reporte **GraphQL schema inspection** cada vez que cambies el esquema.

#### Comprueba que funciona

1. Agrega `telefono: String!` al tipo `Conductor` del esquema y reinicia. Debes ver: en el log, `Unmapped fields: {Conductor=[telefono]}`.
2. Agrega `telefono` al record y al repositorio, reinicia y repite la consulta. Debes ver: `Unmapped fields: {}` en el log y `"conductor":{"nombre":"Jorge Díaz","telefono":"3001234567"}`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El error más común: el campo no está en el esquema», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** sigue el `FieldUndefined` → el campo quedó en otro tipo del esquema (por ejemplo en `Pedido`) o no reiniciaste. Sigue el error de `non null type` → el campo del record se llama distinto del esquema (`telefono`, sin tilde ni mayúsculas), o el repositorio no llena el teléfono.

## Autoevaluación del capítulo

```practica
id: sb15-graphql
pregunta: ¿Qué ventaja clave tiene GraphQL frente a REST para el cliente?
opciones:
- Es más seguro por defecto
- [x] El cliente pide exactamente los campos que necesita, en una sola consulta
- No usa HTTP
- No necesita servidor
pista: Evita traer de más (overfetching) o hacer muchas llamadas.
paso: En REST, un endpoint devuelve una forma fija de datos.
paso: En GraphQL el cliente especifica los campos y los trae en una consulta.
```

```practica
id: sb15-schema
pregunta: En GraphQL, el contrato que define tipos y consultas disponibles se llama...
texto: schema
texto: esquema
pista: Es el "esquema" del API.
paso: El servidor declara qué tipos y operaciones existen.
paso: Ese contrato es el schema de GraphQL.
```
