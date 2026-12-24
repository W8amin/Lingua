#!/usr/bin/env python3
# Importe uniquement les 97 caractères du laboratoire depuis une archive officielle.
import json, sys, zipfile, hashlib, re
from pathlib import Path
import xml.etree.ElementTree as ET
chars='あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんアイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン一二三十人'
archive=Path(sys.argv[1]); digest=hashlib.sha256(archive.read_bytes()).hexdigest()
assert digest=='69a2944ec1183086fdee5ba9c1f48bc306b867480a95b2f337f3203bf50689a3', 'Archive différente de la version r20250816 attendue'
data={}
with zipfile.ZipFile(archive) as z:
 for c in chars:
  name=f'{ord(c):05x}.svg'; matches=[n for n in z.namelist() if n.rsplit('/',1)[-1]==name]; assert len(matches)==1,name
  root=ET.fromstring(z.read(matches[0])); paths=[]; nums=[]
  for e in root.iter():
   if e.tag.endswith('}path') and re.search(r'-s\d+$',e.get('id','')): paths.append((int(e.get('id').rsplit('-s',1)[1]),e.attrib['d']))
   if e.tag.endswith('}text') and (e.text or '').strip().isdigit():
    m=re.fullmatch(r'matrix\(\s*([^)]*)\)',e.get('transform','')); assert m,name
    a=list(map(float,re.split(r'[ ,]+',m[1].strip()))); assert len(a)==6; nums.append((int(e.text),a[4],a[5]))
  paths.sort(); nums.sort(); assert paths and [p[0] for p in paths]==list(range(1,len(paths)+1))==[n[0] for n in nums],name
  assert root.get('viewBox')=='0 0 109 109',name
  data[c]={'paths':[p[1] for p in paths],'labels':[[n[1],n[2]] for n in nums]}
assert len(data)==97
out=Path(__file__).resolve().parents[1]/'src/services/japanese-strokes.js'
out.write_text('// Données adaptées de KanjiVG, Ulrich Apel, CC BY-SA 3.0, r20250816.\nexport const strokeData = '+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
print('97 caractères importés, archive SHA-256 vérifiée.')
