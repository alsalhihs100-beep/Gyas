from pathlib import Path
from hashlib import sha256
from urllib.request import urlopen
import subprocess,os
pins={f:h for h,f in (s.split() for s in Path('pins').read_text().splitlines())}
def obtain(f,url):
 p=Path(f)
 b=p.read_bytes() if p.exists() else urlopen(url, timeout=120).read()
 if sha256(b).hexdigest()!=pins[f]: raise ValueError(f)
 if not p.exists(): p.write_bytes(b)
for item in 'org/smali/smali/2.5.2 org/smali/dexlib2/2.5.2 org/smali/util/2.5.2 org/antlr/antlr/3.5.2 org/antlr/antlr-runtime/3.5.2 org/antlr/stringtemplate/3.2.1 com/beust/jcommander/1.64 com/google/guava/guava/27.1-android'.split():
 _,name,v=item.rsplit('/',2)
 obtain(name+'.jar',f'https://repo.maven.apache.org/maven2/{item}/{name}-{v}.jar')
for path in ['vision_bundle.mjs','wasm/vision_wasm_internal.js','wasm/vision_wasm_internal.wasm']:
 obtain(Path(path).name,'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/'+path)
obtain('model.tflite','https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite')
base='../JarrebAI-16.0.apk'
if sha256(Path(os.getenv('BASE_APK',base)).read_bytes()).hexdigest()!=pins[base]:raise ValueError('Expected the original 16.0 APK')
subprocess.run(['java','-cp','*','org.jf.smali.Main','assemble','src','-o','classes.dex'],check=True)
from bundle import bundle
bundle()
