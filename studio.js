'use strict';
const $=id=>document.getElementById(id);
const icons={
 user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21c0-8 16-8 16 0',
 check:'m4 12 5 5L20 6',
 rotate:'M5 4v6h6 M5 10a8 8 0 1 1 1 8',
 close:'M6 6l12 12M6 18 18 6',
 overview:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5M14 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0M8 16q4-6 8 0',
 tape:'M3 15 15 3l6 6L9 21z M6 12l3 3m0-6 2 2m1-5 3 3'
};
const icon=k=>'<svg viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>';
for(const e of document.querySelectorAll('[data-icon]'))e.innerHTML=icon(e.dataset.icon);
const fields=['الطول','عرض الكتفين','الصدر','الخصر','الأرداف','الفخذ','الذراع'];
const tips=['قف حافيًا وقِس من الأرض إلى أعلى الرأس','قِس من طرف كتف إلى الآخر عبر أعلى الظهر','لفّ الشريط أفقيًا حول أعرض جزء من الصدر','لفّ الشريط حول أضيق نقطة من الخصر','لفّ الشريط أفقيًا حول أعرض جزء من الأرداف','لفّ الشريط حول أعرض جزء من أعلى الفخذ','لفّ الشريط حول منتصف العضد والذراع مرتخية'];
const lo=[140,30,65,50,70,35,18],hi=[210,60,155,150,160,95,55];
let data={name:'',sex:1,sizes:[[178,45,100,85,98,56,32],[165,38,90,69,98,55,27]]};
try{
 const old=JSON.parse(localStorage.getItem('profile'));
 if(old?.sizes?.length===2){
  data.name=String(old.name||'').slice(0,32);data.sex=old.sex?1:0;
  data.sizes.forEach((row,k)=>row.forEach((v,i)=>{let n=old.sizes[k]?.[i];if(Number.isFinite(n))row[i]=cl(Math.round(n),lo[i],hi[i])}))
 }
}catch{}
const size=()=>data.sizes[data.sex];
let reframe=false;
let field=-1,dirty=true,frame=0,toast,quick=false,transition=null,progress=0,cut=null;
let pose={yaw:.16,pitch:0,zoom:1,focus:.5,shift:0,cx:0,cz:0};
let view=$('view'),gpu=null,ctx=null;
function init(){
 try{gpu=renderer(view)}catch(e){
  let fresh=view.cloneNode(false);view.replaceWith(fresh);view=fresh;gpu=null
 }
 if(!gpu)ctx=view.getContext('2d')
}
init();
view.addEventListener('webglcontextlost',e=>e.preventDefault());
view.addEventListener('webglcontextrestored',()=>{init();paint(true)});
function notice(t){clearTimeout(toast);$('notice').textContent=t;$('notice').hidden=false;toast=setTimeout(()=>$('notice').hidden=true,1600)}
function persist(){try{localStorage.setItem('profile',JSON.stringify(data));return true}catch{notice('تعذّر الحفظ');return false}}
function mark(id,n){[...$(id).children].forEach((e,j)=>{e.classList.toggle('on',j===n);e.setAttribute('aria-pressed',j===n)})}
function metrics(){
 let w=view.clientWidth,h=view.clientHeight,span=size()[0]+11+(210-size()[0])*.19;
 return {w,h,span,base:Math.min(w/94,h/span)}
}
function goal(){
 const {w,h,base}=metrics(),height=size()[0];
 if(field<0)return {yaw:.16,pitch:0,zoom:1,focus:.5,shift:0,cx:0,cz:0};
 const side=Math.min(.34,(cl(w*.23,80,110)+22)/w);
 let shift=-side/2;
 if(field===0)return {yaw:0,pitch:0,zoom:Math.min(1,(1-side)*w/(84*base)),focus:.5,shift,cx:0,cz:0};
 let width=Math.max(cut?.width||1,[0,43,36,32,39,26,20][field]);
 let zoom=cl(Math.min((1-side-.11)*w/(width*base),h/(base*(field>=5?47:65))),1.12,4);
 return {yaw:[0,Math.PI,.19,-.27,Math.PI-.38,.24,-.38][field],pitch:field===1?.06:.225,zoom,focus:level[field],shift,cx:cut?.cx||0,cz:cut?.cz||0}
}
const ease=t=>t*t*(3-2*t);
function paint(rebuild=false){dirty=dirty||rebuild;if(!frame)frame=requestAnimationFrame(draw)}
function draw(now){
 frame=0;
 if(!view.clientWidth)return;
 const {w,h,span,base}=metrics(),height=size()[0];
 if(dirty){shape(data.sex,size());cut=section(field)}
 if(reframe&&!transition){let target=goal();pose.cx=target.cx;pose.cz=target.cz;pose.zoom=Math.min(pose.zoom,target.zoom);reframe=false}
 if(transition){
  const t=transition;if(t.start==null)t.start=now;
  const elapsed=now-t.start,move=cl(elapsed/t.ms),dest=goal();
  for(let key in pose){
   let diff=dest[key]-t.from[key];
   if(key==='yaw')diff=Math.atan2(Math.sin(diff),Math.cos(diff));
   pose[key]=t.from[key]+diff*ease(move)
  }
  progress=field<0?0:ease(cl((elapsed-t.ms)/t.line));
  if(elapsed>=t.ms+(field<0?0:t.line)){
   transition=null;$('entry').hidden=field<0
  }else paint()
 }
 const {yaw,pitch,zoom,focus,shift,cx,cz}=pose,scale=base*zoom;
 const target=cx*Math.cos(yaw)+cz*Math.sin(yaw);
 offsetX=shift-target*scale/w;offsetY=0;
 const floor=50-50*height*base/h;
 $('stage').style.setProperty('--floor',floor+'%');
 $('stage').style.setProperty('--mid',((.5+offsetX)*100)+'%');
 $('stage').style.setProperty('--alpha',zoom>1.04?0:1);
 const ratio=Math.min(devicePixelRatio||1,(gpu?2020:quick||transition?740:1540)/h);
 const W=Math.round(w*ratio),H=Math.round(h*ratio);
 if(view.width!==W||view.height!==H){view.width=W;view.height=H}
 const center=[height*focus,span];
 if(gpu)gpu(W,H,yaw,pitch,zoom,center,dirty);
 else ctx.putImageData(new ImageData(render(W,H,yaw,pitch,zoom,center),W,H),0,0);
 dirty=false;
 const tape=$('tape');
 tape.setAttribute('viewBox','0 0 '+w+' '+h);
 tape.innerHTML=tapeSVG(w,h,field,cut,progress,{scale,yaw,pitch,focus:center[0],ox:offsetX,oy:offsetY})
}
function refresh(){
 mark('sex',data.sex);mark('fields',field+1);
 fields.forEach((name,i)=>{$('fields').children[i+1].innerHTML='<span>'+name+'</span><b>'+size()[i]+'<small>سم</small></b>'});
 $('who').textContent=data.name||'الاسم';
 $('current').textContent=fields[field]||'';
 $('num').value=field<0?'':size()[field];
 $('caption').classList.toggle('overview',field<0);
 $('symbol').innerHTML=icon(field<0?'rotate':'tape');
 $('tip').textContent=field<0?'اختر القياس للتقريب':tips[field]
}
function choose(n){
 field=selected=n;reframe=false;progress=0;$('entry').hidden=true;quick=false;
 const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 transition={from:{...pose},start:null,ms:reduce?1:490,line:reduce?1:480};
 refresh();paint(true)
}
for(let i=-1;i<7;i++){
 const b=document.createElement('button');
 if(i===-1)b.innerHTML=icon('overview')+'<span>كامل</span>';
 b.onclick=()=>choose(i);$('fields').append(b)
}
function change(n){
 if(field<0)return;
 if(Number.isFinite(n))size()[field]=cl(Math.round(n),lo[field],hi[field]);
 reframe=true;refresh();paint(true)
}
$('num').onfocus=e=>e.target.select();
$('num').onchange=e=>{
 let raw=e.target.value.trim().replace(/[٠-٩]/g,v=>v.charCodeAt(0)-1632);
 let val=raw?Number(raw):NaN;
 if(!Number.isFinite(val)||val<lo[field]||val>hi[field])notice(lo[field]+' – '+hi[field]+' سم');
 change(val)
};
$('num').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
$('plus').onclick=()=>change(size()[field]+1);
$('minus').onclick=()=>change(size()[field]-1);
$('front').onclick=()=>choose(field);
[...$('sex').children].forEach((b,k)=>b.onclick=()=>{data.sex=k;choose(field)});
$('person').onclick=()=>{$('name').value=data.name;$('overlay').hidden=false};
$('cancel').onclick=()=>$('overlay').hidden=true;
$('accept').onclick=()=>{
 const name=$('name').value.trim();
 if(!name){$('name').focus();return}
 data.name=name;$('overlay').hidden=true;refresh();persist()
};
$('save').onclick=()=>{if(persist())notice('تم الحفظ')};
const fingers=new Map();let pinch;
function distance(){let [a,b]=fingers.values();return Math.hypot(a.x-b.x,a.y-b.y)||1}
view.onpointerdown=e=>{
 view.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(fingers.size===2)pinch=distance()
};
view.onpointermove=e=>{
 let a=fingers.get(e.pointerId);if(!a||transition)return;
 quick=true;const dx=e.clientX-a.x,dy=e.clientY-a.y;a.x=e.clientX;a.y=e.clientY;
 if(fingers.size===2){
  const d=distance();pose.zoom=cl(pose.zoom*d/pinch,1,4.5);pinch=d
 }else{
  pose.yaw+=dx*.014;
  if(pose.zoom>1.04)pose.focus=cl(pose.focus+dy/view.clientHeight/pose.zoom,.05,.95);
  else pose.pitch=cl(pose.pitch+dy*.004,-.36,.36)
 }
 paint()
};
view.onlostpointercapture=e=>{fingers.delete(e.pointerId);quick=false;paint()};
window.addEventListener('resize',()=>paint());
refresh();paint(true);
if(!data.name)$('person').onclick();
