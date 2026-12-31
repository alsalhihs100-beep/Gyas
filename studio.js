const $=id=>document.getElementById(id);
const icons={
 user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21c0-8 16-8 16 0',
 rotate:'M5 5v5h5 M5 10a8 8 0 1 1 1 8',
 zoom:'M16 16l5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M7 10.5h7M10.5 7v7',
 split:'M12 3v18M8 5H4v14h4m8 0h4V5h-4',
 close:'M6 6l12 12M6 18 18 6',back:'M4 12h16l-7 7m7-7-7-7',
 measure:'M3 15 15 3l6 6L9 21z M6 12l3 3m0-6 2 2m1-5 3 3',
 hanger:'M9 7a3 3 0 1 1 3 3v2L3 18q-1 2 1 2h16q2 0 1-2l-9-6',
 photo:'M4 4h16v16H4zM4 16l5-5 4 4 2-2 5 5M15 8h1'};
for(let e of document.querySelectorAll('[data-icon]'))e.innerHTML='<svg style="display:block" viewBox="0 0 24 24"><path d="'+icons[e.dataset.icon]+'"/></svg>';
const fields=['الطول','الكتفان','الصدر','الخصر','الأرداف','الفخذ','الذراع'],lo=[140,30,65,50,70,35,18],hi=[210,60,155,150,160,95,55],
 tones=['#f5caa5','#dba47c','#bd815d','#915838','#603d30'],palette=['#ab4b2a','#e0bc78','#31544b','#48374b','#27292e'];
let data={name:'',sex:1,tone:1,sizes:[[178,45,100,85,98,56,32],[165,38,90,69,98,55,27]],cut:2,color:palette[0],length:86};
try{Object.assign(data,JSON.parse(localStorage.getItem('profile')||'{}'))}catch{}
const size=()=>data.sizes[data.sex],rgb=v=>[1,3,5].map(i=>parseInt(v.slice(i,i+2),16));
let field=0,ward=false,before=false,yaw=.19,pitch=0,magnify=1,focus=.5,pattern=null,raw,pickStart,dirty=true,frame=0,toast,backup,quick=false;
const view=$('view'),ctx=view.getContext('2d');
function notice(t){clearTimeout(toast);$('notice').textContent=t;$('notice').hidden=false;toast=setTimeout(()=>$('notice').hidden=true,1800)}
function persist(){try{localStorage.setItem('profile',JSON.stringify(data));return true}catch{notice('تعذّر الحفظ');return false}}
function mark(id,n){[...$(id).children].forEach((e,j)=>{e.classList.toggle('on',j===n);e.setAttribute('aria-pressed',j===n)})}
function add(id,text,fn,color){
 let b=document.createElement('button');if(color){b.style.background=color;b.setAttribute('aria-label',text)}else b.textContent=text;
 b.onclick=fn;$(id).append(b)
}
function paint(rebuild=true){
 dirty=dirty||rebuild;
 if(!frame)frame=requestAnimationFrame(()=>{
 frame=0;if($('app').hidden||!view.clientWidth)return;
 let s=size(),h=s[0],cut=ward&&!before?data.cut:0;
 if(dirty){shape(data.sex,s,cut,data.length);dirty=false}
 let scale=Math.min(devicePixelRatio||1,(quick?510:1080)/view.clientHeight);
 let w=Math.round(view.clientWidth*scale),v=Math.round(view.clientHeight*scale);
 if(view.width!==w||view.height!==v){view.width=w;view.height=v}
 let span=h+13+(210-h)*.29;
 let floor=50-50*h*Math.min(w/v/112,1/span);
 $('stage').style.setProperty('--shadow',(floor-3.6)+'%');
 $('stage').style.setProperty('--shadowOpacity',magnify>1.05?0:1);
 let pix=render(w,v,yaw,pitch,magnify,[h*focus,span],[rgb(tones[data.tone]),[65,59,57],rgb(data.color)],pattern);
 ctx.putImageData(new ImageData(pix,w,v),0,0);
 })
}
function front(){yaw=0;pitch=0;magnify=1;focus=.5;paint(false)}
$('front').onclick=front;
$('zoom').onclick=()=>{if(magnify>1.1)front();else{magnify=1.92;focus=.714;paint(false)}};
const fingers=new Map();let pinch;
function distance(){let [a,b]=fingers.values();return Math.hypot(a.x-b.x,a.y-b.y)||1}
view.onpointerdown=e=>{view.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(fingers.size===2)pinch=distance()};
view.onpointermove=e=>{
 let a=fingers.get(e.pointerId);if(!a)return;
 quick=true;let dx=e.clientX-a.x,dy=e.clientY-a.y;a.x=e.clientX;a.y=e.clientY;
 if(fingers.size===2){let d=distance();magnify=cl(magnify*d/pinch,1,3.25);pinch=d}
 else{yaw+=dx*.014;if(magnify>1.04)focus+=dy/view.clientHeight/magnify;else pitch=cl(pitch+dy*.004,-.38,.38)}
 focus=cl(focus,.5/magnify,1-.5/magnify);paint(false)
};
view.onlostpointercapture=e=>{fingers.delete(e.pointerId);quick=false;paint(false)};
window.addEventListener('resize',()=>paint(false));
function choose(n){
 field=n;mark('fields',n);$('num').value=size()[n];
 Object.assign($('range'),{min:lo[n],max:hi[n],value:size()[n]});
 $('guide').firstElementChild.textContent=size()[0]+' سم';paint()
}
function change(x){if(Number.isFinite(x))size()[field]=cl(Math.round(x),lo[field],hi[field]);choose(field)}
fields.forEach((s,i)=>add('fields',s,e=>{choose(i);e.currentTarget.scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'})}));
$('num').onfocus=e=>e.target.select();
$('num').onchange=e=>{let s=e.target.value.trim().replace(/[٠-٩]/g,v=>v.charCodeAt(0)-1632);change(s?Number(s):NaN)};
$('range').oninput=e=>change(+e.target.value);$('plus').onclick=()=>change(size()[field]+1);$('minus').onclick=()=>change(size()[field]-1);
function garment(){
 before=false;mark('cuts',data.cut-1);$('compare').style.background='';$('length').value=data.length;
 $('fabric').value=data.color;mark('colors',pattern?-1:palette.indexOf(data.color)+1);paint()
}
function mode(open){
 ward=open;$('ward').hidden=!open;$('body').hidden=open;$('compare').hidden=!open;
 $('bodytab').classList.toggle('on',!open);$('styletab').classList.toggle('on',open);garment()
}
$('bodytab').onclick=()=>mode(false);$('styletab').onclick=()=>mode(true);
[...$('cuts').children].forEach((b,i)=>b.onclick=()=>{data.cut=i+1;garment()});
$('length').oninput=e=>{data.length=+e.target.value;garment()};
function color(x){data.color=x;pattern=null;garment()}
palette.forEach((s,i)=>add('colors',['نحاسي','ذهبي','زيتي','بنفسجي','فحمي'][i],()=>color(s),s));
$('fabric').oninput=e=>color(e.target.value);
$('compare').onclick=()=>{before=!before;$('compare').style.background=before?'#efc5a8':'';paint()};
function sheet(id){
 $('overlay').hidden=!id;$('account').hidden=id!=='account';$('crop').hidden=id!=='crop'
}
function profile(){
 backup=JSON.stringify(data);$('name').value=data.name;
 mark('sex',data.sex);mark('tones',data.tone+1);sheet('account')
}
[...$('sex').children].forEach((b,i)=>b.onclick=()=>{data.sex=i;mark('sex',i);choose(field)});
tones.forEach((s,i)=>add('tones','درجة '+(i+1),()=>{data.tone=i;mark('tones',i+1);paint(false)},s));
$('start').onclick=()=>{
 $('home').hidden=true;$('app').hidden=false;$('who').textContent=data.name||'ملفي';
 choose(0);if(!data.name)profile()
};
$('person').onclick=profile;
$('cancel').onclick=()=>{data=JSON.parse(backup);sheet(null);if(!data.name){$('app').hidden=true;$('home').hidden=false}else choose(field)};
$('accept').onclick=()=>{
 let name=$('name').value.trim();if(!name){$('name').focus();notice('أدخل الاسم');return}
 if(!data.name)data.cut=data.sex?2:1;
 data.name=name;$('who').textContent=name;sheet(null);choose(field);persist()
};
$('save').onclick=()=>{if(persist())notice('تم الحفظ')};
const sw=$('sample');
$('pick').onclick=()=>$('photo').click();
let draft,selected;
function sampleBox(x,y,w,h){
 const tile=document.createElement('canvas');tile.width=48;tile.height=80;
 let g=tile.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,48,80);
 g.drawImage(raw,x,y,w,h,0,0,48,80);
 draft=g.getImageData(0,0,48,80).data;selected=null
}
$('photo').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;e.target.value='';
 
 if(file.size>20000000){notice('الصورة أكبر من ٢٠ ميغابايت');return}
 let url=URL.createObjectURL(file);
 try{
 let img=new Image();img.src=url;await img.decode();
 raw=document.createElement('canvas');let k=Math.min(1,850/Math.max(img.width,img.height));
 raw.width=sw.width=Math.max(1,Math.round(img.width*k));raw.height=sw.height=Math.max(1,Math.round(img.height*k));
 raw.getContext('2d').drawImage(img,0,0,sw.width,sw.height);
 sheet('crop');
 box([sw.width*.43,sw.height*.42],[sw.width*.57,sw.height*.58],true)
 }catch{notice('تعذّرت قراءة الصورة')}finally{URL.revokeObjectURL(url)}
};
function point(e){let b=sw.getBoundingClientRect();return [Math.max(0,Math.min(sw.width-1,(e.clientX-b.left)*sw.width/b.width)),Math.max(0,Math.min(sw.height-1,(e.clientY-b.top)*sw.height/b.height))]}
function box(a,b,apply){
 let x=Math.min(a[0],b[0]),y=Math.min(a[1],b[1]),w=Math.abs(a[0]-b[0]),h=Math.abs(a[1]-b[1]);
 let g=sw.getContext('2d');g.clearRect(0,0,sw.width,sw.height);g.drawImage(raw,0,0);
 g.lineWidth=sw.width/80;g.strokeStyle='#103d37';g.strokeRect(x,y,w,h);g.lineWidth/=2;g.strokeStyle='white';g.strokeRect(x,y,w,h);
 if(!apply)return;
 if(w<4||h<4){
 let px=raw.getContext('2d').getImageData(x,y,1,1).data;
 selected='#'+[...px.slice(0,3)].map(n=>n.toString(16).padStart(2,'0')).join('');
 draft=null
 }else sampleBox(x,y,w,h)
}
sw.onpointerdown=e=>{pickStart=point(e);sw.setPointerCapture(e.pointerId)};
sw.onpointermove=e=>{if(pickStart)box(pickStart,point(e),false)};
sw.onpointerup=e=>{if(pickStart)box(pickStart,point(e),true);pickStart=null};
sw.onpointercancel=()=>pickStart=null;
$('apply').onclick=()=>{pattern=draft;if(selected)data.color=selected;sheet(null);garment();raw=null};
$('discard').onclick=()=>{sheet(null);raw=null};
