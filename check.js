const fs=require('fs'),assert=require('assert');
let store=JSON.stringify({name:'حسن',sex:0,cut:2,color:"#000000",sizes:[[178,45,100,85,98,56,32],[165,38,90,69,98,55,27]]});
let html=fs.readFileSync('index.html','utf8'),queue=[],last;
function el(){return {setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0}},style:{setProperty(){}},children:[],dataset:{},clientWidth:390,clientHeight:560,classList:{toggle(){}},append(x){this.children.push(x)},setAttribute(){},addEventListener(){},getContext(k){if(k!=='2d')return null;return {putImageData(d){last=d.pix}}}}}
let nodes=Object.fromEntries(Array.from(html.matchAll(/ id=([a-zA-Z]+)/g),m=>[m[1],el()]));
nodes.sex.children=[el(),el()];nodes.overlay.hidden=true;nodes.entry.hidden=true;
let context={document:{getElementById:n=>nodes[n],createElement:el,querySelectorAll:()=>[]},window:{addEventListener(){}},atob,ImageData:class{constructor(pix){this.pix=pix}},devicePixelRatio:process.env.EXPORT?2:0.5,requestAnimationFrame:f=>queue.push(f),setTimeout(){},clearTimeout(){},localStorage:{getItem:()=>store,setItem:(k,v)=>store=v}};
const api=new Function(...Object.keys(context),['mesh.js','render.js','gpu.js','tape.js','studio.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n')+'\nreturn ()=>({pose,offsetX,cut,grips,targets,progress,modelH,P,normal,ix,meta})')(...Object.values(context));
let now=0;
function tick(ms=0){now+=ms;assert(queue.length);queue.shift()(now);assert(last.some(x=>x>0));assert(!/NaN|Infinity/.test(nodes.tape.innerHTML));return Buffer.from(last)}
function exportFrame(key){
 if(!process.env.EXPORT)return;
 let {pose,offsetX,cut,modelH,P,normal,ix,meta}=api();
 fs.writeFileSync('/tmp/view'+key+'.json',JSON.stringify({pose,offsetX,modelH,svg:nodes.tape.innerHTML,field:nodes.current.textContent,value:nodes.num.value,tip:nodes.tip.textContent}));
 for(let [tag,b] of Object.entries({P,normal,ix,meta}))fs.writeFileSync('/tmp/m'+key+tag,Buffer.from(b.buffer,b.byteOffset,b.byteLength))
}
tick();assert.equal(nodes.fields.children.length,7);
function touch(event,id,x,y){nodes.view['onpointer'+event]({pointerId:id,clientX:x,clientY:y})}
for(let sex of [1,0]){
 nodes.sex.children[sex].onclick();tick();tick(550);assert(nodes.entry.hidden);exportFrame(sex+'all');
 for(let i=0;i<7;i++){
  assert.equal(api().targets.length,7);
  nodes.fields.children[i].onclick();tick();tick(260);assert(!api().grips.length);
  tick(440);assert.equal(api().grips.length,2);assert(!nodes.entry.hidden);
  let {pose,cut,grips}=api();
  if(i>0){assert(pose.zoom>1);assert(cut.width>3)}
  exportFrame(sex+''+i);
  let [x,y]=grips[1],v=Number(nodes.num.value);
  assert(x<390&&x>0&&y>0&&y<560);
  touch('down',1,x,y);touch('move',1,x+10,y+10);touch('up',1,x+10,y+10);tick();assert(nodes.num.value>v);
  nodes.undo.onclick();tick();assert.equal(nodes.num.value,v);
  touch('down',1,10,10);touch('down',2,60,10);touch('move',2,80,10);touch('up',2,80,10);touch('up',1,10,10);tick();assert(nodes.num.value>v);
  nodes.back.onclick();tick();tick(520)
 }
}
let [x,y]=api().targets[2];touch('down',1,x,y);touch('up',1,x,y);tick();tick(900);
assert.equal(nodes.current.textContent,'الصدر');
nodes.num.onchange({target:{value:'١٠٣٫٥'}});tick();assert.equal(nodes.num.value,103.5);
nodes.slide.oninput({target:{value:'103.7'}});tick();assert.equal(nodes.num.value,103.7);nodes.confirm.onclick();tick();tick(520);assert.equal(JSON.parse(store).sizes[0][2],103.7);
console.log('14 guides, grip, pinch, undo, Arabic decimals, save passed')
