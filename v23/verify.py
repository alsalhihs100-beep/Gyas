from zipfile import ZipFile
from pathlib import Path
import base64,json,io
from PIL import Image
apk='JarrebAI-23.0.apk'
with ZipFile(apk) as z:
 assert z.testzip()==None
 assert z.read('assets/index.html')==Path('out.html').read_bytes()
 assert b'sa/gyas/jarrebai/motionlab/Main' in z.read('classes.dex')
 for n in ['rig0.js','rig1.js']:
  x=z.read('assets/'+n);assert x==Path(n).read_bytes()
  b=base64.b64decode(x.split(b'"')[1]);k=20+int.from_bytes(b[12:16],'little')
  j=json.loads(b[20:k]);assert len(j['skins']) and len(j['animations'])==2
  v=j['bufferViews'][j['images'][j['textures'][0]['source']]['bufferView']]
  assert Image.open(io.BytesIO(b[k+8+v['byteOffset']:])).size==(4096,4096)
print('verified')
