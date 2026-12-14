# Guía de operación de FaroLab en Orange Pi

Este es el manual para consultar, actualizar, cambiar parámetros y recuperar **la pila de FaroLab** en la Orange Pi. Usa marcadores como `IP_ORANGE_PI` en vez de guardar direcciones privadas. No pongas contraseñas, tokens, claves SSH ni datos de otros servicios en este repositorio público.

> **Alcance:** FaroLab y su despliegue. La placa también hospeda otros servicios independientes. Los comandos de esta guía se limitan al proyecto Compose `infra`; no uses comandos globales para detener, borrar o limpiar Docker.

Para regenerar el PDF consolidado desde la raíz del repositorio: `python3 -m pip install -r docs/pdf-requirements.txt` y `python3 docs/build_orangepi_pdf.py`.

El emulador Floci y los demás servicios de la placa se administran por separado. Esta guía no describe sus datos privados; mantener los comandos limitados a `infra` evita detenerlos accidentalmente.

## 1. Estado verificado de la instalación

Revisión de la placa: **11 de diciembre de 2026**. Estos datos describen el estado observado ese día; el uso de disco, memoria, versiones e imágenes puede cambiar.

| Elemento | Estado observado |
|---|---|
| Placa | Orange Pi 5 Plus, SoC RK3588 |
| Sistema | Kali GNU/Linux Rolling 2026.4, arquitectura ARM64 (`aarch64`) |
| Docker | Engine 28.5.2; Compose 2.40.3 |
| Recursos | 15 GiB de RAM, disco de 230 GB y 6 GiB de swap |
| CD | Runner propio de GitHub Actions activo como servicio `systemd`, con etiqueta `orangepi` |
| FaroLab | Seis contenedores en el proyecto Compose `infra` |
| Configuración sensible | `$HOME/.config/farolab/.env`, fuera del repositorio y con permisos `600` |

La instalación actual **no tiene un usuario `deploy`**. El runner usa la cuenta con la que fue instalado. El script [bootstrap-orangepi.sh](scripts/bootstrap-orangepi.sh) crea un usuario `deploy` para una instalación nueva; no lo ejecutes sobre esta placa como rutina.

El despliegue de Actions se ejecuta desde su propio checkout de trabajo. `/opt/farolab` es un checkout adicional para administración y diagnóstico. No edites directamente el checkout temporal del runner: los cambios deben hacerse en el repositorio y desplegarse desde GitHub Actions.

## 2. Qué servicios forman FaroLab

```text
Navegador en la red local
        |
        | http://IP_ORANGE_PI:8888
        v
  Caddy :80  --->  web/Nginx :8080
        |
        +---- métricas internas :2020 ---> Prometheus

Grafana: http://IP_ORANGE_PI:3001
Prometheus: 127.0.0.1:9090 en la placa; acceso remoto por túnel SSH
```

| Servicio Compose | Contenedor | Acceso/puerto | Función |
|---|---|---|---|
| `web` | `farolab-web` | `8080` solo dentro de Docker | Sirve la aplicación Angular/Nginx y `/healthz`. |
| `caddy` | `farolab-proxy` | `8888` de la placa hacia `80` del contenedor | Proxy web, compresión, cabeceras y logs JSON. |
| `grafana` | `farolab-grafana` | `3001` de la placa hacia `3000` del contenedor | Panel de observabilidad. Requiere inicio de sesión. |
| `prometheus` | `farolab-prometheus` | `127.0.0.1:9090` | Recoge métricas cada 15 segundos; retención de 7 días. |
| `node-exporter` | `farolab-node-exporter` | `9100` con red del host | Métricas del hardware y sistema operativo. |
| `cadvisor` | `farolab-cadvisor` | `8080` solo dentro de Docker | Métricas de los contenedores. |

Caddy reenvía las peticiones a `web:8080` por la red Docker. Nginx entrega la SPA y responde `ok` en `/healthz`. Prometheus consulta a `node-exporter`, cAdvisor y Caddy; Grafana consulta a Prometheus.

### Puertos y exposición

- La web y Grafana se publican en las interfaces de red de la placa: `8888` y `3001`.
- Prometheus está enlazado únicamente a `127.0.0.1:9090`; no abras ese puerto al resto de la red. Usa el túnel SSH indicado abajo.
- Caddy escucha en el puerto `80` **dentro del contenedor**; Compose publica el puerto `8888` del host. El `443` del contenedor no está publicado. La configuración actual es HTTP local, no HTTPS.
- No configures reenvío de puertos del router a Internet sin revisar dominio, TLS, firewall y los otros servicios de la placa.
- Docker puede crear reglas de red que no pasan por UFW. Antes de cambiar puertos o firewall, comprueba el estado real con `sudo ufw status numbered`.

## 3. Despliegue automático

El archivo de referencia es [.github/workflows/cd-orangepi.yml](../.github/workflows/cd-orangepi.yml).

1. El despliegue arranca solo cuando el workflow **CI** de `main` termina en verde (pruebas unitarias, E2E, backend y móvil). Si el CI falla, no se despliega nada.
2. GitHub Actions instala Node.js, valida el contenido, ejecuta las pruebas y compila la imagen para `linux/arm64` y `linux/amd64`.
3. La imagen se publica en GitHub Container Registry (GHCR) con una etiqueta ligada al commit y también con `latest`. La placa conserva las 3 últimas versiones de la web para poder volver atrás y borra las más viejas.
4. El runner de la Orange Pi descarga la imagen, actualiza el proyecto Compose `infra`, sincroniza la contraseña configurada de Grafana y consulta `/healthz`.
5. Si la prueba de salud falla, el workflow guarda los últimos logs y marca el despliegue como fallido.

La placa inicia la conexión saliente a GitHub; no hace falta abrir un puerto entrante en el router para el runner. También puedes iniciar el workflow desde **GitHub → Actions → CD Orange Pi → Run workflow**, seleccionando `main`.

Para comprobar el runner sin conocer de memoria el nombre del servicio:

```bash
systemctl list-units --type=service --all 'actions.runner*'
sudo systemctl status NOMBRE_DEL_SERVICIO
sudo systemctl restart NOMBRE_DEL_SERVICIO
```

El servicio `systemd` conserva un nombre histórico, aunque el repositorio y el runner sigan funcionando. No lo renombres ni vuelvas a registrar el runner solo por ese nombre.

## 4. Conectarse y revisar el estado

Desde un equipo de la misma red:

```bash
ssh kali@IP_ORANGE_PI
```

Si no sabes la IP, en la placa ejecuta `hostname -I` o consúltala en el router. No copies una IP privada real a este documento público.

En la placa, los siguientes comandos consultan el proyecto FaroLab de forma explícita:

```bash
COMPOSE_FILE=/opt/farolab/infra/docker-compose.yml
ENV_FILE="$HOME/.config/farolab/.env"

# Estado de los seis servicios y sus healthchecks
docker compose --project-name infra --env-file "$ENV_FILE" -f "$COMPOSE_FILE" ps

# Respuesta del proxy y de la aplicación
curl -i http://127.0.0.1:8888/healthz

# Logs recientes; reemplaza "web" por caddy, grafana o prometheus
docker compose --project-name infra --env-file "$ENV_FILE" -f "$COMPOSE_FILE" logs --tail=100 web

# Uso de recursos solo de los contenedores FaroLab
docker stats --no-stream farolab-web farolab-proxy farolab-grafana farolab-prometheus farolab-node-exporter farolab-cadvisor

# Estado de disco, memoria e imágenes/volúmenes Docker
df -h /
free -h
docker system df
```

En algunas operaciones basta con `docker compose ps` o `logs`; mantener `--project-name infra` y `-f "$COMPOSE_FILE"` evita actuar sobre otro stack.

Desde el navegador:

- Web: `http://IP_ORANGE_PI:8888/`
- Grafana: `http://IP_ORANGE_PI:3001/`

Para Prometheus, abre el túnel en tu computador y déjalo ejecutándose:

```bash
ssh -L 9090:127.0.0.1:9090 kali@IP_ORANGE_PI
```

Luego abre `http://localhost:9090/`. Cierra el túnel con `Ctrl+C` cuando termines.

## 5. Dónde cambiar cada parámetro

| Quieres cambiar... | Archivo o lugar | Qué tener en cuenta |
|---|---|---|
| Aplicación, cursos o recursos estáticos | `web/src/` o `web/public/` | Las pruebas y la imagen se construyen en GitHub; la placa descarga la imagen. |
| Puerto de la web | `infra/docker-compose.yml` | Cambiar el puerto del host también exige actualizar el healthcheck del workflow, la documentación y, si aplica, el firewall. |
| Puerto de Grafana | `infra/docker-compose.yml` | El lado izquierdo de `3001:3000` es el puerto del host. Mantén Grafana autenticado. |
| Recursos de memoria por contenedor | `infra/docker-compose.yml` | Límites actuales: web 256M, Caddy 128M, node-exporter 96M, cAdvisor 192M, Prometheus 256M y Grafana 256M. |
| Proxy, rutas, compresión y cabeceras | `infra/caddy/Caddyfile` | La configuración actual sirve HTTP en `:80` dentro del contenedor. Activar HTTPS requiere revisar también los puertos Compose y la red. |
| Intervalo de métricas y destinos | `infra/prometheus/prometheus.yml` | El intervalo actual es `15s`. |
| Umbrales de alertas | `infra/prometheus/reglas.yml` | Actual: temperatura >80 °C por 5 min o >90 °C por 1 min; disco >85 % por 10 min; memoria disponible <10 % por 10 min; errores 5xx >5 % por 5 min; objetivos caídos por 2 min. |
| Dashboard y aprovisionamiento de Grafana | `infra/grafana/` | Los archivos se montan en modo de solo lectura dentro del contenedor. |
| Usuario o contraseña de Grafana | `$HOME/.config/farolab/.env` en la cuenta del runner | Nunca lo guardes en Git ni compartas su contenido. El archivo debe conservar permisos `600`. |
| Carpeta externa de libros | Variable `LIBROS_DIR` del entorno | El volumen se monta en solo lectura. Comprueba que la carpeta exista y sea la correcta antes de cambiarla. |
| Retención de Prometheus | `infra/docker-compose.yml` | El valor actual es `7d`; más retención consume más disco. |

### Ejemplo seguro: cambiar una contraseña de Grafana

1. Conéctate por SSH con la cuenta del runner y edita el archivo localmente:

   ```bash
   nano "$HOME/.config/farolab/.env"
   chmod 600 "$HOME/.config/farolab/.env"
   ```

2. Cambia `GRAFANA_ADMIN_PASSWORD` dentro del editor. No uses `cat`, no pegues la clave en el chat y no la añadas a un commit.
3. En GitHub inicia manualmente **CD Orange Pi** sobre `main`. El workflow aplica el valor al Grafana persistente.
4. Prueba el acceso en `http://IP_ORANGE_PI:3001/`.

El archivo `.env.example` es solo una plantilla pública; no lo uses para guardar el secreto real. Si falta el `.env` del runner, el workflow crea uno con una clave aleatoria y permisos restrictivos.

### Después de editar archivos del repositorio

1. Cambia los archivos en tu checkout de FaroLab, no en el workspace del runner.
2. Revisa `git diff` y ejecuta las pruebas apropiadas para el cambio.
3. Publica el cambio en `main` (o crea un PR si esa rama está protegida). Ejemplo:

   ```bash
   git status --short
   git diff --check
   git add RUTA_DEL_ARCHIVO
   git commit -m "Ajusta configuración de FaroLab"
   git push origin main
   ```

4. Los cambios de configuración en `infra/` activan el CD; los documentos Markdown no necesitan redeplegar.
5. En GitHub Actions espera a que **imagen** y **desplegar** terminen en verde.
6. Comprueba desde la placa `curl -i http://127.0.0.1:8888/healthz` y el estado de Compose.

No uses `docker compose up -d --build` en la Orange Pi para actualizaciones normales: el workflow construye en GitHub y publica la imagen correcta para ARM64.

Para comprobar la plataforma después de un reinicio eléctrico o del sistema:

```bash
systemctl is-active docker
docker compose --project-name infra --env-file "$HOME/.config/farolab/.env" \
  -f /opt/farolab/infra/docker-compose.yml ps
systemctl list-units --type=service --all 'actions.runner*'
```

Si la IP de la placa cambia, actualiza la reserva DHCP del router o vuelve a consultar `hostname -I`; no guardes la IP en este repositorio.

## 6. Reiniciar, detener y recuperar

Reiniciar un servicio FaroLab sin borrar datos:

```bash
docker compose --project-name infra --env-file "$HOME/.config/farolab/.env" \
  -f /opt/farolab/infra/docker-compose.yml restart caddy
```

Sustituye `caddy` por `web`, `grafana` o `prometheus` si corresponde.

Para una parada planificada, limita la acción al proyecto y conserva sus contenedores y volúmenes:

```bash
docker compose --project-name infra --env-file "$HOME/.config/farolab/.env" \
  -f /opt/farolab/infra/docker-compose.yml stop
```

Para volver a iniciarlo:

```bash
docker compose --project-name infra --env-file "$HOME/.config/farolab/.env" \
  -f /opt/farolab/infra/docker-compose.yml start
```

Evita `docker compose down -v`, `docker volume prune`, `docker system prune -a` y comandos sin `--project-name infra`: la placa comparte Docker con otros servicios y los volúmenes contienen datos persistentes.

### Si un despliegue rompe la web

1. En GitHub Actions abre el intento fallido de **CD Orange Pi** y lee el error del paso de healthcheck.
2. En la placa revisa `docker compose ... ps` y los logs de `web` y `caddy`.
3. Comprueba `curl -i http://127.0.0.1:8888/healthz`.
4. Si el problema viene del último commit, revierte ese commit en Git:

   ```bash
   git revert SHA_DEL_COMMIT
   git push origin main
   ```

   El nuevo commit vuelve a desplegar la versión anterior. No uses `git reset --hard` ni force-push para recuperar producción.

### Problemas frecuentes

| Síntoma | Revisión segura |
|---|---|
| Web no carga o devuelve 502 | `docker compose ... ps`; luego `logs --tail=100 caddy` y `logs --tail=100 web`. |
| `healthz` no devuelve `ok` | Comprueba primero `web`; después Caddy. El workflow también valida esta ruta. |
| Grafana no abre | Comprueba el contenedor `grafana`, el puerto host `3001` y que el `.env` exista con permisos `600`. No muestres la contraseña para diagnosticar. |
| Prometheus no tiene datos | Comprueba el contenedor Prometheus y sus targets en `http://localhost:9090/targets` mediante el túnel SSH. |
| El runner aparece offline | Localiza el servicio con `systemctl list-units --type=service --all 'actions.runner*'`; revisa su estado y reinícialo si está detenido. |
| Disco casi lleno | Revisa `df -h /` y `docker system df`. No borres volúmenes ni uses limpiezas globales. |
| Los libros devuelven 404 | Confirma que el directorio indicado por `LIBROS_DIR` existe y contiene PDFs; el montaje es de solo lectura. |
| Un puerto no está disponible | Revisa `docker ps` y `ss -lntp`. No abras puertos del router como solución rápida. |

No hay un respaldo automatizado de los volúmenes confirmado en este manual. Los datos persistentes incluyen `infra_grafana_data`, `infra_prometheus_data`, `infra_caddy_data` e `infra_caddy_config`. También existe `infra_caddy_logs`, que no aparece en el Compose actual y podría ser heredado. No elimines ninguno sin identificarlo y verificar un respaldo recuperable.

## 7. Seguridad y límites de esta guía

- La Orange Pi comparte el daemon Docker con otros proyectos. Limita cada comando al Compose `infra`; no detengas ni limpies Docker de forma global.
- El nombre del proyecto Compose es `infra`. Se conserva para reutilizar la red y los volúmenes existentes; usa siempre `--project-name infra`.
- La instancia actual de Caddy no publica HTTPS. Los puertos `8888` y `3001` son para la red local; no los reenvíes al exterior sin un diseño de TLS y firewall.
- Prometheus, las métricas de Caddy y cAdvisor no deben publicarse en la LAN/Internet.
- El runner tiene acceso al daemon Docker; un workflow con permisos en ese runner puede afectar la placa. Protege `main` y ejecuta solo workflows confiables.
- El script de aprovisionamiento cambia paquetes, firewall y usuarios. En una placa nueva, revísalo antes de usarlo. En la placa actual, no lo ejecutes para “actualizar” FaroLab.
- Para reconstruir la instalación en otra placa, sigue el script de [bootstrap](scripts/bootstrap-orangepi.sh), crea un runner nuevo desde la configuración de GitHub y guarda los tokens solo durante el registro. Nunca los copies a este manual.

## Glosario

- **Compose project (`infra`):** grupo de contenedores/red/volúmenes que se opera junto.
- **Runner propio:** servicio de GitHub Actions instalado en la placa; recibe trabajos desde GitHub mediante conexión saliente.
- **GHCR:** registro de imágenes de GitHub. La placa descarga de allí la aplicación ya construida.
- **Volumen:** almacenamiento persistente administrado por Docker. Detener o recrear un contenedor no equivale a hacer una copia de seguridad.
- **Healthcheck:** prueba automática que confirma que la aplicación responde; aquí se usa `/healthz`.
