# Módulo 10: Réplicas, escalado y proyecto

**Vienes de:** [Módulo 9: Seguridad, autenticación y roles](/curso/mongodb/9).

Para cerrar: cómo MongoDB **no se cae** aunque muera un servidor (conjuntos de réplicas) y cómo **crece** cuando los datos no caben en una sola máquina (sharding). Montar un clúster real necesita varios nodos, así que aquí verás la arquitectura y la decisión; aplicarlo se hace en un clúster (Docker Compose o MongoDB Atlas). Termina con un proyecto que junta todo el curso.

**Necesitas:** todo lo de los módulos 1 a 6.

**Al terminar podrás:**
- Explicar qué hace un conjunto de réplicas ante una caída.
- Entender el sharding y qué decide una buena clave de shard.
- Armar un proyecto completo de tienda en MongoDB.

## Aprende construyendo

### Tema 1: Conjuntos de réplicas · Experto · 40 min

#### Explicación

Un **conjunto de réplicas** son varios nodos con la **misma** data: uno **primario** (recibe las escrituras) y varios **secundarios** que copian al primario. Si el primario cae, los nodos restantes **eligen** un nuevo primario en segundos (una elección), y la base sigue disponible sin perder datos confirmados. Es, además, lo que habilita las transacciones del Módulo 6. En producción se usan tres nodos como mínimo.

#### Ejemplos

```mermaid
flowchart LR
  P["Primario (escrituras)"] --> S1["Secundario 1"]
  P --> S2["Secundario 2"]
  X["✘ cae el primario"] --> E["elección"]
  E --> N["Secundario 1 pasa a Primario"]
```

Las escrituras van siempre al primario y se replican a los secundarios. Si el primario muere, los secundarios detectan que dejó de responder y eligen uno nuevo entre ellos; los clientes reconectan al nuevo primario de forma transparente. Puedes repartir **lecturas** a los secundarios para aliviar al primario, aceptando que podrían ir un instante atrasadas (consistencia eventual en esas lecturas).

#### Comprueba que funciona

La prueba real es apagar el nodo primario de un clúster de tres y ver cómo, en segundos, otro toma el relevo y la aplicación sigue escribiendo. Esa tolerancia a fallos —y la durabilidad que da confirmar en varios nodos— es la razón por la que producción nunca corre con un solo nodo.

### Tema 2: Sharding (escalado horizontal) · Experto · 40 min

#### Explicación

Cuando los datos o la carga superan a una sola máquina, **sharding** reparte la colección entre varios servidores (*shards*) según una **clave de shard**. Cada shard guarda un rango o un hash de esa clave. Una buena clave reparte la carga de forma pareja y permite dirigir cada consulta a pocos shards; una mala (como una fecha siempre creciente) concentra todas las escrituras en un solo shard (*hotspot*) y mata la ventaja.

#### Ejemplos

```mermaid
flowchart LR
  R["router (mongos)"] --> S1["Shard 1: clientes A-H"]
  R --> S2["Shard 2: clientes I-P"]
  R --> S3["Shard 3: clientes Q-Z"]
```

El cliente habla con un router (`mongos`) que sabe en qué shard vive cada documento según la clave de shard y le enruta la consulta. Si eliges como clave algo con buena cardinalidad y acceso disperso (por ejemplo un hash del `clienteId`), las escrituras y lecturas se reparten; si eliges un contador creciente, todo cae en el último shard. Por eso la clave de shard es una decisión difícil de cambiar después.

#### Comprueba que funciona

En un clúster con sharding, insertar muchos documentos los reparte entre los shards según la clave, y una consulta por esa clave toca solo el shard que la contiene en vez de todos. El indicador de una buena clave es ver carga y almacenamiento repartidos de forma pareja entre los shards, sin ninguno saturado.

### Tema 3: Proyecto final · Experto · 40 min

#### Explicación

Junta todo el curso en una **tienda**: modela los pedidos con líneas **embebidas** y el cliente **referenciado** (Módulo 2); escribe las **consultas** del listado con operadores, proyección y paginación (Módulo 3); un reporte de **gasto por cliente** con agregación y `$lookup` (Módulo 4); crea los **índices** que tus consultas necesitan y confírmalos con `explain` (Módulo 5); y protege una operación de dos documentos con una **transacción** (Módulo 6).

#### Ejemplos

```mermaid
flowchart LR
  M["Modelo (M2)"] --> C["Consultas (M3)"]
  C --> A["Agregación (M4)"]
  A --> I["Índices (M5)"]
  I --> T["Transacción (M6)"]
  T --> E["tienda completa"]
```

Cada pieza ya la ejecutaste y verificaste a lo largo del curso: el pedido embebido se leyó en una sola consulta; el gasto por cliente dio Ana 57 000 y Luis 30 000; la consulta pasó de `COLLSCAN` a `IXSCAN`; y la transferencia quedó todo-o-nada. El proyecto es ensamblar esas piezas en un solo repositorio, con un `README` que explique cada decisión de modelado.

#### Comprueba que funciona

Tu tienda está completa cuando: el modelo evita documentos que crecen sin límite, `explain` muestra `IXSCAN` en las consultas clave, el reporte de gasto cuadra con los datos, y la operación de dos documentos es atómica. Con eso dominas MongoDB de cero a experto: ya sabes modelar, consultar, agregar, optimizar y garantizar consistencia.

## Qué sigue

Terminaste **MongoDB de cero a experto**. El siguiente paso es tuyo: toma una app real tuya y lleva su persistencia a MongoDB aplicando estas decisiones de modelado, índices y consistencia.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: mo7-replica
pregunta: Cuando cae el nodo PRIMARIO de un replica set, ¿qué pasa?
opciones:
- Se pierde la base de datos
- [x] Los secundarios eligen un nuevo primario en segundos y el servicio sigue
- Hay que restaurar un backup
- Se detienen las lecturas para siempre
pista: Alta disponibilidad por elección.
paso: Los secundarios detectan que el primario no responde.
paso: Eligen uno nuevo y la base sigue disponible sin perder datos confirmados.
```

```practica
id: mo7-shardkey
pregunta: En sharding, una MALA clave de shard (como un contador creciente) provoca...
opciones:
- Mejor rendimiento
- [x] Un hotspot: todas las escrituras caen en un solo shard
- Menos almacenamiento
- Más réplicas
pista: Concentra la carga en vez de repartirla.
paso: Una clave creciente envía todo lo nuevo al mismo shard.
paso: Ese shard se satura (hotspot) y se pierde la ventaja del sharding.
```
