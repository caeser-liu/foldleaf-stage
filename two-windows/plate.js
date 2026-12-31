/* Two Windows / black ink, common spatial scale. */
const Plates=(()=>{
  'use strict';
  const turn=Math.PI*2,black='#121212';
  const num=n=>Math.abs(n)<1e-7?'0':Number(n.toFixed(3)).toString().replace('-','−');
  function interval(n){
    const f=10**Math.floor(Math.log10(n));
    for(const x of [1,2,5,10])if(x*f>=n)return x*f;
    return 10*f;
  }
  function draw(c,m,p,aboard,options){
    const w=c.clientWidth,h=c.clientHeight,d=Math.min(3,Math.max(1.5,devicePixelRatio||1));
    if(!w||!h)return;
    if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){
      c.width=Math.round(w*d);c.height=Math.round(h*d)
    }
    const g=c.getContext('2d',{alpha:false});
    g.setTransform(c.width/w,0,0,c.height/h,0,0);
    g.lineCap='round';g.lineJoin='round';
    const {ox,base,s}=Twin.axis(m,w,h);
    const foot=x=>ox+s*x,high=y=>base-s*y;
    const roller=aboard?0:p.dx*s,station=aboard?-p.dx*s:0;
    const mark=ox+roller;
    const dir=aboard?m.cx:m.sx,atX=t=>foot(t*dir),x=atX(p.t),y=high(p.y);
    const apexX=atX(m.peak),apexY=high(m.top),landing=atX(m.end);
    function colour(fill,stroke,width){
      if(fill){g.fillStyle=fill;g.fill()}
      if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke()}
    }
    function line(pts,stroke=black,width=1,fill=null){
      g.beginPath();g.moveTo(pts[0],pts[1]);
      for(let j=2;j<pts.length;j+=2)g.lineTo(pts[j],pts[j+1]);
      if(fill)g.closePath();
      colour(fill,stroke,width);
    }
    function rect(x,y,u,v,fill,b=null,l=1){g.beginPath();g.rect(x,y,u,v);colour(fill,b,l)}
    function dot(x,y,r,fill,b=null,l=1){g.beginPath();g.arc(x,y,r,0,turn);colour(fill,b,l)}
    function label(x,y,t,align='center',color=black,size=11,bold=false){
      g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';
      g.font=(bold?'bold ':'')+size+'px ui-monospace, monospace';g.fillText(t,x,y);
    }
    rect(0,0,w,h,'#fff');
    // Distant station buildings translate with the fixed platform.
    g.save();g.beginPath();g.rect(0,0,w,base);g.clip();
    for(let i=-2;i<=Math.ceil(w/275)+3;i++){
      const u=ox+station+i*275-125;
      rect(u,base-35,90,35,'#fafafa','#e5e5e5');
      for(let k=0;k<8;++k){
        rect(u+6+k*10,base-28,6,12,'#f3f3f3','#e1e1e1',.7);
        line([u+6+k*10,base-23,u+12+k*10,base-23],'#ddd',.5)
      }
      line([u+30,base-36,u+30,base-53,u+39,base-53,u+39,base-36],'#ddd',1,'#fbfbfb');
      line([u-4,base-35,u+45,base-48,u+96,base-35,u-4,base-35],'#e0e0e0',1,'#f4f4f4');
      const tower=u+209;
      line([tower-6,base,tower,base-66,tower+6,base],'#dadada');
      for(let j=0;j<4;j++){
        line([tower-5+j,base-10*j,tower+4-j,base-10*j-10,tower-4+j,base-10*j-10],'#dedede',.7);
      }
      line([tower-10,base-54,tower+10,base-54,tower+6,base-49],'#d5d5d5',1.4);
      line([tower,base-54,tower+55,base-47,tower+114,base-43,tower+191,base-46,tower+275,base-54],'#e0e0e0',.85);
      const post=u+22;
      line([post,base-20,post,base],'#bababa',1.6);
      rect(post-14,base-27,28,13,'#fff','#bbb');
      label(post,base-20,'STA','center','#888',9,true);
    }
    g.restore();
    const step=interval(37/s),gap=step*s;
    for(let j=-Math.floor(ox/gap);j*gap+ox<w;j++){
      const u=ox+j*gap;
      line([u,9,u,base],j===0?'#787878':'#e3e3e3',j===0?1.2:.85);
      line([u,base,u,base+4],black,.95);
      for(let k=1;k<5;k++){
        const a=u+k*gap/5;line([a,base,a,base+2.3],'#646464',.85);
      }
      if(u>14&&u<w-38)label(u,base+11.5,num(j*step),'center',black,10.3,j===0);
    }
    for(let j=1;high(j*step)>9;j++){
      const v=high(j*step);
      line([0,v,w,v],'#dfdfdf',.85);if(v<22)continue; rect(0,v-6,27,12,'#fffe');
      label(5,v,num(j*step),'left','#505050',10.5);
    }
    line([0,base,w,base],black,1.4);
    label(w-7,base+11.5,'x/m','right','#444',10.5);
    rect(1,0,32,16,'white');
    label(6,9,'y/m','left','#444',10.5);
    line([ox-3,13,ox,7,ox+3,13], '#777',1.25);
    // A fixed-length symbolic cart. The baseline is a continuous level plane.
    const y0=base+22;
    rect(0,y0,w,3,black);
    for(let k=-3;k<w/12+5;k++)rect((station%12)+k*12,h-4,6,3,'#777');
    line([0,h-6,w,h-6],black,1.65);
    for(let i=-5;i<=5;i++){
      const mid=mark+i*157,off=mid-76;
      rect(off,y0+2,152,15,i?'#eee':'#242424',black,1.3);
      rect(off+3,y0+17,146,3,black);rect(off-6,y0+8,6,4,black);
      for(const k of [-1,1]){
        const u=mid+k*52;
        rect(u-14,y0+16,28,7,'#414141',black);
        line([u-19,y0+20,u+19,y0+20],black,1.4);
        for(const b of [-8,8]){
          dot(u+b,y0+26,7.3,'#fff',black,1.8);
          dot(u+b,y0+26,2.9,black);
          const angle=p.dx*s/7.3;
          dot(u+b+4.55*Math.sin(angle),y0+26-4.55*Math.cos(angle),1.05,'#222');
        }
      }
      if(i===0){
        label(mid,y0+10,'C A R','center','white',10,true);
        for(let j=0;j<3;j++)line([mid+33+5*j,y0+6,mid+38+5*j,y0+10,mid+33+5*j,y0+14],'#fff',1);
        line([mid,y0+1,mid-3.5,y0+4,mid+3.5,y0+4],null,0,'white');
      }else{
        for(let j=0;j<4;j++)line([off+4+j*37,y0+15,off+20+j*37,y0+4,off+37+j*37,y0+15],'#888',.9);
      }
    }
    rect(0,y0, w,2, black);
    const launchY=high(m.h);
    if(m.h>0)line([mark,base,mark,launchY],'#666',1.85);
    line([mark-5,high(m.h),mark+5,high(m.h)],black,2);
    line([mark-5,base-1,mark,base-7,mark+5,base-1],black,1,'#fff');
    if(p.t>0&&p.t<m.end){
      g.save();g.setLineDash([3,4]);
      line([x,base,x,y], '#636363',1);
      if(Math.abs(ox-x)>14)line([ox,y,x,y],'#636363',1);
      g.restore();
    }
    // Each time interval is an exact quadratic Bezier segment.
    function arc(t0,t1,dashed){
      if(t0===t1)return;
      const a=Twin.at(m,t0),b=Twin.at(m,t1);
      const u=atX(t0),v=high(a.y),dt=(t1-t0)*.5;
      g.beginPath();g.moveTo(u,v);
      g.quadraticCurveTo(u+dir*s*dt,v-a.rise*s*dt,atX(t1),high(b.y));
      g.save();if(dashed)g.setLineDash([6,6]);
      colour(null,dashed?'#666':black,dashed?1.75:2.5);g.restore();
    }
    if(options.future){
      arc(p.t,m.end,true);line([landing-5,base-3,landing+5,base-3],black,1.55);
    }
    arc(0,p.t,false);
    if(options.strobe){
      for(let j=0;j*.1<m.end;j++){
        let t=j*.1,xx=atX(t),yy=high(Twin.at(m,t).y);
        if(t>p.t&&!options.future)break;
        if(Math.hypot(xx-x,yy-y)>9)dot(xx,yy,2.7,'#fff',t<=p.t?black:'#818181',1.4);
      }
    }
    dot(ox,launchY,4,'white',black,1.4);
    if(options.future||p.t>=m.peak){
      let d=Math.abs(p.t-m.peak)<1e-7?12:6;
      line([apexX,apexY-d,apexX+d,apexY,apexX,apexY+d,apexX-d,apexY],black,1.4,'#fff');
    }
    dot(x,y,7.25,black,'white',1.65);dot(x-2,y-2,1.58,'white');
    // Mark the current launch column at the deck even when the cart has moved.
    line([mark-6,y0,mark,y0-5,mark+6,y0],null,0,black);
  }
  return {draw,interval};
})();