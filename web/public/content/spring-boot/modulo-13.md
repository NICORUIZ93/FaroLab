# Módulo 13: Spring Batch

**Objetivo:** escribir un job de Spring Batch que lea un archivo CSV de pedidos, calcule la tarifa de cada uno, los guarde en la base de datos por chunks, se reinicie desde donde falló y entender por qué un job terminado no se vuelve a ejecutar con los mismos parámetros.

**Punto de partida:** este capítulo empieza un proyecto nuevo desde cero (tema 1), así que no necesitas los capítulos anteriores. Solo necesitas JDK 25 (capítulo 0, tema 1).

**Para practicar:** un proyecto nuevo `reparto-api` (mismo nombre y paquete `co.reparto.api`) generado como dice el tema 1, para que el lote no se mezcle con la API web; guarda el del capítulo 12 en otra carpeta. Las líneas del log son largas: aquí se muestran solo las que importan, copiadas tal cual.

**Vienes de:** [Módulo 12: Eventos con Apache Kafka](/curso/spring-boot/12).

**Sigues con:** [Módulo 14: Spring WebFlux](/curso/spring-boot/14).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 5 min

#### Explicación

Hasta el capítulo 12, `reparto-api` atiende pedidos de uno en uno: llega una petición HTTP o un mensaje y se procesa. Pero cada noche una empresa aliada manda un archivo `pedidos.csv` con cientos de pedidos. Para eso existe **Spring Batch**: un job que lee el archivo, calcula la tarifa de cada pedido y lo guarda en la base de datos, por bloques y sin perder el avance si algo falla. Lo nuevo va resaltado.

```mermaid
flowchart LR
    csv["pedidos.csv"] --> job["Job importarPedidos<br/>(nuevo)"]
    subgraph step["Step cargarPedidos (nuevo)"]
        r["ItemReader"] --> p["ItemProcessor<br/>tarifa"] --> w["ItemWriter"]
    end
    job --> step
    w --> db[("tabla pedido")]
    job -.-> meta[("tablas BATCH_*<br/>el avance")]
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class job,r,p,w nuevo
```

#### Ejemplos

```animacion
sb13-donde-estamos
```

**Ejemplo 1 · Generar el proyecto con Spring Batch**

Con la API de start.spring.io pides el proyecto con dos dependencias: `batch-jdbc` (Spring Batch que guarda su avance en una base de datos) y `h2` (una base de datos en memoria, para practicar sin instalar nada).

```salida
$ curl -s https://start.spring.io/starter.zip -d type=gradle-project-kotlin -d language=java -d bootVersion=4.2.0 -d groupId=co.reparto -d artifactId=reparto-api -d name=reparto-api -d packageName=co.reparto.api -d javaVersion=25 -d dependencies=batch-jdbc,h2 -o reparto-api.zip && unzip -q reparto-api.zip -d reparto-api && cd reparto-api && find . -type f -not -path "./gradle/*" | sort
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

Este es el `build.gradle.kts` del capítulo (start.spring.io agrega también `spring-boot-h2console`, la consola web de H2; aquí se quitó porque no se usa):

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
		// Fija Java 25 para garantizar compilación reproducible en cualquier equipo
		languageVersion = JavaLanguageVersion.of(25)
	}
}

repositories {
	mavenCentral()
}

dependencies {
	// Agrega Spring Batch con repositorio JDBC para registrar ejecuciones y permitir reinicios
	implementation("org.springframework.boot:spring-boot-starter-batch-jdbc")
	// Base embebida para alojar las tablas BATCH_* sin instalar un motor externo
	runtimeOnly("com.h2database:h2")
	testImplementation("org.springframework.boot:spring-boot-starter-batch-jdbc-test")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.withType<Test> {
	useJUnitPlatform()
}
```

**Ejemplo 2 · Arranca sin ningún job**

Sin cambiar nada más, ejecuta la aplicación.

```salida
$ ./gradlew bootRun
 :: Spring Boot ::                (v4.2.0)
2026-12-08T22:51:42.203-05:00  INFO 8913 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 1.098 seconds (process running for 1.369)
2026-12-08T22:51:42.205-05:00  INFO 8913 --- [reparto-api] [           main] o.s.b.b.a.JobLauncherApplicationRunner   : Running default command line with: []
BUILD SUCCESSFUL in 2s
```

Spring Boot arranca, crea la base H2 en memoria y el lanzador de jobs (`JobLauncherApplicationRunner`) busca jobs para ejecutar. Todavía no hay ninguno, así que la aplicación termina. En el tema 2 escribes el primero.

#### Comprueba que funciona

1. Guarda el proyecto del capítulo 12 en otra carpeta, genera el nuevo con el `curl` del Ejemplo 1 y lista sus archivos. Debes ver: `./build.gradle.kts` y `./src/main/java/co/reparto/api/RepartoApiApplication.java`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** la aplicación se queda corriendo con `Tomcat started on port 8080` → estás en la carpeta del proyecto web del capítulo 12; entra a la carpeta nueva. `build.gradle.kts` no menciona `batch` → faltó `batch-jdbc` en las dependencias del `curl`; genera otra vez.

### Tema 2: Job y Step · Fundamentos · 15 min

#### Explicación

**Qué es:** piensa en la lista de tareas del cierre del día en una bodega: primero contar paquetes, después cerrar la caja. La lista completa es un **Job** (trabajo por lotes) y cada tarea es un **Step** (paso). El step más simple es un **Tasklet**: un bloque de código que se ejecuta una vez.

**Para qué sirve:** Reparto necesita procesos que nadie dispara desde una pantalla: importar el archivo de la noche, cerrar el día. Con Job y Step, Spring Batch los ejecuta en orden, registra cuándo empezó y terminó cada paso y si salió bien (`COMPLETED`) o mal (`FAILED`).

**Cómo se hace:** creas un `@Bean` de tipo `Step` con `StepBuilder` y un tasklet, y un `@Bean` de tipo `Job` con `JobBuilder` que lo empieza con `start`. Al arrancar, Spring Boot ejecuta el job solo.

#### Ejemplos

```animacion
sb13-job-step
```

**Ejemplo 1 · Un job con un solo step**

Crea la carpeta `lote` y, dentro, la clase de configuración del job.

`src/main/java/co/reparto/api/lote/ImportarPedidosConfig.java`

```java
package co.reparto.api.lote;

import org.springframework.batch.core.job.Job;
import org.springframework.batch.core.job.builder.JobBuilder;
import org.springframework.batch.core.repository.JobRepository;
import org.springframework.batch.core.step.Step;
import org.springframework.batch.core.step.builder.StepBuilder;
import org.springframework.batch.infrastructure.repeat.RepeatStatus;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class ImportarPedidosConfig {

    @Bean
    // JobRepository persiste en base de datos el estado y avance de cada step
    Step saludar(JobRepository jobRepository) {
        return new StepBuilder("saludar", jobRepository)
                .tasklet((contribution, chunkContext) -> {
                    System.out.println("Hola desde el step saludar");
                    // Indica a Spring Batch que la tarea concluyó y no debe reintentarse en bucle
                    return RepeatStatus.FINISHED;
                })
                .build();
    }

    @Bean
    Job importarPedidos(JobRepository jobRepository, Step saludar) {
        // Spring Boot ejecuta automáticamente al arrancar los beans Job que encuentre
        return new JobBuilder("importarPedidos", jobRepository)
                .start(saludar)
                .build();
    }
}
```

```salida
$ ./gradlew bootRun
2026-12-08T22:51:39.641-05:00  INFO 8832 --- [reparto-api] [           main] o.s.b.c.l.s.TaskExecutorJobLauncher      : Job: [SimpleJob: [name=importarPedidos]] launched with the following parameters: [{}]
2026-12-08T22:51:39.666-05:00  INFO 8832 --- [reparto-api] [           main] o.s.batch.core.step.AbstractStep         : Executing step: [saludar]
Hola desde el step saludar
2026-12-08T22:51:39.674-05:00  INFO 8832 --- [reparto-api] [           main] o.s.batch.core.step.AbstractStep         : Step: [saludar] executed in 8ms
2026-12-08T22:51:39.681-05:00  INFO 8832 --- [reparto-api] [           main] o.s.b.c.l.s.TaskExecutorJobLauncher      : Job: [SimpleJob: [name=importarPedidos]] completed with the following parameters: [{}] and the following status: [COMPLETED] in 34ms
BUILD SUCCESSFUL in 3s
```

El log cuenta la historia: el job `importarPedidos` arranca, ejecuta el step `saludar` (que imprime su línea) y termina con estado `COMPLETED`. `RepeatStatus.FINISHED` le dice al tasklet que ya terminó.

**Ejemplo 2 · Dos steps en orden**

Agrega un segundo step y encadénalo con `next`.

`src/main/java/co/reparto/api/lote/ImportarPedidosConfig.java` <!-- sb13-179 -->

```java
package co.reparto.api.lote;

import org.springframework.batch.core.job.Job;
import org.springframework.batch.core.job.builder.JobBuilder;
import org.springframework.batch.core.repository.JobRepository;
import org.springframework.batch.core.step.Step;
import org.springframework.batch.core.step.builder.StepBuilder;
import org.springframework.batch.infrastructure.repeat.RepeatStatus;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class ImportarPedidosConfig {

    @Bean
    Step saludar(JobRepository jobRepository) {
        return new StepBuilder("saludar", jobRepository)
                .tasklet((contribution, chunkContext) -> {
                    System.out.println("Hola desde el step saludar");
                    // Devuelve FINISHED para dar paso al siguiente step de la secuencia
                    return RepeatStatus.FINISHED;
                })
                .build();
    }

    @Bean
    Step despedir(JobRepository jobRepository) {
        return new StepBuilder("despedir", jobRepository)
                .tasklet((contribution, chunkContext) -> {
                    System.out.println("Chao desde el step despedir");
                    return RepeatStatus.FINISHED;
                })
                .build();
    }

    @Bean
    Job importarPedidos(JobRepository jobRepository, Step saludar, Step despedir) {
        return new JobBuilder("importarPedidos", jobRepository)
                .start(saludar)
                // Encadena el segundo step solo si el primero completa sin fallos
                .next(despedir)
                .build();
    }
}
```

```salida
$ ./gradlew bootRun
2026-12-08T22:46:53.249-05:00  INFO 2700 --- [reparto-api] [           main] o.s.b.c.l.s.TaskExecutorJobLauncher      : Job: [SimpleJob: [name=importarPedidos]] launched with the following parameters: [{}]
2026-12-08T22:46:53.272-05:00  INFO 2700 --- [reparto-api] [           main] o.s.batch.core.step.AbstractStep         : Executing step: [saludar]
Hola desde el step saludar
2026-12-08T22:46:53.281-05:00  INFO 2700 --- [reparto-api] [           main] o.s.batch.core.step.AbstractStep         : Step: [saludar] executed in 10ms
2026-12-08T22:46:53.290-05:00  INFO 2700 --- [reparto-api] [           main] o.s.batch.core.step.AbstractStep         : Executing step: [despedir]
Chao desde el step despedir
2026-12-08T22:46:53.292-05:00  INFO 2700 --- [reparto-api] [           main] o.s.batch.core.step.AbstractStep         : Step: [despedir] executed in 2ms
2026-12-08T22:46:53.298-05:00  INFO 2700 --- [reparto-api] [           main] o.s.b.c.l.s.TaskExecutorJobLauncher      : Job: [SimpleJob: [name=importarPedidos]] completed with the following parameters: [{}] and the following status: [COMPLETED] in 44ms
BUILD SUCCESSFUL in 4s
```

`despedir` empieza solo cuando `saludar` terminó bien. Si el primero fallara, el job se detendría ahí con estado `FAILED`.

#### Comprueba que funciona

1. Guarda `ImportarPedidosConfig.java` en la carpeta `lote` y ejecuta `./gradlew bootRun`. Debes ver: `Executing step: [saludar]`, `Hola desde el step saludar` y `status: [COMPLETED]`.
2. Agrega el step `despedir` con `next` y ejecuta otra vez. Debes ver: `Hola desde el step saludar` antes de `Chao desde el step despedir`, y al final `status: [COMPLETED]`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Job y Step», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** sigue saliendo `Running default command line with: []` y nada más → la clase no tiene `@Configuration` o el `Job` no tiene `@Bean`. No sale `despedir` → el job todavía usa solo `.start(saludar)`; encadena con `.next(despedir)`.

### Tema 3: Procesamiento por chunks (chunk-oriented processing) · Aplicación · 15 min

#### Explicación

**Qué es:** cargar un camión de a 3 cajas por viaje, no de a una ni todas de golpe. Un **step por chunks** lee los datos uno por uno y, cuando junta un **chunk** (bloque) del tamaño que elegiste, los escribe todos juntos en una sola transacción.

**Para qué sirve:** si Reparto importara 10.000 pedidos en una sola transacción, un error en el último borraría todo el trabajo; si los guardara de a uno, sería muy lento. Con chunks de 100, cada bloque queda guardado y un error solo deshace el bloque en el que ocurrió.

**Cómo se hace:** en el `StepBuilder` pones `.chunk(tamaño)`, el `transactionManager`, un lector (`reader`) y un escritor (`writer`). El escritor recibe un `Chunk` con los elementos del bloque.

#### Ejemplos

```animacion
sb13-chunks
```

**Ejemplo 1 · Cinco clientes en chunks de 2**

Un `ListItemReader` lee de una lista en memoria; el escritor imprime cada chunk que recibe. Reemplaza la clase completa:

`src/main/java/co/reparto/api/lote/ImportarPedidosConfig.java` <!-- sb13-263 -->

```java
package co.reparto.api.lote;

import java.util.List;
import org.springframework.batch.core.job.Job;
import org.springframework.batch.core.job.builder.JobBuilder;
import org.springframework.batch.core.repository.JobRepository;
import org.springframework.batch.core.step.Step;
import org.springframework.batch.core.step.builder.StepBuilder;
import org.springframework.batch.infrastructure.item.support.ListItemReader;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.transaction.PlatformTransactionManager;

@Configuration
class ImportarPedidosConfig {

    @Bean
    Step leerClientes(JobRepository jobRepository, PlatformTransactionManager transactionManager) {
        return new StepBuilder("leerClientes", jobRepository)
                // Agrupa de a 2 elementos por bloque para aislar transacciones y fallos
                .<String, String>chunk(2)
                // Abre y confirma una transacción independiente por cada chunk escrito
                .transactionManager(transactionManager)
                .reader(new ListItemReader<>(List.of("Ana", "Luis", "Marta", "Pedro", "Sofía")))
                .writer(chunk -> System.out.println("Escribiendo chunk: " + chunk.getItems()))
                .build();
    }

    @Bean
    Job importarPedidos(JobRepository jobRepository, Step leerClientes) {
        return new JobBuilder("importarPedidos", jobRepository)
                .start(leerClientes)
                .build();
    }
}
```

```salida
$ ./gradlew bootRun
2026-12-08T22:47:25.174-05:00  INFO 3120 --- [reparto-api] [           main] o.s.batch.core.step.AbstractStep         : Executing step: [leerClientes]
Escribiendo chunk: [Ana, Luis]
Escribiendo chunk: [Marta, Pedro]
Escribiendo chunk: [Sofía]
2026-12-08T22:47:25.191-05:00  INFO 3120 --- [reparto-api] [           main] o.s.batch.core.step.AbstractStep         : Step: [leerClientes] executed in 17ms
BUILD SUCCESSFUL in 9s
```

Cinco elementos en bloques de 2 dan tres chunks: dos llenos y uno con lo que sobró.

**Ejemplo 2 · Cambiar el tamaño del chunk a 3**

En la línea del chunk, cambia `chunk(2)` por `chunk(3)`. Nada más cambia.

```salida
$ ./gradlew bootRun
2026-12-08T22:47:30.291-05:00  INFO 3237 --- [reparto-api] [           main] o.s.batch.core.step.AbstractStep         : Executing step: [leerClientes]
Escribiendo chunk: [Ana, Luis, Marta]
Escribiendo chunk: [Pedro, Sofía]
2026-12-08T22:47:30.300-05:00  INFO 3237 --- [reparto-api] [           main] o.s.batch.core.step.AbstractStep         : Step: [leerClientes] executed in 9ms
BUILD SUCCESSFUL in 4s
```

Ahora son dos chunks: uno de 3 y otro de 2. El tamaño decide cuántos elementos se escriben (y se confirman en la base) en cada viaje.

#### Comprueba que funciona

1. Reemplaza la clase por la del Ejemplo 1 y ejecuta `./gradlew bootRun`. Debes ver: `Escribiendo chunk: [Ana, Luis]`, `Escribiendo chunk: [Marta, Pedro]` y `Escribiendo chunk: [Sofía]`.
2. Cambia `chunk(2)` por `chunk(3)` y ejecuta otra vez. Debes ver: `Escribiendo chunk: [Ana, Luis, Marta]` y `Escribiendo chunk: [Pedro, Sofía]`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Procesamiento por chunks (chunk-oriented processing)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** cada nombre sale en su propia línea → el escritor imprime elemento por elemento; imprime el `Chunk` completo como en el ejemplo. Sale el mismo resultado con `chunk(3)` → no guardaste el archivo antes de ejecutar.

### Tema 4: ItemReader: leer un CSV con FlatFileItemReader · Aplicación · 20 min

#### Explicación

**Qué es:** el que abre las cajas que llegan y saca los paquetes de a uno. Un **ItemReader** entrega un elemento cada vez que se le pide y `null` cuando ya no hay más. **FlatFileItemReader** es el lector de Spring Batch para archivos de texto, como un CSV: convierte cada línea en un objeto.

**Para qué sirve:** el archivo de la empresa aliada trae una línea por pedido. Sin el lector tendrías que abrir el archivo, saltar el encabezado, partir cada línea por comas y convertir números a mano. Además, el lector recuerda en qué línea va, y eso permite reiniciar (tema 7).

**Cómo se hace:** escribes un record con los campos del CSV, armas el lector con `FlatFileItemReaderBuilder` (archivo, líneas a saltar, nombres de columnas, tipo destino) y lo pones como `reader` del step.

#### Ejemplos

```animacion
sb13-item-reader
```

**Ejemplo 1 · El archivo pedidos.csv, línea por línea**

Crea la carpeta `data` en la raíz del proyecto (junto a `build.gradle.kts`) con este archivo, y el record que representa una línea:

`data/pedidos.csv`

```text
id,cliente,direccion,pesoKg
1,Ana Gómez,Calle 80 # 15-20,2
2,Luis Peña,Carrera 7 # 72-10,5
3,Marta Ríos,Avenida 68 # 22-31,51
4,Pedro Gil,Calle 26 # 40-11,1
5,Sofía Lara,Calle 53 # 9-14,3
```

`src/main/java/co/reparto/api/lote/PedidoCsv.java`

```java
package co.reparto.api.lote;

/** Una línea del archivo pedidos.csv. */
public record PedidoCsv(Long id, String cliente, String direccion, int pesoKg) {
}
```

`src/main/java/co/reparto/api/lote/ImportarPedidosConfig.java` <!-- sb13-371 -->

<details>
<summary>Red de seguridad: ver código completo (50 líneas)</summary>

```java
package co.reparto.api.lote;

import org.springframework.batch.core.job.Job;
import org.springframework.batch.core.job.builder.JobBuilder;
import org.springframework.batch.core.repository.JobRepository;
import org.springframework.batch.core.step.Step;
import org.springframework.batch.core.step.builder.StepBuilder;
import org.springframework.batch.infrastructure.item.file.FlatFileItemReader;
import org.springframework.batch.infrastructure.item.file.builder.FlatFileItemReaderBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.FileSystemResource;
import org.springframework.transaction.PlatformTransactionManager;

@Configuration
class ImportarPedidosConfig {

    @Bean
    FlatFileItemReader<PedidoCsv> lectorPedidos() {
        return new FlatFileItemReaderBuilder<PedidoCsv>()
                .name("lectorPedidos")
                .resource(new FileSystemResource("data/pedidos.csv"))
                // Salta el encabezado CSV para no intentar convertir nombres de columnas en números
                .linesToSkip(1)
                .delimited()
                .names("id", "cliente", "direccion", "pesoKg")
                // Convierte cada fila al record PedidoCsv aplicando conversión de tipos automática
                .targetType(PedidoCsv.class)
                .build();
    }

    @Bean
    Step cargarPedidos(JobRepository jobRepository, PlatformTransactionManager transactionManager,
            FlatFileItemReader<PedidoCsv> lectorPedidos) {
        return new StepBuilder("cargarPedidos", jobRepository)
                // Procesa y confirma bloques de 3 líneas para equilibrar velocidad y recuperación
                .<PedidoCsv, PedidoCsv>chunk(3)
                .transactionManager(transactionManager)
                .reader(lectorPedidos)
                .writer(chunk -> chunk.getItems().forEach(p -> System.out.println("Leído: " + p)))
                .build();
    }

    @Bean
    Job importarPedidos(JobRepository jobRepository, Step cargarPedidos) {
        return new JobBuilder("importarPedidos", jobRepository)
                .start(cargarPedidos)
                .build();
    }
}
```

</details>

```salida
$ ./gradlew bootRun
2026-12-08T22:47:58.915-05:00  INFO 3369 --- [reparto-api] [           main] o.s.batch.core.step.AbstractStep         : Executing step: [cargarPedidos]
Leído: PedidoCsv[id=1, cliente=Ana Gómez, direccion=Calle 80 # 15-20, pesoKg=2]
Leído: PedidoCsv[id=2, cliente=Luis Peña, direccion=Carrera 7 # 72-10, pesoKg=5]
Leído: PedidoCsv[id=3, cliente=Marta Ríos, direccion=Avenida 68 # 22-31, pesoKg=51]
Leído: PedidoCsv[id=4, cliente=Pedro Gil, direccion=Calle 26 # 40-11, pesoKg=1]
Leído: PedidoCsv[id=5, cliente=Sofía Lara, direccion=Calle 53 # 9-14, pesoKg=3]
2026-12-08T22:47:58.938-05:00  INFO 3369 --- [reparto-api] [           main] o.s.batch.core.step.AbstractStep         : Step: [cargarPedidos] executed in 24ms
BUILD SUCCESSFUL in 3s
```

`linesToSkip(1)` salta el encabezado, `names` le pone nombre a cada columna y `targetType(PedidoCsv.class)` llena el record (el texto `"2"` se convierte en el número `2`).

**Ejemplo 2 · El archivo llega como parámetro del job**

El archivo cambia cada noche, así que su ruta debe llegar al ejecutar el job. Un **parámetro del job** (job parameter) se pasa en la línea de comandos como `nombre=valor`, y `@StepScope` crea el lector en el momento en que corre el step, cuando ya existe ese valor.

`src/main/java/co/reparto/api/lote/ImportarPedidosConfig.java` <!-- sb13-441 -->

<details>
<summary>Red de seguridad: ver código completo (53 líneas)</summary>

```java
package co.reparto.api.lote;

import org.springframework.batch.core.configuration.annotation.StepScope;
import org.springframework.batch.core.job.Job;
import org.springframework.batch.core.job.builder.JobBuilder;
import org.springframework.batch.core.repository.JobRepository;
import org.springframework.batch.core.step.Step;
import org.springframework.batch.core.step.builder.StepBuilder;
import org.springframework.batch.infrastructure.item.file.FlatFileItemReader;
import org.springframework.batch.infrastructure.item.file.builder.FlatFileItemReaderBuilder;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.FileSystemResource;
import org.springframework.transaction.PlatformTransactionManager;

@Configuration
class ImportarPedidosConfig {

    @Bean
    // Retrasa la creación del lector hasta que inicia el step para resolver jobParameters
    @StepScope
    // El parámetro identifica esta instancia de job y permite recibir un archivo distinto cada día
    FlatFileItemReader<PedidoCsv> lectorPedidos(@Value("#{jobParameters['archivo']}") String archivo) {
        return new FlatFileItemReaderBuilder<PedidoCsv>()
                .name("lectorPedidos")
                .resource(new FileSystemResource(archivo))
                .linesToSkip(1)
                .delimited()
                .names("id", "cliente", "direccion", "pesoKg")
                .targetType(PedidoCsv.class)
                .build();
    }

    @Bean
    Step cargarPedidos(JobRepository jobRepository, PlatformTransactionManager transactionManager,
            FlatFileItemReader<PedidoCsv> lectorPedidos) {
        return new StepBuilder("cargarPedidos", jobRepository)
                // Aísla cada bloque de 3 líneas en su propia transacción
                .<PedidoCsv, PedidoCsv>chunk(3)
                .transactionManager(transactionManager)
                .reader(lectorPedidos)
                .writer(chunk -> chunk.getItems().forEach(p -> System.out.println("Leído: " + p)))
                .build();
    }

    @Bean
    Job importarPedidos(JobRepository jobRepository, Step cargarPedidos) {
        return new JobBuilder("importarPedidos", jobRepository)
                .start(cargarPedidos)
                .build();
    }
}
```

</details>

```salida
$ ./gradlew bootRun --args='archivo=data/pedidos.csv'
2026-12-08T22:48:08.943-05:00  INFO 3585 --- [reparto-api] [           main] o.s.b.c.l.s.TaskExecutorJobLauncher      : Job: [SimpleJob: [name=importarPedidos]] launched with the following parameters: [{JobParameter{name='archivo', value=data/pedidos.csv, type=class java.lang.String, identifying=true}}]
Leído: PedidoCsv[id=1, cliente=Ana Gómez, direccion=Calle 80 # 15-20, pesoKg=2]
Leído: PedidoCsv[id=2, cliente=Luis Peña, direccion=Carrera 7 # 72-10, pesoKg=5]
Leído: PedidoCsv[id=3, cliente=Marta Ríos, direccion=Avenida 68 # 22-31, pesoKg=51]
Leído: PedidoCsv[id=4, cliente=Pedro Gil, direccion=Calle 26 # 40-11, pesoKg=1]
Leído: PedidoCsv[id=5, cliente=Sofía Lara, direccion=Calle 53 # 9-14, pesoKg=3]
BUILD SUCCESSFUL in 5s
```

La línea `launched with the following parameters` muestra el parámetro `archivo` y dice `identifying=true`: ese valor identifica esta ejecución. El tema 8 explica por qué importa.

#### Comprueba que funciona

1. Guarda `data/pedidos.csv` en la raíz del proyecto, el record `PedidoCsv` y el lector, y ejecuta `./gradlew bootRun`. Debes ver: cinco líneas `Leído: PedidoCsv[…]`, desde `id=1, cliente=Ana Gómez` hasta `id=5, cliente=Sofía Lara`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «ItemReader: leer un CSV con FlatFileItemReader», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** falla al convertir la línea 1 (`id,cliente,direccion,pesoKg`) → falta `linesToSkip(1)` y se está leyendo el encabezado como si fuera un pedido. Falla porque no encuentra el archivo → `data` quedó dentro de `src`; muévela junto a `build.gradle.kts`.

### Tema 5: ItemProcessor: calcular la tarifa y filtrar · Aplicación · 15 min

#### Explicación

**Qué es:** la persona de la mitad de la banda que revisa cada paquete y le pega la etiqueta del precio. Un **ItemProcessor** recibe un elemento leído y devuelve otro (transformado). Si devuelve `null`, ese elemento se **filtra**: no llega al escritor.

**Para qué sirve:** el CSV trae el peso pero no la tarifa, y algunos pedidos pesan más de lo que un domiciliario puede llevar. El procesador calcula la tarifa (5.000 más 2.000 por kilo) y descarta los de más de 50 kg, sin mezclar esa regla con la lectura ni con la escritura.

**Cómo se hace:** escribes una clase que implementa `ItemProcessor<Entrada, Salida>`, cambias los tipos del chunk a `<PedidoCsv, Pedido>` y la conectas con `.processor(...)`.

#### Ejemplos

```animacion
sb13-item-processor
```

**Ejemplo 1 · De PedidoCsv a Pedido con tarifa**

`src/main/java/co/reparto/api/lote/Pedido.java`

```java
package co.reparto.api.lote;

/** Un pedido listo para guardar: lo del archivo más la tarifa calculada. */
public record Pedido(Long id, String cliente, String direccion, int pesoKg, int tarifa) {
}
```

`src/main/java/co/reparto/api/lote/CalcularTarifa.java`

```java
package co.reparto.api.lote;

import org.springframework.batch.infrastructure.item.ItemProcessor;

/** Convierte una línea del archivo en un Pedido: tarifa = 5.000 + 2.000 por kilo. */
class CalcularTarifa implements ItemProcessor<PedidoCsv, Pedido> {

    @Override
    public Pedido process(PedidoCsv linea) {
        int tarifa = 5_000 + 2_000 * linea.pesoKg();
        return new Pedido(linea.id(), linea.cliente(), linea.direccion(), linea.pesoKg(), tarifa);
    }
}
```

`src/main/java/co/reparto/api/lote/ImportarPedidosConfig.java` <!-- sb13-557 -->

<details>
<summary>Red de seguridad: ver código completo (54 líneas)</summary>

```java
package co.reparto.api.lote;

import org.springframework.batch.core.configuration.annotation.StepScope;
import org.springframework.batch.core.job.Job;
import org.springframework.batch.core.job.builder.JobBuilder;
import org.springframework.batch.core.repository.JobRepository;
import org.springframework.batch.core.step.Step;
import org.springframework.batch.core.step.builder.StepBuilder;
import org.springframework.batch.infrastructure.item.file.FlatFileItemReader;
import org.springframework.batch.infrastructure.item.file.builder.FlatFileItemReaderBuilder;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.FileSystemResource;
import org.springframework.transaction.PlatformTransactionManager;

@Configuration
class ImportarPedidosConfig {

    @Bean
    // Instancia el lector por ejecución de step para leer dinámicamente la ruta desde jobParameters
    @StepScope
    FlatFileItemReader<PedidoCsv> lectorPedidos(@Value("#{jobParameters['archivo']}") String archivo) {
        return new FlatFileItemReaderBuilder<PedidoCsv>()
                .name("lectorPedidos")
                .resource(new FileSystemResource(archivo))
                .linesToSkip(1)
                .delimited()
                .names("id", "cliente", "direccion", "pesoKg")
                .targetType(PedidoCsv.class)
                .build();
    }

    @Bean
    Step cargarPedidos(JobRepository jobRepository, PlatformTransactionManager transactionManager,
            FlatFileItemReader<PedidoCsv> lectorPedidos) {
        return new StepBuilder("cargarPedidos", jobRepository)
                // Cambia los tipos del chunk porque el procesador transforma PedidoCsv en Pedido
                .<PedidoCsv, Pedido>chunk(3)
                .transactionManager(transactionManager)
                .reader(lectorPedidos)
                // Separa la regla de negocio (tarifa y filtro) de la lectura y la escritura
                .processor(new CalcularTarifa())
                .writer(chunk -> chunk.getItems().forEach(p -> System.out.println("Procesado: " + p)))
                .build();
    }

    @Bean
    Job importarPedidos(JobRepository jobRepository, Step cargarPedidos) {
        return new JobBuilder("importarPedidos", jobRepository)
                .start(cargarPedidos)
                .build();
    }
}
```

</details>

```salida
$ ./gradlew bootRun --args='archivo=data/pedidos.csv'
Procesado: Pedido[id=1, cliente=Ana Gómez, direccion=Calle 80 # 15-20, pesoKg=2, tarifa=9000]
Procesado: Pedido[id=2, cliente=Luis Peña, direccion=Carrera 7 # 72-10, pesoKg=5, tarifa=15000]
Procesado: Pedido[id=3, cliente=Marta Ríos, direccion=Avenida 68 # 22-31, pesoKg=51, tarifa=107000]
Procesado: Pedido[id=4, cliente=Pedro Gil, direccion=Calle 26 # 40-11, pesoKg=1, tarifa=7000]
Procesado: Pedido[id=5, cliente=Sofía Lara, direccion=Calle 53 # 9-14, pesoKg=3, tarifa=11000]
BUILD SUCCESSFUL in 3s
```

Cada pedido sale con su tarifa: 2 kg dan 5.000 + 4.000 = 9.000. Pero Marta Ríos pide 51 kg, más de lo permitido.

**Ejemplo 2 · Filtrar los pedidos de más de 50 kg**

Solo cambia el procesador: si el peso pasa de 50, avisa y devuelve `null`.

`src/main/java/co/reparto/api/lote/CalcularTarifa.java` <!-- sb13-629 -->

```java
package co.reparto.api.lote;

import org.springframework.batch.infrastructure.item.ItemProcessor;

/** Convierte una línea del archivo en un Pedido: tarifa = 5.000 + 2.000 por kilo. */
class CalcularTarifa implements ItemProcessor<PedidoCsv, Pedido> {

    @Override
    public Pedido process(PedidoCsv linea) {
        if (linea.pesoKg() > 50) {
            System.out.println("Descartado: " + linea.cliente() + " (" + linea.pesoKg() + " kg)");
            return null;
        }
        int tarifa = 5_000 + 2_000 * linea.pesoKg();
        return new Pedido(linea.id(), linea.cliente(), linea.direccion(), linea.pesoKg(), tarifa);
    }
}
```

```salida
$ ./gradlew bootRun --args='archivo=data/pedidos.csv'
Descartado: Marta Ríos (51 kg)
Procesado: Pedido[id=1, cliente=Ana Gómez, direccion=Calle 80 # 15-20, pesoKg=2, tarifa=9000]
Procesado: Pedido[id=2, cliente=Luis Peña, direccion=Carrera 7 # 72-10, pesoKg=5, tarifa=15000]
Procesado: Pedido[id=4, cliente=Pedro Gil, direccion=Calle 26 # 40-11, pesoKg=1, tarifa=7000]
Procesado: Pedido[id=5, cliente=Sofía Lara, direccion=Calle 53 # 9-14, pesoKg=3, tarifa=11000]
BUILD SUCCESSFUL in 3s
```

El pedido 3 no llega al escritor. Fíjate en el orden: Spring Batch primero lee y procesa todo el chunk, y después lo escribe completo; por eso «Descartado» sale antes que los «Procesado» del primer bloque.

#### Comprueba que funciona

1. Guarda `Pedido`, `CalcularTarifa` y conecta `.processor(...)`. Ejecuta con `archivo=data/pedidos.csv`. Debes ver: `Procesado: Pedido[id=1, cliente=Ana Gómez, direccion=Calle 80 # 15-20, pesoKg=2, tarifa=9000]` y `tarifa=107000` para Marta Ríos.
2. Cambia el procesador para descartar más de 50 kg y ejecuta otra vez. Debes ver: `Descartado: Marta Ríos (51 kg)` y cuatro líneas `Procesado`, sin el `id=3`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «ItemProcessor: calcular la tarifa y filtrar», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** la tarifa de Ana no es `9000` → revisa la fórmula: 5000 + 2000 × kilos. No compila `.processor(...)` → el chunk sigue declarado como `<PedidoCsv, PedidoCsv>`; cámbialo a `<PedidoCsv, Pedido>`.

### Tema 6: ItemWriter: guardar en la base de datos con JdbcBatchItemWriter · Aplicación · 20 min

#### Explicación

**Qué es:** el que sube las cajas al camión de a un viaje. Un **ItemWriter** recibe el chunk completo y lo guarda. **JdbcBatchItemWriter** lo inserta en la base de datos con una sola orden SQL repetida en lote (batch update), mucho más rápido que una por pedido.

**Para qué sirve:** imprimir en la consola no sirve para nada en Reparto: los pedidos deben quedar en la tabla `pedido` para poder asignarlos a un conductor. Además, Spring Batch guarda en sus tablas `BATCH_*` cuántos leyó, filtró y escribió, y así sabes qué pasó en cada ejecución.

**Cómo se hace:** creas la tabla en `schema.sql`, armas el escritor con `JdbcBatchItemWriterBuilder` (SQL con `:nombres` de los campos del record) y lo pones en el step. Un segundo step lista lo guardado.

#### Ejemplos

```animacion
sb13-item-writer
```

**Ejemplo 1 · Insertar en la tabla pedido**

Spring Boot ejecuta solo el archivo `schema.sql` cuando la base es H2 en memoria. El step `listarPedidos` consulta la tabla con `JdbcClient`.

`src/main/resources/schema.sql`

```sql
/* IF NOT EXISTS evita fallar al reiniciar con base H2 en archivo ya creada. */
create table if not exists pedido (
    /* Clave primaria proveniente del CSV para impedir duplicados al reintentar un lote. */
    id bigint primary key,
    cliente varchar(100) not null,
    direccion varchar(200) not null,
    peso_kg int not null,
    tarifa int not null
);
```

`src/main/java/co/reparto/api/lote/ImportarPedidosConfig.java` <!-- sb13-697 -->

<details>
<summary>Red de seguridad: ver código completo (84 líneas)</summary>

```java
package co.reparto.api.lote;

import javax.sql.DataSource;
import org.springframework.batch.core.configuration.annotation.StepScope;
import org.springframework.batch.core.job.Job;
import org.springframework.batch.core.job.builder.JobBuilder;
import org.springframework.batch.core.repository.JobRepository;
import org.springframework.batch.core.step.Step;
import org.springframework.batch.core.step.builder.StepBuilder;
import org.springframework.batch.infrastructure.item.database.JdbcBatchItemWriter;
import org.springframework.batch.infrastructure.item.database.builder.JdbcBatchItemWriterBuilder;
import org.springframework.batch.infrastructure.item.file.FlatFileItemReader;
import org.springframework.batch.infrastructure.item.file.builder.FlatFileItemReaderBuilder;
import org.springframework.batch.infrastructure.repeat.RepeatStatus;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.FileSystemResource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.PlatformTransactionManager;

@Configuration
class ImportarPedidosConfig {

    @Bean
    // Crea el lector al iniciar el step para poder inyectar #{jobParameters['archivo']}
    @StepScope
    FlatFileItemReader<PedidoCsv> lectorPedidos(@Value("#{jobParameters['archivo']}") String archivo) {
        return new FlatFileItemReaderBuilder<PedidoCsv>()
                .name("lectorPedidos")
                .resource(new FileSystemResource(archivo))
                .linesToSkip(1)
                .delimited()
                .names("id", "cliente", "direccion", "pesoKg")
                .targetType(PedidoCsv.class)
                .build();
    }

    @Bean
    JdbcBatchItemWriter<Pedido> escritorPedidos(DataSource dataSource) {
        return new JdbcBatchItemWriterBuilder<Pedido>()
                .dataSource(dataSource)
                .sql("insert into pedido (id, cliente, direccion, peso_kg, tarifa) "
                        + "values (:id, :cliente, :direccion, :pesoKg, :tarifa)")
                // Enlaza los :parámetros del SQL con los accesores del record Pedido en batch update
                .beanMapped()
                .build();
    }

    @Bean
    Step cargarPedidos(JobRepository jobRepository, PlatformTransactionManager transactionManager,
            FlatFileItemReader<PedidoCsv> lectorPedidos, JdbcBatchItemWriter<Pedido> escritorPedidos) {
        return new StepBuilder("cargarPedidos", jobRepository)
                .<PedidoCsv, Pedido>chunk(3)
                .transactionManager(transactionManager)
                .reader(lectorPedidos)
                .processor(new CalcularTarifa())
                .writer(escritorPedidos)
                .build();
    }

    @Bean
    Step listarPedidos(JobRepository jobRepository, JdbcClient jdbc) {
        return new StepBuilder("listarPedidos", jobRepository)
                .tasklet((contribution, chunkContext) -> {
                    jdbc.sql("select id, cliente, tarifa from pedido order by id")
                            .query((fila, n) -> fila.getLong("id") + " " + fila.getString("cliente")
                                    + " $" + fila.getInt("tarifa"))
                            .list()
                            .forEach(System.out::println);
                    return RepeatStatus.FINISHED;
                })
                .build();
    }

    @Bean
    Job importarPedidos(JobRepository jobRepository, Step cargarPedidos, Step listarPedidos) {
        return new JobBuilder("importarPedidos", jobRepository)
                .start(cargarPedidos)
                // Lista los registros persistidos solo si el step de carga terminó sin errores
                .next(listarPedidos)
                .build();
    }
}
```

</details>

```salida
$ ./gradlew bootRun --args='archivo=data/pedidos.csv'
2026-12-08T22:48:52.017-05:00  INFO 4353 --- [reparto-api] [           main] o.s.batch.core.step.AbstractStep         : Executing step: [cargarPedidos]
Descartado: Marta Ríos (51 kg)
2026-12-08T22:48:52.077-05:00  INFO 4353 --- [reparto-api] [           main] o.s.batch.core.step.AbstractStep         : Executing step: [listarPedidos]
1 Ana Gómez $9000
2 Luis Peña $15000
4 Pedro Gil $7000
5 Sofía Lara $11000
BUILD SUCCESSFUL in 3s
```

`beanMapped()` toma `:pesoKg` del método `pesoKg()` del record. Los cuatro pedidos válidos quedaron en la tabla; el de 51 kg no.

**Ejemplo 2 · Lo que Spring Batch anotó de la ejecución**

Agrega al tasklet de `listarPedidos` una consulta a la tabla `batch_step_execution`, donde Spring Batch guarda los contadores de cada step:

`src/main/java/co/reparto/api/lote/ImportarPedidosConfig.java` <!-- sb13-801 -->

<details>
<summary>Red de seguridad: ver código completo (91 líneas)</summary>

```java
package co.reparto.api.lote;

import javax.sql.DataSource;
import org.springframework.batch.core.configuration.annotation.StepScope;
import org.springframework.batch.core.job.Job;
import org.springframework.batch.core.job.builder.JobBuilder;
import org.springframework.batch.core.repository.JobRepository;
import org.springframework.batch.core.step.Step;
import org.springframework.batch.core.step.builder.StepBuilder;
import org.springframework.batch.infrastructure.item.database.JdbcBatchItemWriter;
import org.springframework.batch.infrastructure.item.database.builder.JdbcBatchItemWriterBuilder;
import org.springframework.batch.infrastructure.item.file.FlatFileItemReader;
import org.springframework.batch.infrastructure.item.file.builder.FlatFileItemReaderBuilder;
import org.springframework.batch.infrastructure.repeat.RepeatStatus;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.FileSystemResource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.PlatformTransactionManager;

@Configuration
class ImportarPedidosConfig {

    @Bean
    // Retrasa la instanciación hasta la ejecución del step para resolver jobParameters
    @StepScope
    FlatFileItemReader<PedidoCsv> lectorPedidos(@Value("#{jobParameters['archivo']}") String archivo) {
        return new FlatFileItemReaderBuilder<PedidoCsv>()
                .name("lectorPedidos")
                .resource(new FileSystemResource(archivo))
                .linesToSkip(1)
                .delimited()
                .names("id", "cliente", "direccion", "pesoKg")
                .targetType(PedidoCsv.class)
                .build();
    }

    @Bean
    JdbcBatchItemWriter<Pedido> escritorPedidos(DataSource dataSource) {
        return new JdbcBatchItemWriterBuilder<Pedido>()
                .dataSource(dataSource)
                .sql("insert into pedido (id, cliente, direccion, peso_kg, tarifa) "
                        + "values (:id, :cliente, :direccion, :pesoKg, :tarifa)")
                // Usa los métodos del record Pedido para insertar cada chunk en un único batch JDBC
                .beanMapped()
                .build();
    }

    @Bean
    Step cargarPedidos(JobRepository jobRepository, PlatformTransactionManager transactionManager,
            FlatFileItemReader<PedidoCsv> lectorPedidos, JdbcBatchItemWriter<Pedido> escritorPedidos) {
        return new StepBuilder("cargarPedidos", jobRepository)
                .<PedidoCsv, Pedido>chunk(3)
                .transactionManager(transactionManager)
                .reader(lectorPedidos)
                .processor(new CalcularTarifa())
                .writer(escritorPedidos)
                .build();
    }

    @Bean
    Step listarPedidos(JobRepository jobRepository, JdbcClient jdbc) {
        return new StepBuilder("listarPedidos", jobRepository)
                .tasklet((contribution, chunkContext) -> {
                    jdbc.sql("select id, cliente, tarifa from pedido order by id")
                            .query((fila, n) -> fila.getLong("id") + " " + fila.getString("cliente")
                                    + " $" + fila.getInt("tarifa"))
                            .list()
                            .forEach(System.out::println);
                    // Inspecciona la tabla interna que Spring Batch usa para auditar y reiniciar ejecuciones
                    jdbc.sql("select step_name, read_count, filter_count, write_count, commit_count "
                                    + "from batch_step_execution where step_name = 'cargarPedidos'")
                            .query((fila, n) -> fila.getString(1) + ": leídos=" + fila.getInt(2)
                                    + " filtrados=" + fila.getInt(3) + " escritos=" + fila.getInt(4)
                                    + " commits=" + fila.getInt(5))
                            .list()
                            .forEach(System.out::println);
                    return RepeatStatus.FINISHED;
                })
                .build();
    }

    @Bean
    Job importarPedidos(JobRepository jobRepository, Step cargarPedidos, Step listarPedidos) {
        return new JobBuilder("importarPedidos", jobRepository)
                .start(cargarPedidos)
                .next(listarPedidos)
                .build();
    }
}
```

</details>

```salida
$ ./gradlew bootRun --args='archivo=data/pedidos.csv'
1 Ana Gómez $9000
2 Luis Peña $15000
4 Pedro Gil $7000
5 Sofía Lara $11000
cargarPedidos: leídos=5 filtrados=1 escritos=4 commits=2
BUILD SUCCESSFUL in 3s
```

5 leídos, 1 filtrado, 4 escritos y 2 commits: uno por cada chunk de 3 (el segundo chunk tenía 2). Esos datos son los que usa Spring Batch para reiniciar.

#### Comprueba que funciona

1. Guarda `src/main/resources/schema.sql`, cambia el escritor a `JdbcBatchItemWriter` y agrega `listarPedidos`. Ejecuta con `archivo=data/pedidos.csv`. Debes ver: `1 Ana Gómez $9000`, `2 Luis Peña $15000`, `4 Pedro Gil $7000` y `5 Sofía Lara $11000`.
2. Agrega la consulta a `batch_step_execution` y ejecuta otra vez. Debes ver: `cargarPedidos: leídos=5 filtrados=1 escritos=4 commits=2`.
3. **Rompe y comprueba · 2 min:** en `escritorPedidos` de `ImportarPedidosConfig.java`, cambia `:pesoKg` por `:peso_kg` dentro del SQL y ejecuta `./gradlew bootRun --args='archivo=data/pedidos.csv'`; el step `cargarPedidos` falla porque `beanMapped()` busca el accesor `peso_kg` en el record `Pedido` y no existe (el nombre real es `pesoKg`). Devuelve `:pesoKg` y ejecuta de nuevo.

**Si no ves eso:** falla diciendo que no existe la tabla `PEDIDO` → `schema.sql` no está en `src/main/resources` o tiene otro nombre. Falla con un parámetro que no encuentra → los `:nombres` del SQL deben ser los del record (`:pesoKg`, no `:peso_kg`).

### Tema 7: Reiniciar un job fallido · Integración · 20 min

#### Explicación

**Qué es:** si el camión se vara en el viaje 2, no vuelves a cargar el viaje 1: sigues desde el 2. Cuando un job termina `FAILED`, Spring Batch guarda en sus tablas hasta dónde llegó. **Reiniciar** (restart) es volver a ejecutarlo con los mismos parámetros: retoma desde el último chunk confirmado.

**Para qué sirve:** si el archivo de la noche trae una línea dañada en el pedido 9.000, no quieres volver a insertar los 8.999 anteriores (se duplicarían). Corriges la línea, reinicias, y el job sigue donde iba.

**Cómo se hace:** guardas la base en un archivo (para que el avance sobreviva a que la aplicación se apague), provocas el error con una línea mala, la corriges y ejecutas el job otra vez con el mismo parámetro `archivo`.

#### Ejemplos

```animacion
sb13-reiniciar
```

**Ejemplo 1 · El job falla en la línea 5**

Cambia la base a un archivo (`./data/reparto.mv.db`) y pide crear las tablas siempre. Crea un archivo nuevo con el peso del pedido 4 escrito en letras.

`src/main/resources/application.properties`

```properties
spring.application.name=reparto-api
spring.datasource.url=jdbc:h2:file:./data/reparto
spring.batch.jdbc.initialize-schema=always
spring.sql.init.mode=always
```

`data/pedidos-dic.csv`

```text
id,cliente,direccion,pesoKg
1,Ana Gómez,Calle 80 # 15-20,2
2,Luis Peña,Carrera 7 # 72-10,5
3,Marta Ríos,Avenida 68 # 22-31,51
4,Pedro Gil,Calle 26 # 40-11,uno
5,Sofía Lara,Calle 53 # 9-14,3
```

```salida
$ ./gradlew bootRun --args='archivo=data/pedidos-dic.csv'
2026-12-08T22:50:32.994-05:00  INFO 7060 --- [reparto-api] [           main] o.s.b.c.l.s.TaskExecutorJobLauncher      : Job: [SimpleJob: [name=importarPedidos]] launched with the following parameters: [{JobParameter{name='archivo', value=data/pedidos-dic.csv, type=class java.lang.String, identifying=true}}]
Descartado: Marta Ríos (51 kg)
2026-12-08T22:50:33.297-05:00 ERROR 7060 --- [reparto-api] [           main] o.s.b.core.step.item.ChunkOrientedStep   : Rolling back chunk transaction
org.springframework.batch.infrastructure.item.file.FlatFileParseException: Parsing error at line: 5 in resource=[file [~/reparto-api/data/pedidos-dic.csv]], input=[4,Pedro Gil,Calle 26 # 40-11,uno]
2026-12-08T22:50:33.358-05:00  INFO 7060 --- [reparto-api] [           main] o.s.b.c.l.s.TaskExecutorJobLauncher      : Job: [SimpleJob: [name=importarPedidos]] completed with the following parameters: [{JobParameter{name='archivo', value=data/pedidos-dic.csv, type=class java.lang.String, identifying=true}}] and the following status: [FAILED] in 341ms
BUILD SUCCESSFUL in 6s
```

El primer chunk (pedidos 1, 2 y 3) se leyó, procesó y guardó. En el segundo, la línea 5 no se pudo convertir: ese chunk se deshizo (`Rolling back chunk transaction`) y el job terminó `FAILED`.

**Ejemplo 2 · Corregir el archivo y reiniciar**

En `data/pedidos-dic.csv` cambia `uno` por `1` en la línea del pedido 4 y ejecuta el mismo comando, con el mismo parámetro.

```salida
$ ./gradlew bootRun --args='archivo=data/pedidos-dic.csv'
2026-12-08T22:50:41.274-05:00  INFO 7277 --- [reparto-api] [           main] o.s.b.c.l.s.TaskExecutorJobLauncher      : Job: [SimpleJob: [name=importarPedidos]] launched with the following parameters: [{JobParameter{name='archivo', value=data/pedidos-dic.csv, type=class java.lang.String, identifying=true}}]
1 Ana Gómez $9000
2 Luis Peña $15000
4 Pedro Gil $7000
5 Sofía Lara $11000
cargarPedidos: leídos=3 filtrados=1 escritos=2 commits=1
cargarPedidos: leídos=2 filtrados=0 escritos=2 commits=1
2026-12-08T22:50:41.531-05:00  INFO 7277 --- [reparto-api] [           main] o.s.b.c.l.s.TaskExecutorJobLauncher      : Job: [SimpleJob: [name=importarPedidos]] completed with the following parameters: [{JobParameter{name='archivo', value=data/pedidos-dic.csv, type=class java.lang.String, identifying=true}}] and the following status: [COMPLETED] in 236ms
BUILD SUCCESSFUL in 8s
```

La primera ejecución leyó 3 y escribió 2; la segunda (el reinicio) leyó solo las 2 líneas que faltaban. Por eso no hay error de llave duplicada: los pedidos 1 y 2 no se volvieron a insertar.

#### Comprueba que funciona

1. Cambia `application.properties` como en el Ejemplo 1, guarda `data/pedidos-dic.csv` con `uno` en el pedido 4 y ejecuta con `archivo=data/pedidos-dic.csv`. Debes ver: `Parsing error at line: 5`, `Rolling back chunk transaction` y `status: [FAILED]`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Reiniciar un job fallido», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** el reinicio vuelve a leer las 5 líneas y falla con llave duplicada → la base sigue en memoria; revisa `spring.datasource.url=jdbc:h2:file:./data/reparto`. El reinicio se trata como un job nuevo → escribiste distinto el parámetro (`archivo=data/pedidos-dic.csv` debe ser idéntico).

### Tema 8: El error más común: el job ya se completó con esos parámetros · Integración · 10 min

#### Explicación

**Qué es:** el sello de «pagado» en una factura: no se vuelve a cobrar. Un job con unos parámetros dados es una **JobInstance** (instancia del job). Si esa instancia ya terminó `COMPLETED`, Spring Batch no la deja correr otra vez y lanza **JobInstanceAlreadyCompleteException**.

**Para qué sirve reconocerlo:** protege a Reparto de importar dos veces el mismo archivo. Pero sorprende cuando estás probando: ejecutas el mismo comando y la aplicación se cae en vez de importar.

**Cómo se hace:** provocas el error repitiendo el comando del tema 7; lo arreglas importando otro archivo (otro valor de `archivo`) o, si de verdad quieres repetir el mismo, agregando un parámetro que distinga la ejecución y haciendo que el escritor no duplique.

#### Ejemplos

```animacion
sb13-error-completo
```

**Ejemplo 1 · El mismo comando por tercera vez**

```salida
$ ./gradlew bootRun --args='archivo=data/pedidos-dic.csv'
2026-12-08T22:50:44.851-05:00 ERROR 7487 --- [reparto-api] [           main] o.s.boot.SpringApplication               : Application run failed
Caused by: org.springframework.batch.core.launch.JobInstanceAlreadyCompleteException: A job instance already exists and is complete for identifying parameters={JobParameter{name='archivo', value=data/pedidos-dic.csv, type=class java.lang.String, identifying=true}}.  If you want to run this job again, change the parameters.
> Task :bootRun FAILED
BUILD FAILED in 3s
```

El mensaje lo dice en inglés: ya existe una instancia completa con esos parámetros que la identifican; si quieres ejecutar el job otra vez, cambia los parámetros.

**Ejemplo 2 · El arreglo normal: otro archivo, otra instancia**

Cada noche llega un archivo distinto, así que el parámetro cambia solo. Crea el archivo del día siguiente:

`data/pedidos-dic-2.csv`

```text
id,cliente,direccion,pesoKg
6,Jorge Díaz,Calle 100 # 19-61,4
7,Lucía Mora,Carrera 15 # 85-20,2
```

```salida
$ ./gradlew bootRun --args='archivo=data/pedidos-dic-2.csv'
2026-12-08T22:50:47.870-05:00  INFO 7773 --- [reparto-api] [           main] o.s.b.c.l.s.TaskExecutorJobLauncher      : Job: [SimpleJob: [name=importarPedidos]] launched with the following parameters: [{JobParameter{name='archivo', value=data/pedidos-dic-2.csv, type=class java.lang.String, identifying=true}}]
1 Ana Gómez $9000
2 Luis Peña $15000
4 Pedro Gil $7000
5 Sofía Lara $11000
6 Jorge Díaz $13000
7 Lucía Mora $9000
cargarPedidos: leídos=3 filtrados=1 escritos=2 commits=1
cargarPedidos: leídos=2 filtrados=0 escritos=2 commits=1
cargarPedidos: leídos=2 filtrados=0 escritos=2 commits=1
2026-12-08T22:50:47.988-05:00  INFO 7773 --- [reparto-api] [           main] o.s.b.c.l.s.TaskExecutorJobLauncher      : Job: [SimpleJob: [name=importarPedidos]] completed with the following parameters: [{JobParameter{name='archivo', value=data/pedidos-dic-2.csv, type=class java.lang.String, identifying=true}}] and the following status: [COMPLETED] in 111ms
BUILD SUCCESSFUL in 2s
```

Otro valor de `archivo` es otra instancia del job: corre normal y agrega los pedidos 6 y 7.

**Ejemplo 3 · Repetir a propósito el mismo archivo**

Si necesitas reprocesar `pedidos-dic.csv`, agrega un parámetro más, como `fecha`. Pero con `insert` eso falla, porque los pedidos ya existen (se probó: `DuplicateKeyException ... Unique index or primary key violation`). Cambia el escritor a `merge ... key (id)` de H2, que inserta o actualiza:

`src/main/java/co/reparto/api/lote/ImportarPedidosConfig.java` <!-- sb13-1043 -->

<details>
<summary>Red de seguridad: ver código completo (91 líneas)</summary>

```java
package co.reparto.api.lote;

import javax.sql.DataSource;
import org.springframework.batch.core.configuration.annotation.StepScope;
import org.springframework.batch.core.job.Job;
import org.springframework.batch.core.job.builder.JobBuilder;
import org.springframework.batch.core.repository.JobRepository;
import org.springframework.batch.core.step.Step;
import org.springframework.batch.core.step.builder.StepBuilder;
import org.springframework.batch.infrastructure.item.database.JdbcBatchItemWriter;
import org.springframework.batch.infrastructure.item.database.builder.JdbcBatchItemWriterBuilder;
import org.springframework.batch.infrastructure.item.file.FlatFileItemReader;
import org.springframework.batch.infrastructure.item.file.builder.FlatFileItemReaderBuilder;
import org.springframework.batch.infrastructure.repeat.RepeatStatus;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.FileSystemResource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.PlatformTransactionManager;

@Configuration
class ImportarPedidosConfig {

    @Bean
    // Resuelve la ruta del archivo al arrancar el step usando los parámetros de esta ejecución
    @StepScope
    FlatFileItemReader<PedidoCsv> lectorPedidos(@Value("#{jobParameters['archivo']}") String archivo) {
        return new FlatFileItemReaderBuilder<PedidoCsv>()
                .name("lectorPedidos")
                .resource(new FileSystemResource(archivo))
                .linesToSkip(1)
                .delimited()
                .names("id", "cliente", "direccion", "pesoKg")
                .targetType(PedidoCsv.class)
                .build();
    }

    @Bean
    JdbcBatchItemWriter<Pedido> escritorPedidos(DataSource dataSource) {
        return new JdbcBatchItemWriterBuilder<Pedido>()
                .dataSource(dataSource)
                // Usa MERGE de H2 (inserta o actualiza) para que reprocesar un archivo no falle por PK duplicada
                .sql("merge into pedido (id, cliente, direccion, peso_kg, tarifa) key (id) "
                        + "values (:id, :cliente, :direccion, :pesoKg, :tarifa)")
                .beanMapped()
                .build();
    }

    @Bean
    Step cargarPedidos(JobRepository jobRepository, PlatformTransactionManager transactionManager,
            FlatFileItemReader<PedidoCsv> lectorPedidos, JdbcBatchItemWriter<Pedido> escritorPedidos) {
        return new StepBuilder("cargarPedidos", jobRepository)
                .<PedidoCsv, Pedido>chunk(3)
                .transactionManager(transactionManager)
                .reader(lectorPedidos)
                .processor(new CalcularTarifa())
                .writer(escritorPedidos)
                .build();
    }

    @Bean
    Step listarPedidos(JobRepository jobRepository, JdbcClient jdbc) {
        return new StepBuilder("listarPedidos", jobRepository)
                .tasklet((contribution, chunkContext) -> {
                    jdbc.sql("select id, cliente, tarifa from pedido order by id")
                            .query((fila, n) -> fila.getLong("id") + " " + fila.getString("cliente")
                                    + " $" + fila.getInt("tarifa"))
                            .list()
                            .forEach(System.out::println);
                    jdbc.sql("select step_name, read_count, filter_count, write_count, commit_count "
                                    + "from batch_step_execution where step_name = 'cargarPedidos'")
                            .query((fila, n) -> fila.getString(1) + ": leídos=" + fila.getInt(2)
                                    + " filtrados=" + fila.getInt(3) + " escritos=" + fila.getInt(4)
                                    + " commits=" + fila.getInt(5))
                            .list()
                            .forEach(System.out::println);
                    return RepeatStatus.FINISHED;
                })
                .build();
    }

    @Bean
    Job importarPedidos(JobRepository jobRepository, Step cargarPedidos, Step listarPedidos) {
        return new JobBuilder("importarPedidos", jobRepository)
                .start(cargarPedidos)
                // Ejecuta el listado solo cuando la importación idempotente completa sin errores
                .next(listarPedidos)
                .build();
    }
}
```

</details>

```salida
$ ./gradlew bootRun --args='archivo=data/pedidos-dic.csv fecha=2026-12-09'
2026-12-08T22:50:51.389-05:00  INFO 7856 --- [reparto-api] [           main] o.s.b.c.l.s.TaskExecutorJobLauncher      : Job: [SimpleJob: [name=importarPedidos]] launched with the following parameters: [{JobParameter{name='fecha', value=2026-12-09, type=class java.lang.String, identifying=true},JobParameter{name='archivo', value=data/pedidos-dic.csv, type=class java.lang.String, identifying=true}}]
Descartado: Marta Ríos (51 kg)
1 Ana Gómez $9000
2 Luis Peña $15000
4 Pedro Gil $7000
5 Sofía Lara $11000
6 Jorge Díaz $13000
7 Lucía Mora $9000
cargarPedidos: leídos=3 filtrados=1 escritos=2 commits=1
cargarPedidos: leídos=2 filtrados=0 escritos=2 commits=1
cargarPedidos: leídos=2 filtrados=0 escritos=2 commits=1
cargarPedidos: leídos=5 filtrados=1 escritos=4 commits=2
2026-12-08T22:50:51.574-05:00  INFO 7856 --- [reparto-api] [           main] o.s.b.c.l.s.TaskExecutorJobLauncher      : Job: [SimpleJob: [name=importarPedidos]] completed with the following parameters: [{JobParameter{name='fecha', value=2026-12-09, type=class java.lang.String, identifying=true},JobParameter{name='archivo', value=data/pedidos-dic.csv, type=class java.lang.String, identifying=true}}] and the following status: [COMPLETED] in 176ms
BUILD SUCCESSFUL in 3s
```

La nueva instancia leyó las 5 líneas otra vez y la tabla sigue con 6 pedidos, sin duplicados. Un job que se puede repetir sin dañar los datos se llama **idempotente**: es la mejor defensa contra este error.

#### Comprueba que funciona

1. Ejecuta por tercera vez `./gradlew bootRun --args='archivo=data/pedidos-dic.csv'`. Debes ver: `JobInstanceAlreadyCompleteException: A job instance already exists and is complete` y `BUILD FAILED`.
2. Guarda `data/pedidos-dic-2.csv` y ejecuta con `archivo=data/pedidos-dic-2.csv`. Debes ver: `6 Jorge Díaz $13000` y `7 Lucía Mora $9000` en la lista.
3. Cambia el escritor para que no duplique y ejecuta con `archivo=data/pedidos-dic.csv fecha=2026-12-09`. Debes ver: `cargarPedidos: leídos=5 filtrados=1 escritos=4 commits=2` y la lista con los mismos 6 pedidos, sin duplicados.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El error más común: el job ya se completó con esos parámetros», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** con `fecha` sale `DuplicateKeyException` → el escritor todavía usa `insert`; cámbialo por la versión del Ejemplo 3. El error del paso 1 no sale y el job corre → la base volvió a estar en memoria; revisa `application.properties` del tema 7.


## Autoevaluación del capítulo

```practica
id: sb13-batch
pregunta: Spring Batch está pensado para...
opciones:
- Responder peticiones web en milisegundos
- [x] Procesar grandes volúmenes de datos por lotes (leer-procesar-escribir en chunks)
- Enviar correos
- Servir imágenes
pista: Batch = por lotes, no en tiempo real.
paso: Un Job se divide en Steps.
paso: Cada Step lee, procesa y escribe en chunks, ideal para grandes volúmenes.
```

```practica
id: sb13-chunk
pregunta: El procesamiento por "chunks" en Spring Batch significa...
opciones:
- Procesar todo de una vez en memoria
- [x] Procesar y confirmar de a bloques (por ejemplo 100 registros), no uno por uno ni todo junto
- Procesar en orden aleatorio
- No usar transacciones
pista: Equilibrio entre memoria y rendimiento.
paso: Uno por uno es lento; todo junto agota la memoria.
paso: El chunk procesa y confirma en bloques de tamaño fijo.
```
