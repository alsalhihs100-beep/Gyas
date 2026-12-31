// Indexed 3D mesh, orthographic camera and depth-buffered smooth shading.
const buf=Uint8Array.from(atob(encoded),s=>s.charCodeAt(0)).buffer,N=counts[0],
 src=new Int16Array(buf,0,N*8),ix=new Uint16Array(buf,N*16,counts[1]*3),occlusion=new Uint8Array(buf,N*16+counts[1]*6),
 P=new Float32Array(N*3),normal=new Float32Array(N*3),meta=new Float32Array(N*2),
 proj=new Float32Array(N*5);
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,
 smooth=(a,b,x)=>{let t=cl((x-a)/(b-a));return t*t*(3-2*t)};
let shoulderWidth=38;let offsetX=0,offsetY=0;
let modelH,baseH,visible=[],depth,pixels,selected=0;
const level=[1,.8,.732,.62,.505,.425,.695];
function shape(sex,size){
 const [h,w,c,b,g,t,r]=size,H=sex?165:178;
 // Reference perimeters from intersections of the posed surface with horizontal planes.
 const [W,C,B,G,T,R]=sex?[38,85.63,67.97,90.98,47.87,25]:[45,94.02,75.76,92.03,48.63,29.09];
 modelH=h;baseH=H;shoulderWidth=w;
 const chest=c/C-1,mid=b/B-1,hip=g/G-1,leg=t/T-1,arm=r/R-1,shoulder=w/W-1;
 const sideClearance=Math.max(0,(g-G)*.19,(b-B)*.21,(c-C)*.17,(t-T)*.19)+(r-R)*.095;
 for(let i=0;i<N;i++){
  let j=i*8+4*sex,k=i*3,x=src[j]/140,y=src[j+1]/140,z=src[j+2]/140,a=src[j+3]/14000,u=y/H,s=x<0?-1:1;
  let waist=smooth(.505,.62,u)*smooth(.732,.62,u),bust=smooth(.62,.732,u)*smooth(.804,.732,u),hips=smooth(.425,.505,u)*smooth(.62,.505,u);
  let sw=smooth(.732,.80,u)*smooth(.86,.806,u);
  let delta=waist*mid*.83+bust*chest*.76+hips*hip;
  let l=smooth(.245,.414,u)*smooth(.507,.43,u),cx=s*(sex?9.5:10.4),cz=sex?2.4:.45;
  let X=x*(1+delta+sw*shoulder)+(x-cx)*l*leg,Z=z+(z-1)*delta+(z-cz)*l*leg;
  let acx=s*((sex?21.05:25.1)+cl((.695-u)*40,-4,4)),az=-2.4+cl((.65-u)*30,0,5);
  let lift=arm*.66*smooth(.52,.674,u)*smooth(.815,.707,u);
  let offset=mix(sideClearance*.82,.5*(w-W),smooth(.704,.795,u));
  X=mix(X,x+(x-acx)*lift+s*offset,a);
  Z=mix(Z,z+(z-az)*lift,a);
  X+=s*(2.8*smooth(.4,.11,u)+Math.max(0,t-T)*.13*smooth(.51,.42,u));
  // Keep adult cranial proportions independent from stature.
  let Y=y+(h-H)*mix(u,1,smooth(.74,.86,u));
  X+=s*a*6*smooth(.82,.5,u);
  P[k]=X;P[k+1]=Y;P[k+2]=Z;
  meta[i*2]=a;meta[i*2+1]=occlusion[i*2+sex]/255;
 }
 // Fair the mannequin surface without changing the topology.
 const weighted=new Float32Array(P.length),degree=new Uint16Array(N);
 for(let pass=0;pass<6;pass++){
  weighted.fill(0);degree.fill(0);
  for(let j=0;j<ix.length;j+=3)for(let k=0;k<3;k++){
   let a=ix[j+k],b=3*ix[j+(k+1)%3];degree[a]++;
   for(let q=0;q<3;q++)weighted[3*a+q]+=P[b+q]
  }
  for(let i=0;i<N;i++){
   let y=P[3*i+1]/h,amount=.42*smooth(.27,.45,y)*smooth(.9,.81,y)*(1-.9*meta[2*i]*smooth(.55,.48,y));
   for(let j=0;j<3;j++)P[3*i+j]=mix(P[3*i+j],weighted[3*i+j]/(degree[i]||1),amount)
  }
 }
 visible=[];normal.fill(0);
 for(let j=0;j<ix.length;j+=3){
  let i=ix[j],k=ix[j+1],l=ix[j+2],a=i*3,d=k*3,e=l*3;
  let x=P[d]-P[a],y=P[d+1]-P[a+1],z=P[d+2]-P[a+2],xx=P[e]-P[a],yy=P[e+1]-P[a+1],zz=P[e+2]-P[a+2];
  let nx=y*zz-z*yy,ny=z*xx-x*zz,nz=x*yy-y*xx;
  for(let o of [a,d,e]){normal[o]+=nx;normal[o+1]+=ny;normal[o+2]+=nz}
  visible.push(j)
 }
 // Spread face normals across shared edges to remove high-frequency creases.
 const nb=new Float32Array(normal.length);
 for(let pass=0;pass<2;pass++){
  nb.fill(0);
  for(let j=0;j<ix.length;j+=3){
   let a=ix[j]*3,b=ix[j+1]*3,c=ix[j+2]*3;
   for(let k=0;k<3;k++){
    nb[a+k]+=normal[b+k]+normal[c+k];nb[b+k]+=normal[a+k]+normal[c+k];nb[c+k]+=normal[a+k]+normal[b+k]
   }
  }
  for(let k=0;k<normal.length;k++)normal[k]=normal[k]*.48+nb[k]*.043
 }
 for(let k=0;k<normal.length;k+=3){
  const f=1/(Math.hypot(normal[k],normal[k+1],normal[k+2])||1);
  normal[k]*=f;normal[k+1]*=f;normal[k+2]*=f
 }
}
function render(width,height,yaw,pitch,zoom,center){
 const len=width*height;
 if(!depth||depth.length!==len){depth=new Float32Array(len);pixels=new Uint8ClampedArray(len*4)}
 depth.fill(-9999);pixels.fill(0);
 let ca=Math.cos(yaw),sa=Math.sin(yaw),cb=Math.cos(pitch),sb=Math.sin(pitch),
 scale=Math.min(width/94,height/center[1])*zoom;
 for(let i=0;i<N;i++){
 let k=i*3,p=i*5,X=P[k],Y=P[k+1]-center[0],Z=P[k+2],z=Z*ca-X*sa;
 proj[p]=width*(.5+offsetX)+(X*ca+Z*sa)*scale;proj[p+1]=height*(.5+offsetY)-(Y*cb-z*sb)*scale;proj[p+2]=z*cb+Y*sb;
 let x=normal[k]*ca+normal[k+2]*sa,n=normal[k+2]*ca-normal[k]*sa,y=normal[k+1]*cb-n*sb;
 n=n*cb+normal[k+1]*sb;
 let key=cl(.25-.55*x+.55*y+.51*n);
 const ao=meta[i*2+1];
 proj[p+3]=(.47+.49*key+.12*y+.12*Math.max(0,x))*ao;
 proj[p+4]=(Math.pow(Math.max(0,-.38*x+.38*y+.843*n),23)*29+Math.pow(Math.max(0,.91*x+.36*y+.20*n),8)*87+Math.pow(1-cl(n),4)*21)*ao;
 }
 for(let j of visible){
 let i=ix[j],a=i*5,b=ix[j+1]*5,c=ix[j+2]*5;
 const ax=proj[a],ay=proj[a+1],bx=proj[b],by=proj[b+1],cx=proj[c],cy=proj[c+1],
 dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay,D=dx*ey-dy*ex;
 if(D>=-.00001)continue;
 const L=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),R=Math.min(width-1,Math.floor(Math.max(ax,bx,cx))),
 U=Math.max(0,Math.ceil(Math.min(ay,by,cy))),V=Math.min(height-1,Math.floor(Math.max(ay,by,cy)));
 const da=ey/D,db=-dy/D;
 for(let y=U;y<=V;y++){
 let u=((L-ax)*ey-(y-ay)*ex)/D,v=((y-ay)*dx-(L-ax)*dy)/D;
 for(let x=L;x<=R;x++,u+=da,v+=db){
 let w=1-u-v;if(u<-.00001||v<-.00001||w<-.00001)continue;
 let q=y*width+x,z=proj[a+2]*w+proj[b+2]*u+proj[c+2]*v;
 if(z<=depth[q])continue;depth[q]=z;
 let light=proj[a+3]*w+proj[b+3]*u+proj[c+3]*v,spec=proj[a+4]*w+proj[b+4]*u+proj[c+4]*v;
 const X=P[i*3]*w+P[ix[j+1]*3]*u+P[ix[j+2]*3]*v;
 const Y=P[i*3+1]*w+P[ix[j+1]*3+1]*u+P[ix[j+2]*3+1]*v;
 let wire=.30*(1-smooth(.02,.14,Math.abs(Math.sin(Y*1.09))))+.24*(1-smooth(.02,.1,Math.abs(Math.sin(X*1.2))));
 let red=42+46*wire,green=143+204*wire,blue=145+183*wire;spec*=.38;
 q*=4;pixels[q]=red*light+spec;pixels[q+1]=green*light+.86*spec;pixels[q+2]=blue*light+.74*spec;pixels[q+3]=255
 }
 }
 }
 return pixels
}