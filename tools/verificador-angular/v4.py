# uso: python3 v4.py modulo.md datos.json   datos: {anim: {"rows":[...], "rompe":"...", "img":"opcional md de imagen"}}
import re,sys,json
p,dp=sys.argv[1],sys.argv[2]; s=open(p).read(); data=json.load(open(dp))
TAB="\n\n**Entiende cada pieza antes de programar:**\n\n| Pieza | Por qué existe | Qué se rompe si falta |\n|---|---|---|\n"
for anim,d in data.items():
    if 'rows' not in d: continue
    a=f"```animacion\n{anim}\n```"
    assert s.count(a)==1,anim
    add=(f"\n\n{d['img']}" if d.get('img') else "")+TAB+"\n".join(d['rows'])+"\n"
    s=s.replace(a,a+add)
parts=re.split(r'(\n(?=### Tema ))',s); out=[]
for part in parts:
    m=re.search(r'```animacion\n(.+)\n```',part)
    if m and m.group(1) in data and data[m.group(1)].get('rompe') and '#### Comprueba que funciona' in part:
        head,comp=part.split('#### Comprueba que funciona')
        nums=re.findall(r'^(\d+)\. ',comp,re.M); n=int(nums[-1])+1 if nums else 1
        step=f"{n}. **Rompe y comprueba · 2 min:** {data[m.group(1)]['rompe']}\n\n"
        assert comp.count('**Si no ves eso:**')==1,m.group(1)
        comp=comp.replace('**Si no ves eso:**',step+'**Si no ves eso:**'); part=head+'#### Comprueba que funciona'+comp
    out.append(part)
s=''.join(out); open(p,'w').write(s)
print(p.split('/')[-1],'tablas',s.count('Entiende cada pieza'),'rompe',s.count('Rompe y comprueba'),'temas',s.count('\n### Tema '))
