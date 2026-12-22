# Módulo 5: Preparación de un pentest profesional: alcance, reglas y laboratorio víctima
**Vienes de:** [Módulo 4: Criptografía aplicada: hashes SHA-256, cifrado simétrico/asimétrico y firmas](/curso/ciberseguridad/4).

**Sigues con:** [Módulo 6: Reconocimiento pasivo y activo: OSINT, DNS y superficie de ataque](/curso/ciberseguridad/6).

**Objetivo:** montar la fase que separa al profesional del improvisado. Vas a levantar tu propia máquina víctima aislada solo en tu equipo, comprobar con herramientas que de verdad no es accesible desde fuera, llevar una bitácora reproducible de la auditoría y escribir un guardián de alcance que impide, por código, tocar un objetivo no autorizado.

**Punto de partida:** los Módulos 0 a 4, un equipo con Docker o Podman y Nmap instalados. Todo el trabajo ocurre contra `127.0.0.1`: nunca contra un sistema que no sea tuyo.

**Para practicar:** una carpeta `aurora-cyber` con el laboratorio víctima (OWASP Juice Shop, una app hecha a propósito con fallos para entrenar de forma legal), una bitácora en Markdown y un pequeño guardián de alcance en Python. Cada salida de este módulo se ejecutó de verdad contra ese laboratorio local.

## Aprende construyendo

### Tema 1: Metodología de 5 fases, alcance y laboratorio víctima aislado · Aplicación · 45 min

#### Explicación

El principiante lanza comandos al azar, sin anotar qué probó ni aislar su objetivo. Al final no puede reproducir nada ni demostrar que actuó dentro de lo permitido.

**Para qué sirve:** tener un objetivo de práctica que es tuyo, encendido solo cuando lo usas y accesible solo desde tu propio equipo, para aprender a atacar sin tocar a nadie más.

**Cómo se hace:** un archivo `docker-compose.yml` describe la víctima y publica su puerto **solo** en `127.0.0.1`, nunca en `0.0.0.0`. Se enciende con `docker compose up -d` y se apaga con `docker compose down`. Después se comprueba con `docker port` y con Nmap que el puerto responde en tu equipo.

**Por qué funciona:** publicar en `127.0.0.1:8085` hace que el sistema operativo solo acepte conexiones del propio equipo; una máquina vecina en la misma red Wi-Fi no puede siquiera abrir el puerto. Así el objetivo vulnerable no se convierte en un riesgo para los demás.

**Las cinco fases de todo pentest profesional:** 1) preparación y alcance, 2) reconocimiento, 3) escaneo y enumeración, 4) análisis de vulnerabilidades y explotación controlada, 5) post-explotación e informe. Este módulo es la fase 1, la que casi nadie hace y la que sostiene a todas las demás.

#### Ejemplos

```animacion
ciber5-laboratorio
```

**Ejemplo 1 · El compose de la víctima, aislado en tu equipo**

```bash
mkdir -p lab-victima docs salidas
ls -d lab-victima docs salidas
```

`lab-victima/docker-compose.yml`

```yaml
services:
  juice-shop:
    image: docker.io/bkimminich/juice-shop:latest
    container_name: aurora-victima-web
    labels:
      farolab.limpiar: "1"
    ports:
      - "127.0.0.1:8085:3000"
    restart: "no"
```

```bash
grep -n "127.0.0.1" lab-victima/docker-compose.yml
docker compose -f lab-victima/docker-compose.yml up -d >/dev/null 2>&1
sleep 1
docker ps --filter name=aurora-victima-web --format "{{.Names}} {{.Status}}" | sed "s/ Up.*/ encendido/"
```

```salida
8:      - "127.0.0.1:8085:3000"
aurora-victima-web encendido
```

La única línea de puerto empieza por `127.0.0.1`. El contenedor queda encendido y listo para las comprobaciones.

**Ejemplo 2 · Comprueba que la víctima solo responde en tu equipo**

```bash
for i in $(seq 1 30); do sleep 2; c=$(curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8085/); [ "$c" = "200" ] && break; done
echo "respuesta en 127.0.0.1:8085 -> $c"
curl -s http://127.0.0.1:8085/ | grep -o "<title>[^<]*</title>"
docker port aurora-victima-web
```

```salida
respuesta en 127.0.0.1:8085 -> 200
<title>OWASP Juice Shop</title>
3000/tcp -> 127.0.0.1:8085
```

La app responde con código 200 en tu equipo y su título es el de OWASP Juice Shop. `docker port` confirma que el puerto 3000 del contenedor está mapeado a `127.0.0.1:8085`, no a `0.0.0.0`: fuera de tu equipo nadie lo ve.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `127.0.0.1:8085:3000` | Publica el puerto solo en tu equipo | El objetivo queda expuesto a la red |
| `restart: "no"` | La víctima no se enciende sola al arrancar | Queda corriendo sin que lo sepas |
| `container_name` | Un nombre fijo para la bitácora | Cada arranque le da un nombre distinto |
| `labels: farolab.limpiar` | Marca el contenedor como de laboratorio | Cuesta distinguir lo de práctica de lo real |
| `docker compose down` | Apaga y borra la víctima al terminar | Se acumulan contenedores vulnerables |

**Ejemplo 3 · Rompe y compara: publicar en toda la red**

`lab-victima/docker-compose.yml`

```yaml
services:
  juice-shop:
    image: docker.io/bkimminich/juice-shop:latest
    container_name: aurora-victima-web
    labels:
      farolab.limpiar: "1"
    ports:
      - "0.0.0.0:8085:3000"
    restart: "no"
```

```bash
docker rm -f aurora-victima-web >/dev/null 2>&1
docker compose -f lab-victima/docker-compose.yml up -d >/dev/null 2>&1
sleep 2
echo "mapeo del puerto:"
docker port aurora-victima-web
docker rm -f aurora-victima-web >/dev/null 2>&1
```

```salida
mapeo del puerto:
3000/tcp -> 0.0.0.0:8085
```

Con `0.0.0.0`, `docker port` muestra que el puerto queda publicado en **todas** las direcciones del equipo, no solo en la tuya: cualquier máquina de la red Wi-Fi podría abrir tu objetivo vulnerable. Por eso un laboratorio siempre se publica en `127.0.0.1`. Restaura el archivo del Ejemplo 1 antes de seguir.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: una línea con `127.0.0.1` y `aurora-victima-web encendido`.
2. Ejecuta el Ejemplo 2. Debes ver: `respuesta en 127.0.0.1:8085 -> 200`, el título `OWASP Juice Shop` y un mapeo `127.0.0.1:8085`.
3. Rompe y comprueba: ejecuta el Ejemplo 3. Debes ver que `docker port` reporta `0.0.0.0:8085`, señal de que el objetivo quedaría expuesto a la red.

**Si no ves eso:** si `docker compose` no existe, usa `podman compose` o `podman-compose`. Si el código no llega a 200, la imagen aún está arrancando: Juice Shop tarda unos segundos; vuelve a ejecutar el bucle de espera.

### Tema 2: Bitácora reproducible y manejo de evidencias · Aplicación · 30 min

#### Explicación

Un hallazgo sin evidencia cruda es una opinión. Un pentest profesional se juzga por si otra persona puede repetir cada paso y llegar al mismo resultado.

**Para qué sirve:** dejar por escrito qué autorizaron, qué comando lanzaste y qué respondió el objetivo, con la salida guardada en un archivo aparte que nadie retoca.

**Cómo se hace:** una bitácora en Markdown con fecha, alcance autorizado y una tabla de hallazgos; y una carpeta `salidas/` donde cada comando guarda su salida cruda con `tee`, de modo que la bitácora apunta al archivo y no copia el texto a mano.

**Por qué funciona:** separar el relato (la bitácora) de la evidencia (los archivos de salida) evita el error más común, que es resumir mal lo que pasó. Si la salida vive en su archivo, el informe final se arma sobre hechos, no sobre memoria.

#### Ejemplos

```animacion
ciber5-bitacora
```

**Ejemplo 1 · La bitácora con su alcance autorizado**

`docs/bitacora-objetivo-01.md`

```markdown
# Bitácora de auditoría — Objetivo 01 (local)

- Alcance autorizado: 127.0.0.1:8085 (aurora-victima-web)
- Fuera de alcance: cualquier otra IP o puerto
- Objetivo: inventariar la superficie web y documentar remediación
- Carpeta de evidencias: ./salidas/

## Hallazgos

| ID | Fase | Hallazgo | Evidencia |
|----|------|----------|-----------|
```

```bash
head -4 docs/bitacora-objetivo-01.md
```

```salida
# Bitácora de auditoría — Objetivo 01 (local)

- Alcance autorizado: 127.0.0.1:8085 (aurora-victima-web)
- Fuera de alcance: cualquier otra IP o puerto
```

La bitácora declara, antes de tocar nada, qué está autorizado y qué no. Esa frase es lo que te protege legalmente.

**Ejemplo 2 · Guardar evidencia cruda y enlazarla**

```bash
docker compose -f lab-victima/docker-compose.yml up -d >/dev/null 2>&1
for i in $(seq 1 30); do sleep 2; c=$(curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8085/); [ "$c" = "200" ] && break; done
curl -s -D salidas/cabeceras-01.txt -o /dev/null http://127.0.0.1:8085/
grep -i "^x-\|^content-type" salidas/cabeceras-01.txt | sort
printf "| H1 | Recon | Cabeceras del servidor capturadas | salidas/cabeceras-01.txt |\n" >> docs/bitacora-objetivo-01.md
tail -1 docs/bitacora-objetivo-01.md
docker compose -f lab-victima/docker-compose.yml down >/dev/null 2>&1
```

```salida
Content-Type: text/html; charset=UTF-8
X-Content-Type-Options: nosniff
X-Frame-Options: SAMEORIGIN
X-Recruiting: /#/jobs
| H1 | Recon | Cabeceras del servidor capturadas | salidas/cabeceras-01.txt |
```

Las cabeceras quedan guardadas en `salidas/cabeceras-01.txt` y la bitácora gana una fila que **apunta** a ese archivo. El informe se construirá leyendo evidencias, no recuerdos.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Alcance autorizado | Define qué puedes tocar | Dudas legales sobre cada paso |
| Tabla de hallazgos | Relato ordenado y con ID | Notas sueltas imposibles de citar |
| `curl -D` a un archivo | Evidencia cruda sin retocar | El hallazgo es solo tu palabra |
| `tee` / `>>` a `salidas/` | Cada comando deja rastro | No se puede reproducir la prueba |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: las primeras líneas de la bitácora con el alcance `127.0.0.1:8085`.
2. Ejecuta el Ejemplo 2. Debes ver: cabeceras del servidor y una fila nueva `| H1 | Recon |` al final de la bitácora.
3. Rompe y comprueba: borra la carpeta `salidas/` con `rm -rf salidas` y vuelve a ejecutar el Ejemplo 2. Debes ver un error de `curl` al no poder escribir el archivo, señal de que la evidencia necesita su carpeta.

**Si no ves eso:** si la bitácora no crece, revisa que estás en `aurora-cyber` y que usas `>>` (añadir) y no `>` (sobrescribir). Si `curl` no guarda cabeceras, crea la carpeta con `mkdir -p salidas`.

### Tema 3: Reglas de combate y un guardián de alcance en Python · Aplicación · 30 min

#### Explicación

El error más caro de un pentester novato es escanear algo que no estaba autorizado. Las «reglas de combate» son los límites acordados; conviene que no dependan solo de tu memoria.

**Para qué sirve:** convertir el alcance autorizado en código, de modo que una herramienta se niegue a tocar un objetivo que no está en la lista.

**Cómo se hace:** un pequeño programa en Python lee una lista de objetivos autorizados y, dado un objetivo, responde «dentro» o «fuera» de alcance. Antes de cualquier escaneo, se consulta al guardián.

**Por qué funciona:** una regla escrita en una lista se puede revisar, versionar y auditar; una regla que vive solo en tu cabeza se olvida justo cuando hay prisa. El guardián hace imposible, por descuido, lanzar un comando contra algo fuera de alcance.

#### Ejemplos

```animacion
ciber5-alcance
```

**Ejemplo 1 · El alcance como archivo y el guardián**

`alcance.txt`

```text
127.0.0.1:8085
127.0.0.1:3000
```

`guardian.py`

```python
import sys

def autorizados(ruta):
    with open(ruta) as f:
        return {linea.strip() for linea in f if linea.strip() and not linea.startswith("#")}

def en_alcance(objetivo, permitidos):
    return objetivo in permitidos

if __name__ == "__main__":
    permitidos = autorizados("alcance.txt")
    objetivo = sys.argv[1]
    if en_alcance(objetivo, permitidos):
        print(f"DENTRO de alcance: {objetivo}")
        sys.exit(0)
    else:
        print(f"FUERA de alcance: {objetivo} — detente")
        sys.exit(1)
```

```bash
python3 guardian.py 127.0.0.1:8085; echo "codigo=$?"
```

```salida
DENTRO de alcance: 127.0.0.1:8085
codigo=0
```

El objetivo autorizado pasa y el programa termina con código 0, la señal de «adelante» para un script.

**Ejemplo 2 · El guardián frena un objetivo no autorizado**

```bash
python3 guardian.py 8.8.8.8:80; echo "codigo=$?"
```

```salida
FUERA de alcance: 8.8.8.8:80 — detente
codigo=1
```

Un objetivo que no está en `alcance.txt` recibe «FUERA de alcance» y el código 1. Un script que empiece con `python3 guardian.py "$objetivo" || exit` se niega a continuar solo.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `alcance.txt` | La lista de lo autorizado, revisable | El permiso vive solo en tu memoria |
| `en_alcance` | La decisión, en una función probable | La regla se repite y se contradice |
| Código de salida 0/1 | Permite encadenar con `\|\|` | El script sigue aunque esté fuera |
| Comentarios con `#` | Anotar por qué entró cada objetivo | No se sabe quién autorizó qué |

**Ejemplo 3 · Rompe y comprueba: encadenar el guardián con un escaneo**

```bash
echo "intento autorizado:"
python3 guardian.py 127.0.0.1:8085 && echo "-> aquí iría el escaneo"
echo "intento no autorizado:"
python3 guardian.py 10.0.0.1:22 && echo "-> aquí iría el escaneo"
echo "fin"
```

```salida
intento autorizado:
DENTRO de alcance: 127.0.0.1:8085
-> aquí iría el escaneo
intento no autorizado:
FUERA de alcance: 10.0.0.1:22 — detente
fin
```

En el primer caso el guardián deja pasar y el escaneo se ejecutaría; en el segundo, el `&&` corta la cadena y el escaneo nunca ocurre. Así el límite legal deja de depender de que te acuerdes.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `DENTRO de alcance: 127.0.0.1:8085` y `codigo=0`.
2. Ejecuta el Ejemplo 2. Debes ver: `FUERA de alcance: 8.8.8.8:80 — detente` y `codigo=1`.
3. Rompe y comprueba: ejecuta el Ejemplo 3. Debes ver que el intento autorizado llega a `-> aquí iría el escaneo`, pero el no autorizado se corta y ese texto no aparece.

**Si no ves eso:** si el guardián siempre deja pasar, revisa que `alcance.txt` tiene un objetivo por línea y que lo comparas con el mismo formato `ip:puerto`. Si `python3` no encuentra `alcance.txt`, confirma que estás en la misma carpeta donde lo creaste.

**Para ir más allá:** [OWASP Juice Shop](https://owasp.org/www-project-juice-shop/) · [OWASP Testing Guide](https://owasp.org/www-project-web-security-testing-guide/) · [Reglas de enfrentamiento en pentest (PTES)](http://www.pentest-standard.org/) · [Documentación de Nmap](https://nmap.org/book/man.html)

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: cy5-alcance
pregunta: ¿Qué documento autoriza y DELIMITA legalmente qué puedes atacar en un pentest?
opciones:
- El informe final
- [x] El alcance y las reglas de combate (Rules of Engagement) acordados por escrito
- El escaneo de Nmap
- La bitácora
pista: Define qué sí y qué no, antes de empezar.
paso: Atacar fuera de lo autorizado es ilegal.
paso: El alcance y las reglas de combate fijan por escrito los límites permitidos.
```

```practica
id: cy5-lab
pregunta: ¿Por qué el laboratorio víctima debe estar AISLADO de la red real?
opciones:
- Para ir más rápido
- [x] Para no afectar sistemas de producción ni a terceros al practicar explotación
- Para ahorrar memoria
- Por estética
pista: La explotación puede causar daño.
paso: Practicar exploits contra producción puede tumbar servicios reales.
paso: Un laboratorio aislado contiene cualquier daño al propio entorno.
```
