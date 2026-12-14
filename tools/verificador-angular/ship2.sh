#!/bin/bash
# ship2.sh <modulo> "<mensaje>": verifica de nuevo todos los ejemplos, valida y sube
set -e; cd /home/claude/farolab; m=$1
pkill -f "http.server 4301" || true; tools/verificador-angular/fresh.sh vv
CONF=${CONF:-production} python3 tools/verificador-angular/verif.py web/public/content/angular/modulo-$m.md ~/labs/angular/vv 2>&1 | tail -1 | tee /tmp/r.txt
grep -q "diferencias=0" /tmp/r.txt
(cd web && npm run -s validate:content 2>&1 | grep -q "0 errores, 0 advertencias") || { echo "validate FALLA"; exit 1; }; echo "validate ok"
git add -A; git -c user.name="Nicolas Ruiz" -c user.email="NICOLASENRIQUERUIZ93@HOTMAIL.COM" commit -qm "$2"
git fetch -q --depth=10 origin main && git rebase -q origin/main && git -c push.negotiate=true push origin HEAD:main 2>&1 | tail -1
