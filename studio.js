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
const tips=['قف حافيًا وقِس من الأرض إلى أعلى الرأس','قِس من طرف كتف إلى الآخر عبر أعلى الظهر','لفّ الشريط أفقيًا حول أعرض جزء من الصدر','لفّ الشريط حول أضيق نقطة من الخصر','لفّ الشريط أفقيًا حول أعرض جزء من الأرداف','لفّ الشريط حول أعرض جزء من أعلى الفخذ','لفّ الشريط حول منتصف العضد والذراع مرتخية'];
const lo=[140,30,65,50,70,35,18],hi=[210,60,155,150,160,95,55];
let data={name:'',sex:1,sizes:[[178,45,100,85,98,56,32],[165,38,90,69,98,55,27]]};
try{
 const old=JSON.parse(localStorage.getItem('profile'));
 if(old?.sizes?.length===2){
  data.name=String(old.name||'').slice(0,32);data.sex=old.sex?1:0;
  data.sizes.forEach((row,k)=>row.forEach((v,i)=>{let n=old.sizes[k]?.[i];if(Number.isFinite(n))row[i]=cl(Math.round(n*10)/10,lo[i],hi[i])}))
 }
}catch{}
const size=()=>data.sizes[data.sex];
const order=[0,1,2,6,3,4,5];
let sections=[],highlight=2,full=false,baseline=0,reframe=false;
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
 const rail=w;
 if(field<0)return {yaw:.48,pitch:.09,zoom:Math.min(1,(rail-8)/(base*76)),focus:.5,shift:rail/w/2-.5,cx:0,cz:0};
 let shift=0;
 if(!field)return {yaw:0,pitch:0,zoom:.86,focus:.5,shift,cx:0,cz:0};
 let width=Math.max(cut?.width||1,[0,43,36,32,39,26,20][field]);
 let zoom=cl(Math.min((.66)*w/(width*base),h/(base*(field>=5?47:65))),1,4);
 return {yaw:[0,Math.PI,-.49,-.27,Math.PI-.38,.24,-.38][field],pitch:field===1?.06:.225,zoom,focus:level[field],shift,cx:cut?.cx||0,cz:cut?.cz||0}
}
const ease=t=>t*t*(3-2*t);
function paint(rebuild=false){dirty=dirty||rebuild;if(!frame)frame=requestAnimationFrame(draw)}
function draw(now){
 frame=0;
 if(!view.clientWidth)return;
 const {w,h,span,base}=metrics(),height=size()[0];
 if(dirty){shape(data.sex,size());if(field<0)sections=fields.map((_,i)=>section(i));cut=field>0?section(field):null}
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
 tape.innerHTML=guideSVG(w,h,field,cut,field<0?Number(!transition&&!full):progress,{scale,yaw,pitch,focus:center[0],ox:offsetX,oy:offsetY})
}
function glyph(i){
 const body='M6 2C4 7 10 10 6 17L5 22M18 2C20 7 14 10 18 17L19 22';
 const paths=[
 ['M9 7a2 2 0 1 0 0-4 2 2 0 1 0 0 4M5 15v-4q4-4 8 0v4M7 11v10m4-10v10','M16 3h5m-2.5 0v18M16 21h5'],
 ['M9 3v3L4 9q-2 1-2 5v5M15 3v3l5 3q2 1 2 5v5M7 14v7m10-7v7','M4 11h16M6 9l-2 2 2 2m12-4 2 2-2 2'],
 ['M9 2v3L4 7l-2 8m13-13v3l5 2 2 8M6 9l2 12M18 9l-2 12','M5 11Q12 14 19 11M5 10v3m14-3v3'],
 [body,'M5 12q7 3 14 0M5 10v4m14-4v4'],
 ['M7 3Q8 6 5 10T4 22M17 3q-1 3 2 7t1 12M12 22v-4','M3 14q9 3 18 0M3 12v4m18-4v4'],
 ['M5 2q-3 6 2 19M12 7l-1 14M12 7l2 14M19 2q3 6-1 19','M3 10l9 2M3 8v4m9-2v4'],
 ['M6 3q10-2 11 6l4 11M10 7l2 8-1 6M6 9l1 11','M11 13l8-3M11 11v4m8-7v4']
 ][i];
 return '<svg viewBox="0 0 24 24" aria-hidden="true"><path opacity=".78" d="'+paths[0]+'"/><path stroke-width="2" d="'+paths[1]+'"/></svg>'
}
function refresh(){
 const map=field<0;
 mark('sex',data.sex);mark('fields',order.indexOf(highlight));
 order.forEach((i,j)=>$('fields').children[j].innerHTML=glyph(i)+'<span>'+fields[i]+'</span><b>'+size()[i]+'<small>سم</small></b>');
 $('mapHeader').hidden=$('bar').hidden=!map;
 $('fields').hidden=!map||full;
 $('detailHeader').hidden=$('entry').hidden=map;
 $('mode').textContent=full?'الخريطة':'جسم كامل';
 $('bar').classList.toggle('solo',full);$('reset').hidden=!map;
 $('current').textContent=fields[field]||'';
 $('tip').textContent=tips[field]||'';
 if(!map)reading()
}
function reading(){
 const v=size()[field],diff=Math.round((v-baseline)*10)/10;
 $('num').value=v;Object.assign($('slide'),{min:lo[field],max:hi[field],value:v});
 $('delta').textContent=diff?(diff>0?'زيادة ':'نقصان ')+Math.abs(diff)+' سم':'اسحب طرف الخط أو باعد بين إصبعين'
}
function move(){
 const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 transition={from:{...pose},start:null,ms:reduce?1:370,line:reduce?1:310};
 $('entry').classList.toggle('wait',true);
 quick=false;progress=0;reframe=false;fingers.clear();paint(true)
}
function choose(n){
 field=selected=n;full=false;
 if(n>=0){highlight=n;baseline=size()[n]}
 refresh();move()
}
for(const i of order){
 const b=document.createElement('button');
 b.onclick=()=>choose(i);$('fields').append(b)
}
function change(n){
 if(field<0)return;
 if(Number.isFinite(n))size()[field]=cl(Math.round(n*10)/10,lo[field],hi[field]);
 reframe=true;reading();paint(true)
}
$('num').onfocus=e=>e.target.select();
$('num').onchange=e=>{
 if(field<0)return;
 let raw=e.target.value.trim().replace(/[٠-٩]/g,v=>v.charCodeAt(0)-1632).replace(/[٫,]/,'.');
 let val=raw?Number(raw):NaN;
 if(!Number.isFinite(val)||val<lo[field]||val>hi[field])notice(lo[field]+' – '+hi[field]+' سم');
 change(val)
};
$('num').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
$('slide').oninput=e=>change(Number(e.target.value));
$('plus').onclick=()=>change(size()[field]+1);
$('minus').onclick=()=>change(size()[field]-1);
$('front').onclick=$('reset').onclick=move;
$('expand').onclick=()=>{full=!full;refresh();move()};
$('undo').onclick=()=>change(baseline);
$('back').onclick=()=>{size()[field]=baseline;choose(-1)};
$('confirm').onclick=()=>{if(persist())choose(-1)};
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
  if(field>=0)change(pinch.v+(d-pinch.d)*.19);
  else if(full)pose.zoom=cl(pinch.z*d/pinch.d,.75,3)
 }else if(drag){
  if(Math.hypot(p.x-drag.x,p.y-drag.y)>7)drag.tap=-1;
  if(drag.grip>=0)change(drag.v+(drag.grip?1:-1)*(field?p.x-drag.x:p.y-drag.y)*.22);
  else{pose.yaw+=dx*.013;pose.pitch=cl(pose.pitch+dy*.003,-.33,.33)}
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
