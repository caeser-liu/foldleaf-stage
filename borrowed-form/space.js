/* Unit lengths in metres. Camera views use +Y up and a right-handed frame. */
(function(root){
'use strict';
const PI=Math.PI;
const vadd=(a,b)=>a.map((x,i)=>x+b[i]);
const vsub=(a,b)=>a.map((x,i)=>x-b[i]);
const mul=(a,k)=>a.map(x=>x*k);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const unit=a=>mul(a,1/(Math.hypot(...a)||1));
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const rot=(p,r)=>[p[0]*Math.cos(r)+p[2]*Math.sin(r),p[1],p[2]*Math.cos(r)-p[0]*Math.sin(r)];
const map4=(m,p)=>[0,1,2,3].map(i=>m[i]*p[0]+m[i+4]*p[1]+m[i+8]*p[2]+m[i+12]*(p[3]??1));
const mm=(a,b)=>[0,4,8,12].flatMap(i=>map4(a,b.slice(i,i+4)));
function view(eye,focus){
 const z=unit(vsub(eye,focus)),x=unit(cross([0,1,0],z)),y=cross(z,x);
 return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1];
}
function lens(fov,aspect,n=.06,f=65){
 let d=1/Math.tan(fov*.5);
 return [d/aspect,0,0,0,0,d,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0];
}
function ortho(w,h,n=.05,f=70){
 return [2/w,0,0,0,0,2/h,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1];
}
const origins=[[-4.55,2.14,-1.64],[0,2.14,-1.64],[4.55,2.14,-1.64]];
const pivots=[.57,-.24,-.54];
function ranges(text){
 const input=text.trim().split(/\r?\n/);
 if(input.shift()!=='station,layer,front,right'||input.length!==288)throw Error('Need three original cutting schedules.');
 const parse=t=>{
   let end=0;
   return t.split('|').map(pair=>{
     const q=pair.split(':').map(Number);
     if(q.length!==2||!q.every(Number.isFinite)||q[0]<end||q[0]>=q[1]||q[1]>100)throw Error('Unordered section');
     end=q[1];return q;
   });
 };
 const art=[[],[],[]];
 for(const [i,row]of input.entries()){
   const [s,j,h,k,...rest]=row.split(',');
   if(+s!==1+Math.floor(i/96)||+j!==i%96||rest.length)throw Error('Layer index');
   const a=parse(h),b=parse(k),y=(47.5-j)*.025;
   const bars=[];
   for(const [x1,x2] of a)for(const [r1,r2] of b){
     const lo=[(x1-50)*.025,y-.01125,(50-r2)*.025];
     const hi=[(x2-50)*.025,y+.01125,(50-r1)*.025];
     bars.push({lo,hi});
   }
   art[s-1].push({j:+j,a,b,y,bars});
 }
 return art;
}
// Exact horizontal support of each plate for a parallel view at angle r.
function merged(spans){
 const out=[];
 for(const [l,h] of spans.sort((a,b)=>a[0]-b[0])){
   const last=out.at(-1);
   if(last&&last[1]>=l-1e-8)last[1]=Math.max(h,last[1]);
   else out.push([l,h]);
 }
 return out;
}
function profile(layer,r){
 let c=Math.cos(r),s=Math.sin(r);
 return merged(layer.bars.map(({lo,hi})=>[Math.min(c*lo[0],c*hi[0])-Math.max(s*lo[2],s*hi[2]),
    Math.max(c*lo[0],c*hi[0])-Math.min(s*lo[2],s*hi[2])]));
}
function rayBox(o,v,lo,hi){
 let l=0,h=1e5;
 for(let i=0;i<3;i++){
   if(Math.abs(v[i])<1e-9){if(o[i]<lo[i]||o[i]>hi[i])return Infinity;continue;}
   const a=(lo[i]-o[i])/v[i],b=(hi[i]-o[i])/v[i];
   l=Math.max(l,Math.min(a,b));h=Math.min(h,Math.max(a,b));
   if(h<l)return Infinity;
 }
 return l;
}
function pick(art,eye,dir){
 let which=-1,t=Infinity;
 for(let i=0;i<3;i++){
   let org=rot(vsub(eye,origins[i]),-pivots[i]),d=rot(dir,-pivots[i]);
   if(rayBox(org,d,[-1.25,-1.20,-1.25],[1.25,1.20,1.25])===Infinity)continue;
   for(const sheet of art[i])for(const {lo,hi} of sheet.bars){
     let dist=rayBox(org,d,lo,hi);
     if(dist<t){which=i;t=dist;}
   }
 }
 return which;
}
const seats=[[-3.90,4.35],[3.90,4.35]];
const HOME=[0,1.83,7.6];
function move(eye,dx,dz){
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.06));
 let [x,y,z]=eye;
 for(let i=0;i<steps;i++){
   x+=dx/steps;z+=dz/steps;
   for(const [u,_,v] of origins){
     let r=Math.hypot(x-u,z-v);
     if(r<1.93){x=u+1.93*((x-u)/(r||1)||(!r?1:0));z=v+1.93*(z-v)/(r||1);}
   }
   for(const [u,v]of seats){
     const sx=clamp(x-u,-.99,.99)+u,sz=clamp(z-v,-.32,.32)+v;
     const l=Math.hypot(x-sx,z-sz);
     if(l<.34){x=sx+.34*(x-sx)/(l||1);z=sz+.34*(l?(z-sz)/l:1);}
   }
   x=clamp(x,-8.25,8.25);z=clamp(z,-4.72,8.46);
 }
 return [x,y,z];
}
const fov=a=>Math.max(.81,2*Math.atan(.84/Math.max(a,1.16)));
function gaze(eye,yaw,pitch,aspect){
 const dir=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)];
 const right=[Math.cos(yaw),0,Math.sin(yaw)],up=cross(right,dir);
 const h=Math.tan(fov(aspect)*.5);
 return {eye,dir,right,up,pv:mm(lens(fov(aspect),aspect),view(eye,vadd(eye,dir))),
   ray:(x,y)=>unit(vadd(dir,vadd(mul(right,x*aspect*h),mul(up,y*h))))};
}
const api={PI,vadd,vsub,mul,unit,dot,cross,clamp,rot,map4,mm,view,lens,ortho,origins,pivots,ranges,profile,rayBox,pick,move,seats,HOME,gaze,fov};
if(typeof module==='object'&&module.exports)module.exports=api;
else root.Spatial=api;
})(globalThis);
