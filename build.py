"""Offline APK assembly for the single-activity Jarreb WebView shell."""
import struct,os,hashlib,zlib,zipfile,io
from cryptography.hazmat.primitives.serialization import pkcs12,Encoding,PublicFormat
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives import hashes
def I(*v):return struct.pack('<%dI'%len(v),*(x&0xffffffff for x in v))
def H(*v):return struct.pack('<%dH'%len(v),*v)
def align(x):return x+b'\0'*(-len(x)%4)
def u(n):return bytes([n]) if n<128 else bytes([128+n%128])+u(n>>7)
pkg='sa.gyas.jarrebai'
versionCode=3
def manifest():
 ids=dict(icon=0x1010002,theme=0x1010000,label=0x1010001,name=0x1010003,exported=0x1010010,minSdkVersion=0x101020c,versionCode=0x101021b,versionName=0x101021c,targetSdkVersion=0x1010270,allowBackup=0x1010280)
 strings=list(ids)
 def idx(s):
  if s not in strings:strings.append(s)
  return strings.index(s)
 ns=idx('http://schemas.android.com/apk/res/android')
 def node(t,b):return H(t,16)+I(16+len(b),1,-1)+b
 def tag(name,attrs={},children=b''):
  a=b''
  for k,val in sorted(attrs.items(),key=lambda kv:ids.get(kv[0],0)):
   if isinstance(val,str):typ,x=3,idx(val)
   elif k in ('theme','icon'):typ,x=1,val
   elif isinstance(val,bool):typ,x=18,-int(val)
   else:typ,x=16,val
   a+=I(ns if k in ids else -1,idx(k),x if typ==3 else -1,8+(typ<<24),x)
  head=I(-1,idx(name))
  return node(258,head+H(20,20,len(attrs),0,0,0)+a)+children+node(259,head)
 intent=tag('intent-filter',{},tag('action',{'name':'android.intent.action.MAIN'})+tag('category',{'name':'android.intent.category.LAUNCHER'}))
 activity=tag('activity',dict(name=pkg+'.Main',exported=True),intent)
 app=tag('application',dict(icon=0x7f010000,label='جرب AI',theme=0x01030241,allowBackup=False),activity)
 body=tag('manifest',dict(package=pkg,versionCode=versionCode,versionName='2.0'),tag('uses-sdk',dict(minSdkVersion=26,targetSdkVersion=34))+app)
 pair=I(idx('android'),ns)
 offsets=[];data=b''
 for s in strings:
  offsets.append(len(data));data+=H(len(s))+s.encode('utf-16le')+H(0)
 base=28+4*len(strings)
 pool=H(1,28)+I(base+len(align(data)),len(strings),0,0,base,0)+I(*offsets)+align(data)
 xml=pool+H(384,8)+I(8+4*len(ids),*ids.values())+node(256,pair)+body+node(257,pair)
 return H(3,8)+I(len(xml)+8)+xml
def dex():
 main='L'+pkg.replace('.','/')+'/Main;'
 act='Landroid/app/Activity;';web='Landroid/webkit/WebView;';settings='Landroid/webkit/WebSettings;'
 url='file:///android_asset/index.html'
 methods=[(act,'<init>','V'),(main,'<init>','V'),(act,'onCreate','V','Landroid/os/Bundle;'),(main,'onCreate','V','Landroid/os/Bundle;'),(web,'<init>','V','Landroid/content/Context;'),(web,'getSettings',settings),(settings,'setJavaScriptEnabled','V','Z'),(settings,'setDomStorageEnabled','V','Z'),(web,'loadUrl','V','Ljava/lang/String;'),(act,'setContentView','V','Landroid/view/View;')]
 client=main[:-5]+'Picker;'
 chrome='Landroid/webkit/WebChromeClient;'
 paramsClass=chrome[:-1]+'$FileChooserParams;'
 callback='Landroid/webkit/ValueCallback;'
 intent='Landroid/content/Intent;'
 methods += [(chrome,'<init>','V'),(client,'<init>','V'),
  (web,'setWebChromeClient','V',chrome),
  (client,'onShowFileChooser','Z',web,callback,paramsClass),
  (web,'getContext','Landroid/content/Context;'),
  (paramsClass,'createIntent',intent),
  (act,'startActivityForResult','V',intent,'I'),
  (main,'onActivityResult','V','I','I',intent),
  (paramsClass,'parseResult','[Landroid/net/Uri;','I',intent),
  (callback,'onReceiveValue','V','Ljava/lang/Object;')]
 types=sorted({v for m in methods for v in (m[0],*m[2:])})
 T=types.index
 protos=sorted({m[2:] for m in methods},key=lambda p:tuple(map(T,p)))
 short=lambda p:''.join(('L' if t[0]=='[' else t[0]) for t in p)
 strings=sorted(set(types+['pending']+[m[1] for m in methods]+list(map(short,protos))+[url]))
 S=strings.index
 order=sorted(methods,key=lambda m:(T(m[0]),S(m[1]),protos.index(m[2:])))
 M=lambda n:order.index(methods[n])
 sections=[];pos=112
 for k,items,stride in [(1,strings,4),(2,types,4),(3,protos,12),(4,[callback],8),(5,methods,8),(6,[main,client],32)]:
  sections.append((k,len(items),pos));pos+=len(items)*stride
 data=bytearray()
 def add(k,b):
  off=pos+len(data)
  if sections[-1][0]!=k:sections.append((k,1,off))
  else:sections[-1]=(k,sections[-1][1]+1,sections[-1][2])
  data.extend(b);return off
 stringids=I(*(add(0x2002,u(len(s))+s.encode()+b'\0') for s in strings))
 data.extend(b'\0'*(-len(data)%4))
 params={args:add(0x1001,align(I(len(args))+H(*map(T,args)))) for args in dict.fromkeys(p[1:] for p in protos if len(p)>1)}
 fieldids=H(T(main),T(callback))+I(S('pending'))
 protoids=b''.join(I(S(short(p)),T(p[0]),params.get(p[1:],0)) for p in protos)
 methodids=b''.join(H(T(m[0]),protos.index(m[2:]))+I(S(m[1])) for m in order)
 def code(reg,ins,ops):return add(0x2001,align(H(reg,ins,3,0)+I(0,len(ops))+H(*ops)))
 init=code(1,1,[0x1070,M(0),0,14])
 # v0 WebView, v1 settings/url, v2 true, v3 this, v4 bundle
 create=code(5,2,[0x206f,M(2),0x43,0x22,T(web),0x2070,M(4),0x30,0x106e,M(5),0,0x10c,0x1212,0x206e,M(6),0x21,0x206e,M(7),0x21,0x122,T(client),0x1070,M(11),1,0x206e,M(12),0x10,0x011a,S(url),0x206e,M(8),0x10,0x206e,M(9),3,14])
 # onActivityResult: v2=this, v3=request, v4=result, v5=intent
 result=code(6,4,[0x2054,0,0x38,12,0x2071,M(18),0x54,0x10c,0x2072,M(19),0x10,0x0112,0x215b,0,14])
 pickerInit=code(1,1,[0x1070,M(10),0,14])
 # v3=this, v4=web, v5=callback, v6=params
 picker=code(7,4,[0x106e,M(14),4,0x0c,0x1f,T(main),0x055b,0,0x106e,M(15),6,0x10c,0x1212,0x306e,M(16),0x210,0x20f])
 def class_data(initMethod,constructor,virtual,hasField):
  b=u(0)+u(hasField)+u(1)+u(len(virtual))+(u(0)+u(1) if hasField else b'')
  b+=u(M(initMethod))+u(65537)+u(constructor)
  last=0
  for idx,access,offset in sorted(virtual):
   b+=u(idx-last)+u(access)+u(offset)
   last=idx
  return add(0x2000,b)
 cls=class_data(1,init,[(M(3),4,create),(M(17),4,result)],1)
 cls2=class_data(11,pickerInit,[(M(13),1,picker)],0)
 data.extend(b'\0'*(-len(data)%4))
 mp=pos+len(data)
 sections=[(0,1,0)]+sections+[(0x1000,1,mp)]
 data.extend(I(len(sections))+b''.join(I(*s) for s in sections))
 offsets={k:(n,o) for k,n,o in sections}
 header=I(pos+len(data),112,0x12345678,0,0,mp)+b''.join(I(*offsets.get(k,(0,0))) for k in range(1,7))+I(len(data),pos)
 body=header+stringids+I(*map(S,types))+protoids+fieldids+methodids+I(T(main),1,T(act),0,-1,0,cls,0)+I(T(client),1,T(chrome),0,-1,0,cls2,0)+data
 body=hashlib.sha1(body).digest()+body
 return b'dex\n035\0'+I(zlib.adler32(body))+body
def resources():
 def chunk(kind,head,body):
  return H(kind,len(head)+8)+I(len(head)+len(body)+8)+head+body
 def pool(s):
  return chunk(1,I(1,0,0,32,0),I(0)+align(H(len(s))+s.encode('utf-16le')+H(0)))
 types=pool('drawable')
 keys=pool('logo')
 spec=chunk(0x202,I(1,1),I(0))
 config=I(64)+bytes(60)
 entry=H(8,0)+I(0)+H(8,0x0300)+I(0)
 res=chunk(0x201,I(1,1,88)+config,I(0)+entry)
 pack=chunk(0x200,I(127)+pkg.encode('utf-16le').ljust(256,b'\0')+I(288,1,288+len(types),1,0),types+keys+spec+res)
 return chunk(2,I(1),pool('res/drawable/logo.png')+pack)
def apk():
 key,cert,_=pkcs12.load_key_and_certificates(open('signing.p12','rb').read(),os.environ['JARREB_PASSWORD'].encode())
 buf=io.BytesIO()
 with zipfile.ZipFile(buf,'w',zipfile.ZIP_DEFLATED) as z:
  # Store resource table on a four-byte boundary.
  entry=zipfile.ZipInfo('resources.arsc')
  entry.extra=H(0xffff,0)
  z.writestr(entry,resources())
  z.write('icon.png','res/drawable/logo.png')
  z.writestr('AndroidManifest.xml',manifest());z.writestr('classes.dex',dex())
  html=open('index.html').read()
  for name in ['mesh.js','render.js','studio.js']:
   html=html.replace('<script src="'+name+'"></script>','<script>'+open(name).read()+'</script>')
  z.writestr('assets/index.html',html)
  z.write('cover.jpg','assets/cover.jpg')
 raw=buf.getvalue();end=raw[-22:];offset=int.from_bytes(end[16:20],'little')
 a,b=raw[:offset],raw[offset:-22]
 sha=lambda v:hashlib.sha256(v).digest()
 lp=lambda v:I(len(v))+v
 Q=lambda x:struct.pack('<Q',x)
 digest=sha(b'\x5a'+I(3)+b''.join(sha(b'\xa5'+lp(v)) for v in (a,b,end)))
 alg=I(0x103)
 signed=lp(lp(alg+lp(digest)))+lp(lp(cert.public_bytes(Encoding.DER)))+lp(b'')
 sig=key.sign(signed,padding.PKCS1v15(),hashes.SHA256())
 cert.public_key().verify(sig,signed,padding.PKCS1v15(),hashes.SHA256())
 signer=lp(signed)+lp(lp(alg+lp(sig)))+lp(cert.public_key().public_bytes(Encoding.DER,PublicFormat.SubjectPublicKeyInfo))
 value=I(0x7109871a)+lp(lp(signer))
 block=Q(len(value))+value
 size=Q(len(block)+24)
 block=size+block+size+b'APK Sig Block 42'
 open('JarrebAI-2.0.apk','wb').write(a+block+b+end[:16]+I(offset+len(block))+end[20:])
if __name__=='__main__':apk()
