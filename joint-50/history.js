/* Transient map. Horizontal axis is time. The top row is the left end.
   One miniature bitmap carries the actual 301 x 100 samples. */
(function(){
'use strict';
const el=document.getElementById('history'),ctx=el.getContext('2d');
const source=document.createElement('canvas');source.width=301;source.height=100;
let previous;
function raster(run){
 if(previous===run)return;
 const g=source.getContext('2d'),img=g.createImageData(301,100);
 for(const s of run.timeline)for(let j=0;j<100;j++){
  const off=4*(301*j+s.t);
  const gray=Math.round(255-246*s.cells[j]/100);
  img.data[off]=gray;img.data[off+1]=gray;img.data[off+2]=gray;img.data[off+3]=255;
 }
 g.putImageData(img,0,0);previous=run;
}
function chart(){
 const {width:w,height:h}=el.getBoundingClientRect();
 const x0=w<421?36:59,x1=w-18,y0=12,y1=h-33;
 const tx=t=>x0+(t+.5)*(x1-x0)/301, py=p=>y0+(y1-y0)*p/100;
 return {x0,x1,y0,y1,w,h,tx,py};
}
function paint(run,s,x,side){
 const {x0,x1,y0,y1,w,h,tx,py}=chart();
 if(w<2||h<2)return;
 const k=Math.min(3,devicePixelRatio||1);
 if(el.width!==Math.round(w*k)||el.height!==Math.round(h*k)){
  el.width=Math.round(w*k);el.height=Math.round(h*k);
 }
 ctx.setTransform(el.width/w,0,0,el.height/h,0,0);
 ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);raster(run);
 ctx.imageSmoothingEnabled=false;
 ctx.drawImage(source,x0,y0,x1-x0,y1-y0);
 ctx.strokeStyle='#333';ctx.lineWidth=1;
 ctx.strokeRect(x0,y0,x1-x0,y1-y0);
 const text=(value,x,y,j='center')=>{
  ctx.font=(w<460?'11':'12')+'px Consolas,monospace';ctx.textAlign=j;ctx.textBaseline='middle';ctx.fillStyle='#222';ctx.fillText(value,x,y);
 };
 text('0',x0-9,py(0),'right');text('50',x0-9,py(50),'right');text('100',x0-9,py(100),'right');
 text('A',x0-9,py(25),'right');text('B',x0-9,py(75),'right');
 for(let n=0;n<=300;n+=(w>=610?30:60)){
  const xx=tx(n);
  ctx.fillStyle='#222';ctx.fillRect(xx,y1,1,5);text(n===300?'300 s':String(n),n===300?x1+12:xx,y1+19,n===300?'right':'center');
 }
 ctx.save();ctx.beginPath();ctx.rect(x0,y0,x1-x0,y1-y0);ctx.clip();
 ctx.setLineDash([3,5]);ctx.beginPath();ctx.moveTo(x0,py(50));ctx.lineTo(x1,py(50));ctx.stroke();ctx.restore();
 if(s.t===null)return;
 const a=tx(s.t),b=py(x);
 for(let n=0;n<2;n++){
  ctx.beginPath();ctx.lineWidth=n?1.5:4;ctx.strokeStyle=n?'#111':'#fff';
  ctx.moveTo(a,y0-4);ctx.lineTo(a,y1+3);
  ctx.moveTo(a+6,b);ctx.arc(a,b,6,0,2*Math.PI);ctx.stroke();
 }
 ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(a,b,3.5,0,2*Math.PI);ctx.fill();
 ctx.fillStyle='#111';ctx.fillRect(a-3,b+(x===50?(side==='A'?-3:1):-1),6,2);
}
function pick(e){
 const {x0,x1,y0,y1}=chart(),rect=el.getBoundingClientRect();
 const t=Math.max(0,Math.min(300,Math.floor(301*(e.clientX-rect.left-x0)/(x1-x0))));
 const p=Math.max(0,Math.min(100,100*(e.clientY-rect.top-y0)/(y1-y0)));
 return [t,p];
}
function bind(f){
 const read=e=>f(...pick(e));
 el.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;el.setPointerCapture(e.pointerId);read(e)});
 for(const name of ['pointermove','pointerup'])el.addEventListener(name,e=>{if(e.isPrimary&&el.hasPointerCapture(e.pointerId))read(e)});
}
window.JointHistory={paint,bind};
})();