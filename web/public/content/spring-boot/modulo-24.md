# Módulo 24: Lombok con criterio: qué genera, cuándo usarlo y cuándo preferir un record

**Objetivo:** entender qué hace Project Lombok por debajo (genera código Java mientras compilas), configurarlo bien en Gradle, usar las anotaciones seguras en servicios (`@Slf4j`, `@RequiredArgsConstructor`, `@Builder`, `@Value`), evitar la trampa de `@Data` en entidades JPA y decidir con criterio entre Lombok y un `record`, comprobándolo con el bytecode real (`javap`).

**Punto de partida:** este capítulo empieza un proyecto nuevo desde cero (tema 1), así que no necesitas los capítulos anteriores. Necesitas JDK 25 (capítulo 0, tema 1) y `curl`.

**Para practicar:** un proyecto nuevo `reparto-api` (paquete `co.reparto.api`) dentro de una carpeta de trabajo vacía, por ejemplo `~/labs/spring-boot/aurora`.

**Vienes de:** [Módulo 23: Documentación viva de APIs con OpenAPI 3 y Swagger UI](/curso/spring-boot/23).

**Sigues con:** [Módulo 25: MapStruct: convertir objetos internos en respuestas HTTP sin escribir cada campo](/curso/spring-boot/25).

## Aprende construyendo

### Tema 1: Un proyecto nuevo y la misma clase de tres maneras · Básico · 20 min

#### Explicación

Una clase que solo guarda datos (un identificador y un destino, por ejemplo) necesita, escrita a mano, campos, constructor, getters, `equals`, `hashCode` y `toString`: unas 38 líneas para dos campos. **Lombok** es una herramienta que, mientras compilas, lee anotaciones como `@Value` y escribe ese código por ti. Un **`record`** (Java 16 en adelante) hace lo mismo sin ninguna herramienta externa: lo trae el lenguaje.

**Para qué sirve:** decidir con datos. Si el lenguaje ya resuelve el caso (clases inmutables de datos), Lombok no hace falta; si no lo resuelve (inyección por constructor, registro de eventos, builders, entidades), Lombok ahorra código repetitivo.

**Cómo se hace:** vas a generar un proyecto con `lombok`, `web`, `data-jpa` y `h2` (una base de datos en memoria que se usará en el tema 4), y escribir la misma clase tres veces: a mano, con `@Value` y como `record`.

**Por qué funciona:** Lombok no cambia Java: se engancha al compilador (un «procesador de anotaciones») y agrega métodos a la clase antes de generar el `.class`. Por eso al final todo es Java normal, y se puede comprobar con `javap` (tema 5).

#### Ejemplos

```animacion
sb24-lombok-record
```

**Ejemplo 1 · Generar el proyecto**

```bash
curl -s https://start.spring.io/starter.zip -d type=gradle-project-kotlin -d language=java -d bootVersion=4.2.0 -d javaVersion=25 -d groupId=co.reparto -d artifactId=reparto-api -d name=reparto-api -d packageName=co.reparto.api -d dependencies=web,lombok,data-jpa,h2 -o reparto-api.zip
unzip -q reparto-api.zip -d reparto-api
cd reparto-api
sed -n '/^dependencies/,/^}/p' build.gradle.kts
```

```salida
dependencies {
	implementation("org.springframework.boot:spring-boot-h2console")
	implementation("org.springframework.boot:spring-boot-starter-data-jpa")
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	compileOnly("org.projectlombok:lombok")
	runtimeOnly("com.h2database:h2")
	annotationProcessor("org.projectlombok:lombok")
	testImplementation("org.springframework.boot:spring-boot-starter-data-jpa-test")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testCompileOnly("org.projectlombok:lombok")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
	testAnnotationProcessor("org.projectlombok:lombok")
}
```

**Ejemplo 2 · La misma clase, tres maneras**

`reparto-api/src/main/java/co/reparto/api/ResumenEnvioAMano.java`

```java
package co.reparto.api;

import java.util.Objects;

public final class ResumenEnvioAMano {
	private final long id;
	private final String destino;

	public ResumenEnvioAMano(long id, String destino) {
		this.id = id;
		this.destino = destino;
	}

	public long getId() {
		return id;
	}

	public String getDestino() {
		return destino;
	}

	@Override
	public boolean equals(Object o) {
		if (this == o) return true;
		if (!(o instanceof ResumenEnvioAMano otro)) return false;
		return id == otro.id && Objects.equals(destino, otro.destino);
	}

	@Override
	public int hashCode() {
		return Objects.hash(id, destino);
	}

	@Override
	public String toString() {
		return "ResumenEnvioAMano(id=" + id + ", destino=" + destino + ")";
	}
}
```

`reparto-api/src/main/java/co/reparto/api/ResumenEnvioLombok.java`

```java
package co.reparto.api;

import lombok.Value;

@Value
public class ResumenEnvioLombok {
	long id;
	String destino;
}
```

`reparto-api/src/main/java/co/reparto/api/ResumenEnvio.java`

```java
package co.reparto.api;

public record ResumenEnvio(long id, String destino) {
}
```

`reparto-api/src/main/java/co/reparto/api/Comparacion.java`

```java
package co.reparto.api;

public class Comparacion {
	public static void main(String[] args) {
		System.out.println(new ResumenEnvio(7, "Cali"));
		System.out.println(new ResumenEnvioLombok(7, "Cali"));
		System.out.println(new ResumenEnvioAMano(7, "Cali"));
		System.out.println("record igual: " + new ResumenEnvio(7, "Cali").equals(new ResumenEnvio(7, "Cali")));
		System.out.println("lombok igual: " + new ResumenEnvioLombok(7, "Cali").equals(new ResumenEnvioLombok(7, "Cali")));
	}
}
```

```bash
./gradlew -q compileJava 2>&1 | grep -v Picked
java -cp build/classes/java/main co.reparto.api.Comparacion 2>&1 | grep -v Picked
wc -l src/main/java/co/reparto/api/ResumenEnvio*.java
```

```salida
ResumenEnvio[id=7, destino=Cali]
ResumenEnvioLombok(id=7, destino=Cali)
ResumenEnvioAMano(id=7, destino=Cali)
record igual: true
lombok igual: true
  4 src/main/java/co/reparto/api/ResumenEnvio.java
 38 src/main/java/co/reparto/api/ResumenEnvioAMano.java
  9 src/main/java/co/reparto/api/ResumenEnvioLombok.java
 51 total
```

Entiende cada pieza antes de seguir:

| Forma | Líneas | Qué recibes | Cuándo elegirla |
|---|---|---|---|
| A mano | 38 | Todo, pero escrito y mantenido por ti | Casi nunca: cada campo nuevo exige tocar 4 métodos |
| `@Value` (Lombok) | 9 | Constructor, getters (`getId()`), `equals`, `hashCode`, `toString`, clase `final` | Código que ya usa Lombok y necesita getters con prefijo `get` |
| `record` | 4 | Constructor, accesores (`id()`), `equals`, `hashCode`, `toString`, clase `final` | **Primera opción** para datos inmutables en proyectos nuevos |

Los tres se comportan igual por fuera. Lo que cambia es quién escribe el código: tú, Lombok al compilar o el propio lenguaje.

#### Comprueba que funciona

1. Genera el proyecto y mira las dependencias. Debes ver: `compileOnly("org.projectlombok:lombok")` y `annotationProcessor("org.projectlombok:lombok")`.
2. Ejecuta `Comparacion`. Debes ver: las tres líneas (`ResumenEnvio[id=7, destino=Cali]`, y las otras dos con paréntesis) y `record igual: true`.
3. Rompe y comprueba: cambia el `7` de uno de los dos `ResumenEnvio` por `8` y repite. Debes ver: `record igual: false`. Devuélvelo a 7.

**Si no ves eso:** `unzip: command not found` → instala `unzip`. `cannot find symbol` al compilar → falta un archivo de los cuatro. Si los acentos salen como `?` en la consola, es la codificación de tu terminal; por eso el ejemplo usa «Cali».

### Tema 2: Configurar Lombok en Gradle: `compileOnly` y `annotationProcessor` · Intermedio · 15 min

#### Explicación

Lombok se declara **dos veces** en Gradle, y cada línea cumple un papel distinto: `compileOnly` pone las anotaciones (`@Value`, `@Slf4j`...) a disposición del compilador, y `annotationProcessor` instala el motor que de verdad genera el código.

**Para qué sirve:** entender el error más frecuente de Lombok. Si falta una de las dos líneas, el código **no se genera** y el compilador se queja de métodos que «no existen», un mensaje que despista porque parece culpa de tu clase.

**Cómo se hace:** el generador de proyectos (`start.spring.io`) ya escribió las dos líneas (y sus equivalentes para las pruebas, `testCompileOnly` y `testAnnotationProcessor`). No hay versión: Spring Boot la fija. Tú solo comprobarás qué pasa si falta la del procesador.

**Por qué funciona:** `compileOnly` significa «necesario al compilar, no se empaqueta en el programa final»; Lombok no hace falta en ejecución porque ya hizo su trabajo y desapareció del `.class`.

#### Ejemplos

```animacion
sb24-lombok-gradle
```

**Ejemplo 1 · Compila bien con las dos líneas**

```bash
./gradlew -q compileJava 2>&1 | grep -v Picked; echo "listo"
```

```salida
listo
```

Lo importante es que no aparezca ningún error antes de `listo`.

**Ejemplo 2 · Quitar `annotationProcessor` y ver el error**

```bash
cp build.gradle.kts ../build.guardado
sed -i '/^\tannotationProcessor("org.projectlombok:lombok")/d' build.gradle.kts
./gradlew -q compileJava 2>&1 | grep -o 'error: constructor [^;]*;' | sort -u
cp ../build.guardado build.gradle.kts
./gradlew -q compileJava 2>&1 | grep -v Picked; echo "restaurado"
```

```salida
error: constructor ResumenEnvioLombok in class ResumenEnvioLombok cannot be applied to given types;
restaurado
```

Sin el procesador, `@Value` queda como una etiqueta que nadie lee: la clase no tiene constructor con argumentos, y `new ResumenEnvioLombok(7, "Cali")` falla. El error apunta al sitio donde **usas** la clase, no a la anotación.

Entiende cada pieza antes de seguir:

| Línea | Para qué existe | Qué pasa si falta |
|---|---|---|
| `compileOnly("org.projectlombok:lombok")` | Trae las anotaciones al compilador | `package lombok does not exist` en los `import` |
| `annotationProcessor("org.projectlombok:lombok")` | Genera el código | La clase compila, pero sin constructores ni getters: fallan quienes la usan |
| `testCompileOnly` + `testAnnotationProcessor` | Lo mismo para las pruebas | Lombok funciona en `src/main` pero no en `src/test` |

#### Comprueba que funciona

1. Compila con las líneas originales. Debes ver: ningún error.
2. Quita `annotationProcessor` y compila. Debes ver: `error: constructor ResumenEnvioLombok in class ResumenEnvioLombok cannot be applied to given types;`.
3. Rompe y comprueba: en vez de quitar la línea, quita `compileOnly`. Debes ver: error de `package lombok does not exist`. Restaura las dos.

**Si no ves eso:** tras restaurar sigue fallando → el `cp` no se hizo; vuelve a generar el proyecto. Tu IDE marca errores aunque Gradle compile → activa «annotation processing» en la configuración del IDE (IntelliJ: *Settings → Build → Compiler → Annotation Processors*).

### Tema 3: Anotaciones seguras en un servicio: `@Slf4j`, `@RequiredArgsConstructor`, `@Builder` · Intermedio · 25 min

#### Explicación

Hay anotaciones de Lombok que casi no tienen riesgo y quitan mucho código repetido: `@Slf4j` (crea el registro `log`), `@RequiredArgsConstructor` (crea el constructor con los campos `final`, que Spring usa para inyectar dependencias) y `@Builder` (crea un constructor paso a paso, útil cuando una clase tiene varios campos).

**Para qué sirve:** un servicio típico escribe un `Logger`, un constructor y asigna campos: tres cosas que Lombok reduce a tres anotaciones. Aquí harás un cotizador de envíos con las tres.

**Cómo se hace:** un `@Component` con la regla de tarifa, un `@Service` con `@Slf4j` y `@RequiredArgsConstructor`, un controlador con `@RequiredArgsConstructor`, y un resultado `@Value @Builder`.

**Por qué funciona:** `@RequiredArgsConstructor` incluye en el constructor **solo los campos `final`**. Spring, al ver un único constructor, inyecta ahí los beans. Por eso es importante que las dependencias sean `final` (se verá qué pasa si no).

#### Ejemplos

```animacion
sb24-lombok-seguras
```

**Ejemplo 1 · El resultado con `@Builder` y la regla de tarifa**

`reparto-api/src/main/java/co/reparto/api/Cotizacion.java`

```java
package co.reparto.api;

import lombok.Builder;
import lombok.Value;

@Value
@Builder
public class Cotizacion {
	String destino;
	int pesoKg;
	@Builder.Default
	String moneda = "COP";
	long valor;
}
```

`reparto-api/src/main/java/co/reparto/api/ReglaTarifa.java`

```java
package co.reparto.api;

import org.springframework.stereotype.Component;

@Component
public class ReglaTarifa {

	public long valorPorKg(String destino) {
		return "Cali".equalsIgnoreCase(destino) ? 4500 : 3000;
	}
}
```

**Ejemplo 2 · El servicio y el controlador**

`reparto-api/src/main/java/co/reparto/api/CotizadorService.java`

```java
package co.reparto.api;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class CotizadorService {

	private final ReglaTarifa regla;

	public Cotizacion cotizar(String destino, int pesoKg) {
		log.info("Cotizando destino={} peso={}", destino, pesoKg);
		return Cotizacion.builder()
				.destino(destino)
				.pesoKg(pesoKg)
				.valor(regla.valorPorKg(destino) * pesoKg)
				.build();
	}
}
```

`reparto-api/src/main/java/co/reparto/api/CotizadorController.java`

```java
package co.reparto.api;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class CotizadorController {

	private final CotizadorService servicio;

	@GetMapping("/cotizar")
	public Cotizacion cotizar(@RequestParam String destino, @RequestParam int peso) {
		return servicio.cotizar(destino, peso);
	}
}
```

Entiende cada pieza antes de seguir:

| Anotación | Para qué existe | Qué pasa si falta |
|---|---|---|
| `@Slf4j` | Crea `private static final Logger log` | Hay que escribir el `Logger` a mano en cada clase |
| `@RequiredArgsConstructor` | Constructor con los campos `final`: Spring inyecta ahí | Spring no tiene cómo inyectar; los campos quedan `null` |
| `@Builder` | `Cotizacion.builder().destino(...).build()` | Un constructor con 4 argumentos del mismo aspecto (`String, int, String, long`), fácil de confundir |
| `@Builder.Default` | Valor por defecto del campo en el builder | Sin él, con un `@Builder` normal el campo quedaría `null` |
| `@Value` | Clase inmutable (campos `final`, sin setters) | El resultado podría modificarse después de calcularse |

**Ejemplo 3 · Arrancar, llamar y ver el registro**

```bash
nohup ./gradlew -q bootRun > ../app.log 2>&1 &
until grep -q "Started RepartoApi\|BUILD FAILED" ../app.log; do sleep 2; done; echo "arrancó"
curl -s 'localhost:8080/cotizar?destino=Cali&peso=3'; echo
curl -s 'localhost:8080/cotizar?destino=Pasto&peso=2'; echo
grep -o 'Cotizando.*' ../app.log
```

```salida
arrancó
{"destino":"Cali","moneda":"COP","pesoKg":3,"valor":13500}
{"destino":"Pasto","moneda":"COP","pesoKg":2,"valor":6000}
Cotizando destino=Cali peso=3
```

**Ejemplo 4 · Un campo que no es `final`: la trampa**

```bash
pkill -f '[R]epartoApiApplication'; sleep 3
cp src/main/java/co/reparto/api/CotizadorService.java ../servicio.guardado
sed -i 's/private final ReglaTarifa regla;/private ReglaTarifa regla;/' src/main/java/co/reparto/api/CotizadorService.java
nohup ./gradlew -q bootRun > ../app.log 2>&1 &
until grep -q "Started RepartoApi\|BUILD FAILED" ../app.log; do sleep 2; done; echo "arrancó igual"
curl -s -o /dev/null -w 'HTTP %{http_code}\n' 'localhost:8080/cotizar?destino=Cali&peso=3'
sleep 2; grep -o 'NullPointerException: Cannot invoke "[^"]*" because "[^"]*" is null' ../app.log | head -1
pkill -f '[R]epartoApiApplication'; sleep 3
cp ../servicio.guardado src/main/java/co/reparto/api/CotizadorService.java; echo "restaurado"
```

```salida
arrancó igual
HTTP 500
NullPointerException: Cannot invoke "co.reparto.api.ReglaTarifa.valorPorKg(String)" because "this.regla" is null
restaurado
```

La aplicación **arranca sin avisar** y falla en la primera petición: sin `final`, Lombok no incluye el campo en el constructor, Spring no tiene dónde inyectarlo y queda `null`. Es el error más difícil de ver de este capítulo, porque nada falla al compilar ni al arrancar.

#### Comprueba que funciona

1. Llama a `/cotizar?destino=Cali&peso=3`. Debes ver: `"valor":13500` y `"moneda":"COP"`.
2. Mira el registro. Debes ver: `Cotizando destino=Cali peso=3`.
3. Rompe y comprueba: quita el `final` de `regla` y llama otra vez. Debes ver: `HTTP 500` y un `NullPointerException`. Devuelve el `final`.

**Si no ves eso:** `Port 8080 was already in use` → queda un arranque anterior; ciérralo con `pkill -f RepartoApiApplication`. `cannot find symbol: variable log` → falta `@Slf4j` o el procesador del tema 2.

### Tema 4: La trampa: `@Data` en una entidad JPA · Avanzado · 30 min

#### Explicación

`@Data` es la anotación que más aparece en tutoriales: junta `@Getter`, `@Setter`, `@ToString`, `@EqualsAndHashCode` y `@RequiredArgsConstructor`. En una clase de datos simple es cómoda. En una **entidad JPA con relaciones** produce dos errores graves, y ninguno falla al compilar.

**Para qué sirve conocerlos:** son la causa de `StackOverflowError` misteriosos en producción y de objetos que «desaparecen» de un `Set` o de un `HashMap`.

**Cómo se hace:** vas a crear un pedido con líneas, primero con `@Data` (el modo malo) y luego con `@Getter`/`@Setter` y los métodos escritos con cuidado (el modo bueno), y a probar las dos versiones con pruebas automáticas.

**Por qué funciona (el fallo):** (1) `toString()` de `@Data` imprime **todos** los campos: el pedido imprime sus líneas y cada línea imprime su pedido, que imprime sus líneas… hasta desbordar la pila. (2) `hashCode()` de `@Data` depende de **todos** los campos: si cambias un campo después de meter el objeto en un `Set`, su código cambia y el conjunto ya no lo encuentra.

#### Ejemplos

```animacion
sb24-lombok-entity
```

**Ejemplo 1 · Las entidades con `@Data` (el modo malo)**

`reparto-api/src/main/java/co/reparto/api/PedidoMalo.java`

```java
package co.reparto.api;

import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import lombok.Data;

@Data
@Entity
public class PedidoMalo {
	@Id
	@GeneratedValue
	private Long id;
	private String cliente;
	@OneToMany(mappedBy = "pedido")
	private List<LineaMala> lineas = new ArrayList<>();
}
```

`reparto-api/src/main/java/co/reparto/api/LineaMala.java`

```java
package co.reparto.api;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import lombok.Data;

@Data
@Entity
public class LineaMala {
	@Id
	@GeneratedValue
	private Long id;
	private String producto;
	@ManyToOne
	private PedidoMalo pedido;
}
```

**Ejemplo 2 · Las entidades bien hechas**

`reparto-api/src/main/java/co/reparto/api/Pedido.java`

```java
package co.reparto.api;

import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;

@Entity
@Getter
@Setter
@NoArgsConstructor
@ToString
public class Pedido {
	@Id
	@GeneratedValue
	private Long id;
	private String cliente;
	@ToString.Exclude
	@OneToMany(mappedBy = "pedido", cascade = CascadeType.ALL)
	private List<Linea> lineas = new ArrayList<>();

	public void agregar(Linea linea) {
		lineas.add(linea);
		linea.setPedido(this);
	}

	@Override
	public boolean equals(Object o) {
		return o instanceof Pedido otro && id != null && id.equals(otro.id);
	}

	@Override
	public int hashCode() {
		return Pedido.class.hashCode();
	}
}
```

`reparto-api/src/main/java/co/reparto/api/Linea.java`

```java
package co.reparto.api;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;

@Entity
@Getter
@Setter
@NoArgsConstructor
@ToString
public class Linea {
	@Id
	@GeneratedValue
	private Long id;
	private String producto;
	@ToString.Exclude
	@ManyToOne
	private Pedido pedido;

	public Linea(String producto) {
		this.producto = producto;
	}

	@Override
	public boolean equals(Object o) {
		return o instanceof Linea otra && id != null && id.equals(otra.id);
	}

	@Override
	public int hashCode() {
		return Linea.class.hashCode();
	}
}
```

`reparto-api/src/main/java/co/reparto/api/PedidoRepositorio.java`

```java
package co.reparto.api;

import org.springframework.data.jpa.repository.JpaRepository;

public interface PedidoRepositorio extends JpaRepository<Pedido, Long> {
}
```

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `@Getter` + `@Setter` en vez de `@Data` | Solo lo necesario, sin `equals`/`hashCode`/`toString` automáticos | `@Data` genera los tres con todos los campos |
| `@ToString.Exclude` en un lado de la relación | Corta el ciclo pedido ↔ línea | `toString()` desborda la pila |
| `equals` por `id` (si no es `null`) | Dos entidades son la misma si tienen el mismo id | Dos pedidos nuevos sin id serían «iguales» entre sí si solo se comparase el resto |
| `hashCode` constante por clase | No cambia aunque cambien los campos ni cuando la base asigna el `id` | El objeto se pierde de los `Set` al guardarlo |
| `@NoArgsConstructor` | JPA necesita un constructor sin argumentos | Hibernate falla al crear la entidad |

**Ejemplo 3 · Las pruebas que demuestran los dos fallos**

`reparto-api/src/test/java/co/reparto/api/EntidadesConLombokTests.java`

```java
package co.reparto.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.HashSet;
import java.util.Set;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;

@DataJpaTest
class EntidadesConLombokTests {

	@Autowired
	PedidoRepositorio repositorio;

	@Test
	void dataEnEntidadReventaToString() {
		PedidoMalo pedido = new PedidoMalo();
		LineaMala linea = new LineaMala();
		linea.setPedido(pedido);
		pedido.getLineas().add(linea);
		assertThatThrownBy(pedido::toString).isInstanceOf(StackOverflowError.class);
	}

	@Test
	void dataEnEntidadPierdeElementosDelSet() {
		PedidoMalo pedido = new PedidoMalo();
		pedido.setCliente("Ana");
		Set<PedidoMalo> conjunto = new HashSet<>();
		conjunto.add(pedido);
		pedido.setCliente("Ana Gómez");
		assertThat(conjunto.contains(pedido)).isFalse();
	}

	@Test
	void laEntidadBienHechaNoRecursaYSigueEnElSet() {
		Pedido pedido = new Pedido();
		pedido.setCliente("Ana");
		pedido.agregar(new Linea("Caja pequeña"));
		Set<Pedido> conjunto = new HashSet<>();
		conjunto.add(pedido);
		Pedido guardado = repositorio.saveAndFlush(pedido);
		pedido.setCliente("Ana Gómez");
		assertThat(guardado.toString()).startsWith("Pedido(id=").doesNotContain("lineas");
		assertThat(conjunto.contains(pedido)).isTrue();
		assertThat(guardado.getLineas().get(0).toString()).startsWith("Linea(id=");
	}
}
```

```bash
pkill -f '[R]epartoApiApplication'; sleep 2
./gradlew -q test > ../test.log 2>&1 && echo "las pruebas pasan"
grep -o 'tests="[0-9]*" skipped="[0-9]*" failures="[0-9]*"' build/test-results/test/TEST-co.reparto.api.EntidadesConLombokTests.xml
```

```salida
las pruebas pasan
tests="3" skipped="0" failures="0"
```

Las dos primeras pruebas **pasan porque `@Data` falla**: demuestran el desbordamiento de la pila y la pérdida del elemento en el `Set`. La tercera comprueba que la versión buena no tiene ninguno de los dos.

**Ejemplo 4 · Quitar el corte del ciclo**

```bash
cp src/main/java/co/reparto/api/Pedido.java ../pedido.guardado; cp src/main/java/co/reparto/api/Linea.java ../linea.guardado
sed -i '/@ToString.Exclude/d' src/main/java/co/reparto/api/Pedido.java src/main/java/co/reparto/api/Linea.java
./gradlew test --console=plain > ../test.log 2>&1 || echo "una prueba falla"
grep -o "EntidadesConLombokTests > [A-Za-z]*() FAILED" ../test.log
grep -q StackOverflowError build/test-results/test/TEST-co.reparto.api.EntidadesConLombokTests.xml && echo "aparece StackOverflowError"
cp ../pedido.guardado src/main/java/co/reparto/api/Pedido.java; cp ../linea.guardado src/main/java/co/reparto/api/Linea.java
./gradlew -q test > ../test.log 2>&1 && echo "restaurado: las pruebas pasan"
```

```salida
una prueba falla
EntidadesConLombokTests > laEntidadBienHechaNoRecursaYSigueEnElSet() FAILED
aparece StackOverflowError
restaurado: las pruebas pasan
```

Sin `@ToString.Exclude` la versión «buena» cae en el mismo ciclo que `@Data`: el problema no era Lombok, era imprimir ambos lados de una relación.

#### Comprueba que funciona

1. Corre las pruebas. Debes ver: `tests="3" skipped="0" failures="0"`.
2. Lee la primera prueba. Debes ver: el `toString` de un `PedidoMalo` lanza `StackOverflowError`.
3. Rompe y comprueba: quita los dos `@ToString.Exclude`. Debes ver: falla `laEntidadBienHechaNoRecursaYSigueEnElSet`. Restáuralos.

**Si no ves eso:** `package org.springframework.boot.data.jpa.test.autoconfigure does not exist` → en Spring Boot 4 `@DataJpaTest` está en ese paquete (en Boot 3 estaba en `...boot.test.autoconfigure.orm.jpa`); los ejemplos viejos usan el paquete anterior. `Unable to find a @SpringBootConfiguration` → las pruebas deben estar en `co.reparto.api`.

### Tema 5: Mirar el código que Lombok escribió: `javap` · Avanzado · 20 min

#### Explicación

Todo lo anterior se puede verificar sin fe: el compilador deja los `.class` y la herramienta `javap` (viene con el JDK) lista qué métodos tiene cada clase, incluidos los que escribió Lombok.

**Para qué sirve:** cuando dudes de qué hace una anotación, no busques en un foro: compila y pregunta al `.class`. También ayuda a comparar con un `record`.

**Cómo se hace:** `javap -p -cp build/classes/java/main co.reparto.api.<Clase>`. La opción `-p` muestra también lo privado; `-c` muestra las instrucciones (el código real).

**Por qué funciona:** Lombok edita el código **antes** de generar el `.class`, así que lo que ves en `javap` es lo que ejecuta la JVM.

#### Ejemplos

```animacion
sb24-lombok-javap
```

**Ejemplo 1 · `@Value` frente a `record`**

```bash
./gradlew -q compileJava 2>&1 | grep -v Picked
javap -cp build/classes/java/main -p co.reparto.api.ResumenEnvioLombok 2>&1 | grep -v Picked
javap -cp build/classes/java/main -p co.reparto.api.ResumenEnvio 2>&1 | grep -v Picked
```

```salida
Compiled from "ResumenEnvioLombok.java"
public final class co.reparto.api.ResumenEnvioLombok {
  private final long id;
  private final java.lang.String destino;
  public co.reparto.api.ResumenEnvioLombok(long, java.lang.String);
  public long getId();
  public java.lang.String getDestino();
  public boolean equals(java.lang.Object);
  public int hashCode();
  public java.lang.String toString();
}
Compiled from "ResumenEnvio.java"
public final class co.reparto.api.ResumenEnvio extends java.lang.Record {
  private final long id;
  private final java.lang.String destino;
  public co.reparto.api.ResumenEnvio(long, java.lang.String);
  public final java.lang.String toString();
  public final int hashCode();
  public final boolean equals(java.lang.Object);
  public long id();
  public java.lang.String destino();
}
```

Los dos tienen la misma funcionalidad, pero el `record` hereda de `java.lang.Record` y sus accesores se llaman `id()`, no `getId()`. Un detalle práctico: algunas librerías antiguas (que buscan `getX()`) funcionan mejor con Lombok; Jackson 3 y Spring 7 leen los dos.

**Ejemplo 2 · `@Slf4j`, `@RequiredArgsConstructor` y `@Builder` por dentro**

```bash
javap -cp build/classes/java/main -p co.reparto.api.CotizadorService 2>&1 | grep -v Picked
javap -cp build/classes/java/main -p co.reparto.api.Cotizacion 2>&1 | grep -v Picked
javap -cp build/classes/java/main -p -c co.reparto.api.CotizadorService 2>&1 | grep -E "LoggerFactory"
```

```salida
Compiled from "CotizadorService.java"
public class co.reparto.api.CotizadorService {
  private static final org.slf4j.Logger log;
  private final co.reparto.api.ReglaTarifa regla;
  public co.reparto.api.Cotizacion cotizar(java.lang.String, int);
  public co.reparto.api.CotizadorService(co.reparto.api.ReglaTarifa);
  static {};
}
Compiled from "Cotizacion.java"
public final class co.reparto.api.Cotizacion {
  private final java.lang.String destino;
  private final int pesoKg;
  private final java.lang.String moneda;
  private final long valor;
  private static java.lang.String $default$moneda();
  co.reparto.api.Cotizacion(java.lang.String, int, java.lang.String, long);
  public static co.reparto.api.Cotizacion$CotizacionBuilder builder();
  public java.lang.String getDestino();
  public int getPesoKg();
  public java.lang.String getMoneda();
  public long getValor();
  public boolean equals(java.lang.Object);
  public int hashCode();
  public java.lang.String toString();
}
         2: invokestatic  #61                 // Method org/slf4j/LoggerFactory.getLogger:(Ljava/lang/Class;)Lorg/slf4j/Logger;
```

Se ve en el `.class`: el campo `log` estático, el constructor `CotizadorService(ReglaTarifa)`, el método `builder()` y el método `$default$moneda()` que alimenta `@Builder.Default`.

Entiende cada pieza antes de seguir:

| Qué ves en `javap` | Quién lo escribió | Qué pasa si falta |
|---|---|---|
| `private static final Logger log` | `@Slf4j` | Hay que declararlo a mano |
| `CotizadorService(ReglaTarifa)` | `@RequiredArgsConstructor` | Spring no puede inyectar |
| `builder()` | `@Builder` | No hay constructor paso a paso |
| `equals`, `hashCode`, `toString` | `@Value` | Se comparan por referencia, no por contenido |

**Ejemplo 3 · Cuándo elegir cada cosa**

Una regla simple, sacada de lo que acabas de comprobar:

| Caso | Elección | Razón |
|---|---|---|
| DTO o resultado inmutable en un proyecto nuevo | `record` | Cero dependencias, 4 líneas |
| Servicio con dependencias | `@RequiredArgsConstructor` | Evita el constructor y asegura que sean `final` |
| Registro de eventos | `@Slf4j` | Sin riesgo |
| Objeto con muchos campos opcionales | `@Builder` (o un `record` con un método estático) | Evita constructores de 8 argumentos |
| Entidad JPA | `@Getter`/`@Setter`, nunca `@Data`; `equals`/`hashCode` escritos con cuidado | Tema 4 |

#### Comprueba que funciona

1. Haz `javap` de `ResumenEnvioLombok`. Debes ver: `getId()`, `getDestino()` y `equals`, `hashCode`, `toString`.
2. Haz `javap` de `CotizadorService`. Debes ver: `private static final org.slf4j.Logger log;` y el constructor que recibe `ReglaTarifa`.
3. Rompe y comprueba: quita `@Slf4j` de `CotizadorService` y compila. Debes ver: `cannot find symbol` en la línea `log.info(...)`. Restáuralo.

**Si no ves eso:** `javap: command not found` → `JAVA_HOME` no apunta al JDK (con un JRE no viene `javap`). `class not found` → compila antes (`./gradlew compileJava`) y revisa el nombre completo con el paquete.

**Para ir más allá:** [Lombok: lista de anotaciones](https://projectlombok.org/features/) · [Records en Java](https://docs.oracle.com/en/java/javase/25/language/records.html) · [Lombok y JPA: `@EqualsAndHashCode`](https://projectlombok.org/features/EqualsAndHashCode)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: sb24-lombok
pregunta: ¿Qué hace Lombok con anotaciones como @Getter o @Data?
opciones:
- Ejecuta la app
- [x] Genera en compilación el código repetitivo (getters, setters, equals, etc.)
- Conecta a la base de datos
- Crea endpoints
pista: Menos boilerplate escrito a mano.
paso: Escribir getters/setters/equals a mano es repetitivo.
paso: Lombok los genera en tiempo de compilación a partir de anotaciones.
```

```practica
id: sb24-record
pregunta: Para un objeto de datos INMUTABLE, ¿qué conviene preferir antes que Lombok?
texto: record
pista: Java ya trae la herramienta nativa para inmutables.
paso: Lombok @Data genera setters (mutable), menos ideal para inmutables.
paso: Un record nativo ya da inmutabilidad, equals y toString sin Lombok.
```
