# Módulo 13: Proyecto final master Linux: suite operativa completa de administración de servidor

**Objetivo:** integrar todo en una herramienta de operación que otra persona pueda usar.

**Vienes de:** [Módulo 12: Control de acceso obligatorio: SELinux y AppArmor](/curso/linux/12).

## Punto de partida

Trabaja en una terminal de Linux (en macOS o Windows, el Ubuntu del [módulo 0](/curso/linux/0)). Este punto de partida recrea los archivos del proyecto; puedes repetirlo cuando quieras.

```bash
mkdir -p ~/labs/linux/aurora-sys && cd ~/labs/linux/aurora-sys
```

`aurora-sys/lab.sh`

```bash
#!/usr/bin/env bash
mkdir -p datos logs scripts docs backups
printf '%s\n' 'id,nombre,categoria,precio,stock' '1,Teclado,Tecnologia,90,12' '2,Mouse,Tecnologia,40,30' '3,Silla,Oficina,150,5' '4,Lampara,Oficina,35,0' '5,Cafetera,Hogar,60,8' > datos/productos.csv
printf '%s\n' '2026-01-10 08:00:01 INFO servidor iniciado' '2026-01-10 08:05:12 WARN disco al 81%' '2026-01-10 08:07:40 ERROR pago rechazado pedido=1001' '2026-01-10 08:09:03 INFO pedido=1002 creado' '2026-01-10 08:12:55 ERROR sin stock producto=4' > logs/aurora.log
echo "lista"
```

```bash
bash lab.sh
```

```salida
lista
```

## Aprende construyendo

### Tema 1: Construir el tablero operativo maestro scripts/23_ops_master.sh · Experto · 60 min

#### Explicación

El proyecto reúne inventario, errores del log, respaldo verificado y auditoría en **un solo comando**.

La regla: si un paso crítico falla, el guion **se detiene** y sale con código distinto de cero. Nada de «todo en verde» falso.

`grep -c` devuelve 1 cuando cuenta cero: ahí sí va `|| true`. En el respaldo y la auditoría, no.

**Entrega:** los guiones, su salida y un README.

#### Ejemplos

```animacion
lxv13-master
```

Primero recrea las tres piezas de módulos anteriores:

```bash
cat > scripts/07_awk_inventario.sh <<'FIN'
awk -F, 'NR > 1 { u += $5; v += $4*$5 } END { print "Unidades: " u " | Valor: $" v }' datos/productos.csv
FIN
cat > scripts/13_backup_checksum.sh <<'FIN'
set -euo pipefail
tar -czf backups/aurora.tar.gz datos logs
(cd backups && sha256sum aurora.tar.gz > aurora.tar.gz.sha256 && sha256sum -c aurora.tar.gz.sha256)
FIN
cat > scripts/22_auditoria_permisos.sh <<'FIN'
set -euo pipefail
malos=$(find datos -name "*.env" -perm /077)
[[ -z "$malos" ]] || { echo "ALERTA permisos inseguros: $malos" >&2; exit 1; }
echo "auditoría OK"
FIN
ls scripts
```

```salida
07_awk_inventario.sh
13_backup_checksum.sh
22_auditoria_permisos.sh
```

`aurora-sys/scripts/23_ops_master.sh`

```bash
set -euo pipefail
echo "== inventario";  bash scripts/07_awk_inventario.sh
echo "== errores en logs: $(grep -c ERROR logs/aurora.log || true)"
echo "== respaldo";    bash scripts/13_backup_checksum.sh
echo "== auditoría";   bash scripts/22_auditoria_permisos.sh
echo "ESTADO FINAL: OK"
```

```bash
bash scripts/23_ops_master.sh
```

```salida
== inventario
Unidades: 55 | Valor: $3510
== errores en logs: 2
== respaldo
aurora.tar.gz: OK
== auditoría
auditoría OK
ESTADO FINAL: OK
```

**Comprueba que falla cuando debe:**

```bash
echo TOKEN=1 > datos/secreto.env; chmod 644 datos/secreto.env
bash scripts/23_ops_master.sh; echo "código $?"
rm datos/secreto.env
bash scripts/13_backup_checksum.sh
```

```salida
== inventario
Unidades: 55 | Valor: $3510
== errores en logs: 2
== respaldo
aurora.tar.gz: OK
== auditoría
ALERTA permisos inseguros: datos/secreto.env
código 1
aurora.tar.gz: OK
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: la primera vez termina en `OK` y la segunda se corta en la auditoría.
2. Añade un paso de puertos con `ss -ltn`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Construir el tablero operativo maestro scripts/23_ops_master.sh», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** ejecuta los guiones desde la raíz del proyecto.

### Tema 2: Documentación operativa (Runbook) y verificación de portafolio · Experto · 45 min

#### Explicación

Un **runbook** dice qué hacer cuando algo falla, para que otra persona pueda actuar sin preguntarte.

Incluye: qué hace el servicio, cómo arrancarlo, cómo saber si está bien, cómo restaurar y a quién avisar.

La prueba: alguien sigue el README desde cero y obtiene lo mismo. No incluyas claves ni datos personales.

#### Ejemplos

```animacion
lxv13-runbook
```

`aurora-sys/README.md`

```markdown
# Tienda Aurora: operación

## Estado
Ejecuta `bash scripts/23_ops_master.sh`. Debe terminar en `ESTADO FINAL: OK`.

## Restaurar
`mkdir -p /tmp/restaurado && tar -xzf backups/aurora.tar.gz -C /tmp/restaurado`

## Si falla la auditoría
Aplica `chmod 600` al archivo que indica la alerta.
```

```bash
for s in $(grep -oE 'scripts/[a-z0-9_]+\.sh' README.md); do [ -f "$s" ] && echo "existe: $s" || echo "FALTA: $s"; done
mkdir -p /tmp/restaurado && tar -xzf backups/aurora.tar.gz -C /tmp/restaurado && diff -r datos /tmp/restaurado/datos && echo "restauración idéntica"
```

```salida
existe: scripts/23_ops_master.sh
restauración idéntica
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Pide a otra persona que siga tu README y anota dónde se atasca.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Documentación operativa (Runbook) y verificación de portafolio», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** este tema usa lo creado en el tema 1.

### Tema 3: Simulacro final de incidente: diagnóstico en 60 segundos · Experto · 45 min

#### Explicación

Ante una alarma, primero **mira** y después actúa. Reiniciar a ciegas borra pistas.

Orden: errores recientes, disco, carga, memoria y puertos.

Anota hora, síntoma, causa y arreglo. Esa nota es el inicio del informe posterior.

#### Ejemplos

```animacion
lxv13-triaje
```

`aurora-sys/scripts/24_triaje_rapido.sh`

```bash
set -euo pipefail
echo "1) Últimos errores:"; grep ERROR logs/aurora.log | tail -n 2
echo "2) Disco:";   df -h . | tail -n 1
echo "3) Carga:";   uptime
echo "4) Memoria:"; free -h | awk 'NR==2 {print "disponible " $7}'
echo "5) Puertos:"; ss -ltnH | awk '{print $4}' | head -n 5
```

```bash
bash scripts/24_triaje_rapido.sh
```

```salida
1) Últimos errores:
2026-01-10 08:07:40 ERROR pago rechazado pedido=1001
2026-01-10 08:12:55 ERROR sin stock producto=4
2) Disco:
overlay         252G   62G   11G  86% /
3) Carga:
 09:36:17 up  6:41,  0 user,  load average: 0.09, 0.20, 0.48
4) Memoria:
disponible 7.2Gi
5) Puertos:
127.0.0.53%lo:53
0.0.0.0:22
127.0.0.54:53
```

#### Comprueba que funciona

1. Ejecuta el ejemplo y cronometra cuánto tardas en leerlo.
2. **Rompe y comprueba · 2 min:** vacía `logs/aurora.log`. `grep` no encuentra nada y `set -e` corta el guion: decide si quieres `|| true`.

**Si no ves eso:** repite `bash lab.sh` para restaurar el log.

## Autoevaluación del capítulo

```practica
id: lx13-true
pregunta: ¿Qué orden de este proyecto necesita || true al contar cero coincidencias?
texto: grep -c
paso: Devuelve 1 si no hay coincidencias.
paso: Respuesta: grep -c.
```

```practica
id: lx13-mirar
pregunta: Ante una alarma, ¿qué se hace antes de reiniciar: mirar o actuar?
texto: mirar
paso: Reiniciar borra pistas.
paso: Respuesta: mirar.
```

## Qué sigue

Has terminado Linux. Sigue practicando con un servidor propio y repite el simulacro cada cierto tiempo.
