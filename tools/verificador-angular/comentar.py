# uso: comentar.py modulo.md notas.json  ·  notas: {"<n bloque>": [["texto de la línea", "comentario"], ...]}
# Inserta comentarios de intención en su propia línea, con la sangría de la línea objetivo.
# En ts nunca dentro de un template literal: si la línea cae dentro, el comentario va antes del inicio del template.
import re,sys,json
p,nj=sys.argv[1:3]; s=open(p).read(); notas=json.load(open(nj))
ms=list(re.finditer(r'```(ts|html|css|js|scss)\n(.*?)\n```',s,re.S))
out=[];last=0;n_ok=0
for i,m in enumerate(ms):
    out.append(s[last:m.start(2)]); body=m.group(2); last=m.end(2)
    if str(i) not in notas: out.append(body); continue
    lang=m.group(1); L=body.split('\n')
    # estado de template literal por línea (ts/js)
    dentro=[];st=False;inicio=[];ini=None
    for idx,l in enumerate(L):
        dentro.append(st); inicio.append(ini)
        n=l.count('`')
        if n%2==1:
            st=not st; ini=idx if st else None
    ins={}
    for pat,com in notas[str(i)]:
        cand=[k for k,l in enumerate(L) if pat in l]
        assert cand,(p,i,pat)
        k=cand[0]
        if lang in('ts','js') and dentro[k]: k=inicio[k]
        ind=re.match(r'\s*',L[k]).group(0)
        c=f'{ind}// {com}' if lang in('ts','js') else (f'{ind}<!-- {com} -->' if lang=='html' else f'{ind}/* {com} */')
        ins.setdefault(k,[]).append(c); n_ok+=1
    nuevo=[]
    for k,l in enumerate(L):
        nuevo+=ins.get(k,[]); nuevo.append(l)
    out.append('\n'.join(nuevo))
out.append(s[last:]); open(p,'w').write(''.join(out)); print(p.split('/')[-1],'comentarios',n_ok)
