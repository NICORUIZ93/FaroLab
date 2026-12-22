# Módulo 5: Redes: bridge, DNS interno y puertos

**Objetivo:** conectar contenedores entre sí por su **nombre**, sin direcciones IP fijas; entender la red `bridge` por defecto y por qué conviene crear la tuya; separar la base de datos del resto con redes internas; publicar puertos solo donde hace falta y diagnosticar cuando dos contenedores no se ven.

**Vienes de:** [Módulo 4: Datos: volúmenes, bind mounts y tmpfs](/curso/docker/4).

**Sigues con:** [Módulo 6: Compose básico: la API y PostgreSQL con un solo comando](/curso/docker/6).

Trabajas en `~/labs/docker/aurora`. Cada salida es la que dio Docker Engine 29.10 al ejecutar el ejemplo; las direcciones IP de tu máquina pueden ser otras.

## Aprende construyendo

### Tema 1: La red `bridge` por defecto · Fundamentos · 30 min

#### Explicación

Cada contenedor tiene su propia **pila de red**: su propia tarjeta de red virtual (`eth0`), su propia dirección IP y sus propios puertos. Por eso dos contenedores pueden escuchar los dos en el puerto 80 sin chocar.

Docker conecta esas tarjetas virtuales a **redes**. Al instalarlo, crea tres:

| Red | Driver | Qué hace |
|---|---|---|
| `bridge` | `bridge` | La red por defecto: todo contenedor que arrancas sin `--network` cae aquí. Los contenedores reciben una IP privada (`172.17.x.x`) y salen a internet a través de tu máquina |
| `host` | `host` | El contenedor usa directamente la red de tu máquina, sin aislamiento (solo en Linux; casi nunca la necesitas) |
| `none` | `null` | Sin red: el contenedor solo tiene su loopback |

Un **driver** es el tipo de red. `bridge` funciona como un switch virtual dentro de tu máquina: los contenedores conectados a él se ven entre sí, y tu máquina hace de router hacia afuera.

La red `bridge` **por defecto** tiene una limitación importante: los contenedores se ven por IP, pero **no por nombre**. Y las IP cambian cada vez que recreas un contenedor, así que no puedes escribirlas en la configuración. Por eso, para cualquier aplicación con más de un contenedor, se crea una red propia (tema 2).

#### Ejemplos

```animacion
dk05-bridge
```

![Captura real: docker network ls lista bridge, host y none, y un contenedor de la red por defecto no puede resolver el nombre de otro](./figures/m05-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Pila de red propia por contenedor | Aísla puertos y tráfico de cada contenedor | Dos servidores en el mismo puerto chocarían |
| Red `bridge` | Conecta los contenedores entre sí y con internet | El contenedor quedaría aislado, como con `none` |
| IP del contenedor | Dirección dentro de la red de Docker | Cambia al recrear el contenedor: no sirve para configurar |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Las redes de Docker**

```bash
docker network ls
docker run --rm alpine:3.25 ip -4 addr show eth0
```

```salida
NETWORK ID     NAME      DRIVER    SCOPE
93248b826ac2   bridge    bridge    local
3fafcf10c769   host      host      local
40c0a5aebbea   none      null      local
2: eth0@if582: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 qdisc noqueue state UP 
    inet 172.17.0.2/16 brd 172.17.255.255 scope global eth0
       valid_lft forever preferred_lft forever
```

El contenedor recibió una IP de la red `bridge` (`172.17.0.0/16`). Los identificadores de red de tu máquina serán otros.

**Ejemplo 2 · Por IP sí, por nombre no**

```bash
docker run -d --name web-uno nginx:1.30-alpine
docker inspect web-uno --format '{{.NetworkSettings.Networks.bridge.IPAddress}}'
ip_web=$(docker inspect web-uno --format '{{.NetworkSettings.Networks.bridge.IPAddress}}')
docker run --rm alpine:3.25 wget -qO- "http://$ip_web" | grep '<h1>'
docker run --rm alpine:3.25 wget -qO- -T 3 http://web-uno 2>&1
```

```salida
1e527aa2c4afb2297c1202d1ba73c35f2b5acd1f11bfb7f34fda760ff49846ae
172.17.0.2
<h1>Welcome to nginx!</h1>
wget: bad address 'web-uno'
```

Por IP, el segundo contenedor llega a Nginx. Por nombre, `bad address 'web-uno'`: en la red por defecto no hay quien traduzca nombres de contenedores.

**Ejemplo 3 · Sin red**

```bash
docker run --rm --network none alpine:3.25 ip -4 addr
docker run --rm --network none alpine:3.25 wget -qO- -T 3 http://example.com 2>&1
docker rm -f web-uno
```

```salida
1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN qlen 1000
    inet 127.0.0.1/8 scope host lo
       valid_lft forever preferred_lft forever
wget: bad address 'example.com'
web-uno
```

Con `--network none` solo existe `lo` (el loopback, `127.0.0.1`): el contenedor no puede hablar con nadie. Útil para procesos que no deben tener red, como uno que solo transforma archivos.

#### Comprueba que funciona

1. Ejecuta `docker network inspect bridge --format '{{range .IPAM.Config}}{{.Subnet}}{{end}}'` y confirma la subred `172.17.0.0/16`.
2. Arranca dos contenedores en la red por defecto y comprueba que se ven por IP pero no por nombre, como en el ejemplo 2.
3. **Rompe y comprueba · 2 min:** predice qué pasa con la IP al recrear un contenedor. Arranca `web-uno` y anota su IP (`172.17.0.2`). Detenlo con `docker stop web-uno`, arranca otro contenedor (`docker run -d --name relleno nginx:1.30-alpine`) y vuelve a encender `web-uno` con `docker start web-uno`: su IP ahora es `172.17.0.3`, porque `relleno` se quedó con la que estaba libre. Cualquier configuración que tuviera la IP vieja quedaría rota. Borra los dos con `docker rm -f web-uno relleno`.

**Si no ves eso:** si `ip` dice `not found`, estás usando otra imagen: los ejemplos usan `alpine:3.25`, que trae `ip`, `wget` y `nslookup`.

---

### Tema 2: Redes propias y DNS interno · Fundamentos · 40 min

#### Explicación

Una red creada con **`docker network create aurora-net`** (driver `bridge`, una **red definida por el usuario**) trae lo que le falta a la red por defecto: un **servidor DNS interno**. Cada contenedor conectado a esa red se puede alcanzar **por su nombre**: `aurora-db`, `aurora-api`. Docker mantiene esa traducción al día aunque el contenedor se recree y cambie de IP.

Ese DNS vive en la dirección especial **`127.0.0.11`**, dentro de cada contenedor. Docker la escribe en el `/etc/resolv.conf` de los contenedores de redes propias. Los nombres que resuelve son:

- El nombre del contenedor (`--name aurora-db`).
- Los **alias** que le des con `--network-alias db` (varios contenedores pueden compartir un alias; el DNS reparte entre ellos).

Lo demás (`example.com`) lo reenvía al DNS de tu máquina.

Con esto cambia cómo se configura una aplicación: la API no apunta a «la IP de la base», sino a **`aurora-db:5432`**. Es exactamente lo que hará Compose por ti en el capítulo 6.

Importante: dentro de la red se usa el **puerto del contenedor** (5432), no el que publicaste con `-p`. Entre contenedores de la misma red no hace falta publicar nada.

#### Ejemplos

```animacion
dk05-dns
```

![Captura real: en la red aurora-net, psql se conecta a la base usando solo el nombre aurora-db, sin IP ni puerto publicado](./figures/m05-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `docker network create` | Crea una red con DNS interno | Los contenedores solo se ven por IP |
| `--network aurora-net` | Conecta el contenedor a esa red al arrancar | El contenedor cae en la red por defecto y no resuelve nombres |
| Nombre del contenedor como host | Dirección estable aunque cambie la IP | Configuración con IP que se rompe al recrear |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Crear la red y resolver nombres**

```bash
docker network create aurora-net
docker run -d --name aurora-web --network aurora-net nginx:1.30-alpine
docker run --rm --network aurora-net alpine:3.25 sh -c 'grep nameserver /etc/resolv.conf; nslookup aurora-web | grep -A1 Name; wget -qO- http://aurora-web | grep "<h1>"'
```

```salida
ba0afe548e1d3f79d775706a2b9ca15052d408976fe24b1e7aa220ad17f7d295
6ef6c161358458a1fd09ea706cfcec580e629a0e01fddbcee389b0ec9047aa23
nameserver 127.0.0.11
Name:	aurora-web
Address: 172.18.0.2
<h1>Welcome to nginx!</h1>
```

El DNS de Docker (`127.0.0.11`) tradujo `aurora-web` a su IP, y `wget` llegó a Nginx por el nombre.

**Ejemplo 2 · Un cliente que habla con la base por nombre**

Arrancamos PostgreSQL en `aurora-net` **sin** publicar puertos y nos conectamos desde otro contenedor con `psql -h aurora-db`. `PGPASSWORD` le pasa la contraseña a `psql`.

```bash
docker run -d --name aurora-db --network aurora-net -e POSTGRES_PASSWORD=aurora-dev -e POSTGRES_DB=tienda postgres:18-alpine
until docker exec aurora-db pg_isready -U postgres -d tienda > /dev/null; do sleep 1; done
docker run --rm --network aurora-net -e PGPASSWORD=aurora-dev postgres:18-alpine psql -h aurora-db -U postgres -d tienda -tAc "SELECT 'Conectado a ' || current_database() || ' en ' || inet_server_addr()"
docker port aurora-db
```

```salida
3a94ccb830cb340b3d1d05889a99089cae93dc6529ea2fba646e425d12703d4d
Conectado a tienda en 172.18.0.3/32
```

El cliente encontró la base por su nombre. `docker port` no imprime nada: la base no tiene ningún puerto publicado hacia tu máquina, y aun así los contenedores de su red la alcanzan.

**Ejemplo 3 · Alias de red**

Un alias es un nombre extra. Aquí la base responde también como `db`, el nombre genérico que usaría la configuración de la API.

```bash
docker network disconnect aurora-net aurora-db
docker network connect --alias db aurora-net aurora-db
docker run --rm --network aurora-net alpine:3.25 sh -c 'nslookup db | grep -A1 Name'
docker network inspect aurora-net --format '{{range .Containers}}{{.Name}} {{.IPv4Address}}{{println}}{{end}}'
```

```salida
Name:	db
Address: 172.18.0.3
aurora-db 172.18.0.3/16
aurora-web 172.18.0.2/16
```

`docker network connect` y `disconnect` cambian las redes de un contenedor **que ya está corriendo**, sin reiniciarlo.

#### Comprueba que funciona

1. Ejecuta el ejemplo 2 y confirma que `psql` responde `Conectado a tienda`.
2. Borra y recrea `aurora-web` en `aurora-net`, y comprueba que `wget -qO- http://aurora-web` sigue funcionando desde otro contenedor, aunque su IP haya cambiado.
3. **Rompe y comprueba · 2 min:** predice qué pasa si el cliente no está en la red. Ejecuta el `psql` del ejemplo 2 **sin** `--network aurora-net`. Falla con `could not translate host name "aurora-db" to address`: desde la red por defecto, ese nombre no existe. Agrégale la red y vuelve a funcionar.

**Si no ves eso:** si `docker network create` responde `network with name aurora-net already exists`, ya la creaste antes: úsala tal cual o bórrala con `docker network rm aurora-net` (después de quitarle los contenedores).

---

### Tema 3: Aislamiento: redes frontend, backend e internas · Intermedio · 40 min

#### Explicación

Una red también es una **frontera de seguridad**: dos contenedores en redes distintas no se ven. Con eso se arma la topología clásica de una aplicación web:

- **`aurora-front`**: el proxy web (Nginx) y la API. El proxy es lo único con puerto publicado a tu máquina.
- **`aurora-back`**: la API y la base de datos. El proxy **no** está aquí, así que aunque alguien lo comprometa, no tiene camino hasta la base.

La API está en **las dos** redes: un contenedor puede conectarse a varias (`docker network connect`).

Además, una red creada con **`--internal`** no tiene salida a internet: los contenedores de adentro se ven entre sí, pero no pueden descargar nada ni enviar datos afuera. Es lo indicado para la red de la base de datos, que nunca necesita salir.

**Publicar solo en tu máquina.** `-p 8080:80` publica el puerto en **todas** las interfaces de tu computador (`0.0.0.0`): cualquiera en tu misma red Wi-Fi puede entrar. Con **`-p 127.0.0.1:8080:80`** solo tú, desde tu propio computador, llegas al contenedor. Es lo correcto para bases de datos y paneles de administración en desarrollo.

#### Ejemplos

```animacion
dk05-aislamiento
```

![Captura real: la API llega a la base, el proxy no llega a la base y la base no puede salir a internet desde la red interna aurora-back](./figures/m05-tema3-terminal.png)

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  U["Tu navegador"] -->|"127.0.0.1:8080"| P["aurora-proxy (Nginx)"]
  subgraph F["Red aurora-front"]
    P --> A["aurora-api"]
  end
  subgraph B["Red aurora-back (--internal)"]
    A2["aurora-api"] --> D["aurora-db (PostgreSQL)"]
  end
  A -.-|"mismo contenedor, dos redes"| A2
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Dos redes separadas | El proxy no tiene camino a la base | Un proxy comprometido puede atacar la base directamente |
| `--internal` | La red de datos no sale a internet | Un atacante dentro podría sacar la base hacia afuera |
| `-p 127.0.0.1:…` | Solo tu computador llega al puerto | Cualquiera en tu red local puede entrar al contenedor |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Armar las dos redes**

Usamos `alpine:3.25` con `sleep` como «API» de prueba: lo que nos interesa es quién ve a quién.

```bash
docker rm -f aurora-web aurora-db > /dev/null 2>&1 || true
docker network create aurora-front
docker network create --internal aurora-back
docker run -d --name aurora-db --network aurora-back -e POSTGRES_PASSWORD=aurora-dev postgres:18-alpine
docker run -d --name aurora-api --network aurora-front alpine:3.25 sleep 3600
docker network connect aurora-back aurora-api
docker run -d --name aurora-proxy --network aurora-front -p 127.0.0.1:8080:80 nginx:1.30-alpine
docker inspect aurora-api --format '{{range $red, $_ := .NetworkSettings.Networks}}{{$red}} {{end}}'
```

```salida
1e6d97200402aefd9b0735dab92ed901e874cfefbdb4461c5e7da814b8a4e584
892a58353ed60e0492293fad131522bcc09c4de9713e574e478a5d29fac38078
0243bf77c6a71bdbd857671c3ed7ea4589c66e5e96cec0a4af8fd71364439425
b1273d5d72069ae0aa1aa6ed1b001232a58c79642899b52743820dc8874449f8
f60204426d92fc6c6f88473adc819358c7b2f139b9f92c691c987386a1e825df
aurora-back aurora-front 
```

`aurora-api` quedó en las dos redes; `aurora-proxy` solo en la de adelante; `aurora-db` solo en la de atrás.

**Ejemplo 2 · Quién ve a quién**

`nc -z -w 2 host puerto` intenta abrir una conexión y dice si lo logró (`-z`: solo probar, `-w 2`: esperar 2 segundos como máximo).

```bash
until docker exec aurora-db pg_isready -q; do sleep 1; done
docker exec aurora-api sh -c 'nc -z -w 2 aurora-db 5432 && echo "API → base: conecta"'
docker exec aurora-api sh -c 'nc -z -w 2 aurora-proxy 80 && echo "API → proxy: conecta"'
docker exec aurora-proxy sh -c 'nc -z -w 2 aurora-db 5432 && echo "proxy → base: conecta" || echo "proxy → base: NO llega"'
```

```salida
API → base: conecta
API → proxy: conecta
proxy → base: NO llega
nc: bad address 'aurora-db'
```

La API ve a los dos; el proxy no puede ni siquiera resolver el nombre de la base. Esa es la frontera.

**Ejemplo 3 · Red interna sin internet y puerto solo local**

```bash
docker exec aurora-db sh -c 'wget -qO- -T 3 http://example.com > /dev/null && echo "base → internet: sale" || echo "base → internet: bloqueado"'
docker exec aurora-proxy sh -c 'wget -qO- -T 3 http://example.com > /dev/null && echo "proxy → internet: sale"'
docker port aurora-proxy
curl -s -o /dev/null -w 'Desde tu máquina: %{http_code}\n' http://127.0.0.1:8080/
```

```salida
wget: bad address 'example.com'
base → internet: bloqueado
proxy → internet: sale
80/tcp -> 127.0.0.1:8080
Desde tu máquina: 200
```

La base no puede salir (red `--internal`); el proxy sí. El puerto del proxy quedó publicado solo en `127.0.0.1`.

#### Comprueba que funciona

1. Ejecuta el ejemplo 2 y confirma que el proxy **no** llega a la base.
2. Ejecuta `docker port aurora-proxy` y confirma que dice `127.0.0.1:8080`, no `0.0.0.0:8080`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si conectas el proxy a la red de atrás. Ejecuta `docker network connect aurora-back aurora-proxy` y repite la última línea del ejemplo 2: ahora dice `proxy → base: conecta`. Acabas de romper la frontera. Deshazlo con `docker network disconnect aurora-back aurora-proxy`.

**Si no ves eso:** si `docker network rm` dice `has active endpoints`, quedan contenedores conectados: `docker network inspect aurora-back` los lista; desconéctalos o bórralos primero.

---

### Tema 4: Diagnosticar problemas de red · Intermedio · 35 min

#### Explicación

Cuando la API dice `ECONNREFUSED` o `getaddrinfo ENOTFOUND db`, la causa casi siempre es una de estas cuatro, y se revisan en este orden:

1. **¿Están en la misma red?** `docker inspect NOMBRE --format '{{json .NetworkSettings.Networks}}'` o `docker network inspect RED`.
2. **¿Resuelve el nombre?** `nslookup aurora-db` desde un contenedor de esa red. Si falla: nombre mal escrito, contenedor detenido o redes distintas.
3. **¿Hay alguien escuchando en ese puerto?** `nc -z aurora-db 5432`. Si el nombre resuelve pero el puerto no conecta: el servicio no arrancó, escucha en otro puerto o solo en `127.0.0.1` (capítulo 2).
4. **¿Estás usando el puerto correcto?** Entre contenedores se usa el puerto **interno**, nunca el publicado con `-p`.

Herramientas: las imágenes Alpine traen `nslookup`, `nc`, `wget` y `ip`. Si la imagen de tu aplicación no trae nada (las mínimas no traen ni `sh`), arranca un contenedor **de diagnóstico** en la misma red: `docker run --rm -it --network aurora-net alpine:3.25 sh`. Incluso puedes meterte en la **misma pila de red** de otro contenedor con `--network container:NOMBRE`: ves exactamente lo que él ve, con sus mismas IP y puertos.

#### Ejemplos

```animacion
dk05-diagnostico
```

![Captura real: un contenedor de diagnóstico con --network container:aurora-db ve el puerto 5432 escuchando en la pila de red de la base](./figures/m05-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `nslookup` | Confirma que el nombre existe en esa red | Persigues un problema de puertos cuando el nombre ni siquiera resuelve |
| `nc -z` | Prueba si alguien escucha en el puerto | No distingues «no existe» de «no responde» |
| `--network container:X` | Te deja dentro de la red de otro contenedor | No puedes diagnosticar imágenes que no traen herramientas |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Los tres errores típicos**

Usamos `aurora-net` del tema 2, con `aurora-db` conectada otra vez.

```bash
docker network connect aurora-net aurora-db
docker run --rm --network aurora-net alpine:3.25 sh -c 'nc -z -w 2 aurora-bd 5432 || echo "1) nombre mal escrito"'
docker run --rm --network aurora-net alpine:3.25 sh -c 'nc -z -w 2 aurora-db 5433 || echo "2) puerto equivocado"'
docker run --rm alpine:3.25 sh -c 'nc -z -w 2 aurora-db 5432 || echo "3) otra red"'
docker run --rm --network aurora-net alpine:3.25 sh -c 'nc -z -w 2 aurora-db 5432 && echo "bien: nombre, puerto y red correctos"'
```

```salida
nc: bad address 'aurora-bd'
1) nombre mal escrito
2) puerto equivocado
nc: bad address 'aurora-db'
3) otra red
bien: nombre, puerto y red correctos
```

Fíjate en la diferencia de mensajes: con el nombre mal escrito o desde otra red, `nc` dice `bad address` (el nombre no existe para él); con el puerto equivocado no imprime nada y falla (el nombre existe, pero nadie escucha en el 5433).

**Ejemplo 2 · Dentro de la red de otro contenedor**

`postgres:18-alpine` no trae `netstat`, pero un Alpine en su misma pila de red ve sus puertos. `netstat -tln` lista los puertos TCP en escucha.

```bash
docker run --rm --network container:aurora-db alpine:3.25 sh -c 'hostname; netstat -tln 2>/dev/null | grep 5432'
```

```salida
0243bf77c6a7
tcp        0      0 0.0.0.0:5432            0.0.0.0:*               LISTEN      
```

El contenedor de diagnóstico tiene el mismo nombre de máquina que la base y ve a PostgreSQL escuchando en el 5432 de todas las interfaces (`0.0.0.0`). Si ahí saliera solo `127.0.0.1:5432`, sabrías que la base no acepta conexiones de otros contenedores.

**Ejemplo 3 · Limpiar las redes**

`docker network prune` borra las redes que no usa ningún contenedor.

```bash
docker rm -f aurora-api aurora-proxy aurora-db > /dev/null
docker network prune -f
docker network ls --filter name=aurora
```

```salida
Deleted Networks:
aurora-front
aurora-back
aurora-net

NETWORK ID   NAME      DRIVER    SCOPE
```

#### Comprueba que funciona

1. Ejecuta el ejemplo 1 y relaciona cada mensaje con su causa.
2. Arranca un contenedor de diagnóstico interactivo en `aurora-net` (`docker run --rm -it --network aurora-net alpine:3.25 sh`) y prueba `nslookup aurora-db` y `nc -zv aurora-db 5432` a mano.
3. **Rompe y comprueba · 2 min:** predice qué ve el diagnóstico si la base está detenida. Ejecuta `docker stop aurora-db` y repite la última línea del ejemplo 1: ahora también dice `bad address`, porque un contenedor detenido sale del DNS de la red. Arráncala con `docker start aurora-db` y vuelve a conectar.

**Si no ves eso:** si `nc` dice `nc: bad address` incluso con el nombre correcto, revisa con `docker ps` que el contenedor esté `Up`: los detenidos no aparecen en el DNS.

**Para ir más allá:** [Redes en Docker](https://docs.docker.com/engine/network/) · [Driver bridge](https://docs.docker.com/engine/network/drivers/bridge/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: dk5-dns
pregunta: En una red de Docker, un contenedor llama a otro usando como host...
opciones:
- Su IP numérica fija
- [x] El nombre del contenedor/servicio (Docker resuelve el DNS interno)
- localhost
- La IP pública del host
pista: Docker da un DNS interno por nombre.
paso: Las IP de contenedores cambian.
paso: En la red de Docker se usan por nombre, que el DNS interno resuelve.
```

```practica
id: dk5-puerto
pregunta: ¿Qué hace docker run -p 8080:80?
opciones:
- Abre dos contenedores
- [x] Publica el puerto 80 del contenedor en el 8080 del host
- Cifra el puerto 80
- Limita la memoria
pista: host:contenedor.
paso: El contenedor escucha en su puerto 80.
paso: -p 8080:80 lo expone en el 8080 de la máquina host.
```
