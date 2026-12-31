// Hardware path shares calibrated geometry, normals and occlusion with the CPU renderer.
const vs=`#version 300 es
precision highp float;
layout(location=0) in vec3 p;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 meta;
uniform vec4 orbit;
uniform vec3 frame;
uniform vec2 shift;
out vec3 obj;out vec3 n;
out vec4 surface;
vec3 rotate(vec3 v){
 float z=orbit.x*v.z-orbit.y*v.x;
 return vec3(v.x*orbit.x+v.z*orbit.y,v.y*orbit.z-z*orbit.w,z*orbit.z+v.y*orbit.w);
}
void main(){
 vec3 pos=rotate(p-vec3(0.,frame.z,0.));
 gl_Position=vec4(pos.xy*frame.xy+shift,-pos.z/200.,1.);
 obj=p;n=rotate(normal);surface=vec4(p.xy,meta);
}`;
const fsSource=`#version 300 es
precision highp float;
in vec3 obj;in vec3 n;
in vec4 surface;

out vec4 frag;
void main(){
 vec3 N=normalize(n);
 float key=clamp(.25+dot(N,vec3(-.55,.55,.51)),0.,1.);
 float light=(.47+.49*key+.12*N.y+.12*max(0.,N.x))*surface.w;
 float spec=(pow(max(0.,dot(N,vec3(-.38,.38,.843))),23.)*29.
             +pow(max(0.,dot(N,vec3(.91,.36,.2))),8.)*87.
             +pow(1.-clamp(N.z,0.,1.),4.)*21.)*surface.w;
 vec3 body=vec3(42.,143.,145.)*light;
 float rim=pow(1.-clamp(N.z,0.,1.),2.);
 vec3 col=body+spec*vec3(1.,.94,.86);
 float Y=obj.y;float X=obj.x;
  float grid=1.-smoothstep(.03,.12,abs(sin(Y*1.09)));
  float mer=1.-smoothstep(.02,.075,abs(sin(X*1.2)));
  col=body+vec3(46.,204.,183.)*(.65*rim+.30*grid+.24*mer)+.34*spec;
 frag=vec4(col/255.,1.);
}`;
function renderer(canvas){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,depth:true});
 if(!gl)return null;
 const program=gl.createProgram();
 for(const [type,code] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fsSource]]){
  const shader=gl.createShader(type);
  gl.shaderSource(shader,code);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader)
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
 const arrays=[P,normal,meta],buffers=arrays.map((v,i)=>{
  let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);
  gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===2?2:3,gl.FLOAT,false,0,0);return b
 });
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);
 const [orb,fr,shift]=['orbit','frame','shift'].map(k=>gl.getUniformLocation(program,k));
 function draw(w,h,yaw,pitch,zoom,center,changed){
  if(changed)buffers.forEach((b,i)=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,arrays[i],gl.DYNAMIC_DRAW)});
  let scale=Math.min(w/94,h/center[1])*zoom*2;
  gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform4f(orb,Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch));
  gl.uniform3f(fr,scale/w,scale/h,center[0]);
  gl.uniform2f(shift,offsetX*2,-offsetY*2);
  gl.drawElements(gl.TRIANGLES,ix.length,gl.UNSIGNED_SHORT,0)
 }
 return draw
}
