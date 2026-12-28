# Módulo 11: Casos de uso y puertos paso a paso

**Objetivo:** construir alrededor del dominio la capa de aplicación de Reparto: el comando `CrearPedidoCommand`, el puerto de entrada `CrearPedidoUseCase` con su servicio `PedidoService`, los puertos de salida `PedidoRepository` y `Notificador` con adaptadores sencillos, y la primera prueba con JUnit, en un proyecto Gradle sin Spring.

**Vienes de:** [Módulo 10: El dominio paso a paso](/curso/clean-code/10).

**Sigues con:** [Módulo 12: Llevarlo a Spring Boot](/curso/clean-code/12).

**Punto de partida:** si vienes del capítulo 10, sigue con tu carpeta. Si empiezas aquí, descarga [`clean-code-dominio-cap10.zip`](/starters/clean-code-dominio-cap10.zip) (la carpeta `dominio` tal como queda al final del capítulo 10, compilada y comprobada) y descomprímela con `unzip clean-code-dominio-cap10.zip -d ~`. Necesitas JDK 25 (capítulo 0).

**Para practicar:** crea el proyecto `reparto-nucleo` del tema 1 y, en cada ejemplo, escribe o reemplaza los archivos que aparecen con su ruta completa. Ejecuta los comandos desde la carpeta `reparto-nucleo` (en Windows, `gradlew` en vez de `./gradlew`). Al final tendrás el código que el capítulo 12 lleva a Spring Boot.

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 10 min

#### Explicación

En el capítulo 10 escribiste el centro del hexágono: el dominio. Ahora construyes la capa que lo rodea, la **aplicación**: el comando con los datos de entrada, el puerto de entrada con su servicio, los dos puertos de salida con adaptadores sencillos y la primera prueba. Todo en un proyecto Gradle de un módulo, todavía sin Spring. Las piezas resaltadas son las nuevas.

```mermaid
flowchart LR
    consola["RepartoConsola<br/>adaptador de entrada"] --> uc(["CrearPedidoUseCase<br/>puerto de entrada"])
    uc --> servicio["PedidoService"]
    servicio --> dominio["Pedido, Dinero, Direccion…<br/>dominio (capítulo 10)"]
    servicio --> repo(["PedidoRepository<br/>puerto de salida"])
    servicio --> notif(["Notificador<br/>puerto de salida"])
    mem["PedidoRepositoryEnMemoria"] -.-> repo
    cons["NotificadorEnConsola"] -.-> notif
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class consola,uc,servicio,repo,notif,mem,cons nuevo
```

#### Ejemplos

```animacion
cc11-donde-estamos
```

**Ejemplo 1 · El proyecto Gradle con el dominio adentro**

Crea la carpeta `reparto-nucleo` con `settings.gradle`, `build.gradle` y el wrapper de Gradle (copia `gradlew`, `gradlew.bat` y la carpeta `gradle/` del proyecto del capítulo 6, o ejecuta `gradle wrapper` si tienes Gradle instalado). Luego copia los siete archivos del dominio del capítulo 10 a `src/main/java/co/reparto/pedidos/domain/`, sin cambiarles nada.

`settings.gradle`

```groovy
// Nombre del proyecto Gradle: agrupa el núcleo hexagonal sin frameworks externos
rootProject.name = 'reparto-nucleo'
```

`build.gradle`

```groovy
// Solo plugin java: el dominio no necesita librerías ni frameworks para compilar
plugins {
    id 'java'
}

group = 'co.reparto'
version = '0.0.1-SNAPSHOT'

java {
    // Fija Java 25 para garantizar el mismo compilador en cualquier máquina
    toolchain {
        languageVersion = JavaLanguageVersion.of(25)
    }
}

repositories {
    mavenCentral()
}
```

```salida
$ ./gradlew build
BUILD SUCCESSFUL in 34s

$ find src -name "*.java" | sort
src/main/java/co/reparto/pedidos/domain/Dinero.java
src/main/java/co/reparto/pedidos/domain/Direccion.java
src/main/java/co/reparto/pedidos/domain/EstadoPedido.java
src/main/java/co/reparto/pedidos/domain/Pedido.java
src/main/java/co/reparto/pedidos/domain/PedidoId.java
src/main/java/co/reparto/pedidos/domain/PedidoNoEncontradoException.java
src/main/java/co/reparto/pedidos/domain/ReglaDeNegocioException.java
```

`BUILD SUCCESSFUL`: Gradle compiló el dominio tal como quedó en el capítulo 10. Ningún archivo del dominio necesitó una librería: por eso `build.gradle` todavía no tiene la sección `dependencies`.

#### Comprueba que funciona

1. Antes de crear el proyecto, en la carpeta `dominio` del capítulo 10 ejecuta `java Main.java`. Debes ver: las dos líneas del último ejemplo, empezando por `No existe el pedido 00000000-0000-0000-0000-000000000001`.
2. Ejecuta `find src -name "*.java" | sort` (en PowerShell, `dir src -Recurse -Filter *.java -Name`). Debes ver: los siete archivos, de `Dinero.java` a `ReglaDeNegocioException.java`, todos bajo `src/main/java/co/reparto/pedidos/domain/`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `./gradlew` no existe, falta copiar `gradlew`, `gradlew.bat` y la carpeta `gradle/` del capítulo 6. Si el build dice `package co.reparto.pedidos.domain does not exist` o similar, los archivos quedaron en `src/main/java/` sin las carpetas del paquete → crea `co/reparto/pedidos/domain/` y muévelos ahí.

### Tema 2: Comandos: CrearPedidoCommand · Fundamentos · 10 min

#### Explicación

**Qué es:** en la oficina de envíos llenas un formulario: nombre, dirección, peso. El formulario no revisa nada; solo lleva los datos a la ventanilla. Un **comando** (command) es eso en código: un record con los datos de entrada de un caso de uso, escritos con tipos simples (`String`, `int`).

**Para qué sirve:** la consola hoy y la web en el capítulo 13 no tienen que saber armar un `Pedido` ni una `Direccion`. Llenan `CrearPedidoCommand` y se lo entregan al caso de uso. Si mañana `Pedido` cambia por dentro, los adaptadores de entrada no se enteran.

**Cómo se hace:** escribes el record `CrearPedidoCommand(cliente, calle, ciudad, pesoKg)` en el paquete `application.port.in`, lo creas desde la consola y lo imprimes.

#### Ejemplos

```animacion
cc11-comando
```

**Ejemplo 1 · Un comando con los datos del pedido**

Se agrega el comando `CrearPedidoCommand` y una clase de consola para usarlo. En `build.gradle` se suma el plugin `application`, que permite ejecutar el programa con `./gradlew run`.

`build.gradle`

```groovy
plugins {
    id 'java'
    // Habilita ./gradlew run para ejecutar el adaptador de consola como punto de entrada
    id 'application'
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

application {
    // El adaptador de consola actúa como raíz de ejecución antes de integrar Spring
    mainClass = 'co.reparto.pedidos.adapter.in.consola.RepartoConsola'
}
```

`src/main/java/co/reparto/pedidos/application/port/in/CrearPedidoCommand.java` <!-- h11-comando -->

```java
package co.reparto.pedidos.application.port.in;

/** Los datos que hacen falta para crear un pedido. */
public record CrearPedidoCommand(String cliente, String calle, String ciudad, int pesoKg) {
}
```

`src/main/java/co/reparto/pedidos/adapter/in/consola/RepartoConsola.java` <!-- h11-comando -->

```java
package co.reparto.pedidos.adapter.in.consola;

import co.reparto.pedidos.application.port.in.CrearPedidoCommand;

/** Adaptador de entrada: la consola. */
public class RepartoConsola {

    public static void main(String[] args) {
        CrearPedidoCommand comando =
                new CrearPedidoCommand("Ana Gómez", "Calle 80 # 15-20", "Bogotá", 2);

        System.out.println(comando);
        System.out.println("Cliente: " + comando.cliente() + ", peso: " + comando.pesoKg() + " kg");
    }
}
```

```salida
$ ./gradlew -q run
CrearPedidoCommand[cliente=Ana Gómez, calle=Calle 80 # 15-20, ciudad=Bogotá, pesoKg=2]
Cliente: Ana Gómez, peso: 2 kg
```

Un record se imprime solo, con sus cuatro datos. `-q` (silencioso) le pide a Gradle que no muestre sus tareas, solo lo que imprime el programa.

**Ejemplo 2 · El comando no revisa reglas**

Un comando con la calle en blanco y 51 kg. Solo cambia `RepartoConsola.java`.

`src/main/java/co/reparto/pedidos/adapter/in/consola/RepartoConsola.java` <!-- h11-comando-51 -->

```java
package co.reparto.pedidos.adapter.in.consola;

import co.reparto.pedidos.application.port.in.CrearPedidoCommand;

/** Adaptador de entrada: la consola. */
public class RepartoConsola {

    public static void main(String[] args) {
        CrearPedidoCommand comando =
                new CrearPedidoCommand("Luis Peña", "   ", "Bogotá", 51);

        System.out.println(comando);
    }
}
```

```salida
$ ./gradlew -q run
CrearPedidoCommand[cliente=Luis Peña, calle=   , ciudad=Bogotá, pesoKg=51]
```

El comando se crea sin quejarse: solo transporta datos. Las reglas (calle obligatoria, máximo 50 kg) siguen en `Direccion` y en `Pedido`, y se revisarán cuando el caso de uso arme el pedido.

#### Comprueba que funciona

1. Agrega el plugin `application` a `build.gradle`, guarda `CrearPedidoCommand.java` y `RepartoConsola.java` en sus rutas y ejecuta `./gradlew -q run`. Debes ver: `CrearPedidoCommand[cliente=Ana Gómez, calle=Calle 80 # 15-20, ciudad=Bogotá, pesoKg=2]` y `Cliente: Ana Gómez, peso: 2 kg`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Comandos: CrearPedidoCommand», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si Gradle dice `Task 'run' not found`, falta el plugin `application` en `build.gradle`. Si dice que no encuentra la clase principal, el `mainClass` de `build.gradle` no coincide con el paquete y el nombre de `RepartoConsola` → copia esa línea del ejemplo.

### Tema 3: Puertos de entrada (casos de uso): CrearPedidoUseCase y PedidoService · Fundamentos · 15 min

#### Explicación

**Qué es:** el menú de un restaurante dice qué puedes pedir, no cómo se cocina. Un **puerto de entrada** (input port), también llamado **caso de uso** (use case), es la interfaz con lo que la aplicación ofrece: `CrearPedidoUseCase`. El **servicio de aplicación** (application service) es la clase que la cumple: `PedidoService`.

**Para qué sirve:** en Reparto, crear un pedido tiene pasos (armar la dirección, crear el pedido, devolver id y tarifa). Si cada adaptador los repitiera, la consola y la web harían lo mismo de dos formas. Con el caso de uso, los pasos viven en un solo lugar.

**Cómo se hace:** escribes el resultado `PedidoCreado`, la interfaz `CrearPedidoUseCase` con el método `crear`, y `PedidoService implements CrearPedidoUseCase`. La consola declara la variable con el tipo del puerto.

#### Ejemplos

```animacion
cc11-caso-de-uso
```

**Ejemplo 1 · El caso de uso y su servicio**

Se agregan el resultado `PedidoCreado`, el puerto de entrada `CrearPedidoUseCase` y el servicio `PedidoService`, que lo cumple. La consola ahora pide el pedido por el puerto.

`src/main/java/co/reparto/pedidos/application/port/in/PedidoCreado.java` <!-- h11-servicio -->

```java
package co.reparto.pedidos.application.port.in;

import co.reparto.pedidos.domain.Dinero;
import co.reparto.pedidos.domain.PedidoId;

/** Lo que responde el caso de uso al crear un pedido. */
public record PedidoCreado(PedidoId id, Dinero tarifa) {
}
```

`src/main/java/co/reparto/pedidos/application/port/in/CrearPedidoUseCase.java` <!-- h11-servicio -->

```java
package co.reparto.pedidos.application.port.in;

/** Puerto de entrada: contrato del caso de uso para que ningún adaptador dependa del servicio. */
public interface CrearPedidoUseCase {

    PedidoCreado crear(CrearPedidoCommand comando);
}
```

`src/main/java/co/reparto/pedidos/application/service/PedidoService.java` <!-- h11-servicio -->

```java
package co.reparto.pedidos.application.service;

import co.reparto.pedidos.application.port.in.CrearPedidoCommand;
import co.reparto.pedidos.application.port.in.CrearPedidoUseCase;
import co.reparto.pedidos.application.port.in.PedidoCreado;
import co.reparto.pedidos.domain.Direccion;
import co.reparto.pedidos.domain.Pedido;

/** Servicio de aplicación: cumple el caso de uso usando el dominio. */
public class PedidoService implements CrearPedidoUseCase {

    @Override
    public PedidoCreado crear(CrearPedidoCommand comando) {
        Direccion destino = new Direccion(comando.calle(), comando.ciudad());
        Pedido pedido = Pedido.crear(comando.cliente(), destino, comando.pesoKg());
        return new PedidoCreado(pedido.id(), pedido.tarifa());
    }
}
```

`src/main/java/co/reparto/pedidos/adapter/in/consola/RepartoConsola.java` <!-- h11-servicio -->

```java
package co.reparto.pedidos.adapter.in.consola;

import co.reparto.pedidos.application.port.in.CrearPedidoCommand;
import co.reparto.pedidos.application.port.in.CrearPedidoUseCase;
import co.reparto.pedidos.application.port.in.PedidoCreado;
import co.reparto.pedidos.application.service.PedidoService;

/** Adaptador de entrada: la consola. Solo conoce el puerto de entrada. */
public class RepartoConsola {

    public static void main(String[] args) {
        CrearPedidoUseCase crearPedido = new PedidoService();

        PedidoCreado creado = crearPedido.crear(
                new CrearPedidoCommand("Ana Gómez", "Calle 80 # 15-20", "Bogotá", 2));
        System.out.println("Pedido " + creado.id() + ", tarifa " + creado.tarifa());
    }
}
```

```salida
$ ./gradlew -q run
Pedido 3dd9c313-44aa-45d6-8634-47377b81abb9, tarifa $9.000
```

La variable de la consola es del tipo del puerto (`CrearPedidoUseCase`), no del servicio. El id cambia en cada ejecución porque `Pedido.crear` lo genera al azar; la tarifa la calculó el dominio.

**Ejemplo 2 · Un pedido que rompe la regla**

La consola intenta crear un pedido de 51 kg y atrapa la excepción del dominio. Solo cambia `RepartoConsola.java`.

`src/main/java/co/reparto/pedidos/adapter/in/consola/RepartoConsola.java` <!-- h11-servicio-51 -->

```java
package co.reparto.pedidos.adapter.in.consola;

import co.reparto.pedidos.application.port.in.CrearPedidoCommand;
import co.reparto.pedidos.application.port.in.CrearPedidoUseCase;
import co.reparto.pedidos.application.port.in.PedidoCreado;
import co.reparto.pedidos.application.service.PedidoService;
import co.reparto.pedidos.domain.ReglaDeNegocioException;

/** Adaptador de entrada: la consola. Solo conoce el puerto de entrada. */
public class RepartoConsola {

    public static void main(String[] args) {
        CrearPedidoUseCase crearPedido = new PedidoService();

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
$ ./gradlew -q run
Pedido d2f617bb-e0f8-4dc1-99c1-58876f4ecbf2, tarifa $9.000
Rechazado: El peso debe estar entre 1 y 50 kg: 51
```

El servicio no repite la regla del peso: arma el `Pedido` y el dominio la revisa. La consola traduce la excepción a un mensaje para quien la usa, que es el trabajo de un adaptador de entrada.

#### Comprueba que funciona

1. Guarda `PedidoCreado.java`, `CrearPedidoUseCase.java`, `PedidoService.java` y la nueva `RepartoConsola.java`, y ejecuta `./gradlew -q run`. Debes ver: una línea `Pedido <un id>, tarifa $9.000`. El id cambia en cada ejecución; la tarifa no.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Puertos de entrada (casos de uso): CrearPedidoUseCase y PedidoService», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sale `cannot find symbol` con `CrearPedidoCommand`, falta su `import` en el servicio o en la consola → el paquete es `co.reparto.pedidos.application.port.in`. Si el pedido de 51 kg termina con una traza en vez de `Rechazado:`, falta el `catch (ReglaDeNegocioException error)` en la consola.

### Tema 4: Puertos de salida: PedidoRepository y el adaptador en memoria · Fundamentos · 15 min

#### Explicación

**Qué es:** la bodega de Reparto puede ser un estante, un contenedor o un edificio; quien despacha solo dice «guárdalo» y «búscalo». Un **puerto de salida** (output port) es la interfaz que la aplicación define para lo que necesita de afuera. `PedidoRepository` tiene `guardar` y `buscar`.

**Para qué sirve:** el servicio tiene que guardar el pedido, pero la base de datos llega en el capítulo 14. Con el puerto, el servicio ya funciona hoy con un `Map` y no cambiará cuando llegue JPA.

**Cómo se hace:** escribes `PedidoRepository` en `application.port.out`, el adaptador `PedidoRepositoryEnMemoria` en `adapter.out.persistence`, y el servicio recibe el puerto en su constructor. La consola elige el adaptador.

#### Ejemplos

```animacion
cc11-repositorio
```

**Ejemplo 1 · Guardar el pedido por el puerto**

Se agregan el puerto de salida `PedidoRepository`, su adaptador en memoria y el constructor del servicio que lo recibe. La consola elige el adaptador y pregunta si el pedido quedó guardado.

`src/main/java/co/reparto/pedidos/application/port/out/PedidoRepository.java` <!-- h11-repositorio -->

```java
package co.reparto.pedidos.application.port.out;

import co.reparto.pedidos.domain.Pedido;
import co.reparto.pedidos.domain.PedidoId;
import java.util.Optional;

/** Puerto de salida: guardar y buscar pedidos, sin decir dónde. */
public interface PedidoRepository {

    void guardar(Pedido pedido);

    Optional<Pedido> buscar(PedidoId id);
}
```

`src/main/java/co/reparto/pedidos/adapter/out/persistence/PedidoRepositoryEnMemoria.java` <!-- h11-repositorio -->

```java
package co.reparto.pedidos.adapter.out.persistence;

import co.reparto.pedidos.application.port.out.PedidoRepository;
import co.reparto.pedidos.domain.Pedido;
import co.reparto.pedidos.domain.PedidoId;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

/** Adaptador de salida: guarda los pedidos en un Map mientras la aplicación está encendida. */
public class PedidoRepositoryEnMemoria implements PedidoRepository {

    private final Map<PedidoId, Pedido> pedidos = new HashMap<>();

    @Override
    public void guardar(Pedido pedido) {
        pedidos.put(pedido.id(), pedido);
    }

    @Override
    public Optional<Pedido> buscar(PedidoId id) {
        return Optional.ofNullable(pedidos.get(id));
    }
}
```

`src/main/java/co/reparto/pedidos/application/service/PedidoService.java` <!-- h11-repositorio -->

```java
package co.reparto.pedidos.application.service;

import co.reparto.pedidos.application.port.in.CrearPedidoCommand;
import co.reparto.pedidos.application.port.in.CrearPedidoUseCase;
import co.reparto.pedidos.application.port.in.PedidoCreado;
import co.reparto.pedidos.application.port.out.PedidoRepository;
import co.reparto.pedidos.domain.Direccion;
import co.reparto.pedidos.domain.Pedido;

/** Servicio de aplicación: coordina el dominio y los puertos de salida. */
public class PedidoService implements CrearPedidoUseCase {

    private final PedidoRepository repositorio;

    public PedidoService(PedidoRepository repositorio) {
        this.repositorio = repositorio;
    }

    @Override
    public PedidoCreado crear(CrearPedidoCommand comando) {
        Direccion destino = new Direccion(comando.calle(), comando.ciudad());
        Pedido pedido = Pedido.crear(comando.cliente(), destino, comando.pesoKg());
        repositorio.guardar(pedido);
        return new PedidoCreado(pedido.id(), pedido.tarifa());
    }
}
```

`src/main/java/co/reparto/pedidos/adapter/in/consola/RepartoConsola.java` <!-- h11-repositorio -->

```java
package co.reparto.pedidos.adapter.in.consola;

import co.reparto.pedidos.adapter.out.persistence.PedidoRepositoryEnMemoria;
import co.reparto.pedidos.application.port.in.CrearPedidoCommand;
import co.reparto.pedidos.application.port.in.CrearPedidoUseCase;
import co.reparto.pedidos.application.port.in.PedidoCreado;
import co.reparto.pedidos.application.port.out.PedidoRepository;
import co.reparto.pedidos.application.service.PedidoService;
import co.reparto.pedidos.domain.ReglaDeNegocioException;

/** Adaptador de entrada: la consola. Arma las piezas y usa el caso de uso. */
public class RepartoConsola {

    public static void main(String[] args) {
        PedidoRepository repositorio = new PedidoRepositoryEnMemoria();
        CrearPedidoUseCase crearPedido = new PedidoService(repositorio);

        // 2. Usar: la consola solo llama al puerto de entrada.
        PedidoCreado creado = crearPedido.crear(
                new CrearPedidoCommand("Ana Gómez", "Calle 80 # 15-20", "Bogotá", 2));
        System.out.println("Pedido " + creado.id() + ", tarifa " + creado.tarifa());
        System.out.println("¿Quedó guardado? " + repositorio.buscar(creado.id()).isPresent());

        try {
            crearPedido.crear(new CrearPedidoCommand("Luis Peña", "Carrera 7 # 72-10", "Bogotá", 51));
        } catch (ReglaDeNegocioException error) {
            System.out.println("Rechazado: " + error.getMessage());
        }
    }
}
```

```salida
$ ./gradlew -q run
Pedido 330784ef-2a9a-49db-a768-a1fa46652a8d, tarifa $9.000
¿Quedó guardado? true
Rechazado: El peso debe estar entre 1 y 50 kg: 51
```

`PedidoService` solo conoce la interfaz `PedidoRepository`. La única línea que nombra el `Map` es `new PedidoRepositoryEnMemoria()`, en la consola. El pedido de 51 kg no llegó a `guardar`: el dominio lo rechazó antes.

**Ejemplo 2 · Buscar lo que no existe**

`buscar` devuelve un `Optional`: una caja que puede venir vacía. Se busca un id que nadie guardó. Solo cambia `RepartoConsola.java`.

`src/main/java/co/reparto/pedidos/adapter/in/consola/RepartoConsola.java` <!-- h11-repositorio-buscar -->

```java
package co.reparto.pedidos.adapter.in.consola;

import co.reparto.pedidos.adapter.out.persistence.PedidoRepositoryEnMemoria;
import co.reparto.pedidos.application.port.in.CrearPedidoCommand;
import co.reparto.pedidos.application.port.in.CrearPedidoUseCase;
import co.reparto.pedidos.application.port.in.PedidoCreado;
import co.reparto.pedidos.application.port.out.PedidoRepository;
import co.reparto.pedidos.application.service.PedidoService;
import co.reparto.pedidos.domain.PedidoId;
import co.reparto.pedidos.domain.ReglaDeNegocioException;

/** Adaptador de entrada: la consola. Arma las piezas y usa el caso de uso. */
public class RepartoConsola {

    public static void main(String[] args) {
        // 1. Conectar: el puerto de salida con su adaptador.
        PedidoRepository repositorio = new PedidoRepositoryEnMemoria();
        CrearPedidoUseCase crearPedido = new PedidoService(repositorio);

        // 2. Usar: la consola solo llama al puerto de entrada.
        PedidoCreado creado = crearPedido.crear(
                new CrearPedidoCommand("Ana Gómez", "Calle 80 # 15-20", "Bogotá", 2));
        System.out.println("Pedido " + creado.id() + ", tarifa " + creado.tarifa());
        System.out.println("¿Quedó guardado? " + repositorio.buscar(creado.id()).isPresent());

        PedidoId inventado = PedidoId.de("00000000-0000-0000-0000-000000000001");
        System.out.println("Buscar un id inventado: " + repositorio.buscar(inventado));

        try {
            crearPedido.crear(new CrearPedidoCommand("Luis Peña", "Carrera 7 # 72-10", "Bogotá", 51));
        } catch (ReglaDeNegocioException error) {
            System.out.println("Rechazado: " + error.getMessage());
        }
    }
}
```

```salida
$ ./gradlew -q run
Pedido 4bcd22b0-69d9-4b3c-8fc3-83a9a77d6b29, tarifa $9.000
¿Quedó guardado? true
Buscar un id inventado: Optional.empty
Rechazado: El peso debe estar entre 1 y 50 kg: 51
```

`Optional.empty` dice «no está» sin devolver `null`. En el capítulo 13 el servicio convierte esa caja vacía en `PedidoNoEncontradoException`, la excepción del dominio del capítulo 10.

#### Comprueba que funciona

1. Guarda `PedidoRepository.java`, `PedidoRepositoryEnMemoria.java`, el nuevo `PedidoService.java` y la consola del ejemplo 1, y ejecuta `./gradlew -q run`. Debes ver: `Pedido <un id>, tarifa $9.000`, `¿Quedó guardado? true` y la línea `Rechazado:` del pedido de 51 kg.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Puertos de salida: PedidoRepository y el adaptador en memoria», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sale `¿Quedó guardado? false`, el servicio crea el pedido pero no llama a `repositorio.guardar(pedido)` → revisa `crear` en `PedidoService`. Si sale `constructor PedidoService in class PedidoService cannot be applied`, la consola crea el servicio sin pasarle el repositorio.

### Tema 5: Puertos de salida: el Notificador · Fundamentos · 10 min

#### Explicación

**Qué es:** cuando un paquete llega, alguien le avisa al cliente: por correo, por SMS o por WhatsApp. El **puerto de salida** `Notificador` dice «avísale a este cliente este mensaje» sin decir por dónde. `NotificadorEnConsola` es su primer adaptador: escribe el aviso en la consola.

**Para qué sirve:** en Reparto el canal cambiará (consola para trabajar, un servicio de mensajes en el capítulo 15). Con el puerto, el servicio no tendrá que cambiar cuando cambie el canal.

**Cómo se hace:** escribes la interfaz `Notificador` con el método `avisar(Pedido, String)`, el adaptador `NotificadorEnConsola`, y el servicio recibe los dos puertos de salida en su constructor.

#### Ejemplos

```animacion
cc11-notificador
```

**Ejemplo 1 · El puerto Notificador y su adaptador de consola**

Se agregan el puerto `Notificador`, el adaptador `NotificadorEnConsola` y el segundo parámetro del constructor del servicio. La consola conecta los dos puertos de salida.

`src/main/java/co/reparto/pedidos/application/port/out/Notificador.java` <!-- h11-notificador -->

```java
package co.reparto.pedidos.application.port.out;

import co.reparto.pedidos.domain.Pedido;

/** Puerto de salida: avisarle al cliente, sin decir cómo. */
public interface Notificador {

    void avisar(Pedido pedido, String mensaje);
}
```

`src/main/java/co/reparto/pedidos/adapter/out/notificacion/NotificadorEnConsola.java` <!-- h11-notificador -->

```java
package co.reparto.pedidos.adapter.out.notificacion;

import co.reparto.pedidos.application.port.out.Notificador;
import co.reparto.pedidos.domain.Pedido;

/** Adaptador de salida para trabajar en tu computador: escribe el aviso en la consola. */
public class NotificadorEnConsola implements Notificador {

    @Override
    public void avisar(Pedido pedido, String mensaje) {
        System.out.println("Aviso para " + pedido.cliente() + ": " + mensaje);
    }
}
```

`src/main/java/co/reparto/pedidos/application/service/PedidoService.java` <!-- h11-notificador -->

```java
package co.reparto.pedidos.application.service;

import co.reparto.pedidos.application.port.in.CrearPedidoCommand;
import co.reparto.pedidos.application.port.in.CrearPedidoUseCase;
import co.reparto.pedidos.application.port.in.PedidoCreado;
import co.reparto.pedidos.application.port.out.Notificador;
import co.reparto.pedidos.application.port.out.PedidoRepository;
import co.reparto.pedidos.domain.Direccion;
import co.reparto.pedidos.domain.Pedido;

/** Servicio de aplicación: coordina el dominio y los puertos de salida. */
public class PedidoService implements CrearPedidoUseCase {

    private final PedidoRepository repositorio;
    private final Notificador notificador;

    // Inyección por constructor: recibe ambos puertos sin conocer qué adaptador concreto los implementa
    public PedidoService(PedidoRepository repositorio, Notificador notificador) {
        this.repositorio = repositorio;
        this.notificador = notificador;
    }

    @Override
    public PedidoCreado crear(CrearPedidoCommand comando) {
        Direccion destino = new Direccion(comando.calle(), comando.ciudad());
        Pedido pedido = Pedido.crear(comando.cliente(), destino, comando.pesoKg());
        repositorio.guardar(pedido);
        return new PedidoCreado(pedido.id(), pedido.tarifa());
    }
}
```

`src/main/java/co/reparto/pedidos/adapter/in/consola/RepartoConsola.java` <!-- h11-notificador -->

```java
package co.reparto.pedidos.adapter.in.consola;

import co.reparto.pedidos.adapter.out.notificacion.NotificadorEnConsola;
import co.reparto.pedidos.adapter.out.persistence.PedidoRepositoryEnMemoria;
import co.reparto.pedidos.application.port.in.CrearPedidoCommand;
import co.reparto.pedidos.application.port.in.CrearPedidoUseCase;
import co.reparto.pedidos.application.port.in.PedidoCreado;
import co.reparto.pedidos.application.port.out.Notificador;
import co.reparto.pedidos.application.port.out.PedidoRepository;
import co.reparto.pedidos.application.service.PedidoService;
import co.reparto.pedidos.domain.ReglaDeNegocioException;

/** Adaptador de entrada: la consola. Arma las piezas y usa el caso de uso. */
public class RepartoConsola {

    public static void main(String[] args) {
        PedidoRepository repositorio = new PedidoRepositoryEnMemoria();
        Notificador notificador = new NotificadorEnConsola();
        CrearPedidoUseCase crearPedido = new PedidoService(repositorio, notificador);

        // 2. Usar: la consola solo llama al puerto de entrada.
        PedidoCreado creado = crearPedido.crear(
                new CrearPedidoCommand("Ana Gómez", "Calle 80 # 15-20", "Bogotá", 2));
        System.out.println("Pedido " + creado.id() + ", tarifa " + creado.tarifa());
        System.out.println("¿Quedó guardado? " + repositorio.buscar(creado.id()).isPresent());

        try {
            crearPedido.crear(new CrearPedidoCommand("Luis Peña", "Carrera 7 # 72-10", "Bogotá", 51));
        } catch (ReglaDeNegocioException error) {
            System.out.println("Rechazado: " + error.getMessage());
        }
    }
}
```

```salida
$ ./gradlew -q run
Pedido 9851c3ea-58f1-4071-a192-35cccdcc9efe, tarifa $9.000
¿Quedó guardado? true
Rechazado: El peso debe estar entre 1 y 50 kg: 51
```

La salida no tiene ningún aviso, y es lo esperado: Reparto avisa al cliente cuando el pedido se **entrega**, y ese caso de uso llega en el capítulo 15. Hoy el puerto, su adaptador y la conexión quedan listos, y crear un pedido sigue igual.

#### Comprueba que funciona

1. Guarda `Notificador.java`, `NotificadorEnConsola.java`, el nuevo `PedidoService.java` y la consola del ejemplo, y ejecuta `./gradlew -q run`. Debes ver: `Pedido <un id>, tarifa $9.000`, `¿Quedó guardado? true` y `Rechazado: El peso debe estar entre 1 y 50 kg: 51`.
2. Revisa que en la salida no haya ninguna línea `Aviso para ...`. Debes ver: solo esas tres líneas. El aviso se usa al entregar, y ese caso llega en el capítulo 15.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Puertos de salida: el Notificador», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sale `constructor PedidoService in class PedidoService cannot be applied to given types`, la consola sigue pasando un solo parámetro → el servicio ahora recibe el repositorio y el notificador. Si aparece un `Aviso para`, llamaste a `avisar` dentro de `crear`, y en este capítulo no va ahí.

### Tema 6: La primera prueba con JUnit · Aplicación · 20 min

#### Explicación

**Qué es:** un inspector que revisa el formulario en la ventanilla sin esperar a que salga el camión. Una **prueba unitaria** (unit test) con **JUnit** ejecuta el caso de uso y revisa el resultado con **AssertJ** (`assertThat`). Gradle la corre con `./gradlew test`.

**Para qué sirve:** el capítulo 8 mostró que probar una regla dentro de un controlador exige Spring, base de datos y HTTP. Aquí el caso de uso se prueba con los adaptadores en memoria, en milisegundos, y la prueba avisa si alguien rompe la tarifa o el peso máximo.

**Cómo se hace:** agregas JUnit y AssertJ a `build.gradle`, escribes `PedidoServiceTest` en `src/test/java` y lo ejecutas. Después lees una prueba que falla a propósito.

#### Ejemplos

```animacion
cc11-prueba
```

**Ejemplo 1 · La primera prueba del caso de uso**

`build.gradle` suma JUnit (en su versión 6, la que trae Spring Boot 4.2; se escribe igual que JUnit 5) y AssertJ. La prueba va en `src/test/java`, en el mismo paquete del servicio.

`build.gradle`

```groovy
plugins {
    id 'java'
    id 'application'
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

application {
    mainClass = 'co.reparto.pedidos.adapter.in.consola.RepartoConsola'
}

dependencies {
    // Solo dependencias de prueba: el código de producción sigue en Java puro
    testImplementation platform('org.junit:junit-bom:6.1.3')
    testImplementation 'org.junit.jupiter:junit-jupiter'
    testImplementation 'org.assertj:assertj-core:3.27.7'
    testRuntimeOnly 'org.junit.platform:junit-platform-launcher'
}

tasks.named('test') {
    useJUnitPlatform()
    // Muestra cada prueba ejecutada y su traza completa para verificar rápido las reglas
    testLogging {
        events 'passed', 'failed'
        exceptionFormat = 'full'
    }
}
```

`src/test/java/co/reparto/pedidos/application/service/PedidoServiceTest.java` <!-- h11-prueba -->

```java
package co.reparto.pedidos.application.service;

import static org.assertj.core.api.Assertions.assertThat;

import co.reparto.pedidos.adapter.out.notificacion.NotificadorEnConsola;
import co.reparto.pedidos.adapter.out.persistence.PedidoRepositoryEnMemoria;
import co.reparto.pedidos.application.port.in.CrearPedidoCommand;
import co.reparto.pedidos.application.port.in.PedidoCreado;
import co.reparto.pedidos.domain.Dinero;
import org.junit.jupiter.api.Test;

class PedidoServiceTest {

    // Conecta adaptadores livianos en memoria para probar el caso de uso en milisegundos
    private final PedidoRepositoryEnMemoria repositorio = new PedidoRepositoryEnMemoria();
    private final PedidoService servicio = new PedidoService(repositorio, new NotificadorEnConsola());

    @Test
    void crearGuardaElPedidoYDevuelveSuTarifa() {
        PedidoCreado creado = servicio.crear(
                new CrearPedidoCommand("Ana Gómez", "Calle 80 # 15-20", "Bogotá", 2));

        // Verifica el contrato de salida y que el puerto de persistencia recibió el pedido
        assertThat(creado.tarifa()).isEqualTo(Dinero.pesos(9_000));
        assertThat(repositorio.buscar(creado.id())).isPresent();
    }
}
```

```salida
$ ./gradlew test
PedidoServiceTest > crearGuardaElPedidoYDevuelveSuTarifa() PASSED
BUILD SUCCESSFUL in 30s
```

La prueba arma el servicio con los mismos adaptadores que la consola, sin pantalla ni base de datos, y revisa dos cosas: la tarifa y que el pedido quedó guardado.

**Ejemplo 2 · Probar que la regla se cumple**

Una segunda prueba: el caso de uso no acepta 51 kg. Solo cambia `PedidoServiceTest.java`.

`src/test/java/co/reparto/pedidos/application/service/PedidoServiceTest.java` <!-- h11-prueba-regla -->

```java
package co.reparto.pedidos.application.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import co.reparto.pedidos.adapter.out.notificacion.NotificadorEnConsola;
import co.reparto.pedidos.adapter.out.persistence.PedidoRepositoryEnMemoria;
import co.reparto.pedidos.application.port.in.CrearPedidoCommand;
import co.reparto.pedidos.application.port.in.PedidoCreado;
import co.reparto.pedidos.domain.Dinero;
import co.reparto.pedidos.domain.ReglaDeNegocioException;
import org.junit.jupiter.api.Test;

class PedidoServiceTest {

    // Conecta adaptadores en memoria: no depende de base de datos ni de frameworks
    private final PedidoRepositoryEnMemoria repositorio = new PedidoRepositoryEnMemoria();
    private final PedidoService servicio = new PedidoService(repositorio, new NotificadorEnConsola());

    @Test
    void crearGuardaElPedidoYDevuelveSuTarifa() {
        PedidoCreado creado = servicio.crear(
                new CrearPedidoCommand("Ana Gómez", "Calle 80 # 15-20", "Bogotá", 2));

        assertThat(creado.tarifa()).isEqualTo(Dinero.pesos(9_000));
        assertThat(repositorio.buscar(creado.id())).isPresent();
    }

    @Test
    void noSeCreaUnPedidoDeMasDe50Kilos() {
        CrearPedidoCommand pesado =
                new CrearPedidoCommand("Luis Peña", "Carrera 7 # 72-10", "Bogotá", 51);

        // Comprueba que la invariante del dominio protege el caso de uso sin duplicar validaciones
        assertThatThrownBy(() -> servicio.crear(pesado))
                .isInstanceOf(ReglaDeNegocioException.class)
                .hasMessage("El peso debe estar entre 1 y 50 kg: 51");
    }
}
```

```salida
$ ./gradlew test
PedidoServiceTest > noSeCreaUnPedidoDeMasDe50Kilos() PASSED
PedidoServiceTest > crearGuardaElPedidoYDevuelveSuTarifa() PASSED
BUILD SUCCESSFUL in 26s
```

`assertThatThrownBy` ejecuta el código de la flecha y revisa la excepción: su tipo y su mensaje exacto. Las dos pruebas tardan milisegundos porque no arrancan nada de afuera.

**Ejemplo 3 · Cómo se ve una prueba que falla**

Para aprender a leer una falla, cambia en la primera prueba `Dinero.pesos(9_000)` por `Dinero.pesos(8_000)` y ejecuta de nuevo.

El resto de `PedidoServiceTest.java` queda igual que en el ejemplo 2.

```salida
$ ./gradlew test
PedidoServiceTest > noSeCreaUnPedidoDeMasDe50Kilos() PASSED
PedidoServiceTest > crearGuardaElPedidoYDevuelveSuTarifa() FAILED
    org.opentest4j.AssertionFailedError:
    expected: $8.000
     but was: $9.000
> Task :test FAILED
2 tests completed, 1 failed
BUILD FAILED in 18s
```

La salida dice qué prueba falló, qué esperaba (`$8.000`), qué recibió (`$9.000`) y la línea del archivo. Vuelve a poner `9_000`: la tarifa está bien y la prueba era la equivocada.

#### Comprueba que funciona

1. Cambia `build.gradle` por el del ejemplo 1, guarda `PedidoServiceTest.java` en `src/test/java/co/reparto/pedidos/application/service/` y ejecuta `./gradlew test`. Debes ver: `PedidoServiceTest > crearGuardaElPedidoYDevuelveSuTarifa() PASSED`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «La primera prueba con JUnit», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sale `package org.junit.jupiter.api does not exist`, el `build.gradle` no tiene las líneas de JUnit → cópialo completo del ejemplo 1. Si la prueba en rojo del mensaje de 51 kg dice que el mensaje no coincide, copia el texto exacto del dominio, con la misma tilde y los mismos dos puntos.

### Tema 7: El error más común: un puerto sin adaptador · Aplicación · 10 min

#### Explicación

**Qué es:** un televisor nuevo con el cable sin enchufar: está bien hecho, pero no prende. El error es dejar un puerto sin adaptador (`null`) al armar las piezas. Java no lo detecta al compilar y explota al ejecutar con un **NullPointerException**.

**Para qué sirve reconocerlo:** el mensaje apunta a `PedidoService.crear`, y es fácil creer que el servicio tiene un error. En Reparto, el servicio está bien: lo que falta está en quien conecta las piezas, la consola.

**Cómo se hace:** primero ves la consola con el repositorio en `null` y el error real; después conectas el adaptador y todo vuelve a funcionar, pruebas incluidas.

#### Ejemplos

```animacion
cc11-error-null
```

**Ejemplo 1 · Un puerto sin adaptador**

En la consola, el repositorio quedó en `null`: alguien olvidó elegir el adaptador. Compila sin errores.

`src/main/java/co/reparto/pedidos/adapter/in/consola/RepartoConsola.java` <!-- h11-null -->

```java
package co.reparto.pedidos.adapter.in.consola;

import co.reparto.pedidos.adapter.out.notificacion.NotificadorEnConsola;
import co.reparto.pedidos.application.port.in.CrearPedidoCommand;
import co.reparto.pedidos.application.port.in.CrearPedidoUseCase;
import co.reparto.pedidos.application.port.in.PedidoCreado;
import co.reparto.pedidos.application.port.out.Notificador;
import co.reparto.pedidos.application.port.out.PedidoRepository;
import co.reparto.pedidos.application.service.PedidoService;
import co.reparto.pedidos.domain.ReglaDeNegocioException;

/** Adaptador de entrada: la consola. Arma las piezas y usa el caso de uso. */
public class RepartoConsola {

    public static void main(String[] args) {
        // 1. Conectar: cada puerto de salida con su adaptador.
        PedidoRepository repositorio = null; // falta elegir el adaptador
        Notificador notificador = new NotificadorEnConsola();
        CrearPedidoUseCase crearPedido = new PedidoService(repositorio, notificador);

        // 2. Usar: la consola solo llama al puerto de entrada.
        PedidoCreado creado = crearPedido.crear(
                new CrearPedidoCommand("Ana Gómez", "Calle 80 # 15-20", "Bogotá", 2));
        System.out.println("Pedido " + creado.id() + ", tarifa " + creado.tarifa());
        System.out.println("¿Quedó guardado? " + repositorio.buscar(creado.id()).isPresent());

        try {
            crearPedido.crear(new CrearPedidoCommand("Luis Peña", "Carrera 7 # 72-10", "Bogotá", 51));
        } catch (ReglaDeNegocioException error) {
            System.out.println("Rechazado: " + error.getMessage());
        }
    }
}
```

```salida
$ ./gradlew -q run
Exception in thread "main" java.lang.NullPointerException: Cannot invoke "co.reparto.pedidos.application.port.out.PedidoRepository.guardar(co.reparto.pedidos.domain.Pedido)" because "this.repositorio" is null
	at co.reparto.pedidos.application.service.PedidoService.crear(PedidoService.java:26)
	at co.reparto.pedidos.adapter.in.consola.RepartoConsola.main(RepartoConsola.java:22)
FAILURE: Build failed with an exception.
* What went wrong:
> Process 'command '/usr/lib/jvm/java-25-openjdk-amd64/bin/java'' finished with non-zero exit value 1
```

Compila porque `null` cabe en cualquier variable de tipo interfaz. El error aparece al ejecutar, dentro de `PedidoService.crear`, aunque el servicio está bien: lo que faltó fue conectar el puerto.

**Ejemplo 2 · El arreglo: conectar el adaptador**

La línea vuelve a ser `PedidoRepository repositorio = new PedidoRepositoryEnMemoria();` (y vuelve su `import`). `RepartoConsola.java` queda igual que en el tema 5.

```salida
$ ./gradlew -q run
Pedido 4b72b4a9-bf56-4cd3-bb09-cf8c79611fdc, tarifa $9.000
¿Quedó guardado? true
Rechazado: El peso debe estar entre 1 y 50 kg: 51

$ ./gradlew test
PedidoServiceTest > noSeCreaUnPedidoDeMasDe50Kilos() PASSED
PedidoServiceTest > crearGuardaElPedidoYDevuelveSuTarifa() PASSED
BUILD SUCCESSFUL in 18s
```

Así queda el proyecto del capítulo: el dominio, un puerto de entrada con su servicio, dos puertos de salida, tres adaptadores y dos pruebas en verde. En el capítulo 12, Spring Boot hace el trabajo de conectar y, si falta un adaptador, no deja ni arrancar.

#### Comprueba que funciona

1. En `RepartoConsola.java`, cambia la línea del repositorio por `PedidoRepository repositorio = null;` y ejecuta `./gradlew -q run`. Debes ver: `java.lang.NullPointerException: Cannot invoke "co.reparto.pedidos.application.port.out.PedidoRepository.guardar(...)"` y `because "this.repositorio" is null`.
2. Vuelve a poner `PedidoRepository repositorio = new PedidoRepositoryEnMemoria();` con su `import` y ejecuta. Debes ver: `Pedido <un id>, tarifa $9.000`, `¿Quedó guardado? true` y la línea `Rechazado:`.
3. Ejecuta `./gradlew test`. Debes ver: las dos pruebas en `PASSED` y `BUILD SUCCESSFUL`.

**Rompe y comprueba · 2 min:** pasa `null` como `PedidoRepository` en `RepartoConsola.java` y ejecuta `./gradlew -q run`. El caso de uso fallará con `NullPointerException` al intentar guardar; vuelve a inyectar el repositorio real.

**Si no ves eso:** si en el paso 1 el compilador se queja del `import` que sobra, no es un error: el aviso desaparece al volver a usar la clase. Si en el paso 2 sale `cannot find symbol: class PedidoRepositoryEnMemoria`, falta el `import co.reparto.pedidos.adapter.out.persistence.PedidoRepositoryEnMemoria;`.

### Tema 8: CQRS: separar modelos de escritura (comandos) y lectura (consultas) · Aplicación · 40 min

#### Explicación

En sistemas con muchas pantallas de reportes y pocas escrituras, usar el mismo modelo rico de dominio para ambas tareas vuelve lentas las consultas y complica las entidades. **CQRS** (*Command Query Responsibility Segregation*) separa el lado de **comandos** (que validan invariantes y cambian estado) del lado de **consultas** (que leen proyecciones ligeras listas para pintar).

No exige dos bases de datos desde el día uno: puedes empezar separando casos de uso de escritura y vistas de lectura dentro del mismo proceso.

#### Ejemplos

```animacion
cc11-cqrs
```

`CqrsReparto.java`

```java
import java.util.*;

public class CqrsReparto {
    record CrearPedidoCmd(String ciudad, int monto) {}

    static final Map<String, Integer> proyeccionPorCiudad = new HashMap<>();

    static void ejecutarComando(CrearPedidoCmd cmd) {
        if (cmd.monto() <= 0) throw new IllegalArgumentException("El monto debe ser positivo");
        proyeccionPorCiudad.merge(cmd.ciudad(), cmd.monto(), Integer::sum);
    }

    static int consultarTotalCiudad(String ciudad) {
        return proyeccionPorCiudad.getOrDefault(ciudad, 0);
    }

    public static void main(String[] args) {
        ejecutarComando(new CrearPedidoCmd("Bogota", 12000));
        ejecutarComando(new CrearPedidoCmd("Bogota", 8000));
        System.out.println("Lectura O(1) Bogota: " + consultarTotalCiudad("Bogota"));
        try {
            ejecutarComando(new CrearPedidoCmd("Bogota", 0));
        } catch (IllegalArgumentException e) {
            System.out.println("Comando rechazado: " + e.getMessage());
        }
    }
}
```

```bash
java CqrsReparto.java
```

```salida
Lectura O(1) Bogota: 20000
Comando rechazado: El monto debe ser positivo
```

#### Comprueba que funciona

1. Ejecuta `java CqrsReparto.java` y verifica que la lectura responde `20000` en tiempo constante y el comando con `0` se rechaza.
2. **Rompe y comprueba · 2 min:** pasa `new CrearPedidoCmd("Bogota", -5000)` sin la validación `if (cmd.monto() <= 0)` y verás cómo la proyección de lectura baja incorrectamente a `15000`. Restaura la validación.

**Si no ves eso:** recuerda que CQRS solo vale la pena cuando lectura y escritura tienen formas o cargas realmente distintas; en un CRUD simple añade complejidad innecesaria.

## Autoevaluación del capítulo

```practica
id: cc11-puerto-sin
pregunta: ¿Cuál es el error común al definir casos de uso y puertos?
opciones:
- Tener demasiados casos de uso
- [x] Un puerto de salida sin ningún adaptador que lo implemente
- Usar records
- Nombrar bien las clases
pista: Un enchufe sin nada conectado.
paso: El dominio define el puerto (interface) de salida.
paso: Si nadie lo implementa, en ejecución falta la dependencia y falla.
```

```practica
id: cc11-comando
pregunta: Un objeto como CrearPedidoCommand sirve para...
opciones:
- Guardar en la base de datos
- [x] Agrupar los datos de entrada de un caso de uso en un solo objeto inmutable
- Reemplazar al dominio
- Configurar Spring
pista: Entra al caso de uso con todo lo necesario.
paso: Pasar muchos parámetros sueltos al caso de uso es frágil.
paso: Un command los agrupa en un objeto claro e inmutable.
```
