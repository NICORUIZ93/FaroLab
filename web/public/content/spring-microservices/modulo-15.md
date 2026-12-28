# Módulo 15: Fitness Functions en CI con ArchUnit

**Objetivo:** escribir pruebas que vigilan cómo se conectan las carpetas de `pedidos-service`, arreglar los ciclos que encuentran y hacer que el CI rechace un cambio que los vuelva a crear.

**Vienes de:** [Módulo 14: Decisiones de arquitectura (ADR) y diagramas C4 en Git](/curso/spring-microservices/14).

**Sigues con:** [Módulo 16: FinOps: memoria, pruebas de carga y costo de las trazas](/curso/spring-microservices/16).

## Aprende construyendo

### Tema 1: Dónde estamos · Experto · 15 min

#### Explicación

Las decisiones del capítulo 14 están escritas, pero un documento no impide nada: el compilador acepta que cualquier clase use cualquier otra clase pública. Una **fitness function** es una comprobación automática de una regla de arquitectura. Si la regla se rompe, la prueba falla.

**ArchUnit** es una librería para escribirlas en Java: lee los archivos `.class` ya compilados y revisa quién usa a quién. No arranca Spring, ni bases de datos, ni Kafka.

#### Ejemplos

Estas son las carpetas de `pedidos-service` antes de empezar:

```animacion
ms15-arch-inicio
```

```bash
ls pedidos-service/src/main/java/co/reparto/pedidos
```

```salida
PedidosServiceApplication.java
conductor
error
evento
pedido
saga
seguridad
```

**Nombres que aparecen aquí por primera vez:**

- Ciclo: la carpeta A usa algo de B y B, directa o indirectamente, usa algo de A. No se puede entender ni mover una sin la otra.

#### Comprueba que funciona

1. Ves las seis carpetas de la salida anterior.
2. `./gradlew :pedidos-service:compileJava` termina en `BUILD SUCCESSFUL`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** completa primero el código de los capítulos 10 a 13; las reglas de este capítulo se escriben sobre ese proyecto.

---
### Tema 2: La primera regla: sin ciclos entre carpetas · Experto · 20 min

#### Explicación

Se añaden dos líneas a `build.gradle.kts`: la librería ArchUnit para las pruebas y `exceptionFormat = FULL`, para que la consola muestre el motivo completo del fallo y no solo el nombre de la prueba.

Después se crea una clase de prueba. `@AnalyzeClasses` dice qué paquete leer (sin contar las propias pruebas) y cada campo `@ArchTest` es una regla. `matching("co.reparto.pedidos.(*)..")` convierte cada carpeta en un trozo y exige que no haya ciclos entre ellos.

#### Ejemplos

```animacion
ms15-arch-regla
```

**Archivo — `pedidos-service/build.gradle.kts` (solo cambian las dos líneas comentadas)**

```kotlin
dependencies {
    // ...las dependencias que ya tenías, sin cambios...
    testImplementation("com.tngtech.archunit:archunit-junit5:1.5.1")   // nueva
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.withType<Test> {
    useJUnitPlatform()
    testLogging {
        events("passed", "failed")
        exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL   // nueva
    }
}
```

**Archivo — `pedidos-service/src/test/java/co/reparto/pedidos/ArquitecturaTest.java`**

```java
package co.reparto.pedidos;

import static com.tngtech.archunit.library.dependencies.SlicesRuleDefinition.slices;

import com.tngtech.archunit.core.importer.ImportOption.DoNotIncludeTests;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

@AnalyzeClasses(packages = "co.reparto.pedidos", importOptions = DoNotIncludeTests.class)
class ArquitecturaTest {

    // Cada carpeta es un trozo: ninguno puede terminar dependiendo de sí mismo dando la vuelta
    @ArchTest
    static final ArchRule sinCiclosEntrePaquetes =
            slices().matching("co.reparto.pedidos.(*)..").should().beFreeOfCycles();
}
```

Al ejecutarla falla, y eso es correcto: el proyecto tiene tres ciclos.

```bash
./gradlew :pedidos-service:test --tests co.reparto.pedidos.ArquitecturaTest
```

```salida
ArquitecturaTest > sinCiclosEntrePaquetes FAILED
    java.lang.AssertionError: Architecture Violation [Priority: MEDIUM] - Rule 'slices matching 'co.reparto.pedidos.(*)..' should be free of cycles' was violated (3 times):
    Cycle detected: Slice conductor ->
                    Slice saga ->
                    Slice conductor
      1. Dependencies of Slice conductor
        - Class <co.reparto.pedidos.conductor.ClientesHttpConfig> has annotation member of type <co.reparto.pedidos.saga.PagosClient> in (ClientesHttpConfig.java:0)
      2. Dependencies of Slice saga
        - Constructor <...saga.LiberarAlEntregar.<init>(...conductor.ConductoresClient)> ...
    Cycle detected: Slice conductor ->
                    Slice saga ->
                    Slice pedido ->
                    Slice conductor
    ...
    Cycle detected: Slice pedido ->
                    Slice saga ->
                    Slice pedido
      1. Dependencies of Slice pedido
        - Constructor <...pedido.PedidoController.<init>(...pedido.PedidoService, ...saga.PedidoSagaOrquestador)> ...
    ...
1 test completed, 1 failed
BUILD FAILED in 6s
```

#### Comprueba que funciona

1. Ves `was violated (3 times)`. Si tu código difiere en algo, el número puede cambiar.
2. La prueba corre sin `docker compose up`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «La primera regla: sin ciclos entre carpetas», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** con `cannot find symbol` en la prueba, revisa la línea de la dependencia; con `failed to check any classes`, ve al Tema 6.

---
### Tema 3: Leer el fallo y romper los ciclos · Experto · 25 min

#### Explicación

Cada bloque `Cycle detected` es un camino que vuelve al principio, y debajo aparece la clase exacta que crea cada flecha. No hay que arreglar todo: basta con cortar una flecha de cada camino.

Dos clases están en la carpeta equivocada. `PagosClient` vive en `saga`, pero la configuración de `conductor` la necesita. `PedidoController` vive en `pedido`, pero llama a la saga. Al moverlas a `pago` y `web` desaparecen los tres ciclos sin cambiar lo que hace el programa.

#### Ejemplos

```animacion
ms15-arch-ciclos
```

```mermaid
flowchart LR
  subgraph antes["Antes: tres caminos vuelven al punto de partida"]
    direction LR
    c1[conductor] -->|PagosClient| s1[saga]
    s1 -->|reserva y libera| c1
    s1 -->|Pedido| p1[pedido]
    p1 -->|PedidoController| s1
    p1 -->|consulta nombres| c1
  end
```

Guarda este script como `mover.sh` en la raíz del proyecto y ejecútalo una sola vez con `bash mover.sh`. Funciona igual en Linux y en Mac:

```bash
cd pedidos-service/src
J=main/java/co/reparto/pedidos
mkdir $J/pago $J/web
mv $J/saga/PagosClient.java $J/pago/
mv $J/pedido/PedidoController.java $J/web/
# La línea package tiene que coincidir con la carpeta
sed -i.bak 's/pedidos\.saga;/pedidos.pago;/' $J/pago/PagosClient.java
sed -i.bak 's/^package co\.reparto\.pedidos\.pedido;/package co.reparto.pedidos.web;\
\
import co.reparto.pedidos.pedido.CrearPedidoRequest;\
import co.reparto.pedidos.pedido.PedidoRespuesta;\
import co.reparto.pedidos.pedido.PedidoService;/' $J/web/PedidoController.java
# Quien usaba las dos clases tiene que importarlas de su carpeta nueva
sed -i.bak 's/pedidos\.saga\.PagosClient;/pedidos.pago.PagosClient;/' $J/conductor/ClientesHttpConfig.java
sed -i.bak 's/^package co\.reparto\.pedidos\.saga;/&\
\
import co.reparto.pedidos.pago.PagosClient;/' $J/saga/PedidoSagaOrquestador.java
sed -i.bak 's/pedidos\.pedido\.PedidoController;/pedidos.web.PedidoController;/' test/java/co/reparto/pedidos/seguridad/PedidosSecurityTest.java
find . -name '*.bak' -delete
cd ../..
```

Vuelve a ejecutar la prueba:

```bash
./gradlew :pedidos-service:test --tests co.reparto.pedidos.ArquitecturaTest
```

```salida
ArquitecturaTest > sinCiclosEntrePaquetes PASSED

BUILD SUCCESSFUL in 5s
```

Así quedan las flechas. Ninguna permite volver a la carpeta de salida:

```mermaid
flowchart LR
  web[web] --> saga[saga]
  web --> pedido[pedido]
  saga --> pedido
  saga --> conductor[conductor]
  saga --> pago[pago]
  pedido --> conductor
  conductor --> pago
```

Desde aquí, `PedidoController` está en `web/` y `PagosClient` en `pago/`. En los capítulos anteriores los verás en sus carpetas antiguas; la clase es la misma.

#### Comprueba que funciona

1. La prueba pasa.
2. `./gradlew :pedidos-service:test` pasa completa. Antes levanta las bases: `docker compose up -d --wait postgres-pedidos postgres-conductores postgres-pagos kafka redis`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Leer el fallo y romper los ciclos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** un `cannot find symbol` indica qué archivo sigue importando la carpeta antigua. Cambia ese `import`. El script es de un solo uso: para repetirlo, recupera antes los archivos con Git.

---
### Tema 4: Dos reglas más y una infracción provocada · Experto · 20 min

#### Explicación

Ahora que no hay ciclos, se fijan dos acuerdos. Un controlador no toca repositorios: pide las cosas a un servicio, donde viven las transacciones y las comprobaciones. Y nada de dentro depende de `web`, porque es la puerta de entrada y puede cambiar sin afectar al resto.

Una regla que nunca has visto fallar no demuestra nada. Por eso se rompe una a propósito: un campo sin usar en el controlador basta.

#### Ejemplos

**Archivo — `ArquitecturaTest.java` completo**

```java
package co.reparto.pedidos;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.library.dependencies.SlicesRuleDefinition.slices;

import com.tngtech.archunit.core.importer.ImportOption.DoNotIncludeTests;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;
import org.springframework.data.repository.Repository;
import org.springframework.web.bind.annotation.RestController;

@AnalyzeClasses(packages = "co.reparto.pedidos", importOptions = DoNotIncludeTests.class)
class ArquitecturaTest {

    // Cada carpeta es un trozo: ninguno puede terminar dependiendo de sí mismo dando la vuelta
    @ArchTest
    static final ArchRule sinCiclosEntrePaquetes =
            slices().matching("co.reparto.pedidos.(*)..").should().beFreeOfCycles();

    // Un controlador habla con servicios; la base de datos no es asunto suyo
    @ArchTest
    static final ArchRule controladoresSinRepositorios =
            noClasses().that().areAnnotatedWith(RestController.class)
                    .should().dependOnClassesThat().areAssignableTo(Repository.class);

    // La capa web es la puerta de entrada: nada de dentro puede depender de ella
    @ArchTest
    static final ArchRule nadieDependeDeWeb =
            noClasses().that().resideOutsideOfPackage("co.reparto.pedidos.web..")
                    .should().dependOnClassesThat().resideInAPackage("co.reparto.pedidos.web..");
}
```

```animacion
ms15-arch-reglas
```

```bash
./gradlew :pedidos-service:test --tests co.reparto.pedidos.ArquitecturaTest
```

```salida
ArquitecturaTest > sinCiclosEntrePaquetes PASSED
ArquitecturaTest > controladoresSinRepositorios PASSED
ArquitecturaTest > nadieDependeDeWeb PASSED

BUILD SUCCESSFUL in 4s
```

Abre `web/PedidoController.java` y añade este campo debajo del campo `saga`:

```java
private co.reparto.pedidos.pedido.PedidoRepository atajo;
```

Java compila, pero la prueba señala el campo exacto:

```bash
./gradlew :pedidos-service:test --tests co.reparto.pedidos.ArquitecturaTest
```

```salida
ArquitecturaTest > sinCiclosEntrePaquetes PASSED
ArquitecturaTest > controladoresSinRepositorios FAILED
    java.lang.AssertionError: Architecture Violation [Priority: MEDIUM] - Rule 'no classes that are annotated with @RestController should depend on classes that are assignable to org.springframework.data.repository.Repository' was violated (1 times):
    Field <co.reparto.pedidos.web.PedidoController.atajo> has type <co.reparto.pedidos.pedido.PedidoRepository> in (PedidoController.java:0)
ArquitecturaTest > nadieDependeDeWeb PASSED

BUILD FAILED in 4s
```

#### Comprueba que funciona

1. Con el campo `atajo` falla solo `controladoresSinRepositorios`.
2. Al borrar el campo vuelven las tres a `PASSED`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dos reglas más y una infracción provocada», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** comprueba que el controlador conserve `@RestController`: la regla busca esa anotación.

---
### Tema 5: Que lo exija el CI · Experto · 15 min

#### Explicación

En tu equipo la prueba solo protege si alguien se acuerda de ejecutarla. En GitHub Actions se ejecuta sola en cada push y en cada pull request. Como no necesita servicios, el trabajo solo instala Java 25 y lanza las pruebas de arquitectura.

Gradle termina con código distinto de cero cuando una regla falla, y con eso GitHub marca el cambio en rojo. Para impedir la fusión hay que marcar esa comprobación como obligatoria en la protección de la rama.

#### Ejemplos

```animacion
ms15-arch-ci
```

**Archivo — `.github/workflows/arquitectura.yml`**

```yaml
name: arquitectura
on: [push, pull_request]

jobs:
  arquitectura:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-java@v6
        with:
          distribution: temurin
          java-version: '25'
          cache: gradle
      # Sin bases de datos ni Kafka: estas pruebas solo leen clases compiladas
      - run: ./gradlew :pedidos-service:test --tests co.reparto.pedidos.ArquitecturaTest
```

Puedes ensayar en tu equipo lo que verá el CI. Con el campo `atajo` puesto:

```bash
./gradlew :pedidos-service:test --tests co.reparto.pedidos.ArquitecturaTest > /dev/null 2>&1; echo "código $?"
```

```salida
código 1
```

#### Comprueba que funciona

1. Con las reglas en verde, el mismo comando imprime `código 0`.
2. Tras subir el archivo, la pestaña Actions del repositorio muestra el trabajo `arquitectura`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Que lo exija el CI», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el trabajo dice `Permission denied` al ejecutar `gradlew`, ejecuta `git update-index --chmod=+x gradlew` y sube el cambio.

---
### Tema 6: El error más común: una regla que no revisa nada · Experto · 15 min

#### Explicación

El mensaje `failed to check any classes` significa que ArchUnit no encontró clases, así que no comprobó nada. ArchUnit lo marca como fallo para que no creas que estás protegido.

Hay dos causas habituales. La primera es un paquete mal escrito en `@AnalyzeClasses`. La segunda es una versión de ArchUnit que no sabe leer tu Java: con Java 25, la 1.4.0 no puede leer los `.class` (versión 69) y los descarta todos; la 1.4.1 y la 1.5.1 sí los leen.

#### Ejemplos

```animacion
ms15-arch-error
```

Provócalo escribiendo `co.reparto.pedido`, sin la `s`, en `@AnalyzeClasses`:

```bash
./gradlew :pedidos-service:test --tests co.reparto.pedidos.ArquitecturaTest
```

```salida
ArquitecturaTest > sinCiclosEntrePaquetes FAILED
    java.lang.AssertionError: Rule 'slices matching 'co.reparto.pedidos.(*)..' should be free of cycles' failed to check any classes. This means either that no classes have been passed to the rule at all, or that no classes passed to the rule matched the `that()` clause. ...
ArquitecturaTest > controladoresSinRepositorios FAILED
ArquitecturaTest > nadieDependeDeWeb FAILED

BUILD FAILED in 3s
```

Con el paquete bien escrito y `archunit-junit5:1.4.0`, el mensaje es el mismo. La causa real aparece en el informe de la prueba:

```bash
grep -rhoE 'Unsupported class file major version [0-9]+' pedidos-service/build/test-results/test/ | sort -u
```

```salida
Unsupported class file major version 69
```

#### Comprueba que funciona

1. Puedes provocar el fallo y volver a verde restaurando el paquete y la versión `1.5.1`.

**Si no ves eso:** revisa que `packages` coincida con la línea `package` de tu clase principal.

---
**Rompe y comprueba (2 min):**

1. **Predice:** si `PedidoService` declara un campo de tipo `co.reparto.pedidos.web.PedidoController`, ¿qué reglas fallarán?
2. **Comprueba:** fallan dos, `nadieDependeDeWeb` y `sinCiclosEntrePaquetes`, porque `web` ya usa `pedido`. Borra el campo.

**Para ir más allá:** [guía oficial de ArchUnit](https://www.archunit.org/userguide/html/000_Index.html).

## Autoevaluación del capítulo


```practica
id: ms15-fitness
pregunta: Una "fitness function" en CI (con ArchUnit) es...
opciones:
- Una prueba de rendimiento
- [x] Una prueba automática que verifica que la arquitectura cumple sus reglas (p. ej. dependencias permitidas)
- Un test de UI
- Un script de despliegue
pista: Mide que el diseño siga "en forma".
paso: Las reglas de arquitectura se violan con el tiempo si nadie las vigila.
paso: Una fitness function las comprueba en CI y falla si se rompen.
```

```practica
id: ms15-archunit
pregunta: ¿Qué podría verificar una regla de ArchUnit en microservicios?
opciones:
- Que la base de datos sea rápida
- [x] Que un controlador no use un repositorio directamente
- Que el JSON sea válido
- Que el servidor esté encendido
pista: Reglas sobre qué paquete puede depender de cuál.
paso: ArchUnit inspecciona las dependencias entre paquetes.
paso: Puede prohibir que la capa web llegue directo a la base de datos.
```
