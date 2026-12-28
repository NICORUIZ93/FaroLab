# Módulo 27: Migraciones de base de datos con Flyway

**Objetivo:** controlar el esquema de la base como controlas el código. Se abandona `ddl-auto=update` (dejar que Hibernate altere el esquema al vuelo) y se adoptan **migraciones versionadas** con **Flyway**: archivos `V1__`, `V2__` que se aplican en orden, quedan registradas en `flyway_schema_history` y hacen que desplegar sea **repetible y seguro**. Se mencionan las dos opciones del ecosistema (Flyway y Liquibase) y por qué el enfoque versionado es el estándar en producción.

**Punto de partida:** un proyecto nuevo, que creas en el tema 1. Solo necesitas JDK 25 y `curl`; la base es H2, un archivo local, así que no hace falta Docker.

**Vienes de:** [Módulo 26: Calidad automática: Spotless, Checkstyle y SonarQube en CI](/curso/spring-boot/26).

**Sigues con:** [Módulo 28: Subida de archivos con `MultipartFile`](/curso/spring-boot/28).

## Aprende construyendo

### Tema 1: Migraciones versionadas: adiós a ddl-auto=update · Experto · 50 min

#### Explicación

En desarrollo es cómodo que Hibernate cree y altere las tablas solo (`spring.jpa.hibernate.ddl-auto=update`). En **producción es peligroso**: nadie sabe exactamente qué cambió, no hay forma de revisarlo antes ni de revertirlo, y dos entornos pueden acabar con esquemas distintos. La práctica profesional es tratar el esquema como código: cada cambio es un **archivo de migración versionado**.

**Flyway** aplica esos archivos (`V1__crear_pedidos.sql`, `V2__agregar_estado.sql`) **en orden de versión**, una sola vez cada uno, y anota en una tabla de control (`flyway_schema_history`) cuáles ya corrieron. **Liquibase** es la alternativa equivalente (usa changelogs en XML/YAML/SQL); la idea es la misma. En Spring Boot basta la dependencia `flyway` y los scripts en `db/migration`: Boot ejecuta las migraciones al arrancar, antes de que la aplicación atienda peticiones.

#### Ejemplos

```animacion
sb27-flyway-vs-autoddl
```

**Ejemplo 1 · Crear el proyecto**

Ejecuta esto en una carpeta vacía:

```bash
curl -s https://start.spring.io/starter.zip -d type=gradle-project-kotlin -d language=java -d bootVersion=4.2.0 -d javaVersion=25 -d groupId=co.reparto -d artifactId=reparto-api -d name=reparto-api -d packageName=co.reparto.api -d dependencies=flyway,jdbc,h2 -o reparto-api.zip
unzip -q reparto-api.zip -d reparto-api
cd reparto-api
grep flyway build.gradle.kts
```

```salida
	implementation("org.springframework.boot:spring-boot-starter-flyway")
	testImplementation("org.springframework.boot:spring-boot-starter-flyway-test")
```

**Ejemplo 2 · Dos migraciones**

Agrega esta línea al final de `src/main/resources/application.properties`. Guarda la base en la carpeta `datos`, para que no se borre al apagar:

```properties
spring.datasource.url=jdbc:h2:file:./datos/reparto
```

Crea la carpeta `src/main/resources/db/migration/` y estos dos archivos. El nombre lleva una `V`, el número de versión, **dos** guiones bajos y una descripción:

`src/main/resources/db/migration/V1__crear_pedidos.sql`

```sql
create table pedidos (
    id      bigint generated always as identity primary key,
    cliente varchar(100) not null
);
```

`src/main/resources/db/migration/V2__agregar_estado.sql`

```sql
alter table pedidos add column estado varchar(20) default 'CREADO' not null;
```

Arranca. Esta aplicación no tiene servidor web, así que migra y termina sola:

```bash
./gradlew bootRun
```

Entre las líneas del registro aparecen estas, aquí sin fecha ni nombre de clase:

```salida
Creating Schema History table "PUBLIC"."flyway_schema_history" ...
Current version of schema "PUBLIC": << Empty Schema >>
Migrating schema "PUBLIC" to version "1 - crear pedidos"
Migrating schema "PUBLIC" to version "2 - agregar estado"
Successfully applied 2 migrations to schema "PUBLIC", now at version v2 (execution time 00:00.014s)
```

#### Comprueba que funciona

1. Arranca. Debes ver: las dos líneas `Migrating schema` y `now at version v2`.
2. **Rompe y comprueba · 2 min:** borra `datos/`, renombra `V2__agregar_estado.sql` a `V2_agregar_estado.sql` (un solo guion bajo) y ejecuta `./gradlew bootRun`; Flyway ignora el archivo en silencio por no cumplir el patrón `V<n>__` y reporta `now at version v1` en lugar de `v2`, dejando `pedidos` sin la columna `estado`. Restaura el doble guion bajo, borra `datos/` y migra de nuevo.

**Si no ves eso:** no aparece ninguna línea de Flyway → los archivos no están en `db/migration`, o el nombre tiene un solo guion bajo.

### Tema 2: Despliegues idempotentes: migrar dos veces no rompe nada · Experto · 45 min

#### Explicación

Un servicio real se despliega muchas veces: reinicios, varios pods en Kubernetes, rollbacks. Si cada arranque reaplicara las migraciones, la segunda vez fallaría (`CREATE TABLE` sobre una tabla que ya existe). Flyway evita eso gracias a `flyway_schema_history`: en cada arranque compara los scripts disponibles con los ya aplicados y **solo ejecuta los nuevos**. Si no hay nuevos, aplica **cero** y sigue. Esa propiedad —**idempotencia**— es lo que hace seguro automatizar `migrate()` en el arranque.

#### Ejemplos

```animacion
sb27-flyway-idempotente
```

**Ejemplo 1 · Arrancar otra vez**

Sin cambiar nada, repite `./gradlew bootRun`:

```salida
Current version of schema "PUBLIC": 2
Schema "PUBLIC" is up to date. No migration necessary.
```

**Ejemplo 2 · Agregar un cambio**

`src/main/resources/db/migration/V3__crear_indice.sql`

```sql
create index idx_pedidos_estado on pedidos (estado);
```

Arranca de nuevo. Solo se ejecuta la versión 3:

```salida
Current version of schema "PUBLIC": 2
Migrating schema "PUBLIC" to version "3 - crear indice"
Successfully applied 1 migration to schema "PUBLIC", now at version v3 (execution time 00:00.008s)
```

**Ejemplo 3 · El error más común: editar una migración ya aplicada**

En `V1__crear_pedidos.sql`, cambia `varchar(100)` por `varchar(120)` y arranca:

```salida
Migration checksum mismatch for migration version 1
Application run failed
```

Flyway guarda una huella (*checksum*) de cada archivo aplicado. Si el archivo cambia, se niega a arrancar. Devuelve el `100` y arranca otra vez. Para cambiar el tamaño de la columna se escribe una migración nueva, `V4__`.

#### Comprueba que funciona

1. Arranca dos veces sin cambios. Debes ver: `No migration necessary`.
2. Edita `V1__`. Debes ver: `checksum mismatch`. Deshaz el cambio y debe arrancar.
3. Borra la carpeta `datos` y arranca. Debes ver: que se aplican las tres migraciones desde cero.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Despliegues idempotentes: migrar dos veces no rompe nada», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** sigue el error de huella después de deshacer → el archivo no quedó igual que antes, quizá con un espacio de más. Como es una base de práctica, puedes borrar la carpeta `datos`.

## Autoevaluación del capítulo

```practica
id: sb27-segunda-corrida
pregunta: Tras aplicar con éxito 2 migraciones, ejecutas migrate() otra vez sobre la MISMA base sin agregar scripts. ¿Cuántas migraciones aplica esta segunda corrida?
respuesta: 0
tolerancia: 0
paso: Flyway registra en flyway_schema_history las migraciones ya aplicadas.
paso: Como no hay scripts nuevos, no reaplica ninguno: aplica 0. Esa es la idempotencia que hace seguro el despliegue.
```

```practica
id: sb27-ddl-auto
pregunta: ¿Qué valor de spring.jpa.hibernate.ddl-auto conviene en producción cuando el esquema lo gestiona Flyway: update o validate?
texto: validate
paso: Con Flyway dueño del esquema, Hibernate no debe alterarlo.
paso: validate solo comprueba que las entidades casan con las tablas, sin modificarlas; update volvería a cambios incontrolados. Respuesta: validate.
```

## Qué sigue

En el **Módulo 28** recibes y guardas imágenes en `reparto-api`, y usas una migración de Flyway para anotar de qué pedido es cada una.
