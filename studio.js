'use strict';
const $=id=>document.getElementById(id);
const icons={
 keys:'M2 5h20v14H2zM6 9h.5m3 0h.5m3 0h.5m3 0h.5M6 12h.5m3 0h.5m3 0h.5m3 0h.5M9 15h6',
 layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 back:'M4 12h16m-7-7 7 7-7 7',expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
 minus:'M5 12h14',plus:'M5 12h14M12 5v14',edit:'M4 16 16 4l4 4L8 20H4z',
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
const lo=[140,30,65,50,70,35,18,1],hi=[210,60,155,150,160,95,55,500];
let data={name:'',sex:1,sizes:[[178,45,100,85,98,56,32,null],[165,38,90,69,98,55,27,null]]};
try{
 const old=JSON.parse(localStorage.getItem('profile'));
 if(old?.sizes?.length===2){
  data.name=String(old.name||'').slice(0,32);data.sex=old.sex?1:0;
  data.sizes.forEach((row,k)=>row.forEach((v,i)=>{let n=old.sizes[k]?.[i];if(Number.isFinite(n))row[i]=cl(Math.round(n*10)/10,lo[i],hi[i])}))
 }
}catch{}
const size=()=>data.sizes[data.sex];
let sections=[],baseline=0,reframe=false;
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
 if(field<0)return {yaw:0,pitch:0,zoom:Math.min(1,(w-8)/(base*76)),focus:.5,shift:0,cx:0,cz:0};
 let shift=0;
 if(field===7)return {yaw:0,pitch:0,zoom:.96,focus:.5,shift,cx:0,cz:0};
 if(!field)return {yaw:0,pitch:0,zoom:.86,focus:.5,shift,cx:0,cz:0};
 let width=Math.max(cut?.width||1,[0,43,36,32,39,26,20][field]);
 let zoom=cl(Math.min((.66)*w/(width*base),h/(base*(field>=5?47:65))),1,4);
 return {yaw:[0,Math.PI,-.49,-.27,Math.PI-.38,.24,-.38][field],pitch:field===1?.06:.225,zoom,focus:level[field],shift,cx:cut?.cx||0,cz:cut?.cz||0}
}
const ease=t=>t*t*(3-2*t);
function paint(rebuild=false){dirty=dirty||rebuild;if(!frame)frame=requestAnimationFrame(draw)}
let spinning=false,lastTime=0;
function spin(on){
 spinning=on;lastTime=0;
 $('spin').textContent=on?'Ⅱ':'360°';
 $('spin').setAttribute('aria-pressed',on);
 if(on)paint()
}
$('spin').onclick=()=>{if(!transition)spin(!spinning)};
function draw(now){
 frame=0;
 if(spinning){
  if(lastTime)pose.yaw+=Math.min(80,now-lastTime)*.00065;
  lastTime=now;paint()
 }
 if(!view.clientWidth)return;
 const {w,h,span,base}=metrics(),height=size()[0];
 if(dirty){shape(data.sex,size());if(field<0)sections=fields.map((_,i)=>section(i));cut=field>0&&field<7?section(field):null}
 if(reframe&&!transition){let target=goal();pose.cx=target.cx;pose.cz=target.cz;pose.zoom=Math.min(pose.zoom,target.zoom);reframe=false}
 if(transition){
  const t=transition;if(t.start==null)t.start=now;
  const elapsed=now-t.start,move=cl(elapsed/t.ms),dest=goal();
  for(let key in pose){
   let diff=dest[key]-t.from[key];
   if(key==='yaw')diff=Math.atan2(Math.sin(diff),Math.cos(diff));
   pose[key]=t.from[key]+diff*ease(move)
  }
  if(field>=0&&t.ms>1){
   const arc=Math.sin(Math.PI*move)**2;
   pose.yaw+=arc*[.78,0,-.68,.89,.25,-.7,.73,1.28][field];
   pose.pitch+=arc*.12
  }
  progress=field<0?0:ease(cl((elapsed-t.ms)/t.line));
  if(elapsed>=t.ms+(field<0?0:t.line)){
   transition=null;$('entry').classList.toggle('wait',false)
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
 tape.innerHTML=guideSVG(w,h,field,cut,field<0?Number(!transition):progress,{scale,yaw,pitch,focus:center[0],ox:offsetX,oy:offsetY})
}
function refresh(){
 const map=field<0;
 mark('sex',data.sex);
 $('mapHeader').hidden=$('reset').hidden=!map;
 $('detailHeader').hidden=$('entry').hidden=map;
 $('spin').hidden=$('weight').hidden=!map;
 $('weight').textContent=size()[7]?'الوزن  '+size()[7]+' كجم':'الوزن';
 $('unit').textContent=field===7?'كجم':'سم';
 $('current').textContent=map?'':'إدخال '+(fields[field]||'الوزن');
 if(!map)reading()
}
function reading(){$('num').value=size()[field]??''}
function move(){
 spin(false);
 const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 transition={from:{...pose},start:null,ms:reduce?1:(field<0?500:720),line:reduce||field===7?1:820};
 $('entry').classList.toggle('wait',true);
 quick=false;progress=0;reframe=false;fingers.clear();paint(true)
}
$('weight').onclick=()=>choose(7);
function choose(n){
 field=selected=n;
 if(n>=0){baseline=size()[n]}
 refresh();move()
}
function change(n){
 if(field<0)return;
 if(Number.isFinite(n))size()[field]=cl(Math.round(n*10)/10,lo[field],hi[field]);
 reframe=true;reading();paint(true)
}
$('num').onfocus=e=>e.target.select();
function readValue(input){
 const raw=String(input.value).trim().replace(/[٠-٩]/g,v=>v.charCodeAt(0)-1632).replace(/[٫,]/,'.');
 const v=Number(raw);
 if(!/^\d+(?:\.\d+)?$/.test(raw)||v<lo[field]||v>hi[field]){
  notice(lo[field]+' – '+hi[field]+' '+$('unit').textContent);return false
 }
 change(v);return true
}
$('num').onchange=e=>readValue(e.target);
$('num').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('confirm').onclick()}};
$('front').onclick=$('reset').onclick=move;
$('back').onclick=()=>{size()[field]=baseline;choose(-1)};
$('confirm').onclick=()=>{if(readValue($('num'))&&persist())choose(-1)};
let draft;
[...$('sex').children].forEach((b,k)=>b.onclick=()=>{data.sex=k;refresh();move()});
$('person').onclick=()=>{draft=data.sex;$('name').value=data.name;$('overlay').hidden=false};
$('cancel').onclick=()=>{data.sex=draft;$('overlay').hidden=true;refresh();move()};
$('accept').onclick=()=>{
 const name=$('name').value.trim();
 if(!name){$('name').focus();return}
 data.name=name;$('overlay').hidden=true;refresh();persist()
};
$('save').onclick=()=>{if(persist())notice('تم الحفظ')};
const fingers=new Map();let pinch,drag;
function distance(){let [a,b]=fingers.values();return Math.hypot(a.x-b.x,a.y-b.y)||1}
function point(e){let r=view.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
view.onpointerdown=e=>{
 spin(false);
 if(transition||fingers.size>=2)return;
 const p=point(e);
 view.setPointerCapture(e.pointerId);fingers.set(e.pointerId,p);
 if(fingers.size===2){drag=null;pinch={d:distance(),v:size()[field],z:pose.zoom};return}
 const dist=([x,y])=>Math.hypot(x-p.x,y-p.y);
 const target=targets.slice().sort((a,b)=>dist(a)-dist(b))[0];
 drag={...p,v:size()[field],grip:grips.findIndex(q=>dist(q)<28),tap:target&&dist(target)<25?target[2]:-1}
};
view.onpointermove=e=>{
 let a=fingers.get(e.pointerId);if(!a||transition)return;
 const p=point(e),dx=p.x-a.x,dy=p.y-a.y;
 fingers.set(e.pointerId,p);quick=true;
 if(fingers.size===2){
  const d=distance();
  if(field===7)return;else if(field>=0)change(pinch.v+(d-pinch.d)*.19);
  else pose.zoom=cl(pinch.z*d/pinch.d,.75,3)
 }else if(drag){
  if(Math.hypot(p.x-drag.x,p.y-drag.y)>7)drag.tap=-1;
  if(drag.grip>=0)change(drag.v+(drag.grip?1:-1)*(field?p.x-drag.x:p.y-drag.y)*.22);
  else{pose.yaw+=dx*.013;pose.pitch=field===0?0:cl(pose.pitch+dy*.003,-.33,.33)}
 }
 paint()
};
function release(e,tap){
 if(!fingers.delete(e.pointerId))return;
 quick=false;
 if(tap&&drag&&drag.tap>=0)choose(drag.tap);
 drag=null;paint()
}
view.onpointerup=e=>release(e,true);
view.onpointercancel=view.onlostpointercapture=e=>release(e,false);
window.addEventListener('resize',()=>{reframe=true;if(field<0&&!transition)pose=goal();paint()});
refresh();pose=goal();paint(true);
if(!data.name)$('person').onclick();
