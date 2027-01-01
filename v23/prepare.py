from pathlib import Path
from hashlib import sha256
from urllib.request import urlopen
import shutil
pins = {'man-in-t-shirt.glb': '32cab2f58c91be24c973537fa69f7a9f42c156e9981a9c403bc0dce821475e73', 'woman-base-character-rigged.glb': 'ea49ef6644dfcaa503b2e009f37b43cf6b2069501201552dc10a5b5ab1fc8bfa', 'woman-base-character.glb': '64879d3619c4058aa9979c9769853aa88ded878023b0af1ecabc4bf586b2e0af', 'man-in-t-shirt-rigged.glb': 'fd28741177f5dda9942aa444b3035d11d07d80f7b70044445ececb1586d98d5f', 'three.min.js': '3a6602548c758cca4e2762d50e802a5400b4c663b6a638d76a9163598467ded4', 'GLTFLoader.js': '7c5ce2f5cf1e4cbf756bd6e90da538a6fd091a48dd2d2fd50edd7e3294e8af50'}
for filename,digest in pins.items():
 path=Path(filename)
 if not path.exists():
  slug=path.stem
  url=(f'https://grab3d.com/dl/{slug}/{filename}' if filename.endswith('.glb') else
       'https://unpkg.com/three@0.146.0/'+('build/' if filename=='three.min.js' else 'examples/js/loaders/')+filename)
  data=urlopen(url,timeout=120).read()
 else:
  data=path.read_bytes()
 if sha256(data).hexdigest()!=digest: raise ValueError('Checksum mismatch: '+filename)
 if not path.exists(): path.write_bytes(data)
shutil.copyfile('../icon.png','icon.png')
import json,base64,struct
def read(f):
 b=open(f+'.glb','rb').read();k=20+int.from_bytes(b[12:16],'little')
 return json.loads(b[20:k]),b[k+8:]
for i,n in enumerate(['man-in-t-shirt','woman-base-character']):
 a,b=read(n);j,c=read(n+'-rigged')
 def color(t):return t['images'][t['textures'][t['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]['bufferView']
 v=a['bufferViews'][color(a)];p=v.get('byteOffset',0);pic=b[p:p+v['byteLength']]
 blob=bytearray()
 for k,w in enumerate(j['bufferViews']):
  m=w.get('byteOffset',0);chunk=pic if k==color(j) else c[m:m+w['byteLength']]
  w.update(byteOffset=len(blob),byteLength=len(chunk));blob.extend(chunk);blob.extend(b'\0'*(-len(blob)%4))
 j['buffers'][0]['byteLength']=len(blob)
 js=json.dumps(j,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
 glb=struct.pack('<4sIII4s',b'glTF',2,28+len(js)+len(blob),len(js),b'JSON')+js+struct.pack('<I4s',len(blob),b'BIN\0')+blob
 open('rig%d.js'%i,'w').write('unpack("'+base64.b64encode(glb).decode()+'")')
