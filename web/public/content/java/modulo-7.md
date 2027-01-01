# Módulo 7: Dobles de prueba y aislamiento con Mockito

**Al terminar podrás** probar una clase sin llamar de verdad a los servicios externos que usa.

**Vienes de:** [Módulo 6: Pruebas unitarias modernas con JUnit 5](/curso/java/6).

**Sigues con:** [Módulo 8: Persistencia SQL directa con JDBC y transacciones ACID](/curso/java/8).

## Aprende construyendo

### Tema 1: Por qué aislar fronteras externas y configurar @ExtendWith(MockitoExtension.class) · Integración · 65 min

#### Explicación

`ProcesadorPedido` cobra con una pasarela de pagos y envía correos. En una prueba no quieres cobrar ni enviar nada de verdad.

Un **mock** es un objeto falso que cumple la misma interfaz: responde lo que tú le indiques y anota las llamadas que recibió. La librería es **Mockito**.

- `@ExtendWith(MockitoExtension.class)` sobre la clase de prueba activa Mockito.
- `@Mock` sobre un campo crea el objeto falso.

#### Ejemplos

```animacion
j07-mockito-setup
```

[Laboratorio visual interactivo: Gradle, JUnit 5 y dobles con Mockito](/visuals/temas/java/modulo-15-build-testing.html)

#### Comprueba que funciona

1. Verifica que `dominio/build.gradle.kts` declara `mockito-core:5.24.0` y `mockito-junit-jupiter:5.24.0`.
2. Ejecuta `./gradlew :dominio:test --tests "*ProcesadorPedidoTest" --info` y observa cómo carga el test sin tocar ninguna red externa.
3. **Rompe y comprueba · 2 min:** comenta temporalmente `@ExtendWith(MockitoExtension.class)` en `ProcesadorPedidoTest.java`, vuelve a correr el comando y observa el fallo de `NullPointerException` sobre `this.pasarelaPago`; luego restaura la anotación.

---

### Tema 2: Stubbing estricto con when/thenReturn y simulación de fallos con thenThrow · Integración · 70 min

#### Explicación

Un mock recién creado no hace nada: devuelve `null`, `0` o `false`. Le indicas qué responder (esto se llama *stubbing*):

`when(pasarelaPago.cobrar("ana@aurora.co", 1071L)).thenReturn("TX-9001")`

Se lee: «cuando le pidan cobrar eso, responde `TX-9001`».

Con **`thenThrow(new PagoRechazadoException("Fondos insuficientes"))`** simulas que el pago falla y compruebas que tu programa devuelve el stock.

Mockito avisa con un error si preparas una respuesta que nadie usa.

#### Ejemplos

```animacion
j07-mockito-stubbing
```

**Fallo real capturado al entrenar un monto distinto (`9999L` en vez de `1071L`):**

```salida
ProcesadorPedido: aislamiento de pasarela y notificador con Mockito > cuando la pasarela aprueba, descuenta stock real y envía el recibo exacto FAILED
    org.mockito.exceptions.misusing.PotentialStubbingProblem at ProcesadorPedidoTest.java:58
```

#### Comprueba que funciona

1. Comprueba el flujo matemático de `confirmaPedidoYEnviaRecibo`: `1000L` con cupón `AURORA10` (`900L`) + IVA 19% (`171L`) = `1071L`.
2. Ejecuta `./gradlew :dominio:test --tests "*ProcesadorPedidoTest"` y valida que pasan tanto el cobro aprobado como el rechazo bancario con reversión de inventario (`5 -> 5`).
3. **Rompe y comprueba · 2 min:** cambia temporalmente `1071L` por `9999L` en `when(pasarelaPago.cobrar("ana@aurora.co", ...))`, ejecuta el test y verifica el `PotentialStubbingProblem` reportado por Mockito estricto antes de restaurar `1071L`.

---

### Tema 3: Verificar interacciones con verify, times, never y ArgumentCaptor · Integración · 70 min

#### Explicación

Cuando un método no devuelve nada (`void`), como enviar un recibo, compruebas **que se llamó**:

- `verify(mock, times(1))`: se llamó una vez.
- `verify(mock, never())`: ese método nunca se llamó.
- `verifyNoInteractions(mock)`: no se usó para nada.

Si además quieres revisar **qué** recibió, **`ArgumentCaptor`** guarda el objeto que le pasaron para que compruebes sus datos.

#### Ejemplos

```animacion
j07-mockito-verify
```

**Archivo — `dominio/src/test/java/com/aurora/dominio/ProcesadorPedidoTest.java`:**

<details>
<summary>Red de seguridad: comparar con el archivo completo — ProcesadorPedidoTest.java</summary>

```java
package com.aurora.dominio;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@DisplayName("ProcesadorPedido: aislamiento de pasarela y notificador con Mockito")
class ProcesadorPedidoTest {

    @Mock
    private PasarelaPago pasarelaPago;

    @Mock
    private NotificadorCliente notificador;

    private InventarioMemoria inventarioReal;
    private ProcesadorPedido procesador;
    private Producto cafe;

    @BeforeEach
    void configurarColaboradores() {
        inventarioReal = new InventarioMemoria();
        inventarioReal.registrarStock("CAF-001", 5);
        cafe = new Producto("CAF-001", "Café de Origen", 1000L);

        // Usamos el dominio real (InventarioMemoria y CalculadoraPedido) y mockeamos solo fronteras externas
        procesador = new ProcesadorPedido(
                inventarioReal,
                new CalculadoraPedido(),
                pasarelaPago,
                notificador
        );
    }

    @Test
    @DisplayName("cuando la pasarela aprueba, descuenta stock real y envía el recibo exacto")
    void confirmaPedidoYEnviaRecibo() {
        when(pasarelaPago.cobrar("ana@aurora.co", 1071L)).thenReturn("TX-9001");

        Recibo recibo = procesador.confirmar(
                "ana@aurora.co",
                List.of(new LineaPedido(cafe, 1)),
                "AURORA10"
        );

        ArgumentCaptor<Recibo> captor = ArgumentCaptor.forClass(Recibo.class);
        verify(notificador, times(1)).enviarRecibo(captor.capture());

        Recibo enviado = captor.getValue();
        assertAll(
                () -> assertEquals("TX-9001", recibo.referenciaPago()),
                () -> assertEquals(1071L, enviado.totalCentavos()),
                () -> assertEquals("ana@aurora.co", enviado.correoCliente()),
                () -> assertEquals(4, inventarioReal.consultarStock("CAF-001"))
        );
    }

    @Test
    @DisplayName("cuando la pasarela rechaza el pago, revierte el stock y nunca notifica al cliente")
    void siFallaPagoRevierteStockYNoNotifica() {
        when(pasarelaPago.cobrar(anyString(), anyLong()))
                .thenThrow(new PagoRechazadoException("Fondos insuficientes"));

        PagoRechazadoException error = assertThrows(
                PagoRechazadoException.class,
                () -> procesador.confirmar("ana@aurora.co", List.of(new LineaPedido(cafe, 2)), null)
        );

        assertAll(
                () -> assertEquals("Fondos insuficientes", error.getMessage()),
                () -> assertEquals(5, inventarioReal.consultarStock("CAF-001"))
        );
        verify(notificador, never()).enviarRecibo(org.mockito.ArgumentMatchers.any());
    }

    @Test
    @DisplayName("cuando falta stock en el dominio real, ni siquiera invoca la pasarela de pago")
    void siFaltaStockNoTocaPasarelaNiNotificador() {
        assertThrows(
                SinStockException.class,
                () -> procesador.confirmar("ana@aurora.co", List.of(new LineaPedido(cafe, 99)), null)
        );

        verifyNoInteractions(pasarelaPago, notificador);
    }
}
```

</details>

```bash
./gradlew :dominio:test --rerun-tasks --tests "*ProcesadorPedidoTest" --info
```

```salida
> Task :dominio:test
Generating HTML test report...
Finished generating test html results (0.002 secs) into: .../dominio/build/reports/tests/test

<testsuite name="ProcesadorPedido: aislamiento de pasarela y notificador con Mockito" tests="3" skipped="0" failures="0" errors="0" time="0.357">
BUILD SUCCESSFUL in 1s
```

#### Comprueba que funciona

1. Verifica en `dominio/build/test-results/test/TEST-com.aurora.dominio.ProcesadorPedidoTest.xml` las `3` pruebas en verde.
2. **Rompe y comprueba · 2 min:** en `ProcesadorPedido.java`, añade temporalmente, justo antes de `pasarelaPago.cobrar(...)`, la línea `notificador.enviarRecibo(new Recibo("PENDIENTE", correoCliente, totalFinal));` (un aviso prematuro), ejecuta `:dominio:test` y observa cómo `verify(notificador, never())` atrapa el envío indebido tras fallo de pago antes de revertir el cambio.

---

### Tema 4: Cuándo NO usar mocks: evitar tests frágiles usando el dominio real · Integración · 65 min

#### Explicación

No reemplaces todo por mocks. Si finges también el producto, la calculadora y el inventario, la prueba solo confirma que llamaste a ciertos métodos, no que el total esté bien. Y se rompe en cuanto reorganizas el código.

Regla práctica:

- **Mock** para lo que sale de tu programa: pagos, correo, red, reloj.
- **Objetos reales** para tus propias reglas.

#### Ejemplos

```animacion
j07-mockito-limites
```

#### Comprueba que funciona

1. Revisa `ProcesadorPedidoTest.java`: confirma que únicamente `pasarelaPago` y `notificador` llevan `@Mock`.
2. Ejecuta todas las pruebas del dominio (`21` en total sumando JUnit 5 + Mockito) con `./gradlew :dominio:test` y luego corre la aplicación real con implementaciones concretas mediante `./gradlew :app:run`.
3. **Rompe y comprueba · 2 min:** en `ProcesadorPedido.java`, comenta temporalmente el bloque `for (LineaPedido linea : descontadas)` dentro del `catch (RuntimeException error)`. Ejecuta `:dominio:test`: verás que `siFallaPagoRevierteStockYNoNotifica` falla de inmediato porque `inventarioReal` quedó en `3` en lugar de `5` — algo que un mock de inventario habría ocultado. Restaura el bloque de compensación.

---

## Taller 7: ProcesadorPedido verificado con Mockito y ejecutado en caliente

**Objetivo:** combinar pruebas unitarias aisladas con Mockito (`ProcesadorPedidoTest`) y ejecución real en caliente (`TiendaAuroraApp`) usando implementaciones concretas de `PasarelaPago` y `NotificadorCliente`.

1. Ejecuta únicamente la suite de Mockito con logging detallado:

```bash
./gradlew :dominio:test --rerun-tasks --tests "*ProcesadorPedidoTest" --info
```

2. Ejecuta las 21 pruebas completas del submódulo `:dominio` (18 de JUnit 5 + 3 de Mockito):

```bash
./gradlew :dominio:test
```

3. Arranca el flujo real en caliente conectando implementaciones concretas en `:app`:

```bash
./gradlew :app:run
```

Salida verificada en laboratorio (OpenJDK 25.0.5.1 + Gradle 9.9.4 + Mockito 5.24.0):

```salida
> Task :app:run
[CORREO SIMULADO -> ana@tienda-aurora.co] Ref=TX-AUR-4102
Recibo emitido: Recibo[referenciaPago=TX-AUR-4102, correoCliente=ana@tienda-aurora.co, totalCentavos=4102]
Stock restante CAF-001: 8
Stock restante PAN-002: 7

BUILD SUCCESSFUL in 1s
```

**Para ir más allá:** consulta la referencia oficial de [Mockito Framework](https://site.mockito.org/) y el apartado sobre *Inline Mock Maker* y agentes Java en JDK 21+.

## Autoevaluación del capítulo

```practica
id: jv7-stub
pregunta: En Mockito, ¿qué construcción define qué devuelve un método simulado?
opciones:
- verify(...)
- [x] when(...).thenReturn(...)
- assertEquals(...)
- mock(...).times(1)
pista: Primero se configura la respuesta del doble.
paso: when(obj.metodo()).thenReturn(valor) fija la respuesta simulada.
paso: verify, en cambio, comprueba que se llamó, no qué devuelve.
```

```practica
id: jv7-nomock
pregunta: ¿Cuándo es mejor NO usar un mock?
opciones:
- Nunca, siempre conviene mockear
- [x] Para las clases del propio dominio: usarlas de verdad evita tests frágiles
- Para la base de datos externa
- Para servicios de red
pista: Mockear lo que ya controlas acopla el test a la implementación.
paso: Las fronteras externas (red, BD) sí se aíslan con mocks.
paso: El dominio propio se usa real; mockearlo hace el test frágil.
```
