# Módulo 9: Seguridad, autenticación y roles

**Objetivo:** que nadie entre sin identificarse y que cada programa pueda hacer **solo lo suyo**.

**Vienes de:** [Módulo 8: Change Streams](/curso/mongodb/8).

**Sigues con:** [Módulo 10: Réplicas, escalado y proyecto](/curso/mongodb/10).

## Punto de partida

```bash
mkdir -p ~/labs/mongodb/aurora/m09 && cd ~/labs/mongodb/aurora/m09
```

Este capítulo usa otro Compose: un nodo **con autenticación**. La clave `solo-lab` es de práctica; en un servidor real genera claves largas y guárdalas fuera del código.

`m09/docker-compose.yml`

```yaml
name: aurora-mongo
services:
  mongo:
    image: mongo:7.0
    container_name: mongo
    # crear el usuario raíz activa la autenticación
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: solo-lab      # solo para el laboratorio
    ports: ["127.0.0.1:27017:27017"]            # solo accesible desde tu equipo
    volumes: ["./:/lab"]
    healthcheck:
      test: ["CMD-SHELL", "mongosh --host $$(hostname) -u admin -p solo-lab --quiet --eval 'db.adminCommand({ping:1})'"]
      interval: 2s
      retries: 30
```

`m09/correr.sh`

```bash
#!/bin/bash
# correr.sh <usuario> <archivo.js>: entra con ese usuario y ejecuta el archivo
docker compose exec -T mongo mongosh tienda --quiet \
  -u "$1" -p "${CLAVE:-solo-lab}" --authenticationDatabase admin --file "/lab/$2"
```

```bash
docker rm -f mongo > /dev/null 2>&1
docker compose up -d --wait > /dev/null 2>&1
sleep 3
docker compose exec -T mongo mongosh -u admin -p solo-lab --authenticationDatabase admin --quiet --eval "db.version().slice(0, 3)"
```

```salida
7.0
```

## Aprende construyendo

### Tema 1: Autenticación y usuarios · Integración · 40 min

#### Explicación

**Autenticación** es demostrar quién eres. **Autorización** es qué puedes hacer.

Sin autenticación, cualquiera que alcance el puerto lee y borra todo. Es una de las causas típicas de bases expuestas en internet.

El administrador crea usuarios y no se usa en la aplicación. Cada programa tiene el suyo, con un **rol** como `readWrite` sobre una sola base.

`authenticationDatabase` indica dónde está definido el usuario, no sobre qué base trabaja.

#### Ejemplos

```animacion
mdb09-usuarios
```

**Ejemplo 1 · Intentar entrar sin credenciales**

`m09/anonimo.js`

```js
// con la autenticación activa, toda lectura sin credenciales se rechaza con Unauthorized
try {
  db.pedidos.find().toArray();
} catch (e) {
  console.log("anónimo:", e.codeName);
}
```

```bash
docker compose exec -T mongo mongosh tienda --quiet --file /lab/anonimo.js
```

```salida
anónimo: Unauthorized
```

**Ejemplo 2 · Un usuario para la aplicación**

`m09/crear.js`

```js
db.pedidos.drop();
db.pedidos.insertMany([{ cliente: "Ana", total: 90 }, { cliente: "Luis", total: 40 }]);
// mínimo privilegio: readWrite acotado únicamente a tienda impide acceder a otras bases
db.getSiblingDB("admin").createUser({ user: "app", pwd: "solo-lab", roles: [{ role: "readWrite", db: "tienda" }] });
console.log("usuario app creado");
```

`m09/usar.js`

```js
console.log("app lee", db.pedidos.countDocuments(), "pedidos");
try {
  // la autorización se evalúa por base: aunque app está autenticado, no tiene rol en nomina
  db.getSiblingDB("nomina").sueldos.find().toArray();
} catch (e) {
  console.log("otra base:", e.codeName);
}
```

```bash
bash correr.sh admin crear.js
bash correr.sh app usar.js
```

```salida
usuario app creado
app lee 2 pedidos
otra base: Unauthorized
```

#### Comprueba que funciona

1. Ejecuta los dos ejemplos.
2. Explica por qué `app` no puede leer `nomina`: su rol nombra solo `tienda`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Autenticación y usuarios», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `crear.js` dice que el usuario ya existe, recrea el laboratorio con el primer bloque.

### Tema 2: Roles propios con privilegios acotados · Integración · 45 min

#### Explicación

Un **privilegio** une un **recurso** (base y colección) con **acciones** (`find`, `insert`, `update`, `remove`).

`createRole` agrupa privilegios. Así un analista lee pedidos y nada más: **mínimo privilegio**.

Para ocultar campos, crea una **vista** sin ellos y da permiso solo sobre la vista.

#### Ejemplos

```animacion
mdb09-rol
```

**Ejemplo 1 · Un analista que no ve nombres**

`m09/rol.js`

```js
// la vista oculta _id y cliente; el rol solo permite find sobre ella sin exponer la colección base
db.createView("pedidos_publicos", "pedidos", [{ $project: { _id: 0, total: 1 } }]);
const admin = db.getSiblingDB("admin");
admin.createRole({
  role: "verTotales",
  privileges: [{ resource: { db: "tienda", collection: "pedidos_publicos" }, actions: ["find"] }],
  roles: [],
});
admin.createUser({ user: "analista", pwd: "solo-lab", roles: ["verTotales"] });
console.log("rol y usuario creados");
```

`m09/analista.js`

```js
console.log("ve:", db.pedidos_publicos.find().toArray().map(d => JSON.stringify(d)).join(","));
function probar(nombre, accion) {
  try {
    accion();
    console.log(`${nombre}: permitido`);
  } catch (e) {
    console.log(`${nombre}: ${e.codeName}`);
  }
}
// confirma que el rol bloquea tanto escrituras como lecturas directas sobre pedidos
probar("escribir", () => db.pedidos.insertOne({ total: 1 }));
probar("colección original", () => db.pedidos.findOne());
```

```bash
bash correr.sh admin rol.js
bash correr.sh analista analista.js
```

```salida
rol y usuario creados
ve: {"total":90},{"total":40}
escribir: Unauthorized
colección original: Unauthorized
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 2 min:** añade `"insert"` sobre `pedidos` a un privilegio nuevo y recrea el laboratorio: «escribir» pasa a permitido.

**Si no ves eso:** un rol se guarda en `admin`; vuelve a levantar el laboratorio para empezar limpio.

### Tema 3: Rotar claves y quitar accesos · Experto · 35 min

#### Explicación

Las claves se **rotan**: se cambian cada cierto tiempo y siempre que se filtren. `updateUser` la cambia al momento.

`revokeRolesFromUser` quita permisos y `dropUser` borra la cuenta.

Para producción añade TLS (cifra la conexión), no publiques el puerto a internet y lee la clave de una variable de entorno o un gestor de secretos.

En un conjunto de réplicas con autenticación, los nodos también se autentican entre sí, con un archivo de clave o certificados.

#### Ejemplos

```animacion
mdb09-rotar
```

**Ejemplo 1 · Cambiar la clave de la aplicación**

`m09/rotar.js`

```js
// updateUser rota la contraseña en admin sin recrear el usuario ni perder sus roles
db.getSiblingDB("admin").updateUser("app", { pwd: "nueva-lab" });
console.log("clave cambiada");
```

```bash
bash correr.sh admin rotar.js
bash correr.sh app usar.js 2>&1 | tail -1
CLAVE=nueva-lab bash correr.sh app usar.js
```

```salida
clave cambiada
MongoServerError: Authentication failed.
app lee 2 pedidos
otra base: Unauthorized
```

En una aplicación real se crea primero un segundo usuario, se despliega la nueva clave y después se borra el viejo. Así no hay corte.

**Ejemplo 2 · Apagar**

```bash
docker compose down > /dev/null 2>&1 && echo "apagado"
```

```salida
apagado
```

#### Comprueba que funciona

1. Ejecuta los ejemplos.
2. Di qué harías si la clave de `app` aparece en un repositorio: rotarla ya, porque borrar el texto no la invalida.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Rotar claves y quitar accesos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `CLAVE=` va en la misma línea, delante del comando.

## Autoevaluación del capítulo

```practica
id: mo9-minimo
pregunta: ¿Qué rol das a un programa que solo lee una colección?
opciones:
- [x] Un rol propio con find sobre esa colección
- root
- readWriteAnyDatabase
solucion: Mínimo privilegio.
paso: Solo necesita leer.
paso: Solo en esa colección.
```

```practica
id: mo9-filtrada
pregunta: Una clave se filtró y borraste el texto del repositorio. ¿Basta? Responde sí o no.
texto: no
paso: Quien la copió todavía puede usarla.
paso: Respuesta: no, hay que rotarla.
```

## Qué sigue

En el [módulo 10](/curso/mongodb/10) la base sigue en pie aunque caiga un servidor, y construyes la tienda completa.
