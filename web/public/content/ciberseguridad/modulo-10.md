# Módulo 10: Post-explotación y escalada de privilegios en Linux
**Vienes de:** [Módulo 9: Explotación controlada: inyección de comandos, SQL y credenciales débiles](/curso/ciberseguridad/9).

**Sigues con:** [Módulo 11: Informe profesional de pentest y comunicación de hallazgos](/curso/ciberseguridad/11).

**Objetivo:** aprender qué revisa un atacante después de entrar con un usuario sin privilegios, para encontrar y cerrar tú mismo los caminos que llevan a `root`. Vas a auditar configuraciones peligrosas (sudo permisivo, binarios SUID, tareas `cron` editables y archivos con permisos abiertos) sobre un sistema de prueba que montas en una carpeta, y a endurecerlas.

**Punto de partida:** los Módulos 5 a 9, con Python 3. Esto es la fase defensiva del pentest: cada vector que un atacante usaría para escalar es algo que tú detectas y corriges aplicando el mínimo privilegio. Se trabaja sobre fixtures en una carpeta, nunca sobre el sistema real.

**Para practicar:** un «sistema» de laboratorio hecho de archivos que tú creas (un `sudoers`, binarios con permisos, una tarea `cron`) y auditores en Python que marcan cada configuración peligrosa. Cada salida se ejecutó de verdad.

## Aprende construyendo

### Tema 1: Auditoría de sudo y binarios que escalan · Avanzado · 45 min

#### Explicación

Un fallo web suele dar acceso como un usuario limitado (`www-data`). Lo que convierte ese acceso en control total es una mala configuración de `sudo`.

**Para qué sirve:** encontrar las reglas de `sudo` que permiten a un usuario limitado ejecutar comandos como `root` sin contraseña, que es el camino de escalada más común.

**Cómo se hace:** se lee el archivo `sudoers` y se buscan las reglas `NOPASSWD`. Una regla `NOPASSWD: ALL` da root directo. Pero incluso `NOPASSWD` sobre un solo binario puede ser fatal si ese binario permite ejecutar comandos (como `find`, `less` o `vim`): son los que recopila el proyecto GTFOBins.

**Por qué funciona:** `sudo find . -exec sh \; ` lanza una shell con permisos de root, aunque la regla «solo» autorizara `find`. Por eso no basta con restringir el comando: hay que elegir binarios que no sepan ejecutar otros, o pedir contraseña siempre.

#### Ejemplos

```animacion
ciber10-sudo
```

**Ejemplo 1 · El auditor de reglas sudo**

`sudoers.lab`

```text
root ALL=(ALL:ALL) ALL
%admin ALL=(ALL) ALL
www-data ALL=(ALL) NOPASSWD: /usr/bin/find
operador ALL=(ALL) NOPASSWD: /usr/bin/less
deploy ALL=(ALL) NOPASSWD: ALL
contador ALL=(ALL) /usr/bin/systemctl
```

`audita_sudo.py`

```python
import sys

ESCALABLES = {"find", "less", "vim", "vi", "awk", "nmap", "python3"}

def audita(ruta):
    riesgos = 0
    for linea in open(ruta):
        linea = linea.strip()
        if "NOPASSWD" not in linea:
            continue
        usuario = linea.split()[0]
        permiso = linea.split("NOPASSWD:")[1].strip()
        if permiso == "ALL":
            print(f"[CRITICO] {usuario}: NOPASSWD ALL -> root directo")
            riesgos += 1
        elif permiso.rsplit("/", 1)[-1] in ESCALABLES:
            binario = permiso.rsplit("/", 1)[-1]
            print(f"[ALTO] {usuario}: NOPASSWD {binario} -> ese binario ejecuta comandos como root")
            riesgos += 1
    print(f"riesgos de escalada: {riesgos}")

if __name__ == "__main__":
    audita("sudoers.lab")
```

```bash
python3 audita_sudo.py
```

```salida
[ALTO] www-data: NOPASSWD find -> ese binario ejecuta comandos como root
[ALTO] operador: NOPASSWD less -> ese binario ejecuta comandos como root
[CRITICO] deploy: NOPASSWD ALL -> root directo
riesgos de escalada: 3
```

El auditor marca tres riesgos: `deploy` con root directo, y `www-data` y `operador` con binarios que, aunque autorizados «solo» para una tarea, permiten abrir una shell. El `contador`, con `systemctl` pero **con** contraseña, no se marca.

**Ejemplo 2 · La remediación de cada regla**

`remedia.py`

```python
from audita_sudo import ESCALABLES

REGLAS = [
    ("deploy", "ALL"),
    ("www-data", "/usr/bin/find"),
    ("operador", "/usr/bin/less"),
]

def remedia(reglas):
    for usuario, permiso in reglas:
        if permiso == "ALL":
            print(f"{usuario}: quita NOPASSWD ALL; da solo los comandos concretos y con contraseña")
        else:
            print(f"{usuario}: {permiso.rsplit('/',1)[-1]} escala; usa un comando sin shell o exige contraseña")

if __name__ == "__main__":
    remedia(REGLAS)
```

```bash
python3 remedia.py
```

```salida
deploy: quita NOPASSWD ALL; da solo los comandos concretos y con contraseña
www-data: find escala; usa un comando sin shell o exige contraseña
operador: less escala; usa un comando sin shell o exige contraseña
```

Para cada riesgo hay una acción concreta: ninguna pasa por «confiar» en el usuario. El principio es siempre el mismo, dar el mínimo privilegio que permita la tarea.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Regla `NOPASSWD` | Ejecuta como root sin contraseña | Cualquiera con ese usuario escala |
| Lista `ESCALABLES` | Binarios que abren una shell | Se cree segura una regla fatal |
| `permiso == "ALL"` | Detecta el root directo | El peor caso pasa inadvertido |
| Pedir contraseña | Freno ante un usuario robado | Un acceso limitado llega a root |

**Ejemplo 3 · Rompe y comprueba: un sudoers endurecido**

`sudoers.lab`

```text
root ALL=(ALL:ALL) ALL
%admin ALL=(ALL) ALL
contador ALL=(ALL) /usr/bin/systemctl
```

```bash
python3 audita_sudo.py
```

```salida
riesgos de escalada: 0
```

Sin reglas `NOPASSWD`, el auditor reporta `riesgos de escalada: 0`. Toda regla que quede exige contraseña, así que un usuario robado ya no llega solo a root.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `[CRITICO] deploy`, `[ALTO] www-data`, `[ALTO] operador` y `riesgos de escalada: 3`.
2. Ejecuta el Ejemplo 2. Debes ver: una línea de remediación por cada uno de los tres usuarios.
3. Rompe y comprueba: ejecuta el Ejemplo 3 con el sudoers endurecido. Debes ver: `riesgos de escalada: 0`.

**Si no ves eso:** si no se marca `deploy`, revisa que la comparación es `permiso == "ALL"`. Si falta algún binario, confirma que está en el conjunto `ESCALABLES`.

### Tema 2: SUID, permisos de archivo y cron de root · Avanzado · 50 min

#### Explicación

Más allá de `sudo`, hay otros dos caminos clásicos: un binario con el bit SUID que corre como su dueño (a veces root) y una tarea `cron` de root que ejecuta un script que cualquiera puede editar.

**Para qué sirve:** detectar binarios SUID inesperados y scripts de root modificables por otros, que son escaladas silenciosas.

**Cómo se hace:** se recorren los archivos mirando sus permisos. El bit SUID (`4000`) hace que el programa se ejecute con los privilegios de su dueño, no de quien lo lanza. El bit de escritura para «otros» (`o+w`) permite que cualquiera cambie el archivo. Si un `cron` de root ejecuta un script con ese bit, cualquiera puede poner ahí sus comandos.

**Por qué funciona:** un SUID de root legítimo (como `passwd`) es necesario; uno inesperado suele ser la puerta trasera. Y un script que root ejecuta cada cinco minutos, si lo puede editar otro usuario, es root garantizado para ese usuario. Detectarlos es cuestión de leer permisos con método.

#### Ejemplos

```animacion
ciber10-permisos
```

**Ejemplo 1 · Buscar SUID inesperado y archivos escribibles por todos**

```bash
mkdir -p sistema/bin
echo contenido > sistema/bin/respaldo; chmod 4755 sistema/bin/respaldo
echo contenido > sistema/bin/util; chmod 0755 sistema/bin/util
echo "clave=123" > sistema/config.env; chmod 0666 sistema/config.env
```

`audita_perms.py`

```python
import os, stat, sys

ESPERADOS_SUID = {"passwd", "sudo", "su", "mount"}

def audita(raiz):
    riesgos = 0
    for base, _, archivos in os.walk(raiz):
        for nombre in sorted(archivos):
            ruta = os.path.join(base, nombre)
            modo = os.stat(ruta).st_mode
            if modo & stat.S_ISUID and nombre not in ESPERADOS_SUID:
                print(f"[SUID] {ruta} -> SUID inesperado, posible escalada")
                riesgos += 1
            if modo & stat.S_IWOTH:
                print(f"[ESCRIBIBLE] {ruta} -> lo puede modificar cualquiera")
                riesgos += 1
    print(f"hallazgos: {riesgos}")

if __name__ == "__main__":
    audita("sistema")
```

```bash
python3 audita_perms.py
```

```salida
[ESCRIBIBLE] sistema/config.env -> lo puede modificar cualquiera
[SUID] sistema/bin/respaldo -> SUID inesperado, posible escalada
hallazgos: 2
```

El escáner marca el binario `respaldo` por su bit SUID inesperado y el `config.env` por ser escribible (y legible) por cualquiera. El `util`, con permisos normales, no aparece.

**Ejemplo 2 · Un cron de root que ejecuta un script editable**

```bash
echo "#!/bin/sh" > sistema/bin/tarea.sh; chmod 0777 sistema/bin/tarea.sh
```

`crontab.lab`

```text
*/5 * * * * root sistema/bin/tarea.sh
0 3 * * * root /usr/sbin/logrotate
```

`audita_cron.py`

```python
import os, stat

def escribible(ruta):
    try:
        return bool(os.stat(ruta).st_mode & stat.S_IWOTH)
    except FileNotFoundError:
        return False

def audita(ruta):
    riesgos = 0
    for linea in open(ruta):
        campos = linea.split()
        if len(campos) < 7 or campos[5] != "root":
            continue
        script = campos[6]
        if escribible(script):
            print(f"[CRON] root ejecuta {script}, editable por cualquiera -> escalada")
            riesgos += 1
    print(f"tareas cron peligrosas: {riesgos}")

if __name__ == "__main__":
    audita("crontab.lab")
```

```bash
python3 audita_cron.py
```

```salida
[CRON] root ejecuta sistema/bin/tarea.sh, editable por cualquiera -> escalada
tareas cron peligrosas: 1
```

La tarea que corre como `root` cada cinco minutos usa un script con permisos `0777`: cualquiera puede escribir en él sus propios comandos y root los ejecutará. El `logrotate`, que no es editable, no se marca.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Bit SUID (`4000`) | Correr como el dueño del archivo | Un SUID de root es escalada |
| Lista de SUID esperados | Distingue lo legítimo de lo raro | Se marcan binarios normales del sistema |
| Bit `o+w` | Permite que otros editen el archivo | Un script de root lo cambia cualquiera |
| Cron de `root` + editable | El combo que da escalada segura | Pasa como una tarea inofensiva |

**Ejemplo 3 · Rompe y comprueba: endurecer y volver a auditar**

```bash
chmod 0755 sistema/bin/respaldo
chmod 0600 sistema/config.env
chmod 0700 sistema/bin/tarea.sh
python3 audita_perms.py
python3 audita_cron.py
```

```salida
hallazgos: 0
tareas cron peligrosas: 0
```

Al quitar el bit SUID, cerrar los permisos del `.env` y dejar el script solo para su dueño, los dos auditores reportan cero hallazgos. Cada escalada se cerró con un `chmod`.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `[SUID] sistema/bin/respaldo`, `[ESCRIBIBLE] sistema/config.env` y `hallazgos: 2`.
2. Ejecuta el Ejemplo 2. Debes ver: `[CRON] root ejecuta sistema/bin/tarea.sh ...` y `tareas cron peligrosas: 1`.
3. Rompe y comprueba: ejecuta el Ejemplo 3. Debes ver: `hallazgos: 0` y `tareas cron peligrosas: 0`.

**Si no ves eso:** si el SUID no se detecta, confirma que `chmod 4755` se aplicó (el `4` al inicio pone el bit). Si el cron no se marca, revisa que el script existe y tiene permisos `0777` antes del Ejemplo 3.

### Tema 3: Enumeración ordenada y el informe de hallazgos · Avanzado · 35 min

#### Explicación

Los tres auditores anteriores encuentran escaladas sueltas. Un pentester las reúne en una enumeración ordenada que prioriza qué cerrar primero.

**Para qué sirve:** juntar los hallazgos de todos los frentes en un solo informe con severidad, para que el equipo sepa por dónde empezar.

**Cómo se hace:** un script recorre los frentes (sudo, permisos, cron) y acumula los hallazgos en una lista con su severidad. Al final ordena por severidad y cuenta. Es la misma idea del Módulo 8, aplicada a la escalada local.

**Por qué funciona:** una escalada a root es tan grave como el peor de sus caminos abiertos: basta uno. Por eso el informe ordena por severidad y deja arriba lo que da root directo. Cerrar primero lo crítico reduce el riesgo más rápido.

#### Ejemplos

```animacion
ciber10-informe
```

**Ejemplo 1 · El informe combinado de escalada**

`informe.py`

```python
HALLAZGOS = [
    {"frente": "sudo", "detalle": "deploy NOPASSWD ALL", "severidad": "CRITICO"},
    {"frente": "cron", "detalle": "root ejecuta script 0777", "severidad": "CRITICO"},
    {"frente": "suid", "detalle": "binario respaldo con SUID", "severidad": "ALTO"},
    {"frente": "perms", "detalle": "config.env legible por todos", "severidad": "MEDIO"},
]

ORDEN = {"CRITICO": 0, "ALTO": 1, "MEDIO": 2, "BAJO": 3}

def informe(hallazgos):
    for h in sorted(hallazgos, key=lambda x: ORDEN[x["severidad"]]):
        print(f"{h['severidad']:8s} | {h['frente']:5s} | {h['detalle']}")
    criticos = sum(1 for h in hallazgos if h["severidad"] == "CRITICO")
    print(f"total: {len(hallazgos)} hallazgos, {criticos} críticos")

if __name__ == "__main__":
    informe(HALLAZGOS)
```

```bash
python3 informe.py
```

```salida
CRITICO  | sudo  | deploy NOPASSWD ALL
CRITICO  | cron  | root ejecuta script 0777
ALTO     | suid  | binario respaldo con SUID
MEDIO    | perms | config.env legible por todos
total: 4 hallazgos, 2 críticos
```

El informe deja arriba los dos caminos a root directo (sudo y cron), y debajo los que requieren más pasos. Dos hallazgos críticos marcan la urgencia.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Lista de hallazgos | Reúne todos los frentes | Cada escalada se ve aislada |
| Severidad por hallazgo | Marca cuál da root directo | Todo parece igual de urgente |
| Orden por severidad | Pone lo crítico arriba | Se arregla lo leve primero |
| Conteo de críticos | Resume la urgencia | Falta el titular del informe |

**Ejemplo 2 · Rompe y comprueba: un sistema ya endurecido**

```bash
python3 -c "from informe import informe; informe([])"
```

```salida
total: 0 hallazgos, 0 críticos
```

Con la lista de hallazgos vacía (todo ya corregido en los temas anteriores), el informe no imprime ninguna línea de hallazgo y el total queda en cero: el objetivo de la fase es llegar justo aquí.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: cuatro líneas, con los dos `CRITICO` arriba, y `total: 4 hallazgos, 2 críticos`.
2. Confirma que `sudo` y `cron` (los caminos a root directo) salen antes que `suid` y `perms`.
3. Rompe y comprueba: ejecuta el Ejemplo 2. Debes ver: `total: 0 hallazgos, 0 críticos`.

**Si no ves eso:** si el orden no es por severidad, revisa el diccionario `ORDEN`. Si el conteo de críticos falla, confirma que compara con la cadena `"CRITICO"`.

**Para ir más allá:** [GTFOBins: binarios que escalan](https://gtfobins.github.io/) · [Guía de endurecimiento de Linux (CIS)](https://www.cisecurity.org/benchmark/distribution_independent_linux) · [Permisos y bit SUID](https://www.kernel.org/doc/html/latest/filesystems/) · [Buenas prácticas de sudoers](https://www.sudo.ws/docs/man/sudoers.man/)

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: cy10-suid
pregunta: Un binario con bit SUID de root puede ser peligroso porque...
opciones:
- Ocupa más disco
- [x] Se ejecuta con los privilegios del dueño (root), y si es explotable permite escalar privilegios
- No se puede borrar
- Es más lento
pista: Corre como su dueño, no como quien lo ejecuta.
paso: Un SUID root corre con privilegios de root.
paso: Si ese binario es explotable, el atacante escala a root.
```

```practica
id: cy10-sudo
pregunta: Al auditar escalada de privilegios en Linux, ¿qué comando revela qué puede ejecutar el usuario como root?
texto: sudo -l
pista: Lista los permisos sudo del usuario actual.
paso: Un sudo mal configurado permite escalar.
paso: sudo -l muestra qué comandos puede correr el usuario como root.
```
