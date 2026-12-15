#!/bin/bash
# Deja el laboratorio de Floci como en una máquina nueva: sin contenedores de Floci ni de los servicios que lanza, y Floci en pie.
docker rm -f $(docker ps -aq --filter "name=floci" --filter "label=floci") >/dev/null 2>&1
docker rm -f floci >/dev/null 2>&1
docker rm -f $(docker ps -aq --filter "label=floci.service") >/dev/null 2>&1
rm -rf "$HOME/labs/cloud/aurora"; mkdir -p "$HOME/labs/cloud/aurora"
true
