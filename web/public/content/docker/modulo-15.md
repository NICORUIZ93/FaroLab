# Módulo 15: Proxy inverso con Nginx, balanceo de carga y TLS

**Objetivo:** poner delante de tu API un **proxy inverso** Nginx como en producción: una sola puerta de entrada, varias réplicas de la API repartiéndose el tráfico, **HTTPS** con certificados que tú mismo generas, redirección de HTTP a HTTPS y las protecciones de un servidor público (límite de peticiones, compresión y cabeceras de seguridad).

**Vienes de:** [Módulo 14: CI/CD con GitHub Actions: probar, escanear y publicar imágenes](/curso/docker/14).

**Sigues con:** [Módulo 16: Producción: reinicios, apagado ordenado, logs, secretos y el motor](/curso/docker/16).

Trabajas en `~/labs/docker/aurora/proxy` con una API pequeña que creas aquí mismo; no necesitas nada de capítulos anteriores. Cada salida es la que dio Docker Engine 29.10 con Nginx 1.30 y OpenSSL 3.5 al ejecutar el ejemplo.

## Aprende construyendo

### Tema 1: El proxy inverso: una sola puerta de entrada · Intermedio · 40 min

#### Explicación

Un **proxy inverso** es un servidor que recibe las peticiones de los clientes y las reenvía a tus aplicaciones internas. El cliente solo habla con el proxy; nunca ve las aplicaciones.

¿Para qué? Para tener **una sola puerta** donde concentrar lo que todas las aplicaciones necesitan: HTTPS, repartir la carga, limitar abusos, comprimir, registrar. Las aplicaciones se quedan en la red interna de Docker **sin publicar puertos** (capítulo 5): desde fuera solo existe el proxy.

En Nginx, la directiva **`proxy_pass http://api:3000`** reenvía la petición al servicio `api` (Docker resuelve el nombre, capítulo 5). Como la API ya no ve al cliente directamente (ve al proxy), el proxy le pasa los datos del cliente en **cabeceras**:

| Cabecera | Qué lleva |
|---|---|
| `Host` | El dominio que pidió el cliente |
| `X-Forwarded-For` | La IP del cliente (y de los proxies por los que pasó) |
| `X-Forwarded-Proto` | Si el cliente llegó por `http` o `https` |

#### Ejemplos

```animacion
dk15-proxy
```

![Captura real: la API responde a través del proxy en el puerto 8080 con la IP del cliente en X-Forwarded-For, y el puerto 3000 de la API no es alcanzable desde fuera](./figures/m15-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `proxy_pass http://api:3000` | Reenvía al servicio interno por su nombre | Nginx responde su página por defecto |
| Sin `ports:` en `api` | La API solo es alcanzable a través del proxy | Cualquiera se salta el proxy y sus protecciones |
| `proxy_set_header X-Forwarded-For` | La API conoce la IP real del cliente | Los registros y los límites ven siempre la IP del proxy |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La API**

`proxy/api/server.mjs`

```javascript
import http from 'node:http';
import os from 'node:os';

// 40 productos: la respuesta pesa lo suficiente para que valga la pena comprimirla (tema 4)
const productos = Array.from({ length: 40 }, (_, i) => ({
  id: i + 1,
  nombre: `Producto Aurora ${i + 1}`,
  precio: 10000 + i * 500,
}));

http
  .createServer((req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (req.url === '/productos') return res.end(JSON.stringify(productos));
    // Cualquier otra ruta: quién respondió y qué datos del cliente llegaron
    res.end(JSON.stringify({
      servidor: os.hostname(),
      ruta: req.url,
      ipCliente: req.headers['x-forwarded-for'] ?? req.socket.remoteAddress,
      protocolo: req.headers['x-forwarded-proto'] ?? 'directo',
    }) + '\n');
  })
  .listen(3000);
```

`proxy/api/Dockerfile`

```dockerfile
FROM node:26-alpine
WORKDIR /app
COPY server.mjs .
USER node
EXPOSE 3000
CMD ["node", "server.mjs"]
```

**Ejemplo 2 · Nginx delante de la API**

`proxy/nginx/default.conf`

```nginx
server {
    listen 80;

    location / {
        # Reenvía al servicio api de la red de Compose
        proxy_pass http://api:3000;
        # Datos del cliente original para la API
        proxy_set_header Host              $host;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

`proxy/compose.yaml`

```yaml
name: aurora-proxy

services:
  api:
    build: ./api
    # Sin ports: solo el proxy puede llegar a la API

  proxy:
    image: nginx:1.30-alpine
    ports:
      - "8080:80"
    volumes:
      - ./nginx/default.conf:/etc/nginx/conf.d/default.conf:ro
    depends_on:
      - api
```

```bash
cd ~/labs/docker/aurora/proxy
docker compose up -d --build > /dev/null 2>&1
sleep 2
curl -s localhost:8080/hola
curl -s --max-time 2 localhost:3000/hola || echo "puerto 3000: sin respuesta (curl $?)"
```

```salida
{"servidor":"46d476ffcf92","ruta":"/hola","ipCliente":"172.19.0.1","protocolo":"http"}
puerto 3000: sin respuesta (curl 7)
```

La API respondió a través del proxy, con la IP del cliente en `X-Forwarded-For` (aquí, la puerta de enlace de la red de Docker, porque `curl` corre en tu máquina). El puerto 3000 de la API no existe desde fuera.

**Ejemplo 3 · El registro del proxy**

```bash
docker compose logs proxy 2>&1 | grep 'GET /hola' | sed -E 's/.*\| //; s/\[[^]]*\]/[fecha]/'
```

```salida
172.19.0.1 - - [fecha] "GET /hola HTTP/1.1" 200 87 "-" "curl/8.5.0" "-"
```

Cada petición queda registrada en el proxy: un único lugar para auditar todo el tráfico.

#### Comprueba que funciona

1. Ejecuta el ejemplo 2 y confirma que la API solo responde por el puerto 8080.
2. Pide `curl -s localhost:8080/cualquier/ruta` y mira que `ruta` llega intacta a la API.
3. **Rompe y comprueba · 2 min:** predice qué ve la API sin las cabeceras. Borra las tres líneas `proxy_set_header` de `default.conf` y ejecuta `docker compose restart proxy`. Ahora `ipCliente` es la IP del contenedor del proxy en la red de Docker (por ejemplo `172.19.0.3`) y `protocolo` dice `directo`: la API perdió los datos del cliente. Restaura las líneas.

**Si no ves eso:** si `curl localhost:8080` devuelve `502 Bad Gateway`, el proxy arrancó pero la API no responde: mira `docker compose logs api`. Si devuelve la página «Welcome to nginx!», el archivo `default.conf` no se montó: revisa la ruta del volumen.

---

### Tema 2: Balanceo de carga entre réplicas · Experto · 45 min

#### Explicación

Una sola copia de la API es un punto único de falla y tiene un techo de capacidad. Con **`docker compose up --scale api=3`** arrancas tres réplicas; el DNS interno de Docker responde al nombre `api` con **las tres IP**.

Nginx reparte las peticiones entre ellas por turnos (**round robin**). Pero hay una trampa: con `proxy_pass http://api:3000`, Nginx resuelve el nombre **una sola vez, al arrancar**. Si escalas después, el proxy no se entera de las réplicas nuevas.

La solución de Nginx 1.27.3 en adelante es un bloque **`upstream`** con la opción **`resolve`**:

- `resolver 127.0.0.11 valid=5s;` le dice a Nginx que pregunte al DNS de Docker (siempre en `127.0.0.11` dentro de un contenedor) y que repita la consulta cada 5 segundos.
- `zone` reserva memoria compartida para que la lista de servidores pueda cambiar en marcha.
- `server api:3000 resolve;` mantiene la lista de réplicas al día.

Si una réplica falla, Nginx reintenta la petición en otra (`proxy_next_upstream`, activado por defecto para errores de conexión). Pero ojo con el tiempo: por defecto Nginx espera hasta **60 segundos** a que una réplica acepte la conexión antes de darla por caída, y un cliente que espera 60 segundos ya se fue. En una red interna, conectar tarda milisegundos, así que **`proxy_connect_timeout 2s`** es un valor sensato: a los 2 segundos, Nginx salta a la siguiente réplica.

#### Ejemplos

```animacion
dk15-balanceo
```

![Captura real: seis peticiones se reparten entre tres réplicas de la API; con una réplica detenida, las seis siguen respondiendo 200](./figures/m15-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `--scale api=3` | Varias copias de la API con el mismo nombre | Una sola réplica: si cae, cae el servicio |
| `upstream … resolve` | La lista de réplicas se actualiza sola | Las réplicas creadas después del arranque nunca reciben tráfico |
| `resolver 127.0.0.11` | Nginx consulta el DNS interno de Docker | `resolve` no tiene a quién preguntar y Nginx no arranca |
| `proxy_connect_timeout 2s` | Una réplica caída se descarta rápido | El cliente espera 60 s y recibe `502` |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La trampa: escalar con el proxy ya en marcha**

Con la configuración del tema 1 escalamos a tres réplicas y contamos cuántos servidores distintos responden seis peticiones.

```bash
cd ~/labs/docker/aurora/proxy
docker compose up -d --scale api=3 > /dev/null 2>&1
sleep 2
for i in $(seq 6); do curl -s localhost:8080/ | grep -o '"servidor":"[^"]*"'; done | sort -u | wc -l
```

```salida
1
```

Hay tres réplicas, pero todas las peticiones llegan a **una**: el proxy resolvió `api` cuando solo existía esa.

**Ejemplo 2 · `upstream` con `resolve`**

`proxy/nginx/default.conf`

```nginx
# DNS interno de Docker; se vuelve a consultar cada 5 s
resolver 127.0.0.11 valid=5s;

upstream api {
    # Memoria compartida: la lista de réplicas puede cambiar en marcha
    zone api 64k;
    server api:3000 resolve;
}

server {
    listen 80;

    location / {
        proxy_pass http://api;
        # Si una réplica no acepta la conexión en 2 s, se prueba la siguiente
        proxy_connect_timeout 2s;
        proxy_set_header Host              $host;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
docker compose restart proxy > /dev/null 2>&1
sleep 2
for i in $(seq 6); do curl -s localhost:8080/ | grep -o '"servidor":"[^"]*"'; done | sort | uniq -c | awk '{print $1 " peticiones"}'
```

```salida
2 peticiones
2 peticiones
2 peticiones
```

Las seis peticiones se repartieron por turnos: dos a cada réplica.

**Ejemplo 3 · Una réplica cae y el servicio sigue**

Detenemos una réplica y repetimos las seis peticiones mostrando solo el código HTTP.

```bash
docker stop aurora-proxy-api-2 > /dev/null
for i in $(seq 6); do curl -s -o /dev/null -w '%{http_code}\n' localhost:8080/; done | sort | uniq -c
sleep 6
for i in $(seq 6); do curl -s localhost:8080/ | grep -o '"servidor":"[^"]*"'; done | sort -u | wc -l
docker start aurora-proxy-api-2 > /dev/null
```

```salida
      6 200
2
```

Las seis respondieron 200: el proxy saltó la réplica caída (la primera petición que le tocó tardó unos 2 segundos, el `proxy_connect_timeout`; sin él habría esperado 60 y terminado en `502`). Pasados unos segundos, el DNS dejó de anunciarla y el tráfico se reparte entre las dos que quedan.

#### Comprueba que funciona

1. Escala a 4 réplicas con el proxy en marcha (`docker compose up -d --scale api=4`), espera 6 segundos y cuenta los servidores distintos en 8 peticiones: ahora son 4, sin reiniciar el proxy.
2. Vuelve a 3 réplicas.
3. **Rompe y comprueba · 2 min:** predice qué pasa sin `resolver`. Borra la línea `resolver 127.0.0.11 valid=5s;` y ejecuta `docker compose restart proxy`. El proxy no arranca: `docker compose logs proxy` muestra `no resolver defined to resolve names at run time in upstream "api"`. Restaura la línea y reinicia el proxy.

**Si no ves eso:** si `docker compose logs proxy` dice `invalid parameter "resolve"`, tu Nginx es anterior a 1.27.3: usa `nginx:1.30-alpine` o más nuevo.

---

### Tema 3: HTTPS con TLS: certificados, redirección y HSTS · Experto · 50 min

#### Explicación

**TLS** (lo que pone la «s» en `https`) cifra la conexión y demuestra la identidad del servidor con un **certificado**: un archivo que dice «este servidor es `aurora.localhost`», firmado por una **autoridad de certificación** (*CA*) en la que el cliente confía. Los navegadores confían en CA públicas como Let's Encrypt (tema 4).

Para desarrollo y laboratorio creas **tu propia CA** con OpenSSL (en un contenedor, sin instalar nada):

1. La CA: una clave privada (`ca.key`) y su certificado (`ca.crt`).
2. El servidor: su clave (`aurora.key`) y un certificado (`aurora.crt`) **firmado por tu CA**, con los nombres que cubre en **SAN** (*Subject Alternative Names*): `aurora.localhost` y `localhost`. Los clientes modernos solo miran el SAN.
3. El cliente confía en `ca.crt` (con `curl --cacert`, o importándolo en el sistema).

En Nginx: `listen 443 ssl;` con `ssl_certificate` y `ssl_certificate_key`, solo **TLS 1.2 y 1.3** (las versiones viejas tienen fallas conocidas), y un servidor en el puerto 80 que **redirige** todo a HTTPS (`return 301`). La cabecera **HSTS** (`Strict-Transport-Security`) le dice al navegador que durante un tiempo use siempre HTTPS con ese dominio.

La clave privada **nunca** entra en una imagen ni en Git: se monta como volumen de solo lectura (o como secreto, capítulo 16).

#### Ejemplos

```animacion
dk15-tls
```

![Captura real: curl confía en la CA propia y recibe la respuesta por HTTPS con TLSv1.3, el puerto HTTP redirige con 301 y sin la CA curl rechaza el certificado](./figures/m15-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `subjectAltName` | Los clientes validan el nombre contra el SAN | `curl: (60)` aunque el certificado esté firmado por tu CA |
| `ssl_protocols TLSv1.2 TLSv1.3` | Solo versiones sin fallas conocidas | Clientes viejos pueden negociar TLS 1.0 |
| `return 301 https://…` | Nadie se queda en HTTP sin cifrar | El sitio responde en claro por el puerto 80 |
| `Strict-Transport-Security` | El navegador recuerda usar siempre HTTPS | Un atacante en la red puede forzar la primera visita por HTTP |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Tu CA y el certificado del servidor**

`alpine/openssl` es una imagen con solo OpenSSL. `-days` fija la validez; `-nodes` deja la clave sin contraseña (Nginx tiene que leerla al arrancar).

```bash
mkdir -p ~/labs/docker/aurora/proxy/certs && cd ~/labs/docker/aurora/proxy/certs
ossl="docker run --rm -v $PWD:/certs -w /certs -u $(id -u):$(id -g) alpine/openssl:3.5.10"
# 1. La CA de laboratorio: clave y certificado autofirmado
$ossl req -x509 -newkey rsa:3072 -nodes -days 365 -keyout ca.key -out ca.crt -subj "/CN=Aurora CA de laboratorio" 2>/dev/null
# 2. La clave y la solicitud del servidor
$ossl req -newkey rsa:2048 -nodes -keyout aurora.key -out aurora.csr -subj "/CN=aurora.localhost" 2>/dev/null
# 3. La CA firma el certificado del servidor, con sus nombres en el SAN
printf 'subjectAltName=DNS:aurora.localhost,DNS:localhost\n' > san.ext
$ossl x509 -req -in aurora.csr -CA ca.crt -CAkey ca.key -CAcreateserial -days 90 -extfile san.ext -out aurora.crt 2>/dev/null
$ossl x509 -in aurora.crt -noout -subject -issuer -ext subjectAltName
ls
```

```salida
subject=CN=aurora.localhost
issuer=CN=Aurora CA de laboratorio
X509v3 Subject Alternative Name: 
    DNS:aurora.localhost, DNS:localhost
aurora.crt
aurora.csr
aurora.key
ca.crt
ca.key
ca.srl
san.ext
```

**Ejemplo 2 · Nginx con HTTPS y redirección**

`proxy/nginx/default.conf`

```nginx
resolver 127.0.0.11 valid=5s;

upstream api {
    zone api 64k;
    server api:3000 resolve;
}

# Puerto 80: todo se redirige a HTTPS (8443 es el puerto publicado en tu máquina)
server {
    listen 80;
    return 301 https://$host:8443$request_uri;
}

server {
    listen 443 ssl;
    http2 on;
    server_name aurora.localhost localhost;

    ssl_certificate     /etc/nginx/certs/aurora.crt;
    ssl_certificate_key /etc/nginx/certs/aurora.key;
    ssl_protocols       TLSv1.2 TLSv1.3;

    # El navegador usará HTTPS con este dominio durante un año
    add_header Strict-Transport-Security "max-age=31536000" always;

    location / {
        proxy_pass http://api;
        proxy_connect_timeout 2s;
        proxy_set_header Host              $host;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

`proxy/compose.yaml`

```yaml
name: aurora-proxy

services:
  api:
    build: ./api

  proxy:
    image: nginx:1.30-alpine
    ports:
      - "8080:80"
      - "8443:443"
    volumes:
      - ./nginx/default.conf:/etc/nginx/conf.d/default.conf:ro
      # Certificado y clave: montados de solo lectura, nunca dentro de la imagen
      - ./certs/aurora.crt:/etc/nginx/certs/aurora.crt:ro
      - ./certs/aurora.key:/etc/nginx/certs/aurora.key:ro
    depends_on:
      - api
```

```bash
cd ~/labs/docker/aurora/proxy
docker compose up -d --scale api=3 > /dev/null 2>&1
docker compose restart proxy > /dev/null 2>&1
sleep 2
curl -s --cacert certs/ca.crt https://localhost:8443/seguro | grep -o '"protocolo":"[^"]*"'
curl -s -o /dev/null -w '%{http_code} → %{redirect_url}\n' http://localhost:8080/seguro
curl -sI --cacert certs/ca.crt https://localhost:8443/ | grep -iE '^(HTTP|strict)'
```

```salida
"protocolo":"https"
301 → https://localhost:8443/seguro
HTTP/2 200 
strict-transport-security: max-age=31536000
```

La API sabe que el cliente llegó por `https` (`X-Forwarded-Proto`), el puerto HTTP redirige con `301` y la respuesta trae HSTS. `HTTP/2` es la versión moderna del protocolo, activada con `http2 on`.

**Ejemplo 3 · Qué negocian y qué pasa sin confiar en la CA**

```bash
curl -s -o /dev/null -w 'TLS negociado: %{ssl_verify_result} (0 = certificado válido)\n' --cacert certs/ca.crt https://localhost:8443/
docker run --rm --network host alpine/openssl:3.5.10 s_client -connect localhost:8443 -servername aurora.localhost < /dev/null 2>/dev/null | grep -E '^(New|Protocol)' | head -n 2
curl -s https://localhost:8443/ > /dev/null; echo "sin --cacert: curl $?"
curl -sS https://localhost:8443/ 2>&1 | head -n 1
```

```salida
TLS negociado: 0 (0 = certificado válido)
New, TLSv1.3, Cipher is TLS_AES_256_GCM_SHA384
Protocol: TLSv1.3
sin --cacert: curl 60
curl: (60) SSL certificate problem: unable to get local issuer certificate
```

Con TLS 1.3 y la CA de confianza, la conexión es válida. Sin `--cacert`, `curl` no conoce a tu CA y rechaza el certificado (código 60): exactamente lo que debe pasar ante un certificado de origen desconocido.

#### Comprueba que funciona

1. Agrega `127.0.0.1 aurora.localhost` a tu archivo de hosts (en muchos sistemas `*.localhost` ya resuelve solo) y pide `curl --cacert certs/ca.crt https://aurora.localhost:8443/`.
2. Abre `https://localhost:8443` en el navegador: verás una advertencia porque el navegador no conoce tu CA. Es correcto: importar `ca.crt` en el sistema la quita (solo en tu máquina de pruebas).
3. **Rompe y comprueba · 2 min:** predice qué pasa si el certificado no incluye el nombre. Genera otro certificado con `subjectAltName=DNS:otro.localhost` (repite el paso 3 del ejemplo 1 con otro `san.ext`), reinicia el proxy y pide `curl --cacert certs/ca.crt https://localhost:8443/`. Falla con `curl: (60) SSL: no alternative certificate subject name matches target host name 'localhost'`. Regenera el certificado bueno.

**Si no ves eso:** si el proxy no arranca y `docker compose logs proxy` dice `cannot load certificate`, la ruta del volumen o el permiso de lectura del archivo están mal: revisa que `certs/aurora.crt` y `certs/aurora.key` existan en tu carpeta.

---

### Tema 4: Endurecer el proxy: límite de peticiones, compresión y cabeceras · Experto · 40 min

#### Explicación

Un proxy expuesto a internet recibe de todo: clientes legítimos, robots y ataques. Estas son las protecciones estándar, todas en Nginx:

- **Límite de peticiones** (`limit_req_zone` + `limit_req`): cada IP puede hacer un número de peticiones por segundo; el exceso recibe **`429 Too Many Requests`**. `burst` permite ráfagas cortas; `nodelay` las atiende al instante en vez de encolarlas.
- **Compresión** (`gzip on`): las respuestas de texto (JSON, HTML, CSS, JS) viajan comprimidas cuando el cliente lo acepta (`Accept-Encoding: gzip`). Un JSON suele quedar en una fracción de su tamaño.
- **Cabeceras de seguridad**: `X-Content-Type-Options: nosniff` (el navegador no adivina tipos de archivo), `X-Frame-Options: DENY` (tu sitio no se puede incrustar en otro para engañar al usuario), `Referrer-Policy`.
- **`server_tokens off`**: Nginx deja de anunciar su versión exacta en cada respuesta, una pista menos para un atacante.
- **`client_max_body_size`** y tiempos máximos: el proxy rechaza cuerpos gigantes y conexiones colgadas antes de que lleguen a la API.

**Certificados en producción:** con un dominio real, en lugar de tu CA usas **Let's Encrypt**, una CA pública y gratuita. Un cliente ACME (como `certbot`) demuestra que controlas el dominio y obtiene certificados de 90 días que se renuevan solos; servidores como Caddy o Traefik lo hacen integrado. Esto requiere un dominio público apuntando a tu servidor, así que aquí no se ejecuta.

#### Ejemplos

```animacion
dk15-endurecer
```

![Captura real: de diez peticiones seguidas seis pasan y cuatro reciben 429, la respuesta JSON viaja comprimida con gzip y el encabezado Server ya no muestra la versión](./figures/m15-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `limit_req` | Cada IP tiene un techo de peticiones | Un robot satura la API con miles de peticiones por segundo |
| `gzip_types application/json` | Comprime las respuestas JSON | Nginx solo comprime `text/html` por defecto |
| `server_tokens off` | No anuncia la versión de Nginx | El atacante sabe qué fallas conocidas probar |
| `always` en `add_header` | La cabecera va también en respuestas de error | Las páginas 4xx y 5xx salen sin protección |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La configuración endurecida**

`proxy/nginx/default.conf`

```nginx
resolver 127.0.0.11 valid=5s;

upstream api {
    zone api 64k;
    server api:3000 resolve;
}

# Cada IP: 1 petición por segundo de ritmo sostenido (memoria para ~160 000 IP)
limit_req_zone $binary_remote_addr zone=por_ip:10m rate=1r/s;
limit_req_status 429;

# No anunciar la versión de Nginx
server_tokens off;

server {
    listen 80;
    return 301 https://$host:8443$request_uri;
}

server {
    listen 443 ssl;
    http2 on;
    server_name aurora.localhost localhost;

    ssl_certificate     /etc/nginx/certs/aurora.crt;
    ssl_certificate_key /etc/nginx/certs/aurora.key;
    ssl_protocols       TLSv1.2 TLSv1.3;

    # Cabeceras de seguridad, también en respuestas de error
    add_header Strict-Transport-Security "max-age=31536000" always;
    add_header X-Content-Type-Options    "nosniff" always;
    add_header X-Frame-Options           "DENY" always;
    add_header Referrer-Policy           "strict-origin-when-cross-origin" always;

    # Compresión para respuestas de texto de más de 1 KB
    gzip on;
    gzip_types application/json text/css application/javascript;
    gzip_min_length 1024;

    # Cuerpos de hasta 1 MB y conexiones que no se cuelgan
    client_max_body_size 1m;
    proxy_read_timeout   15s;

    location / {
        # Ráfagas de hasta 5 peticiones extra, atendidas sin espera
        limit_req zone=por_ip burst=5 nodelay;

        proxy_pass http://api;
        proxy_connect_timeout 2s;
        proxy_set_header Host              $host;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
cd ~/labs/docker/aurora/proxy
docker compose restart proxy > /dev/null 2>&1
sleep 2
docker compose exec proxy nginx -t 2>&1 | tail -n 1
```

```salida
nginx: configuration file /etc/nginx/nginx.conf test is successful
```

`nginx -t` revisa la configuración sin aplicarla: úsalo siempre antes de reiniciar un proxy en producción.

**Ejemplo 2 · El límite de peticiones**

Diez peticiones seguidas desde la misma IP: pasan la primera y las 5 de la ráfaga; el resto recibe 429.

```bash
sleep 6
for i in $(seq 10); do curl -s -o /dev/null -w '%{http_code}\n' --cacert certs/ca.crt https://localhost:8443/; done | sort | uniq -c
```

```salida
      6 200
      4 429
```

**Ejemplo 3 · Compresión y cabeceras**

```bash
sleep 6
curl -s --cacert certs/ca.crt -o /dev/null -w 'sin comprimir: %{size_download} bytes\n' https://localhost:8443/productos
sleep 1
curl -s --cacert certs/ca.crt -H 'Accept-Encoding: gzip' -o /dev/null -w 'con gzip: %{size_download} bytes\n' https://localhost:8443/productos
sleep 1
curl -sI --cacert certs/ca.crt -H 'Accept-Encoding: gzip' https://localhost:8443/productos | grep -iE '^(server|content-encoding|x-content-type|x-frame)'
docker compose down > /dev/null 2>&1
```

```salida
sin comprimir: 2183 bytes
con gzip: 360 bytes
server: nginx
x-content-type-options: nosniff
x-frame-options: DENY
content-encoding: gzip
```

El JSON viajó en una fracción de su tamaño, y el encabezado `Server` dice solo `nginx`, sin versión.

#### Comprueba que funciona

1. Ejecuta los ejemplos 2 y 3 y anota cuánto se redujo el JSON con gzip.
2. Espera 10 segundos y vuelve a lanzar las diez peticiones: el «cubo» del límite se vació y otra vez pasan seis.
3. **Rompe y comprueba · 2 min:** predice qué pasa sin `gzip_types`. Borra esa línea, reinicia el proxy y repite el ejemplo 3: el JSON ya no se comprime (no aparece `Content-Encoding: gzip`), porque Nginx por defecto solo comprime `text/html`. Restaura la línea.

**Si no ves eso:** si en el ejemplo 2 pasan más o menos de seis, es el reloj: el límite repone una petición por segundo, así que si tu máquina tarda en lanzar las diez, alguna se cuela por el ritmo sostenido. Lo importante es que aparezcan respuestas `429`.

**Para ir más allá:** [Nginx como proxy inverso](https://nginx.org/en/docs/http/ngx_http_proxy_module.html) · [upstream y resolve](https://nginx.org/en/docs/http/ngx_http_upstream_module.html) · [Configuración TLS recomendada (Mozilla)](https://ssl-config.mozilla.org/) · [Let's Encrypt](https://letsencrypt.org/es/getting-started/)

---

### Tema 5: Elegir cómo repartir: algoritmos, capa 4, capa 7 y salud · Experto · 60 min

#### Explicación

Repartir por turnos funciona si todas las réplicas son iguales y todas las peticiones cuestan lo mismo. En la práctica una réplica se pone lenta, un cliente tiene su caché en un servidor o un servicio responde, pero con errores. Por eso existen varios **algoritmos**:

| Algoritmo | Cómo elige | Cuándo conviene |
|---|---|---|
| **Por turnos** (*round robin*) | Uno para cada réplica, en orden | Réplicas iguales y peticiones parecidas |
| **Con pesos** (`weight=3`) | Más turnos a la más potente | Máquinas distintas, o una versión nueva con poco tráfico |
| **Menos conexiones** (`least_conn`) | La que tiene menos peticiones en curso | Peticiones de duración muy distinta |
| **Hash consistente** (`hash … consistent`) | La misma clave va a la misma réplica | Cachés: al cambiar las réplicas se mueven pocas claves |
| **Al azar entre dos** (`random two`) | Toma dos y usa la menos ocupada | Muchos balanceadores que no se coordinan |

También importa **qué ve** el balanceador:

- **Capa 4 (transporte):** solo ve direcciones IP y puertos. Reenvía bytes sin abrirlos. Es rápido y sirve para cualquier protocolo TCP: PostgreSQL, Redis, TLS sin descifrar.
- **Capa 7 (aplicación):** entiende HTTP. Puede decidir por ruta o cabecera, reintentar una petición y agregar datos del cliente. A cambio, tiene que descifrar TLS y hace más trabajo.

Falta saber **quién está sano**. Con la comprobación **pasiva**, el balanceador descubre el fallo cuando un cliente ya lo sufrió. Con la **activa**, pregunta por su cuenta cada pocos segundos a una ruta de salud. Nginx gratuito solo trae la pasiva; HAProxy trae las dos.

#### Ejemplos

```animacion
dk15-algoritmos
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `least_conn` | Evita amontonar peticiones en la réplica lenta | Un tercio de los clientes espera a la más lenta |
| `hash $arg_cliente consistent` | Mantiene a cada cliente en su réplica | La caché de cada réplica casi nunca acierta |
| `stream { … }` | Balancea en capa 4, sin entender HTTP | No se puede repartir PostgreSQL ni otro protocolo TCP |
| `option httpchk` (HAProxy) | Pregunta a cada réplica si está sana | Una réplica que responde errores sigue recibiendo clientes |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Tres réplicas, y una es lenta**

`balanceo/api/server.mjs`

```javascript
import http from 'node:http';

const { NOMBRE = 'api', DEMORA = '20' } = process.env;
let sana = true;

http
  .createServer((req, res) => {
    // /romper deja la réplica encendida, pero respondiendo errores: el fallo más difícil de ver
    if (req.url === '/romper') { sana = false; return res.end('rota\n'); }
    if (req.url === '/salud') { res.statusCode = sana ? 200 : 503; return res.end(); }
    setTimeout(() => {
      res.statusCode = sana ? 200 : 500;
      res.end(`${sana ? NOMBRE : 'error'} ruta=${req.url} cliente=${req.headers['x-forwarded-for'] ?? 'desconocido'}\n`);
    }, Number(DEMORA));
  })
  .listen(3000);
```

`balanceo/nginx.conf`

```nginx
events {}

http {
    # Mismo grupo de réplicas, tres formas de repartir. max_fails=0: aquí solo comparamos el reparto
    upstream turnos    { server rapida1:3000 max_fails=0; server rapida2:3000 max_fails=0; server lenta:3000 max_fails=0; }
    upstream menos     { least_conn; server rapida1:3000 max_fails=0; server rapida2:3000 max_fails=0; server lenta:3000 max_fails=0; }
    upstream porclave  { hash $arg_cliente consistent; server rapida1:3000; server rapida2:3000; server lenta:3000; }

    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;

    server { listen 8001; location / { proxy_pass http://turnos; } }
    server { listen 8002; location / { proxy_pass http://menos; } }
    server { listen 8003; location / { proxy_pass http://porclave; } }

    # Capa 7: decide mirando la ruta
    server {
        listen 8007;
        location /reportes { proxy_pass http://lenta:3000; }      # lo pesado, aparte
        location /         { proxy_pass http://rapida1:3000; }
    }
}

# Capa 4: fuera de «http». Solo ve conexiones TCP
stream {
    upstream tcp { server rapida1:3000; server rapida2:3000; }
    server { listen 8004; proxy_pass tcp; }
}
```

`balanceo/haproxy.cfg`

```text
defaults
    mode http
    timeout connect 2s
    timeout client 10s
    timeout server 10s

frontend entrada
    bind :8005
    default_backend replicas

backend replicas
    balance roundrobin
    option httpchk GET /salud          # comprobación ACTIVA: pregunta aunque no haya clientes
    default-server inter 1s fall 2 rise 2   # cada segundo; 2 fallos la sacan, 2 aciertos la devuelven
    server rapida1 rapida1:3000 check
    server rapida2 rapida2:3000 check
```

`balanceo/compose.yaml`

```yaml
name: aurora-balanceo

x-api: &api
  image: node:26-alpine
  command: node /app/server.mjs
  volumes: ["./api:/app:ro"]
  init: true

services:
  rapida1: { <<: *api, environment: { NOMBRE: rapida1 } }
  rapida2: { <<: *api, environment: { NOMBRE: rapida2 } }
  lenta: { <<: *api, environment: { NOMBRE: lenta, DEMORA: "600" } }

  nginx:
    image: nginx:1.30-alpine
    ports: ["8001-8004:8001-8004", "8007:8007"]
    volumes: ["./nginx.conf:/etc/nginx/nginx.conf:ro"]
    depends_on: [rapida1, rapida2, lenta]

  haproxy:
    image: haproxy:3.2-alpine
    ports: ["8005:8005"]
    volumes: ["./haproxy.cfg:/usr/local/etc/haproxy/haproxy.cfg:ro"]
    depends_on: [rapida1, rapida2]
```

`balanceo/medir.sh`

```bash
#!/bin/bash
# medir.sh <puerto>: 60 peticiones, 6 a la vez. Cuántas atendió cada réplica y cuánto tardó todo
inicio=$(date +%s%N)
seq 60 | xargs -P 6 -I{} curl -s "http://localhost:$1/?n={}" | cut -d' ' -f1 | sort | uniq -c | awk '{printf "%s=%s ", $2, $1}'
echo "· $(( ($(date +%s%N) - inicio) / 1000000000 )) s en total"
```

```bash
cd ~/labs/docker/aurora/balanceo
docker compose up -d > /dev/null 2>&1
sleep 4
echo "por turnos:       $(bash medir.sh 8001)"
echo "menos conexiones: $(bash medir.sh 8002)"
```

```salida
por turnos:       lenta=20 rapida1=20 rapida2=20 · 2 s en total
menos conexiones: lenta=2 rapida1=29 rapida2=29 · 0 s en total
```

Las mismas réplicas y las mismas peticiones. Por turnos, la lenta recibe un tercio y todos terminan esperándola. Con menos conexiones, Nginx nota que sigue ocupada y manda el resto a las rápidas.

**Ejemplo 2 · Cada cliente, siempre a la misma réplica**

```bash
for c in ana ana ana luis luis marta marta; do echo "$c -> $(curl -s "http://localhost:8003/?cliente=$c" | cut -d' ' -f1)"; done | sort | uniq -c
```

```salida
      3 ana -> rapida1
      2 luis -> lenta
      2 marta -> rapida2
```

Cada nombre cayó siempre en la misma réplica, aunque el reparto entre ellas no sea parejo: con pocas claves es normal. Úsalo para cachés. Para sesiones es mejor guardarlas fuera, por ejemplo en Redis, y que cualquier réplica pueda atender a cualquiera.

**Ejemplo 3 · Lo que ve cada capa**

```bash
echo "capa 7, /reportes: $(curl -s localhost:8007/reportes | cut -d' ' -f1)"
echo "capa 7, /inicio:   $(curl -s localhost:8007/inicio | cut -d' ' -f1)"
echo "capa 7: $(curl -s localhost:8001/ | grep -q 'cliente=desconocido' && echo 'no conoce al cliente' || echo 'la API recibe la IP del cliente')"
echo "capa 4: $(curl -s localhost:8004/ | grep -q 'cliente=desconocido' && echo 'la API no sabe quién es el cliente' || echo 'conoce al cliente')"
```

```salida
capa 7, /reportes: lenta
capa 7, /inicio:   rapida1
capa 7: la API recibe la IP del cliente
capa 4: la API no sabe quién es el cliente
```

En capa 7 la ruta decide el destino y el proxy agrega la IP del cliente. En capa 4 no hay rutas ni cabeceras: solo bytes. Para no perder la IP ahí, existe el *PROXY protocol*, que las dos puntas deben activar.

**Ejemplo 4 · Una réplica encendida que responde errores**

`balanceo/codigos.sh`

```bash
#!/bin/bash
# codigos.sh <puerto>: diez peticiones y cuántas veces salió cada código HTTP
for i in $(seq 10); do curl -s -o /dev/null -w '%{http_code}\n' "localhost:$1/"; done | sort | uniq -c | awk '{printf "%s respuestas %s  ", $1, $2}'
```

```bash
docker compose exec -T rapida2 node -e "fetch('http://localhost:3000/romper').then(r => r.text())"
sleep 4
echo "Nginx, capa 4:   $(bash codigos.sh 8004)"
echo "HAProxy, activa: $(bash codigos.sh 8005)"
docker compose logs haproxy 2>&1 | grep -oE 'Server replicas/rapida2 is DOWN' | head -1
docker compose down > /dev/null 2>&1
```

```salida
Nginx, capa 4:   5 respuestas 200  5 respuestas 500  
HAProxy, activa: 10 respuestas 200  
Server replicas/rapida2 is DOWN
```

Para la capa 4 la réplica está perfecta, porque acepta conexiones: la mitad de los clientes recibe un error 500. HAProxy preguntó por `/salud`, vio el 503 y la sacó antes de que llegara nadie.

#### Comprueba que funciona

1. Ejecuta el ejemplo 1 y compara cuántas peticiones recibió `lenta` y el tiempo total de cada algoritmo.
2. Agrega `weight=5` a `rapida1` en el grupo `turnos`, corre `docker compose restart nginx` y mide de nuevo: recibe cinco de cada siete.
3. **Rompe y comprueba · 3 min:** predice qué pasa si `/salud` siempre responde 200. En `server.mjs` cambia `sana ? 200 : 503` por `200`, levanta todo y repite el ejemplo 4. HAProxy ya no saca la réplica: una ruta de salud que miente es peor que no tenerla. Restaura la línea.

**Si no ves eso:** si `docker compose up` falla con `port is already allocated`, otro programa usa ese puerto: cámbialo a la izquierda de los dos puntos. Si el proxy no arranca, `docker compose logs nginx` dice la línea exacta.

**Cómo elegir:** empieza por turnos. Cambia a menos conexiones si las peticiones duran muy distinto, y a hash solo si cada réplica guarda algo que valga la pena reutilizar. Un solo balanceador es otro punto único de falla: en producción se ponen dos, o se usa uno administrado, como el ALB que verás en el curso de Cloud.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: dk15-proxy
pregunta: Un proxy inverso (Nginx delante de varios servicios) sirve para...
opciones:
- Compilar código
- [x] Recibir todas las peticiones y repartirlas a los servicios de atrás (y terminar TLS)
- Guardar datos
- Escanear imágenes
pista: Está "delante" y reparte hacia atrás.
paso: El cliente habla solo con el proxy.
paso: El proxy enruta a los servicios internos y puede balancear y terminar TLS.
```

```practica
id: dk15-tls
pregunta: "Terminar TLS" en el proxy significa que...
opciones:
- Se apaga el servidor
- [x] El proxy descifra HTTPS y habla con los servicios internos en texto dentro de la red privada
- Se borra el certificado
- Se bloquea el tráfico
pista: El cifrado termina en el proxy.
paso: El cliente usa HTTPS hasta el proxy.
paso: El proxy descifra y reenvía a los servicios internos por la red privada.
```

```practica
id: dk15-algoritmo
pregunta: Una de tus réplicas tarda diez veces más que las otras. ¿Qué algoritmo evita amontonarle peticiones?
opciones:
- Por turnos
- [x] Menos conexiones
- Hash por cliente
- Ninguno, hay que quitar el balanceador
pista: ¿Cuál mira cuántas peticiones tiene cada una en curso?
paso: Por turnos le da a la lenta la misma parte que a las demás.
paso: Menos conexiones nota que sigue ocupada y elige otra.
```
