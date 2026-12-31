(()=>{
 'use strict';
 const $=id=>document.getElementById(id),all=q=>document.querySelectorAll(q);
 const el=(tag,s='',cls='')=>{const x=document.createElement(tag);x.textContent=s;x.className=cls;return x};
 const strings={
   title:['两扇窗','Two Windows'],subtitle:['抛体运动　/　双参考系','PROJECTILE LAB'],
   guide:['原理','Guide'],log:['数据单','Data'],platform:['站台视角','Platform'],car:['车上视角','On board'],
   start:['回到起点','Rewind to release'],prev:['前一采样点','Previous sample'],next:['后一采样点','Next sample'],end:['落地','Landing'],
   play:['播放','Play'],pause:['暂停','Pause'],peak:['最高点','Apex'],speed:['播放速度','Playback speed'],
   time:['飞行进度','Flight time'],run:['选择实验','Select a run'],u:['车速 u','Train u'],v:['抛速 v','Throw v'],
   a:['角度 θ','Angle θ'],h:['初高 h','Start h'],delta:['坐标差 ut','Shift ut'],height:['当前高度','Height y'],high:['最高高度','Peak y'],
   dots:['每 0.1 s 留点','Dots 0.1 s'],predict:['显示预测','Forecast'],reset:['复位本组','Reset run'],
   model:['理想质点 · g = 9.8 m/s² · 无空气阻力','Point mass · g = 9.8 m/s² · no drag'],
   lands:['落点','Land'],left:['向左','Left'],right:['向右','Right'],straight:['竖直','Vertical'],close:['关闭','Close'],
   reading:['飞行记录','Flight record'],hint:['选时间定位画面，所有数字按国际单位制。','Select a time to seek. All readings are in SI units.'],
   export:['导出 CSV','Export CSV'],apex:['最高点','Apex'],land:['落地','Land'],release:['抛出','Release'],sample:['采样','Sample'],
   clip:['先猜落点在哪一侧','Predict the landing side'],freeze:['两边都竖直','Vertical in both'],ahead:['车上向后，站台向前','Back on board, ahead outside'],
   fixed:['站台看它竖直升降','Vertical from the platform'],up:['车上看它直上直下','Straight up on board'],reverse:['两边都向后','Backwards in both'],
   ahead2:['两边都向前','Forward in both'],auto:['两个视窗显示同一颗球。车上原点随发射标线移动，站台原点留在最初的位置。','Both views show one ball. The carriage origin moves with the mark. The platform origin stays at release.']
 };
 let en=false,choice=0,m=Twin.system(Twin.samples[0]),t=m.peak,speed=.5,live=false,prior=0;
 const say=(z,e)=>en?e:z,tr=k=>strings[k][en?1:0];
 const one=(x,n=3)=>(Math.abs(x)<.5*10**(-n)?0:x).toFixed(n).replace('-','−');
 const delta=(x,n=3)=>(x>=.5*10**(-n)?'+':'')+one(x,n);
 const knobs={};
 const unit={u:' m/s',v:' m/s',a:'°',h:' m'};
 const options=()=>({future:$('predict').checked,strobe:$('points').checked});
 function side(x){return tr(x===0?'straight':x>0?'right':'left')}
 function listen(id,fn){$(id).addEventListener('click',fn)}
 function label(id,val){$(id).setAttribute('aria-label',val);$(id).title=val}
 function note(){
   if(m.cx===0)return m.u===0?'freeze':'up';
   if(m.sx===0)return 'fixed';
   if(m.cx<0)return m.sx>0?'ahead':'reverse';
   return 'ahead2';
 }
 function labels(){
   for(const id of ['start','prev','next','end','speed','time','close'])label(id,tr(id));
   document.documentElement.lang=en?'en':'zh-CN';
   document.title=tr('title')+' · '+tr('subtitle');
   $('lang').textContent=say('EN','中');$('lang').lang=en?'zh-CN':'en';
   for(const e of all('[data-t]'))e.textContent=tr(e.dataset.t);
   $('examples').setAttribute('aria-label',tr('run'));
   $('examples').replaceChildren(...Twin.samples.map((data,i)=>{
     const b=el('button');b.append(el('span',data.id),say(data.zh,data.en));b.type='button';b.id='run'+data.id;
     b.addEventListener('click',()=>select(i));return b;
   }));
   for(const k of Object.keys(knobs)){
     knobs[k].firstElementChild.textContent=tr(k);
     $(k).setAttribute('aria-label',tr(k));
   }
   params();
 }
 function params(){
   const match=Twin.samples.findIndex(({u,v,a,h})=>[u,v,a,h].every((n,j)=>n===[m.u,m.v,m.a,m.h][j]));
   all('#examples button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===match)));
   for(const k of Object.keys(knobs)){
     $(k).value=m[k];$('read'+k).textContent=one(m[k],k==='a'?0:1)+unit[k];
     $(k).setAttribute('aria-valuetext',$('read'+k).textContent);
   }
   $('feelS').textContent=side(m.sx)+'  '+delta(m.sx,2)+' m/s';
   $('feelC').textContent=side(m.cx)+'  '+delta(m.cx,2)+' m/s';
   $('crest').style.left='calc(8px + (100% - 16px) * '+(m.peak/m.end)+')';
   $('total').textContent='/ '+one(m.end)+' s';
   $('max').textContent=one(m.top)+' m';
   frame();
 }
 function frame(){
   const p=Twin.at(m,t),opt=options(),full=opt.future||t>=m.end;
   $('play').classList.toggle('playing',live);label('play',tr(live?'pause':'play'));
   $('time').value=t/m.end;$('time').setAttribute('aria-valuetext',one(t)+' s');
   $('t').textContent=one(t);$('xs').textContent=delta(p.xs)+' m';$('xc').textContent=delta(p.xc)+' m';
   $('alt').textContent=one(p.y)+' m';$('diff').textContent=one(p.dx)+' m';
   $('prev').disabled=t<=1e-9;$('next').disabled=t>=m.end-1e-9;
   $('landingS').textContent=tr('lands')+' '+(full?delta(m.end*m.sx)+' m':'?');
   $('landingC').textContent=tr('lands')+' '+(full?delta(m.end*m.cx)+' m':'?');
   $('explain').textContent=tr(full?note():'clip');
   const expr='v₁ₓ = '+one(m.u,2)+' + ('+one(m.cx,2)+') ≈ '+one(m.sx,2)+' m/s';
   $('reason').textContent=full?expr+'  ·  '+say('车速 + 车上水平分量','train + horizontal throw'):tr('auto');
   $('west').setAttribute('aria-label',tr('platform')+' x '+$('xs').textContent+' y '+$('alt').textContent);
   $('east').setAttribute('aria-label',tr('car')+' x '+$('xc').textContent+' y '+$('alt').textContent);
   Plates.draw($('west'),m,p,false,opt);
   Plates.draw($('east'),m,p,true,opt);
 }
 function seek(n){
   live=false;t=Math.max(0,Math.min(m.end,n));frame()
 }
 function select(i){
   live=false;choice=i;m=Twin.system(Twin.samples[i]);t=m.peak;params();
 }
 function toggle(){
   if(live){seek(t);return}
   if(t>=m.end-1e-9)t=0;
   live=true;prior=performance.now();frame()
 }
 let drawId=0;
 function animate(){
   ++drawId;
   if(!live)return;
   const ticket=drawId;
   function step(ts){
     if(ticket!==drawId||!live)return;
     if(ts>prior){
       const dt=(ts-prior)*.001;prior=ts;
       t=Math.min(m.end,t+dt*speed);
       if(t===m.end)live=false;
       frame();
     }
     if(live)requestAnimationFrame(step);
   }
   requestAnimationFrame(step);
 }
 function play(){toggle();animate()}
 for(const [k,[min,max,step]] of Object.entries(Twin.bounds)){
   const box=knobs[k]=el('label'),s=el('input'),v=el('output');
   s.id=k;s.type='range';Object.assign(s,{min,max,step});v.id='read'+k;v.setAttribute('for',k);
   box.htmlFor=k;box.append(el('span'),v,s);$('knobs').append(box);
   s.addEventListener('input',()=>{
     const progress=t/m.end;
     m=Twin.system({...m,[k]:s.valueAsNumber});live=false;t=m.end*progress;params();
   });
 }
 function step(n){seek(Twin.seek(m,t,n))}
 listen('play',play);listen('start',()=>seek(0));listen('end',()=>seek(m.end));
 listen('peak',()=>seek(m.peak));listen('reset',()=>select(choice));
 listen('prev',()=>step(-1));listen('next',()=>step(1));
 listen('lang',()=>{en=!en;live=false;labels()});
 for(const k of ['predict','points'])$(k).addEventListener('change',()=>frame());
 $('time').addEventListener('input',()=>seek(m.end*$('time').valueAsNumber));
 $('speed').addEventListener('change',()=>{speed=Number($('speed').value);prior=performance.now()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&live)seek(t)});
 function sheet(title,...body){
   seek(t);$('head').textContent=title;
   $('inside').replaceChildren(...body);
   $('sheet').showModal();$('sheet').scrollTop=0;
 }
 listen('close',()=>$('sheet').close());
 listen('guide',()=>{
   const d=el('dl');
   function pair(a,b){d.append(el('dt',a),el('dd',b))}
   pair('x₂ = vt cos θ',say('车窗里，θ 从向右的水平线向上量。大于 90° 就向左飞。','In the train, measure θ from the rightward horizontal. Angles above 90° throw left.'));
   pair('x₁ = x₂ + ut',say('站台还看见列车本身的位移。试试 B，球相对车向左 2 m/s，车向右 3 m/s，站台看到球向右 1 m/s。','The platform adds the train’s displacement. In B, −2 m/s relative to the train plus 3 m/s gives +1 m/s outside.'));
   pair('y = h + vt sin θ − gt²/2',say('两处的钟和竖直坐标相同。y 为球心相对落地平面的高度。','The clock and vertical coordinate are common. Height is measured from the landing plane.'));
   pair('tₘ = v sin θ / g',say('到最高点时竖直速度为零。落地取 y = 0 的较大解。','Vertical speed vanishes at the top. The larger root of y = 0 marks landing.'));
   pair('●　◇　—　┄　△',say('小球、峰值、已飞、预测、车上标线。黑车厢是发射车，背景站牌固定在地面。','Ball, apex, past, forecast and carriage mark. Black marks the launch car. Station signs stay on the ground.'));
   pair('← → · A · Home / End',say('前后采样、最高点、起点或落地。空格播放或暂停。控件聚焦时保留本身按键。','Step through samples, jump to the apex, release or landing. Space toggles playback. Controls retain their own keys.'));
   sheet(tr('guide'),el('p',tr('auto')),d,el('p',tr('model')));
 });
 function exportCSV(){
   const link=el('a'),url=URL.createObjectURL(new Blob([Twin.csv(m)],{type:'text/csv;charset=utf-8'}));
   link.href=url;link.download='two-windows-u'+m.u+'-v'+m.v+'-a'+m.a+'-h'+m.h+'.csv';
   document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
 }
 listen('log',()=>{
   const files=el('div','','files'),area=el('div','','scroll'),table=el('table'),btn=el('button',tr('export'));
   btn.id='save';btn.addEventListener('click',exportCSV);
   files.append(el('div','u = '+m.u+' m/s  ·  v = '+m.v+' m/s  ·  θ = '+m.a+'°  ·  h = '+m.h+' m  ·  g = '+Twin.G+' m/s²'),btn);
   const head=table.createTHead().insertRow();
   for(const k of [say('事件','Event'),'t / s','x₁ / m','x₂ / m','y / m','ut / m','vᵧ / m·s⁻¹']){
     const th=el('th',k);th.scope='col';head.append(th);
   }
   const body=table.createTBody();
   for(const p of Twin.frames(m)){
     const r=body.insertRow(),k=!p.t?'release':p.t===m.end?'land':Math.abs(p.t-m.peak)<1e-10?'apex':'sample';
     r.dataset.mark=k;r.insertCell().textContent=tr(k);
     const b=el('button',one(p.t,5));
     b.addEventListener('click',()=>{$('sheet').close();seek(p.t)});
     r.insertCell().append(b);
     for(const x of [p.xs,p.xc,p.y,p.dx,p.rise])r.insertCell().textContent=one(x,4);
   }
   area.append(table);area.tabIndex=0;area.setAttribute('aria-label',tr('reading'));
   sheet(tr('reading'),files,el('p',tr('hint')),area);
 });
 document.addEventListener('keydown',e=>{
   if($('sheet').open||e.metaKey||e.ctrlKey||e.altKey||e.target.closest('input:not([type=checkbox]),select,textarea')||e.code==='Space'&&e.target.closest('button,input'))return;
   const action={Space:play,KeyA:()=>seek(m.peak),ArrowLeft:()=>step(-1),ArrowRight:()=>step(1),Home:()=>seek(0),End:()=>seek(m.end)}[e.code];
   if(action){
     e.preventDefault();
     if(!e.repeat||e.code!=='Space')action();
   }
 });
 labels();
 const watch=new ResizeObserver(frame);
 window.addEventListener('beforeprint',frame);
 window.addEventListener('afterprint',frame);
 for(const c of all('canvas'))watch.observe(c);
 window.addEventListener('resize',frame);
})();
