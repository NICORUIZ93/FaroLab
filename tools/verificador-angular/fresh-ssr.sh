#!/bin/bash
# fresh-ssr.sh <dir>: proyecto Angular con SSR ya agregado (ng add @angular/ssr), node_modules compartido
d=~/labs/angular/$1; rm -rf $d; mkdir -p $d
(cd ~/labs/angular/ssrbase && tar c --exclude=node_modules --exclude=dist .) | (cd $d && tar x)
ln -sfn ~/labs/angular/verif/node_modules $d/node_modules
