from cryptography import x509
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import padding
from hashlib import sha256,sha1
import zipfile,zlib
def num(b):return int.from_bytes(b[:4],'little')
def part(b):n=num(b)+4;return b[4:n],b[n:]
def verify(path):
 raw=open(path,'rb').read()
 end=raw[-22:];offset=num(end[16:])
 assert raw[offset-16:offset]==b'APK Sig Block 42'
 start=offset-int.from_bytes(raw[offset-24:offset-16],'little')-8
 assert num(raw[start+16:])==0x7109871a
 signer=part(part(raw[start+20:])[0])[0]
 data,rest=part(signer)
 signatures,_=part(rest)
 signature=part(part(signatures)[0][4:])[0]
 digests,rest=part(data)
 cert=x509.load_der_x509_certificate(part(part(rest)[0])[0])
 cert.public_key().verify(signature,data,padding.PKCS1v15(),hashes.SHA256())
 chunks=[raw[:start],raw[offset:-22],end[:16]+start.to_bytes(4,'little')+end[20:]]
 chunks=[v[i:i+1048576] for v in chunks for i in range(0,len(v),1048576)]
 digest=sha256(b'Z'+len(chunks).to_bytes(4,'little')+b''.join(sha256(b'\xa5'+len(c).to_bytes(4,'little')+c).digest() for c in chunks)).digest()
 assert digest==part(part(digests)[0][4:])[0]
 with zipfile.ZipFile(path) as z:
  d=z.read('classes.dex')
  assert num(d[32:])==len(d) and d[12:32]==sha1(d[32:]).digest() and num(d[8:])==zlib.adler32(d[12:])
  assert 'sa.gyas.jarrebai.stable'.encode('utf-16le') in z.read('AndroidManifest.xml')
 return cert.fingerprint(hashes.SHA256())

if __name__=='__main__':
 import sys
 assert len(sys.argv)>1
 for path in sys.argv[1:]:
  assert verify(path).hex()==open('release.sha256').read().strip()
  print(path,'verified')
