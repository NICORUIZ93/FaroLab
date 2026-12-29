# Módulo 0: Fundamentos del computador, Linux esencial y laboratorio aislado desde cero
**Sigues con:** [Módulo 1: Redes para ciberseguridad: IP, MAC, DNS, puertos, TCP/UDP y HTTP/HTTPS](/curso/ciberseguridad/1).

**Objetivo:** dejar listo un laboratorio que funcione igual en Windows, macOS o Linux, entender cómo guarda datos y permisos un computador, y comprobar que tus prácticas no pueden salir de tu equipo.

**Punto de partida:** ninguno. No necesitas saber nada de seguridad ni de Linux. Reserva unos 15 GB de disco para las imágenes de los módulos avanzados.

**Para practicar:** una terminal, Python y Docker. Los comandos van en la terminal; los archivos se escriben en un editor como VS Code, con el nombre y la carpeta que indica cada ejemplo.

## Aprende construyendo

### Tema 1: Instalación en Windows, macOS y Linux y carpeta del curso · Fundamentos · 45 min

#### Explicación

![Arquitectura de laboratorio aislado de ciberseguridad con red interna sin salida a terceros](/content/figures/sw-editorial/ciber-m0-lab-aislado.svg)

La **terminal** es un programa donde escribes órdenes en vez de pulsar botones. En seguridad se usa a diario porque permite repetir un procedimiento exacto y dejar constancia de lo que se hizo.

**Para qué sirve:** tener las mismas herramientas que usa la lección. Así, si un resultado no coincide, el problema está en el ejercicio y no en la instalación.

**Cómo se hace:** instala con el gestor de paquetes de tu sistema. En **Windows** hay un paso previo: activar **WSL**, que ejecuta un Ubuntu real dentro de Windows. Todo el curso se escribe en esa ventana de Ubuntu, porque los guiones usan `bash`, la consola de Linux.

**Por qué funciona:** **Docker** crea **contenedores**, equipos pequeños y desechables con su propio sistema. Los servidores que vas a examinar viven ahí. Si algo se daña, se borra y se crea otro en segundos.

#### Ejemplos

```animacion
ciber0-entorno
```

**Ejemplo 1 · Instala según tu sistema**

En **Windows 10 u 11**, abre PowerShell como administrador, ejecuta estas órdenes y reinicia:

```powershell
wsl --install -d Ubuntu-24.04
winget install -e --id Docker.DockerDesktop
winget install -e --id Microsoft.VisualStudioCode
```

Después abre Docker Desktop, entra en Settings, Resources, WSL integration y activa Ubuntu. Desde ese momento usa la aplicación **Ubuntu** y sigue las órdenes de Linux, sin `docker.io` ni `docker-compose-v2`, que ya los aporta Docker Desktop.

En **macOS** se usa Homebrew. Si no lo tienes, su página oficial (`brew.sh`) da la orden de instalación:

```text
brew install python nmap curl jq
brew install --cask docker
```

En **Linux (Ubuntu o Debian)**:

```text
sudo apt update
sudo apt install -y python3 python3-venv curl nmap jq netcat-openbsd openssl openssh-client docker.io docker-compose-v2
sudo usermod -aG docker "$USER"
```

**Nombres que aparecen aquí por primera vez:**

- `python3`: ejecuta programas de Python.

La última línea te permite usar Docker sin `sudo`. Cierra la sesión y vuelve a entrar para que se aplique. Ten presente que ese grupo equivale a ser administrador del equipo.

**Ejemplo 2 · Crea la carpeta y revisa todo de una vez**

`scripts/revisar_entorno.py`

```python
"""Revisa que cada herramienta del curso exista y responda."""
import shutil, subprocess, sys

HERRAMIENTAS = {
    "python3": ["python3", "--version"], "curl": ["curl", "--version"], "nmap": ["nmap", "--version"],
    "jq": ["jq", "--version"], "openssl": ["openssl", "version"], "docker": ["docker", "info", "--format", "motor activo"],
}
faltan = 0
for nombre, orden in HERRAMIENTAS.items():
    if not shutil.which(nombre):
        estado = "FALTA: no está instalada o no está en el PATH"
    elif subprocess.run(orden, capture_output=True).returncode != 0:
        estado = "INSTALADA, PERO NO RESPONDE"      # típico de Docker apagado
    else:
        estado = "lista"
    faltan += estado != "lista"
    print(f"{nombre:8s} {estado}")
print("Todo listo" if not faltan else f"Pendientes: {faltan}")
sys.exit(bool(faltan))
```

```bash
mkdir -p ~/labs/ciberseguridad/aurora-cyber
cd ~/labs/ciberseguridad/aurora-cyber
mkdir -p scripts src docs
python3 scripts/revisar_entorno.py
```

```salida
python3  lista
curl     lista
nmap     lista
jq       lista
openssl  lista
docker   lista
Todo listo
```

**Nombres que aparecen aquí por primera vez:**

- `mkdir`: crea carpetas; con `-p` crea también las intermedias.

La carpeta del curso es `~/labs/ciberseguridad/aurora-cyber`. El signo `~` significa tu carpeta personal. Todos los módulos empiezan parados ahí: entra con `cd ~/labs/ciberseguridad/aurora-cyber`.

**Ejemplo 3 · Tu primer equipo desechable**

```bash
docker run --rm ubuntu:24.04 bash -c 'echo "soy $(whoami) en $(. /etc/os-release; echo $PRETTY_NAME)"'
docker run --rm ubuntu:24.04 bash -c 'touch /archivo-de-prueba; ls /archivo-de-prueba'
docker run --rm ubuntu:24.04 bash -c 'ls /archivo-de-prueba 2>/dev/null || echo "no existe: es un equipo nuevo"'
```

```salida
soy root en Ubuntu 24.04.5 LTS
/archivo-de-prueba
no existe: es un equipo nuevo
```

Con `--rm` el contenedor se borra al terminar. El archivo creado en uno no existe en el siguiente.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| WSL en Windows | Da una consola de Linux real | Los guiones `bash` no funcionan |
| `PATH` | Lista de carpetas donde se buscan programas | «command not found» aunque esté instalado |
| Docker | Crea equipos aislados y desechables | Practicarías sobre tu propio sistema |
| Una sola carpeta | Mantiene ordenado el curso | Archivos perdidos entre módulos |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 2. Debe terminar en `Todo listo`.
2. Ejecuta el Ejemplo 3. El segundo contenedor no debe encontrar el archivo.
3. Rompe y comprueba: cierra Docker y repite el Ejemplo 2. Verás `INSTALADA, PERO NO RESPONDE`: estar instalado y estar funcionando son cosas distintas.

**Si no ves eso:** si aparece `permission denied` con Docker en Linux, no has vuelto a iniciar sesión tras `usermod`. Si un programa sale como `FALTA` recién instalado, abre una terminal nueva.

### Tema 2: Bytes, permisos y procesos · Fundamentos · 45 min

#### Explicación

Un **bit** vale 0 o 1. Ocho bits forman un **byte**, que vale de 0 a 255. Todo lo que guarda un computador (texto, contraseñas, programas) es una fila de bytes.

**Para qué sirve:** leer lo que muestran las herramientas. `0x53`, `chmod 600` o el dueño de un proceso aparecen en casi todos los módulos.

**Cómo se hace:** los bytes se escriben en **hexadecimal**, con dos símbolos de 0 a F, porque es más corto que ocho ceros y unos. En Linux cada archivo tiene dueño, grupo y tres permisos: leer (4), escribir (2) y ejecutar (1). Se suman: 6 es leer y escribir.

**Por qué funciona:** un **proceso** es un programa en ejecución y actúa con los permisos de quien lo inició. Por eso importa tanto qué usuario ejecuta cada servicio: si alguien lo controla, hereda exactamente eso y nada más.

#### Ejemplos

```animacion
ciber0-bytes
```

**Ejemplo 1 · El mismo dato en tres escrituras**

`src/bytes.py`

```python
"""Muestra cada letra como número, bits y hexadecimal; y traduce permisos de Linux."""
for letra in "SSH":
    n = ord(letra)
    print(f"{letra} -> {n:3d} -> {n:08b} -> 0x{n:02X}")

# La máscara de bits (r=4, w=2, x=1) muestra por qué 777 expone archivos a cualquiera
for modo in ("600", "640", "755", "777"):
    texto = ["".join(l if int(d) & v else "-" for l, v in (("r", 4), ("w", 2), ("x", 1))) for d in modo]
    print(f"{modo} -> dueño {texto[0]} · grupo {texto[1]} · otros {texto[2]}")
```

```bash
python3 src/bytes.py
```

```salida
S ->  83 -> 01010011 -> 0x53
S ->  83 -> 01010011 -> 0x53
H ->  72 -> 01001000 -> 0x48
600 -> dueño rw- · grupo --- · otros ---
640 -> dueño rw- · grupo r-- · otros ---
755 -> dueño rwx · grupo r-x · otros r-x
777 -> dueño rwx · grupo rwx · otros rwx
```

**Ejemplo 2 · Los permisos deciden de verdad**

`scripts/permisos.sh`

```bash
#!/bin/bash
# Dos personas en el mismo equipo: ana guarda una clave y luis intenta leerla
useradd -m ana; useradd -m luis
echo 'clave de ana' > /tmp/clave.txt; chown ana:ana /tmp/clave.txt
for modo in 644 600; do
  chmod $modo /tmp/clave.txt
  echo "con $modo, luis lee: $(su luis -c 'cat /tmp/clave.txt 2>/dev/null' || echo 'permiso denegado')"
done
echo "con 600, root lee: $(cat /tmp/clave.txt)"
```

**Nombres que aparecen aquí por primera vez:**

- `useradd`: crea un usuario en Linux; `-m` le crea su carpeta personal.

```bash
docker run --rm -v "$PWD/scripts:/scripts:ro" ubuntu:24.04 bash /scripts/permisos.sh
```

```salida
con 644, luis lee: clave de ana
con 600, luis lee: permiso denegado
con 600, root lee: clave de ana
```

La última línea es la lección: a `root`, el administrador, los permisos no lo detienen. Por eso ningún servicio debe ejecutarse como `root` si puede evitarse.

**Ejemplo 3 · Quién ejecuta cada programa**

```bash
docker run --rm ubuntu:24.04 bash -c 'useradd -m web; su web -c "sleep 30 &"; sleep 1; ps -eo user,args | grep -E "USER|sleep 30" | grep -v grep'
```

```salida
USER     COMMAND
web      sleep 30
```

**Nombres que aparecen aquí por primera vez:**

- `sleep`: espera los segundos indicados.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Hexadecimal | Escribe un byte en dos símbolos | Volcados imposibles de leer |
| `600` en claves | Solo el dueño lee | Cualquier cuenta del equipo la copia |
| Usuario por servicio | Limita lo que hereda un intruso | Un fallo pequeño da control total |
| PID | Identifica cada proceso | No sabes cuál detener o investigar |

#### Comprueba que funciona

1. Rompe y comprueba: en `permisos.sh` cambia `600` por `640` y añade antes `usermod -aG ana luis`. Ahora `luis` entra por el permiso del grupo. Restaura el archivo.

**Si no ves eso:** si el contenedor no encuentra el guion, no estás parado en la carpeta del curso: compruébalo con `pwd`.

### Tema 3: Reglas legales y un laboratorio que no puede salir · Fundamentos · 40 min

#### Explicación

La misma herramienta sirve para auditar tu servidor o para cometer un delito. La diferencia no es técnica: es la **autorización**.

**Para qué sirve:** practicar tranquilo. En Colombia, la Ley 1273 de 2009 castiga, entre otros, el acceso abusivo a un sistema informático (artículo 269A) y la interceptación de datos (269C). No hace falta causar daño: entrar sin permiso ya es la falta. Otros países tienen leyes parecidas.

**Cómo se hace:** antes de cualquier prueba se fija un **alcance** por escrito: qué equipos, qué fechas y qué técnicas. En este curso el alcance es siempre tu propio laboratorio, y además lo encierras en una red sin salida.

**Por qué funciona:** una red de Docker marcada como `internal` no tiene camino hacia afuera. Aunque te equivoques al escribir una dirección, el tráfico no puede llegar a un tercero. Es mejor una barrera que confiar en no equivocarse.

#### Ejemplos

```animacion
ciber0-aislado
```

**Ejemplo 1 · Escribe tus reglas**

`docs/alcance.json`

```json
{
  "proyecto": "Laboratorio Aurora",
  "responsable": "tu nombre",
  "permitido": ["127.0.0.0/8", "10.77.0.0/16"],
  "prohibido": "cualquier equipo de terceros sin autorización escrita",
  "ley": "Ley 1273 de 2009 (Colombia)"
}
```

`scripts/en_alcance.py`

```python
"""en_alcance.py <ip>: responde si una dirección está dentro de lo autorizado."""
import ipaddress, json, sys

reglas = json.load(open("docs/alcance.json", encoding="utf-8"))
# Validar con ipaddress evita comparar texto, que confundiría IPs como .1 y .10
ip = ipaddress.ip_address(sys.argv[1])
dentro = any(ip in ipaddress.ip_network(red) for red in reglas["permitido"])
print(f"{ip}: {'AUTORIZADA' if dentro else 'FUERA DE ALCANCE, no continúes'}")
# Código no nulo permite detener scripts si el objetivo está fuera de alcance
sys.exit(not dentro)
```

```bash
python3 scripts/en_alcance.py 10.77.0.5
python3 scripts/en_alcance.py 8.8.8.8
```

```salida
10.77.0.5: AUTORIZADA
8.8.8.8: FUERA DE ALCANCE, no continúes
```

Los equipos profesionales hacen lo mismo: el alcance es un archivo que las herramientas consultan antes de actuar.

**Ejemplo 2 · Comprueba que la red está encerrada**

`scripts/salir.py`

```python
"""Intenta abrir una conexión hacia internet y dice si pudo."""
import socket
try:
    # timeout evita quedar colgado cuando el cortafuegos descarta paquetes en silencio
    socket.create_connection(("1.1.1.1", 443), timeout=3).close()
    print("hacia internet: SALE")
except OSError as error:
    print("hacia internet: bloqueado,", error.strerror or "sin respuesta")
```

```bash
docker network create --internal --subnet 10.77.0.0/24 aurora-aislada > /dev/null
docker run --rm -d --name aurora-victima --network aurora-aislada --ip 10.77.0.5 python:3.13-slim python -m http.server 8000 > /dev/null
sleep 2
docker run --rm --network aurora-aislada python:3.13-slim python -c "import urllib.request as u; print('dentro del laboratorio: HTTP', u.urlopen('http://10.77.0.5:8000', timeout=3).status)"
docker run --rm --network aurora-aislada -v "$PWD/scripts:/scripts:ro" python:3.13-slim python /scripts/salir.py
docker rm -f aurora-victima > /dev/null && docker network rm aurora-aislada > /dev/null
```

```salida
dentro del laboratorio: HTTP 200
hacia internet: bloqueado, Network is unreachable
```

Los equipos del laboratorio se ven entre sí y no alcanzan nada más.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Autorización escrita | Te respalda ante la ley | Una auditoría se convierte en delito |
| Alcance como archivo | Un programa puede comprobarlo | Dependes de tu memoria |
| Red `internal` | Impide salir por error | Un número mal escrito toca a un tercero |
| Borrar al terminar | Deja el equipo limpio | Servicios vulnerables encendidos |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. La primera dirección sale `AUTORIZADA` y la segunda, fuera de alcance.
2. Ejecuta el Ejemplo 2. Debes ver `HTTP 200` por dentro y `bloqueado` hacia internet.
3. Rompe y comprueba: repite el Ejemplo 2 sin `--internal`. En una conexión doméstica normal verás `SALE`: esa palabra es la única barrera.

**Si no ves eso:** si Docker dice que la red ya existe, bórrala con `docker network rm aurora-aislada`. Si la dirección choca con tu red, cambia `10.77` por otro número en todos los archivos.

**Para ir más allá:** [Ley 1273 de 2009](https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=34492) · [Instalar WSL](https://learn.microsoft.com/windows/wsl/install) · [Permisos en Linux](https://www.gnu.org/software/coreutils/manual/html_node/File-permissions.html) · [Redes de Docker](https://docs.docker.com/engine/network/)

## Autoevaluación del capítulo

```practica
id: cy0-alcance
pregunta: Encuentras una web con un fallo evidente y no tienes autorización. ¿Qué haces?
opciones:
- Probarlo un poco para confirmarlo
- Publicarlo en redes
- [x] No probar nada y avisar al dueño por su canal de contacto
- Escanearla de noche para no molestar
pista: Mirar sin permiso también es acceso no autorizado.
paso: Sin autorización escrita, cualquier prueba está fuera de alcance.
paso: Avisar al responsable le permite corregirlo sin que nadie infrinja la ley.
```

```practica
id: cy0-permisos
pregunta: ¿Qué permiso debe tener el archivo de una llave privada?
opciones:
- 777
- 755
- 644
- [x] 600
pista: Solo una persona debe poder leerlo.
paso: El primer número es del dueño: 6 significa leer y escribir.
paso: Los dos ceros dejan sin acceso al grupo y a los demás.
```
