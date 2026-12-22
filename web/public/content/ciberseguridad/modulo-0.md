# Módulo 0: Fundamentos del computador, Linux esencial y laboratorio aislado desde cero
**Sigues con:** [Módulo 1: Redes para ciberseguridad: IP, MAC, DNS, puertos, TCP/UDP y HTTP/HTTPS](/curso/ciberseguridad/1).

> **Contrato del curso (Regla 1 y 2 — Grafo de Dependencias)**
> - **Qué NO cubre (Fuente Única de Verdad):** No re-enseña fundamentos de Python (`python`) ni administración básica Linux (`linux`).

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#py)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este curso se trabaja en la **terminal** y con **Python**. Los scripts van en un editor como VS Code, en archivos `.py` (nunca `.txt`), y se ejecutan con `python3 archivo.py`; los comandos de laboratorio (Nmap, Docker) van directo en la terminal. Lo que debes instalar está más abajo en este módulo.

## Objetivos de aprendizaje
- Instalar desde cero Python 3, curl, Nmap y Docker en Windows, macOS o Linux y comprobar su funcionamiento.
- Entender cómo representa el computador los datos (bits, bytes, binario, hexadecimal), procesos y permisos Linux.
- Aplicar el marco ético y legal (Ley 1273 de 2009 en Colombia y equivalentes internacionales) para practicar solo en laboratorios autorizados.

## Aprende construyendo

### Tema 1: Instalación del ambiente desde cero (Windows, macOS y Linux) y carpeta viva · Básico · 35 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

**Problema real:** Muchos estudiantes abandonan en la primera semana porque los tutoriales asumen que ya tienes Nmap, Python, Docker y una terminal UNIX instalados y en el PATH.

**Modelo mental:** Tu laboratorio es como un taller de electrónica con tapete antiestático: antes de tocar circuitos, montas la mesa, pruebas el multímetro y te aseguras de que ningún cable toque fuera del banco.

#### Cómo funciona

Instalaremos cuatro piezas universales (Git/terminal, Python 3, Nmap y Docker) usando el gestor oficial de tu sistema operativo. Después crearemos desde cero la carpeta viva `~/labs/ciberseguridad/aurora-cyber` donde vivirán tus scripts, notas y evidencias durante los 16 módulos.

```mermaid
flowchart LR
  OS["Tu SO (Windows / macOS / Linux)"] --> Tools["Instalar Python 3 + curl + Nmap + Docker"]
  Tools --> Check["Verificar --version y PATH"]
  Check --> Lab["Carpeta viva ~/labs/ciberseguridad/aurora-cyber"]
```

| Sistema Operativo | Gestor oficial | Comando de instalación base |
|---|---|---|
| **Windows 11/10** | `winget` (PowerShell admin) | `winget install Python.Python.3.12 Insecure.Nmap Docker.DockerDesktop Git.Git` |
| **macOS (Apple Silicon / Intel)** | Homebrew (`brew`) | `brew install python nmap curl && brew install --cask docker` |
| **Linux (Ubuntu / Debian)** | `apt` | `sudo apt update && sudo apt install -y python3 python3-venv curl nmap dnsutils docker.io docker-compose-v2` |

> **Trampa común:** Olvidar reiniciar la terminal tras instalar con `winget` o `brew`, o no añadir tu usuario al grupo `docker` en Linux (`sudo usermod -aG docker $USER`).

#### Conceptos clave
- **PATH:** Lista de carpetas donde la terminal busca programas cuando escribes un comando.
- **Laboratorio aislado:** Entorno local (contenedores o VMs en red privada) donde practicar ataques y defensas sin afectar a terceros.

#### Míralo en vivo

```animacion
ciber0-entorno
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

**Paso 1 — Instala las herramientas según tu sistema operativo:**

- **Windows (PowerShell como Administrador):**
```powershell
winget install -e --id Python.Python.3.12
winget install -e --id Insecure.Nmap
winget install -e --id Docker.DockerDesktop
# Si tras reiniciar PowerShell no reconoce python o nmap, verifica PATH:
$env:Path -split ';' | Select-String -Pattern 'Python|Nmap'
```

- **macOS (Terminal):**
```bash
# Si no tienes Homebrew, instálalo desde https://brew.sh
brew install python nmap curl
brew install --cask docker
# Si brew no aparece en Apple Silicon, agrega a ~/.zshrc:
# eval "$(/opt/homebrew/bin/brew shellenv)"
```

- **Linux (Ubuntu / Debian):**
```bash
sudo apt update && sudo apt install -y python3 python3-venv curl nmap dnsutils docker.io docker-compose-v2
sudo usermod -aG docker "$USER"
```

**Paso 2 — Verifica que todo responda en tu terminal:**
```bash
python3 --version && curl --version | head -n 1 && nmap --version | head -n 1
```

**Paso 3 — Crea desde cero la carpeta viva y tu script de verificación `scripts/check_env.py`:**
```bash
mkdir -p ~/labs/ciberseguridad/aurora-cyber/{scripts,src,docs,evidencias,logs}
cd ~/labs/ciberseguridad/aurora-cyber
cat << 'EOF' > scripts/check_env.py
import shutil, sys, platform

tools = ["python3", "curl", "nmap", "docker"]
print(f"SO detectado: {platform.system()} {platform.release()} | Python {sys.version.split()[0]}")
for tool in tools:
    loc = shutil.which(tool)
    estado = f"OK -> {loc}" if loc else "NO ENCONTRADO (revisar instalación / PATH)"
    print(f"  - {tool:8s}: {estado}")
EOF
python3 scripts/check_env.py
```

#### Ejercicio verificable 1

Ejecuta `python3 scripts/check_env.py` y anota la ruta exacta (`OK -> ...`) donde vive `python3` y `nmap` en tu equipo. ¿Qué comando usarías en Linux/macOS para ver el contenido actual de tu variable `PATH`?

**Respuesta esperada:** `echo "$PATH"` (en Windows PowerShell: `$env:Path`). El script debe mostrar `OK -> <ruta>` para las herramientas instaladas.

</details>

### Tema 2: Bits, bytes, binario, hexadecimal, procesos y permisos Linux · Básico · 35 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

**Problema real:** Cuando ves `0x7f`, `chmod 600` o un volcado hexadecimal en un analizador de tráfico o forense, si no dominas bytes y permisos todo parece jeroglífico.

**Modelo mental:** Un bit es un interruptor (0/1). Ocho interruptores forman un byte (0–255). El hexadecimal agrupa 4 bits en un solo símbolo (0–F) para que los humanos podamos leer memoria y paquetes sin ahogarnos en unos y ceros.

#### Cómo funciona

Todo archivo, contraseña, paquete de red o programa en memoria es una secuencia de bytes. En Linux, cada archivo además tiene propietario, grupo y permisos separados para Lectura (`r=4`), Escritura (`w=2`) y Ejecución (`x=1`).

```mermaid
flowchart LR
  Bit["1 bit (0 o 1)"] --> Byte["1 byte = 8 bits (0..255)"]
  Byte --> Hex["2 dígitos Hex (0x00..0xFF)"]
  Perm["Permiso octal 750"] --> U["Dueño: 7 (rwx)"]
  Perm --> G["Grupo: 5 (r-x)"]
  Perm --> O["Otros: 0 (---)"]
```

| Octal | Binario | Permisos | Uso seguro típico |
|---|---|---|---|
| `7` | `111` | `rwx` | Carpetas y scripts ejecutables del dueño |
| `6` | `110` | `rw-` | Claves privadas SSH (`chmod 600 id_ed25519`) |
| `5` | `101` | `r-x` | Scripts compartidos solo lectura/ejecución |
| `4` | `100` | `r--` | Archivos de configuración de solo lectura |

> **Trampa común:** Confundir permisos de lectura de una carpeta (`r`, listar nombres) con ejecución (`x`, poder entrar con `cd` y acceder a los archivos).

#### Conceptos clave
- **Byte:** Unidad básica de 8 bits capaz de representar valores de 0 a 255 (`0x00` a `0xFF`).
- **Proceso (PID):** Instancia de un programa en ejecución en memoria con su propio identificador y usuario efectivo.

#### Míralo en vivo

```animacion
ciber0-bytes
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

**Paso 1 — Crea `src/bytes_y_permisos.py` dentro de `~/labs/ciberseguridad/aurora-cyber`:**
```bash
cd ~/labs/ciberseguridad/aurora-cyber
cat << 'EOF' > src/bytes_y_permisos.py
texto = "SSH"
print("Texto -> Decimal -> Binario -> Hex:")
for ch in texto:
    code = ord(ch)
    print(f"  '{ch}' -> {code:3d} -> {code:08b} -> 0x{code:02X}")

def explicar_chmod(octal: str) -> str:
    mapa = {"7":"rwx","6":"rw-","5":"r-x","4":"r--","3":"-wx","2":"-w-","1":"--x","0":"---"}
    u, g, o = [mapa[d] for d in octal]
    return f"{octal} => dueño:{u} | grupo:{g} | otros:{o}"

for modo in ["600", "640", "755", "777"]:
    print(" ", explicar_chmod(modo))
EOF
python3 src/bytes_y_permisos.py
```

#### Ejercicio verificable 2

¿Cuál es la representación hexadecimal de la letra `"A"` (ASCII 65) y qué permisos exactos otorga `chmod 640`?

**Respuesta esperada:** `"A"` = `0x41` (`01000001` en binario). `chmod 640` otorga `rw-` al dueño, `r--` al grupo y `---` (ninguno) a otros.

</details>

### Tema 3: Ética profesional, marco legal (Ley 1273 de 2009) y reglas de laboratorio · Básico · 30 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

**Problema real:** La misma herramienta (`nmap`, `curl`, Python) sirve para auditar tus propios servidores o para cometer un delito penal si la apuntas contra un tercero sin permiso.

**Modelo mental:** Un cerrajero profesional tiene ganzúas idénticas a las de un ladrón; la diferencia legal y ética absoluta es la **autorización escrita del dueño** y el **alcance pactado**.

#### Cómo funciona

En Colombia, la **Ley 1273 de 2009** tipifica delitos informáticos como acceso abusivo a un sistema informático (Art. 269A), obstaculización ilegítima (Art. 269B) e interceptación de datos (Art. 269C), con leyes equivalentes en EE. UU. (CFAA) y Europa (Directiva 2013/40/UE). Por eso toda práctica ofensiva se realiza estrictamente sobre tus contenedores locales, máquinas virtuales propias o plataformas legales de entrenamiento (`scanme.nmap.org`, TryHackMe, Hack The Box).

```mermaid
flowchart TD
  Q{"¿Tienes permiso escrito o es tu propio lab local?"} -->|Sí| Scope["Verificar alcance exacto (IP/dominio/horario)"]
  Scope --> OK["Práctica ética y legal"]
  Q -->|No| Stop["DETENERSE: posible delito informático (Ley 1273)"]
```

**Trampa común:** Creer que "no dañé nada, solo miré" exime de responsabilidad legal: el acceso no autorizado ya constituye infracción.

#### Conceptos clave
- **Alcance (Scope):** Lista exacta de IPs, dominios, fechas y técnicas expresamente permitidas en una auditoría.
- **Divulgación responsable:** Protocolo ético para reportar un fallo descubierto al fabricante antes de hacerlo público.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

**Paso 1 — Crea tu documento de reglas de laboratorio `docs/reglas-de-combate.md`:**
```bash
cd ~/labs/ciberseguridad/aurora-cyber
cat << 'EOF' > docs/reglas-de-combate.md
# Reglas de Combate — Laboratorio Aurora Cyber
- Objetivos permitidos: únicamente 127.0.0.1, redes Docker internas y VMs propias.
- Prohibido: escaneo o explotación contra activos de terceros sin autorización escrita.
- Marco de referencia: Ley 1273 de 2009 (Colombia) y ética profesional Red/Blue Team.
EOF
cat docs/reglas-de-combate.md
```

#### Ejercicio verificable 3

Menciona los tres criterios mínimos que debe cumplir cualquier objetivo antes de lanzar una prueba activa.

**Respuesta esperada:** 1) Propiedad propia o autorización escrita explícita, 2) alcance acotado (IP/dominio y ventana horaria) y 3) técnicas permitidas claramente definidas.

</details>

## Bibliografía recomendada para profundizar
- **El Libro Blanco del Hacker (2ª ed.)** — Pablo Gutiérrez Salazar, Cap. 1–2 (Ética, legislación y fundamentos técnicos).
- **Ciberseguridad — Curso práctico** — Cap. 1 (Introducción a la seguridad informática y preparación del laboratorio).

#### Detecta el error
Al analizar tráfico o logs de un incidente se ejecutan comandos o binarios sospechosos en la máquina anfitriona fuera del laboratorio aislado.

