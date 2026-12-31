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
function tapeSVG(w,h,field,cut,show,camera){
 if(field<0||show<=0)return '';
 const {scale,yaw,pitch,focus,ox,oy}=camera;
 let ca=Math.cos(yaw),sa=Math.sin(yaw),cb=Math.cos(pitch),sb=Math.sin(pitch);
 function project([x,y,z]){
  return [w*(.5+ox)+(x*ca+z*sa)*scale,h*(.5+oy)-((y-focus)*cb-(z*ca-x*sa)*sb)*scale]
 }
 const dot=([x,y],r=4)=>'<circle cx="'+fmt(x)+'" cy="'+fmt(y)+'" r="'+r+'" fill="#f8ba62" stroke="#432e20" stroke-width="1.4"/>';
 const line=(a,b)=>'M'+a.map(fmt).join(' ')+'L'+b.map(fmt).join(' ');
 function path(d,color,weight,attr=''){
  return '<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+weight+'" stroke-linejoin="round" stroke-linecap="round" '+attr+'/>'
 }
 if(field===0){
  let top=project([0,modelH,0]),foot=project([0,0,0]),x=Math.max(16,top[0]-39*scale);
  const a=[x,top[1]],b=[x,mix(top[1],foot[1],show)];
  let ruler='';
  for(let i=5;i<modelH*show;i+=5)ruler+=line([x,top[1]+i*scale],[x+(i%10?4:9),top[1]+i*scale]);
  return path(line(a,b)+ruler,'#ffc979',1.5)+path(line(a,top)+(show>=1?line(b,foot):''),'#ffe3b8',1,'stroke-dasharray="4 4"')+dot(a)+dot(b)
 }
 if(!cut)return '';
 let p=cut.points.map(project),front=p,rear=[];
 if(field!==1){
  let low=0,high=0;
  p.forEach(([x],i)=>{if(x<p[low][0])low=i;if(x>p[high][0])high=i});
  function half(step){
   const list=[p[low]];
   for(let i=low;i!==high&&list.length<=p.length;){i=(i+p.length+step)%p.length;list.push(p[i])}
   return list
  }
  front=half(-1);rear=half(1)
 }else if(p[0][0]>p[p.length-1][0])front=p.reverse();
 function route(list){return 'M'+list.map(v=>v.map(fmt).join(' ')).join('L')}
 let total=0,dist=[0];
 for(let i=1;i<front.length;i++){total+=Math.hypot(front[i][0]-front[i-1][0],front[i][1]-front[i-1][1]);dist.push(total)}
 function at(t){
  t=cl(t,0,total);let i=1;
  while(i<dist.length-1&&dist[i]<t)i++;
  let f=(t-dist[i-1])/(dist[i]-dist[i-1]||1);
  return front[i].map((v,j)=>mix(front[i-1][j],v,f))
 }
 let end=at(total*show),d=route(front.filter((p,i)=>dist[i]<total*show).concat([end])),marks='';
 for(let i=6;i<total*show-3;i+=6){
  let [x,y]=at(i),a=at(i-1),b=at(i+1),n=Math.atan2(b[1]-a[1],b[0]-a[0]),len=i%30?2.5:5;
  marks+=line([x+3*Math.sin(n),y-3*Math.cos(n)],[x+(3-len)*Math.sin(n),y-(3-len)*Math.cos(n)])
 }
 let svg=rear.length&&show>.55?path(route(rear),'#9b5726',1.7,'stroke-dasharray="4 4" opacity="'+fmt(.77*(show-.55)/.45)+'"'):'';
 svg+=path(d,'#55371e',9)+path(d,'#ffc369',7)+(marks?path(marks,'#663e18',1):'')+dot(front[0],5)+dot(end,5);
 return svg
}
