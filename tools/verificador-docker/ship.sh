#!/bin/bash
# ship.sh <modulo> "<mensaje>": publica un capítulo de Docker ya verificado.
# Si el capítulo cambió desde su última verificación sin fallos, la repite; luego registra las animaciones,
# comprueba tipos con tsc (segundos, en vez de ng build), sincroniza índices, valida y sube a main.
set -e; cd /home/claude/farolab; m=$1; tools/verificador-docker/motor.sh >/dev/null; md=web/public/content/docker/modulo-$m.md
if [ ! -e /tmp/vdock/ok-$(python3 tools/verificador-docker/verif.py $md --sello) ]; then
  python3 tools/verificador-docker/verif.py $md | tail -1 | tee /tmp/r.txt; grep -q "FALLOS: 0" /tmp/r.txt
else echo "verificado (sin cambios desde la última corrida)"; fi
ts=web/src/app/animations/codigo-vivo/docker-m$(printf %02d $m).ts
[ -e $ts ] && python3 tools/verificador-docker/registrar.py $ts
(cd web && npx tsc --noEmit -p tsconfig.app.json) || { echo "tsc FALLA"; exit 1; }; echo "tsc ok"
(cd web && npm run -s sync:indices >/dev/null && npm run -s validate:content 2>&1 | grep -q "0 errores, 0 advertencias") || { echo "validate FALLA"; exit 1; }; echo "validate ok"
git add -A; git -c user.name="Nicolas Ruiz" -c user.email="NICOLASENRIQUERUIZ93@HOTMAIL.COM" commit -qm "$2"
git fetch -q --depth=10 origin main && git rebase -q origin/main && git -c push.negotiate=true push -q origin HEAD:main 2>&1 | grep -v "moved\|new location\|^remote: *$" || true
git log --oneline -1
