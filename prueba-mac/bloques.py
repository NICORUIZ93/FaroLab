import re,sys
s=open(sys.argv[1]).read()
print("PS1=''; PS2=''")
for m in re.finditer(r'^```(bash|sh|zsh)\n(.*?)^```',s,re.M|re.S):
    code=m.group(2); n=s[:m.start()].count('\n')+1
    # los archivos (sesion.sh, verificar.sh, caos.sh, avisar.sh) no se teclean
    if code.startswith(('#!','# se carga con','# manda un aviso')): continue
    print(f"print -r -- \"===== BLOQUE L{n} $(date +%H:%M:%S)\"")
    print(code.rstrip())
    print('print -r -- "===== salida $?"')
