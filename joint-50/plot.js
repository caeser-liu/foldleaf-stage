/* Procedural profile, tick marks, interface, probe and 100-cell thermal strip.
   Plot and strip share exactly the same x scale. All positions are in mm. */
(function(){
'use strict';
const engine=window.JointLab,canvas=document.querySelector('#chart'),g=canvas.getContext('2d');
let w=0,h=0;
const ink='#111',paper='#fff';
function box(){
 const left=w<390?34:45,right=w<390?13:21;
 const top=19,bottom=h-74;
 return {left,right,top,bottom,X:x=>left+(w-left-right)*x/100,Y:t=>bottom-(bottom-top)*t/100};
}
function stroke(points,color=ink,width=1,dash=[]){
 g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dash);
 g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();g.setLineDash([]);
}
function marker(x,y,kind,r,color,fill){
 g.beginPath();if(kind==='b')g.rect(x-r,y-r,2*r,2*r);else g.arc(x,y,r,0,Math.PI*2);
 g.strokeStyle=color;g.fillStyle=fill;g.lineWidth=1.8;g.fill();g.stroke();
}
function text(s,x,y,align='center',color='#454545',size=12,bold=false){
 g.font=(bold?'bold ':'')+size+'px "SFMono-Regular",Consolas,monospace';
 g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;g.fillText(s,x,y);
}
function thermalStrip(s,X){
 const y=h-41,t=19;
 g.save();g.beginPath();g.rect(X(0),y,X(100)-X(0),t);g.clip();
 for(let i=0;i<100;i++){
  const start=X(i),next=X(i+1),v=Math.round(255-246*s.cells[i]/100);
  g.fillStyle='rgb('+v+','+v+','+v+')';g.fillRect(start,y,next-start+.65,t);
  stroke([[start,y],[start,y+t]],v>128?'#0003':'#fff4',.8);
 }
 g.restore();g.strokeStyle=ink;g.lineWidth=1;g.strokeRect(X(0),y,X(100)-X(0),t);
 stroke([[X(50),y-3],[X(50),y+t+3]],paper,4);stroke([[X(50),y-3],[X(50),y+t+3]],ink,1.5);
 for(const start of [0,50]){
  const middle=X(start+25);
  stroke([[X(start),y+t+8],[middle-14,y+t+8]],'#999');
  stroke([[middle+14,y+t+8],[X(start+50),y+t+8]],'#999');
  text(start?'B':'A',middle,y+t+9,'center',ink,12,true);
 }
}
function paint(c,s,x,side,ref,english){
 const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,3);
 w=r.width;h=r.height;
 const pw=Math.round(w*dpr),ph=Math.round(h*dpr);
 if(w<2||h<2)return;
 if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph}
 g.setTransform(pw/w,0,0,ph/h,0,0);g.fillStyle=paper;g.fillRect(0,0,w,h);
 const {left,right,top,bottom,X,Y}=box(),fs=w<370?10:12;
 const centre=X(50);
 // Stationary tick marks let cases be compared on the same axes.
 for(let t=0;t<=100;t+=20){
  stroke([[left,Y(t)],[w-right,Y(t)]],t?'#dbdbdb':ink,t?1:1.15);
  text(String(t),left-9,Y(t),'right','#3b3b3b',fs);
 }
 text('°C',left-9,6,'right',ink,fs,true);
 for(let u=0;u<=100;u+=10){
  if(u!==50)stroke([[X(u),top],[X(u),bottom]],u===0?ink:'#e6e6e6',1,u?[2,4]:[]);
  stroke([[X(u),bottom],[X(u),bottom+4]],ink);
  if(u===50||u%20===0&&(w>=376||u!==40&&u!==60)){
   text(u===100?'100 mm':String(u),X(u)+(u===100?right-2:0),bottom+16,u===100?'right':'center',ink,fs,u===50);
  }
 }
 stroke([[centre,top],[centre,bottom]],'#696969',1,[3,4]);
 function curve(p,state,pinned){
  const a=engine.profile(p,state).map(([u,v])=>[X(u),Y(v)]);
  const col=pinned?'#757575':ink;
  for(const part of [a.slice(0,52),a.slice(52)])stroke(part,col,pinned?1.8:2.45,pinned?[6,4]:[]);
  stroke([a[51],a[52]],col,pinned?1.4:2,pinned?[1,3]:[3,2]);
  const ra=pinned?3:4.2,rb=pinned?3:4.7;
  marker(centre,Y(state.tb),'b',rb,col,paper);
  marker(centre,Y(state.ta),'a',Math.abs(Y(state.ta)-Y(state.tb))<8?ra*.42:ra,col,col);
 }
 if(ref)curve(ref.c,ref.s,true);
 curve(c,s,false);thermalStrip(s,X);
 const t=engine.probe(c,s,x,side),px=X(x),py=Y(t);
 stroke([[px,top],[px,bottom]],ink,1.2,[1.5,3]);
 stroke([[px,h-43],[px,h-20]],paper,3);
 stroke([[px,h-43],[px,h-20]],ink,1.2);
 stroke([[left,py],[px,py]],'#555',1,[1,4]);
 g.beginPath();g.arc(px,py,7.7,0,Math.PI*2);g.strokeStyle=paper;g.lineWidth=3;g.stroke();g.strokeStyle=ink;g.lineWidth=1.5;g.stroke();
 const value=t.toFixed(1)+' °C',tw=fs*value.length*.61+15;
 let bx=px+13;
 if(bx+tw>w-2||px<centre&&bx+tw>centre-5&&px>tw+left+9)bx=px-tw-13;
 // Keep the label off the measured curve, including reversed gradients.
 const lo=Math.min(100,Math.max(0,(bx+tw*.5-left)*100/(w-left-right)));
 const other=Y(engine.probe(c,s,lo,lo<50?'A':'B'));
 let by=other>=py?py-25:py+25;
 if(by<top+7)by=Math.max(other,py)+24;
 if(by>bottom-9)by=Math.min(py,other)-24;
 by=Math.max(12,Math.min(bottom-11,by));
 g.fillStyle=ink;g.fillRect(bx,by-11,tw,22);
 text(value,bx+tw/2,by+.4,'center',paper,fs,true);
}
function position(clientX){
 const r=canvas.getBoundingClientRect(),{left,right}=box();
 return Math.max(0,Math.min(100,100*(clientX-r.left-left)/(r.width-left-right)));
}
window.JointPlot={paint,position};
})();