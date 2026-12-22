# Módulo 17: Probar cada capa

**Objetivo:** escribir una prueba adecuada para cada pieza de Reparto: el dominio con JUnit puro, el servicio con adaptadores falsos, el adaptador web con `@WebMvcTest`, el de persistencia con `@DataJpaTest`, el notificador HTTP con `MockRestServiceServer` y el adaptador de persistencia contra un PostgreSQL de verdad con Testcontainers.

**Vienes de:** [Módulo 16: Separar en módulos y vigilar las reglas](/curso/clean-code/16).

**Sigues con:** [Módulo 18: Proyecto final y errores comunes](/curso/clean-code/18).

**Punto de partida:** si vienes del capítulo 16, sigue con tu carpeta. Si empiezas aquí, descarga [`clean-code-reparto-cap16.zip`](/starters/clean-code-reparto-cap16.zip) (la carpeta `reparto` tal como queda al final del capítulo 16, compilada y comprobada) y descomprímela con `unzip clean-code-reparto-cap16.zip -d ~`. Las pruebas de PostgreSQL (capítulo 17) necesitan Docker abierto. Necesitas JDK 25 (capítulo 0).

**Para practicar:** el proyecto `reparto` de tres módulos del capítulo 16. Las pruebas van en `src/test/java` del módulo de la pieza que prueban. Para el tema 7 necesitas Docker instalado y encendido (`docker info` debe responder).

## Aprende construyendo

### Tema 1: Dónde estamos · Básico · 5 min

#### Explicación

El proyecto está completo y separado en módulos, pero sus únicas pruebas son `RepartoApplicationTests` (que la aplicación arranque) y las reglas de ArchUnit. Gracias a los puertos, cada pieza se puede probar sola, con la herramienta más liviana que le sirva. En este capítulo escribes una prueba por capa, de la más rápida a la más completa.

```mermaid
flowchart TB
    d["domain: JUnit puro<br/>DineroTest, PedidoTest"] --> a["application: adaptadores falsos<br/>PedidoServiceTest"]
    a --> w["adapters: @WebMvcTest, @DataJpaTest,<br/>MockRestServiceServer"]
    w --> t["adapters: Testcontainers<br/>PostgreSQL en Docker"]
    style d fill:#ffe9a8
```

#### Ejemplos

```animacion
cc17-donde-estamos
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · Lo que hay hoy**

Antes de escribir nada, ejecuta todas las pruebas del proyecto del capítulo 16:

```salida
$ find . -path "*/src/test/*" -name "*.java" | sort
./adapters/src/test/java/co/reparto/pedidos/RepartoApplicationTests.java
./adapters/src/test/java/co/reparto/pedidos/arquitectura/ArquitecturaTest.java
```


Dos archivos de prueba, los dos en `adapters`. Ni una regla del negocio está probada: si alguien cambia la tarifa, nadie se entera. Empiezas por el centro.

#### Comprueba que funciona

1. En el proyecto de tres módulos del capítulo 16 ejecuta `./gradlew :adapters:test --tests '*ArquitecturaTest'`. Debes ver: las cuatro reglas en `PASSED` y `BUILD SUCCESSFUL`.
2. Ejecuta `find . -path "*/src/test/*" -name "*.java" | sort`. Debes ver: solo dos archivos, `RepartoApplicationTests.java` y `arquitectura/ArquitecturaTest.java`, los dos dentro de `adapters`.

**Si no ves eso:** si `laWebSoloUsaPuertosDeEntrada` sale en `FAILED`, el controlador quedó pidiendo `PedidoService` del ejemplo 2 del tema 4 del capítulo 16 → vuelve a `ConsultarPedidoUseCase`. Si `find` no lista nada, la terminal no está en la raíz `reparto`, donde está `settings.gradle`.


### Tema 2: Pruebas del dominio con JUnit puro · Básico · 15 min

#### Explicación

**Qué es:** para revisar una calculadora no hace falta prender la oficina: la pruebas sola. Una **prueba unitaria del dominio** crea objetos como `Dinero` o `Pedido` con `new` (o sus métodos de fábrica) y revisa el resultado con **JUnit** y **AssertJ** (`assertThat`), sin Spring ni base de datos.

**Para qué sirve:** las reglas de Reparto (tarifa de $6.000 más $1.500 por kilo, máximo 50 kg, estados) son lo más valioso del sistema. Estas pruebas corren en milisegundos y avisan apenas alguien rompe una regla.

**Cómo se hace:** escribes `DineroTest` y `PedidoTest` en `domain/src/test/java/co/reparto/pedidos/domain/`, con `@Test` (o `@ParameterizedTest` para varios casos), y ejecutas `./gradlew :domain:test`.

#### Ejemplos

```animacion
cc17-dominio
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · Las dos primeras pruebas**

`domain/build.gradle` ya trae JUnit y AssertJ (capítulo 16). Un archivo nuevo:

`domain/src/test/java/co/reparto/pedidos/domain/DineroTest.java`

```java
package co.reparto.pedidos.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

// Prueba unitaria pura sobre el objeto de valor, sin levantar Spring ni base de datos
class DineroTest {

    @Test
    void dosDinerosConLosMismosPesosSonIguales() {
        assertThat(Dinero.pesos(6_000)).isEqualTo(Dinero.pesos(6_000));
    }

    @Test
    void noExisteDineroNegativo() {
        assertThatThrownBy(() -> Dinero.pesos(-1))
                .isInstanceOf(ReglaDeNegocioException.class);
    }
}
```

```salida
$ ./gradlew :domain:test
DineroTest > noExisteDineroNegativo() PASSED
DineroTest > dosDinerosConLosMismosPesosSonIguales() PASSED
BUILD SUCCESSFUL in 1m 47s
3 actionable tasks: 3 executed
```

Cada método con `@Test` es una prueba. `assertThatThrownBy` revisa que el código lance la excepción esperada.

**Ejemplo 2 · Una prueba con varios casos y las reglas de Pedido**

`DineroTest.java` crece con una prueba parametrizada y aparece `PedidoTest.java`:

`domain/src/test/java/co/reparto/pedidos/domain/DineroTest.java` <!-- v2 -->

```java
package co.reparto.pedidos.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class DineroTest {

    @Test
    void dosDinerosConLosMismosPesosSonIguales() {
        assertThat(Dinero.pesos(6_000)).isEqualTo(Dinero.pesos(6_000));
    }

    @Test
    void noExisteDineroNegativo() {
        assertThatThrownBy(() -> Dinero.pesos(-1))
                .isInstanceOf(ReglaDeNegocioException.class);
    }

    // @CsvSource verifica múltiples tramos de peso y tarifa con un solo método de prueba
    @ParameterizedTest
    @CsvSource({"1, 7500", "2, 9000", "10, 21000", "50, 81000"})
    void laTarifaEsBaseMasPorKilo(int kilos, long esperado) {
        Pedido pedido = Pedido.crear("Ana", new Direccion("Calle 1", "Cali"), kilos);

        assertThat(pedido.tarifa().pesos()).isEqualTo(esperado);
    }

    @Test
    void seMuestraComoPesosColombianos() {
        assertThat(Dinero.pesos(81_000)).hasToString("$81.000");
    }
}
```

`domain/src/test/java/co/reparto/pedidos/domain/PedidoTest.java`

```java
package co.reparto.pedidos.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

// Verifica invariantes y transiciones de estado directamente sobre la entidad de dominio
class PedidoTest {

    private final Direccion destino = new Direccion("Calle 80 # 15-20", "Bogotá");

    @Test
    void unPedidoNuevoNaceCreadoYConSuTarifa() {
        Pedido pedido = Pedido.crear("Ana Gómez", destino, 2);

        assertThat(pedido.estado()).isEqualTo(EstadoPedido.CREADO);
        assertThat(pedido.tarifa()).isEqualTo(Dinero.pesos(9_000));
    }

    @Test
    void noSeAceptaUnPedidoDeMasDe50Kilos() {
        assertThatThrownBy(() -> Pedido.crear("Ana Gómez", destino, 51))
                .isInstanceOf(ReglaDeNegocioException.class)
                .hasMessage("El peso debe estar entre 1 y 50 kg: 51");
    }

    @Test
    void asignarConductorLoPasaAAsignado() {
        Pedido pedido = Pedido.crear("Ana Gómez", destino, 2);

        pedido.asignarConductor("Carlos Ruiz");

        assertThat(pedido.estado()).isEqualTo(EstadoPedido.ASIGNADO);
        assertThat(pedido.conductor()).isEqualTo("Carlos Ruiz");
    }

    @Test
    void noSeEntregaUnPedidoSinConductor() {
        Pedido pedido = Pedido.crear("Ana Gómez", destino, 2);

        assertThatThrownBy(pedido::marcarEntregado)
                .isInstanceOf(ReglaDeNegocioException.class)
                .hasMessage("Solo se entrega un pedido ASIGNADO; este está CREADO");
    }
}
```

```salida
$ ./gradlew :domain:test
DineroTest > seMuestraComoPesosColombianos() PASSED
DineroTest > noExisteDineroNegativo() PASSED
DineroTest > dosDinerosConLosMismosPesosSonIguales() PASSED
DineroTest > laTarifaEsBaseMasPorKilo(int, long) > [1] "1", "7500" PASSED
DineroTest > laTarifaEsBaseMasPorKilo(int, long) > [2] "2", "9000" PASSED
DineroTest > laTarifaEsBaseMasPorKilo(int, long) > [3] "10", "21000" PASSED
DineroTest > laTarifaEsBaseMasPorKilo(int, long) > [4] "50", "81000" PASSED
PedidoTest > asignarConductorLoPasaAAsignado() PASSED
PedidoTest > noSeAceptaUnPedidoDeMasDe50Kilos() PASSED
PedidoTest > noSeEntregaUnPedidoSinConductor() PASSED
PedidoTest > unPedidoNuevoNaceCreadoYConSuTarifa() PASSED
BUILD SUCCESSFUL in 17s
3 actionable tasks: 2 executed, 1 up-to-date
```

`@CsvSource` da cuatro filas de datos (kilos y tarifa esperada) y JUnit ejecuta la prueba una vez por fila. `PedidoTest` revisa los estados y el mensaje exacto de cada regla.

**Ejemplo 3 · Una regla rota**

Alguien cambia `POR_KILO = Dinero.pesos(1_500)` por `Dinero.pesos(1_000)` en `Pedido.java`:

```salida
$ ./gradlew :domain:test
DineroTest > laTarifaEsBaseMasPorKilo(int, long) > [1] "1", "7500" FAILED
    expected: 7500L
     but was: 7000L
DineroTest > laTarifaEsBaseMasPorKilo(int, long) > [2] "2", "9000" FAILED
    expected: 9000L
     but was: 8000L
DineroTest > laTarifaEsBaseMasPorKilo(int, long) > [3] "10", "21000" FAILED
    expected: 21000L
     but was: 16000L
DineroTest > laTarifaEsBaseMasPorKilo(int, long) > [4] "50", "81000" FAILED
    expected: 81000L
     but was: 56000L
PedidoTest > unPedidoNuevoNaceCreadoYConSuTarifa() FAILED
    expected: $9.000
     but was: $8.000
> Task :domain:test FAILED
11 tests completed, 5 failed
BUILD FAILED in 15s
```

Cinco pruebas fallan y dicen qué esperaban y qué recibieron. Vuelve a `1_500` y todo queda en verde.

#### Comprueba que funciona

1. Guarda `DineroTest.java` del ejemplo 1 en `domain/src/test/java/co/reparto/pedidos/domain/` y ejecuta `./gradlew :domain:test`. Debes ver: `noExisteDineroNegativo() PASSED` y `dosDinerosConLosMismosPesosSonIguales() PASSED`.
2. Cambia `DineroTest.java` por el del ejemplo 2, agrega `PedidoTest.java` y ejecuta. Debes ver: once líneas en `PASSED`, entre ellas `[4] "50", "81000" PASSED` y `noSeEntregaUnPedidoSinConductor() PASSED`.
3. Cambia `POR_KILO` a `Dinero.pesos(1_000)` en `Pedido.java` y ejecuta. Debes ver: `11 tests completed, 5 failed`, con líneas como `expected: 9000L` y `but was: 8000L`. Vuelve a `1_500` y ejecuta: todo en `PASSED`.

**Si no ves eso:** si `:domain:test` no ejecuta ninguna prueba, las guardaste en `domain/src/main/java` en vez de `domain/src/test/java`. Si sale `package org.junit.jupiter.params does not exist`, a `domain/build.gradle` le falta `junit-jupiter` completo, que trae las pruebas parametrizadas.


### Tema 3: El servicio con adaptadores falsos · Básico · 15 min

#### Explicación

**Qué es:** para ensayar una obra de teatro, un compañero lee el papel del actor que falta. Un **adaptador falso** (fake) es ese compañero: una clase de prueba que cumple un puerto de la forma más simple, como `NotificadorFalso`, que anota los avisos en una lista en vez de enviarlos.

**Para qué sirve:** `PedidoService` coordina el dominio y los puertos. Con falsos lo pruebas completo (crear, asignar, entregar y avisar) sin base de datos ni servicio de mensajes, y puedes revisar exactamente qué aviso recibió el cliente.

**Cómo se hace:** en `application/src/test/java/.../service/` escribes `NotificadorFalso` y `PedidoRepositoryEnMemoria` (el adaptador del capítulo 11 vuelve, ahora como falso), armas el servicio con `new PedidoService(repositorio, notificador)` y ejecutas `./gradlew :application:test`.

#### Ejemplos

```animacion
cc17-servicio
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · Los dos falsos y la prueba del servicio**

Tres archivos nuevos en `application/src/test/java/co/reparto/pedidos/application/service/`:

`application/src/test/java/co/reparto/pedidos/application/service/NotificadorFalso.java`

```java
package co.reparto.pedidos.application.service;

import co.reparto.pedidos.application.port.out.Notificador;
import co.reparto.pedidos.domain.Pedido;
import java.util.ArrayList;
import java.util.List;

/** Adaptador falso: anota los avisos en vez de enviarlos. */
// Permite verificar en memoria el mensaje exacto sin hacer llamadas HTTP externas
class NotificadorFalso implements Notificador {

    final List<String> enviados = new ArrayList<>();

    @Override
    public void avisar(Pedido pedido, String mensaje) {
        enviados.add(pedido.cliente() + ": " + mensaje);
    }
}
```

`application/src/test/java/co/reparto/pedidos/application/service/PedidoRepositoryEnMemoria.java`

```java
package co.reparto.pedidos.application.service;

import co.reparto.pedidos.application.port.out.PedidoRepository;
import co.reparto.pedidos.domain.Pedido;
import co.reparto.pedidos.domain.PedidoId;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

/** Adaptador falso: guarda los pedidos en un Map. Sirve para probar sin base de datos. */
// Simula persistencia sin JPA ni H2 para ejecutar pruebas del servicio en milisegundos
class PedidoRepositoryEnMemoria implements PedidoRepository {

    private final Map<PedidoId, Pedido> pedidos = new HashMap<>();

    @Override
    public void guardar(Pedido pedido) {
        pedidos.put(pedido.id(), pedido);
    }

    @Override
    public Optional<Pedido> buscar(PedidoId id) {
        return Optional.ofNullable(pedidos.get(id));
    }

    int cantidad() {
        return pedidos.size();
    }
}
```

`application/src/test/java/co/reparto/pedidos/application/service/PedidoServiceTest.java`

```java
package co.reparto.pedidos.application.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import co.reparto.pedidos.application.port.in.AsignarConductorCommand;
import co.reparto.pedidos.application.port.in.CrearPedidoCommand;
import co.reparto.pedidos.application.port.in.PedidoCreado;
import co.reparto.pedidos.domain.Dinero;
import co.reparto.pedidos.domain.EstadoPedido;
import co.reparto.pedidos.domain.PedidoId;
import co.reparto.pedidos.domain.PedidoNoEncontradoException;
import org.junit.jupiter.api.Test;

// Prueba de aplicación con dobles falsos en memoria, sin Spring ni Mockito
class PedidoServiceTest {

    private final PedidoRepositoryEnMemoria repositorio = new PedidoRepositoryEnMemoria();
    private final NotificadorFalso notificador = new NotificadorFalso();
    private final PedidoService servicio = new PedidoService(repositorio, notificador);

    @Test
    void crearGuardaElPedidoYDevuelveSuTarifa() {
        PedidoCreado creado = servicio.crear(
                new CrearPedidoCommand("Ana Gómez", "Calle 80 # 15-20", "Bogotá", 2));

        assertThat(creado.tarifa()).isEqualTo(Dinero.pesos(9_000));
        assertThat(repositorio.cantidad()).isEqualTo(1);
    }

    @Test
    void entregarAvisaAlCliente() {
        PedidoId id = servicio.crear(
                new CrearPedidoCommand("Ana Gómez", "Calle 80 # 15-20", "Bogotá", 2)).id();
        servicio.asignar(new AsignarConductorCommand(id, "Carlos Ruiz"));

        servicio.marcarEntregado(id);

        assertThat(servicio.consultar(id).estado()).isEqualTo(EstadoPedido.ENTREGADO);
        assertThat(notificador.enviados)
                .containsExactly("Ana Gómez: Tu pedido fue entregado en Calle 80 # 15-20, Bogotá");
    }

    @Test
    void unPedidoQueNoExisteDaError() {
        PedidoId inventado = PedidoId.de("00000000-0000-0000-0000-000000000001");

        assertThatThrownBy(() -> servicio.marcarEntregado(inventado))
                .isInstanceOf(PedidoNoEncontradoException.class)
                .hasMessage("No existe el pedido 00000000-0000-0000-0000-000000000001");
    }
}
```

```salida
$ ./gradlew :application:test
PedidoServiceTest > crearGuardaElPedidoYDevuelveSuTarifa() PASSED
PedidoServiceTest > unPedidoQueNoExisteDaError() PASSED
PedidoServiceTest > entregarAvisaAlCliente() PASSED
BUILD SUCCESSFUL in 21s
5 actionable tasks: 5 executed
```

Ni Spring ni Mockito: solo `new`. `entregarAvisaAlCliente` recorre el ciclo completo y revisa el texto exacto del aviso. Esto es posible porque `PedidoService` recibe sus puertos por el constructor.

#### Comprueba que funciona

1. Guarda `NotificadorFalso.java`, `PedidoRepositoryEnMemoria.java` y `PedidoServiceTest.java` en `application/src/test/java/co/reparto/pedidos/application/service/` y ejecuta `./gradlew :application:test`. Debes ver: `crearGuardaElPedidoYDevuelveSuTarifa() PASSED`, `unPedidoQueNoExisteDaError() PASSED` y `entregarAvisaAlCliente() PASSED`.
2. Abre `PedidoServiceTest.java` y busca en `entregarAvisaAlCliente` las dos aserciones del final. Debes ver: una que revisa `EstadoPedido.ENTREGADO` y otra que revisa `notificador.enviados`, el texto exacto del aviso. La prueba usa solo `new`, sin Spring ni Mockito.

**Si no ves eso:** si sale `package org.junit.jupiter.api does not exist`, a `application/build.gradle` le faltan las líneas de JUnit del capítulo 16. Si los falsos no compilan con `does not override`, al método `avisar` o `guardar` le falta `public`.


### Tema 4: El adaptador web con @WebMvcTest · Intermedio · 20 min

#### Explicación

**Qué es:** para probar al mesero no hace falta la cocina: alguien finge ser el cocinero. **`@WebMvcTest`** levanta solo la parte web de Spring (el controlador, Jackson, `ErroresWeb`), y **`@MockitoBean`** pone un **doble** (mock) en lugar de cada caso de uso; con `given(...).willReturn(...)` le dices qué responder. **`MockMvcTester`** hace las peticiones HTTP sin servidor.

**Para qué sirve:** revisas lo que es del adaptador web: la URL, el código HTTP, la forma del JSON y la traducción de errores (`422`), sin dominio ni base de datos.

**Cómo se hace:** escribes `PedidoControllerTest` con `@WebMvcTest(PedidoController.class)`, un `@MockitoBean` por cada puerto de entrada que pide el controlador y pruebas con `mvc.post()`.

#### Ejemplos

```animacion
cc17-webmvctest
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · Falta un @MockitoBean**

Este es el error que más aparece. La prueba declara tres de los cuatro casos de uso que pide el constructor de `PedidoController`:

`adapters/src/test/java/co/reparto/pedidos/adapter/in/web/PedidoControllerTest.java`

```java
package co.reparto.pedidos.adapter.in.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;

import co.reparto.pedidos.application.port.in.AsignarConductorUseCase;
import co.reparto.pedidos.application.port.in.CrearPedidoUseCase;
import co.reparto.pedidos.application.port.in.MarcarEntregadoUseCase;
import co.reparto.pedidos.application.port.in.PedidoCreado;
import co.reparto.pedidos.domain.Dinero;
import co.reparto.pedidos.domain.PedidoId;
import co.reparto.pedidos.domain.ReglaDeNegocioException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

// @WebMvcTest levanta solo la capa web (controlador, JSON y ErroresWeb), sin servicios ni JPA
@WebMvcTest(PedidoController.class)
class PedidoControllerTest {

    @Autowired
    MockMvcTester mvc;

    // Faltante intencional de ConsultarPedidoUseCase para mostrar que Spring exige todos los puertos del constructor
    @MockitoBean
    CrearPedidoUseCase crearPedido;
    @MockitoBean
    AsignarConductorUseCase asignarConductor;
    @MockitoBean
    MarcarEntregadoUseCase marcarEntregado;

    @Test
    void postPedidosResponde201ConElIdYLaTarifa() {
        PedidoId id = PedidoId.de("7f1c3c1e-0d6a-4a8e-9a39-2f6a1d2b5c11");
        given(crearPedido.crear(any())).willReturn(new PedidoCreado(id, Dinero.pesos(9_000)));

        var respuesta = mvc.post().uri("/pedidos")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"cliente":"Ana Gómez","calle":"Calle 80 # 15-20","ciudad":"Bogotá","pesoKg":2}
                        """);

        assertThat(respuesta).hasStatus(HttpStatus.CREATED)
                .bodyJson().isLenientlyEqualTo("""
                        {"id":"7f1c3c1e-0d6a-4a8e-9a39-2f6a1d2b5c11","tarifa":9000}
                        """);
    }

    @Test
    void unaReglaRotaRespondeConEl422() {
        given(crearPedido.crear(any()))
                .willThrow(new ReglaDeNegocioException("El peso debe estar entre 1 y 50 kg: 80"));

        var respuesta = mvc.post().uri("/pedidos")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"cliente":"Ana Gómez","calle":"Calle 80 # 15-20","ciudad":"Bogotá","pesoKg":80}
                        """);

        assertThat(respuesta).hasStatus(HttpStatus.UNPROCESSABLE_CONTENT)
                .bodyJson().extractingPath("$.detail")
                .isEqualTo("El peso debe estar entre 1 y 50 kg: 80");
    }
}
```

```salida
$ ./gradlew :adapters:test --tests '*PedidoControllerTest'
PedidoControllerTest > postPedidosResponde201ConElIdYLaTarifa() FAILED
        org.springframework.beans.factory.UnsatisfiedDependencyException: Error creating bean with name 'pedidoController' defined in file [~/reparto/adapters/build/classes/java/main/co/reparto/pedidos/adapter/in/web/PedidoController.class]: Unsatisfied dependency expressed through constructor parameter 3: No qualifying bean of type 'co.reparto.pedidos.application.port.in.ConsultarPedidoUseCase' available: expected at least 1 bean which qualifies as autowire candidate. Dependency annotations: {}
            org.springframework.beans.factory.NoSuchBeanDefinitionException: No qualifying bean of type 'co.reparto.pedidos.application.port.in.ConsultarPedidoUseCase' available: expected at least 1 bean which qualifies as autowire candidate. Dependency annotations: {}
PedidoControllerTest > unaReglaRotaRespondeConEl422() FAILED
> Task :adapters:test FAILED
6 tests completed, 2 failed
BUILD FAILED in 2m 22s
```

`@WebMvcTest` no carga `PedidoConfig` ni `PedidoService`: solo la web. Todo lo que el controlador pida tiene que estar como `@MockitoBean`. (El conteo de `tests completed` incluye las cuatro reglas de ArchUnit del capítulo 16: en este módulo se ejecutan siempre, aunque uses `--tests`.)

**Ejemplo 2 · Los cuatro dobles**

Se agrega el `@MockitoBean` que faltaba (y su `import`):

`adapters/src/test/java/co/reparto/pedidos/adapter/in/web/PedidoControllerTest.java` <!-- v2 -->

```java
package co.reparto.pedidos.adapter.in.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;

import co.reparto.pedidos.application.port.in.AsignarConductorUseCase;
import co.reparto.pedidos.application.port.in.ConsultarPedidoUseCase;
import co.reparto.pedidos.application.port.in.CrearPedidoUseCase;
import co.reparto.pedidos.application.port.in.MarcarEntregadoUseCase;
import co.reparto.pedidos.application.port.in.PedidoCreado;
import co.reparto.pedidos.domain.Dinero;
import co.reparto.pedidos.domain.PedidoId;
import co.reparto.pedidos.domain.ReglaDeNegocioException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

// Declara un @MockitoBean por cada puerto de entrada para aislar rutas HTTP, JSON y ErroresWeb
@WebMvcTest(PedidoController.class)
class PedidoControllerTest {

    @Autowired
    MockMvcTester mvc;

    @MockitoBean
    CrearPedidoUseCase crearPedido;
    @MockitoBean
    AsignarConductorUseCase asignarConductor;
    @MockitoBean
    MarcarEntregadoUseCase marcarEntregado;
    @MockitoBean
    ConsultarPedidoUseCase consultarPedido;

    @Test
    void postPedidosResponde201ConElIdYLaTarifa() {
        PedidoId id = PedidoId.de("7f1c3c1e-0d6a-4a8e-9a39-2f6a1d2b5c11");
        given(crearPedido.crear(any())).willReturn(new PedidoCreado(id, Dinero.pesos(9_000)));

        var respuesta = mvc.post().uri("/pedidos")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"cliente":"Ana Gómez","calle":"Calle 80 # 15-20","ciudad":"Bogotá","pesoKg":2}
                        """);

        assertThat(respuesta).hasStatus(HttpStatus.CREATED)
                .bodyJson().isLenientlyEqualTo("""
                        {"id":"7f1c3c1e-0d6a-4a8e-9a39-2f6a1d2b5c11","tarifa":9000}
                        """);
    }

    @Test
    void unaReglaRotaRespondeConEl422() {
        given(crearPedido.crear(any()))
                .willThrow(new ReglaDeNegocioException("El peso debe estar entre 1 y 50 kg: 80"));

        var respuesta = mvc.post().uri("/pedidos")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"cliente":"Ana Gómez","calle":"Calle 80 # 15-20","ciudad":"Bogotá","pesoKg":80}
                        """);

        assertThat(respuesta).hasStatus(HttpStatus.UNPROCESSABLE_CONTENT)
                .bodyJson().extractingPath("$.detail")
                .isEqualTo("El peso debe estar entre 1 y 50 kg: 80");
    }
}
```

```salida
$ ./gradlew :adapters:test --tests '*PedidoControllerTest'
PedidoControllerTest > postPedidosResponde201ConElIdYLaTarifa() PASSED
PedidoControllerTest > unaReglaRotaRespondeConEl422() PASSED
BUILD SUCCESSFUL in 1m 44s
8 actionable tasks: 2 executed, 6 up-to-date
```

La primera prueba revisa el `201` y el JSON plano; la segunda, que una `ReglaDeNegocioException` sale como `422` con su `detail`, gracias a `ErroresWeb`.

#### Comprueba que funciona

1. Guarda `PedidoControllerTest.java` del ejemplo 1 (con tres `@MockitoBean`) y ejecuta `./gradlew :adapters:test --tests '*PedidoControllerTest'`. Debes ver: `FAILED` en las dos pruebas y `No qualifying bean of type 'co.reparto.pedidos.application.port.in.ConsultarPedidoUseCase' available`.
2. Cambia la prueba por la del ejemplo 2, con el cuarto `@MockitoBean`, y ejecuta lo mismo. Debes ver: `postPedidosResponde201ConElIdYLaTarifa() PASSED`, `unaReglaRotaRespondeConEl422() PASSED` y `BUILD SUCCESSFUL`.

**Si no ves eso:** si el error del paso 1 nombra otro caso de uso, el `@MockitoBean` que falta es ese → agrega uno por cada parámetro del constructor de `PedidoController`. Si la prueba del `422` falla con `500`, `ErroresWeb` no está en el paquete `adapter.in.web` y `@WebMvcTest` no lo carga.


### Tema 5: El adaptador de persistencia con @DataJpaTest · Intermedio · 15 min

#### Explicación

**Qué es:** para probar el archivador no hace falta abrir la tienda: solo el archivador y una ficha. **`@DataJpaTest`** levanta solo JPA, Spring Data y una base H2 en memoria; **`@Import`** agrega tu adaptador y **`TestEntityManager`** permite vaciar el caché de JPA.

**Para qué sirve:** el mapeo `Pedido` ↔ `PedidoJpaEntity` es donde se pierden datos sin que nadie lo note (un campo olvidado, el estado mal convertido). Esta prueba guarda un pedido, lo lee desde la tabla y compara campo por campo.

**Cómo se hace:** escribes `PedidoPersistenceAdapterTest` con `@DataJpaTest` e `@Import(PedidoPersistenceAdapter.class)`; guardas, llamas `em.flush()` y `em.clear()`, buscas y comparas con `assertThat`.

#### Ejemplos

```animacion
cc17-datajpatest
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · Guardar y leer el mismo pedido**

`adapters/build.gradle` ya trae `spring-boot-starter-data-jpa-test` (capítulo 14). Un archivo nuevo en el mismo paquete que el adaptador, porque el adaptador no es público:

`adapters/src/test/java/co/reparto/pedidos/adapter/out/persistence/PedidoPersistenceAdapterTest.java`

```java
package co.reparto.pedidos.adapter.out.persistence;

import static org.assertj.core.api.Assertions.assertThat;

import co.reparto.pedidos.domain.Direccion;
import co.reparto.pedidos.domain.EstadoPedido;
import co.reparto.pedidos.domain.Pedido;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.context.annotation.Import;

// @DataJpaTest carga solo JPA/H2; @Import suma el adaptador porque no es un repositorio Spring Data
@DataJpaTest
@Import(PedidoPersistenceAdapter.class)
class PedidoPersistenceAdapterTest {

    @Autowired
    PedidoPersistenceAdapter adaptador;

    @Autowired
    TestEntityManager em;

    @Test
    void guardaYLeeElMismoPedido() {
        Pedido pedido = Pedido.crear("Ana Gómez", new Direccion("Calle 80 # 15-20", "Bogotá"), 2);
        pedido.asignarConductor("Carlos Ruiz");

        adaptador.guardar(pedido);
        // flush + clear vacía la caché de primer nivel para forzar SQL real y probar aDominio()
        em.flush();
        em.clear();
        Pedido leido = adaptador.buscar(pedido.id()).orElseThrow();

        assertThat(leido).isEqualTo(pedido);
        assertThat(leido.estado()).isEqualTo(EstadoPedido.ASIGNADO);
        assertThat(leido.destino()).isEqualTo(pedido.destino());
        assertThat(leido.conductor()).isEqualTo("Carlos Ruiz");
    }
}
```

```salida
$ ./gradlew :adapters:test --tests '*PedidoPersistenceAdapterTest'
PedidoPersistenceAdapterTest > guardaYLeeElMismoPedido() PASSED
BUILD SUCCESSFUL in 1m 33s
8 actionable tasks: 2 executed, 6 up-to-date
```

Sin `em.clear()`, `buscar` devolvería el objeto que JPA ya tenía en memoria y la prueba no revisaría el mapeo. Con él, `aDominio` arma el pedido desde la fila de la tabla.

#### Comprueba que funciona

1. Guarda `PedidoPersistenceAdapterTest.java` en `adapters/src/test/java/co/reparto/pedidos/adapter/out/persistence/` y ejecuta `./gradlew :adapters:test --tests '*PedidoPersistenceAdapterTest'`. Debes ver: `PedidoPersistenceAdapterTest > guardaYLeeElMismoPedido() PASSED` y `BUILD SUCCESSFUL`.
2. Abre la prueba y busca la línea `em.clear()`. Debes ver: que está antes de llamar a `buscar`, y que después vienen las aserciones sobre `leido.estado()`, `leido.destino()` y `leido.conductor()`. Sin ese `clear`, la prueba no pasaría por el mapeo de la tabla.

**Si no ves eso:** si el compilador dice que `PedidoPersistenceAdapter` no es pública y no se puede usar, la prueba quedó en otro paquete → debe estar en `co.reparto.pedidos.adapter.out.persistence`, igual que el adaptador. Si falla en `leido.conductor()` con `null`, `aEntidad` o `aDominio` no copian el conductor en el mapeo.


### Tema 6: El adaptador HTTP con MockRestServiceServer · Intermedio · 15 min

#### Explicación

**Qué es:** para practicar una llamada telefónica importante, un amigo contesta y finge ser la empresa. **`MockRestServiceServer`** es ese amigo: se engancha al `RestClient`, recibe las peticiones sin que salgan a la red, revisa que sean las esperadas y responde lo que le digas.

**Para qué sirve:** `NotificadorRestClient` debe enviar `POST /mensajes` con el JSON exacto que pide el servicio de mensajes. Lo pruebas sin levantar ese servicio, y también simulas que falle con un `500`.

**Cómo se hace:** creas un `RestClient.Builder`, lo atas con `MockRestServiceServer.bindTo(builder).build()`, construyes el adaptador con `builder.build()`, declaras con `expect(...)` y `andRespond(...)` qué debe pasar, y terminas con `verify()`.

#### Ejemplos

```animacion
cc17-mockrest
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · El mensaje correcto y el servicio que falla**

Un archivo nuevo en el paquete del notificador:

`adapters/src/test/java/co/reparto/pedidos/adapter/out/notificacion/NotificadorRestClientTest.java`

```java
package co.reparto.pedidos.adapter.out.notificacion;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import co.reparto.pedidos.domain.Direccion;
import co.reparto.pedidos.domain.Pedido;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.RestClient;

// MockRestServiceServer intercepta RestClient para validar URL, JSON y errores sin red real
class NotificadorRestClientTest {

    private final RestClient.Builder builder = RestClient.builder().baseUrl("https://mensajes.ejemplo.co");
    private final MockRestServiceServer servidor = MockRestServiceServer.bindTo(builder).build();
    private final NotificadorRestClient notificador = new NotificadorRestClient(builder.build());
    private final Pedido pedido =
            Pedido.crear("Ana Gómez", new Direccion("Calle 80 # 15-20", "Bogotá"), 2);

    @Test
    void enviaElMensajeAlServicioExterno() {
        servidor.expect(requestTo("https://mensajes.ejemplo.co/mensajes"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(content().json("""
                        {"destinatario":"Ana Gómez","texto":"Tu pedido fue entregado"}
                        """))
                .andRespond(withSuccess());

        notificador.avisar(pedido, "Tu pedido fue entregado");

        servidor.verify();
    }

    @Test
    void siElServicioFallaLanzaUnaExcepcionHttp() {
        servidor.expect(requestTo("https://mensajes.ejemplo.co/mensajes"))
                .andRespond(withServerError());

        assertThatThrownBy(() -> notificador.avisar(pedido, "Tu pedido fue entregado"))
                .isInstanceOf(HttpServerErrorException.class)
                .hasMessageStartingWith("500 Internal Server Error");
    }
}
```

```salida
$ ./gradlew :adapters:test --tests '*NotificadorRestClientTest'
NotificadorRestClientTest > siElServicioFallaLanzaUnaExcepcionHttp() PASSED
NotificadorRestClientTest > enviaElMensajeAlServicioExterno() PASSED
BUILD SUCCESSFUL in 41s
8 actionable tasks: 2 executed, 6 up-to-date
```

La primera prueba falla si cambian la URL, el método o el JSON. La segunda muestra qué recibe quien llama al adaptador cuando el servicio de mensajes responde `500`: una `HttpServerErrorException`.

#### Comprueba que funciona

1. Guarda `NotificadorRestClientTest.java` en `adapters/src/test/java/co/reparto/pedidos/adapter/out/notificacion/` y ejecuta `./gradlew :adapters:test --tests '*NotificadorRestClientTest'`. Debes ver: `siElServicioFallaLanzaUnaExcepcionHttp() PASSED`, `enviaElMensajeAlServicioExterno() PASSED` y `BUILD SUCCESSFUL`.
2. Abre la prueba y busca `siElServicioFallaLanzaUnaExcepcionHttp`. Debes ver: `assertThatThrownBy(() -> notificador.avisar(pedido, "Tu pedido fue entregado"))` y, unas líneas más abajo, `.isInstanceOf(HttpServerErrorException.class)`: eso es lo que recibe quien llama al adaptador cuando el servicio responde `500`.

**Si no ves eso:** si `enviaElMensajeAlServicioExterno` falla con un error de que no se esperaba la petición, la URL o el JSON de la prueba no coinciden con los de `NotificadorRestClient` → copia de la prueba el texto exacto, con `/mensajes` y las mismas tildes. Si la prueba no compila, falta el `import` de `MockRestServiceServer`.


### Tema 7: Testcontainers con un PostgreSQL de verdad · Avanzado · 25 min

#### Explicación

**Qué es:** antes de abrir una sucursal, haces un simulacro en un local igual al de verdad. **Testcontainers** es una librería que, durante una prueba, arranca un **contenedor** de Docker (aquí, PostgreSQL 17), lo conecta a la prueba y lo borra al terminar. **`@ServiceConnection`** le pasa a Spring la URL, el usuario y la clave de ese contenedor.

**Para qué sirve:** H2 se parece a PostgreSQL, pero no es igual (tipos de columna, SQL). Si Reparto usa PostgreSQL en producción, esta prueba demuestra que el adaptador funciona contra ese motor real, en tu computador y sin instalarlo.

**Cómo se hace:** agregas las dependencias de Testcontainers y el driver de PostgreSQL a `adapters/build.gradle`; escribes `PedidoPostgresTest` con `@Testcontainers`, `@Container`, `@ServiceConnection` y `@AutoConfigureTestDatabase(replace = NONE)`, y le pides a Hibernate que cree las tablas con `ddl-auto=create-drop`.

#### Ejemplos

```animacion
cc17-testcontainers
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · El primer intento: la tabla no existe**

Docker debe estar encendido. Cambia `adapters/build.gradle` (cuatro líneas nuevas) y agrega la prueba:

`adapters/build.gradle`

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
    testImplementation 'com.tngtech.archunit:archunit-junit5:1.5.1'
    // Integra Testcontainers con Spring Boot (@ServiceConnection) y levanta PostgreSQL real en Docker
    testImplementation 'org.springframework.boot:spring-boot-testcontainers'
    testImplementation 'org.testcontainers:testcontainers-junit-jupiter'
    testImplementation 'org.testcontainers:testcontainers-postgresql'
    // Driver JDBC necesario solo para conectar con el contenedor PostgreSQL durante las pruebas
    testRuntimeOnly 'org.postgresql:postgresql'
    testRuntimeOnly 'org.junit.platform:junit-platform-launcher'
}
```

`adapters/src/test/java/co/reparto/pedidos/adapter/out/persistence/PedidoPostgresTest.java`

```java
package co.reparto.pedidos.adapter.out.persistence;

import static org.assertj.core.api.Assertions.assertThat;

import co.reparto.pedidos.domain.Direccion;
import co.reparto.pedidos.domain.Pedido;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Import;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

@DataJpaTest
// Desactiva el reemplazo automático por H2 para probar contra el contenedor PostgreSQL real
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Testcontainers
@Import(PedidoPersistenceAdapter.class)
class PedidoPostgresTest {

    // @ServiceConnection inyecta automáticamente URL, usuario y clave del contenedor en Spring Boot
    @Container
    @ServiceConnection
    static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17-alpine");

    @Autowired
    PedidoPersistenceAdapter adaptador;

    @Test
    void guardaYLeeEnUnPostgresDeVerdad() {
        Pedido pedido = Pedido.crear("Ana Gómez", new Direccion("Calle 80 # 15-20", "Bogotá"), 2);

        adaptador.guardar(pedido);

        assertThat(adaptador.buscar(pedido.id())).contains(pedido);
    }
}
```

```salida
$ ./gradlew :adapters:test --tests '*PedidoPostgresTest'
PedidoPostgresTest > guardaYLeeEnUnPostgresDeVerdad() FAILED
    org.springframework.dao.InvalidDataAccessResourceUsageException: JDBC exception executing SQL [ERROR: relation "pedidos" does not exist
5 tests completed, 1 failed
BUILD FAILED in 1m 7s
```

El contenedor arrancó y Spring se conectó, pero `relation "pedidos" does not exist`. Con H2, Spring Boot crea las tablas solo porque es una base embebida; con una base de verdad, como PostgreSQL, no lo hace: allá las tablas las crea quien administra la base (o una herramienta de migraciones como Flyway).

**Ejemplo 2 · Crear las tablas para la prueba**

Solo cambia la anotación `@DataJpaTest`: le pide a Hibernate que cree las tablas al empezar y las borre al terminar.

`adapters/src/test/java/co/reparto/pedidos/adapter/out/persistence/PedidoPostgresTest.java` <!-- v2 -->

```java
package co.reparto.pedidos.adapter.out.persistence;

import static org.assertj.core.api.Assertions.assertThat;

import co.reparto.pedidos.domain.Direccion;
import co.reparto.pedidos.domain.Pedido;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Import;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

// Crea el esquema al iniciar la prueba porque en una BD real Spring no genera tablas automáticamente
@DataJpaTest(properties = "spring.jpa.hibernate.ddl-auto=create-drop")
// Evita sustituir PostgreSQL por H2 para validar tipos SQL reales (UUID, enum)
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Testcontainers
@Import(PedidoPersistenceAdapter.class)
class PedidoPostgresTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17-alpine");

    @Autowired
    PedidoPersistenceAdapter adaptador;

    @Test
    void guardaYLeeEnUnPostgresDeVerdad() {
        Pedido pedido = Pedido.crear("Ana Gómez", new Direccion("Calle 80 # 15-20", "Bogotá"), 2);

        adaptador.guardar(pedido);

        assertThat(adaptador.buscar(pedido.id())).contains(pedido);
    }
}
```

```salida
$ ./gradlew :adapters:test --tests '*PedidoPostgresTest'
PedidoPostgresTest > guardaYLeeEnUnPostgresDeVerdad() PASSED
BUILD SUCCESSFUL in 3m 4s
```

El mismo adaptador, el mismo mapeo, otra base de datos. La primera vez tarda más: si Docker no tiene la imagen `postgres:17-alpine`, Testcontainers la descarga.

**Ejemplo 3 · Lo que pasó por dentro**

Con `-i` (`--info`), Gradle muestra también lo que imprimen las pruebas. Estas son las líneas de Testcontainers:

```salida
$ ./gradlew :adapters:test --tests '*PedidoPostgresTest' -i
22:16:10.713 [Test worker] INFO org.testcontainers.DockerClientFactory -- Testcontainers version: 2.0.5
22:16:11.695 [Test worker] INFO org.testcontainers.dockerclient.DockerClientProviderStrategy -- Found Docker environment with local Unix socket (unix:///var/run/docker.sock)
22:16:12.209 [Test worker] INFO tc.testcontainers/ryuk:0.14.0 -- Creating container for image: testcontainers/ryuk:0.14.0
22:16:13.286 [Test worker] INFO tc.testcontainers/ryuk:0.14.0 -- Container testcontainers/ryuk:0.14.0 started in PT1.076540807S
22:16:13.313 [Test worker] INFO org.testcontainers.utility.RyukResourceReaper -- Ryuk started - will monitor and terminate Testcontainers containers on JVM exit
22:16:13.701 [Test worker] INFO tc.postgres:17-alpine -- Creating container for image: postgres:17-alpine
22:16:14.840 [Test worker] INFO tc.postgres:17-alpine -- Container postgres:17-alpine started in PT1.138352649S
22:16:14.841 [Test worker] INFO tc.postgres:17-alpine -- Container is started (JDBC URL: jdbc:postgresql://localhost:32777/test?loggerLevel=OFF)
```

Testcontainers encontró Docker, arrancó Ryuk (el contenedor que limpia al final), creó el contenedor de `postgres:17-alpine` y le entregó a Spring su URL. Al terminar la prueba, los contenedores se borran solos.

#### Comprueba que funciona

1. Ejecuta `docker info`. Debes ver: que responde con la información del servidor de Docker, sin error de conexión.
2. Cambia `adapters/build.gradle`, guarda `PedidoPostgresTest.java` del ejemplo 1 y ejecuta `./gradlew :adapters:test --tests '*PedidoPostgresTest'`. Debes ver: `guardaYLeeEnUnPostgresDeVerdad() FAILED` y `ERROR: relation "pedidos" does not exist`.
3. Cambia la anotación por `@DataJpaTest(properties = "spring.jpa.hibernate.ddl-auto=create-drop")` y ejecuta lo mismo. Debes ver: `PedidoPostgresTest > guardaYLeeEnUnPostgresDeVerdad() PASSED`.
4. Ejecuta el mismo comando con `-i` al final. Debes ver: `Found Docker environment`, `Creating container for image: postgres:17-alpine` y `Container is started (JDBC URL: jdbc:postgresql://localhost:...`.

**Si no ves eso:** si la prueba falla con un error de que no encuentra un entorno de Docker válido, Docker está apagado → abre Docker Desktop, espera a que diga que está corriendo y repite. Si la primera ejecución se demora varios minutos, está descargando la imagen `postgres:17-alpine`: espera a que termine.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: cc17-webmvc
pregunta: ¿Qué anotación prueba SOLO el adaptador web (controladores) sin levantar toda la aplicación?
texto: @WebMvcTest
texto: WebMvcTest
pista: Carga solo la capa web.
paso: Levantar todo para probar un controlador es lento.
paso: @WebMvcTest carga solo la capa web y simula el resto.
```

```practica
id: cc17-testcontainers
pregunta: Para probar el adaptador de persistencia contra un PostgreSQL REAL (no H2), ¿qué se usa?
texto: Testcontainers
pista: Levanta la base de datos real en un contenedor durante la prueba.
paso: H2 no se comporta igual que PostgreSQL en todo.
paso: Testcontainers arranca un PostgreSQL real en Docker para la prueba.
```
