const fs=require('fs'),assert=require('assert');
let store=JSON.stringify({name:'حسن',sex:0,cut:2,color:"#000000",sizes:[[178,45,100,85,98,56,32],[165,38,90,69,98,55,27]]});
let html=fs.readFileSync('index.html','utf8'),queue=[],last;
function el(){return {style:{setProperty(){}},children:[],dataset:{},clientWidth:390,clientHeight:560,classList:{toggle(){}},append(x){this.children.push(x)},setAttribute(){},addEventListener(){},getContext(k){if(k!=='2d')return null;return {putImageData(d){last=d.pix}}}}}
let nodes=Object.fromEntries(Array.from(html.matchAll(/ id=([a-zA-Z]+)/g),m=>[m[1],el()]));
nodes.sex.children=[el(),el()];nodes.overlay.hidden=true;nodes.entry.hidden=true;
let context={document:{getElementById:n=>nodes[n],createElement:el,querySelectorAll:()=>[]},window:{addEventListener(){}},atob,ImageData:class{constructor(pix){this.pix=pix}},devicePixelRatio:process.env.EXPORT?2:0.5,requestAnimationFrame:f=>queue.push(f),setTimeout(){},clearTimeout(){},localStorage:{getItem:()=>store,setItem:(k,v)=>store=v}};
const api=new Function(...Object.keys(context),['mesh.js','render.js','gpu.js','tape.js','studio.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n')+'\nreturn ()=>({pose,offsetX,cut,progress,modelH,P,normal,ix,meta})')(...Object.values(context));
let now=0;
function tick(ms=0){now+=ms;assert(queue.length);queue.shift()(now);assert(last.some(x=>x>0));assert(!/NaN|Infinity/.test(nodes.tape.innerHTML));return Buffer.from(last)}
function exportFrame(key){
 if(!process.env.EXPORT)return;
 let {pose,offsetX,cut,modelH,P,normal,ix,meta}=api();
 fs.writeFileSync('/tmp/view'+key+'.json',JSON.stringify({pose,offsetX,modelH,svg:nodes.tape.innerHTML,field:nodes.current.textContent,value:nodes.num.value,tip:nodes.tip.textContent}));
 for(let [tag,b] of Object.entries({P,normal,ix,meta}))fs.writeFileSync('/tmp/m'+key+tag,Buffer.from(b.buffer,b.byteOffset,b.byteLength))
}
tick();assert.equal(nodes.fields.children.length,8);
for(let sex of [1,0]){
 nodes.sex.children[sex].onclick();tick();tick(550);assert(nodes.entry.hidden);exportFrame(sex+'all');
 for(let i=0;i<7;i++){
  nodes.fields.children[i+1].onclick();tick();tick(260);
  assert(nodes.entry.hidden);assert(!nodes.tape.innerHTML);
  tick(440);assert(nodes.entry.hidden);assert(nodes.tape.innerHTML);
  let a=tick(340);assert(!nodes.entry.hidden);assert.equal(api().progress,1);
  let {pose,cut}=api();
  if(i>0){assert(pose.zoom>1);assert(cut.width>3)}
  console.log(sex,i,pose.zoom.toFixed(2),cut?.width.toFixed(1));
  exportFrame(sex+''+i);
  nodes.plus.onclick();let b=tick();assert(!a.equals(b));nodes.minus.onclick();tick()
 }
 nodes.fields.children[0].onclick();tick();tick(520)
}
nodes.save.onclick();assert.equal(JSON.parse(store).sizes[0][0],178);assert(!('cut' in JSON.parse(store)));
nodes.fields.children[2].onclick();tick();nodes.fields.children[3].onclick();tick();tick(1000);
assert.equal(nodes.current.textContent,'الصدر');
nodes.num.onchange({target:{value:'١٠٣'}});tick();assert.equal(nodes.num.value,103);
console.log('Profile, guided timing, interrupted selection, numeric entry, two mannequins and 14 changes passed');
