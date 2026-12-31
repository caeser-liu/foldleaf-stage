/* Original canvas drawing; no sprite sheets, fonts or remote requests. */
const Fresco=(()=>{
 'use strict';
 const T=Math.PI*2;
 const paint=[
   ['#ffbd51','#ba5a15','#ffe89f','#65381c'],
   ['#86e6a2','#1a8867','#d8ffc1','#065044'],
   ['#f5a2cd','#b14682','#ffdded','#6a2e5a']
 ];
 const ink='#092638',night='#0f344a';
 const seed=(i)=>{let x=Math.sin(i*77.71+99.2)*44794.6;return x-Math.floor(x)};
 function kit(g){
  function fill(c,b,w){
    if(c){g.fillStyle=c;g.fill()}
    if(b){g.strokeStyle=b;g.lineWidth=w;g.stroke()}
  }
  function path(a,c,b,w=.02){
    g.beginPath();g.moveTo(a[0],a[1]);for(let j=2;j<a.length;j+=2)g.lineTo(a[j],a[j+1]);if(c)g.closePath();fill(c,b,w);
  }
  function box(x,y,w,h,r,c,b,l=.02){
    g.beginPath();if(r)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);
    fill(c,b,l);
  }
  function disk(x,y,r,c,b,w=.02,ry=r){
    g.beginPath();g.ellipse(x,y,r,ry,0,0,T);fill(c,b,w);
  }
  function linear(x,y,u,v,...cs){
    const f=g.createLinearGradient(x,y,u,v);cs.forEach((c,i)=>f.addColorStop(i/(cs.length-1),c));return f;
  }
  function glow(x,y,r,c){
    const f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,c);f.addColorStop(1,'transparent');disk(x,y,r,f);
  }
  function name(x,y,t,h,c,weight=900){
    g.fillStyle=c;g.font=weight+' '+h+'px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y);
  }
  function flake(x,y,r,c){
    path([x-r,y,x-r*.2,y-r*.22,x,y-r*1.45,x+r*.18,y-r*.17,x+r,y,x+r*.18,y+r*.16,x,y+r*1.45,x-r*.18,y+r*.14],c);
  }
  return {path,box,disk,linear,glow,name,flake};
 }
 function harbor(g,w,h,chapter){
   const {box,path,linear,disk,glow,flake}=kit(g),sea=h*.30;
   const pink=chapter>=6;
   g.lineJoin='round';g.lineCap='round';
   box(0,0,w,sea+1,0,linear(0,0,0,sea,'#0b2439',pink?'#35406b':'#16475b',pink?'#f69a89':'#87d1ca'));
   for(let j=0;j<68;j++){
     const x=seed(12+j)*w,y=seed(j+120)*sea*.85;
     if(j%13)disk(x,y,.4+seed(j+300)*.7,'#ffffffe0');else flake(x,y,2.5,'#fffbd3');
   }
   // Two translucent auroral ribbons above the mountain ridgeline.
   for(let b=0;b<2;b++)for(let j=0;j<138;j++){
     const x=w*j/138,y=h*(.043+.039*b+.043*Math.sin(j*.053+b*1.8)+.01*Math.cos(j*.093));
     const len=sea*(.2+seed(j+34)*.10+.08*Math.sin(j*.18));
     const f=linear(x,y-len,x,y+15,'#71f6d900',pink?'#deafa068':'#75dfbb5a','#93dcc200');
     path([x,y,x+len*.55,y-len,x+len*.53+w/136,y-len,x+w/136,y+3],f);
   }
   const mx=w*.70,my=Math.min(sea*.24,22);
   glow(mx,my,sea*.34,'#ffeaba62');disk(mx,my,Math.min(10,sea*.072),'#fff3c4');
   for(let layer=0;layer<2;layer++){
     for(let j=-2;j<=10;j++){
       let x=(j+layer*.5)*w/9,y=sea*(.40+layer*.23+seed(12+j+layer*33)*.37);
       let near=x-.14*w,far=x+.18*w;
       path([near,sea,x-.034*w,y+(sea-y)*.24,x,y,far,sea],layer?'#1d4960':'#4b7a92');
       path([x,y,x+.02*w,y+(sea-y)*.41,x+.015*w,y+(sea-y)*.36,x-.018*w,sea,far,sea],layer?'#133850':'#315572');
       path([x-.056*w,y+(sea-y)*.4,x-.034*w,y+(sea-y)*.24,x,y,x+.05*w,y+(sea-y)*.28,x+.019*w,y+(sea-y)*.21,x+.021*w,y+(sea-y)*.38,x-.004*w,y+(sea-y)*.21,x-.02*w,y+(sea-y)*.30,x-.015*w,y+(sea-y)*.22],layer?'#a0c5d4':'#d3eff1');
     }
   }
   box(0,sea,w,h-sea,0,linear(0,sea,0,h,'#32788c','#13526a','#0a354e','#102c43'));
   for(let j=0;j<235;j++){
     let x=seed(j+507)*w,y=sea+(h-sea)*seed(889+j);
     path([x,y,x+seed(j+102)*27+3,y],null,j%4?'#9ce9f133':'#06294140',seed(1234+j)*1.3+.45);
   }
   function lighthouse(x,y,u){
     g.save();g.translate(x,y);g.scale(u,u);
     path([-39,5,-27,-4,-4,-7,14,-5,22,1,39,4,8,7],ink);
     path([-30,0,-22,-6,7,-8,21,-1,8,-2,-1,2,-17,-1],'#bedee6');
     path([-7,-4,-4,-38,4,-38,7,-4],'#fdf0ce',ink,1.3);
     path([-6,-11,-5,-20,5,-24,6,-15],'#fb6c42');
     box(-6,-48,12,11,1,'#ffde78',ink,1.6);
     path([-8,-48,0,-55,8,-48],'#ee6142',ink,1);
     path([-9,-37,9,-37,9,-40],null,ink,2.4);
     path([0,-43,-100,-56,-100,-36],'#ffed992e');
     glow(0,-43,19,'#ffd765ba');disk(0,-43,2.1,'#fffdd6');
     for(let j=0;j<8;j++){
       const off=seed(j+126)*8;path([off-11,11+j*3,9-off*.5,11+j*3],null,'#ffc76997',.9);
     }
     g.restore();
   }
   const z=Math.min(w/530,h/460);
   lighthouse(.091*w,sea+3,z);
   function derrick(x,y,u){
     g.save();g.translate(x,y);g.scale(u,u);
     path([-35,2,47,2,42,-5,-31,-5],ink);path([-35,-5,43,-5],null,'#dbe6e8',2);
     path([14,-6,18,-58,22,-6,15,-28,21,-39,16,-48,20,-52],null,ink,2.7);
     path([-33,-40,41,-40,41,-44,-22,-44,-33,-40,18,-58,41,-44],null,ink,1.65);
     path([-23,-40,-23,-20],null,ink,1.4);
     box(-30,-22,14,10,1,'#df6038',ink,1.5);
     box(13,-39,9,9,1,'#ffb24d',ink,2.1);
     for(let j=0;j<4;j++)disk(5+j*10,-4,1.4,'#ffe894');
     g.restore();
   }
   derrick(.938*w,sea+12,z*.96);
   for(let j=0;j<18;j++){
     let x=seed(385+j)*w,y=(.4+seed(j+624)*.62)*h,u=(.07+seed(j)*.22)*z;
     g.save();g.translate(x,y);g.scale(u,u);
     path([-49,-2,-44,15,9,28,46,10,48,-5,9,-19],'#4a97af');
     path([-52,-6,-1,-27,44,-13,51,-4,0,14],'#a9dadd');
     path([-52,-6,0,14,52,-4],null,'#f7fff9',4);g.restore();
   }
   function buoy(x,y){
     g.save();g.translate(x,y);g.scale(z,z);
     disk(0,3,18,null,'#8bd3d9',1,4);
     disk(0,3,25,null,'#8bd3d966',1,6.5);
     g.rotate(.14);
     path([-8,2,-4,-11,4,-11,8,2],'#ef6841',ink,1.5);
     path([-6,-2,6,-2],null,'#ffe9cd',3);
     path([0,-11,0,-20],null,ink,2.2);
     disk(0,-21,3.5,'#ffac4a',ink,1.3);glow(0,-21,11,'#ffdf8087');g.restore();
   }
   buoy(w*.055,h*.81);buoy(w*.95,h*.60);
 }
 function iceBlock(g,idx){
   const {box,path,linear,disk}=kit(g);
   const z=seed(124+idx);
   box(.001,-.025,.998,1.06,.135,'#265268',ink,.042);
   box(.012,-.077,.964,1.025,.12,'#517d92','#214158',.024);
   box(.018,-.107,.962,.99,.09,linear(0,0,.84,.99,'#e4f6ef','#aed4de','#93c2d3'),'#184358',.026);
   path([.04,.57,.04,.012,.12,-.08,.83,-.08,.93,-.022,.7,.008,.56,.09,.32,.055,.14,.28,.135,.47],'#f9ffff');
   path([.96,.02,.96,.74,.88,.86,.19,.86,.22,.79,.63,.69,.78,.52,.85,.25],'#5494b43b');
   path([.16,.855,.85,.855,.935,.765],null,'#96b8ce',.035);
   path([.085,.83,.085,.925,.18,1,.89,1,.944,.968],null,'#34697c',.014);
   if(z>.6){
     path([.45,.01,.4,.23,.51,.28,.34,.48],null,'#6596a9',.022);
     path([.46,.01,.422,.217,.54,.282,.35,.5],null,'#f8ffff',.017);
   }
   if(z<.42){path([.27,.18,.62,.13,.49,.26,.23,.35,.12,.62],'#c5e6e8')}
   for(let i=0;i<3;i++)disk(.16+.69*seed(idx+i*183),.18+.51*seed(idx*7+i),.014+i*.006,'#f2faf9ac');
 }
 function deck(g,idx,t){
   const {box,path,linear,disk,flake}=kit(g);
   let x=seed(idx);
   box(.014,.01,.975,.975,.07,t==='~'?'#388cae':x>.6?'#457584':'#416d7e','#163c51',.026);
   if(t==='~'){
     box(.028,.02,.942,.90,.07,linear(0,.08,1,.94,'#bbffff','#5ecce4','#56bfdc','#9fecfc'));
     path([.09,.42,.4,.08,.54,.08,.08,.59],'#ffffffa8');
     path([.63,.88,.95,.56,.95,.71,.77,.88],'#fff9');
     const center=.49;
     for(let k=0;k<3;k++){
       g.save();g.translate(center,center);g.rotate(k*T/6);
       path([0,-.23,0,.23],null,'#196383b0',.024);
       path([-.06,-.18,0,-.125,.06,-.18],null,'#196383b0',.023);
       path([-.06,.18,0,.125,.06,.18],null,'#196383b0',.023);g.restore();
     }
   }else{
     path([.065,.88,.065,.09,.88,.09],null,'#b0dde437',.027);
     path([.08,.944,.92,.944,.94,.85],null,'#0e455680',.029);
     for(const y of [.31,.63]){
       path([.065,y,.93,y],null,'#193d512c',.012);
       path([.078,y+.024,.84,y+.024],null,'#d9efeb19',.011);
     }
     for(let i=0;i<2;i++)disk(.13+i*.74,.17+i*.63,.027,'#264f64','#76a1a9',.012);
     if(x>.72)path([.1,.07,.64,.07,.59,.12,.28,.16,.16,.26,.05,.31,.05,.13],'#def5f330');
   }
 }
 function rings(g,who){
   const {disk,path,name}=kit(g);
   const c=paint[who];
   disk(.5,.49,.393,ink,c[0],.065);
   g.save();g.setLineDash([.065,.078]);disk(.5,.49,.48,null,c[2],.025);g.restore();
   name(.5,.49,'ABC'[who],.42,c[0]);
   for(let j=0;j<4;j++){
     g.save();g.translate(.5,.49);g.rotate(j*T/4);
     path([-.062,-.41,.062,-.41,0,-.32],c[0]);g.restore();
   }
 }
 function cargo(g,k,done){
   const {box,path,disk,name,linear}=kit(g);
   const c=paint[k];
   disk(.49,.76,.55,'#08192688',null,0,.265);
   box(.055,.037,.89,.896,.108,c[1],ink,.049);
   box(.049,-.055,.888,.86,.092,linear(.33,-.09,.47,.86,c[2],c[0],c[1]),ink,.041);
   box(.128,.035,.73,.667,.03,c[1],c[3],.022);
   box(.15,.062,.692,.614,.035,c[0]);
   for(let i=0;i<3;i++)path([.16,.2+i*.17,.833,.2+i*.17],null,c[1],.02);
   for(let j=0;j<2;j++){
     g.save();g.translate(.49,.37);g.rotate(j===0?.69:-.69);
     box(-.493,-.066,.986,.132,.019,c[2],c[3],.021);g.restore();
   }
   disk(.49,.37,.251,'#fffbe6',c[3],.025);
   name(.49,.38,'ABC'[k],.352,ink);
   for(let xx of [.113,.88])for(let yy of [.015,.73])disk(xx,yy,.024,c[3]);
   if(done){disk(.857,.71,.19,'#146448','#f4fff6',.03);
     path([.777,.709,.839,.778,.946,.637],null,'#fbfff9',.053)}
 }
 function courier(g,face,lift,time){
   const {disk,path,box,linear}=kit(g);
   const line='#091f31';
   disk(.5,.80,.478,'#081e2b9e',null,0,.165);
   g.save();g.translate(.5,.515-lift);
   if(face==='L')g.scale(-1,1);
   const side=face==='L'||face==='R';
   const look=side?.09:0;
   disk(-.155,.321+lift*.3,.17,'#ffae42',line,.033,.091);
   disk(.17,.32-lift*.75,.17,'#ffae42',line,.033,.092);
   disk(0,.022,.366,line,line,.03,.34);
   for(const sign of [-1,1]){
     g.save();g.translate(.33*sign,.11);g.rotate(sign*(-.42-lift*5.3));disk(0,0,.092,'#1c3241',line,.028,.175);g.restore();
   }
   if(face!=='U'){
     disk(look,.12,.259,'#fdf9ea',line,.039,.21);
     path([-.20,.035,-.079,.303,-.279,.19,-.315,.042], '#f1a530',line,.018);
     path([.18,.014,.14,.294,.29,.185,.316,.032], '#f1a530',line,.018);
   }
   path([-.22,.05,-.39,.258,-.44,.18,-.54,.16,-.344,-.018],'#fc6347',line,.022);
   disk(.01,.023,.374,'#ec582d',line,.038,.117);
   disk(0,-.153,.385,'#20313a',line,.032,.267);
   if(face!=='U'){
     g.save();g.translate(look,-.14);g.scale(side?.77:1,1);
     disk(-.10,.004,.202,'#fffdf1');disk(.10,.004,.202,'#fffdf1');disk(.0,.076,.24,'#fffdf1',null,0,.133);
     const blink=time%4380<106;
     for(let i of [-1,1]){
       const x=i*.15+(side?.04:0);
       disk(x,-.021,.048,line,null,0,blink?.011:.06);
       if(!blink)disk(x+.012,-.037,.014,'#fff');
       disk(x*1.18,.057,.055,'#f5866577',null,0,.026);
     }
     g.restore();
     const b=look*2.18;
     path([b-.115,-.079,b,-.126,b+.119,-.066,b,-.001],'#ffab34',line,.022);
     path([b-.089,-.079,b+.069,-.069],null,'#cf5915',.016);
   }else{
     box(-.204,.103,.411,.215,.035,'#d88721',line,.021);
     box(-.116,.116,.232,.093,.021,'#f8c462',line,.02);
   }
   disk(0,-.394,.33,linear(0,-.632,.105,-.347,'#ffed98','#ffb025','#dd661e'),line,.033,.237);
   box(-.07,-.652,.14,.217,.046,'#f2a335',line,.018);
   path([-.225,-.455,-.18,-.519,-.134,-.544],null,'#fff1ae',.026);
   box(-.385+look*.45,-.432,.77,.112,.064,'#ffc149',line,.032);
   if(face!=='U'){
     disk(look*2,-.416,.095,'#f4fdff',line,.03);
     disk(look*2,-.416,.068,linear(0,-.5,0,-.35,'white','#beedf0'));
   }
   g.restore();
 }
 function mini(canvas,a){
   const g=canvas.getContext('2d');
   const u=Math.min(192/a.w,140/a.h);
   canvas.width=210;canvas.height=150;g.translate((210-u*a.w)*.5,(150-u*a.h)*.5);g.scale(u,u);
   const {disk,box}=kit(g);
   for(let j=0;j<a.map.length;j++){
     const x=j%a.w,y=Math.floor(j/a.w),c=a.map[j],k=a.start.b.indexOf(j),m=a.docks.indexOf(j);
     box(x+.018,y+.018,.964,.964,.09,c==='#'?'#94b9c9':c==='~'?'#75ddec':'#204758');
     if(k>=0)box(x+.1,y+.1,.79,.79,.14,paint[k][0]);
     if(m>=0)disk(x+.5,y+.5,.31,null,paint[m][0],.16);
     if(c==='@')disk(x+.5,y+.5,.41,'white','#e5532b',.16);
   }
 }
 function create(c){
   let bg=document.createElement('canvas'),last=null,W,H,D,X,Y,U;
   const ctx=c.getContext('2d',{alpha:false});
   const {box,path,disk,name,flake,glow}=kit(ctx);
   function tile(g,a,i,act){
     g.save();g.translate(X+i%a.w*U,Y+Math.floor(i/a.w)*U);g.scale(U,U);act();g.restore();
   }
   function resize(a,num){
     const w=c.clientWidth,h=c.clientHeight,d=Math.min(2.75,window.devicePixelRatio||1);
     if(w===W&&h===H&&D===d&&last===a)return;
     if(!w||!h)return;
     last=a;W=w;H=h;D=d;c.width=bg.width=Math.round(W*D);c.height=bg.height=Math.round(H*D);
     const g=bg.getContext('2d',{alpha:false});g.scale(D,D);
     harbor(g,w,h,num);
     const v=w<=570?26:36;
     U=Math.min((w-Math.min(46,w*.07))/a.w,(h-v-15)/(a.h+.16));
     X=(w-U*a.w)/2;Y=Math.floor((h+v-U*a.h)*.5);
     const {box,linear,path}=kit(g);
     g.save();g.translate(X,Y);g.scale(U,U);
     g.shadowColor='#031b2bc9';g.shadowBlur=U*.32*D;g.shadowOffsetY=U*.17*D;
     box(-.07,-.12,a.w+.14,a.h+.28,.26,'#16394c',ink,.051);
     g.shadowColor='transparent';box(-.055,-.118,a.w+.11,a.h+.166,.24,'#19374b','#82b8cd',.026);
     g.restore();
     for(let j=0;j<a.map.length;j++)if(a.map[j]!=='#'){
       tile(g,a,j,()=>{
         deck(g,j,a.squares[j]);let k=a.docks.indexOf(j);
         if(k>=0)rings(g,k);
       })
     }
     for(let j=0;j<a.map.length;j++)if(a.map[j]==='#')tile(g,a,j,()=>iceBlock(g,j+num*19));
     for(let ix of [0,a.w-1])for(let iy of [0,a.h-1]){
       tile(g,a,iy*a.w+ix,()=>{
         const {disk,box}=kit(g);disk(.49,.49,.32,'#13324b50',null,0,.18);
         box(.343,.213,.31,.34,.09,'#234a62',ink,.025);
         disk(.5,.27,.224,'#334f62',ink,.022,.16);
         disk(.47,.227,.181,'#6e94a3',ink,.021,.11);
         path([.32,.42,.49,.49,.708,.419],null,'#ffd283',.053);
       })
     }
   }
   const grid=(a,p)=>[X+U*(p%a.w+.5),Y+U*(Math.floor(p/a.w)+.5)];
   function render(a,s,o){
     resize(a,o.level);
     if(!U||last!==a)return;
     const t=o.time;
     ctx.setTransform(D,0,0,D,0,0);
     ctx.lineCap='round';ctx.lineJoin='round';
     ctx.drawImage(bg,0,0,W,H);
     for(let j=0;j<58;j++){
       let x=(W*seed(j+83)+Math.cos(t*.0008+j*.78)*8),y=(H*seed(j+4598)+t*(seed(j+87)*.015+.012))%H;
       if(x>X-U*.06&&x<X+U*(a.w+.06)&&y>Y-U*.06&&y<Y+U*(a.h+.1))continue;
       if(j%9)disk(x,y,.48+seed(445+j)*1.7,'#eefaffac');else flake(x,y,2.4,'#fffbc9bb');
     }
     if(o.hint){
       let x=s.p;
       ctx.save();
       for(const c of o.hint){
         let d=a.off[Floe.keys.indexOf(c)],p=x+d,k=s.b.indexOf(p);
         let [u,v]=grid(a,p);
         if(k>=0){
           const end=Floe.slide(a,s.b,p,d);
           if(end!==-1){
             const [i,j]=grid(a,end);
             ctx.setLineDash([.074*U,.076*U]);path([u,v,i,j],null,'#fff9b5',U*.065);ctx.setLineDash([]);
             ctx.save();ctx.translate(i,j);ctx.rotate(Floe.keys.indexOf(c)*T/4);ctx.scale(U,U);
             disk(0,0,.25,ink,'#ffe490',.035);
             path([0,.13,0,-.12,-.11,-.01,0,-.12,.11,-.01],null,'#ffe991',.055);ctx.restore();
           }
           break;
         }
         disk(u,v,.092*U,'#fff3bf',ink,.021*U);x=p;
       }
       ctx.restore();
     }
     function shift(old,pos,e,fn){
       const [ox,oy]=grid(a,old),[x,y]=grid(a,pos);
       ctx.save();ctx.translate(ox+(x-ox)*e-U*.5,oy+(y-oy)*e-U*.5);ctx.scale(U,U);fn();ctx.restore();
     }
     const former=o.previous||s;
     s.b.forEach((pos,k)=>{
       const done=pos===a.docks[k];
       shift(former.b[k],pos,o.amount,()=>{
         if(done&&o.amount===1)glow(.48,.46,.82,'#b7f383aa');
         cargo(ctx,k,done&&o.amount===1);
         if(done&&o.amount===1)flake(.105,-.045+.052*Math.sin(t*.004),.07,'white');
       })
     });
     shift(former.p,s.p,Math.min(1,o.amount*1.26),()=>{
       ctx.translate(o.shake||0,0);
       if(!s.moves){
         disk(.5,.54,.48,null,'#fff6cfbf',.028+.008*Math.cos(t*.004));
       }
       courier(ctx,s.face,Math.sin(Math.PI*o.amount)*.105,t)
     });
     // Keep the destination letter readable even under the courier or a wrong crate.
     a.docks.forEach((p,k)=>{
       if(o.amount<1||s.b[k]===p||s.p!==p&&!s.b.includes(p))return;
       tile(ctx,a,p,()=>{
         disk(.805,.153,.19,ink,paint[k][0],.036);
         name(.805,.154,'ABC'[k],.245,paint[k][0]);
       });
     });
     if(o.won){
       for(let j=0;j<42;j++){
         let v=((t*.00026+seed(771+j))%1);
         const x=W*seed(286+j),y=v*H;
         ctx.save();ctx.translate(x,y);ctx.rotate(v*8+j);box(-2,-4,5,11,1,paint[j%3][0]);ctx.restore();
       }
     }
   }
   function hit(a,x,y){
     let r=c.getBoundingClientRect();
     const i=Math.floor((x-r.left-X)/U),j=Math.floor((y-r.top-Y)/U);
     if(i<0||j<0||i>=a.w||j>=a.h)return -1;
     return j*a.w+i;
   }
   return {render,hit};
 }
 return {create,mini,paint};
})();