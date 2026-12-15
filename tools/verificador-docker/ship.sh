#!/bin/bash
# ship.sh <modulo> "<mensaje>": verifica de nuevo el capítulo de Docker, valida y sube a main
set -e; cd /home/claude/farolab; m=$1
python3 tools/verificador-docker/verif.py web/public/content/docker/modulo-$m.md | tail -1 | tee /tmp/r.txt
grep -q "FALLOS: 0" /tmp/r.txt
(cd web && npm run -s sync:indices >/dev/null && npm run -s validate:content 2>&1 | grep -q "0 errores, 0 advertencias") || { echo "validate FALLA"; exit 1; }; echo "validate ok"
git add -A; git -c user.name="Nicolas Ruiz" -c user.email="NICOLASENRIQUERUIZ93@HOTMAIL.COM" commit -qm "$2"
git fetch -q --depth=10 origin main && git rebase -q origin/main && git -c push.negotiate=true push origin HEAD:main 2>&1 | tail -1
