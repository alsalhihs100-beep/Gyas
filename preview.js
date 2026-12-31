// Export the same camera and mesh data as the app, for off-device QA.
const fs=require('fs');
const show=new Function('write',fs.readFileSync('mesh.js','utf8')+'\n'+fs.readFileSync('render.js','utf8')+`
for(let sex of [0,1]){
 shape(sex,sex?[165,38,90,69,98,55,27]:[178,45,100,85,98,56,32]);
 for(let [key,buffer] of Object.entries({P,normal,meta,ix}))write(sex+key,buffer)
}`);
show((p,b)=>fs.writeFileSync('/tmp/man'+p,Buffer.from(b.buffer,b.byteOffset,b.byteLength)));
