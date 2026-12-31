const fs=require('fs'),assert=require('assert'),vm=require('vm');
const html=fs.readFileSync('index.html','utf8'),js=html.split('<script>')[1].split('</script>')[0];
let nodes={},paths=[],path='',saved;
function element(){return {children:[],append(b){this.children.push(b)},classList:{toggle(){}},clientWidth:360,clientHeight:355,getContext(){return context}}}
const context={beginPath(){path=''},setTransform(){paths=[]},ellipse(){},closePath(){},lineTo(x,y){assert(Number.isFinite(x+y));path+=x.toFixed(2)+','+y.toFixed(2)+' '},stroke(){paths.push([path,this.fillStyle])},fill(){}};
function run(){vm.runInNewContext(js,{scrollTo(){},document:{getElementById:id=>nodes[id]??=element(),createElement:element},window:{},devicePixelRatio:1,localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v}});nodes.enter.onclick()}
run();nodes.length.value=85;nodes.fabric.value='#ffe6a2';nodes.studio={hidden:true};nodes.name.value='حسن';
fs.writeFileSync('model.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="-60 -210 120 220" width="240" height="440">'+paths.map(([p,c])=>'<polygon points="'+p+'" fill="'+c+'" stroke="'+c+'" stroke-width=".3"/>').join('')+'</svg>');
for(let sex of ['female','male']){
 nodes[sex].onclick();
 for(let tab of nodes.tabs.children){
 tab.onclick();let before=JSON.stringify(paths);nodes.plus.onclick();assert(before!==JSON.stringify(paths))}
}
nodes.save.onclick();nodes={};run();assert.equal(nodes.value.value,179);assert.equal(nodes.name.value,'حسن');let first=JSON.stringify(paths);nodes.reset.onclick();assert(first!==JSON.stringify(paths));console.log('Passed')
nodes.length.value=85;nodes.fabric.value='#ffe6a2';nodes.studio={hidden:true};
nodes.female.onclick();nodes.try.onclick();assert(!nodes.studio.hidden);
const cape=JSON.stringify(paths);
nodes.dress.onclick();assert(JSON.stringify(paths)!==cape);
nodes.basic.onclick();assert(JSON.stringify(paths)!==cape);
nodes.cape.onclick();nodes.length.value=100;nodes.length.oninput();assert(JSON.stringify(paths)!==cape);
fs.writeFileSync('dress.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="-60 -210 120 220" width="240" height="440">'+paths.map(([p,c])=>'<polygon points="'+p+'" fill="'+c+'" stroke="'+c+'" stroke-width=".3"/>').join('')+'</svg>');
const beforeCompare=JSON.stringify(paths);
nodes.compare.onclick();assert.notEqual(JSON.stringify(paths),beforeCompare);
nodes.compare.onclick();assert.equal(JSON.stringify(paths),beforeCompare);
console.log('Wardrobe passed')
