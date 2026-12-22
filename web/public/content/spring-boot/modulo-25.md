# Módulo 25: MapStruct: convertir objetos internos en respuestas HTTP sin escribir cada campo

**Objetivo:** que la API devuelva un contrato propio (`PedidoResponse`) y no los objetos internos de la aplicación, sin escribir a mano la copia campo por campo. Con **MapStruct** se declara una interfaz y el compilador escribe la conversión; se configura bien junto a Lombok, se vigila con `unmappedTargetPolicy = ERROR` y se comprueba leyendo el código que genera.

**Punto de partida:** este capítulo empieza un proyecto nuevo desde cero (tema 1), así que no necesitas los capítulos anteriores. Conviene haber visto Lombok (capítulo 24), aunque aquí se explica lo que se usa. Necesitas JDK 25 y `curl`.

**Para practicar:** un proyecto nuevo `reparto-api` (paquete `co.reparto.api`) dentro de una carpeta de trabajo vacía, por ejemplo `~/labs/spring-boot/aurora`.

**Vienes de:** [Módulo 24: Lombok con criterio: qué genera, cuándo usarlo y cuándo preferir un record](/curso/spring-boot/24).

**Sigues con:** [Módulo 26: Calidad automática: Spotless, Checkstyle y SonarQube en CI](/curso/spring-boot/26).

## Aprende construyendo

### Tema 1: Un proyecto nuevo y el problema: copiar campo por campo · Básico · 20 min

#### Explicación

Una API no debería devolver sus objetos internos: tienen datos que no se deben exponer (aquí, el costo interno del envío), nombres pensados para el código y no para quien consume la API, y cualquier cambio interno rompería a los clientes. Por eso se define un objeto aparte para la respuesta (un **DTO**, aquí un `record`) y se convierte uno en otro.

**Para qué sirve:** separar lo que la aplicación guarda de lo que promete a sus clientes. Pero convertir a mano significa escribir una línea por campo: con 7 campos es tolerable; con 40 y varios cambios al mes, es la fuente típica de errores (un campo olvidado, uno copiado en el lugar equivocado).

**Cómo se hace:** vas a generar el proyecto, escribir el objeto interno (`PedidoInterno`), la respuesta (`PedidoResponse`) y la conversión a mano, para sentir qué se automatiza.

**Por qué funciona:** la conversión a mano es solo Java: llamar a los getters del origen y pasar valores al constructor del destino. MapStruct hará exactamente eso, pero lo escribirá el compilador.

#### Ejemplos

```animacion
sb25-mapstruct-porque
```

**Ejemplo 1 · Generar el proyecto**

```bash
curl -s https://start.spring.io/starter.zip -d type=gradle-project-kotlin -d language=java -d bootVersion=4.2.0 -d javaVersion=25 -d groupId=co.reparto -d artifactId=reparto-api -d name=reparto-api -d packageName=co.reparto.api -d dependencies=web,lombok -o reparto-api.zip
unzip -q reparto-api.zip -d reparto-api
cd reparto-api
sed -n '/^dependencies/,/^}/p' build.gradle.kts
```

```salida
dependencies {
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	compileOnly("org.projectlombok:lombok")
	annotationProcessor("org.projectlombok:lombok")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testCompileOnly("org.projectlombok:lombok")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
	testAnnotationProcessor("org.projectlombok:lombok")
}
```

**Ejemplo 2 · El objeto interno y la respuesta**

`reparto-api/src/main/java/co/reparto/api/EstadoPedido.java`

```java
package co.reparto.api;

public enum EstadoPedido {
	RECIBIDO, EN_RUTA, ENTREGADO
}
```

`reparto-api/src/main/java/co/reparto/api/PedidoInterno.java`

```java
package co.reparto.api;

import java.time.Instant;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class PedidoInterno {
	private final long id;
	private final String nombreCliente;
	private final String ciudad;
	private final EstadoPedido estado;
	private final long valorCop;
	private final long costoInternoCop;
	private final Instant creadoEn;
}
```

`reparto-api/src/main/java/co/reparto/api/PedidoResponse.java`

```java
package co.reparto.api;

public record PedidoResponse(long id, String cliente, String ciudad, String estado, long valorCop, String etiqueta, String creadoEn) {
}
```

**Ejemplo 3 · La conversión a mano**

`reparto-api/src/main/java/co/reparto/api/MapeoAMano.java`

```java
package co.reparto.api;

import java.time.Instant;

public class MapeoAMano {

	static PedidoResponse aRespuesta(PedidoInterno origen) {
		if (origen == null) {
			return null;
		}
		return new PedidoResponse(
				origen.getId(),
				origen.getNombreCliente(),
				origen.getCiudad(),
				origen.getEstado() == null ? null : origen.getEstado().name(),
				origen.getValorCop(),
				origen.getCiudad() + " - " + origen.getEstado(),
				origen.getCreadoEn() == null ? null : origen.getCreadoEn().toString());
	}

	public static void main(String[] args) {
		PedidoInterno pedido = PedidoInterno.builder()
				.id(1001)
				.nombreCliente("Ana Gomez")
				.ciudad("Cali")
				.estado(EstadoPedido.EN_RUTA)
				.valorCop(13500)
				.costoInternoCop(9000)
				.creadoEn(Instant.parse("2026-12-15T14:30:00Z"))
				.build();
		System.out.println(aRespuesta(pedido));
	}
}
```

```bash
./gradlew -q compileJava 2>&1 | grep -v Picked
java -cp build/classes/java/main co.reparto.api.MapeoAMano 2>&1 | grep -v Picked
```

```salida
PedidoResponse[id=1001, cliente=Ana Gomez, ciudad=Cali, estado=EN_RUTA, valorCop=13500, etiqueta=Cali - EN_RUTA, creadoEn=2026-12-15T14:30:00Z]
```

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `PedidoInterno` | Lo que la aplicación maneja por dentro, incluido `costoInternoCop` | No hay origen que convertir |
| `PedidoResponse` (`record`) | El contrato público: solo lo que el cliente debe ver | Se filtraría `costoInternoCop` al devolver el objeto interno |
| `.name()` y `.toString()` | Convierten el enum y la fecha a texto | El JSON dependería de cómo cada librería serialice esos tipos |
| Comprobaciones de `null` | Evitar `NullPointerException` | Un pedido sin estado reventaría la conversión |

Son 14 líneas para 7 campos, y cada campo nuevo exige tocar el constructor del `record` **y** este método.

#### Comprueba que funciona

1. Compila y ejecuta `MapeoAMano`. Debes ver: `PedidoResponse[id=1001, cliente=Ana Gomez, ciudad=Cali, estado=EN_RUTA, valorCop=13500, etiqueta=Cali - EN_RUTA, creadoEn=2026-12-15T14:30:00Z]`.
2. Mira el resultado. Debes ver: que `9000` (el costo interno) no aparece en ninguna parte.
3. Rompe y comprueba: cambia `origen.getNombreCliente()` por `origen.getCiudad()` y ejecuta. Debes ver: `cliente=Cali`, sin ningún error ni aviso; ese es el tipo de fallo que MapStruct evita. Devuélvelo.

**Si no ves eso:** `cannot find symbol: method getNombreCliente()` → falta Lombok (`web,lombok` en la generación) o su procesador. `unzip: command not found` → instala `unzip`.

### Tema 2: Instalar MapStruct junto a Lombok: el orden importa · Intermedio · 25 min

#### Explicación

**MapStruct** es un procesador de anotaciones, igual que Lombok: se engancha al compilador y escribe clases. Pero ambos modifican el mismo código, y MapStruct necesita ver los getters que Lombok genera. Si MapStruct trabaja **antes** que Lombok, ve una clase sin propiedades.

**Para qué sirve:** evitar un error confuso («no hay propiedades») que solo aparece con esta combinación y que depende del **orden** de las líneas en `build.gradle.kts`.

**Cómo se hace:** cuatro líneas en `dependencies`: la librería (`mapstruct`, con las anotaciones) y tres procesadores en este orden: `lombok`, `lombok-mapstruct-binding` y `mapstruct-processor`. El `binding` es un pequeño puente que obliga a MapStruct a esperar a Lombok.

**Por qué funciona:** Gradle ejecuta los procesadores en el orden en que los declaras; el `binding` además le dice a Lombok que avise a MapStruct cuando termine, de modo que el orden deja de ser frágil.

#### Ejemplos

```animacion
sb25-mapstruct-orden
```

**Ejemplo 1 · El `build.gradle.kts` con MapStruct**

`reparto-api/build.gradle.kts`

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
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	implementation("org.mapstruct:mapstruct:1.6.3")
	compileOnly("org.projectlombok:lombok")
	annotationProcessor("org.projectlombok:lombok")
	annotationProcessor("org.projectlombok:lombok-mapstruct-binding:0.2.0")
	annotationProcessor("org.mapstruct:mapstruct-processor:1.6.3")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testCompileOnly("org.projectlombok:lombok")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
	testAnnotationProcessor("org.projectlombok:lombok")
}

tasks.withType<Test> {
	useJUnitPlatform()
}
```

La versión 1.6.3 es la última estable al escribir este capítulo (la línea 1.7 sigue en beta). Spring Boot no administra estas versiones: las escribes tú.

**Ejemplo 2 · Un primer mapper sin ninguna anotación de campos**

`reparto-api/src/main/java/co/reparto/api/PedidoMapper.java`

```java
package co.reparto.api;

import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface PedidoMapper {

	PedidoResponse aRespuesta(PedidoInterno origen);
}
```

```bash
./gradlew -q compileJava 2>&1 | grep 'warning:' | sed 's#.*/PedidoMapper#PedidoMapper#' | sort -u
find build/generated -name 'PedidoMapperImpl.java' | sed 's#.*/build#build#'
```

```salida
PedidoMapper.java:8: warning: Unmapped target properties: "cliente, etiqueta".
build/generated/sources/annotationProcessor/java/main/co/reparto/api/PedidoMapperImpl.java
```

MapStruct generó la clase `PedidoMapperImpl`. Como no le dijiste nada, copió los campos que se llaman igual (`id`, `ciudad`, `valorCop`, `estado`, `creadoEn`) y **avisa** de los dos que no encuentra en el origen: `cliente` (en el origen se llama `nombreCliente`) y `etiqueta` (no existe). Es un aviso, no un error: el tema 4 lo convierte en error.

Entiende cada pieza antes de seguir:

| Línea | Para qué existe | Qué pasa si falta |
|---|---|---|
| `mapstruct:1.6.3` (`implementation`) | Las anotaciones `@Mapper` y `@Mapping` | `package org.mapstruct does not exist` |
| `mapstruct-processor` | Escribe `PedidoMapperImpl` al compilar | La interfaz queda sin implementación y Spring falla al arrancar |
| `lombok` (procesador) | Genera los getters de `PedidoInterno` | MapStruct no ve propiedades |
| `lombok-mapstruct-binding` | Hace que MapStruct espere a Lombok | El orden de las líneas se vuelve crítico |
| `componentModel = "spring"` | La clase generada es un `@Component` inyectable | Habría que crearla a mano con `Mappers.getMapper(...)` |

**Ejemplo 3 · Qué pasa con el orden incorrecto**

Se pone `mapstruct-processor` antes que `lombok` y se quita el puente:

```bash
cp build.gradle.kts ../build.guardado
sed -i '/annotationProcessor("org.projectlombok:lombok")/d; /lombok-mapstruct-binding/d' build.gradle.kts
sed -i 's#\(\tannotationProcessor("org.mapstruct:mapstruct-processor:1.6.3")\)#\1\n\tannotationProcessor("org.projectlombok:lombok")#' build.gradle.kts
sed -n '/^dependencies/,/^}/p' build.gradle.kts | grep 'annotationProcessor'
./gradlew -q compileJava 2>&1 | grep 'warning:' | sed 's#.*/PedidoMapper#PedidoMapper#' | sort -u
```

```salida
	annotationProcessor("org.mapstruct:mapstruct-processor:1.6.3")
	annotationProcessor("org.projectlombok:lombok")
PedidoMapper.java:8: warning: Unmapped target properties: "id, cliente, ciudad, estado, valorCop, etiqueta, creadoEn".
```

Con el orden equivocado MapStruct ve el origen **sin propiedades** y ni siquiera puede copiar `id` o `ciudad`: los siete campos aparecen sin mapear. Compila (solo avisa), pero el resultado sería un objeto vacío.

**Ejemplo 4 · El puente lo arregla aunque el orden sea malo**

```bash
sed -i 's#\(\tannotationProcessor("org.projectlombok:lombok")\)#\1\n\tannotationProcessor("org.projectlombok:lombok-mapstruct-binding:0.2.0")#' build.gradle.kts
sed -n '/^dependencies/,/^}/p' build.gradle.kts | grep 'annotationProcessor'
./gradlew -q compileJava 2>&1 | grep 'warning:' | sed 's#.*/PedidoMapper#PedidoMapper#' | sort -u
cp ../build.guardado build.gradle.kts; echo "restaurado"
```

```salida
	annotationProcessor("org.mapstruct:mapstruct-processor:1.6.3")
	annotationProcessor("org.projectlombok:lombok")
	annotationProcessor("org.projectlombok:lombok-mapstruct-binding:0.2.0")
PedidoMapper.java:8: warning: Unmapped target properties: "cliente, etiqueta".
restaurado
```

Con el puente declarado, MapStruct espera a Lombok y vuelve a ver todos los campos. Es la razón de que la receta oficial incluya siempre esas tres líneas juntas.

#### Comprueba que funciona

1. Compila con el `build.gradle.kts` del ejemplo 1. Debes ver: solo el aviso de `cliente, etiqueta`.
2. Busca el archivo generado. Debes ver: `build/generated/sources/annotationProcessor/java/main/co/reparto/api/PedidoMapperImpl.java`.
3. Rompe y comprueba: quita el puente y pon MapStruct antes que Lombok. Debes ver: el aviso lista `id, cliente, ciudad, estado, valorCop, etiqueta, creadoEn` (todos). Restaura.

**Si no ves eso:** no aparece `PedidoMapperImpl` → falta `mapstruct-processor` o el `@Mapper`. `warning: Unmapped target property` aparece en el IDE pero no en Gradle → activa el procesamiento de anotaciones del IDE (IntelliJ: *Settings → Build → Compiler → Annotation Processors*).

### Tema 3: `@Mapping` y un controlador que usa el mapper · Intermedio · 25 min

#### Explicación

Para los campos que no se llaman igual, o que no existen en el origen, se usa `@Mapping`. `source`/`target` renombra un campo; `expression` calcula un valor con una línea de Java.

**Para qué sirve:** cubrir los casos reales: el campo se llama distinto (`nombreCliente` → `cliente`) o se calcula a partir de otros (`etiqueta` = ciudad + estado).

**Cómo se hace:** dos anotaciones `@Mapping` sobre el método, y un controlador que recibe el mapper por constructor (como `@RequiredArgsConstructor` del capítulo 24) y devuelve el DTO.

**Por qué funciona:** `componentModel = "spring"` hace de la implementación un bean; Spring lo inyecta por la interfaz, y Jackson serializa el `record` resultante, que ya no contiene el costo interno.

#### Ejemplos

```animacion
sb25-mapstruct-mapper
```

**Ejemplo 1 · El mapper completo**

`reparto-api/src/main/java/co/reparto/api/PedidoMapper.java`

```java
package co.reparto.api;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface PedidoMapper {

	@Mapping(source = "nombreCliente", target = "cliente")
	@Mapping(target = "etiqueta", expression = "java(origen.getCiudad() + \" - \" + origen.getEstado())")
	PedidoResponse aRespuesta(PedidoInterno origen);
}
```

**Ejemplo 2 · El controlador**

`reparto-api/src/main/java/co/reparto/api/PedidoController.java`

```java
package co.reparto.api;

import java.time.Instant;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class PedidoController {

	private final PedidoMapper mapper;

	@GetMapping("/pedidos/{id}")
	public PedidoResponse consultar(@PathVariable long id) {
		PedidoInterno pedido = PedidoInterno.builder()
				.id(id)
				.nombreCliente("Ana Gomez")
				.ciudad("Cali")
				.estado(EstadoPedido.EN_RUTA)
				.valorCop(13500)
				.costoInternoCop(9000)
				.creadoEn(Instant.parse("2026-12-15T14:30:00Z"))
				.build();
		return mapper.aRespuesta(pedido);
	}
}
```

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `@Mapping(source, target)` | Une dos campos de distinto nombre | `cliente` queda sin valor (`null`) y MapStruct avisa |
| `expression = "java(...)"` | Calcula un campo con código Java; `origen` es el nombre del parámetro | `etiqueta` queda `null` |
| `mapper.aRespuesta(...)` en el controlador | Convierte antes de responder | Se devolvería `PedidoInterno` con el costo interno |
| `private final PedidoMapper mapper` | Spring inyecta la implementación generada | `null` al llamarlo (capítulo 24, tema 3) |

En el controlador el pedido se construye en el momento solo para que el capítulo no necesite una base de datos; en una aplicación real vendría de un servicio.

**Ejemplo 3 · Arrancar y pedir un pedido**

```bash
nohup ./gradlew -q bootRun > ../app.log 2>&1 &
until grep -q "Started RepartoApi\|BUILD FAILED" ../app.log; do sleep 2; done; echo "arrancó"
curl -s localhost:8080/pedidos/1001; echo
curl -s localhost:8080/pedidos/1001 | grep -c '9000'
pkill -f '[R]epartoApiApplication'; sleep 2; echo "detenida"
```

```salida
arrancó
{"id":1001,"cliente":"Ana Gomez","ciudad":"Cali","estado":"EN_RUTA","valorCop":13500,"etiqueta":"Cali - EN_RUTA","creadoEn":"2026-12-15T14:30:00Z"}
0
detenida
```

El `0` es el conteo de veces que aparece `9000` en la respuesta: el costo interno nunca sale.

#### Comprueba que funciona

1. Pide `/pedidos/1001`. Debes ver: `"cliente":"Ana Gomez"` y `"etiqueta":"Cali - EN_RUTA"`.
2. Cuenta `9000` en la respuesta. Debes ver: `0`.
3. Rompe y comprueba: quita la línea `@Mapping(source = "nombreCliente", ...)`, reinicia y pide el pedido. Debes ver: `"cliente":null`. Devuélvela.

**Si no ves eso:** `No qualifying bean of type PedidoMapper` → falta `componentModel = "spring"`. `java(...)` marca error de compilación → el código dentro de `expression` es texto: revisa las comillas escapadas (`\"`).

### Tema 4: La regla de oro: `unmappedTargetPolicy = ERROR` · Intermedio · 20 min

#### Explicación

Por defecto, si el DTO gana un campo que MapStruct no sabe llenar, solo muestra un **aviso** y deja el valor en `0` o `null`. Nadie lee los avisos de compilación, y el cliente recibe un campo siempre vacío.

**Para qué sirve:** convertir ese aviso en un **error de compilación**: no se puede publicar un DTO con un campo que nadie llena.

**Cómo se hace:** `@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)`. Los campos del **origen** que no se usan (como `costoInternoCop`) siguen siendo libres: no hay error por no exponerlos, y es justo lo que se quiere.

**Por qué funciona:** MapStruct cruza, en cada compilación, los campos del destino con lo que sabe llenar; con `ERROR`, cualquier hueco detiene la compilación con el nombre exacto del campo.

#### Ejemplos

```animacion
sb25-mapstruct-unmapped
```

**Ejemplo 1 · Activar la política**

`reparto-api/src/main/java/co/reparto/api/PedidoMapper.java`

```java
package co.reparto.api;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)
public interface PedidoMapper {

	@Mapping(source = "nombreCliente", target = "cliente")
	@Mapping(target = "etiqueta", expression = "java(origen.getCiudad() + \" - \" + origen.getEstado())")
	PedidoResponse aRespuesta(PedidoInterno origen);
}
```

```bash
./gradlew -q compileJava 2>&1 | grep -v Picked; echo "compila sin errores"
```

```salida
compila sin errores
```

**Ejemplo 2 · Un campo nuevo en la respuesta que nadie llena**

```bash
cp src/main/java/co/reparto/api/PedidoResponse.java ../respuesta.guardado
sed -i 's/String creadoEn)/String creadoEn, long descuento)/' src/main/java/co/reparto/api/PedidoResponse.java
./gradlew -q compileJava 2>&1 | grep 'error:' | sed 's#.*/PedidoMapper#PedidoMapper#' | sort -u
```

```salida
PedidoMapper.java:12: error: Unmapped target property: "descuento".
```

La compilación se detiene y dice **qué campo** falta (`descuento`) y **en qué mapper**. Hay dos salidas legítimas: llenarlo con un `@Mapping`, o marcarlo como intencionalmente vacío con `@Mapping(target = "descuento", ignore = true)`.

**Ejemplo 3 · Sin la política, el mismo error pasa en silencio**

```bash
sed -i 's/, unmappedTargetPolicy = ReportingPolicy.ERROR//' src/main/java/co/reparto/api/PedidoMapper.java
./gradlew -q clean compileJava 2>&1 | grep 'warning:' | sed 's#.*/PedidoMapper#PedidoMapper#' | sort -u
grep -o 'long descuento = 0L;' $(find build/generated -name PedidoMapperImpl.java)
```

```salida
PedidoMapper.java:12: warning: Unmapped target property: "descuento".
long descuento = 0L;
```

Sin la política compila con un aviso y el código generado deja `descuento` en `0` para siempre. (Se usa `clean` para que Gradle vuelva a generar el archivo desde cero: tras una compilación fallida puede conservar el anterior.) Restaura los archivos:

```bash
cp ../respuesta.guardado src/main/java/co/reparto/api/PedidoResponse.java
sed -i 's/@Mapper(componentModel = "spring")/@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)/' src/main/java/co/reparto/api/PedidoMapper.java
./gradlew -q compileJava 2>&1 | grep -v Picked; echo "restaurado"
```

```salida
restaurado
```

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `unmappedTargetPolicy = ERROR` | Un campo de la respuesta sin llenar detiene la compilación | Solo un aviso; el cliente recibe `0` o `null` |
| `ignore = true` | Dice «este campo se queda vacío a propósito» | Hay que llenarlo o la compilación falla |
| Origen sin usar (`costoInternoCop`) | No se mapea a propósito | Nada: la política mira solo el **destino** |

#### Comprueba que funciona

1. Con `ERROR` y sin campos nuevos, compila. Debes ver: sin errores.
2. Agrega `long descuento` al `record`. Debes ver: `error: Unmapped target property: "descuento".`
3. Rompe y comprueba: quita la política y compila. Debes ver: solo `warning:` y el `descuento = 0L` en el código generado.

**Si no ves eso:** el error no aparece pero la política está → no ejecutaste `compileJava` de nuevo (Gradle no recompila sin cambios). `Cannot find symbol: ReportingPolicy` → falta `import org.mapstruct.ReportingPolicy;`.

### Tema 5: Mirar el código generado y pruebas del mapper · Avanzado · 30 min

#### Explicación

MapStruct no usa reflexión: lo que escribe es Java corriente que llama a getters y constructores, y se puede leer. Eso lo hace rápido (no hay trabajo extra al ejecutar) y fácil de depurar (se puede poner un punto de parada dentro).

**Para qué sirve:** confiar en la herramienta por verificación, no por fe, y escribir pruebas del mapper sin necesidad de arrancar Spring.

**Cómo se hace:** abrir el archivo generado en `build/generated/...`, probar la conversión con una prueba unitaria que crea `new PedidoMapperImpl()` directamente, y ver cómo se genera un destino que sí usa Lombok (`@Data`).

**Por qué funciona:** `PedidoMapperImpl` es una clase normal con constructor vacío; no necesita Spring para funcionar. Spring solo la registra como bean porque tiene `@Component`.

#### Ejemplos

```animacion
sb25-mapstruct-impl
```

**Ejemplo 1 · Leer lo que MapStruct escribió**

```bash
sed -n '/public PedidoResponse/,/^    }/p' $(find build/generated -name PedidoMapperImpl.java)
```

```salida
    public PedidoResponse aRespuesta(PedidoInterno origen) {
        if ( origen == null ) {
            return null;
        }

        String cliente = null;
        long id = 0L;
        String ciudad = null;
        String estado = null;
        long valorCop = 0L;
        String creadoEn = null;

        cliente = origen.getNombreCliente();
        id = origen.getId();
        ciudad = origen.getCiudad();
        if ( origen.getEstado() != null ) {
            estado = origen.getEstado().name();
        }
        valorCop = origen.getValorCop();
        if ( origen.getCreadoEn() != null ) {
            creadoEn = origen.getCreadoEn().toString();
        }

        String etiqueta = origen.getCiudad() + " - " + origen.getEstado();

        PedidoResponse pedidoResponse = new PedidoResponse( id, cliente, ciudad, estado, valorCop, etiqueta, creadoEn );

        return pedidoResponse;
    }
```

Cada campo es una asignación directa; el enum se convierte con `.name()`, la fecha con `.toString()`, y `etiqueta` es la expresión que escribiste, copiada tal cual. Y está protegido contra `null`. No hay reflexión por ningún lado.

**Ejemplo 2 · Pruebas del mapper, sin Spring**

`reparto-api/src/test/java/co/reparto/api/PedidoMapperTests.java`

```java
package co.reparto.api;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.Arrays;

import org.junit.jupiter.api.Test;

class PedidoMapperTests {

	PedidoMapper mapper = new PedidoMapperImpl();

	PedidoInterno pedido = PedidoInterno.builder()
			.id(1001)
			.nombreCliente("Ana Gomez")
			.ciudad("Cali")
			.estado(EstadoPedido.EN_RUTA)
			.valorCop(13500)
			.costoInternoCop(9000)
			.creadoEn(Instant.parse("2026-12-15T14:30:00Z"))
			.build();

	@Test
	void copiaYTransformaLosCampos() {
		PedidoResponse r = mapper.aRespuesta(pedido);
		assertThat(r.cliente()).isEqualTo("Ana Gomez");
		assertThat(r.estado()).isEqualTo("EN_RUTA");
		assertThat(r.etiqueta()).isEqualTo("Cali - EN_RUTA");
		assertThat(r.creadoEn()).isEqualTo("2026-12-15T14:30:00Z");
	}

	@Test
	void elCostoInternoNoSale() {
		assertThat(Arrays.toString(PedidoResponse.class.getRecordComponents())).doesNotContain("costo");
	}

	@Test
	void unOrigenNuloDaNulo() {
		assertThat(mapper.aRespuesta(null)).isNull();
	}
}
```

```bash
./gradlew -q test > ../test.log 2>&1 && echo "las pruebas pasan"
grep -o 'tests="[0-9]*" skipped="[0-9]*" failures="[0-9]*"' build/test-results/test/TEST-co.reparto.api.PedidoMapperTests.xml
```

```salida
las pruebas pasan
tests="3" skipped="0" failures="0"
```

La segunda prueba es una red de seguridad: si alguien agrega `costoInternoCop` a la respuesta, falla.

**Ejemplo 3 · Un destino con Lombok: el motivo del puente**

`reparto-api/src/main/java/co/reparto/api/ResumenLombok.java`

```java
package co.reparto.api;

import lombok.Data;

@Data
public class ResumenLombok {
	private long id;
	private String ciudad;
}
```

`reparto-api/src/main/java/co/reparto/api/PedidoMapper.java`

```java
package co.reparto.api;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)
public interface PedidoMapper {

	@Mapping(source = "nombreCliente", target = "cliente")
	@Mapping(target = "etiqueta", expression = "java(origen.getCiudad() + \" - \" + origen.getEstado())")
	PedidoResponse aRespuesta(PedidoInterno origen);

	ResumenLombok aResumen(PedidoInterno origen);
}
```

```bash
./gradlew -q compileJava 2>&1 | grep -v Picked
sed -n '/public ResumenLombok/,/^    }/p' $(find build/generated -name PedidoMapperImpl.java)
```

```salida
    public ResumenLombok aResumen(PedidoInterno origen) {
        if ( origen == null ) {
            return null;
        }

        ResumenLombok resumenLombok = new ResumenLombok();

        resumenLombok.setId( origen.getId() );
        resumenLombok.setCiudad( origen.getCiudad() );

        return resumenLombok;
    }
```

Aquí el destino es una clase Lombok: los setters (`setId`, `setCiudad`) **no existen en el código fuente**, los escribe Lombok al compilar. MapStruct los usa, y por eso la combinación necesita el puente del tema 2.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `new PedidoMapperImpl()` en la prueba | Probar la conversión sin arrancar Spring | La prueba tardaría segundos más y dependería del contexto |
| Prueba de `getRecordComponents()` | Vigila que no se filtre un campo interno | Un cambio descuidado podría exponer el costo |
| Origen `null` → `null` | Comportamiento seguro por defecto | `NullPointerException` en cada llamada |
| `@Data` en un **destino** | Lombok crea los setters que MapStruct usa | Sin Lombok no habría setters; con el orden equivocado MapStruct no los ve |

(Recuerda del capítulo 24: `@Data` es cómodo en objetos de datos sin relaciones, pero no en entidades JPA.)

#### Comprueba que funciona

1. Corre las pruebas. Debes ver: `tests="3" skipped="0" failures="0"`.
2. Lee `aResumen` generado. Debes ver: `resumenLombok.setId( origen.getId() );` y `resumenLombok.setCiudad( origen.getCiudad() );`.
3. Rompe y comprueba: agrega `long costoInternoCop` al final del `record` `PedidoResponse` (MapStruct lo llena solo, porque el origen tiene un campo con ese nombre). Debes ver: falla `elCostoInternoNoSale`. Devuélvelo.

**Si no ves eso:** `cannot find symbol: class PedidoMapperImpl` en la prueba → compila primero (`./gradlew compileJava`) para que exista el archivo generado. Las pruebas dan `NullPointerException` → faltaba `new PedidoMapperImpl()`: el campo `mapper` de la prueba no lo inyecta nadie.

**Para ir más allá:** [Documentación de MapStruct](https://mapstruct.org/documentation/stable/reference/html/) · [Integración con Lombok](https://mapstruct.org/faq/#can-i-use-mapstruct-together-with-project-lombok) · [lombok-mapstruct-binding](https://github.com/projectlombok/lombok-mapstruct-binding)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: sb25-mapstruct
pregunta: ¿Qué hace MapStruct?
opciones:
- Mapea URLs a controladores
- [x] Genera en compilación el código que convierte un objeto en otro (p. ej. entidad a DTO)
- Conecta a Kafka
- Cachea respuestas
pista: Evita escribir a mano la copia campo por campo.
paso: Convertir entidad a DTO a mano es tedioso y propenso a errores.
paso: MapStruct genera ese mapeo en compilación, con seguridad de tipos.
```

```practica
id: sb25-compilacion
pregunta: Una ventaja de MapStruct frente a mapear por reflexión en tiempo de ejecución es...
opciones:
- Que es más lento
- [x] Que el código se genera en compilación: es rápido y los errores se ven al compilar
- Que no necesita DTOs
- Que usa menos clases
pista: Lo que falla, falla al compilar, no en producción.
paso: La reflexión en runtime es más lenta y esconde errores hasta ejecutar.
paso: MapStruct genera código normal en compilación: veloz y verificado.
```
