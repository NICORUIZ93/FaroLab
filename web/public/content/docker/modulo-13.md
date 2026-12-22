# Módulo 13: Imágenes reales: Java/Spring Boot, Angular y Python

**Objetivo:** contenerizar como en una empresa los tres tipos de aplicación más comunes: una API **Java con Spring Boot** (con capas de dependencias separadas del código), una aplicación web **Angular** servida por Nginx sin privilegios, y una API **Python con FastAPI** en un entorno virtual. Al final las pones a correr juntas con Compose y ajustas la memoria de la JVM al límite del contenedor.

**Vienes de:** [Módulo 12: BuildKit: caché, secretos, multiplataforma y `bake`](/curso/docker/12).

**Sigues con:** [Módulo 14: CI/CD con GitHub Actions: probar, escanear y publicar imágenes](/curso/docker/14).

Trabajas en `~/labs/docker/aurora/imagenes`. No necesitas Java, Maven, Node ni Python en tu máquina: **todo se compila dentro de Docker**. Cada salida es la que dio Docker Engine 29.10 con Spring Boot 4.2.0, Angular 22.3, FastAPI 0.168 y Python 3.14 al ejecutar el ejemplo.

## Aprende construyendo

### Tema 1: Java y Spring Boot: compilar con Maven y separar las capas · Experto · 50 min

#### Explicación

Una aplicación Spring Boot se empaqueta como un **JAR ejecutable** (`app.jar`) de unos 20 MB: el 99 % son las dependencias (Spring, Tomcat, Jackson) y el 1 % es tu código. Si copias ese JAR entero en una sola capa, **cada cambio de una línea** de tu código genera una capa nueva de 20 MB que hay que subir al registro y descargar en cada servidor.

La solución profesional tiene tres partes:

1. **Compilar dentro de Docker** con una etapa `maven` (capítulo 3: multi-stage). Primero se copia solo `pom.xml` y se descargan las dependencias (`mvn dependency:go-offline`); así ese paso sale de la caché mientras `pom.xml` no cambie. El montaje de caché de `/root/.m2` (capítulo 12) guarda lo descargado entre construcciones.
2. **Extraer el JAR en capas** con `java -Djarmode=tools -jar app.jar extract --layers --launcher`. Spring Boot separa el contenido en cuatro carpetas: `dependencies` (librerías estables), `spring-boot-loader` (el arrancador), `snapshot-dependencies` (librerías en desarrollo) y `application` (tu código). Cada una se copia en su propia capa, **de la que menos cambia a la que más**.
3. **Ejecutar con solo el JRE** (`eclipse-temurin:25-jre-alpine`: sin compilador, más pequeño), con un usuario sin privilegios (capítulo 10) y un `HEALTHCHECK` contra `/actuator/health`.

`JarLauncher` es la clase de Spring Boot que arranca la aplicación desde las carpetas extraídas.

#### Ejemplos

```animacion
dk13-java
```

![Captura real: docker history de aurora/api-java muestra la capa de dependencias de 20 MB separada de la capa de la aplicación de pocos KB, y la API responde con el usuario aurora](./figures/m13-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `COPY pom.xml` antes que `src` | Las dependencias se descargan solo cuando cambia `pom.xml` | Cada cambio de código vuelve a descargar todo Maven |
| `extract --layers` | Separa las dependencias de tu código en capas distintas | Cada cambio sube y descarga 20 MB otra vez |
| `eclipse-temurin:25-jre-alpine` | Solo el entorno de ejecución, sin compilador | La imagen carga el JDK y Maven, cientos de MB de más |
| `USER aurora` | El proceso no corre como `root` | Una falla en la aplicación da `root` dentro del contenedor |

Más ejemplos, de a un escalón:

**Ejemplo 1 · El proyecto Spring Boot completo**

`imagenes/api-java/pom.xml`

```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
  <modelVersion>4.0.0</modelVersion>
  <parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>4.2.0</version>
  </parent>
  <groupId>co.aurora</groupId>
  <artifactId>aurora-api-java</artifactId>
  <version>1.0.0</version>
  <properties>
    <java.version>25</java.version>
  </properties>
  <dependencies>
    <!-- API REST con Spring MVC y Tomcat -->
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-webmvc</artifactId>
    </dependency>
    <!-- /actuator/health para el HEALTHCHECK -->
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-actuator</artifactId>
    </dependency>
  </dependencies>
  <build>
    <plugins>
      <plugin>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-maven-plugin</artifactId>
      </plugin>
    </plugins>
  </build>
</project>
```

`imagenes/api-java/src/main/java/co/aurora/api/AuroraApplication.java`

```java
package co.aurora.api;

import java.util.List;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@SpringBootApplication
@RestController
public class AuroraApplication {

    public static void main(String[] args) {
        SpringApplication.run(AuroraApplication.class, args);
    }

    // Un record se convierte a JSON con sus campos en este orden
    record Producto(int id, String nombre, int precio) {}

    // GET /productos: el catálogo de la Tienda Aurora
    @GetMapping("/productos")
    List<Producto> productos() {
        return List.of(new Producto(1, "Café de origen", 32000));
    }
}
```

`imagenes/api-java/.dockerignore`

```text
target
.idea
*.iml
```

**Ejemplo 2 · El Dockerfile por capas**

`imagenes/api-java/Dockerfile`

```dockerfile
# Etapa 1: compilar con Maven y el JDK 25
FROM maven:3.9-eclipse-temurin-25-alpine AS build
WORKDIR /src
# Solo pom.xml: las dependencias se descargan de nuevo únicamente si cambia
COPY pom.xml .
RUN --mount=type=cache,target=/root/.m2 mvn -q -B dependency:go-offline
COPY src ./src
# Empaqueta el JAR y lo separa en capas: dependencias, arrancador y aplicación
RUN --mount=type=cache,target=/root/.m2 mvn -q -B package -DskipTests \
 && java -Djarmode=tools -jar target/aurora-api-java-1.0.0.jar extract --layers --launcher --destination /capas

# Etapa 2: solo el JRE, sin compilador ni Maven
FROM eclipse-temurin:25-jre-alpine
WORKDIR /app
RUN addgroup -S aurora && adduser -S -G aurora aurora
# De lo que menos cambia a lo que más cambia: cada carpeta, una capa
COPY --from=build /capas/dependencies/ ./
COPY --from=build /capas/spring-boot-loader/ ./
COPY --from=build /capas/snapshot-dependencies/ ./
COPY --from=build /capas/application/ ./
USER aurora
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=30s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/actuator/health || exit 1
ENTRYPOINT ["java", "org.springframework.boot.loader.launch.JarLauncher"]
```

La primera construcción descarga Maven y las dependencias: tarda uno o dos minutos.

```bash
cd ~/labs/docker/aurora/imagenes/api-java
docker build -q -t aurora/api-java:1.0 . > /dev/null && echo "imagen lista"
docker history aurora/api-java:1.0 --no-trunc --format '{{.Size}}\t{{.CreatedBy}}' | grep 'COPY /capas' | sed 's/ # buildkit//'
```

```salida
imagen lista
81.9kB	COPY /capas/application/ ./
4.1kB	COPY /capas/snapshot-dependencies/ ./
721kB	COPY /capas/spring-boot-loader/ ./
22.2MB	COPY /capas/dependencies/ ./
```

Las dependencias ocupan una capa grande que casi nunca cambia; tu código (`application`) es una capa pequeña. Cuando cambias una línea, solo esa capa pequeña se reconstruye, se sube y se descarga.

**Ejemplo 3 · Correrla y comprobarla**

```bash
docker rm -f aurora-api-java > /dev/null 2>&1 || true
docker run -d --name aurora-api-java -p 8081:8080 aurora/api-java:1.0
until [ "$(docker inspect -f '{{.State.Health.Status}}' aurora-api-java)" = healthy ]; do sleep 2; done
curl -s localhost:8081/productos; echo
docker exec aurora-api-java id
docker logs aurora-api-java 2>&1 | grep -o 'Started AuroraApplication in [0-9.]* seconds'
```

```salida
ec41e2de15b11fc837e956c618d9dc6b47310071072de289ed48ee8634de833a
[{"id":1,"nombre":"Café de origen","precio":32000}]
uid=100(aurora) gid=101(aurora) groups=101(aurora)
Started AuroraApplication in 2.449 seconds
```

#### Comprueba que funciona

1. Ejecuta los ejemplos 2 y 3: la API responde en `localhost:8081/productos` y el contenedor queda `healthy`.
2. Cambia el precio en `AuroraApplication.java` a `33000`, reconstruye y compara `docker history` con la versión anterior: solo cambió la capa `application`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si la etapa final usa un nombre de JAR equivocado. Cambia `aurora-api-java-1.0.0.jar` por `aurora-api-1.0.0.jar` en el `Dockerfile` y construye. Falla en la etapa `build` con `Error: Unable to access jarfile target/aurora-api-1.0.0.jar`: el nombre sale de `artifactId` y `version` del `pom.xml`. Corrígelo.

**Si no ves eso:** si el contenedor se queda en `starting` y luego pasa a `unhealthy`, mira `docker logs aurora-api-java`: un error de arranque de Spring aparece ahí completo. Si `mvn` falla descargando, revisa tu conexión: la primera construcción baja unos 60 MB de Maven Central.

---

### Tema 2: Angular: compilar con Node y servir con Nginx sin privilegios · Experto · 40 min

#### Explicación

Una aplicación Angular, una vez compilada, son **archivos estáticos**: un `index.html`, archivos `.js` y `.css`. En producción no hace falta Node: basta un servidor web. La receta:

1. **Crear el proyecto** (si no tienes uno) con el CLI de Angular, ejecutado dentro de un contenedor de Node para no instalar nada en tu máquina.
2. **Etapa `build`** con `node:26-alpine`: `npm ci` (con montaje de caché) y `ng build`, que deja el resultado en `dist/tienda-web/browser`.
3. **Etapa final** con **`nginxinc/nginx-unprivileged`**: la imagen oficial de Nginx que corre como el usuario `nginx` en el puerto **8080** (capítulo 10).

Dos detalles de configuración que toda SPA (*single page application*) necesita:

- **`try_files $uri $uri/ /index.html`**: las rutas de Angular (`/carrito/3`) no existen como archivos. Sin esta línea, recargar la página en una ruta da **404**; con ella, Nginx entrega `index.html` y el router de Angular muestra la pantalla correcta.
- **Caché larga para `.js` y `.css`**: Angular les pone un *hash* en el nombre (`main-ABC123.js`), así que un archivo nunca cambia de contenido con el mismo nombre. El navegador puede guardarlos un año (`immutable`).

#### Ejemplos

```animacion
dk13-angular
```

![Captura real: la imagen aurora/web-angular responde index.html, la ruta /carrito/3 devuelve 200 gracias a try_files y los .js llevan Cache-Control immutable](./figures/m13-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ng build` en una etapa aparte | Node solo hace falta para compilar | La imagen final carga Node y `node_modules` (cientos de MB) |
| `try_files … /index.html` | Las rutas de Angular no son archivos | Recargar en `/carrito/3` da 404 |
| `nginx-unprivileged` | Nginx sin `root`, en el puerto 8080 | El servidor web corre como `root` |
| `.dockerignore` con `node_modules` | El contexto no viaja con miles de archivos | Construcciones lentas y `node_modules` de tu sistema dentro de la imagen |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Crear el proyecto Angular sin instalar Node**

`npx` descarga el CLI de Angular 22 dentro de un contenedor desechable y crea el proyecto en tu carpeta. Luego generamos `package-lock.json` (para `npm ci`) igual que en el capítulo 3.

```bash
mkdir -p ~/labs/docker/aurora/imagenes && cd ~/labs/docker/aurora/imagenes
docker run --rm -v "$PWD":/w -w /w -u "$(id -u):$(id -g)" -e HOME=/tmp node:26-alpine npx -y @angular/cli@22.3.1 new tienda-web --defaults --skip-git --skip-install --ssr=false > /dev/null 2>&1
cd tienda-web
docker run --rm -v "$PWD":/app -w /app -u "$(id -u):$(id -g)" -e HOME=/tmp node:26-alpine npm install --package-lock-only --no-audit --no-fund > /dev/null 2>&1
ls
```

```salida
README.md
angular.json
package-lock.json
package.json
public
src
tsconfig.app.json
tsconfig.json
tsconfig.spec.json
```

`-u "$(id -u):$(id -g)"` hace que los archivos creados sean tuyos y no de `root`.

**Ejemplo 2 · Configuración de Nginx y Dockerfile**

`imagenes/tienda-web/nginx.conf`

```nginx
server {
    listen 8080;
    root /usr/share/nginx/html;
    index index.html;

    # Rutas de Angular: si no es un archivo, entrega index.html
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Archivos con hash en el nombre: el navegador los guarda un año
    location ~* \.(js|css|woff2?)$ {
        add_header Cache-Control "public, max-age=31536000, immutable";
    }
}
```

`imagenes/tienda-web/.dockerignore`

```text
node_modules
dist
.angular
```

`imagenes/tienda-web/Dockerfile`

```dockerfile
# Etapa 1: compilar Angular con Node
FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY . .
RUN npx ng build

# Etapa 2: solo los archivos estáticos, servidos por Nginx sin root
FROM nginxinc/nginx-unprivileged:1.30-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/tienda-web/browser /usr/share/nginx/html
EXPOSE 8080
```

```bash
cd ~/labs/docker/aurora/imagenes/tienda-web
docker build -q -t aurora/web-angular:1.0 . > /dev/null && echo "imagen lista"
docker images aurora/web-angular:1.0 --format '{{.Repository}}:{{.Tag}}  {{.Size}}'
```

```salida
imagen lista
aurora/web-angular:1.0  90.5MB
```

**Ejemplo 3 · Probar las rutas y la caché**

```bash
docker rm -f aurora-web-angular > /dev/null 2>&1 || true
docker run -d --name aurora-web-angular -p 8083:8080 aurora/web-angular:1.0
sleep 2
curl -s localhost:8083/ | grep -o '<title>.*</title>'
curl -s -o /dev/null -w 'ruta /carrito/3 → %{http_code}\n' localhost:8083/carrito/3
curl -sI "localhost:8083/$(docker exec aurora-web-angular ls /usr/share/nginx/html | grep '^main')" | grep -i cache-control
docker exec aurora-web-angular id
```

```salida
76849b3266c2e5396cd601641b75c80b4da863776abfe7b457f7843d1a3bded1
<title>TiendaWeb</title>
ruta /carrito/3 → 200
Cache-Control: public, max-age=31536000, immutable
uid=101(nginx) gid=101(nginx) groups=101(nginx)
```

#### Comprueba que funciona

1. Abre `http://localhost:8083` en el navegador: ves la página de bienvenida de Angular.
2. Abre `http://localhost:8083/carrito/3` y recarga: no aparece un 404 de Nginx.
3. **Rompe y comprueba · 2 min:** predice qué pasa sin el `try_files`. Borra el bloque `location /` de `nginx.conf`, reconstruye y vuelve a correr el ejemplo 3: la ruta `/carrito/3` ahora responde `ruta /carrito/3 → 404`. Vuelve a ponerlo.

**Si no ves eso:** si `COPY --from=build /app/dist/tienda-web/browser` dice `not found`, tu proyecto tiene otro nombre: la carpeta es `dist/<nombre-del-proyecto>/browser` (míralo en `angular.json`, campo `outputPath`).

---

### Tema 3: Python y FastAPI: entorno virtual en dos etapas · Experto · 35 min

#### Explicación

Para Python, la forma limpia es instalar las dependencias en un **entorno virtual** (`venv`: una carpeta con su propio `python` y sus paquetes) en una etapa, y copiar **solo esa carpeta** a la imagen final. Así la imagen final no trae `pip`, cachés ni herramientas de compilación.

Detalles de producción:

- **`python:3.14-slim`** (Debian reducido) y no `alpine`: muchas librerías de Python publican paquetes ya compilados para Debian (*wheels* `manylinux`); en Alpine (`musl`) a veces hay que compilarlas y la construcción se vuelve lenta y frágil.
- **`requirements.txt` con versiones fijas** (`fastapi==0.168.1`): la misma construcción da el mismo resultado hoy y en seis meses.
- **`PYTHONUNBUFFERED=1`**: los `print` y registros salen de inmediato en `docker logs`, sin esperar a llenar un búfer.
- **`PYTHONDONTWRITEBYTECODE=1`**: Python no intenta escribir archivos `.pyc` (el usuario sin privilegios no puede escribir en `/app`).
- **Uvicorn** es el servidor que ejecuta la aplicación FastAPI; escucha en `0.0.0.0` para aceptar conexiones de fuera del contenedor.

#### Ejemplos

```animacion
dk13-python
```

![Captura real: aurora/catalogo-py queda healthy, responde /productos y corre como el usuario 10001](./figures/m13-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `venv` copiado entre etapas | La imagen final lleva solo los paquetes instalados | La imagen trae `pip` y la caché de descargas |
| `--host 0.0.0.0` | Uvicorn acepta conexiones desde fuera del contenedor | Con `127.0.0.1`, `curl` desde tu máquina recibe la conexión cerrada |
| `PYTHONUNBUFFERED=1` | Los registros salen al instante | `docker logs` aparece vacío o con retraso |
| `USER 10001` | La API no corre como `root` | Una falla da `root` dentro del contenedor |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La API**

`imagenes/catalogo-py/requirements.txt`

```text
fastapi==0.168.1
uvicorn==0.57.0
```

`imagenes/catalogo-py/main.py`

```python
from fastapi import FastAPI

app = FastAPI(title="Aurora · catálogo")


@app.get("/productos")
def productos():
    # El mismo catálogo que la API Java, servido desde Python
    return [{"id": 1, "nombre": "Café de origen", "precio": 32000}]


@app.get("/salud")
def salud():
    return {"estado": "ok"}
```

**Ejemplo 2 · El Dockerfile**

`imagenes/catalogo-py/Dockerfile`

```dockerfile
# Etapa 1: instalar las dependencias en un entorno virtual
FROM python:3.14-slim AS build
RUN python -m venv /venv
ENV PATH="/venv/bin:$PATH"
COPY requirements.txt .
RUN --mount=type=cache,target=/root/.cache/pip pip install -r requirements.txt

# Etapa 2: solo el entorno virtual y el código
FROM python:3.14-slim
ENV PATH="/venv/bin:$PATH" PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
COPY --from=build /venv /venv
WORKDIR /app
COPY main.py .
RUN useradd --system --uid 10001 aurora
USER 10001
EXPOSE 8000
# Sin curl en la imagen: el healthcheck usa el propio Python
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s \
  CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/salud')"]
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

```bash
cd ~/labs/docker/aurora/imagenes/catalogo-py
docker build -q -t aurora/catalogo-py:1.0 . > /dev/null && echo "imagen lista"
docker rm -f aurora-catalogo-py > /dev/null 2>&1 || true
docker run -d --name aurora-catalogo-py -p 8082:8000 aurora/catalogo-py:1.0
until [ "$(docker inspect -f '{{.State.Health.Status}}' aurora-catalogo-py)" = healthy ]; do sleep 2; done
curl -s localhost:8082/productos; echo
docker exec aurora-catalogo-py id
```

```salida
imagen lista
c90febe364633c7ccbaaa0789faa35afa934fe4bf22f784cbdbf4f16d44f0a0c
[{"id":1,"nombre":"Café de origen","precio":32000}]
uid=10001(aurora) gid=999(aurora) groups=999(aurora)
```

**Ejemplo 3 · Qué no llegó a la imagen final**

```bash
docker run --rm --user 0 aurora/catalogo-py:1.0 sh -c 'ls /root/.cache 2>&1; python -c "import fastapi; print(\"fastapi\", fastapi.__version__)"'
docker logs aurora-catalogo-py 2>&1 | grep -m 1 'Uvicorn running'
```

```salida
ls: cannot access '/root/.cache': No such file or directory
fastapi 0.168.1
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
```

La caché de `pip` quedó en el montaje de la etapa `build`; la imagen final tiene FastAPI instalado y nada más.

#### Comprueba que funciona

1. Abre `http://localhost:8082/docs`: FastAPI genera la documentación interactiva de la API.
2. Cambia el precio en `main.py`, reconstruye y mira cuánto tardó: la capa del `venv` sale de la caché porque `requirements.txt` no cambió.
3. **Rompe y comprueba · 2 min:** predice qué pasa si Uvicorn escucha solo en `127.0.0.1`. Cambia `"0.0.0.0"` por `"127.0.0.1"` en el `CMD`, reconstruye y corre el ejemplo 2. El contenedor queda `healthy` (el healthcheck corre dentro), pero `curl localhost:8082/productos` falla con `curl: (56) Recv failure: Connection reset by peer`. Vuelve a `0.0.0.0`.

**Si no ves eso:** si `pip install` tarda mucho y compila código C, estás usando una imagen `alpine`: cambia a `python:3.14-slim`.

---

### Tema 4: Las tres juntas con Compose y la JVM dentro de sus límites · Experto · 35 min

#### Explicación

Ya tienes tres imágenes de producción. Con **Compose** (capítulos 6 y 7) las levantas juntas, cada una con su `healthcheck` y con **límites de memoria** (`mem_limit`, capítulo 9).

La JVM merece atención especial. Desde Java 10, la JVM **lee los límites del contenedor** (`UseContainerSupport`, activado por defecto): si el contenedor tiene 512 MB, la JVM calcula su memoria con base en 512 MB y no en la RAM de toda la máquina. Pero por defecto el máximo de memoria para objetos (*heap*) es solo el **25 %** del límite: 128 MB de 512 MB. En un servidor que solo corre tu API, eso desperdicia memoria.

La opción **`-XX:MaxRAMPercentage=75`** sube el heap al 75 %, dejando el resto para la memoria fuera del heap (hilos, clases, búferes).

Se pasa por la variable **`JAVA_TOOL_OPTIONS`**, que toda JVM lee al arrancar, sin tocar el `ENTRYPOINT`.

#### Ejemplos

```animacion
dk13-compose
```

![Captura real: docker compose ps muestra api-java, catalogo-py y web healthy o en marcha, y la JVM con 512 MB pasa de 128 MB a 384 MB de heap con MaxRAMPercentage=75](./figures/m13-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `mem_limit` | Cada servicio tiene un techo de memoria | Una fuga de memoria se come la máquina entera |
| `JAVA_TOOL_OPTIONS=-XX:MaxRAMPercentage=75` | La JVM aprovecha el límite del contenedor | El heap queda en el 25 % y aparecen `OutOfMemoryError` con memoria libre |
| `healthcheck` en cada imagen | Compose sabe cuándo cada servicio está listo | `docker compose ps` dice `Up` aunque la aplicación no responda |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Cuánta memoria usa la JVM con un límite de 512 MB**

`-XX:+PrintFlagsFinal -version` imprime la configuración que la JVM calculó, sin arrancar la aplicación.

```bash
docker run --rm -m 512m --entrypoint java aurora/api-java:1.0 -XX:+PrintFlagsFinal -version 2>/dev/null | grep -E ' MaxHeapSize | UseContainerSupport '
docker run --rm -m 512m -e JAVA_TOOL_OPTIONS=-XX:MaxRAMPercentage=75 --entrypoint java aurora/api-java:1.0 -XX:+PrintFlagsFinal -version 2>/dev/null | grep -E ' MaxHeapSize '
```

```salida
   size_t MaxHeapSize                              = 134217728                                 {product} {ergonomic}
     bool UseContainerSupport                      = true                                      {product} {default}
   size_t MaxHeapSize                              = 402653184                                 {product} {ergonomic}
```

`134217728` bytes son 128 MB (25 % de 512 MB); con `MaxRAMPercentage=75`, `402653184` bytes son 384 MB.

**Ejemplo 2 · El archivo Compose**

`imagenes/compose.yaml`

```yaml
name: aurora-imagenes

services:
  api-java:
    image: aurora/api-java:1.0
    ports:
      - "8081:8080"
    mem_limit: 512m
    environment:
      # El heap usa el 75 % del límite del contenedor
      JAVA_TOOL_OPTIONS: "-XX:MaxRAMPercentage=75"

  catalogo-py:
    image: aurora/catalogo-py:1.0
    ports:
      - "8082:8000"
    mem_limit: 256m

  web:
    image: aurora/web-angular:1.0
    ports:
      - "8083:8080"
    mem_limit: 64m
```

Paramos los contenedores sueltos de los temas anteriores y levantamos los tres servicios esperando a que estén sanos (`--wait`).

```bash
docker rm -f aurora-api-java aurora-web-angular aurora-catalogo-py > /dev/null 2>&1 || true
cd ~/labs/docker/aurora/imagenes
docker compose up -d --wait > /dev/null 2>&1
docker compose ps --format '{{.Service}}\t{{.Status}}' | sed -E 's/Up [^(]*/Up /'
```

```salida
api-java	Up (healthy)
catalogo-py	Up (healthy)
web	Up 
```

`web` no tiene `HEALTHCHECK` en su imagen, así que solo dice `Up`; los otros dos esperan a estar `healthy`.

**Ejemplo 3 · La JVM en marcha dentro del límite**

```bash
curl -s localhost:8081/productos; echo
curl -s localhost:8082/productos; echo
docker compose exec api-java sh -c 'echo $JAVA_TOOL_OPTIONS'
docker stats --no-stream --format '{{.Name}}\t{{.MemUsage}}' aurora-imagenes-api-java-1 | sed -E 's/^([^\t]*)\t[0-9.]+[A-Za-z]+ \//\1\t… \//'
docker compose down > /dev/null 2>&1
```

```salida
[{"id":1,"nombre":"Café de origen","precio":32000}]
[{"id":1,"nombre":"Café de origen","precio":32000}]
-XX:MaxRAMPercentage=75
aurora-imagenes-api-java-1	… / 512MiB
```

Las dos API devuelven el mismo catálogo, cada una en su lenguaje. `docker stats` muestra el techo de 512 MiB del servicio Java.

#### Comprueba que funciona

1. Levanta los tres servicios y abre `localhost:8081/productos`, `localhost:8082/docs` y `localhost:8083`.
2. Compara el tamaño de las tres imágenes con `docker images 'aurora/*'` y explica por qué la de Angular es la más pequeña.
3. **Rompe y comprueba · 2 min:** predice qué pasa si le das a la JVM muy poca memoria. Cambia `mem_limit` de `api-java` a `64m` y ejecuta `docker compose up -d --wait`. El servicio no llega a `healthy`: Compose responde `container aurora-imagenes-api-java-1 exited (137)`. El código `137` significa que el núcleo mató el proceso por pasar el límite de memoria (capítulo 9). Vuelve a `512m`.

**Si no ves eso:** si `docker compose up --wait` se queda esperando, mira `docker compose logs <servicio>`: el primer arranque de Spring Boot puede tardar más de 30 segundos en máquinas lentas; sube `--start-period` en el `HEALTHCHECK`.

**Para ir más allá:** [Spring Boot y contenedores](https://docs.spring.io/spring-boot/reference/packaging/container-images/dockerfiles.html) · [Angular: despliegue](https://angular.dev/tools/cli/deployment) · [FastAPI en contenedores](https://fastapi.tiangolo.com/deployment/docker/) · [nginx-unprivileged](https://hub.docker.com/r/nginxinc/nginx-unprivileged)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: dk13-jre
pregunta: Para una imagen de producción de una app Java, en la etapa final conviene usar...
opciones:
- La imagen con el JDK completo y Maven
- [x] Una base mínima (solo el runtime/JRE) con el JAR ya construido
- El sistema operativo completo
- Nada, se copia el código fuente
pista: El build pesado queda en otra etapa (multi-stage).
paso: El JDK y las herramientas de build no hacen falta para ejecutar.
paso: La imagen final lleva solo el runtime y el artefacto, más pequeña y segura.
```

```practica
id: dk13-angular
pregunta: Una app Angular ya construida se sirve en producción típicamente con...
opciones:
- Node ejecutando ng serve
- [x] Un servidor estático como Nginx sirviendo los archivos de dist/
- Una base de datos
- El JDK
pista: Angular compila a archivos estáticos.
paso: ng serve es para desarrollo, no producción.
paso: En producción Nginx sirve los estáticos de dist/.
```
