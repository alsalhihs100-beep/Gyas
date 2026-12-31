// Section through the current mesh. A taut measuring tape spans shallow concavities.
function section(field){
 if(field<=0)return null;
 let y=modelH*level[field],points=[];
 if(field===1){
  // Trace the back yoke between the two shoulder tips.
  const half=shoulderWidth/2;
  for(let i=-32;i<=32;i++){
   const x=i*half/32;
   let best=Infinity,back=-4;
   const height=y+1.7*(1-(i/32)**2);
   for(let j=0;j<P.length;j+=3){
    if(P[j+2]>0)continue;
    let err=(x-P[j])**2+(height-P[j+1])**2;
    if(err<best){best=err;back=P[j+2]}
   }
   points.push([x,height,back])
  }
  for(let k=0;k<6;k++)points=points.map((p,i)=>[p[0],p[1],.5*p[2]+.25*(points[Math.max(0,i-1)][2]+points[Math.min(64,i+1)][2])]);
  return {points,y,cx:0,cz:-6,width:half*2}
 }
 for(let j=0;j<ix.length;j+=3){
  let a=ix[j],b=ix[j+1],c=ix[j+2];
  if(Math.min(P[3*a+1],P[3*b+1],P[3*c+1])>y||Math.max(P[3*a+1],P[3*b+1],P[3*c+1])<y)continue;
  for(let k=0;k<3;k++){
   const i=ix[j+k],l=ix[j+(k+1)%3],u=i*3,v=l*3;
   if((P[u+1]>y)===(P[v+1]>y))continue;
   const t=(y-P[u+1])/(P[v+1]-P[u+1]),x=mix(P[u],P[v],t);
   if((mix(meta[i*2],meta[l*2],t)>.32)!==(field===6)||field>=5&&x<0)continue;
   points.push([x,y,mix(P[u+2],P[v+2],t)])
  }
 }
 if(points.length<3)return null;
 points.sort((a,b)=>a[0]-b[0]||a[2]-b[2]);
 function chain(ps){
  let hull=[];
  for(let p of ps){
   while(hull.length>1){
    let a=hull[hull.length-2],b=hull[hull.length-1];
    if((b[0]-a[0])*(p[2]-a[2])>(b[2]-a[2])*(p[0]-a[0]))break;
    hull.pop()
   }
   hull.push(p)
  }
  hull.pop();return hull
 }
 let outline=chain(points).concat(chain(points.reverse()));
 let xs=outline.map(p=>p[0]),zs=outline.map(p=>p[2]),cx=(Math.max(...xs)+Math.min(...xs))/2,cz=(Math.max(...zs)+Math.min(...zs))/2;
 let width=Math.max(...xs)-Math.min(...xs);
 let path=outline.map(([x,y,z])=>[cx+(x-cx)*1.035,y,cz+(z-cz)*1.035]);
 return {points:path,y,cx,cz,width}
}
const fmt=x=>x.toFixed(2);
let grips=[],targets=[];
function guideSVG(w,h,field,cut,show,camera){
 const {scale,yaw,pitch,focus,ox,oy}=camera;
 const ca=Math.cos(yaw),sa=Math.sin(yaw),cb=Math.cos(pitch),sb=Math.sin(pitch);
 function project([x,y,z]){
  return [w*(.5+ox)+(x*ca+z*sa)*scale,h*(.5+oy)-((y-focus)*cb-(z*ca-x*sa)*sb)*scale]
 }
 const line=(a,b)=>'M'+a.map(fmt).join(' ')+'L'+b.map(fmt).join(' ');
 const path=(d,c,width,attr='')=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round" '+attr+'/>';
 const circle=([x,y],r,fill,border,stroke=1)=>'<circle cx="'+fmt(x)+'" cy="'+fmt(y)+'" r="'+r+'" fill="'+fill+'" stroke="'+border+'" stroke-width="'+stroke+'"/>';
 const teal='#66ffe0',acid='#ccff64',dark='#032628';
 grips=[];targets=[];
 if(field===7||show<=0)return '';
 if(field<0){
  const cx=w*(.5+ox),floor=h*.5+focus*scale*cb;
  let svg='';
  for(let j=0;j<3;j++)svg+='<ellipse cx="'+cx+'" cy="'+floor+'" rx="'+(scale*(19+5*j))+'" ry="'+(scale*(3+1.15*j))+'" fill="none" stroke="#4af9d7" opacity="'+(.6-.16*j)+'"/>';
  const bx=w-cl(w*.27,91,122)-16;
  const targetsY=[0,1,2,6,3,4,5];
  for(let row=0;row<7;row++){
   let f=targetsY[row],p;
   if(!f)p=project([0,modelH,0]);
   else{
    const pts=sections[f].points.map(project);
    p=pts.reduce((a,b)=>(f===2||f===4?b[0]<a[0]:b[0]>a[0])?b:a)
   }
   targets.push([p[0],p[1],f]);
   const c='#79ffea';
   svg+=circle(p,11,'#123a48aa',c,.75)+circle(p,6,'#06202b',c,1.6)+circle(p,2.6,c,'none');
  }
  return svg
 }
 let total=0,points=[],ghost=[],vertical=field===0;
 if(vertical){
  const top=project([0,modelH,0]),base=project([0,0,0]),x=cl(top[0]-scale*41,22,w-22);
  points=[[x,top[1]],[x,base[1]]];
  ghost=[top,points[0],points[1],base]
 }else if(!cut)return '';
 else {
  let p=cut.points.map(project);
  if(field===1)points=p[0][0]>p[p.length-1][0]?p.reverse():p;
  else{
   let left=0,right=0;
   p.forEach(([x],i)=>{if(x<p[left][0])left=i;if(x>p[right][0])right=i});
   function half(step){
    let list=[p[left]];
    for(let i=left;i!==right&&list.length<=p.length;){i=(i+p.length+step)%p.length;list.push(p[i])}
    return list
   }
   points=half(-1);ghost=half(1)
  }
 }
 if(points.length<2)return '';
 const route=ps=>'M'+ps.map(pt=>pt.map(fmt).join(' ')).join('L');
 const first=points[0],last=points[points.length-1],d=route(points);
 let svg='',attrs=show>=1?'':'pathLength="100" stroke-dasharray="'+(100*show)+' 101"';
 if(ghost.length)svg+=path(route(ghost),teal,1.25,'stroke-dasharray="3 5" opacity="'+(.7*show)+'"');
 svg+=path(d,acid,13,attrs+' opacity=".12"')+path(d,acid,6,attrs+' opacity=".22"')+path(d,acid,2.7,attrs);
 if(vertical||field===1){
  const n=Math.round(vertical?modelH:shoulderWidth);
  for(let k=0;k<=n*show;k++){
   const t=k/n,idx=t*(points.length-1),i=Math.min(points.length-2,Math.floor(idx));
   const [x,y]=points[i].map((v,j)=>v+(points[i+1][j]-v)*(idx-i));
   const len=k%10===0?11:k%5===0?7:3;
   svg+=path(line([x,y],vertical?[x-len,y]:[x,y-len]),k%5===0?acid:'#a1e3d9',1.2)
  }
  for(const pt of show===1?[first,last]:[first]){
   const [x,y]=pt;
   svg+=path(line([x-(vertical?14:0),y-(vertical?0:16)],[x+(vertical?14:0),y+(vertical?0:16)]),'white',2)
  }
 }
 if(show<1){
  const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  let remain=points.slice(1).reduce((sum,b,i)=>sum+len(points[i],b),0)*show,at=last;
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],d=len(a,b);
   if(d&&remain<=d){at=a.map((v,k)=>v+(b[k]-v)*remain/d);break}
   remain-=d
  }
  svg+=circle(first,5,acid,dark)+circle(at,13,'#ccff6435',acid)+circle(at,4,'white',acid)
 }
 if(show>=1){
  grips=[first,last];
  for(let [x,y] of grips){
   svg+=circle([x,y],12,'#09282ee0',acid,1.5)+circle([x,y],5,acid,'none');
  }
 }
 return svg
}
