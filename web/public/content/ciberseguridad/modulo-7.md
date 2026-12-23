# Módulo 7: Escaneo de puertos y enumeración de servicios con Nmap
**Vienes de:** [Módulo 6: Reconocimiento pasivo y activo: OSINT, DNS y superficie de ataque](/curso/ciberseguridad/6).

**Sigues con:** [Módulo 8: Análisis de vulnerabilidades: CVE, CVSS y validación antes de explotar](/curso/ciberseguridad/8).

**Objetivo:** aprender a escanear con método. Vas a descubrir si un objetivo está vivo, qué puertos tiene abiertos, qué servicio y versión corre en cada uno, y a guardar la evidencia para el informe. Todo con Nmap contra servicios que levantas en tu propio equipo.

**Punto de partida:** los Módulos 5 y 6, con Nmap y Python 3 instalados. El escaneo es reconocimiento activo: deja rastro en el objetivo, así que solo se hace sobre lo autorizado, aquí tu laboratorio en `127.0.0.1`.

**Para practicar:** servicios locales que levantas en segundo plano (un servidor web y uno que anuncia un banner) y los escaneas con Nmap. Cada ejemplo usa su propio puerto y apaga su servicio al terminar. Cada salida se filtró a las líneas estables y se ejecutó de verdad.

## Aprende construyendo

### Tema 1: Las cuatro preguntas y los estados de puerto · Aplicación · 45 min

#### Explicación

Escanear sin método es lento y deja puertos sin ver. El escaneo profesional responde cuatro preguntas en orden: ¿está vivo el objetivo?, ¿qué puertos escucha?, ¿qué versión corre?, ¿qué expone cada servicio?

**Para qué sirve:** saber exactamente qué hay al otro lado antes de tocar nada más, y distinguir un puerto realmente abierto de uno cerrado o filtrado.

**Cómo se hace:** Nmap envía sondas a cada puerto. `-sn` solo comprueba si el host responde; `-p` elige puertos; sin `-p` escanea los 1000 más comunes. Cada puerto queda en un estado: `open` (algo escucha), `closed` (nadie escucha pero el host responde) o `filtered` (un cortafuegos traga la sonda y no se sabe).

**Por qué funciona:** la diferencia entre `closed` y `filtered` es información. `closed` dice «el host está vivo y ese puerto no tiene servicio»; `filtered` dice «hay un cortafuegos en medio». Leer bien el estado evita conclusiones falsas sobre lo que está o no expuesto.

#### Ejemplos

```animacion
ciber7-estados
```

**Ejemplo 1 · ¿Está vivo el objetivo?**

```bash
nmap -sn 127.0.0.1 | grep -o "Host is up"
```

```salida
Host is up
```

La pregunta uno: `-sn` hace un sondeo sin escanear puertos y confirma que el host responde. Si no estuviera vivo, no tendría sentido seguir.

**Ejemplo 2 · Puerto abierto frente a puerto cerrado**

```bash
pkill -f "http.server 8101" 2>/dev/null; sleep 1
python3 -m http.server 8101 --bind 127.0.0.1 >/dev/null 2>&1 &
sleep 2
nmap -n -T4 --max-retries 1 -p 8101,8200 127.0.0.1 | grep -E "^[0-9]+/tcp"
```

```salida
8101/tcp open   ldoms-migr
8200/tcp closed trivnet1
```

Con un servidor escuchando en 8101, ese puerto sale `open`; el 8200, donde no hay nada, sale `closed`. La diferencia la marca que haya o no un servicio detrás.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `-sn` | Comprueba si el host está vivo | Se escanea un objetivo apagado |
| `-p 8101,8200` | Escanea puertos concretos | Nmap tarda en mirar los 1000 |
| estado `open` | Hay un servicio escuchando | — |
| estado `closed` | El host responde, nadie escucha | Se confunde con filtrado |
| `-T4 --max-retries 1` | Escaneo rápido, pocos reintentos | El escaneo tarda de más |

**Ejemplo 3 · Rompe y comprueba: apaga el servicio y vuelve a escanear**

```bash
pkill -f "http.server 8101" 2>/dev/null; sleep 1
nmap -n -T4 --max-retries 1 -p 8101 127.0.0.1 | grep -E "^[0-9]+/tcp"
```

```salida
8101/tcp closed ldoms-migr
```

Al apagar el servidor del puerto 8101 y volver a escanear, ya no hay nada detrás y Nmap lo reporta `closed`. El estado de un puerto describe el momento del escaneo, no una verdad permanente.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `Host is up`.
2. Ejecuta el Ejemplo 2. Debes ver: `8101/tcp open` y `8200/tcp closed`.
3. Rompe y comprueba: ejecuta el Ejemplo 3 con el servidor ya apagado. Debes ver: `8101/tcp closed`.

**Si no ves eso:** si el 8101 sale `closed` en el Ejemplo 2, el servidor no alcanzó a arrancar: sube el `sleep`. Si Nmap pide privilegios para algún tipo de escaneo, usa los de estos ejemplos, que no los requieren.

### Tema 2: Detección de versión y banners · Aplicación · 40 min

#### Explicación

Saber que un puerto está abierto es poco. Lo que importa es qué software corre y en qué versión, porque de ahí salen los fallos conocidos.

**Para qué sirve:** identificar el servicio exacto detrás de un puerto, para buscar después sus vulnerabilidades concretas.

**Cómo se hace:** `-sV` hace que Nmap interrogue al servicio y lea su «banner», el texto de presentación que muchos servicios envían al conectarse. Si el servicio se presenta, Nmap muestra nombre y versión; si no suelta nada útil, lo marca como `tcpwrapped`.

**Por qué funciona:** muchos servicios anuncian su versión en el banner por costumbre. Esa línea le ahorra al atacante adivinar, y por eso ocultarla o falsearla es una medida defensiva. Un puerto abierto que no revela su servicio es, en sí, un hallazgo: acepta conexión pero no dice qué es.

#### Ejemplos

```animacion
ciber7-version
```

**Ejemplo 1 · Un servicio que anuncia su versión en el banner**

`servidor_banner.py`

```python
import socketserver, sys

class Banner(socketserver.BaseRequestHandler):
    def handle(self):
        self.request.sendall(b"220 AuroraFTP 2.3.4 listo\r\n")

class Servidor(socketserver.TCPServer):
    allow_reuse_address = True

if __name__ == "__main__":
    puerto = int(sys.argv[1]) if len(sys.argv) > 1 else 8099
    Servidor(("127.0.0.1", puerto), Banner).serve_forever()
```

```bash
pkill -f "servidor_banner.py 8102" 2>/dev/null; sleep 1
python3 servidor_banner.py 8102 >/dev/null 2>&1 &
sleep 1
printf '' | nc -w 2 127.0.0.1 8102
nmap -sV --version-intensity 2 -n -T4 --max-retries 1 --host-timeout 20s -p 8102 127.0.0.1 | grep -E "^[0-9]+/tcp"
pkill -f "servidor_banner.py 8102" 2>/dev/null
```

```salida
220 AuroraFTP 2.3.4 listo
8102/tcp open  ftp
```

Al conectarte con `nc`, el servicio suelta su banner `220 AuroraFTP 2.3.4 listo`: ahí está, a la vista, la versión. Y Nmap reconoce ese saludo `220` como el de un servicio FTP, así que marca el puerto como `ftp`.

**Ejemplo 2 · Un servicio que no saluda primero**

```bash
pkill -f "http.server 8103" 2>/dev/null; sleep 1
python3 -m http.server 8103 --bind 127.0.0.1 >/dev/null 2>&1 &
sleep 2
nmap -sV --version-intensity 2 -n -T4 --max-retries 1 --host-timeout 20s -p 8103 127.0.0.1 | grep -E "^[0-9]+/tcp"
pkill -f "http.server 8103" 2>/dev/null
```

```salida
8103/tcp open  http    SimpleHTTPServer 0.6 (Python 3.13.18)
```

Un servidor web no saluda al conectarte: espera una petición. Nmap se la envía y lee la cabecera `Server` de la respuesta, de donde salen el nombre y la versión (la tuya mostrará tu versión de Python). Si un servicio no responde a ninguna sonda, o tarda demasiado, Nmap deja el puerto `open` sin versión: anótalo así en el informe, sin adivinar.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `-sV` | Interroga al servicio y lee su banner | Solo se sabe el número de puerto |
| Banner | Texto de presentación con la versión | Nmap no puede identificar el software |
| `--version-intensity 2` | Sondeo de versión rápido | El escaneo tarda mucho más |
| `allow_reuse_address` | Permite reusar el puerto al reiniciar | El puerto queda ocupado un rato |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: el banner `220 AuroraFTP 2.3.4 listo` y el puerto `8102/tcp open  ftp`.
2. Observa que la versión salió del banner, y que Nmap clasificó el servicio como `ftp` por su saludo.
3. Rompe y comprueba: ejecuta el Ejemplo 2. Debes ver: `8103/tcp open  http` con `SimpleHTTPServer` y tu versión de Python. Quita `-sV` y repítelo: ya no aparece la versión.

**Si no ves eso:** si no aparece el banner, el servidor no arrancó a tiempo: sube el `sleep`. Si `nc` no termina, el `-w 2` le pone un límite de espera; confirma que está en el comando.

### Tema 3: Evidencia reproducible y matriz de servicios · Aplicación · 35 min

#### Explicación

Un escaneo que no se guarda hay que repetirlo, y repetir escaneos lentos sobre un objetivo real molesta y levanta alarmas. La evidencia se guarda una vez y se cita muchas.

**Para qué sirve:** dejar el resultado del escaneo en un archivo con formato fijo, para construir con él una matriz de servicios que priorice el siguiente paso.

**Cómo se hace:** `-oN` guarda la salida en texto legible y `-oG` en un formato pensado para `grep`. Con el formato greppable, una línea de `grep` o un script corto extrae los puertos abiertos y arma la matriz sin volver a escanear.

**Por qué funciona:** separar el escaneo (lento, ruidoso) de su análisis (rápido, repetible) es el mismo principio del Módulo 5: la evidencia cruda vive en su archivo y el informe se construye leyéndola. Así un escaneo basta para todo el análisis posterior.

#### Ejemplos

```animacion
ciber7-evidencia
```

**Ejemplo 1 · Guardar el escaneo en dos formatos**

```bash
mkdir -p salidas
pkill -f "servidor_banner.py 8104" 2>/dev/null; sleep 1
python3 servidor_banner.py 8104 >/dev/null 2>&1 &
sleep 1
nmap -sV --version-intensity 2 -n -T4 --max-retries 1 --host-timeout 20s -p 8104,8200 127.0.0.1 -oN salidas/scan.nmap -oG salidas/scan.gnmap >/dev/null
pkill -f "servidor_banner.py 8104" 2>/dev/null
ls salidas
grep -E "^[0-9]+/tcp" salidas/scan.nmap
```

```salida
scan.gnmap
scan.nmap
8104/tcp open   ftp
8200/tcp closed trivnet1
```

Un solo escaneo deja dos archivos: `scan.nmap` para leer y `scan.gnmap` para filtrar. La evidencia queda guardada sin repetir el escaneo.

**Ejemplo 2 · La matriz de servicios desde el formato greppable**

`matriz.py`

```python
import sys

def matriz(ruta):
    with open(ruta) as f:
        for linea in f:
            if "Ports:" not in linea:
                continue
            host = linea.split()[1]
            puertos = linea.split("Ports:")[1]
            for p in puertos.split(","):
                campos = p.strip().split("/")
                if campos[1] == "open":
                    servicio = campos[4] or "desconocido"
                    print(f"{host}:{campos[0]} abierto -> servicio {servicio}")

if __name__ == "__main__":
    matriz(sys.argv[1])
```

```bash
python3 matriz.py salidas/scan.gnmap
```

```salida
127.0.0.1:8104 abierto -> servicio ftp
```

La matriz lee el archivo greppable y lista solo los puertos abiertos con su servicio. De ese archivo salen las prioridades, sin tocar otra vez el objetivo.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `-oN` | Guarda la salida legible | Hay que recordar lo que se vio |
| `-oG` | Guarda un formato para `grep` | El análisis se hace a mano |
| `matriz.py` | Convierte el escaneo en prioridades | La lista de puertos no guía nada |
| Separar escaneo y análisis | Un escaneo sirve muchas veces | Se repiten escaneos lentos |

**Ejemplo 3 · Rompe y comprueba: analizar sin haber guardado**

```bash
rm -f salidas/scan.gnmap
python3 matriz.py salidas/scan.gnmap 2>/dev/null && echo "resultado: la matriz analizó la evidencia" || echo "resultado: sin evidencia que leer, la matriz no pudo analizar"
```

```salida
resultado: sin evidencia que leer, la matriz no pudo analizar
```

Sin el archivo de evidencia, la matriz no tiene qué leer y falla: no se puede analizar lo que no se guardó. Por eso el `-oG` del Ejemplo 1 va siempre en el mismo comando del escaneo.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `scan.gnmap` y `scan.nmap` en `salidas`, y una línea `8104/tcp open`.
2. Ejecuta el Ejemplo 2. Debes ver: `127.0.0.1:8104 abierto -> servicio ...`.
3. Rompe y comprueba: ejecuta el Ejemplo 3. Debes ver: `resultado: sin evidencia que leer, la matriz no pudo analizar`.

**Si no ves eso:** si `matriz.py` no imprime nada en el Ejemplo 2, revisa que el escaneo del Ejemplo 1 encontró al menos un puerto abierto. Si el Ejemplo 3 dice que analizó, confirma que borraste `salidas/scan.gnmap`.

**Para ir más allá:** [Referencia de Nmap](https://nmap.org/book/man.html) · [Estados de puerto en Nmap](https://nmap.org/book/man-port-scanning-basics.html) · [Detección de versiones (-sV)](https://nmap.org/book/vscan.html) · [Formatos de salida de Nmap](https://nmap.org/book/output.html)

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: cy7-estados
pregunta: En Nmap, un puerto "filtered" significa que...
opciones:
- Está abierto y responde
- [x] Un firewall bloquea o descarta la sonda, y Nmap no puede determinar si está abierto
- Está cerrado con certeza
- No existe
pista: Hay algo filtrando entre tú y el puerto.
paso: open responde; closed rechaza claramente.
paso: filtered indica que un firewall descarta la sonda, sin respuesta clara.
```

```practica
id: cy7-version
pregunta: ¿Para qué sirve la detección de versión (-sV) de Nmap?
opciones:
- Para abrir puertos
- [x] Para identificar qué servicio y versión corre en cada puerto, y así buscar sus CVE
- Para explotar
- Para cerrar el firewall
pista: Saber la versión lleva a las vulnerabilidades conocidas.
paso: Un puerto abierto no dice qué software corre.
paso: -sV identifica servicio y versión, base para buscar CVE aplicables.
```
