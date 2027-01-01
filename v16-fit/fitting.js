(()=>{
 const load=src=>new Promise((ok,no)=>{let s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)})
 let net
 async function init(){
 if(!net){
 await load('vision.js');await load('weights.js')
 const [model,wasm]=dressNet;window.dressNet=null
 net=await Segmenter.createFromOptions({wasmLoaderPath:'vision_wasm_internal.js',wasmBinaryPath:wasm},{baseOptions:{modelAssetBuffer:Uint8Array.from(atob(model),c=>c.charCodeAt(0))},outputCategoryMask:true,outputConfidenceMasks:false})
 }
 return net
 }
 const btn=document.createElement('button'),input=$('dressInput'),status=$('fitStatus'),bar=$('fitBar')
 btn.id='tryDress';btn.innerHTML='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M8 3v4l2 4-6 10h16l-6-10 2-4V3M8 6q4 4 8 0M10 11h4"/></svg>غرفة التجربة'
 $('rail').append(btn);btn.onclick=()=>input.click()
 input.onchange=async()=>{
 const file=input.files[0];input.value='';if(!file)return
 pause();$('rail').hidden=bar.hidden=true;status.hidden=false;status.textContent='جارٍ فصل الفستان…';btn.disabled=true
 try{
 const bitmap=await createImageBitmap(file)
 const c=document.createElement('canvas'),w=c.width=Math.min(bitmap.width,960),h=c.height=Math.round(w*bitmap.height/bitmap.width),g=c.getContext('2d',{willReadFrequently:true})
 g.drawImage(bitmap,0,0,w,h);bitmap.close()
 const seg=await init()
 seg.segment(c,result=>{
 const mask=result.categoryMask.getAsUint8Array()
 dress(c,g,mask)
 })
 status.hidden=true
 }catch(e){if(!layer)clear();else bar.hidden=false;console.error(String(e).slice(0,220));status.textContent='تعذّر فصل الفستان، جرّبي صورة أمامية أوضح';setTimeout(()=>status.hidden=true,4000)}
 finally{btn.disabled=false}
 }
 let layer=null,oldMotion,dx=0,dy=0,k=1,waiting=false
 const canvas=document.createElement('canvas')
 canvas.id='cloth';canvas.hidden=true;$('stage').append(canvas)
 function pause(){
 if(!waiting){oldMotion=moving;waiting=true}
 moving=false;transition=null;pose=goal();paint(true)
 }
 function resume(){if(waiting)moving=oldMotion;waiting=false;paint()}
 function clear(){
 layer=null;canvas.hidden=bar.hidden=true;view.style.clipPath='';$('rail').hidden=false;resume()
 }
 const actions=bar.querySelectorAll('button')
 actions[0].onclick=()=>{bar.hidden=true;$('rail').hidden=false}
 actions[1].onclick=()=>input.click()
 actions[2].onclick=()=>{dx=dy=0;k=1;place()}
 actions[3].onclick=clear
 const fingersFit=new Map()
 function distance(){let [a,b]=fingersFit.values();return Math.hypot(a.x-b.x,a.y-b.y)}
 canvas.onpointerdown=e=>{
 e.stopPropagation();bar.hidden=false;$('rail').hidden=true
 canvas.setPointerCapture(e.pointerId);fingersFit.set(e.pointerId,e)
 }
 canvas.onpointermove=e=>{
 const p=fingersFit.get(e.pointerId);if(!p)return
 e.stopPropagation()
 const two=fingersFit.size===2,last=two&&distance()
 fingersFit.set(e.pointerId,e)
 if(two&&last)k=Math.max(.55,Math.min(1.55,k*distance()/last))
 else{dx+=e.x-p.x;dy+=e.y-p.y}
 place()
 }
 canvas.onpointerup=canvas.onpointercancel=e=>{e.stopPropagation();fingersFit.delete(e.pointerId)}
 for(const id of ['avatar','room'])$(id).addEventListener('click',()=>{if(layer)clear()},true)
 function place(){
 if(!layer)return
 const {w,h,base}=metrics(),H=size()[0]/.8*base*goal().zoom
 const top=(h-H)/2
 const g=canvas.getContext('2d')
 canvas.width=w*2;canvas.height=h*2;g.scale(2,2)
 g.drawImage(layer,w/2+dx-H*.35*k,top+H*.157+dy,H*.70*k,H*.786*k)
 }
 new ResizeObserver(place).observe(view)
 function dress(c,g,mask){
 const W=c.width,H=c.height,N=W*H
 if(mask.length!==N)throw Error('mask dimensions')
 // Keep the largest 4-connected clothing region and ignore UI, faces and skin.
 const q=new Int32Array(N),seen=new Uint8Array(N)
 let best=[]
 for(let i=0;i<N;i++){
 if(seen[i]||mask[i]!==4)continue
 let n=1;q[0]=i;seen[i]=1
 for(let j=0;j<n;j++){
 const p=q[j]
 for(let t of [p-1,p+1,p-W,p+W])if(mask[t]===4&&!seen[t]){seen[t]=1;q[n++]=t}
 }
 if(n>best.length)best=q.slice(0,n)
 }
 if(best.length<N*.012)throw Error('no dress')
 let top=H,bottom=0
 seen.fill(0)
 for(let p of best){const y=Math.floor(p/W);top=Math.min(top,y);bottom=Math.max(bottom,y);seen[p]=1}
 const L=bottom-top
 if(L<50)throw Error('too small')
 const src=g.getImageData(0,0,W,H).data
 const out=document.createElement('canvas'),w=out.width=840,h=out.height=1120,ctx=out.getContext('2d'),im=ctx.createImageData(w,h)
 const edge=(y)=>{let a=W,b=0;for(let x=0;x<W;x++)if(seen[y*W+x]){a=Math.min(a,x);b=x}return [a,b]}
 let [a,b]=edge(top+Math.floor(L*.15)),[l,r]=edge(top+Math.floor(L*.45))
 const cape=b>a&&(b+a-l-r)/(b-a)>.23
 const widths=[[0,.067],[.07,.126],[.2,.12],[.32,.09],[.48,.13],[.6,.135],[.8,.123],[1,.135]]
 if(cape){
 // Use a continuous mapping so gaps between the cape and bodice don't tear the fabric.
 const anchors=[[0,.30,.95,.110],[.08,.31,.993,.134],[.19,.32,.95,.103],[.27,.305,.915,.089],[.40,.212,.943,.121],[.49,.205,.90,.132],[.68,.283,.812,.118],[.86,.33,.883,.116],[1,.243,.998,.148]]
 const fill=new Uint8Array(w*h);const D=b-a
 const sample=(x,y)=>Math.max(0,Math.min(N-1,Math.round(y)*W+Math.round(x)))
 const center=sample(a+.57*D,top+.18*L)*4
 const leftAt=Array.from({length:h},(_,i)=>edge(top+Math.round(L*(.048+.932*i/h)))[0])
 const warm=src[center]-src[center+2]>20
 for(let y=0;y<h;y++){
 const f=y/h
 let j=1;while(anchors[j][0]<f)j++
 const A=anchors[j-1],B=anchors[j],s=(f-A[0])/(B[0]-A[0])
 const mix=i=>A[i]+(B[i]-A[i])*s
 const half=mix(3)*1200
 for(let x=0;x<w;x++){
 const t=(x-w/2)/(2*half)+.5
 const floorY=y;const capeWidth=1200*(.005+.1*Math.sin(Math.PI*Math.min(1,f*1.16))**1.1)
 const edgeDist=w/2-half-x
 if(t<0&&edgeDist>capeWidth)continue
 if(t>1 && (f>.166 || x>w/2+126+f*260))continue
 const u=t<0?mix(1)-(mix(1)-(leftAt[floorY]-a)/D)*edgeDist/capeWidth:mix(1)+t*(mix(2)-mix(1))
 const X=a+u*D,Y=top+L*(.048+f*.932)
 if(X<0||X>=W)continue
 let p=sample(X,Y)
 const inner=t>0&&f<.91
 const blocked=warm&&((f>.209&&f<.374&&t>.40)||(f<.22&&t<.35&&src[p*4+1]<183)||(src[4*p]-src[4*p+2]<10||src[4*p+1]<152||src[p*4]-src[p*4+1]>58))
 const gap=!seen[p]||blocked
 if(gap){
 fill[y*w+x]=1
 if(!inner&&f>.905)continue
 
 p=sample(a+(.37+.37*Math.abs(Math.sin(t*1.9)))*D,top+L*(.12+.055*Math.sin(3*f+.75*t)**2))
 }
 let alpha=1
 if(f<.075)alpha=Math.min(1,Math.max(0,(f-.003-.012*Math.max(0,t))*130))
 if(f>.88)alpha*=Math.max(0,Math.min(1,(1-f-.018*Math.sin(173*x))*60))
 
 if(t<0&&f>.87&&!seen[p])continue
 if(f<.08&&t>1)alpha*=Math.min(1,f*60)
 const o=(y*w+x)*4
 const shade=gap?.97+.026*Math.sin(t*5):1
 for(let i=0;i<3;i++)im.data[o+i]=src[4*p+i]*shade
 im.data[o+3]=Math.round(alpha*255)
 }
 }
 // Diffuse neighbouring fabric into occluded areas at progressively finer scales.
 const pixels=im.data
 for(let step of [32,16,8,4,2,1]){
 const stride=step*w
 for(let pass=0;pass<5;pass++){
 for(let y=step;y<h-step;y++)for(let x=step;x<w-step;x++){
 const i=y*w+x
 if(!fill[i]||!pixels[4*i+3])continue
 const o=i*4
 for(let ch=o;ch<o+3;ch++){
 let total=0,count=0
 for(let j of [-step,step,-stride,stride])if(pixels[o+j*4+3]){
 total+=pixels[ch+j*4];count++
 }
 if(count)pixels[ch]=total/count
 }
 }
 }
 }
 }else
 for(let y=0;y<h;y++){
 const f=y/h,Y=top+Math.floor((L+1)*f)
 let [left,right]=edge(Y)
 if(left>=right)continue
 let j=1;while(widths[j][0]<f)j++
 const [u,v]=widths[j-1],[m,n]=widths[j],half=(v+(n-v)*(f-u)/(m-u))*1200
 const extra=0
 const x0=Math.round(w/2-half-extra),x1=Math.round(w/2+half)
 for(let x=x0;x<x1;x++){
 const X=Math.round(left+(right-left)*(x-x0)/(x1-x0))
 let p=Y*W+X
 if(!seen[p]){
 let center=Math.floor((left+right)/2)

 let t=X
 while(t!==center&&!seen[Y*W+t])t+=Math.sign(center-t)

 p=Y*W+t
 if(!seen[p])continue
 }
 const o=(y*w+x)*4
 for(let i=0;i<3;i++)im.data[o+i]=src[p*4+i]
 im.data[o+3]=Math.min(255,90*Math.min(x-x0,x1-x))
 }
 }
 ctx.putImageData(im,0,0);layer=out
 dx=dy=0;k=1;canvas.hidden=bar.hidden=false;$('rail').hidden=true;place()
 }
})()
