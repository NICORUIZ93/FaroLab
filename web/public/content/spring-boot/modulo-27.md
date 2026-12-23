# Módulo 27: Migraciones de base de datos con Flyway

**Objetivo:** controlar el esquema de la base como controlas el código. Se abandona `ddl-auto=update` (dejar que Hibernate altere el esquema al vuelo) y se adoptan **migraciones versionadas** con **Flyway**: archivos `V1__`, `V2__` que se aplican en orden, quedan registradas en `flyway_schema_history` y hacen que desplegar sea **repetible y seguro**. Se mencionan las dos opciones del ecosistema (Flyway y Liquibase) y por qué el enfoque versionado es el estándar en producción.

**Vienes de:** [Módulo 26: Calidad automática: Spotless, Checkstyle y SonarQube en CI](/curso/spring-boot/26).

**Sigues con:** [Módulo 28: Subida de archivos con `MultipartFile`](/curso/spring-boot/28).

## Aprende construyendo

### Tema 1: Migraciones versionadas: adiós a ddl-auto=update · Experto · 50 min

#### Explicación

En desarrollo es cómodo que Hibernate cree y altere las tablas solo (`spring.jpa.hibernate.ddl-auto=update`). En **producción es peligroso**: nadie sabe exactamente qué cambió, no hay forma de revisarlo antes ni de revertirlo, y dos entornos pueden acabar con esquemas distintos. La práctica profesional es tratar el esquema como código: cada cambio es un **archivo de migración versionado**.

**Flyway** aplica esos archivos (`V1__crear_pedidos.sql`, `V2__agregar_estado.sql`) **en orden de versión**, una sola vez cada uno, y anota en una tabla de control (`flyway_schema_history`) cuáles ya corrieron. **Liquibase** es la alternativa equivalente (usa changelogs en XML/YAML/SQL); la idea es la misma. En Spring Boot basta poner el `flyway-core` en el classpath y los scripts en `db/migration`: Boot ejecuta las migraciones al arrancar, antes de que la aplicación atienda peticiones.

#### Ejemplos

```animacion
sb27-flyway-vs-autoddl
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| Nombre `V2__agregar_estado.sql` | La versión (`V2`) fija el orden de aplicación | Flyway no sabe en qué orden aplicar los cambios |
| Tabla `flyway_schema_history` | Registra qué migraciones ya corrieron | Se reaplicarían migraciones y fallarían (tabla ya existe) |
| `ddl-auto=validate` (en vez de update) | Hibernate solo comprueba que el esquema casa, no lo altera | Vuelves a cambios de esquema incontrolados |

**Ejecución real de Flyway sobre H2:**

```bash
java -cp .:flyway-core.jar:h2.jar:slf4j-api.jar:slf4j-simple.jar Mig
```

```salida
Successfully validated 2 migrations (execution time 00:00.012s)
Creating Schema History table "PUBLIC"."flyway_schema_history" ...
Migrating schema "PUBLIC" to version "1 - crear pedidos"
Migrating schema "PUBLIC" to version "2 - agregar estado"
Successfully applied 2 migrations to schema "PUBLIC", now at version v2 (execution time 00:00.023s)
```

#### Comprueba que funciona

Añade un tercer archivo `V3__crear_indice.sql` y vuelve a ejecutar: Flyway detecta que v1 y v2 ya están aplicadas y solo corre la v3, dejando el esquema en `v3`. Eso demuestra que las migraciones se aplican una vez y en orden, sin repetir las anteriores.

### Tema 2: Despliegues idempotentes: migrar dos veces no rompe nada · Experto · 45 min

#### Explicación

Un servicio real se despliega muchas veces: reinicios, varios pods en Kubernetes, rollbacks. Si cada arranque reaplicara las migraciones, la segunda vez fallaría (`CREATE TABLE` sobre una tabla que ya existe). Flyway evita eso gracias a `flyway_schema_history`: en cada arranque compara los scripts disponibles con los ya aplicados y **solo ejecuta los nuevos**. Si no hay nuevos, aplica **cero** y sigue. Esa propiedad —**idempotencia**— es lo que hace seguro automatizar `migrate()` en el arranque.

#### Ejemplos

```animacion
sb27-flyway-idempotente
```

**Prueba real: la misma migración ejecutada dos veces seguidas.**

```bash
java -cp .:flyway-core.jar:h2.jar:slf4j-api.jar:slf4j-simple.jar Deploy
```

```salida
>> 1a corrida: aplicadas=2
>> 2a corrida: aplicadas=0
```

La primera corrida aplicó las 2 migraciones; la segunda, sobre la misma base, aplicó 0 porque ya estaban registradas. Por eso puedes poner `migrate()` al arranque sin miedo a que un reinicio corrompa el esquema.

#### Comprueba que funciona

Borra el archivo físico de la base (empezando de cero) y corre de nuevo: ahora la primera corrida vuelve a aplicar 2. Esto confirma que lo que decide si una migración corre no es el código, sino el **estado registrado** en `flyway_schema_history` de esa base concreta.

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

En el **Módulo 28** integras todo en el proyecto final, ahora con el esquema de base de datos versionado y migraciones idempotentes como en cualquier despliegue serio.
