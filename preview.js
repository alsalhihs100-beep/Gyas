const fs=require('fs');
const draw=new Function('write',fs.readFileSync('mesh.js','utf8')+'\n'+fs.readFileSync('render.js','utf8')+`
let W=1200,H=810,image=new Uint8ClampedArray(W*H*3);
for(let i=0;i<3;i++){
 const sex=i===2?0:1,sz=sex?[165,38,90,69,98,55,27]:[178,45,100,85,98,56,32];
 shape(sex,sz,sex?2:1,86);
 const p=render(400,H,[.29,2.55,-.32][i],0,1,[sz[0]/2,sz[0]+13+(210-sz[0])*.29],[[219,164,124],[65,59,57],sex?[171,75,42]:[49,84,75]]);
 for(let y=0;y<H;y++)for(let x=0;x<400;x++){
 let a=(y*400+x)*4,b=(y*W+i*400+x)*3;
 let fx=(x-200)/200,fy=y/H;
 let shade=12*(fx*fx+fy)-32*Math.exp(-fx*fx*5-Math.pow((fy-(sex?.885:.91))*52,2));
 for(let k=0;k<3;k++)image[b+k]=p[a+3]?p[a+k]:[241,237,230][k]+shade
 }
}
write(image)`);
draw(p=>fs.writeFileSync('preview.rgb',p));
