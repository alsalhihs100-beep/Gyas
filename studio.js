const $=id=>document.getElementById(id);
const icons={
 user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21c0-8 16-8 16 0',
 rotate:'M5 5v5h5 M5 10a8 8 0 1 1 1 8',
 zoom:'M16 16l5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M7 10.5h7M10.5 7v7',
 close:'M6 6l12 12M6 18 18 6'};
for(let e of document.querySelectorAll('[data-icon]'))e.innerHTML='<svg style="display:block" viewBox="0 0 24 24"><path d="'+icons[e.dataset.icon]+'"/></svg>';
const fields=['الطول','عرض الكتفين','الصدر','الخصر','الأرداف','الفخذ','الذراع'],lo=[140,30,65,50,70,35,18],hi=[210,60,155,150,160,95,55];
let data={name:'',sex:1,sizes:[[178,45,100,85,98,56,32],[165,38,90,69,98,55,27]],};
try{let old=JSON.parse(localStorage.getItem('profile'));if(old&&old.sizes?.length===2){data={name:old.name||'',sex:old.sex?1:0,sizes:old.sizes}}}catch{}
const size=()=>data.sizes[data.sex];
let field=0,yaw=.28,pitch=0,magnify=1,focus=.5,dirty=true,frame=0,toast,backup,quick=false;
let view=$('view'),gpu=null,ctx=null;
function init(){
 try{gpu=renderer(view)}catch(e){
  const fresh=view.cloneNode(false);view.replaceWith(fresh);view=fresh;gpu=null
 }
 if(!gpu)ctx=view.getContext('2d')
}
init();
view.addEventListener('webglcontextlost',e=>e.preventDefault());
view.addEventListener('webglcontextrestored',()=>{init();paint()});
function notice(t){clearTimeout(toast);$('notice').textContent=t;$('notice').hidden=false;toast=setTimeout(()=>$('notice').hidden=true,1800)}
function persist(){try{localStorage.setItem('profile',JSON.stringify(data));return true}catch{notice('تعذّر الحفظ');return false}}
function mark(id,n){[...$(id).children].forEach((e,j)=>{e.classList.toggle('on',j===n);e.setAttribute('aria-pressed',j===n)})}
function add(id,text,fn){
 let b=document.createElement('button');b.textContent=text;b.onclick=fn;$(id).append(b)
}
function paint(rebuild=true){
 dirty=dirty||rebuild;
 if(!frame)frame=requestAnimationFrame(()=>{
 frame=0;if($('app').hidden||!view.clientWidth)return;
 let s=size(),h=s[0];
 const changed=dirty;if(dirty){shape(data.sex,s);dirty=false}
 let scale=Math.min(devicePixelRatio||1,(gpu?2020:quick?740:1670)/view.clientHeight);
 let w=Math.round(view.clientWidth*scale),v=Math.round(view.clientHeight*scale);
 if(view.width!==w||view.height!==v){view.width=w;view.height=v}
 let span=h+10+(210-h)*.21;
 let floor=50-50*h*Math.min(w/v/94,1/span);
 $('guide').style.top=floor+'%';$('guide').style.height=(100-2*floor)+'%';$('guide').hidden=magnify>1.05;
 $('stage').style.setProperty('--shadow',(floor-3.6)+'%');
 $('stage').style.setProperty('--shadowOpacity',magnify>1.05?0:1);
 if(gpu){gpu(w,v,yaw,pitch,magnify,[h*focus,span],changed);return}
 let pix=render(w,v,yaw,pitch,magnify,[h*focus,span]);
 ctx.putImageData(new ImageData(pix,w,v),0,0);
 })
}
function front(){yaw=0;pitch=0;magnify=1;focus=.5;paint(false)}
$('front').onclick=front;
$('zoom').onclick=()=>{if(magnify>1.1)front();else{magnify=2.1;focus=cl(level[field],.24,.76);paint(false)}};
const fingers=new Map();let pinch;
function distance(){let [a,b]=fingers.values();return Math.hypot(a.x-b.x,a.y-b.y)||1}
view.onpointerdown=e=>{view.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(fingers.size===2)pinch=distance()};
view.onpointermove=e=>{
 let a=fingers.get(e.pointerId);if(!a)return;
 quick=true;let dx=e.clientX-a.x,dy=e.clientY-a.y;a.x=e.clientX;a.y=e.clientY;
 if(fingers.size===2){let d=distance();magnify=cl(magnify*d/pinch,1,5);pinch=d}
 else{yaw+=dx*.014;if(magnify>1.04)focus+=dy/view.clientHeight/magnify;else pitch=cl(pitch+dy*.004,-.38,.38)}
 focus=cl(focus,.5/magnify,1-.5/magnify);paint(false)
};
view.onlostpointercapture=e=>{fingers.delete(e.pointerId);quick=false;paint(false)};
window.addEventListener('resize',()=>paint(false));
function choose(n){
 field=selected=n;if(magnify>1.04)focus=cl(level[n],.5/magnify,1-.5/magnify);mark('fields',n);$('num').value=size()[n];
 Object.assign($('range'),{min:lo[n],max:hi[n],value:size()[n]});
 $('guide').firstElementChild.textContent=size()[0]+' سم';paint()
}
function change(x){if(Number.isFinite(x))size()[field]=cl(Math.round(x),lo[field],hi[field]);choose(field)}
fields.forEach((s,i)=>add('fields',s,e=>{choose(i);e.currentTarget.scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'})}));
$('num').onfocus=e=>e.target.select();
$('num').onchange=e=>{let s=e.target.value.trim().replace(/[٠-٩]/g,v=>v.charCodeAt(0)-1632);change(s?Number(s):NaN)};
$('range').oninput=e=>change(+e.target.value);$('plus').onclick=()=>change(size()[field]+1);$('minus').onclick=()=>change(size()[field]-1);
function sheet(open){
 $('overlay').hidden=!open;$('account').hidden=!open
}
function profile(){
 backup=JSON.stringify(data);$('name').value=data.name;
 mark('sex',data.sex);$('accept').textContent=data.name?'تم':'دخول';sheet('account')
}
[...$('sex').children].forEach((b,i)=>b.onclick=()=>{data.sex=i;mark('sex',i);choose(field)});
$('person').onclick=profile;
$('cancel').onclick=()=>{data=JSON.parse(backup);sheet(null);choose(field)};
$('accept').onclick=()=>{
 let name=$('name').value.trim();if(!name){$('name').focus();notice('أدخل الاسم');return}
 
 data.name=name;$('who').textContent=name;sheet(null);choose(field);persist()
};
$('save').onclick=()=>{if(persist())notice('تم الحفظ')};

$('who').textContent=data.name||'ملفي';
choose(0);
if(!data.name)profile();
