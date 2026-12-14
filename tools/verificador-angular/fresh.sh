#!/bin/bash
# fresh.sh <dir>: proyecto Angular recién generado, con node_modules compartido
d=~/labs/angular/$1; rm -rf $d; cp -r ~/labs/angular/pristine $d; ln -s ~/labs/angular/verif/node_modules $d/node_modules
sed -i "s/pristine/mi-primera-app/g" $d/angular.json $d/package.json $d/src/index.html $d/src/app/app.ts $d/src/app/app.spec.ts 2>/dev/null; true
exit 0
python3 - "$d" <<'P'
import json,sys; p=sys.argv[1]+'/package.json'; j=json.load(open(p)); j['name']='mi-primera-app'; json.dump(j,open(p,'w'),indent=2)
P
