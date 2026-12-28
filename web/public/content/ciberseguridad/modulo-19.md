# Módulo 19: Respuesta a incidentes, informática forense y Capstone Purple Team
**Vienes de:** [Módulo 18: Seguridad en IA: proteger un asistente que lee documentos y usa herramientas](/curso/ciberseguridad/18).

**Objetivo:** atender un incidente completo. Recogerás la evidencia que se pierde primero, la firmarás para que nadie la discuta, recuperarás un archivo borrado de una memoria USB y cerrarás el caso con contención, recuperación e informe.

**Punto de partida:** Docker y Python 3 (Módulo 0) y la carpeta `~/labs/ciberseguridad/aurora-cyber`. No necesitas archivos de otros módulos: todo se crea en la subcarpeta `incidente`.

**Para practicar:** un `servidor` web que muestra señales extrañas y una estación `forense` separada. El incidente es una **simulación inofensiva**: un programa que solo duerme, una tarea programada que solo escribe la fecha, una cuenta de más y una página cambiada.

## Aprende construyendo

### Tema 1: Los primeros minutos: evidencia volátil · Experto · 55 min

#### Explicación

El instinto ante un equipo comprometido es reiniciarlo. Al hacerlo desaparece lo más valioso: los programas en ejecución, las conexiones abiertas y todo lo que solo vivía en memoria.

**Para qué sirve:** capturar primero lo que se va a perder. Ese criterio se llama **orden de volatilidad**: memoria y procesos, después conexiones, luego el disco y al final las copias de seguridad.

**Cómo se hace:** un guion corto recoge lo mismo siempre, en el mismo orden, y lo envía **fuera** del equipo. Escribir en el disco investigado pisa espacio donde podía haber archivos borrados.

**Por qué funciona:** en Linux, la carpeta `/proc` es una ventana al sistema en vivo. Si un programa se borra a sí mismo tras arrancar, el archivo ya no está en el disco, pero el kernel lo conserva mientras siga ejecutándose. Desde `/proc/<número>/exe` se puede recuperar entero.

La respuesta sigue seis fases, conocidas por sus iniciales en inglés, **PICERL**:

| Fase | Pregunta que responde | Tema |
|---|---|---|
| **P**reparación | ¿Tengo guiones, accesos y contactos listos? | 1 |
| **I**dentificación | ¿Qué pasó y hasta dónde llegó? | 1, 2 y 3 |
| **C**ontención | ¿Cómo evito que siga sin destruir evidencia? | 4 |
| **E**rradicación | ¿Eliminé todo lo que dejaron? | 4 |
| **R**ecuperación | ¿Volvió limpio y lo comprobé? | 4 |
| **L**ecciones | ¿Qué cambia para que no se repita? | 4 |

#### Ejemplos

![Programa oculto encontrado, evidencia firmada y archivo borrado recuperado](./figures/m19-incidente.png)

Este es el resultado al que llegarás al final del módulo.

```animacion
ciber19-volatil
```

**Ejemplo 1 · Prepara el escenario**

`incidente/maquina/Dockerfile`

```dockerfile
FROM ubuntu:24.04
# Servicio web y tareas programadas, más las herramientas de la estación forense
RUN apt-get update && apt-get install -y --no-install-recommends \
      nginx-light cron procps iproute2 curl python3 openssh-client \
      sleuthkit mtools dosfstools yara
RUN sed -i '/\[::\]:80/d' /etc/nginx/sites-available/default && echo 'Aurora: página oficial' > /var/www/html/index.html
```

`incidente/conf/servidor.sh`

```bash
#!/bin/bash
cron
exec nginx -g 'daemon off;'
```

`incidente/conf/simular.sh`

```bash
#!/bin/bash
# SIMULACIÓN INOFENSIVA de un incidente. No abre conexiones ni daña nada.
cp /usr/bin/sleep /tmp/.sesion-x            # un programa del sistema con nombre engañoso
CLIENTE=campania-7 /tmp/.sesion-x 86400 &   # solo duerme
sleep 1
rm /tmp/.sesion-x                           # se borra del disco y sigue en ejecución
echo '*/10 * * * * root date >> /tmp/latido' > /etc/cron.d/actualizador   # persistencia: vuelve tras reiniciar
useradd -m soporte2                         # una cuenta que nadie pidió
echo 'Página cambiada' > /var/www/html/index.html
```

`incidente/compose.yaml`

```yaml
name: aurora-incidente
services:
  servidor:
    build: ./maquina
    image: aurora-incidente:19
    hostname: servidor
    init: true
    command: bash /conf/servidor.sh
    volumes: ["./conf:/conf:ro"]
    networks: [red]
  forense:                       # estación separada: aquí se analiza, nunca en el servidor
    image: aurora-incidente:19
    hostname: forense
    command: sleep infinity
    working_dir: /caso
    volumes: ["./caso:/caso", "./conf:/conf:ro"]
    networks: [red]
networks:
  red: {}
```

```bash
cd incidente && mkdir -p caso/evidencia informes
docker compose build --quiet > informes/arranque.log 2>&1
docker compose up -d >> informes/arranque.log 2>&1
sleep 2
docker compose exec -T forense curl -s http://servidor/
docker compose exec -T servidor bash /conf/simular.sh
docker compose exec -T forense curl -s http://servidor/
```

```salida
Aurora: página oficial
Página cambiada
```

Alguien avisa que la página dice otra cosa. Eso es todo lo que se sabe, y así empieza casi siempre.

**Ejemplo 2 · Recoge lo volátil sin escribir en el servidor**

`incidente/conf/recolectar.sh`

```bash
#!/bin/bash
# Recolección en orden de volatilidad. Todo sale por pantalla: no escribe en el equipo investigado.
seccion() { echo; echo "## $1"; }
echo "equipo: $(hostname) · hora UTC: $(date -u +%FT%TZ) · arrancó hace: $(ps -o etimes= -p 1 | tr -d ' ') s"
seccion 'procesos'
ps -eo pid,ppid,user,lstart,args --sort=start_time
seccion 'programas borrados del disco que siguen en ejecución'
for p in /proc/[0-9]*; do
  destino=$(readlink "$p/exe" 2>/dev/null)
  case "$destino" in *'(deleted)') echo "pid ${p#/proc/} -> $destino";; esac
done
seccion 'conexiones'
ss -tunap
seccion 'cuentas con acceso a una consola'
grep -E '(bash|/sh)$' /etc/passwd
seccion 'tareas programadas'
grep -rvE '^#|^$' /etc/cron.d /var/spool/cron 2>/dev/null
seccion 'archivos cambiados en la última hora'
find / -xdev -type f -mmin -60 -not -path '/proc/*' -not -path '/sys/*' -printf '%TY-%Tm-%Td %TH:%TM %u %p\n' 2>/dev/null | sort
```

**Nombres que aparecen aquí por primera vez:**

- `ps`: lista los programas en ejecución.
- `ss`: lista las conexiones de red abiertas.

```bash
docker compose exec -T servidor bash /conf/recolectar.sh > caso/evidencia/volatil.txt
grep -A1 'programas borrados' caso/evidencia/volatil.txt
grep -A3 'cuentas con acceso' caso/evidencia/volatil.txt
grep 'actualizador' caso/evidencia/volatil.txt | head -1
```

```salida
## programas borrados del disco que siguen en ejecución
pid 19 -> /tmp/.sesion-x (deleted)
## cuentas con acceso a una consola
root:x:0:0:root:/root:/bin/bash
ubuntu:x:1000:1000:Ubuntu:/home/ubuntu:/bin/bash
soporte2:x:1001:1001::/home/soporte2:/bin/sh
/etc/cron.d/actualizador:*/10 * * * * root date >> /tmp/latido
```

Tres hallazgos en segundos: un programa que se borró a sí mismo, una cuenta desconocida (`soporte2`) y una tarea que se repite cada diez minutos. Ninguno se ve mirando la página web. La cuenta `ubuntu` viene con la imagen original: conocer lo normal es lo que permite ver lo raro.

**Ejemplo 3 · Recupera el programa que ya no está**

```bash
docker compose exec -T servidor bash -c 'pid=$(pgrep -o -f "^/tmp/.sesion-x"); cat /proc/$pid/exe' > caso/evidencia/programa.bin
docker compose exec -T servidor bash -c 'pid=$(pgrep -o -f "^/tmp/.sesion-x"); tr "\0" "\n" < /proc/$pid/environ' | grep CLIENTE
docker compose exec -T forense bash -c 'a=$(sha256sum < evidencia/programa.bin); b=$(sha256sum < /usr/bin/sleep); [ "$a" = "$b" ] && echo "es una copia exacta de /usr/bin/sleep"'
```

```salida
CLIENTE=campania-7
es una copia exacta de /usr/bin/sleep
```

La huella identifica el archivo sin ejecutarlo: es una herramienta normal del sistema, renombrada. En un caso real esa huella se busca en bases de programas maliciosos conocidos. Las variables de entorno del proceso también hablan, y aquí dejaron una marca: `campania-7`.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Orden de volatilidad | Primero lo que se pierde primero | Guardas el disco y pierdes la memoria |
| Salida hacia fuera | No altera el disco investigado | Tu propio guion borra pruebas |
| `/proc/<pid>/exe` | Recupera un programa ya borrado | Solo sabes que «había algo» |
| Hora en UTC | Une evidencia de varios equipos | La línea de tiempo se desordena |

#### Comprueba que funciona

1. Rompe y comprueba: **cuando termines el Tema 3**, corre `docker compose restart servidor` y repite la recolección. El programa borrado ya no aparece y no hay forma de recuperarlo; la tarea y la cuenta siguen ahí.

**Si no ves eso:** si no aparece el programa, el servidor se reinició: corre `simular.sh` otra vez. Si `programa.bin` está vacío, `pgrep` no lo encontró.

**Lo que este laboratorio no cubre:** en un equipo físico o una máquina virtual también se copia la memoria completa, por ejemplo con LiME o AVML, y se analiza con Volatility 3. Un contenedor comparte la memoria del anfitrión, así que ese paso no se ejecutó aquí.

### Tema 2: Cadena de custodia: evidencia que resiste preguntas · Experto · 40 min

#### Explicación

La evidencia vale lo que valga su historia. Si no puedes demostrar que nadie la tocó, cualquier conclusión se puede discutir, dentro de la empresa o ante un juez.

**Para qué sirve:** probar tres cosas: que el archivo es el mismo que se recogió, quién lo recogió y cuándo.

**Cómo se hace:** al recoger, se calcula la huella SHA-256 de cada archivo y se anota en un manifiesto. Después se **firma** el manifiesto con una llave personal. El original se guarda y se trabaja siempre sobre copias.

**Por qué funciona:** la huella detecta cualquier cambio, hasta de una letra. Pero una huella sola no basta: quien cambia el archivo puede recalcularla. La firma cierra ese hueco, porque rehacerla exige la llave privada.

#### Ejemplos

```animacion
ciber19-custodia
```

**Ejemplo 1 · Manifiesto y firma**

`incidente/conf/custodia.py`

```python
"""custodia.py crear|verificar <carpeta>: manifiesto de huellas de una carpeta de evidencia."""
import datetime, hashlib, json, pathlib, sys

carpeta = pathlib.Path(sys.argv[2])
manifiesto = carpeta.parent / "manifiesto.json"

def huella(ruta):
    h = hashlib.sha256()
    with open(ruta, "rb") as f:
        while bloque := f.read(1 << 20):     # por partes: una imagen de disco no cabe en memoria
            h.update(bloque)
    return h.hexdigest()

archivos = {str(p.relative_to(carpeta)): p for p in sorted(carpeta.rglob("*")) if p.is_file()}
if sys.argv[1] == "crear":
    datos = {
        "caso": "AURORA-2026-017", "responsable": "analista@aurora.example",
        "creado_utc": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
        "evidencias": {n: {"sha256": huella(p), "bytes": p.stat().st_size} for n, p in archivos.items()},
    }
    manifiesto.write_text(json.dumps(datos, indent=2, ensure_ascii=False))
    print(f"{len(archivos)} evidencias registradas")
else:
    esperado = json.loads(manifiesto.read_text())["evidencias"]
    problemas = [f"ALTERADA: {n}" for n in esperado if n in archivos and huella(archivos[n]) != esperado[n]["sha256"]]
    problemas += [f"FALTA: {n}" for n in esperado if n not in archivos]
    problemas += [f"NO REGISTRADA: {n}" for n in archivos if n not in esperado]
    print("\n".join(problemas) or f"íntegras: {len(esperado)} evidencias")
    sys.exit(bool(problemas))
```

`incidente/conf/firmar.sh`

```bash
#!/bin/bash
# Firma el manifiesto con una llave Ed25519 y deja la lista de firmantes reconocidos
set -e
[ -f ~/.ssh/analista ] || { mkdir -p ~/.ssh; ssh-keygen -q -t ed25519 -N '' -C analista@aurora.example -f ~/.ssh/analista; }
echo "analista@aurora.example $(cut -d' ' -f1,2 ~/.ssh/analista.pub)" > /caso/firmantes
rm -f /caso/manifiesto.json.sig
ssh-keygen -Y sign -q -f ~/.ssh/analista -n evidencia /caso/manifiesto.json
echo 'manifiesto firmado'
```

**Nombres que aparecen aquí por primera vez:**

- `ssh-keygen`: crea un par de claves para entrar por SSH.

`incidente/conf/verificar.sh`

```bash
#!/bin/bash
# Primero la firma (¿el manifiesto es auténtico?) y después las huellas (¿la evidencia es la misma?)
cd /caso
ssh-keygen -Y verify -f firmantes -I analista@aurora.example -n evidencia -s manifiesto.json.sig < manifiesto.json > /dev/null 2>&1 \
  && echo 'firma: válida' || echo 'firma: NO VÁLIDA'
python3 /conf/custodia.py verificar evidencia
```

```bash
docker compose exec -T forense python3 /conf/custodia.py crear evidencia
docker compose exec -T forense bash /conf/firmar.sh
docker compose exec -T forense bash /conf/verificar.sh
```

```salida
2 evidencias registradas
manifiesto firmado
firma: válida
íntegras: 2 evidencias
```

**Ejemplo 2 · Alguien cambia una sola letra**

```bash
cp caso/evidencia/volatil.txt informes/original.txt
sed -i.bak 's/soporte2/soporte3/' caso/evidencia/volatil.txt && rm caso/evidencia/volatil.txt.bak
docker compose exec -T forense bash /conf/verificar.sh
```

```salida
firma: válida
ALTERADA: volatil.txt
```

**Ejemplo 3 · Y luego rehace el manifiesto para taparlo**

```bash
docker compose exec -T forense python3 /conf/custodia.py crear evidencia
docker compose exec -T forense bash /conf/verificar.sh
cp informes/original.txt caso/evidencia/volatil.txt
docker compose exec -T forense python3 /conf/custodia.py crear evidencia > /dev/null
docker compose exec -T forense bash /conf/firmar.sh
docker compose exec -T forense bash /conf/verificar.sh
```

```salida
2 evidencias registradas
firma: NO VÁLIDA
íntegras: 2 evidencias
manifiesto firmado
firma: válida
íntegras: 2 evidencias
```

Con el manifiesto rehecho las huellas vuelven a coincidir: sin firma, el engaño habría pasado. La firma lo delata. Al final se restaura el original y se firma de nuevo para seguir trabajando.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Huella SHA-256 | Detecta cualquier cambio | No sabes si es el mismo archivo |
| Firma del manifiesto | Impide rehacer las huellas | El que altera también tapa |
| Copia de trabajo | Protege el original | Un descuido destruye la prueba |
| Responsable y hora | Reconstruye por qué manos pasó | La evidencia pierde valor |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver la firma válida y las evidencias íntegras.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Cadena de custodia: evidencia que resiste preguntas», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si la firma nunca es válida, el correo de `firmantes` no coincide con el de `verificar.sh`. En un caso real la llave tiene frase y vive en otro equipo o en un dispositivo físico.

### Tema 3: Disco: recuperar lo borrado y ordenar el tiempo · Experto · 55 min

#### Explicación

Borrar un archivo no borra su contenido. El sistema marca el espacio como libre y quita la entrada del índice. Hasta que algo nuevo lo ocupe, los datos siguen ahí.

**Para qué sirve:** recuperar archivos eliminados y reconstruir en qué orden ocurrieron las cosas.

**Cómo se hace:** se copia el disco completo, bit a bit, en un archivo llamado **imagen**. Sobre ella trabaja The Sleuth Kit: `fls` lista archivos, incluidos los borrados, `icat` extrae uno por su número y `mactime` arma la línea de tiempo.

**Por qué funciona:** estas herramientas leen las estructuras del sistema de archivos directamente, sin pedírselas al sistema operativo, que solo muestra lo vigente. Tiene un límite importante: los discos SSD suelen vaciar por su cuenta los bloques libres (**TRIM**), y ahí lo borrado se pierde en minutos.

#### Ejemplos

```animacion
ciber19-disco
```

**Ejemplo 1 · Una memoria USB que parece inocente**

`incidente/conf/usb.sh`

```bash
#!/bin/bash
# Crea la imagen de una memoria USB de laboratorio: tres archivos, y uno se borra
set -e
export TZ=UTC MTOOLS_SKIP_CHECK=1
img=/caso/evidencia/usb.dd; rm -f $img; truncate -s 16M $img
mkfs.fat -F 16 -n AURORA $img > /dev/null
cd "$(mktemp -d)"
printf 'nombre,correo\nCliente Uno,uno@aurora.example\nCliente Dos,dos@aurora.example\nmarca: campania-7\n' > clientes.csv
echo 'comprar café' > notas.txt
echo 'turnos de diciembre' > turnos.txt
touch -d '2026-12-23 14:05' notas.txt; touch -d '2026-12-23 14:20' clientes.csv; touch -d '2026-12-23 14:40' turnos.txt
for f in notas.txt clientes.csv turnos.txt; do mcopy -m -i $img $f ::$f; done
mdel -i $img ::clientes.csv
```

**Nombres que aparecen aquí por primera vez:**

- `mkfs.fat`: formatea un disco o una imagen de disco en formato FAT; borra lo que hubiera.
- `mdel`: borra un archivo dentro de una imagen de disco FAT.

```bash
docker compose exec -T forense bash /conf/usb.sh
echo 'Lo que ve un usuario:'
docker compose exec -T forense bash -c 'mdir -b -i evidencia/usb.dd ::'
echo 'Lo que ve el análisis:'
docker compose exec -T forense bash -c 'fls -r evidencia/usb.dd | grep -E "^r/r.*(txt|csv)"'
```

```salida
Lo que ve un usuario:
::/notas.txt
::/turnos.txt
Lo que ve el análisis:
r/r 4:	notas.txt
r/r * 5:	_lientes.csv
r/r 6:	turnos.txt
```

El asterisco marca el archivo borrado. Le falta la primera letra porque FAT borra así: cambia ese carácter por una marca y deja el resto intacto.

**Ejemplo 2 · Recupéralo y ordena los hechos**

```bash
docker compose exec -T forense bash -c 'mkdir -p trabajo; n=$(fls -r evidencia/usb.dd | grep "lientes.csv" | grep -oE "[0-9]+:" | tr -d ":"); icat -r evidencia/usb.dd $n > trabajo/recuperado.csv; cat trabajo/recuperado.csv'
echo 'Línea de tiempo (creación y modificación):'
docker compose exec -T forense bash -c 'TZ=UTC fls -r -m / evidencia/usb.dd > trabajo/cuerpo.txt; TZ=UTC mactime -b trabajo/cuerpo.txt -d -y 2>/dev/null | grep -E "txt|csv" | grep ",m" | cut -d, -f1,2,3,8'
```

```salida
nombre,correo
Cliente Uno,uno@aurora.example
Cliente Dos,dos@aurora.example
marca: campania-7
Línea de tiempo (creación y modificación):
2026-12-23T14:05:00Z,14,m..b,"/notas.txt"
2026-12-23T14:20:00Z,94,m..b,"/_lientes.csv (deleted)"
2026-12-23T14:40:00Z,20,m..b,"/turnos.txt"
```

El archivo volvió completo. La línea de tiempo dice que la lista de clientes se escribió a las 14:20, entre los otros dos. FAT guarda la hora local sin zona, por eso se anota siempre cuál usaba el equipo.

**Ejemplo 3 · ¿Dónde más está la marca?**

`incidente/conf/campania.yar`

```text
rule campania_7
{
    meta:
        descripcion = "Marca vista en el proceso oculto del servidor"
        caso = "AURORA-2026-017"
    strings:
        $marca = "campania-7"
    condition:
        $marca
}
```

```bash
docker compose exec -T forense yara -r /conf/campania.yar evidencia
docker compose exec -T forense yara -r /conf/campania.yar trabajo
docker compose exec -T servidor bash -c 'yara /conf/campania.yar $(pgrep -o -f "^/tmp/.sesion-x")' | cut -d' ' -f1
```

```salida
campania_7 evidencia/usb.dd
campania_7 trabajo/recuperado.csv
campania_7
```

YARA busca patrones en archivos y también en la memoria de un proceso. La misma marca aparece en la memoria USB y en el programa oculto del servidor: dos evidencias que parecían ajenas quedan unidas. Eso es un **indicador de compromiso**, y se busca en el resto de los equipos.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Imagen completa | Incluye el espacio libre | Copias solo los archivos visibles |
| `fls` | Lista también lo borrado | Crees que la USB tenía dos archivos |
| `icat` | Extrae por número, no por nombre | No llegas a lo eliminado |
| Regla YARA | Busca la marca en todos lados | Tratas cada equipo como un caso aislado |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. El usuario ve dos archivos y el análisis, tres.
2. Ejecuta el Ejemplo 2. Debes leer los dos clientes de prueba.
3. Rompe y comprueba: copia la imagen a `trabajo/usada.dd` y escribe dentro un archivo grande con `mcopy`. Repite `icat` sobre esa copia: el contenido cambia, porque el espacio se reutilizó. Por eso un equipo con evidencia no se sigue usando.

**Si no ves eso:** si `fls` no muestra el asterisco, vuelve a crear la imagen con `usb.sh`. Como `usb.dd` es evidencia nueva, `verificar.sh` dirá `NO REGISTRADA`: es correcto, y se resuelve creando y firmando el manifiesto otra vez.

### Tema 4: Capstone: contener, limpiar, recuperar e informar · Experto · 80 min

#### Explicación

Ya sabes qué pasó. Ahora se actúa, y el orden importa: si limpias antes de contener, quien entró vuelve; si contienes apagando, pierdes evidencia.

**Para qué sirve:** cerrar el incidente de forma demostrable y dejar a la organización mejor de lo que estaba.

**Cómo se hace:** se **aísla** el equipo de la red sin apagarlo, se compara con su versión original para listar todo lo que cambió, se reconstruye desde una fuente limpia y se comprueba. Limpiar a mano deja siempre la duda de qué se te escapó.

**Por qué funciona:** **Purple Team** significa que quien ataca y quien defiende trabajan juntos. Cada paso del incidente se convierte en una pregunta: ¿lo habríamos visto?, ¿con qué?, ¿cuánto tardamos? Las respuestas son la lista de mejoras.

#### Ejemplos

```animacion
ciber19-cierre
```

**Ejemplo 1 · Contener sin apagar**

```bash
docker network disconnect aurora-incidente_red aurora-incidente-servidor-1
docker compose exec -T forense curl -s -m 3 http://servidor/ > /dev/null || echo 'red: aislado'
docker compose exec -T servidor pgrep -c -f '^/tmp/.sesion-x' | sed 's/^/procesos sospechosos aún en memoria: /'
```

```salida
red: aislado
procesos sospechosos aún en memoria: 1
```

Aislado y con la memoria intacta. En una empresa se hace moviendo el equipo a una red de cuarentena desde el conmutador o desde la herramienta de protección de equipos.

**Ejemplo 2 · Qué cambió frente al original**

```bash
docker diff aurora-incidente-servidor-1 | grep -E '^[AC] /(etc/cron.d/|etc/passwd$|home/|var/www/html/|tmp/)' | grep -vE '/\.(bash|profile)' | sort
```

```salida
A /etc/cron.d/actualizador
A /home/soporte2
C /etc/passwd
C /var/www/html/index.html
```

`A` es agregado y `C`, cambiado. Esta lista solo existe porque hay un original conocido. En un servidor tradicional la dan herramientas de integridad como AIDE, instaladas **antes** del incidente.

**Ejemplo 3 · Erradicar y recuperar desde una fuente limpia**

```bash
docker compose up -d --force-recreate servidor > informes/recuperacion.log 2>&1
sleep 2
docker compose exec -T servidor bash /conf/recolectar.sh > caso/trabajo/despues.txt
docker compose exec -T forense curl -s http://servidor/
for senal in '(deleted)' soporte2 actualizador; do echo "$senal: antes $(grep -c -F "$senal" caso/evidencia/volatil.txt), después $(grep -c -F "$senal" caso/trabajo/despues.txt)"; done
```

```salida
Aurora: página oficial
(deleted): antes 1, después 0
soporte2: antes 1, después 0
actualizador: antes 2, después 0
```

La misma recolección del Tema 1 prueba que el servidor volvió limpio. Falta lo que ningún comando hace por ti: cambiar las claves que ese equipo conocía y corregir la puerta de entrada. Sin eso, el incidente se repite.

**Ejemplo 4 · El informe, con los datos de la evidencia**

`incidente/conf/informe.py`

```python
"""Genera el informe del caso a partir de la evidencia, sin copiar datos a mano."""
import json, pathlib, re

caso = pathlib.Path("/caso")
volatil = (caso / "evidencia/volatil.txt").read_text()
man = json.loads((caso / "manifiesto.json").read_text())
inicio = re.search(r"^\s*\d+\s+\d+\s+root\s+(.+?\d{4}) \S*sesion-x", volatil, re.M)[1]
recogida = re.search(r"hora UTC: (\S+)", volatil)[1]

texto = f"""# Informe de incidente {man['caso']}

**Resumen para la dirección:** se cambió la página web, se dejó un programa oculto y dos formas de volver a entrar.
El servidor se aisló, se reconstruyó desde una versión limpia y se comprobó. En la captura no se ven conexiones de salida activas.

| Momento (UTC) | Hecho | Evidencia |
|---|---|---|
| {inicio} | Arranca un programa que se borra a sí mismo | volatil.txt, programa.bin |
| {recogida} | Se recoge la evidencia volátil | manifiesto.json |

## Hallazgos y técnicas ATT&CK
- Programa oculto con nombre engañoso (T1036, enmascaramiento; T1070.004, borrado de archivos)
- Tarea programada `actualizador` (T1053.003, persistencia con cron)
- Cuenta `soporte2` (T1136.001, creación de cuenta local)
- Página principal modificada (T1491, desfiguración)

## Qué no se sabe
- Cómo entraron: el laboratorio no conserva registros anteriores al hecho.

## Mejoras
| Acción | Responsable | Plazo |
|---|---|---|
| Alertar cuando cambie /etc/passwd o /etc/cron.d | Detección | 7 días |
| Enviar los registros a un servidor central | Infraestructura | 15 días |
| Rotar todas las claves que conocía el servidor | Seguridad | hoy |

## Evidencias
""" + "".join(f"- `{n}`: SHA-256 `{d['sha256'][:16]}…`, {d['bytes']} bytes\n" for n, d in man["evidencias"].items())
(caso / "informe.md").write_text(texto)
print(texto[texto.index("## Hallazgos"):texto.index("## Mejoras")].strip())
```

```bash
docker compose exec -T forense python3 /conf/custodia.py crear evidencia
docker compose exec -T forense bash /conf/firmar.sh
docker compose exec -T forense python3 /conf/informe.py
```

```salida
3 evidencias registradas
manifiesto firmado
## Hallazgos y técnicas ATT&CK
- Programa oculto con nombre engañoso (T1036, enmascaramiento; T1070.004, borrado de archivos)
- Tarea programada `actualizador` (T1053.003, persistencia con cron)
- Cuenta `soporte2` (T1136.001, creación de cuenta local)
- Página principal modificada (T1491, desfiguración)

## Qué no se sabe
- Cómo entraron: el laboratorio no conserva registros anteriores al hecho.
```

Un buen informe dice también lo que **no** se sabe. Escribir una suposición como si fuera un hecho es la forma más rápida de perder credibilidad.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Aislar sin apagar | Frena el avance y conserva memoria | Pierdes evidencia o sigue el daño |
| Comparar con el original | Lista todo lo que dejaron | Limpias lo que viste, no lo que hay |
| Reconstruir | Parte de algo conocido | Queda la duda para siempre |
| Lecciones con responsable y plazo | Convierte el incidente en mejora | El mismo caso vuelve en tres meses |

#### Comprueba que funciona

1. Abre `caso/informe.md` y léelo como si fueras de la dirección: el resumen debe entenderse sin saber de tecnología.
2. Rompe y comprueba: corre `simular.sh` otra vez y, en lugar de reconstruir, solo termina el programa con `pkill -f '^/tmp/.sesion-x'`. Repite la recolección: la cuenta y la tarea siguen ahí. Eso es limpiar a medias.
3. Al terminar, apaga todo con `docker compose down`. Conserva la carpeta `caso`.

**Si no ves eso:** si `docker network disconnect` no encuentra la red, mira su nombre con `docker network ls`. Si el informe falla, falta la evidencia del Tema 1 o el manifiesto.

**Tu entrega final:** la carpeta `caso` con evidencia, manifiesto firmado e informe. Súmale el informe de pentest del Módulo 11, las reglas del Módulo 13 y el antes y después del Módulo 14. Juntos muestran el ciclo completo: encontrar, detectar, proteger y responder.

**Para ir más allá:** [NIST SP 800-61, respuesta a incidentes](https://csrc.nist.gov/pubs/sp/800/61/r3/final) · [The Sleuth Kit](https://www.sleuthkit.org/) · [YARA](https://yara.readthedocs.io/) · [Volatility 3](https://github.com/volatilityfoundation/volatility3) · [RFC 3227, recolección de evidencia](https://www.rfc-editor.org/rfc/rfc3227)

### Tema 5: Defensa, detección temprana y recuperación ante ransomware · Experto · 40 min

#### Explicación

El **ransomware** cifra archivos del disco para impedir la operación y exigir un rescate. La defensa se apoya en tres pilares: reducir el radio de impacto (segmentación y mínimo privilegio), **detección temprana** mediante archivos canario y medición de entropía de Shannon, y **respaldos inmutables 3-2-1** probados periódicamente.

Un archivo de texto plano tiene entropía cercana a 4 bits por byte; los datos cifrados o comprimidos se acercan al máximo de 8. Detectar ese salto junto con la alteración de un archivo canario permite aislar el equipo antes de perder más carpetas.

#### Ejemplos

```animacion
ciber19-ransomware
```

Este laboratorio defensivo trabaja solo sobre una carpeta temporal propia (`lab_ransom`), simula el salto de entropía escribiendo bytes aleatorios en un archivo de prueba y restaura desde un respaldo separado verificando SHA-256.

`detector_ransomware.py`

```python
import hashlib, math, os, pathlib, shutil

def entropia(datos):
    if not datos: return 0.0
    freq = [datos.count(b) / len(datos) for b in set(datos)]
    return -sum(p * math.log2(p) for p in freq)

def sha256(ruta):
    return hashlib.sha256(pathlib.Path(ruta).read_bytes()).hexdigest()[:12]

base = pathlib.Path("lab_ransom")
backup = pathlib.Path("backup_inmutable")
shutil.rmtree(base, ignore_errors=True); shutil.rmtree(backup, ignore_errors=True)
base.mkdir(); backup.mkdir()

(base / "reporte.txt").write_text("Ventas diarias: 120 unidades en bodega norte.\n" * 20)
(base / "_canario.txt").write_text("CANARIO-NO-MODIFICAR")
shutil.copy2(base / "reporte.txt", backup / "reporte.txt")
huella_ok = sha256(backup / "reporte.txt")

def inspeccionar():
    e = entropia((base / "reporte.txt").read_bytes())
    canario_ok = (base / "_canario.txt").read_text() == "CANARIO-NO-MODIFICAR"
    if e > 7.2 or not canario_ok:
        return f"ALERTA (entropia={e:.2f}, canario_intacto={canario_ok})"
    return f"NORMAL (entropia={e:.2f}, canario_intacto={canario_ok})"

print("Antes:", inspeccionar())
(base / "reporte.txt").write_bytes(os.urandom(1024))
(base / "_canario.txt").write_text("ALTERADO")
print("Incidente:", inspeccionar())
shutil.copy2(backup / "reporte.txt", base / "reporte.txt")
print("Restaurado SHA256 coincide:", sha256(base / "reporte.txt") == huella_ok)
```

```bash
python3 detector_ransomware.py
```

```salida
Antes: NORMAL (entropia=4.00, canario_intacto=True)
Incidente: ALERTA (entropia=7.80, canario_intacto=False)
Restaurado SHA256 coincide: True
```

#### Comprueba que funciona

1. Ejecuta `python3 detector_ransomware.py` y verifica que detecta el salto de entropía (`7.80`), dispara `ALERTA` y restaura el archivo con la misma huella SHA-256.
2. **Rompe y comprueba · 2 min:** sustituye `os.urandom(1024)` por texto normal (`b"Actualizacion rutinaria\n" * 40`) y deja intacto `_canario.txt`. El detector debe permanecer en `NORMAL` sin falsas alarmas.

**Si no ves eso:** recuerda que un archivo `.zip` o `.jpg` legítimo también tiene entropía alta; por eso los detectores reales combinan entropía con archivos canario y tasa de renombres por segundo.

### Tema 6: Ingeniería inversa defensiva de binarios (strings, objdump y análisis estático) · Experto · 45 min

#### Explicación

Cuando aparece un ejecutable desconocido durante un incidente, nunca lo ejecutes directamente en tu equipo. El **análisis estático** extrae pistas sin correr ni una instrucción: `file` identifica la arquitectura, `sha256sum` calcula su huella, `strings` lista cadenas legibles (URLs, rutas, mensajes) y `nm` o `objdump -d` muestran símbolos e instrucciones.

Los binarios reales suelen pasar por `strip` para borrar la tabla de símbolos y dificultar la lectura; herramientas interactivas como Ghidra completan el análisis cuando los símbolos ya no están.

#### Ejemplos

```animacion
ciber19-reversing
```

Compila una muestra inofensiva propia con un indicador de laboratorio (`.invalid`) e inspecciónala sin ejecutarla.

`muestra_lab.c`

```c
#include <stdio.h>
const char *INDICADOR = "http://c2.laboratorio.invalid/ping";
int verificar_licencia(int clave) { return clave == 4242; }
int main(void) {
    printf("muestra lista: %d\n", verificar_licencia(4242));
    return 0;
}
```

```bash
cc -O0 muestra_lab.c -o muestra_lab
strings muestra_lab | grep "laboratorio.invalid"
nm muestra_lab | grep verificar_licencia | awk '{print $3}'
```

```salida
http://c2.laboratorio.invalid/ping
_verificar_licencia
```

#### Comprueba que funciona

1. Compila e inspecciona `muestra_lab` con `strings` y `nm` sin ejecutar el binario; debes ver el indicador de red y la función `verificar_licencia`.
2. **Rompe y comprueba · 2 min:** ejecuta `cp muestra_lab muestra_strip && strip muestra_strip`, luego repite `nm muestra_strip | grep verificar_licencia` y `strings muestra_strip | grep laboratorio.invalid`. El símbolo desaparece de `nm`, pero la cadena sigue visible en `strings`.

**Si no ves eso:** en Linux el símbolo aparece como `verificar_licencia` (sin guion bajo inicial, a diferencia de macOS); si `cc` no existe, instala `build-essential` o Xcode Command Line Tools.

## Autoevaluación del capítulo

```practica
id: cy17-volatilidad
pregunta: Al recolectar evidencia en respuesta a incidentes, ¿en qué orden se captura?
opciones:
- Primero el disco, luego la RAM
- [x] Primero lo más volátil (RAM, conexiones) y luego el disco
- Solo los logs
- El orden no importa
pista: Lo que se pierde al apagar va primero.
paso: La memoria y las conexiones desaparecen al apagar o reiniciar.
paso: Por eso se capturan antes que el disco, que persiste.
```

```practica
id: cy17-firma
pregunta: Alguien altera una evidencia y rehace el manifiesto de huellas. ¿Qué lo delata?
opciones:
- El tamaño del archivo
- La fecha del sistema
- [x] La firma del manifiesto deja de ser válida
- Nada, las huellas coinciden
pista: ¿Qué necesitaría para completar el engaño?
paso: Con el manifiesto nuevo, las huellas vuelven a coincidir.
paso: Rehacer la firma exige la llave privada del analista.
```

```practica
id: cy17-recuperar
pregunta: Terminaste el programa malicioso y la página volvió a la normalidad. ¿Está cerrado el incidente?
opciones:
- Sí, ya no hay síntomas
- [x] No, hay que buscar persistencia y reconstruir desde una fuente limpia
- Sí, si se reinicia el equipo
- Sí, si se bloquea la IP
pista: Recuerda la tarea programada y la cuenta.
paso: Quien entra suele dejar más de un camino para volver.
paso: Reconstruir desde un original conocido elimina también lo que no viste.
```
