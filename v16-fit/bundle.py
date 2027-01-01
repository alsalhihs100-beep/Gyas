from pathlib import Path as P
import base64,zipfile,sys,os
def b64(f):return base64.b64encode(P(f).read_bytes()).decode()
def bundle():
 with zipfile.ZipFile(os.getenv('BASE_APK','../JarrebAI-16.0.apk')) as z:
  html=z.read('assets/index.html').decode()
  P('icon.png').write_bytes(z.read('res/drawable/logo.png'))
 html=html.replace("script-src", "connect-src data:;script-src 'wasm-unsafe-eval'")
 assert '<nav id=rail' in html
 html=html.replace('<nav id=rail',P('room.html').read_text()+'<nav id=rail')
 P('vision.js').write_text('(()=>{'+P('vision_bundle.mjs').read_text().replace('e.crossOrigin="anonymous",','').rsplit('export{',1)[0]+'window.Segmenter=Rc;})();')
 P('weights.js').write_text('window.dressNet=["'+b64('model.tflite')+'","data:application/octet-stream;base64,'+b64('vision_wasm_internal.wasm')+'"];')
 html=html.replace('</html>','')+'<script src="fitting.js"></script></html>'
 P('index.html').write_text(html)
if __name__=='__main__':bundle()
