/* WebGL 2 renderer. Mirror and sun depth are independent passes. */
(function(root){
'use strict';
const {PI,mm,view,ortho,origins,pivots,mul,unit}=root.Spatial;
const {vertex,depth,frag}=root.FormShaders;
function renderer(canvas,art){
 const g=canvas.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:true});
 if(!g)throw Error('WebGL 2 unavailable');
 function program(vs,fs){
   let p=g.createProgram();
   for(const [src,tag]of [[vs,g.VERTEX_SHADER],[fs,g.FRAGMENT_SHADER]]){
     let s=g.createShader(tag);g.shaderSource(s,src);g.compileShader(s);
     if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));
     g.attachShader(p,s);g.deleteShader(s);
   }
   g.linkProgram(p);
   if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));
   const fields={};
   for(const name of 'vp lightSpace spin flip offset separate mirror shadow grain viewport eye texel sun sky ink clipLayer highlight'.split(' ')){
     fields[name]=g.getUniformLocation(p,name);
   }
   return {p,...fields};
 }
 const scene=program(vertex,frag),sunlight=program(vertex,depth);
 const geo=root.makeMuseum(art);
 const vao=g.createVertexArray();g.bindVertexArray(vao);
 const batch=g.createBuffer();
 g.bindBuffer(g.ARRAY_BUFFER,batch);g.bufferData(g.ARRAY_BUFFER,geo.array,g.STATIC_DRAW);
 for(const [i,k,a]of [[0,3,0],[1,3,12],[2,2,24]]){
   g.enableVertexAttribArray(i);g.vertexAttribPointer(i,k,g.FLOAT,false,32,a);
 }
 g.enable(g.DEPTH_TEST);
 function tex(index,wrap){
   const t=g.createTexture();g.activeTexture(g.TEXTURE0+index);g.bindTexture(g.TEXTURE_2D,t);
   const m=g.TEXTURE_2D;
   g.texParameteri(m,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(m,g.TEXTURE_MAG_FILTER,g.LINEAR);
   for(let uv of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(m,uv,wrap?g.REPEAT:g.CLAMP_TO_EDGE);
   return t;
 }
 const grain=tex(0,true);
 const pixels=new Uint8Array(512*512);
 let seed=1843;
 for(let i=0;i<pixels.length;i++){
   seed=(Math.imul(1664525,seed)+1013904223)>>>0;
   pixels[i]=seed>>>24;
 }
 g.texImage2D(g.TEXTURE_2D,0,g.R8,512,512,0,g.RED,g.UNSIGNED_BYTE,pixels);g.generateMipmap(g.TEXTURE_2D);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
 const dim=Math.min(g.getParameter(g.MAX_TEXTURE_SIZE),2048),map=tex(1,false);
 g.texImage2D(g.TEXTURE_2D,0,g.DEPTH_COMPONENT24,dim,dim,0,g.DEPTH_COMPONENT,g.UNSIGNED_INT,null);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_FUNC,g.LEQUAL);
 const valid=()=>{if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer unavailable');};
 const shade=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,shade);
 g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,map,0);
 g.drawBuffers([g.NONE]);g.readBuffer(g.NONE);valid();
 const glossy=tex(2,false);
 const image=g.createFramebuffer(),zbuf=g.createRenderbuffer();
 let W=-1,H=-1;
 function target(w,h){
   if(w===W&&h===H)return;
   W=w;H=h;
   g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D,glossy);
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,W,H,0,g.RGBA,g.UNSIGNED_BYTE,null);
   g.bindFramebuffer(g.FRAMEBUFFER,image);
   g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,glossy,0);
   g.bindRenderbuffer(g.RENDERBUFFER,zbuf);
   g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT16,W,H);
   g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,zbuf);
   valid();g.bindFramebuffer(g.FRAMEBUFFER,null);
 }
 target(4,4);
 let lightMatrix,dir,day=-1;
 function group(prog,name,j=-1,hot=-1){
   const [from,size]=geo.spans[name];
   const a=j<0?0:pivots[j];
   g.uniform2f(prog.spin,Math.cos(a),Math.sin(a));
   g.uniform3fv(prog.offset,j<0?[0,0,0]:origins[j]);
   g.uniform1f(prog.highlight,j>=0&&j===hot?1:0);
   g.drawArrays(g.TRIANGLES,from,size);
 }
 function clear(f,w,h,r=.91,b=.90,c=.86){
   g.bindFramebuffer(g.FRAMEBUFFER,f);
   g.viewport(0,0,w,h);g.clearColor(r,b,c,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
 }
 function lighting(time){
   if(time===day)return;
   day=time;
   dir=unit(time?[-.95,.63,.55]:[-.64,1,.61]);
   lightMatrix=mm(ortho(25,23),view(mul(dir,28),[0,0,0]));
   const s=sunlight;
   g.useProgram(s.p);
   clear(shade,dim,dim);
   g.uniformMatrix4fv(s.vp,false,lightMatrix);
   g.uniform1f(s.flip,1);g.uniform1i(s.separate,0);
   group(s,'shell');
   for(let i=0;i<3;i++)group(s,'work'+i,i);
   g.bindFramebuffer(g.FRAMEBUFFER,null);
 }
 function draw({eye,pv,time=0,focus=-1,hot=-1,ink=false,cut=-1}){
   const w=canvas.width,h=canvas.height;
   lighting(time);
   const s=scene;
   g.useProgram(s.p);
   g.uniform1i(s.grain,0);g.uniform1i(s.shadow,1);g.uniform1i(s.mirror,2);
   g.uniform1i(s.separate,focus<0?0:1);g.uniform1i(s.ink,ink?1:0);
   g.uniform1f(s.sky,time);
   g.uniform1f(s.clipLayer,cut);
   g.uniform1f(s.texel,1/dim);
   g.uniformMatrix4fv(s.vp,false,pv);g.uniformMatrix4fv(s.lightSpace,false,lightMatrix);
   g.uniform3fv(s.sun,dir);
   if(focus<0){
     target(Math.ceil(w*.47),Math.ceil(h*.47));
     g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D,null);
     clear(image,W,H);
     g.uniform2f(s.viewport,W,H);g.uniform3f(s.eye,eye[0],-eye[1],eye[2]);g.uniform1f(s.flip,-1);
     group(s,'shell');for(let j=0;j<3;j++)group(s,'work'+j,j);
     g.bindFramebuffer(g.FRAMEBUFFER,null);g.bindTexture(g.TEXTURE_2D,glossy);
   }
   clear(null,w,h,.955,.948,.923);
   g.uniform2f(s.viewport,w,h);
   g.uniform3fv(s.eye,eye);g.uniform1f(s.flip,1);
   if(focus<0){
     group(s,'shell');group(s,'floor');
     for(let j=0;j<3;j++)group(s,'work'+j,j,hot);
   }else group(s,'work'+focus,focus);
 }
 return {draw,vertices:geo.array.length/8,gl:g};
}
root.newGalleryRenderer=renderer;
})(globalThis);
