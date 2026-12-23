# Módulo 6: Redes desde la terminal: puertos, DNS, HTTP con curl y diagnóstico

**Vienes de:** [Módulo 5: Gestión de paquetes, discos, montaje y archivos comprimidos (tar)](/curso/linux/5).

**Sigues con:** [Módulo 7: SSH profesional: llaves Ed25519, ~/.ssh/config, SCP/rsync y túneles seguros](/curso/linux/7).

## Aprende construyendo

### Tema 1: Puertos en escucha (ss / lsof) e interfaces de red (ip addr) · Intermedio · 40 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- distinguir escuchar en `127.0.0.1:8080` (solo local) vs `0.0.0.0:8080` (toda la red): Causa #1 de fallos de acceso remoto
- usar `ip -br addr` e `ip route` en servidores linux modernos: Reemplazan al antiguo `ifconfig`
- comprobar puertos locales de tu máquina de forma portable: Verificación directa sin privilegios

**Problema real:** Un desarrollador reinicia su computadora entera solo para liberar el puerto `8080`.

**Modelo mental:** `ss -tulpn` en Linux (o `lsof -iTCP -sTCP:LISTEN -nP` en macOS/Linux) te muestra el mapa exacto: proceso, PID, IP (`127.0.0.1` vs `0.0.0.0`) y puerto.

#### Cómo funciona

```mermaid
flowchart LR
  Q["¿Quién usa el puerto 8080?"] --> SS["ss -tulpn / lsof -i :8080"] --> Fix["PID exacto + interfaz"]
```

1. **Distinguir escuchar en `127.0.0.1:8080` (solo local) vs `0.0.0.0:8080` (toda la red):** Causa #1 de fallos de acceso remoto.
2. **Usar `ip -br addr` e `ip route` en servidores Linux modernos:** Reemplazan al antiguo `ifconfig`.
3. **Comprobar puertos locales de tu máquina de forma portable:** Verificación directa sin privilegios.

#### Conceptos clave
- **`ss -tulpn`:** Muestra sockets TCP/UDP en escucha (`l`), sin resolver DNS (`n`) y con el proceso propietario (`p`).
- **`127.0.0.1` vs `0.0.0.0`:** `127.0.0.1` acepta solo conexiones desde la misma máquina; `0.0.0.0` escucha en todas las tarjetas de red.

#### Míralo en vivo

```animacion
lx06-puertos
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/linux/aurora-sys` y crea o actualiza `scripts/14_puertos_red.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail
if command -v ss >/dev/null 2>&1; then
  ss -tuln | head -n 6
else
  lsof -nP -iTCP -sTCP:LISTEN 2>/dev/null | head -n 6 || echo "Sin puertos TCP locales expuestos"
fi
```

Ejecuta en tu terminal dentro de `~/labs/linux/aurora-sys`:

```bash
bash scripts/14_puertos_red.sh
```

Script portable que inspecciona sockets activos tanto en servidores Linux (`ss`) como en macOS (`lsof`).

**Salida esperada:**
```text
Lista de puertos en escucha (o aviso si no hay ninguno)
```

> **Trampa común:** Confundir un fallo de firewall con un servicio apagado: primero comprueba localmente si el puerto escucha con `ss -tulpn` y `curl http://127.0.0.1:<puerto>`.

**Si algo falla:**
- **Sin permisos para ver el nombre del proceso en `ss -p`:** Ejecuta `sudo ss -tulpn`.

#### Ejercicio verificable 1
¿Qué significa que un servidor web aparezca escuchando en `127.0.0.1:8080` en lugar de `0.0.0.0:8080`?

**Respuesta esperada:** Que solo acepta conexiones desde la propia máquina local y rechazará peticiones provenientes de otros equipos o contenedores

</details>

### Tema 2: Depurar APIs, cabeceras, TLS y tiempos de respuesta con curl · Intermedio · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- usar siempre `-sfs` en scripts automatizados (`--silent --fail --show-error`): Sin `-f`, `curl` devuelve código de éxito `0` aunque la API responda `500 Internal Server Error`
- enviar json con `-x post -h "content-type: application/json" -d '{"sku":"caf-001"}': Prueba cualquier API REST desde terminal
- usar `--max-time 5` para evitar scripts colgados: Timeout explícito siempre

**Problema real:** Un equipo depende de herramientas gráficas pesadas y no sabe probar un endpoint desde un servidor por SSH.

**Modelo mental:** `curl -sS -i` muestra cabeceras y código HTTP; `-f` falla con código distinto de 0 en errores `4xx/5xx` (vital en scripts CI); y `-w` imprime tiempos exactos de DNS, TLS y respuesta.

#### Cómo funciona

```mermaid
flowchart LR
  Curl["curl -sf -w '%{http_code} %{time_total}s'"] --> API["Endpoint HTTP"] --> Out["200 0.045s"]
```

1. **Usar siempre `-sfS` en scripts automatizados (`--silent --fail --show-error`):** Sin `-f`, `curl` devuelve código de éxito `0` aunque la API responda `500 Internal Server Error`.
2. **Enviar JSON con `-X POST -H "Content-Type: application/json" -d '{"sku":"CAF-001"}':** Prueba cualquier API REST desde terminal.
3. **Usar `--max-time 5` para evitar scripts colgados:** Timeout explícito siempre.

#### Conceptos clave
- **`curl -f` (`--fail`):** Hace que `curl` termine con código de error distinto de 0 cuando recibe respuestas HTTP `4xx` o `5xx`.
- **`-w` (`--write-out`):** Imprime métricas precisas como `http_code`, `time_namelookup` y `time_total`.

#### Míralo en vivo

```animacion
lx06-curl
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/linux/aurora-sys` y crea o actualiza `docs/chuleta-curl.md`:

```markdown
# Comandos esenciales de curl
- Ver cabeceras y status: `curl -i http://localhost:8080/health`
- POST JSON seguro en script: `curl -sfS --max-time 5 -H "Content-Type: application/json" -d '{"sku":"CAF-001"}' http://localhost:8080/api/pedidos`
- Medir tiempos: `curl -so /dev/null -w "code=%{http_code} dns=%{time_namelookup}s total=%{time_total}s
" https://example.com`
```

Ejecuta en tu terminal dentro de `~/labs/linux/aurora-sys`:

```bash
test -f docs/chuleta-curl.md && echo "Chuleta curl lista"
```

Estas 3 recetas de `curl` resuelven el 90 % de diagnósticos HTTP en servidores y pipelines.

**Salida esperada:**
```text
Chuleta curl lista
```

> **Trampa común:** Usar `curl -k` (`--insecure`) en scripts de producción para silenciar errores de certificado TLS en vez de arreglar el certificado.

**Si algo falla:**
- **Ver qué ocurre durante la negociación TLS:** Añade `-v` (`curl -vI https://...`) para ver fecha de expiración del certificado y cabeceras.

#### Ejercicio verificable 2
¿Por qué es imprescindible añadir la bandera `-f` (`--fail`) cuando usas `curl` dentro de un script de CI o healthcheck?

**Respuesta esperada:** Porque sin -f curl devuelve código de salida 0 (éxito) aunque el servidor responda 404 o 500

</details>

### Tema 3: Resolución DNS (dig, /etc/hosts) y diagnóstico de rutas · Intermedio · 35 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- consultar registros con `dig +short` o `nslookup`: Separa fallos de DNS de fallos del servidor web
- consultar un servidor dns específico (`dig @1.1.1.1 dominio`): Compara tu DNS local contra Cloudflare/Google
- conocer `/etc/hosts` para pruebas locales: Permite apuntar `aurora.local` a `127.0.0.1`

**Problema real:** Un cambio de DNS tarda en propagarse y el equipo piensa que el servidor nuevo está caído.

**Modelo mental:** Linux consulta primero `/etc/hosts` y luego el servidor DNS configurado en `/etc/resolv.conf`. `dig +short dominio` pregunta directo al DNS y te muestra la IP real y su TTL.

#### Cómo funciona

```mermaid
flowchart LR
  App["App busca api.aurora.com"] --> Hosts["1. /etc/hosts"] --> DNS["2. /etc/resolv.conf (dig)"]
```

1. **Consultar registros con `dig +short` o `nslookup`:** Separa fallos de DNS de fallos del servidor web.
2. **Consultar un servidor DNS específico (`dig @1.1.1.1 dominio`):** Compara tu DNS local contra Cloudflare/Google.
3. **Conocer `/etc/hosts` para pruebas locales:** Permite apuntar `aurora.local` a `127.0.0.1`.

#### Conceptos clave
- **TTL (Time To Live):** Segundos durante los cuales un registro DNS puede mantenerse en caché antes de volver a consultarse.
- **`dig`:** Herramienta profesional para consultar registros DNS (`A`, `AAAA`, `CNAME`, `MX`, `TXT`).

#### Míralo en vivo

```animacion
lx06-dns
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/linux/aurora-sys` y crea o actualiza `scripts/15_dns_local.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail
grep -E "localhost|127\.0\.0\.1" /etc/hosts | head -n 3
```

Ejecuta en tu terminal dentro de `~/labs/linux/aurora-sys`:

```bash
bash scripts/15_dns_local.sh
```

Ves directamente cómo `/etc/hosts` mapea `localhost` a `127.0.0.1` antes de consultar ningún servidor DNS externo.

**Salida esperada:**
```text
127.0.0.1 localhost
```

**Trampa común:** Olvidar bajar el TTL de un registro DNS a 60 segundos un día ANTES de una migración de servidor.

**Si algo falla:**
- **Nota:** Si modificas `/etc/hosts` para pruebas locales, recuérdalo quitar después para no confundirte meses más tarde.

#### Ejercicio verificable 3
¿Qué archivo local consulta Linux habitualmente antes de preguntar a un servidor DNS externo?

**Respuesta esperada:** /etc/hosts

</details>

#### Detecta el error
Un script ejecuta `chmod 777 config.env` para 'que funcione rápido', exponiendo secretos de lectura/escritura a cualquier usuario del sistema.

## Autoevaluación interactiva

Comprueba al instante antes de seguir. Cada ejercicio trae pista y solución.

```practica
id: lxm6-curl
pregunta: ¿Qué herramienta hace peticiones HTTP desde la terminal?
texto: curl
pista: Empieza por c.
solucion: `curl https://...` descarga o consulta por HTTP.
```

```practica
id: lxm6-port
pregunta: Un «puerto» en redes identifica…
opciones:
- [x] un servicio concreto dentro de una máquina
- la marca del cable
- el disco duro
- el usuario
pista: IP = casa, puerto = puerta.
solucion: El puerto (p. ej. 80, 443) distingue servicios en la misma IP.
```
