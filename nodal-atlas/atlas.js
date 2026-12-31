'use strict';
const $=id=>document.getElementById(id);
const ns='http://www.w3.org/2000/svg';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const fixed=v=>Math.round(v*10000)/10;
const bLabel=b=>(b>=0?'+':'−')+(Math.abs(b)*.01).toFixed(2);
const label=s=>String(s.index+1).padStart(2,'0')+' / '+C.modes[s.index].title;
const pct=s=>(s.near/N*100).toFixed(1);
let s=sprinkle(0,C.modes[0].b),field=modeAt(s.index,s.coef);
measure(s,field);
let reference=cloneState(s);
let playing=!reduced.matches,slow=false,split=false,showLine=false;
let elapsed=0,lastTime=0,announceTimer;
let cursor={x:.5,y:.5},active=new Map();
const board=$('surface');
function say(text){
  $('toast').textContent=text;
  clearTimeout(announceTimer);
  announceTimer=setTimeout(()=>$('toast').textContent='',2550);
}
function path(group,color,width,opacity=1){
  const item=document.createElementNS(ns,'path');
  item.setAttribute('stroke',color);
  item.setAttribute('stroke-width',width);
  item.setAttribute('fill','none');
  item.setAttribute('stroke-linecap','round');
  item.setAttribute('opacity',opacity);
  group.append(item);
  return item;
}
const layer=target=>[path(target,'#f7b862',6,.12),path(target,'#e5582a',1.65,.86),
  ...C.pigments.map(k=>path(target,k.fill,k.width,k.opacity))];
const aPaths=layer($('refGroup')),bPaths=layer($('nowGroup'));
function sand(state,paths) {
  let strings=['','','','','','',''];
  for(let i=0;i<N;i++){
    const x=fixed(state.x[i]),y=fixed(state.y[i]),p=state.pigment[i];
    const d='M'+x+' '+y+'h.01';
    strings[2+p]+=d;
    if(p===3)strings[0]+=d;
    if(p===4){
      const tail=Math.min(3,.021/(Math.hypot(state.u[i],state.v[i])+1e-8));
      const X=fixed(cap(state.x[i]-state.u[i]*tail,edge,1-edge));
      const Y=fixed(cap(state.y[i]-state.v[i]*tail,edge,1-edge));
      strings[1]+='M'+x+' '+y+'L'+X+' '+Y;
    }
  }
  paths.forEach((item,i)=>item.setAttribute('d',strings[i]));
}
function plateScale(){
  let d='';
  for(let i=0;i<=100;i++){
    const size=i%10?i%5?4:8:15, x=i*10;
    d+='M'+x+' -4v-'+size+'M'+x+' 1004v'+size+'M-4 '+x+'h-'+size+'M1004 '+x+'h'+size;
  }
  $('ticks').setAttribute('d',d);
}
function chart(){
  const p=s.series,tail=p.length-1;
  const y=v=>(39-38*v/N).toFixed(2);
  const line=p.map((a,i)=>(i===0?'M':'L')+(215-tail+i)+' '+y(a)).join('');
  $('history').setAttribute('d',line);
  $('beneath').setAttribute('d',line+'V39H'+(215-tail)+'Z');
  $('last').setAttribute('cy',y(p[tail]));
}
function draw(){
  sand(s,bPaths); chart();
  $('percent').textContent=pct(s);
  $('fraction').textContent=s.near.toLocaleString('en-US')+' / 6,144';
  $('clock').textContent=(s.time/C.hz).toFixed(2).padStart(6,'0')+' s';
}
function buttons(){
  $('play').querySelector('use').setAttribute('href',playing?'#freeze':'#run');
  $('play').setAttribute('aria-label',playing?'暂停':'继续');
  $('play').querySelector('span').textContent=playing?'暂停':'继续';
  $('lamp').classList.toggle('off',!playing);
  $('live').textContent=!playing?'已暂停':slow?'慢放中':'运行中';
  $('speed').setAttribute('aria-pressed',String(slow));
  $('line').setAttribute('aria-pressed',String(showLine));
  $('compare').setAttribute('aria-pressed',String(split));
}
function title(){
  $('plateName').textContent=label(s);
  const preset=C.modes[s.index];
  $('coef').value=s.coef;$('coefText').value=bLabel(s.coef);
  $('coef').setAttribute('aria-valuetext',bLabel(s.coef));
  $('orders').textContent='m '+preset.m+' / n '+preset.n;
  $('hint').textContent=preset.hint;
  Array.from($('modes').children).forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===s.index)));
  $('trace').setAttribute('d',showLine?contour(field):'');
}
function selectMode(index,coef=C.modes[index].b){
  $('toast').textContent='';
  s.index=index;s.coef=Number(coef);s.after=0;
  field=modeAt(index,s.coef);
  measure(s,field,false);s.series[s.series.length-1]=s.near;
  title();draw();
}
function modes(){
  C.modes.forEach((p,i)=>{
    let button=document.createElement('button');
    button.setAttribute('aria-label',(i+1)+' '+p.title);
    const icon=document.createElementNS(ns,'svg');
    icon.setAttribute('viewBox','-28 -28 1056 1056');icon.setAttribute('aria-hidden','true');
    path(icon,'currentColor',24).setAttribute('d',contour(modeAt(i,p.b),52));
    button.append(icon,p.title);
    button.onclick=()=>selectMode(i);
    $('modes').append(button);
  })
}
function divider(){
  const x=split?Number($('division').value)*10:0;
  $('bar').style.left=((x+30)/10.6)+'%';
  $('cropA').setAttribute('width',x);
  $('cropB').setAttribute('x',x);
  $('cropB').setAttribute('width',1000-x);
}
function showReference(){
  $('refLabel').textContent='A  '+C.modes[reference.index].title+'  '+bLabel(reference.coef)+'   '+pct(reference)+'%';
  $('compareBox').hidden=$('bar').hidden=$('lead').hidden=!split;
  if(split)sand(reference,aPaths);
  divider();buttons();
}
function pause(flag){
  playing=!flag;elapsed=0;lastTime=0;buttons();
}
function fresh(){
  s=sprinkle(s.index,s.coef);measure(s,field);elapsed=0;lastTime=0;
  draw();if(!playing)say('已铺开同一批砂，点「继续」或「走一步」');
}
function poke(x,y,power=1){
  disturb(s,x,y,power);measure(s,field,false);
  s.series[s.series.length-1]=s.near;draw();
}
function locate(e){
  const box=board.getBoundingClientRect();
  return {x:cap((e.clientX-box.left)/box.width*1.06-.03,0,1),
    y:cap((e.clientY-box.top)/box.height*1.06-.03,0,1)};
}
function moveCursor(position){
  cursor=position;
  $('reticle').setAttribute('transform','translate('+fixed(cursor.x)+' '+fixed(cursor.y)+')');
  $('reticle').setAttribute('visibility','visible')
}
function hideCursor(){$('reticle').setAttribute('visibility','hidden')}
function gesture(e){
  if(e.type==='pointerdown'&&e.button!==0)return;
  const pt=locate(e);
  if(e.type==='pointerdown'){
    if(split&&pt.x*100<Number($('division').value)){say('左侧 A 已冻结，请在右侧 B 拨砂');return}
    board.setPointerCapture(e.pointerId);active.set(e.pointerId,pt);
    moveCursor(pt);poke(pt.x,pt.y);return;
  }
  if(!active.has(e.pointerId))return;
  const prev=active.get(e.pointerId);
  if(split&&pt.x*100<Number($('division').value))return;
  const delta=Math.hypot(pt.x-prev.x,pt.y-prev.y);
  if(delta<.003)return;
  const steps=Math.min(8,Math.ceil(delta/.045));
  for(let i=1;i<steps;i++)disturb(s,prev.x+(pt.x-prev.x)*i/steps,prev.y+(pt.y-prev.y)*i/steps,.6);
  moveCursor(pt);active.set(e.pointerId,pt);poke(pt.x,pt.y,.68);
}
function handlers(){
  $('play').onclick=()=>pause(playing);
  $('step').onclick=()=>{pause(true);tick(s,field);draw()};
  $('speed').onclick=()=>{slow=!slow;buttons()};
  $('scatter').onclick=fresh;
  $('line').onclick=()=>{showLine=!showLine;title();buttons()};
  $('compare').onclick=()=>{split=!split;showReference()};
  $('division').oninput=divider;
  $('stamp').onclick=()=>{reference=cloneState(s);showReference();say('已保存当前排列和速度，切换振型来比较')};
  $('clear').onclick=()=>{reference=sprinkle(s.index,s.coef);measure(reference,field);showReference()};
  $('recall').onclick=()=>{
    s=cloneState(reference);field=modeAt(s.index,s.coef);
    title();pause(true);draw();say('已回到样本 A，点「继续」可从这里重放')
  };
  $('coef').oninput=e=>selectMode(s.index,e.currentTarget.value);
  $('info').onclick=()=>{$('guide').showModal();lastTime=0};
  $('guide').onclose=()=>{lastTime=0};
  $('print').onclick=download;
  board.onpointerdown=board.onpointermove=gesture;
  board.onlostpointercapture=board.onpointercancel=board.onpointerup=e=>{
    active.delete(e.pointerId);if(!active.size)hideCursor()
  };
  board.onblur=hideCursor;
  $('bar').onpointerdown=e=>{if(e.button===0)$('bar').setPointerCapture(e.pointerId)};
  $('bar').onpointermove=e=>{
    if(!$('bar').hasPointerCapture(e.pointerId))return;
    $('division').value=Math.round(locate(e).x*100);divider()
  };
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||$('guide').open||e.target.tagName==='INPUT')return;
    if(e.target===board&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter'].includes(e.key)){
      e.preventDefault();
      if(e.key==='Enter'){if(split&&cursor.x*100<Number($('division').value))moveCursor({x:.96,y:cursor.y});poke(cursor.x,cursor.y);return}
      const dx=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
      const dy=e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0;
      moveCursor({x:cap(cursor.x+dx*.035,split?Number($('division').value)/100:0,1),y:cap(cursor.y+dy*.035,0,1)});
      return
    }
    if(e.repeat)return;
    if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();pause(playing)}
    if(/^[1-4]$/.test(e.key))selectMode(Number(e.key)-1);
    const id={r:'scatter',l:'line',c:'compare'}[e.key.toLowerCase()];
    if(id)$(id).click()
  });
  document.addEventListener('visibilitychange',()=>{lastTime=0;elapsed=0});
  reduced.addEventListener('change',e=>{if(e.matches)pause(true)});
}
function loop(t) {
  if(playing&&!document.hidden&&!$('guide').open){
    if(lastTime)elapsed+=Math.min(120,t-lastTime)*C.hz*(slow?.25:1)/1000;
    lastTime=t;
    if(elapsed>=1){
      const steps=Math.min(4,Math.floor(elapsed));
      for(let i=0;i<steps;i++)tick(s,field);
      elapsed-=steps;draw()
    }
  }else{lastTime=0}
  requestAnimationFrame(loop);
}
/* A standalone plate print. One SVG circle per source grain, plus metadata. */
function imprint(q){
  const m=C.modes[q.index];
  const ink=['#aea18d','#806449','#68523c','#241d17','#af3c21'];
  let xml=['<?xml version="1.0" encoding="UTF-8"?>',
    '<svg xmlns="http://www.w3.org/2000/svg" version="1.1" viewBox="0 0 1150 1330" width="1150" height="1330">',
    '<title>静处成花 · '+m.title+' · '+pct(q)+'%</title>',
    '<metadata id="reading">'+JSON.stringify({schema:C.schema,seed:q.seed,mode:q.index+1,m:m.m,n:m.n,b:q.coef/100,
      count:N,near:q.near,tick:q.time,hz:C.hz,threshold:C.threshold,mean:q.mean,source:"Foldleaf Motion"})+'</metadata>',
    '<rect width="1150" height="1330" fill="#f4f1e7"/>',
    '<g fill="#191915" font-family="serif">',
    '<text x="75" y="96" font-size="52">静处成花　'+m.title+'</text>',
    '<text x="1075" y="95" font-size="27" text-anchor="end" font-family="monospace">NODAL ATLAS　/　0'+(q.index+1)+'</text>',
    '<path d="M75 147h1000v1000H75z" fill="none" stroke="#5b5448"/>',
    '<g id="sand" transform="translate(75 147)">'];
  for(let i=0;i<N;i++){
    const p=q.pigment[i];
    xml.push('<circle id="g'+i+'" cx="'+fixed(q.x[i])+'" cy="'+fixed(q.y[i])+'" r="'+(C.pigments[p].width/2).toFixed(3)+'" fill="'+ink[p]+'"/>');
  }
  xml.push('</g><g font-family="monospace" font-size="24">',
   '<text x="75" y="1211">m '+m.m+'   n '+m.n+'   b '+bLabel(q.coef)+'   /   '+(q.time/C.hz).toFixed(2)+' s</text>',
   '<text x="1075" y="1211" text-anchor="end">'+q.near+' / '+N+'　'+pct(q)+'%</text>',
   '<text x="75" y="1260" font-size="19">FOLDLEAF MOTION　·　SEED '+C.seed+'　·　TICK '+q.time+'</text>',
   '<text x="1075" y="1260" text-anchor="end" font-size="19">|F| ≤ '+C.threshold+'</text>',
   '</g></g></svg>');
  return xml.join('\n');
}
function download(){
  const link=document.createElement('a'),tickId=s.time;
  const u=URL.createObjectURL(new Blob([imprint(s)],{type:'image/svg+xml;charset=utf-8'}));
  link.href=u;link.download='Nodal-0'+(s.index+1)+'-t'+tickId+'.svg';
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);
  say('已生成第 '+tickId+' 步拓片，含完整的 6,144 粒砂');
}
plateScale();modes();handlers();
for(let i=0;i<C.settleSteps;i++)tick(s,field);
title();showReference();draw();
requestAnimationFrame(loop);
