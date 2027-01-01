// Adapted from Gyas render.js 5.4
function mannequin(sex,values){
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

}
const h=values[0]/.8
shape(sex,[h,...values.slice(1)])
const geometry=new THREE.BufferGeometry()
geometry.setAttribute('position',new THREE.BufferAttribute(P,3))
geometry.setIndex(new THREE.BufferAttribute(ix,1))
geometry.computeVertexNormals()
const object=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:0x8874bb,side:THREE.DoubleSide,roughness:.44}))
object.scale.setScalar(1/h)
return object
}
