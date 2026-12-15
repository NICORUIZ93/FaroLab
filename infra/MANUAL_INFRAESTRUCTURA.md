# Manual Maestro de Infraestructura — FaroLab (Orange Pi + Kali Linux)

Este manual explica **qué hace cada pieza**, **por qué está diseñada así** y **dónde cambiar parámetros**. Para instrucciones paso a paso de acceso, despliegue, reinicio, recuperación y diagnóstico, consulta la [guía operativa de la Orange Pi](GUIA_ORANGE_PI_KALI.md).

La guía describe la instalación real verificada el 11 de diciembre de 2026. El repositorio es público: usa marcadores para IP y no añadas secretos ni detalles privados de otros servicios.

---

## 1. Mapa completo de archivos (qué es cada uno y para qué sirve)

| Archivo | Qué es | Para qué sirve |
|---|---|---|
| [web/Dockerfile](../web/Dockerfile) | Receta de imagen Docker *multi-stage* | Compila Angular 21 en Node 22 (etapa 1) y copia solo el resultado estático a Nginx Alpine sin root (etapa 2). |
| [web/.dockerignore](../web/.dockerignore) | Lista de exclusión de Docker | Evita copiar `node_modules`, `dist` o `.git` al contexto de build (ahorra cientos de MB y acelera el build en ARM64). |
| [web/nginx/default.conf](../web/nginx/default.conf) y [cabeceras-seguridad.conf](../web/nginx/cabeceras-seguridad.conf) | Configuración del servidor web interno (va DENTRO de la imagen) | Sirve la SPA en el puerto `8080`, activa `gzip`, define caché, cabeceras de seguridad en cada ruta y expone `/healthz`. Al ir en la imagen, funciona igual en Docker Compose y en Kubernetes. |
| [infra/caddy/Caddyfile](caddy/Caddyfile) | Configuración del *reverse proxy* | Sirve HTTP en `:80` dentro del contenedor, comprime (`zstd`/`gzip`), emite logs JSON, reenvía a `web:8080` y publica métricas internas en `:2020`. El API de administración `:2019` no se publica. |
| [infra/docker-compose.yml](docker-compose.yml) | Orquestador de los 6 contenedores | Define los servicios, la red Compose `farolab-net` (Docker la crea como `infra_farolab-net`), volúmenes persistentes, *healthchecks* y límites de RAM. El proyecto Compose se llama `infra`; conservarlo evita crear otros volúmenes. |
| [infra/prometheus/prometheus.yml](prometheus/prometheus.yml) | Configuración de recolección de métricas | Indica a Prometheus qué objetivos *scrapear* cada 15 segundos (`node-exporter`, `cadvisor`, `caddy`). |
| [infra/prometheus/reglas.yml](prometheus/reglas.yml) | Alertas | Temperatura alta, disco casi lleno, memoria baja, objetivos caídos y errores 5xx. |
| [infra/grafana/provisioning/](grafana/provisioning/) y [infra/grafana/dashboards/orangepi.json](grafana/dashboards/orangepi.json) | Aprovisionamiento automático de Grafana | Conecta Grafana con Prometheus y carga el tablero «Orange Pi · FaroLab» (temperatura, CPU, RAM, disco, red, contenedores y tráfico de la página). |
| [infra/.env.example](.env.example) | Plantilla de variables (sin claves) | Muestra qué variables existen. El `.env` real está fuera del repositorio, en `~/.config/farolab/.env` de la cuenta del runner, con permisos `600`; el CD lo crea con una contraseña aleatoria si falta. |
| [infra/scripts/bootstrap-orangepi.sh](scripts/bootstrap-orangepi.sh) | Aprovisionamiento para una placa nueva | Instala Docker, crea un usuario `deploy`, configura UFW y activa Fail2Ban. No es el procedimiento de actualización de la placa actual y no se debe volver a ejecutar allí como rutina. |
| [.github/workflows/cd-orangepi.yml](../.github/workflows/cd-orangepi.yml) | Pipeline de despliegue continuo (CD) | Cuando el CI de `main` termina en verde: GitHub valida, prueba y compila la imagen (arm64 + amd64) y la publica en GHCR; después la Orange Pi solo la descarga, reinicia la pila y verifica `/healthz`. |
| [infra/GUIA_ORANGE_PI_KALI.md](GUIA_ORANGE_PI_KALI.md) | Runbook operativo | Acceso, puertos, comandos seguros, variables, cambios, recuperación y límites de seguridad. |

---

## 2. Cómo viajan el tráfico y las métricas

### A. Flujo de una petición web (usuario → página)
1. El usuario en la LAN abre `http://IP_ORANGE_PI:8888/curso/electronica-i/6`.
2. **Firewall:** ojo, los puertos que publica Docker (`8888`, `3001`) no pasan por `ufw`; Docker crea sus propias reglas. `ufw` protege los servicios instalados directamente en la placa. Por eso Prometheus se publica solo en `127.0.0.1`.
3. **Caddy (`farolab-proxy`, puerto 8888 → 80 interno)** recibe la petición, registra el acceso en JSON y hace `reverse_proxy web:8080` por la red Docker del proyecto `infra_farolab-net`.
4. **Nginx (`farolab-web`, puerto 8080)** busca el archivo en `/usr/share/nginx/html`. Como `/curso/electronica-i/6` es una ruta de Angular (no un archivo físico), `try_files $uri $uri/ /index.html` devuelve `index.html`, y Angular carga luego el Markdown y los SVGs desde `/content/...`.

### B. Flujo de observabilidad (hardware/contenedores → dashboards)
1. **`node-exporter`** (con la red del host, para ver las interfaces reales) lee `/proc` y `/sys` del host para medir CPU, RAM, red, disco y temperatura de la Orange Pi.
2. **`cadvisor`** inspecciona `/var/lib/docker` para medir CPU y RAM de cada contenedor por separado.
3. **`caddy:2020`** (puerto interno) expone contadores HTTP (peticiones, códigos de estado, latencias).
4. **Prometheus (`127.0.0.1:9090`, solo local)** consulta a los tres cada `15s`, evalúa las alertas de `reglas.yml` y guarda la serie temporal en el volumen `prometheus_data` (retención máxima `7d`).
5. **Grafana (`:3001` en la LAN)** consulta a Prometheus y muestra el tablero aprovisionado.

---

## 3. Por qué se diseñó así (decisiones de arquitectura)

- **Build *multi-stage* en `web/Dockerfile`:** Compilar Angular requiere Node.js (~400+ MB), pero servir archivos estáticos solo necesita Nginx Alpine (~45 MB). Separarlos reduce espacio en la microSD/eMMC y elimina herramientas de compilación de producción (menor superficie de ataque).
- **Usuario no-root dentro del servidor web:** Nginx sirve la aplicación con un usuario sin privilegios dentro del contenedor. El runner del host tiene acceso al daemon Docker; ese permiso equivale en la práctica a privilegios administrativos y debe tratarse como tal.
- **Caddy delante de Nginx:** Nginx sirve los archivos estáticos; Caddy añade logs JSON, compresión y métricas Prometheus. TLS no está configurado en la instalación actual; un dominio requiere cambios coordinados en DNS, Compose y firewall.
- **Límites de RAM (`deploy.resources.limits.memory`) y retención `7d`:** Reducen el riesgo de que la pila consuma toda la memoria o el almacenamiento. Los valores actuales están en `infra/docker-compose.yml`.
- **Compilar en GitHub, desplegar en la placa:** GitHub compila y publica la imagen en GHCR. La Orange Pi solo descarga la imagen: no compila ni instala dependencias localmente.
- **Self-Hosted Runner en ARM64:** la placa escucha a GitHub por salida HTTPS (sin abrir puertos en tu router) y aplica el despliegue localmente.

---

## 4. Dónde y cómo hacer cambios (recetario práctico)

### Caso 1 · Actualizar cursos, textos, estilos o código Angular
- **Dónde:** `web/public/content/` (cursos y SVGs) o `web/src/` (componentes Angular).
- **Cómo:** Edita y valida localmente (`npm run validate:content && npm test -- --watch=false`); al integrar el cambio en `main`, se inicia el despliegue.
- **Qué pasa:** cuando el CI de `main` termina en verde, el workflow `.github/workflows/cd-orangepi.yml` publica la imagen, actualiza `farolab-web` en la Orange Pi y valida `/healthz` automáticamente.

### Caso 2 · Dominio y HTTPS

La configuración actual es HTTP local: Compose publica `8888:80` y no publica `443`. No basta con cambiar `:80` por un dominio. Hay que revisar DNS, disponibilidad de los puertos del host, Caddy, Compose, firewall y router; además, los puertos publicados por Docker pueden quedar expuestos fuera de UFW. Sigue la [guía operativa](GUIA_ORANGE_PI_KALI.md) y no reenvíes puertos del router sin revisar primero la seguridad y cualquier costo del dominio.

### Caso 3 · Cambiar tiempos de caché o cabeceras HTTP
- **Dónde:** `web/nginx/default.conf` (y `web/nginx/cabeceras-seguridad.conf` para las cabeceras, que se incluyen en cada `location`)
- **Por qué:** Si actualizas archivos Markdown/SVG con mucha frecuencia y no quieres esperar 10 minutos de caché en el navegador, cambia `expires 10m;` en `location /content/` por `expires 1m;` o `no-cache`.
- **Aplicar:** Estos archivos se incorporan a la imagen. Integra el cambio en `main` y deja que el workflow reconstruya y despliegue `web`; reiniciar el contenedor existente no incorpora la nueva configuración.

### Caso 4 · Ajustar memoria o retención

- **Dónde:** `infra/docker-compose.yml`, en `deploy.resources.limits.memory` y en el argumento `--storage.tsdb.retention.time`.
- **Aplicar:** prueba el cambio y deja que el workflow de CD lo despliegue desde `main`. No compiles la aplicación en la Orange Pi ni uses `--remove-orphans` para un cambio rutinario.

### Caso 5 · Cambiar la contraseña de Grafana

Edita `GRAFANA_ADMIN_PASSWORD` en `~/.config/farolab/.env`, en la cuenta que ejecuta el runner. El archivo debe permanecer fuera del repositorio y con permisos `600`. Después, inicia **CD Orange Pi** manualmente en GitHub: el workflow actualiza la contraseña dentro de Grafana. No imprimas el `.env` en una terminal compartida ni lo incluyas en un commit.

### Caso 6 · Agregar un nuevo servicio (ej. API Node/FastAPI o base de datos PostgreSQL)
1. **En `infra/docker-compose.yml`:** Agrega el nuevo servicio conectado a la red `farolab-net`. Si usa base de datos, define persistencia y límites de recursos antes de desplegar.
2. **En `infra/caddy/Caddyfile`:** Enruta `/api/*` al nuevo servicio antes del `reverse_proxy web:8080`:
   ```caddyfile
   handle /api/* {
       reverse_proxy api:3001
   }
   ```
3. **En `infra/prometheus/prometheus.yml`:** Agrega el *job* de métricas del nuevo servicio si expone `/metrics`.
4. **Aplicar:** ejecuta pruebas y despliega desde GitHub Actions. Un servicio nuevo puede afectar memoria, almacenamiento y puertos de los otros proyectos de la placa.

### Caso 7 · Cambiar qué hace el pipeline CI/CD
- **Dónde:** `.github/workflows/cd-orangepi.yml` (despliegue en placa) y `.github/workflows/ci.yml` (pruebas en la nube de GitHub).
- **Ejemplo:** Si quieres que el despliegue también envíe una notificación al terminar, añade un *step* después de `Prueba de humo (Caddy → Nginx)`. Evita ejecutar pruebas pesadas en la placa: el build y las pruebas actuales corren en GitHub.

### Caso 8 · Copia en AWS para verla fuera de casa (S3 + CloudFront)

El job `aws` de `cd-orangepi.yml` corre en GitHub (no en la placa), en paralelo al despliegue de la Orange Pi. Saca los archivos estáticos de **la misma imagen** que se desplegó en la placa, los sube a S3 con la misma caché que Nginx, refresca CloudFront y prueba que `/healthz` responda y que `/` pida contraseña.

- **Dirección:** `https://d4jurya40mi1o.cloudfront.net` (usuario `nicolas`; la contraseña no está en el repositorio).
- **Recursos (us-east-1):** bucket privado `farolab-web-435472314540` (solo CloudFront lo lee, con OAC), distribución `ELD9E461QZSII`, función CloudFront `farolab-acceso` (usuario y contraseña, rutas de Angular a `index.html`, `/libros/` responde 404 porque los libros solo se ven en casa) y rol `farolab-github-deploy` (OIDC: solo este repositorio desde `main` puede asumirlo; no hay claves guardadas en GitHub).
- **Costo:** prácticamente $0 al mes (nivel gratis de CloudFront); lo cubre el crédito de AWS. El presupuesto `alerta-1-usd-mes` manda un correo si el gasto real pasa de US$1 en un mes.
- **Cambiar la contraseña:** en la consola de CloudFront → Funciones → `farolab-acceso`, reemplaza el texto después de `Basic ` por el resultado de `printf 'nicolas:NUEVA' | base64`, guarda y publica la función.
- **Si la placa está apagada:** la copia de AWS sigue funcionando y se actualiza igual en cada push a `main`.

---

## 5. Operación diaria y solución de fallos (Runbook)

### Operación diaria

Usa la [guía operativa](GUIA_ORANGE_PI_KALI.md) para los comandos de estado, logs, healthcheck, runner, cambios de parámetros y recuperación. Incluye comandos que fijan el proyecto Compose `infra` para no detener ni limpiar los otros stacks del host.
