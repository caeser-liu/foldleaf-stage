/* One interleaved mesh. Objects 1..3 use work-local coordinates. Object 0 is the room. */
(function(root){
'use strict';
const {PI,vadd,vsub,unit,cross,origins}=root.Spatial;
function museum(art){
 const values=[],spans={};
 let work=0,kind=0;
 const vert=(p,n)=>values.push(...p,...n,kind,work);
 const quad=(a,b,c,d,n)=>{
   n=n||unit(cross(vsub(b,a),vsub(c,a)));
   vert(a,n);vert(b,n);vert(c,n);vert(a,n);vert(c,n);vert(d,n);
 };
 const face=(a,b,c,d)=>quad(a,b,c,d);
 function block(lo,hi,k,edge=0){
   kind=k;
   const [x,y,z]=lo,[X,Y,Z]=hi;
   const e=Math.min(edge,(X-x)*.25,(Y-y)*.30,(Z-z)*.25);
   function line(t,b){return [[x+b,t,Z-b],[X-b,t,Z-b],[X-b,t,z+b],[x+b,t,z+b]];}
   const bottom=line(y,e),top=line(Y,e),low=line(y+e,0),high=line(Y-e,0);
   quad(...bottom.slice().reverse());quad(...top);
   for(let i=0;i<4;i++){
     const j=(i+1)%4;
     face(low[i],low[j],high[j],high[i]);
     if(e>0){
       face(bottom[i],bottom[j],low[j],low[i]);
       face(high[i],high[j],top[j],top[i]);
     }
   }
 }
 function box(x,y,z,w,h,d,k=0,e=0){
   block([x-w*.5,y-h*.5,z-d*.5],[x+w*.5,y+h*.5,z+d*.5],k,e);
 }
 function cylinder(x,y,z,r,h,k,steps=80){
   kind=k;
   const p=(a,b)=>[x+r*Math.cos(a),y+b*h*.5,z+r*Math.sin(a)];
   for(let i=0;i<steps;i++){
     const a=2*PI*i/steps,b=2*PI*(i+1)/steps;
     quad(p(b,-1),p(a,-1),p(a,1),p(b,1),[Math.cos((a+b)/2),0,Math.sin((a+b)/2)]);
     vert([x,y+h*.5,z],[0,1,0]);vert(p(b,1),[0,1,0]);vert(p(a,1),[0,1,0]);
   }
 }
 function arch(cx){
   const r=2.25,y=2.75,z=-5.13,back=-5.78;
   kind=0;
   const p=(a,off)=>[cx+r*Math.cos(a),y+r*Math.sin(a),off];
   for(let i=0;i<60;i++){
     let a=i*PI/60,b=(i+1)*PI/60;
     const l=p(b,z),h=p(a,z);
     quad(l,h,[h[0],6.5,z],[l[0],6.5,z],[0,0,1]);
     quad(h,l,p(b,back),p(a,back),[-Math.cos((a+b)/2),-Math.sin((a+b)/2),0]);
   }
   for(const s of [-1,1]){
     const u=cx+s*r;
     if(s===-1)quad([u,0,z],[u,0,back],[u,y,back],[u,y,z],[1,0,0]);
     else quad([u,0,z],[u,y,z],[u,y,back],[u,0,back],[-1,0,0]);
     box(cx+s*2.50,3.25,-5.46,.50,6.5,.66,0);
     box(cx+s*2.14,1.375,-5.72,.035,2.75,.03,4);
   }
 }
 const mark=(key,fn)=>{const a=values.length/8;fn();spans[key]=[a,values.length/8-a];};
 mark('shell',()=>{
   box(0,3.25,-5.86,18.5,6.5,.18,7);
   for(const x of [-6.12,0,6.12])arch(x);
   for(const x of [-3.06,3.06])box(x,3.25,-5.46,.62,6.5,.66);
   box(-8.99,3.25,-5.46,.24,6.50,.66);
   box(8.99,3.25,-5.46,.24,6.50,.66);
   box(0,3.25,9.05,18.4,6.5,.10,0);
   box(0,6.58,1.58,18.4,.16,15.12,0);
   for(let i=-6;i<=8;i++)box(0,6.33,i+.22,18.4,.35,.19,0,.012);
   for(const [x]of origins){
     box(x,6.46,1.5,3.16,.055,14,4);
     for(let a of [-1,1])box(x+a*1.64,6.45,1.5,.045,.085,14,5);
   }
   for(const s of [-1,1]){
     box(s*9.14,3.25,1.65,.28,6.5,14.95,0);
     for(let i=0;i<6;i++){
       let z=-4.04+2.28*i;
       box(s*8.97,3.55,z,.06,4.42,1.93,4);
       box(s*8.83,1.33,z,.46,.10,2,0);
       for(let k=-2;k<=2;k++)box(s*8.87,3.6,z+k*.40,.17,4.51,.038,5);
       for(let y of [1.4,3.57,5.8])box(s*8.79,y,z,.12,.075,1.98,5);
     }
     box(s*8.965,.105,1.53,.12,.21,14.9,3);
   }
   box(0,.11,8.975,18,.22,.15,3);
   for(const [x,_,z] of origins){
     cylinder(x,.042,z,1.17,.084,5);
     cylinder(x,.093,z,1.29,.018,2);
     cylinder(x,.473,z,1.32,.746,3,108);
     cylinder(x,.85,z,1.334,.026,2,108);
     cylinder(x,.9,z,1.322,.074,6,108);
     for(const angle of [-1,1]){
       const u=x+angle*1.69;
       box(u,.007,z,.027,.014,.35,2);
       box(x,.007,z+angle*1.69,.35,.014,.027,2);
     }
   }
   for(let x of [-3.90,3.90]){
     box(x,.042,4.35,1.8,.084,.54,5,.02);
     for(let u of [-.69,.69])box(x+u,.246,4.35,.075,.427,.48,5,.008);
     box(x,.48,4.35,1.98,.124,.64,8,.03);
   }
 });
 for(let i=0;i<3;i++){
   work=1+i;
   mark('work'+i,()=>{for(const layer of art[i])for(const b of layer.bars)block(b.lo,b.hi,10+i,.0023);});
 }
 work=0;
 mark('floor',()=>box(0,-.075,1.5,18.6,.15,15.4,1));
 return {array:new Float32Array(values),spans};
}
root.makeMuseum=museum;
})(globalThis);
