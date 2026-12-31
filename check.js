const fs=require('fs'),vm=require('vm'),assert=require('assert');
let store=JSON.stringify({name:'حسن',sex:0,cut:2,color:"#000000",sizes:[[179,44,99,84,99,56,33],[165,38,90,69,98,55,27]]});
let html=fs.readFileSync('index.html','utf8'),queue=[],last;
function el(){return {style:{setProperty(){}},children:[],firstElementChild:{},dataset:{},clientWidth:220,clientHeight:350,classList:{toggle(){}},append(x){this.children.push(x)},setAttribute(){},addEventListener(){},getContext(k){if(k!=='2d')return null;return {putImageData(d){last=d.pix}}}}}
let nodes=Object.fromEntries(Array.from(html.matchAll(/ id=([a-zA-Z]+)/g),m=>[m[1],el()]));
for(let [k,n] of Object.entries({sex:2}))nodes[k].children=Array.from({length:n},el);
let context=vm.createContext({document:{getElementById:n=>nodes[n],createElement:el,querySelectorAll:()=>[]},window:{addEventListener(){}},atob,ImageData:class{constructor(pix){this.pix=pix}},devicePixelRatio:1,requestAnimationFrame:f=>queue.push(f),setTimeout(){},clearTimeout(){},localStorage:{getItem:()=>store,setItem:(k,v)=>store=v}});
let run=s=>vm.runInContext(s,context);
for(let f of ['mesh.js','render.js','gpu.js','studio.js'])run(fs.readFileSync(f,'utf8'));
function flush(){while(queue.length)queue.shift()();assert(last.some(x=>x>0));return Buffer.from(last)}
flush();assert.equal(nodes.num.value,179);
for(let sex of [1,0]){
 nodes.person.onclick();nodes.sex.children[sex].onclick();nodes.accept.onclick();flush();
 for(let i=0;i<7;i++){
 run('choose('+i+')');let a=flush();nodes.plus.onclick();let b=flush();assert(!a.equals(b));nodes.minus.onclick();flush()
 }
}
nodes.save.onclick();assert.equal(JSON.parse(store).sizes[0][0],179);
assert(!('cut' in JSON.parse(store)));console.log('Profile, 14 adjustments, two mannequins passed');
