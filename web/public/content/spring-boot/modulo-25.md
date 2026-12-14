# Módulo 25: Mapeo tipado en compilación con MapStruct

**Objetivo:** transformar modelos internos (`PedidoInterno`) hacia contratos HTTP inmutables (`PedidoResponse` record) sin copiar manualmente 20 atributos ni pagar el costo de reflexión en tiempo de ejecución, configurando **MapStruct 1.6.3** en el orden exacto junto a **Lombok**, activando **`ReportingPolicy.ERROR`** e inspeccionando el `PedidoMapperImpl` autogenerado en compilación y en vivo.

## Aprende construyendo

### Tema 1: Por qué MapStruct evita copiar 20 campos a mano sin penalizar con reflexión · Experto · 20 min

#### Explicación

Nunca debes exponer directamente tu entidad o modelo interno de dominio en un controlador REST: necesitas DTOs separados (`CrearPedidoRequest`, `PedidoResponse`). Pero copiar 15 o 20 campos a mano en cada servicio (`dto.setA(entidad.getA())`) ensucia el código, y librerías antiguas basadas en reflexión en tiempo de ejecución (*reflection mappers*) penalizan rendimiento y solo fallan cuando la aplicación ya está corriendo.

**MapStruct** es un generador de código en tiempo de compilación: escribes únicamente una interfaz Java anotada con `@Mapper`, y `javac` genera una clase concreta **`PedidoMapperImpl`** con asignaciones directas `getter -> constructor/setter`, exactamente igual de rápida que si la hubieras escrito a mano, y verificada por el compilador.

#### Ejemplos

```animacion
sb25-mapstruct-porque
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Int["PedidoMapper.java (interfaz @Mapper)"] -->|"javac + MapStruct Processor"| Impl["PedidoMapperImpl.java (@Component autogenerado)"]
  Impl -->|"Cero reflexión"| Fast["new PedidoResponse(id, cliente, ..., moneda)"]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `org.mapstruct:mapstruct:1.6.3` | Aporta `@Mapper` y `@Mapping` visibles en el código fuente | El compilador no reconoce las anotaciones ni `Mappers.getMapper` |
| `mapstruct-processor:1.6.3` | Genera la clase real `PedidoMapperImpl` durante `compileJava` | La interfaz no tiene implementación y Spring falla al arrancar |
| Cero reflexión en runtime | Mapeo directo a velocidad nativa JIT verificable con compilador | Errores de nombres mal escritos solo aparecerían en ejecución |

**Prueba rápida de verificación en compilación (`PedidoMapperTest.java`):**

```java
package co.reparto.corp;

import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * Prueba unitaria pura que verifica la implementación generada por MapStruct sin levantar Spring.
 */
class PedidoMapperTest {

    // Obtiene directamente PedidoMapperImpl generado en compilación
    private final PedidoMapper mapper = Mappers.getMapper(PedidoMapper.class);

    @Test
    void mapeaPedidoInternoAResponseConMonedaFija() {
        // Arrange: construimos el modelo interno con @Builder de Lombok
        PedidoInterno interno = PedidoInterno.builder()
                .id(7L)
                .cliente("Luis Peña")
                .totalCentavos(25000L)
                .estado("CREADO")
                .build();

        // Act: invocamos el mapper compilado
        PedidoResponse dto = mapper.aResponse(interno);

        // Assert: validamos todos los campos mapeados + la constante corporativa COP
        assertAll(
                () -> assertEquals(7L, dto.id()),
                () -> assertEquals("Luis Peña", dto.cliente()),
                () -> assertEquals(25000L, dto.totalCentavos()),
                () -> assertEquals("COP", dto.moneda()),
                () -> assertEquals("CREADO", dto.estado())
        );
    }
}
```

```bash
./gradlew test --info
```

```salida
<testsuite name="co.reparto.corp.PedidoMapperTest" tests="1" skipped="0" failures="0" errors="0">
  <testcase name="mapeaPedidoInternoAResponseConMonedaFija()" time="0.01"/>
</testsuite>
```

#### Comprueba que funciona

1. Ejecuta `./gradlew test` y confirma `PedidoMapperTest` en verde (`tests="1" failures="0"`).
2. Revisa que `PedidoMapperTest` no necesita `@SpringBootTest` ni Docker para probar la transformación.
3. **Rompe y comprueba · 2 min:** pasa `null` a `mapper.aResponse(null)` en un test temporal y confirma que `PedidoMapperImpl` devuelve `null` de forma segura sin lanzar `NullPointerException`.

---

### Tema 2: Configurar MapStruct 1.6.3 y lombok-mapstruct-binding en el orden correcto en Gradle · Experto · 20 min

#### Explicación

Cuando combinas **Lombok** (que genera getters y builders en `PedidoInterno`) con **MapStruct** (que lee esos mismos getters para generar `PedidoMapperImpl`), aparece un problema clásico de orden entre procesadores de anotaciones: si `mapstruct-processor` corre antes de que Lombok haya añadido `getId()` y `getCliente()`, MapStruct falla creyendo que `PedidoInterno` está vacío.

La solución oficial tiene tres pasos exactos dentro de `build.gradle.kts`:
1. Declarar **`lombok` primero**.
2. Añadir **`org.projectlombok:lombok-mapstruct-binding:0.2.0`** como puente entre los dos procesadores.
3. Declarar **`mapstruct-processor` al final** (y repetirlo en `testAnnotationProcessor` si usas ambos en tests).

#### Ejemplos

```animacion
sb25-mapstruct-orden
```

**Bloque comentado en `build.gradle.kts`:**

```kotlin
val lombokVersion = "1.18.42"
val mapstructVersion = "1.6.3"
val lombokMapstructBindingVersion = "0.2.0"

dependencies {
    // Anotaciones base de MapStruct disponibles al compilar y en ejecución
    implementation("org.mapstruct:mapstruct:$mapstructVersion")

    // ORDEN CRÍTICO:
    // 1) Lombok modifica el AST agregando getters/builders
    compileOnly("org.projectlombok:lombok:$lombokVersion")
    annotationProcessor("org.projectlombok:lombok:$lombokVersion")
    // 2) Puente que permite a MapStruct ver los miembros creados por Lombok
    annotationProcessor("org.projectlombok:lombok-mapstruct-binding:$lombokMapstructBindingVersion")
    // 3) MapStruct genera PedidoMapperImpl leyendo getters y records
    annotationProcessor("org.mapstruct:mapstruct-processor:$mapstructVersion")
}
```

```bash
JAVA_HOME=/opt/homebrew/opt/openjdk@25/libexec/openjdk.jdk/Contents/Home ./gradlew compileJava
```

```salida
> Task :compileJava
BUILD SUCCESSFUL (PedidoMapperImpl generó getters de PedidoInterno correctamente)
```

#### Comprueba que funciona

1. Revisa el orden exacto de las cuatro líneas en `build.gradle.kts`.
2. Ejecuta `./gradlew compileJava --rerun-tasks` y confirma compilación limpia.
3. **Rompe y comprueba · 2 min:** comenta temporalmente `annotationProcessor("org.projectlombok:lombok-mapstruct-binding:0.2.0")` o pon `mapstruct-processor` encima de `lombok`, ejecuta `./gradlew compileJava --rerun-tasks` y observa el error de MapStruct al no encontrar propiedades legibles en `PedidoInterno`. Restaura el orden correcto.

---

### Tema 3: @Mapper(componentModel = "spring") y @Mapping entre dominio y record DTO · Experto · 20 min

#### Explicación

Al añadir **`componentModel = "spring"`** dentro de `@Mapper`, MapStruct coloca automáticamente `@Component` sobre la clase generada `PedidoMapperImpl`. De este modo Spring Boot la registra como bean del contenedor y puedes inyectarla por constructor en `PedidoService` con `@RequiredArgsConstructor`.

Cuando todos los nombres de atributo coinciden (`id`, `cliente`, `totalCentavos`, `estado`), MapStruct los enlaza automáticamente sin escribir nada. Y cuando un campo destino requiere una regla distinta —como fijar `"COP"` en `moneda`—, usas **`@Mapping(target = "moneda", constant = "COP")`**.

#### Ejemplos

```animacion
sb25-mapstruct-mapper
```

**Archivo comentado — `src/main/java/co/reparto/corp/PedidoMapper.java`:**

```java
package co.reparto.corp;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

/**
 * Mapper tipado en compilación entre el modelo interno y el DTO de respuesta REST.
 */
@Mapper(
        componentModel = "spring",                      // Anota PedidoMapperImpl con @Component para inyectarlo como bean
        unmappedTargetPolicy = ReportingPolicy.ERROR    // Falla la compilación si olvidamos mapear un campo del DTO
)
public interface PedidoMapper {

    // Copia id, cliente, totalCentavos y estado por nombre exacto, y asigna "COP" constante a moneda
    @Mapping(target = "moneda", constant = "COP")
    PedidoResponse aResponse(PedidoInterno pedido);
}
```

```bash
curl -sS -i -X POST http://127.0.0.1:18090/api/pedidos -H "Content-Type: application/json" -d '{"cliente":"Ana Gómez","totalCentavos":18500}'
```

```salida
HTTP/1.1 201 
Content-Type: application/json
{"id":1,"cliente":"Ana Gómez","totalCentavos":18500,"moneda":"COP","estado":"CREADO"}
```

#### Comprueba que funciona

1. Arranca la app y lanza el `POST /api/pedidos`: confirma `"moneda":"COP"` asignado automáticamente por el mapper inyectado.
2. Verifica en `PedidoService.java` que solo declaras `private final PedidoMapper mapper;`.
3. **Rompe y comprueba · 2 min:** quita temporalmente `componentModel = "spring"` dejando solo `@Mapper(unmappedTargetPolicy = ReportingPolicy.ERROR)`, intenta arrancar con `bootRun` y observa `NoSuchBeanDefinitionException: No qualifying bean of type 'co.reparto.corp.PedidoMapper'`. Restaura `componentModel = "spring"`.

---

### Tema 4: Regla de oro: unmappedTargetPolicy = ReportingPolicy.ERROR y mapeos personalizados · Experto · 25 min

#### Explicación

El peligro más sutil al usar cualquier mapper ocurre seis meses después: un compañero agrega el campo `fechaCreacion` o `moneda` a `PedidoResponse`, compila el proyecto y nadie nota que quedó en **`null`** porque el comportamiento por defecto de `@Mapper` (`ReportingPolicy.WARN`) apenas muestra un aviso perdido entre logs de Gradle.

En proyectos corporativos exigimos **`unmappedTargetPolicy = ReportingPolicy.ERROR`**: en cuanto alguien añada un campo al DTO de salida y olvide definir cómo llenarlo (o marcar explícitamente `@Mapping(target = "...", ignore = true)`), **`javac` detiene la compilación** al instante.

#### Ejemplos

```animacion
sb25-mapstruct-unmapped
```

```java
// Si en el futuro necesitas una transformación compleja (ej. formato o cálculo),
// puedes combinar @Mapping(expression = ...) o un método `default` dentro de la misma interfaz:
@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)
public interface PedidoMapper {

    @Mapping(target = "moneda", constant = "COP")
    PedidoResponse aResponse(PedidoInterno pedido);
}
```

```bash
# Prueba controlada quitando `@Mapping(target = "moneda", constant = "COP")`:
./gradlew compileJava
```

```salida
error: Unmapped target property: "moneda".
    PedidoResponse aResponse(PedidoInterno pedido);
```

#### Comprueba que funciona

1. Verifica que `PedidoMapper` tiene `unmappedTargetPolicy = ReportingPolicy.ERROR`.
2. Recuerda que para campos que intencionadamente no quieras llenar al crear (como un ID autogenerado en BD), usarías `@Mapping(target = "id", ignore = true)`.
3. **Rompe y comprueba · 2 min:** comenta temporalmente la línea `@Mapping(target = "moneda", constant = "COP")` en `PedidoMapper.java`, corre `./gradlew compileJava` y verifica el fallo exacto de compilación `Unmapped target property: "moneda"`. Restaura el `@Mapping`.

---

### Tema 5: Prueba en caliente: inspeccionar PedidoMapperImpl generado, ./gradlew test y bootRun + curl · Experto · 25 min

#### Explicación

Al igual que hicimos con `javap` en Lombok, MapStruct deja el código fuente Java estándar que generó justo dentro de `build/generated/sources/annotationProcessor/java/main/`. Abrirlo te confirma cómo desaparece toda "magia": ves llamadas directas a `pedido.getId()`, `pedido.getCliente()`, asignación de `"COP"` y construcción del `record PedidoResponse`.

#### Ejemplos

```animacion
sb25-mapstruct-impl
```

**Archivo real autogenerado — `build/generated/sources/annotationProcessor/java/main/co/reparto/corp/PedidoMapperImpl.java`:**

```java
package co.reparto.corp;

import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-12-14T09:09:01-0500",
    comments = "version: 1.6.3, compiler: IncrementalProcessingEnvironment from gradle-java-compiler-worker-9.9.4.jar, environment: Java 25.0.5.1 (Homebrew)"
)
@Component // Generado gracias a componentModel = "spring"
public class PedidoMapperImpl implements PedidoMapper {

    @Override
    public PedidoResponse aResponse(PedidoInterno pedido) {
        if ( pedido == null ) {
            return null;
        }

        Long id = null;
        String cliente = null;
        long totalCentavos = 0L;
        String estado = null;

        // Invoca directamente los getters creados por Lombok (@Getter)
        id = pedido.getId();
        cliente = pedido.getCliente();
        totalCentavos = pedido.getTotalCentavos();
        estado = pedido.getEstado();

        String moneda = "COP";

        // Llama directamente al constructor canónico del record Java 25
        PedidoResponse pedidoResponse = new PedidoResponse( id, cliente, totalCentavos, moneda, estado );

        return pedidoResponse;
    }
}
```

```bash
cat build/generated/sources/annotationProcessor/java/main/co/reparto/corp/PedidoMapperImpl.java
./gradlew test
```

```salida
@Component
public class PedidoMapperImpl implements PedidoMapper { ... String moneda = "COP"; return new PedidoResponse(...); }
BUILD SUCCESSFUL (PedidoMapperTest: 1 test PASSED)
```

#### Comprueba que funciona

1. Abre `build/generated/sources/annotationProcessor/java/main/co/reparto/corp/PedidoMapperImpl.java` tras compilar.
2. Verifica que implementa `PedidoMapper`, lleva `@Component` e invoca los getters reales de `PedidoInterno`.
3. **Rompe y comprueba · 2 min:** añade un campo `String nota` temporalmente a `PedidoInterno`, cámbiale el nombre en `PedidoResponse` a `observacion` sin declararlo en `@Mapping`, ejecuta `./gradlew compileJava` y verifica cómo MapStruct protege el contrato fallando al instante. Revierte ambos archivos.

---

## Taller 25: Mapeo Lombok + MapStruct compilado y probado en vivo

**Objetivo:** comprobar de principio a fin la cooperación entre Lombok 1.18.42, `lombok-mapstruct-binding:0.2.0` y MapStruct 1.6.3 en compilación, test unitario y petición HTTP real.

```bash
./gradlew check
cat build/generated/sources/annotationProcessor/java/main/co/reparto/corp/PedidoMapperImpl.java
curl -sS -i -X POST http://127.0.0.1:18090/api/pedidos -H "Content-Type: application/json" -d '{"cliente":"Ana Gómez","totalCentavos":18500}'
```

```salida
TEST-co.reparto.corp.PedidoMapperTest: tests="1" skipped="0" failures="0"
HTTP/1.1 201 -> {"id":1,"cliente":"Ana Gómez","totalCentavos":18500,"moneda":"COP","estado":"CREADO"}
```

**Para ir más allá:** consulta la guía oficial de [MapStruct Reference Guide](https://mapstruct.org/documentation/stable/reference/html/).
