// Indexed 3D mesh, orthographic camera and depth-buffered smooth shading.
const buf=Uint8Array.from(atob(encoded),s=>s.charCodeAt(0)).buffer,N=counts[0],
 src=new Int16Array(buf,0,N*8),ix=new Uint16Array(buf,N*16),
 P=new Float32Array(N*3),normal=new Float32Array(N*3),mat=new Uint8Array(N),
 proj=new Float32Array(N*5),endEyes=3*(counts[1]+counts[2]+counts[3]),endHair=endEyes+3*counts[4],endBun=endHair+3*counts[5],endSkirt=ix.length;
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,
 smooth=(a,b,x)=>{let t=cl((x-a)/(b-a));return t*t*(3-2*t)};
let hemline,outfit,modelH,baseH,visible=[],depth,pixels,activeFabric;
function shape(sex,size,cut,length){
 const [h,w,c,b,g,t,r]=size,[H,W,C,B,G,T,R]=sex?[165,38,90,69,98,55,27]:[178,45,100,85,98,56,32];
 outfit=cut;modelH=h;baseH=H;const chest=c/C-1,mid=b/B-1,hip=g/G-1,leg=t/T-1,arm=r/R-1,shoulder=w/W-1;
 const skirt=cut>1,edge=.36-length*.0031;
 let fabricTop=hemline=.625-length*.00131;
 for(let i=0;i<N;i++){
  let j=i*8+4*sex,k=i*3,x=src[j]/140,y=src[j+1]/140,z=src[j+2]/140,a=src[j+3]/14000,u=y/H,s=x<0?-1:1;
  const waist=smooth(.53,.615,u)*smooth(.717,.615,u),bust=smooth(.61,.72,u)*smooth(.813,.74,u),hips=smooth(.31,.51,u)*smooth(.615,.52,u);
  const shoulderWeight=smooth(.705,.794,u)*smooth(.875,.81,u);
  const delta=.83*(waist*mid+bust*chest+hips*hip)+shoulderWeight*shoulder*.9;
  const l=smooth(.24,.41,u)*smooth(.52,.435,u),cx=s*H*.057;
  let X=x*(1+delta)+(x-cx)*l*leg*.88,Z=z*(1+delta+.82*l*leg);
  const acx=s*(H*(sex?.1:.11)+cl((.8-u)*27,0,8)),az=cl((.65-u)*32,0,6)-2;
  const lift=arm*smooth(.435,.61,u)*smooth(.84,.74,u);
  X=mix(X,x+(x-acx)*lift+s*(.42*(w-W)*smooth(.55,.79,u)+Math.max(0,(g-G)*.15,(b-B)*.165,(c-C)*.12)*smooth(.8,.58,u)),a);
  Z=mix(Z,z+(z-az)*lift,a);
  let type=u>.849||a>.5&&u<.518?0:1;
  if(cut&&type===1&&(u>fabricTop||a>.5||skirt&&u>.556))type=2;
  if(skirt&&u<.58&&u>edge&&a<.5)type=2;
  if(cut===3&&a>.75&&s<0&&u<.74&&u>.5){
   let flare=1+smooth(.745,.515,u)*.88*smooth(.5,.55,u);
   X=acx+(X-acx)*flare-2*(flare-1);Z=az+(Z-az)*flare
  }
  X+=s*2.2*smooth(.39,.025,u);P[k]=X;P[k+1]=y*h/H;P[k+2]=Z;mat[i]=type;
 }
 // Dress panels are a separate three-dimensional shell.
 for(let j=endEyes;j<endBun;j++)mat[ix[j]]=3;
 if(skirt){
 for(let i=ix[endBun];i<N;i++){
  let k=i*3,d=i*8+4*sex,t=src[d+1]/(140*H),u=mix(edge,.612,t),a=Math.atan2(src[d],src[d+2]);
  let waist=smooth(.51,.612,u),fullness=smooth(.53,edge,u);
  let fold=fullness*(Math.sin(a*13+t)*.88+.46*Math.sin(a*21));
  let rad=mix((sex?19.7:20.7)*(1+hip*.84), (sex?13.4:16)*(1+mid*.81),waist);
  let drop=fullness*(cut===3?14:6)+fold;
  P[k]=Math.sin(a)*(rad+drop);
  P[k+2]=Math.cos(a)*(rad*.73+drop*.86+1.1-waist*1.7)-1.2+waist*4;
  P[k+1]=h*u;mat[i]=2
 }}
 visible=[];normal.fill(0);
 for(let j=0;j<(skirt?endSkirt:endBun);j+=3){
  if(!sex&&j>=endHair&&j<endBun)continue;let i=ix[j],k=ix[j+1],l=ix[j+2],a=i*3,d=k*3,e=l*3;
  if(skirt&&j<endEyes&&P[a+1]<h*.57&&Math.min(P[a+1],P[d+1],P[e+1])>h*(edge+.038)&&src[i*8+4*sex+3]<6000)continue;
  let x=P[d]-P[a],y=P[d+1]-P[a+1],z=P[d+2]-P[a+2],xx=P[e]-P[a],yy=P[e+1]-P[a+1],zz=P[e+2]-P[a+2];
  let nx=y*zz-z*yy,ny=z*xx-x*zz,nz=x*yy-y*xx;
  for(let o of [a,d,e]){normal[o]+=nx;normal[o+1]+=ny;normal[o+2]+=nz}
  visible.push(j)
 }
 for(let k=0;k<normal.length;k+=3){
  const f=1/(Math.hypot(normal[k],normal[k+1],normal[k+2])||1);
  normal[k]*=f;normal[k+1]*=f;normal[k+2]*=f
 }
}
function render(width,height,yaw,pitch,zoom,center,colors,tex){
 const len=width*height;
 if(!depth||depth.length!==len){depth=new Float32Array(len);pixels=new Uint8ClampedArray(len*4)}
 depth.fill(-9999);pixels.fill(0);
 let ca=Math.cos(yaw),sa=Math.sin(yaw),cb=Math.cos(pitch),sb=Math.sin(pitch),
 scale=Math.min(width/112,height/center[1])*zoom;
 for(let i=0;i<N;i++){
 let k=i*3,p=i*5,X=P[k],Y=P[k+1]-center[0],Z=P[k+2],z=Z*ca-X*sa;
 proj[p]=width/2+(X*ca+Z*sa)*scale;proj[p+1]=height/2-(Y*cb-z*sb)*scale;proj[p+2]=z*cb+Y*sb;
 let x=normal[k]*ca+normal[k+2]*sa,n=normal[k+2]*ca-normal[k]*sa,y=normal[k+1]*cb-n*sb;
 n=n*cb+normal[k+1]*sb;
 let key=Math.max(0,-.67*x+.57*y+.45*n);
 proj[p+3]=.46+.58*key+.15*y+.16*Math.max(0,x);
 proj[p+4]=Math.pow(Math.max(0,-.39*x+.34*y+.855*n),27)*48+Math.pow(Math.max(0,.92*x+.35*y+.16*n),10)*73;
 }
 for(let j of visible){
 let i=ix[j],a=i*5,b=ix[j+1]*5,c=ix[j+2]*5;
 const ax=proj[a],ay=proj[a+1],bx=proj[b],by=proj[b+1],cx=proj[c],cy=proj[c+1],
 dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay,D=dx*ey-dy*ex;
 if(D>=-.00001)continue;
 const L=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),R=Math.min(width-1,Math.floor(Math.max(ax,bx,cx))),
 U=Math.max(0,Math.ceil(Math.min(ay,by,cy))),V=Math.min(height-1,Math.floor(Math.max(ay,by,cy)));
 const da=ey/D,db=-dy/D,kind=mat[i],col=kind===3?[46,30,23]:colors[kind],fabric=kind===2&&tex;
 for(let y=U;y<=V;y++){
 let u=((L-ax)*ey-(y-ay)*ex)/D,v=((y-ay)*dx-(L-ax)*dy)/D;
 for(let x=L;x<=R;x++,u+=da,v+=db){
 let w=1-u-v;if(u<-.00001||v<-.00001||w<-.00001)continue;
 let q=y*width+x,z=proj[a+2]*w+proj[b+2]*u+proj[c+2]*v;
 if(z<=depth[q])continue;depth[q]=z;
 let light=proj[a+3]*w+proj[b+3]*u+proj[c+3]*v,spec=proj[a+4]*w+proj[b+4]*u+proj[c+4]*v;
 let red=col[0],green=col[1],blue=col[2];
 if(j<counts[1]*3){
 let heightRatio=(P[i*3+1]*w+P[ix[j+1]*3+1]*u+P[ix[j+2]*3+1]*v)/modelH;
 let forearm=src[i*8+(baseH===165?7:3)]>7000;
 if(outfit===1&&!forearm&&heightRatio<.66){
 let base=colors[heightRatio>hemline?2:1];red=base[0];green=base[1];blue=base[2]
 }
 if(heightRatio>.8||forearm&&heightRatio<.56){
 let base=colors[heightRatio>.846||forearm&&heightRatio<.516?0:outfit?2:1];
 red=base[0];green=base[1];blue=base[2]
 }
 }
 if(kind===3){spec*=.23}
 if(kind===0&&P[i*3+1]>modelH*.86){
 let X=Math.abs(P[i*3]*w+P[ix[j+1]*3]*u+P[ix[j+2]*3]*v),Y=(1-(P[i*3+1]*w+P[ix[j+1]*3+1]*u+P[ix[j+2]*3+1]*v)/modelH)*baseH;
 let Z=P[i*3+2]*w+P[ix[j+1]*3+2]*u+P[ix[j+2]*3+2]*v;
 spec*=.34;
 if(j>=counts[1]*3&&j<endEyes){
 let radius=(X-3)**2+(Y-11)**2;
 red=green=blue=radius<.46?35:178
 }else if(Z>8&&X<5.5){
 if(X>1&&Math.abs(Y-9.45-.14*(X-3)**2)<.28){red=62;green=38;blue=23}
 if(Y>16&&Y<17.15&&X<2.2&&Z>10){red=168;green=76;blue=66}
 }
 }
 if(fabric&&j<endEyes&&P[i*3+1]/modelH<.84||fabric&&j>=endBun){
 let X=P[i*3]*w+P[ix[j+1]*3]*u+P[ix[j+2]*3]*v,Y=P[i*3+1]*w+P[ix[j+1]*3+1]*u+P[ix[j+2]*3+1]*v;
 let off=4*(48*(Math.floor(800-Y*2)%80)+Math.floor(480+X*2)%48);
 red=tex[off];green=tex[off+1];blue=tex[off+2]
 }
 q*=4;pixels[q]=red*light+spec;pixels[q+1]=green*light+.86*spec;pixels[q+2]=blue*light+.74*spec;pixels[q+3]=255
 }
 }
 }
 return pixels
}
