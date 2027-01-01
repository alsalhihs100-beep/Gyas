'use strict'
const by=id=>document.getElementById(id),sheetEl=by('sheet'),panel=by('card')
const labels=['الكتف إلى القدم','عرض الكتفين','محيط الصدر','محيط الخصر','محيط الأرداف','محيط الفخذ','محيط الذراع','الوزن','محيط المعصم']
const low=[96,30,65,50,70,35,18,1,9],high=[184,60,155,150,160,95,55,500,35]
const defaults=[[142.4,45,100,85,98,56,32,null,18],[132,38,90,69,98,55,27,null,16]]
const skinTint={value:new T.Color()},hairTint={value:new T.Color()}
const skinColors=[0xffffff,0xffdbbe,0xe0aa81,0xbd805e,0x915439],hairColors=[0xffffff,0x6b6056,0xff9d61,0xf26d4b]
let db={rooms:[],active:-1},measuring=false,body=null,raw=null,dummy=null,draft=null,timer
try{const saved=JSON.parse(localStorage.getItem('jarreb.rooms.1'));if(Array.isArray(saved?.rooms))db=saved}catch{}
function notify(v){clearTimeout(timer);by('toast').textContent=v;by('toast').hidden=false;timer=setTimeout(()=>by('toast').hidden=true,2200)}
function persist(){try{localStorage.setItem('jarreb.rooms.1',JSON.stringify(db));return true}catch{notify('تعذّر الحفظ على الجهاز');return false}}
function current(){return db.rooms[db.active]}
function values(){return current()?.sizes||defaults[sex]}
function add(parent,tag,text,cls=''){const e=document.createElement(tag);e.textContent=text;e.className=cls;parent.append(e);return e}
function btn(p,title,fn,cls=''){let b=add(p,'button',title,cls);b.onclick=fn;return b}
function closeSheet(){sheetEl.hidden=true;panel.replaceChildren()}
function dialog(title,back=closeSheet){
 panel.replaceChildren();sheetEl.hidden=false;panel.scrollTop=0
 const row=add(panel,'div','','row');add(row,'h2',title);btn(row,'×',back).ariaLabel='إغلاق'
}
sheetEl.onclick=e=>{if(e.target===sheetEl)closeSheet()}
function format(v,i){return v==null?'اختياري':v+(i===7?' كجم':' سم')}
function bindFit(o){body=o;raw=o.geometry.attributes.position.array.slice()}
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b))
function ratios(){
 let h=values()[0]/defaults[sex][0]
 return values().map((v,i)=>i===7?1:clamp(v/defaults[sex][i]/h,.78,1.28))
}
function profile(y,f){
 const points=[[.1,1],[.4,1+(f[5]-1)*.45],[.51,f[4]],[.628,f[3]],[.722,f[2]],[.8,f[1]],[.858,1]]
 for(let i=1;i<points.length;i++)if(y<=points[i][0]){
 const [a,x]=points[i-1],[b,z]=points[i];let t=clamp((y-a)/(b-a),0,1);return x+(z-x)*t*t*(3-2*t)}
 return 1
}
function fitFabric(coords){
 let f=ratios()
 for(let i=0;i<coords.length;i+=3){
 const y=coords[i+1],scale=profile(y,f)
 coords[i]*=scale;coords[i+2]*=scale
 }
}
function applyFit(){
 if(!body)return
 const p=body.geometry.attributes.position,f=ratios(),h=sex?1.68:1.78
 for(let j=0;j<raw.length;j+=3){
 let x=raw[j],y=raw[j+1]/h,z=raw[j+2],side=Math.sign(x),ax=Math.abs(x)/h,scale=profile(y,f)
 let arm=y>.42&&ax>Math.max(.096,.465-.54*y)
 if(arm){
 let w=clamp((.79-y)*14,0,1),center=side*h*(.105+(.79-y)*.49)
 let m=1+(f[y<.58?8:6]-1)*w
 p.array[j]=x+(x-center)*(m-1)+side*h*(f[1]-1)*.105+side*h*Math.max(0,f[4]-1,f[3]-1)*.092*w
 p.array[j+2]=z*m
 }else{
 let leg=clamp((.51-y)/.09,0,1)*clamp((y-.28)/.1,0,1)
 p.array[j]=x*scale+leg*(x-side*h*.065)*(f[5]-scale)
 p.array[j+2]=z*(scale+leg*(f[5]-scale))
 }
 }
 p.needsUpdate=true
 const room=current()
 skinTint.value.set(skinColors[room?.skin||0]);hairTint.value.set(hairColors[room?.hair||0])
}
function setupView(){
 styleId=-1;styleNum.value=-1;applyFit()
 by('swap').hidden=false;wardrobe.hidden=!sex;controls.hidden=false;rack.hidden=true
 setMode(0)
 if(sex&&current()?.dress>=0)wear(current().dress)
}
function openAvatar(id){
 closeSheet();exitMeasure();db.active=id;persist()
 let target=current()?.sex??1
 releaseDress();styleNum.value=styleId=-1
 if(target!==sex){controls.hidden=rack.hidden=wardrobe.hidden=true;load(target)}else setupView()
}
function mainMenu(){
 if(busy)return
 if(measuring){fieldsMenu();return}
 dialog('جرّب AI')
 btn(panel,'غرفة القياس',()=>list(false),'wide on')
 btn(panel,'اختيار الأفتار',()=>list(true),'wide')
 btn(panel,'غرفة التجربة',tryOn,'wide')
 if(current())btn(panel,'تخصيص الأفتار',custom,'wide')
 add(panel,'small','تُحفظ الغرف والقياسات على هذا الجهاز. الأبعاد المعروضة على الأفتار تقريبية.')
}
function tryOn(){
 closeSheet()
 if(!sex){let n=db.rooms.findIndex(v=>v.sex===1);if(n<0){create(true,1);return}openAvatar(n)}
 if(busy){if(current()){current().dress=0;persist()}return}
 selectDress(current()?.dress>=0?current().dress:0)
}
function selectDress(i){if(busy||measuring||!sex)return;wear(i);if(current()){current().dress=i;persist()}}
function list(avatars){
 dialog(avatars?'اختيار الأفتار':'غرفة القياس',mainMenu)
 db.rooms.forEach((room,id)=>{
  const r=add(panel,'div','','row');add(r,'b',(avatars?'أفتار ':'غرفة ')+room.name)
  btn(r,avatars?'عرض':'الدخول',()=>{if(avatars)openAvatar(id);else details(id)},'on')
 })
 if(!db.rooms.length)add(panel,'small','ابدأ بإضافة الاسم والنوع والقياسات.')
 btn(panel,avatars?'أفتار جديد':'الدخول لغرفة جديدة',()=>create(avatars),'wide on')
}
function create(avatar,fixed){
 dialog(avatar?'أفتار جديد':'غرفة جديدة',()=>list(avatar))
 const label=add(panel,'label','الاسم'),name=add(label,'input','');name.placeholder='أدخل الاسم';name.maxLength=36
 let gender=fixed??1
 const row=add(panel,'div','','row')
 for(let i of [1,0])if(fixed==null||fixed===i)btn(row,i?'أنثى':'ذكر',()=>{gender=i;options()},i===gender?'on':'')
 const select=add(add(panel,'label','القياسات'),'select','')
 function options(){
  for(let b of row.children)b.classList.toggle('on',b.textContent===(gender?'أنثى':'ذكر'))
  select.replaceChildren(new Option('قياس جديد',''))
  db.rooms.forEach((v,i)=>{if(v.sex===gender)select.add(new Option('قياس '+v.name,String(i)))})
 }
 options()
 let error=add(panel,'small','','err')
 btn(panel,'التالي',()=>{
 const n=name.value.trim()
 if(!n){error.textContent='أدخل الاسم أولًا';return}
 const src=select.value===''?null:db.rooms[+select.value]
 const v={name:n,sex:gender,sizes:(src?.sizes||defaults[gender]).slice(),history:[],skin:0,hair:0,dress:fixed===1?0:-1}
 db.rooms.push(v);db.active=db.rooms.length-1
 if(!persist()){db.rooms.pop();db.active=-1;return}
 if(src&&avatar)openAvatar(db.active);else startMeasure(db.active,v.sizes)
 },'wide on')
}
function details(id){
 const room=db.rooms[id]
 dialog('غرفة '+room.name,()=>list(false))
 function show(p,vals){vals.forEach((v,i)=>{const r=add(p,'div','','row');add(r,'b',labels[i]);add(r,'span',format(v,i))})}
 btn(panel,'متابعة القياس',()=>startMeasure(id,room.sizes),'wide on')
 btn(panel,'قياس جديد',()=>startMeasure(id,defaults[room.sex]),'wide')
 btn(panel,'عرض الأفتار',()=>openAvatar(id),'wide')
 add(panel,'h3','القياسات الحالية').style.marginTop='18px';show(panel,room.sizes)
 add(panel,'h3','القياسات السابقة')
 if(!room.history.length)add(panel,'small','لا توجد قياسات سابقة.')
 room.history.forEach(h=>{let el=add(panel,'details','');add(el,'summary',new Date(h.time).toLocaleString('ar-SA-u-ca-gregory'));show(el,h.sizes);btn(el,'استخدام القياس',()=>startMeasure(id,h.sizes),'wide')})
}
function custom(){
 const v=current();if(!v)return list(true)
 dialog('أفتار '+v.name)
 for(let [title,pal,key] of [['البشرة',skinColors,'skin'],['لون الشعر',hairColors,'hair']]){
 add(panel,'label',title);let row=add(panel,'div','','row')
 pal.forEach((c,i)=>{let b=btn(row,'',()=>{v[key]=i;applyFit();persist();custom()},'tone'+(v[key]===i?' chosen':''));b.style.background='#'+c.toString(16).padStart(6,'0');b.ariaLabel=title+' '+(i+1)})
 }
 btn(panel,'تم',closeSheet,'wide on')
}
function startMeasure(id,vals){
 closeSheet();draft={id,v:vals.slice()};measuring=true;root.visible=false
 by('swap').hidden=wardrobe.hidden=controls.hidden=rack.hidden=true
 by('info').textContent='غرفة '+db.rooms[id].name
 by('dots').hidden=by('info').hidden=by('finish').hidden=false
 zoom=1;frameCamera();drawDummy()
}
function dropDummy(){if(dummy){s.remove(dummy);dummy.geometry.dispose();dummy.material.dispose();dummy=null}}
function drawDummy(){
 if(!measuring)return
 dropDummy();dummy=mannequin(db.rooms[draft.id].sex,draft.v);s.add(dummy)
 r.render(s,cam)
 const dots=by('dots');dots.replaceChildren()
 const gap=innerHeight/(cam.top-cam.bottom)
 const coords=[[-.12,.8],[.12,.8],[-.08,.732],[.071,.62],[-.1,.505],[.091,.417],[.155,.687],[.19,.082],[.19,.527]]
 coords.forEach(([x,y],i)=>{
 const b=btn(dots,i===7?'الوزن':i===0?'الطول':'',()=>edit(i),i===7||i===0?'tag':'')
 b.ariaLabel=labels[i];b.style.left=clamp(innerWidth/2+x*gap,35,innerWidth-35)+'px';b.style.top=innerHeight/2+(.5-y)*gap+'px'
 })
}
function exitMeasure(){
 if(!measuring)return
 dropDummy();measuring=false;root.visible=true
 by('dots').hidden=by('info').hidden=by('finish').hidden=true;draft=null
}
function fieldsMenu(){
 dialog('قياسات '+db.rooms[draft.id].name)
 const grid=add(panel,'div','','grid')
 labels.forEach((label,i)=>{let b=btn(grid,label,()=>edit(i,true));add(b,'span',format(draft.v[i],i))})
 btn(panel,'حفظ والتالي',saveMeasure,'wide on')
 btn(panel,'إلغاء التعديل',()=>{closeSheet();exitMeasure();setupView()},'wide')
}
function edit(i,grid=false){
 const back=grid?fieldsMenu:closeSheet
 dialog(labels[i]+' ('+(i===7?'كجم':'سم')+')',back)
 let input=add(panel,'input','');input.inputMode='decimal';input.value=draft.v[i]??''
 const err=add(panel,'small','','err')
 function ok(){
 let t=input.value.trim().replace(/[٠-٩۰-۹]/g,c=>c.charCodeAt(0)&15).replace(/[٫,]/g,'.')
 if(!(i===7&&!t)&&(!/^\d+(\.\d{1,2})?$/.test(t)||+t<low[i]||+t>high[i])){err.textContent='أدخل قيمة بين '+low[i]+' و'+high[i];return}
 draft.v[i]=t?+t:null;drawDummy();back()
 }
 btn(panel,'اعتماد',ok,'wide on');input.onkeydown=e=>{if(e.key==='Enter')ok()};input.focus();input.select()
}
function saveMeasure(){
 const room=db.rooms[draft.id],old=db.active,prev=room.sizes,hist=room.history
 if(room.time&&JSON.stringify(prev)!==JSON.stringify(draft.v))room.history=[{time:room.time,sizes:prev},...hist]
 const time=room.time;room.time=Date.now();room.sizes=draft.v.slice();db.active=draft.id
 if(!persist()){room.sizes=prev;room.history=hist;room.time=time;db.active=old;return}
 openAvatar(db.active);notify('تم حفظ القياسات')
}
by('fields').onclick=fieldsMenu;by('nextStep').onclick=saveMeasure
by('hub').onclick=mainMenu;by('swap').textContent='الأفتار';by('swap').onclick=()=>{if(!busy)list(true)}
wardrobe.onclick=()=>selectDress(styleId<0?0:-1)
for(let b of rack.children)b.onclick=()=>selectDress(+b.dataset.id)
window.addEventListener('resize',drawDummy)
load(current()?.sex??1);requestAnimationFrame(render)
