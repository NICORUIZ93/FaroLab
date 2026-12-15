import re,sys
s=open(sys.argv[1]).read()
for i,m in enumerate(re.finditer(r'```(ts|html|css|js|scss)\n(.*?)\n```',s,re.S)):
    b=m.group(2)
    if re.search(r'//|<!--|/\*',b): continue
    lines=[l for l in b.split('\n') if l.strip() and not re.match(r'^\s*(import |\}|\)|\];?$|export class \w+ \{\}$)',l)]
    print(f'#{i} [{m.group(1)}] '+' ⏎ '.join(x.strip() for x in lines)[:420])
