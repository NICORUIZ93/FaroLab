# Módulo 0: Orientación e instalación

**Sigues con:** [Módulo 1: Documentos y CRUD](/curso/mongodb/1).

Bienvenido a MongoDB, la base de datos **documental** (NoSQL) más usada. Si vienes de SQL, aquí no hay tablas con filas y columnas fijas: hay **colecciones** de **documentos** (objetos tipo JSON) que pueden tener forma distinta entre sí. Este curso te lleva de cero a experto: instalar, CRUD, modelado, consultas, agregaciones, índices, transacciones y escalado, todo con código ejecutado de verdad.

## Instala el entorno desde cero

Necesitas el servidor de MongoDB y el shell `mongosh`. Elige tu sistema:

- **Windows:** descarga el *MongoDB Community Server* (instalador `.msi`) desde mongodb.com; marca "Install MongoDB as a Service". Instala `mongosh` (MongoDB Shell) aparte. Verifica en PowerShell con `mongosh`.
- **macOS:** con Homebrew: `brew tap mongodb/brew` y luego `brew install mongodb-community mongosh`. Arranca el servicio con `brew services start mongodb-community`. Verifica con `mongosh`.
- **Linux (Ubuntu/Debian):** añade el repositorio oficial de MongoDB, `sudo apt-get install -y mongodb-org mongosh`, arranca con `sudo systemctl start mongod`. Verifica con `mongosh`.
- **Cualquier sistema con Docker (lo más rápido):** `docker run -d --name mongo -p 27017:27017 mongo:7`, y conéctate con `mongosh`.

Si `mongosh` abre un prompt `test>`, ya estás dentro. Si no conecta, revisa que el servicio/contenedor esté corriendo (`docker ps` o `systemctl status mongod`) y que el puerto 27017 esté libre.

## Documental frente a relacional

![El mismo pedido en los dos modelos: en SQL va repartido en las tablas pedidos y lineas_pedido unidas por JOIN; en MongoDB va entero en un solo documento con sus líneas dentro](./figures/documento-vs-relacional.svg)

El mismo pedido, en los dos modelos.

**SQL (relacional):** filas y columnas fijas; las líneas del pedido viven en **otra** tabla y se unen con `JOIN`.

```text
pedidos                      lineas_pedido
id    | cliente | total      pedido | sku | cant
P-001 | Ana     | 45000      P-001  | A1  | 2
```

**MongoDB (documental):** un documento por pedido, con sus líneas **dentro**; se lee entero sin `JOIN`.

```json
{
  "_id": "P-001",
  "cliente": "Ana",
  "total": 45000,
  "lineas": [ { "sku": "A1", "cant": 2 } ]
}
```

## Aprende construyendo

### Tema 1: Orientación: documentos frente a tablas · Fundamentos · 1 h

Un **documento** es un objeto tipo JSON: `{ _id: "P-001", cliente: "Ana", total: 45000 }`. Una **colección** es un grupo de documentos (como una tabla, pero sin esquema fijo). Una **base de datos** agrupa colecciones. Donde SQL te obliga a definir columnas por adelantado y a repartir los datos en varias tablas unidas por JOIN, MongoDB te deja guardar el pedido **entero** —con sus líneas dentro— en un solo documento, y leerlo de un solo golpe.

Eso no hace a MongoDB "mejor" que SQL: son herramientas distintas. SQL brilla cuando los datos son muy relacionales y necesitas consistencia estricta entre muchas tablas; MongoDB brilla cuando lees y escribes documentos completos, el esquema evoluciona rápido y necesitas escalar horizontalmente. En este curso aprenderás a sacarle partido y también a decidir **cuándo** usarlo.

La hoja de ruta: en el Módulo 1 harás las cuatro operaciones básicas (CRUD). En el 2, la decisión más importante del modelado (incrustar vs referenciar). Del 3 al 4, consultas y agregaciones. En el 5, índices para que todo vaya rápido. En el 6, transacciones para la consistencia. Y en el 7, cómo MongoDB sobrevive a caídas y crece, con un proyecto final que junta todo.

## Qué sigue

En el **Módulo 1** te conectas con `mongosh`, creas la colección de pedidos y haces las cuatro operaciones CRUD: insertar, leer, actualizar y borrar.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: mo0-doc
pregunta: En MongoDB, el equivalente a una "fila" de SQL es un...
texto: documento
pista: Un objeto tipo JSON.
paso: SQL guarda filas en tablas.
paso: MongoDB guarda documentos (objetos JSON) en colecciones.
```

```practica
id: mo0-shell
pregunta: ¿Cuál es el shell para hablar con MongoDB desde la terminal?
texto: mongosh
pista: "mongo shell".
paso: Se necesita un cliente de línea de comandos.
paso: mongosh conecta y ejecuta comandos contra la base.
```
