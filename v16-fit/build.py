"""Offline APK assembly for the single-activity Jarreb WebView shell."""
import struct,os,hashlib,zlib,zipfile,io
from cryptography.hazmat.primitives.serialization import pkcs12,Encoding,PublicFormat
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives import hashes
def I(*v):return struct.pack('<%dI'%len(v),*(x&0xffffffff for x in v))
def H(*v):return struct.pack('<%dH'%len(v),*v)
def align(x):return x+b'\0'*(-len(x)%4)
def u(n):return bytes([n]) if n<128 else bytes([128+n%128])+u(n>>7)
pkg='sa.gyas.jarrebai.stable'
versionCode=33
versionName='16.1'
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
 app=tag('application',dict(icon=0x7f010000,label='جرّب AI',theme=0x01030241,allowBackup=False),activity)
 body=tag('manifest',dict(package=pkg,versionCode=versionCode,versionName=versionName),tag('uses-sdk',dict(minSdkVersion=26,targetSdkVersion=34))+app)
 pair=I(idx('android'),ns)
 offsets=[];data=b''
 for s in strings:
  offsets.append(len(data));data+=H(len(s))+s.encode('utf-16le')+H(0)
 base=28+4*len(strings)
 pool=H(1,28)+I(base+len(align(data)),len(strings),0,0,base,0)+I(*offsets)+align(data)
 xml=pool+H(384,8)+I(8+4*len(ids),*ids.values())+node(256,pair)+body+node(257,pair)
 return H(3,8)+I(len(xml)+8)+xml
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
 key,cert,_=pkcs12.load_key_and_certificates(open(os.environ.get('JARREB_KEY','JarrebAI-Release.p12'),'rb').read(),os.environ['JARREB_PASSWORD'].encode())
 if cert.fingerprint(hashes.SHA256()).hex()!=open('release.sha256').read().strip():
  raise ValueError('Wrong release signing certificate')
 if pkg!='sa.gyas.jarrebai.stable' or versionCode<20:raise ValueError('Unexpected application ID or build number')
 buf=io.BytesIO()
 with zipfile.ZipFile(buf,'w',zipfile.ZIP_DEFLATED) as z:
  # Store resource table on a four-byte boundary.
  entry=zipfile.ZipInfo('resources.arsc')
  entry.extra=H(0xffff,0)
  z.writestr(entry,resources())
  z.write('icon.png','res/drawable/logo.png')
  z.writestr('AndroidManifest.xml',manifest());z.write('classes.dex')
  z.write('THIRD_PARTY','assets/THIRD_PARTY')
  for name in ['index.html','fitting.js','vision.js','weights.js','vision_wasm_internal.js']:
   z.write(name,'assets/'+name)
 raw=buf.getvalue();end=raw[-22:];offset=int.from_bytes(end[16:20],'little')
 a,b=raw[:offset],raw[offset:-22]
 sha=lambda v:hashlib.sha256(v).digest()
 lp=lambda v:I(len(v))+v
 Q=lambda x:struct.pack('<Q',x)
 chunks=[v[n:n+1048576] for v in (a,b,end) for n in range(0,len(v),1048576)]
 digest=sha(b'\x5a'+I(len(chunks))+b''.join(sha(b'\xa5'+lp(v)) for v in chunks))
 alg=I(0x103)
 signed=lp(lp(alg+lp(digest)))+lp(lp(cert.public_bytes(Encoding.DER)))+lp(b'')
 sig=key.sign(signed,padding.PKCS1v15(),hashes.SHA256())
 cert.public_key().verify(sig,signed,padding.PKCS1v15(),hashes.SHA256())
 signer=lp(signed)+lp(lp(alg+lp(sig)))+lp(cert.public_key().public_bytes(Encoding.DER,PublicFormat.SubjectPublicKeyInfo))
 value=I(0x7109871a)+lp(lp(signer))
 block=Q(len(value))+value
 size=Q(len(block)+24)
 block=size+block+size+b'APK Sig Block 42'
 open(f'JarrebAI-{versionName}.apk','wb').write(a+block+b+end[:16]+I(offset+len(block))+end[20:])
if __name__=='__main__':apk()
