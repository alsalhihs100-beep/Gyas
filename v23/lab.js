const T=THREE,r=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true}),s=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,12)
r.outputEncoding=T.sRGBEncoding;r.setPixelRatio(Math.min(1.8,devicePixelRatio));cam.position.z=4
s.add(new T.HemisphereLight(0xfffbf6,0xe7d2c2,.68))
function light(x,y,z,p,color){let l=new T.DirectionalLight(color,p);l.position.set(x,y,z);s.add(l)}
light(-3,4,4,.76,0xfff0de);light(3,2,-4,1.3,0xfffcfe);light(4,1,3,.25,0xe5efff)
let root,mix,model,sex=0,yaw=0,zoom=1,mode=0,rest=[],busy=true,last=0,active
function resize(){r.setSize(innerWidth,innerHeight);frameCamera()}
function frameCamera(){
 let h=Math.max(.66,.255*innerHeight/innerWidth)/zoom,w=h*innerWidth/innerHeight
 Object.assign(cam,{top:h,bottom:-h,left:-w,right:w});cam.position.y=Math.min(.927,.5+Math.max(0,.635-h)*.88);cam.updateProjectionMatrix()
 shadow.style.opacity=zoom>1.01?0:1;shadow.style.top=48+25/h+'%'
}
window.onresize=resize;resize()
function pose(){root.rotation.y=0;
 root.updateMatrixWorld(true)
 for(let side of ['Right','Left']){
  let arm=root.getObjectByName(side+'Arm'),parent=arm.parent.getWorldQuaternion(new T.Quaternion())
  let turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),(side==='Left'?-1:1)*(sex?(styleId>=0?.30:.382):.42))
  arm.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent))
 }
}
function setMode(i){
 if(busy||measuring)return
 mode=i;mix.stopAllAction();rest.forEach(([b,p,q])=>{b.position.copy(p);b.quaternion.copy(q)})
 if(i===1||i===2){active=mix.clipAction(model.animations.find(a=>a.name===(i===1?'walk':'run')));active.play()}
 else pose()
 zoom=i===3?4.5:1;yaw=0;frameCamera();[home,walk,run,face].forEach((b,j)=>b.classList.toggle('on',i===j))
}
function fail(){msg.hidden=false;msg.textContent='تعذّر تحميل الشخصية • اضغط لإعادة المحاولة';msg.onclick=()=>location.reload()}
function unpack(raw){
 let data=atob(raw),bytes=new Uint8Array(data.length);for(let i=0;i<data.length;i++)bytes[i]=data.charCodeAt(i)
 new T.GLTFLoader().parse(bytes.buffer,'',g=>{
 model=g;root=new T.Group();root.add(g.scene);s.add(root);mix=new T.AnimationMixer(g.scene)
 let height=sex?1.68:1.78;root.scale.setScalar(1/height);rest=[]
 root.traverse(o=>{
  if(o.isBone)rest.push([o,o.position.clone(),o.quaternion.clone()])
  if(!o.isMesh)return
  bindFit(o,height);o.frustumCulled=false;let m=o.material;m.side=T.FrontSide;m.map.anisotropy=4
  m.onBeforeCompile=sh=>{
   if(sex)sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',`
    if(gown<0. || py>.832 || py<.45 || abs(localP.x)>.156){
      #include <normal_fragment_maps>
    }else{
      vec3 softN=normalize(normalMatrix*vec3(localP.x*6.55,clamp((py-.704)*4.,-.16,.3), (localP.z/1.68-.012)*14.));
      normal=normalize(mix(normal,softN,.62*(1.-smoothstep(.68,.752,py))+.36));
    }
   `.replace('normalMatrix*','mat3(viewMatrix)*mat3(gownRot)*'))
   if(sex){sh.uniforms.gownRot={value:root.matrixWorld};sh.fragmentShader='uniform mat4 gownRot;\n'+sh.fragmentShader}

   sh.vertexShader='varying vec3 localP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n localP=position;')
   sh.uniforms.skinTint=skinTint;sh.uniforms.hairTint=hairTint;sh.fragmentShader="uniform vec3 skinTint; uniform vec3 hairTint;\n"+sh.fragmentShader;sh.uniforms.gown=styleNum;sh.uniforms.dye=dressColor;sh.fragmentShader='uniform float gown;uniform vec3 dye;varying vec3 localP;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   vec3 rgb=diffuseColor.rgb;
   float gray=dot(rgb,vec3(.26,.62,.12));
   float py=localP.y/${height};
   bool cloth=${sex?'(py>.052 && py<.812+min(.019,localP.x*localP.x*3.4) && (py<.43 || abs(localP.x)/1.68<max(.091,.465-.54*py) || py>.705+.45*(abs(localP.x)/1.68-.13)))':'(py<.839 && (rgb.b>rgb.r*.78 || py<.095))'};
   if(cloth)diffuseColor.rgb=${sex?'vec3(.013,.015,.021)*(.79+.4*gray)':'vec3(.037,.041,.05)*pow(gray+.005,.52)'};
   ${sex?`
   if(gown>=0.){
    float x=localP.x/1.68;float ax=abs(x);
    bool arm=py>.425&&ax>max(.095,.465-.54*py);
    float neck=gown<.5?.804-.274*x:gown<1.5?.733+min(.086,ax*1.22):gown<2.5?.799:gown<3.5?.82:.766+.013*sin(30.*ax);
    if(!arm && py>(gown<.5?.119:gown>2.5&&gown<3.5?.213:.053) && py<.608)discard;
    diffuseColor.rgb=rgb;
    if(!arm && py<.09)diffuseColor.rgb=rgb;
    if((!arm&&py>.5&&py<neck) || (arm&&py>.551&&py<min(neck,.815)&&gown<3.5) || (arm&&py>.69&&py<neck&&gown>3.5)){
      diffuseColor.rgb=dye;
    }else if(py>.732&&py<.839&&ax<.089&&rgb.g>rgb.r*.56){diffuseColor.rgb=vec3(.86,.51,.35);}
    if(py<.045&&(abs(py-.018)<.004||abs(py-.039)<.003))diffuseColor.rgb=vec3(.01);
   }`:""}
   bool headHair=py>.935 || (py>.83 && rgb.r<.17 && localP.z<.01);
   if(headHair) diffuseColor.rgb*=hairTint;
   else if(py>.839 || (!cloth && gown<0. && rgb.r>rgb.b*1.3) || (gown>=0. && py>.43 && py<.50)) diffuseColor.rgb*=skinTint;
   `)
  }
 })
 busy=false;msg.hidden=true;swap.disabled=false;setupView();window.ready=true
 },fail)
}
function load(i){
 busy=true;window.ready=false;sex=i;swap.disabled=true;msg.hidden=false;swap.textContent='الأفتار'
 if(root){s.remove(root);mix.stopAllAction();root.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(let v of Object.values(o.material))if(v?.isTexture)v.dispose();o.material.dispose()}});root=mix=model=active=null;rest=[]}
 let tag=document.createElement('script');tag.src='rig'+i+'.js';tag.onload=()=>tag.remove();tag.onerror=fail;document.body.append(tag)
}
[home,walk,run,face].forEach((b,i)=>b.onclick=()=>setMode(i))
let pts=new Map(),tap=false,startX,startY
function distance(){let [a,b]=pts.values();return Math.hypot(a.x-b.x,a.y-b.y)}
cv.onpointerdown=e=>{if(measuring||busy)return;pts.set(e.pointerId,e);cv.setPointerCapture(e.pointerId);tap=pts.size===1;startX=e.x;startY=e.y}
cv.onpointermove=e=>{let p=pts.get(e.pointerId);if(!p)return;let d=pts.size===2?distance():0;pts.set(e.pointerId,e)
 if(Math.hypot(e.x-startX,e.y-startY)>5)tap=false
 if(d>3){zoom=T.MathUtils.clamp(zoom*distance()/d,1,5.5);frameCamera()}else if(pts.size===1)yaw+=(e.x-p.x)*4/innerWidth}
cv.onpointerup=e=>{if(measuring||busy)return;pts.delete(e.pointerId);if(tap&&zoom>1.1)setMode(0);else if(tap&&e.y<innerHeight*.29)setMode(3)}
cv.onpointercancel=e=>{tap=false;pts.delete(e.pointerId)}
function render(t){requestAnimationFrame(render);if(busy||measuring||t-last<(mode===0||mode===3?55:31))return
 let dt=Math.min(.07,(t-last)/1000);last=t
 if(mode===1||mode===2)mix.update(dt)
 else {let spine=root.getObjectByName('Spine');if(spine)spine.scale.y=1+.005*Math.sin(t*.002)}
 root.rotation.y=yaw;r.render(s,cam)
}

let styleId=0,garment=null
const palette=[0xfae2ac,0x00372c,0x050a29,0xd49489,0x4a0013],dressColor={value:new T.Color(palette[0])},styleNum={value:0}
function releaseDress(){if(!garment)return;root.remove(garment);garment.traverse(x=>{if(x.isMesh){x.geometry.dispose();x.material.dispose()}});garment=null}
function wear(i){
 if(busy||!sex||measuring)return
 releaseDress();styleId=i;styleNum.value=i;dressColor.value.set(palette[Math.max(0,i)]).convertSRGBToLinear()
 rack.hidden=i<0;controls.hidden=i>=0;wardrobe.textContent=i<0?'غرفة التجربة':'عودة';swap.hidden=i>=0
 setMode(0)
 if(i<0)return
 for(let b of rack.children)b.classList.toggle('picked',+b.dataset.id===i)
 garment=new T.Group();root.add(garment);garment.scale.setScalar(1.68)
 let seed=2027
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 const {sin,cos,pow,PI}=Math,tau=2*PI
 const silk=new T.MeshStandardMaterial({color:new T.Color(palette[i]).convertSRGBToLinear(),side:T.DoubleSide,roughness:[.44,.27,.62,.57,.32][i],metalness:.04})
 function mesh(coords,idx,mat,colors){
 fitFabric(coords);let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(coords,3));g.setIndex(idx);if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();let m=new T.Mesh(g,mat);garment.add(m);return m}
 function surface(f,n,h,mat=silk){
 let coords=[],idx=[]
 for(let j=0;j<=h;j++)for(let k=0;k<=n;k++){
  coords.push(...f(k/n,j/h));if(j&&k){let b=j*(n+1)+k;idx.push(b-n-2,b-1,b,b-n-2,b,b-n-1)}
 }
 return mesh(coords,idx,mat)}
 function trim(f,n,w){
 let pts=[],idx=[],colors=[]
 for(let k=0;k<n;k++){
 let a=rand()*tau,dx=cos(a),dz=sin(a),[x,y,z]=f(rand()),l=w*(.48+rand()*.7),bend=(rand()-.5)*w*.8
 let c=new T.Color([0xeebd60,0xffdf9b,0xfff7d4,0xf7cf76,0xffedaa][k%5]).convertSRGBToLinear()
 for(let j=0;j<=5;j++){
 let t=j/5,r=l*t*(.94-.34*t),b=bend*t*t,v=w*.046*(1-.96*t),Y=y+l*(t*(randSeed(k)-.08)-1.05*t*t)
 let q=pts.length/3
 for(let sign of [-1,1]){pts.push(x+dx*r-dz*(b+v*sign),Y+sign*v*.6,z+dz*r+dx*(b+v*sign));colors.push(c.r,c.g,c.b)}
 if(j)idx.push(q-2,q-1,q,q,q-1,q+1)
 }}
 mesh(pts,idx,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),colors)}
 function randSeed(k){return .12+1.32*(sin(k*823.7)*.5+.5)}
 const hem=[.119,.042,.052,.213,.04][i],flare=[-.009,.091,.043,.127,.137][i]
 const spline=new T.CatmullRomCurve3([[.078,.058,-.004],[.091,.062,-.01],[.111,.076,-.019],[.122,.08,-.025],[.125,.077,-.025],[.12,.071,-.023],[.117,.067,-.023],[.116,.066,-.024],[.117,.065,-.025],[.119,.065,-.026],[.121,.065,-.027],[.12,.064,-.027],[.12,.064,-.027]].map(x=>new T.Vector3(...x)))
 function skirt(u,t,extra=0){
 let a=u*tau,y=.622-(.622-hem)*t,p=spline.getPoint(Math.min(1,(.622-y)/.60))
 let h=Math.max(0,(.57-y)/(.57-hem)),pleat=sin(a*(i===3?36:13)+1.2*t)
 let fold=(i===3?.014:.004)*pleat*pow(t,.9)+.0017*sin(a*7+2*t)*t
 let drape=flare*pow(h,i===4?4:1.45)+fold+extra
 return [(p.x+drape)*sin(a),y+.003*t*t*pleat,p.z+(p.y+drape*.78)*cos(a)]}
 surface(skirt,192,74)
 if(i===0){
 trim(u=>skirt(u,1,.001),4700,.046)
 function cape(u,t){
 let w=.024+.097*sin(t*2.3)+.008*t,dx=.008*sin(t*5)
 let y=.803-.688*t+.012*sin(PI*u)*(1-t)
 return [-.103+dx+(u-.63)*w-.021*t,y, .018+.026*t-.05*Math.exp(-Math.pow((t-.51)/.071,2))*Math.pow(1-u,2)+.011*cos(4*PI*u+t*1.4)+.012*sin(u*PI)-.05*pow(1-t,12)]}
 function depth(u,t){return .078+.045*sin(PI*t)-.05*pow(1-t,16)-.05*Math.exp(-Math.pow((t-.51)/.071,2))*Math.pow(1-u,2)}
 surface(cape,44,85)
 surface((u,t)=>{let p=cape(0,t);p[2]-=u*depth(0,t);p[0]-=.017*sin(u*PI);return p},16,85)
 surface((u,t)=>{let p=cape(u,t);p[2]-=depth(u,t);return p},44,85)
 trim(u=>cape(0,.45+u*.55),1750,.038)
 trim(u=>cape(u,1),580,.031)
 trim(u=>[-.156+.032*cos(u*tau),.517+.012*cos(u*tau),.004+.031*sin(u*tau)],880,.028)
 }
 if(i===1||i===3)surface((u,t)=>skirt(u,t*.059,.0035),144,5,new T.MeshStandardMaterial({color:new T.Color(palette[i]).convertSRGBToLinear(),roughness:.3,metalness:.22,side:T.DoubleSide}))
 if(i===1)surface((u,t)=>[.064+.016*u-.082*t+.009*sin(t*7),.61-.326*t+.014*u,.031+.053*sin(PI*t*.75)+.006*sin(u*PI*3)],26,50)
}

