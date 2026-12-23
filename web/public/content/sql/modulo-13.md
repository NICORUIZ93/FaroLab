# Módulo 13: Modelado dimensional para analítica: esquema estrella

**Vienes de:** [Módulo 12: Seguridad SQL, backups verificados y migraciones sin caídas (Expand & Contract)](/curso/sql/12).

**Sigues con:** [Módulo 14: Replicación y alta disponibilidad en PostgreSQL](/curso/sql/14).

El modelo normalizado que aprendiste sirve para operar (muchas escrituras pequeñas, sin datos repetidos). Pero para **analítica** —reportes, tableros, "ventas por mes y categoría"— ese modelo obliga a unir diez tablas en cada consulta. El **modelado dimensional** reorganiza los datos en un **esquema estrella**: una tabla de **hechos** en el centro (los eventos medibles) rodeada de tablas de **dimensiones** (el contexto por el que se filtra y agrupa).

## Aprende construyendo

### Tema 1: Hechos y dimensiones: el esquema estrella · Avanzado · 40 min

#### Objetivos
Al terminar sabrás:
- distinguir una tabla de **hechos** (métricas + claves foráneas) de una de **dimensión** (atributos descriptivos).
- diseñar un esquema estrella para un caso de logística.
- escribir la consulta analítica típica: unir hechos con dimensiones y agrupar.

#### Cómo funciona

```mermaid
flowchart TD
  F["hechos_ventas<br/>(fecha_id, producto_id, zona_id, monto, cantidad)"]
  D1["dim_fecha<br/>(id, anio, mes, dia_semana)"]
  D2["dim_producto<br/>(id, nombre, categoria)"]
  D3["dim_zona<br/>(id, ciudad, region)"]
  D1 --> F
  D2 --> F
  D3 --> F
```

La tabla de hechos guarda **números que se suman** (monto, cantidad) y las claves que apuntan a cada dimensión. Las dimensiones guardan **texto por el que se filtra y agrupa** (categoría, región, mes). La consulta de un tablero siempre tiene la misma forma: `SUM(...)` de la tabla de hechos, `JOIN` con las dimensiones que interesan y `GROUP BY` por sus atributos.

#### Conceptos clave
- **Tabla de hechos:** filas = eventos medibles; columnas = métricas aditivas + claves foráneas a dimensiones.
- **Grano (grain):** qué representa UNA fila de hechos (p. ej. "una línea de una venta"). Definirlo bien es la decisión de diseño más importante.
- **Dimensión:** contexto descriptivo (quién, qué, cuándo, dónde) por el que se segmenta.

#### Implementación paso a paso

```sql
-- Dimensiones
CREATE TABLE dim_fecha   (id INT PRIMARY KEY, anio INT, mes INT);
CREATE TABLE dim_producto(id INT PRIMARY KEY, nombre TEXT, categoria TEXT);

-- Hechos: grano = un envío facturado
CREATE TABLE hechos_ventas(fecha_id INT, producto_id INT, monto NUMERIC);

INSERT INTO dim_fecha    VALUES (1,2026,1),(2,2026,2);
INSERT INTO dim_producto VALUES (1,'Envío Nacional','logistica'),(2,'Envío Express','logistica');
INSERT INTO hechos_ventas VALUES (1,1,1000),(1,2,500),(2,1,1500);

-- Consulta de tablero: total por mes y categoría
SELECT f.anio, f.mes, p.categoria, SUM(h.monto) AS total
FROM hechos_ventas h
JOIN dim_fecha    f ON h.fecha_id   = f.id
JOIN dim_producto p ON h.producto_id = p.id
GROUP BY f.anio, f.mes, p.categoria
ORDER BY f.mes;
```

```salida
 anio | mes | categoria  | total
------+-----+------------+-------
 2026 |   1 | logistica  |  1500
 2026 |   2 | logistica  |  1500
```

#### Ejercicio verificable 1
Agrega una dimensión `dim_zona(id, ciudad, region)` y escribe la consulta de tablero que total el `monto` por mes y por región. Verifica que la forma de la consulta no cambia: sigue siendo `SUM(h.monto)` + `JOIN` con cada dimensión + `GROUP BY`, solo con un JOIN más.

**Respuesta esperada:** La consulta mantiene su forma (SUM + JOIN + GROUP BY) y solo añade `JOIN dim_zona z ON h.zona_id = z.id` y `z.region` al `SELECT` y al `GROUP BY`. Esa estabilidad —agregar un eje de análisis sin reescribir la consulta— es la ventaja del esquema estrella frente a un modelo normalizado.

#### Ejercicio verificable 2
Explica cómo cambiaría el diseño si el grano de la tabla de hechos pasara de "un envío facturado" a "un paquete dentro de un envío".

**Respuesta esperada:** Cada fila de hechos pasaría a representar un paquete, por lo que habría más filas y el `monto` se repartiría o se registraría por paquete; `SUM(monto)` seguiría dando el total correcto al agrupar, pero el grano más fino permite además contar paquetes y analizar por paquete. Definir el grano es la decisión de diseño más importante porque determina qué se puede medir.

## Qué sigue

En el **Módulo 14** llevas la base a producción seria: **replicación** (copias en caliente para lectura y para failover) y **alta disponibilidad**, para que el tablero que acabas de modelar no se caiga cuando falle un servidor.

## Autoevaluación interactiva

Comprueba al instante antes de seguir. Cada ejercicio trae pista y solución.

```practica
id: sqm13-star
pregunta: En un esquema estrella, la tabla central es…
opciones:
- [x] la tabla de hechos (hechos/medidas)
- una dimensión
- una vista
- un índice
pista: Hechos al centro.
solucion: Los hechos (medidas) en el centro, rodeados de dimensiones.
```

```practica
id: sqm13-dim
pregunta: Las tablas de dimensión guardan…
opciones:
- [x] el contexto descriptivo (fecha, producto, cliente)
- las medidas numéricas
- los índices
- los backups
pista: El «quién/qué/cuándo».
solucion: Describen el contexto por el que se analizan los hechos.
```
