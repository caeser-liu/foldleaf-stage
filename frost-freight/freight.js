/* FROST FREIGHT / station UI. All imports are short text records, never programs. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id),all=q=>document.querySelectorAll(q);
 const make=(tag,caption='',cls='')=>{const el=document.createElement(tag);el.textContent=caption;el.className=cls;return el};
 const data={
   name:['冰港分拣','Frost Freight'],sub:['FROST FREIGHT','POLAR DOCKS'],chart:['选关','Map'],manual:['玩法','Help'],
   timeline:['回放','Replay'],log:['航迹','Route'],moves:['步数','Moves'],push:['推数','Pushes'],par:['最少推数','Min.'],best:['最佳推数','Best pushes'],
   undo:['撤销','Undo'],redo:['重做','Redo'],restart:['重置','Reset'],hint:['提示下一推','Next push'],play:['播放航迹','Replay route'],pause:['暂停回放','Pause replay'],
   guidance:['方向键或 WASD 移动 · 点地面寻路 · 滑动走一步 · Z 撤销 · Y 重做','Move with arrows or WASD. Tap to walk, swipe for one step. Z undoes, Y redoes.'],
   saved:['已保存在本机','Saved on device'],memory:['存储不可用，本次进度仅保留在内存中。','Storage unavailable. Progress stays in memory.'],
   across:['将货箱推到同字母的圆环。只能推，不能拉。','Push each crate onto its matching ring. You can’t pull.'],
   blocked:['这一步走不通。','That way is blocked.'],noWalk:['这里走不到。请先绕到货箱旁。','No clear path. Get next to the crate first.'],
   hinting:['正在核对剩余走法…','Checking routes…'],bad:['无解了。请撤销到上一次推箱之前。','No way out. Undo the last push.'],
   stop:['已暂停，可从这里改道。','Paused. Branch off from here.'],playing:['回放中，随时可暂停。','Replaying. Pause at any time.'],
   won:['本港已交齐。','All cargo delivered.'],complete:['九港全通','All nine clear'],manifest:['交接完成','Delivery complete'],next:['下一港','Next port'],
   notes:['航行手册','Field guide'],reset:['重新开局？','Reset this port?'],cancel:['取消','Cancel'],close:['关闭','Close'],
   caution:['本关航迹会清空，保留最佳推数和其他关卡的进度。','This clears the current route. Other ports and your best runs stay saved.'],
   recover:['存档已损坏，已忽略异常记录。','Invalid save records were ignored.'],depot:['九港航线','Port chart'],show:['查看航迹','View route'],back:['返回棋盘','Back to board'],
   record:['航迹交换','Route exchange'],routeText:['本关代码','Route code'],import:['载入并回放','Load & replay'],select:['选中代码','Select code'],
   instruction:['复制本关完整航迹。载入有效代码会替换当前航迹并从头回放，仅接受本关代码。','Copy the full route. Loading replaces this route and replays it from the start. Only codes for this port work.'],
   rejected:['代码无效、关卡不符或有非法移动。原航迹未改。','Invalid code, port or move. The original route is unchanged.'],
   intro:['点选任一港口。已完成的港口标有 ✓，★ 代表达到最少推数。','Pick any port. A tick means clear. A star marks a minimum-push run.'],
   savedCode:['文本已选中，可复制保存。','Code selected. Copy to keep it.'],limit:['航迹已满，请先导出，再重置或回退。','Route full. Save it first, then rewind or reset.'],
   sound:['操作音效','Sound effects'],mute:['此浏览器未启用音效。','Sound effects are unavailable.'],board:['棋盘，方向键移动','Board. Use arrows to move.'],
   pre:['返回这一步','Return to this move'],atDock:['就位','In'],travel:['待运','Out'],ice:['雪花格只让货箱滑行，你仍然一次走一格。','Only crates slide over snowflakes. You still walk one square.'],
   rule1:['企鹅一次走一格，紧贴货箱继续走就能推。不能同时推两箱。','Walk one square at a time. Step into one crate to push it. Two crates block the push.'],
   rule2:['点空地走最短路，不会自动推箱。点相邻箱子推一次，滑动或按方向按钮也能走。','Tap empty ground for a shortest walking route with no pushes. Tap an adjacent crate to push. Swipe or use the direction pad.'],
   rule3:['箱子进雪花格后滑到第一格普通地面，遇墙或另一箱则停在障碍前。一次滑行只计一推。','On ice a crate glides to the first dry square or stops before a wall or crate. A glide counts as one push.'],
   rule4:['圆环被挡时，右上角小标显示泊位字母。对位后仍可推出。全对位即交接，本关最少推数按起点算。','A covered ring shows a small letter at the top right. Until every crate is in place, you can push one off its ring. The minimum is measured from the start.'],
   rule5:['按 H 显示一条推数最省的下一推，点线标出站位。Z 撤销，Y 重做，R 打开重置。拖动回放条后走新路会替换后续航迹。','H hints at the next push on a minimum-push path. Dots show where to stand. Z undoes, Y redoes and R opens reset. Rewind and move to replace the tail.'],
   rule6:['在航迹中复制或载入同关代码。每关最多保存 8192 步。刷新时恢复本机进度。','Exchange codes for this port in Route. Up to 8,192 steps per port. Reload to continue a local save.'],
   U:['上','Up'],R:['右','Right'],D:['下','Down'],L:['左','Left']
 };
 const instructions=[
   ['把 A 箱向上推一格，再绕到右边，向左推入 A 环。','Push A up one square, walk around to its right and push it left.'],
   ['两箱各归其位。别急着堵住通道，先给自己留一条绕行路。','Match both letters. Leave yourself a path to walk around the cargo.'],
   ['箱子滑到第一格普通地面，或停在障碍前。试着让冰面替你转运。','Crates glide until dry ground or a blocker. Use the ice to carry one across.'],
   ['竖向冰道有两种走法。推之前，先看箱子会从哪里出来。','A long ice lane cuts across the dock. Find the exit before you push.'],
   ['第三只箱子今晚到港。先给 C 腾出路，别把 A 和 B 卡在一起。','A third crate has arrived. Leave room for C and keep A and B apart.'],
   ['南侧只有一条宽路，别把中间的两个泊位同时封住。','There’s one wide lane to the south. Keep a route through the two middle rings.'],
   ['有时需要另一只箱子帮你刹车。注意左侧连在一起的两格冰。','A crate can act as a brake. Watch the ice on the left.'],
   ['跨过中间冰道再考虑交接。已经就位的箱子也能暂时推开。','Cross the central ice lane. A crate can leave a ring to clear the way.'],
   ['最后一批货横跨两岸。先读清每个圆环的字母，再规划回程。','One last shipment across the sound. Read all three letters before planning the return trip.']
 ];
 const rooms=HOLDS.map(Floe.read),logs=rooms.map(a=>new Floe.Log(a)),best=rooms.map(()=>null);
 const sea=$('sea'),sheet=$('sheet'),drawing=Fresco.create(sea),key='foldleaf.frost.1';
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let en=false,level=0,storeOK=true,damaged=false,sound=false,pulses;
 const say=(zh,eng)=>en?eng:zh, tr=k=>data[k][en?1:0], title=i=>say(HOLDS[i].name,HOLDS[i].en);
 const pad=n=>String(n).padStart(2,'0'),arrow=k=>'↑→↓←'[Floe.keys.indexOf(k)];
 let table,track;
 const now=()=>track.now,won=()=>Floe.solved(table,now());
 function load(){
   let raw;
   try{raw=localStorage.getItem(key)}catch(e){storeOK=false;return}
   if(!raw)return;
   try{
     if(raw.length>200000)throw Error();
     const obj=JSON.parse(raw);
     if(obj.v!==1||!Array.isArray(obj.rooms)||!rooms[obj.index]||!Number.isInteger(obj.index))throw Error();
     level=obj.index;en=obj.en===true;
     logs.forEach((g,i)=>{
       const r=obj.rooms[i];
       if(!r||!g.restore(r.word,r.at))damaged=true;
       if(r&&r.best){
         const seq=Floe.trace(rooms[i],r.best),t=seq&&seq[seq.length-1];
         if(t&&Floe.solved(rooms[i],t))best[i]={word:r.best,n:t.pushes};else damaged=true;
       }
     });
   }catch(e){damaged=true}
 }
 function save(){
   if(storeOK)try{localStorage.setItem(key,JSON.stringify({v:1,index:level,en,rooms:logs.map((r,i)=>({word:r.word,at:r.at,best:best[i]?.word||''}))}))}catch(e){storeOK=false}
   $('storage').textContent=tr(storeOK?'saved':'memory');
 }
 function noise(frequency,span){
   if(!sound)return;
   try{
     pulses=pulses||new AudioContext();
     if(pulses.state==='suspended')pulses.resume();
     const o=pulses.createOscillator(),t=pulses.currentTime,z=pulses.createGain();
     o.type='triangle';o.frequency.setValueAtTime(frequency,t);o.frequency.exponentialRampToValueAtTime(frequency*.47,t+span);
     z.gain.setValueAtTime(.068,t);z.gain.exponentialRampToValueAtTime(.0001,t+span);
     o.connect(z);z.connect(pulses.destination);o.start(t);o.stop(t+span+.003);
   }catch(e){sound=false;$('audio').setAttribute('aria-pressed','false');message(tr('mute'))}
 }
 let from=null,when=0,span=0,blocked=-1000,flash='',playing=false,autowalk='',queued=null,guard=0,tip='',version=0;
 let lastFrame=0,celebration=0,job=null,xDown=null;
 function draw(t=performance.now()){
   const age=Math.min(1,Math.max(0,(t-when)/(span||1)));
   const s=reduce.matches?1:1-(1-age)**2;
   const shake=reduce.matches||t-blocked>160?0:Math.sin((t-blocked)/15)*.045;
   drawing.render(table,now(),{time:reduce.matches?1533:t,amount:s,shake,
       level:level+1,previous:s===1?null:from,hint:tip,won:!reduce.matches&&won()&&t<celebration});
   lastFrame=t;
 }
 function loop(t){
   if(!document.hidden&&!sheet.open&&!reduce.matches&&t-lastFrame>(t-when<span||t-blocked<180||t<celebration?12:50))draw(t);
   requestAnimationFrame(loop);
 }
 function message(s,warn=false){
   $('live').textContent=s;$('live').className=warn?'warn':'';
 }
 function describe(){
   const cell=x=>(x%table.w+1)+','+(Math.floor(x/table.w)+1);
   $('position').textContent=say('列，行。企鹅 ','Column, row. Penguin ')+cell(now().p)+'. '+
     now().b.map((x,k)=>'ABC'[k]+' '+cell(x)+' → '+cell(table.docks[k])).join('. ')+'. '+
     say('冰面 ','Ice ')+[...table.map].flatMap((c,t)=>c==='~'?[cell(t)]:[]).join(' / ')+'. '+
     say('冰墙 ','Walls ')+[...table.map].flatMap((c,t)=>c==='#'?[cell(t)]:[]).join(' / ');
 }
 const label=(id,k)=>{const e=$(id);e.setAttribute('aria-label',tr(k));e.title=tr(k)};
 function setLocale(){
   document.documentElement.lang=en?'en':'zh-CN';
   document.title=tr('name')+' · '+title(level);
   for(const el of all('[data-t]'))el.textContent=tr(el.dataset.t);
   for(const b of all('[data-step]'))b.setAttribute('aria-label',tr(b.dataset.step));
   for(const k of ['undo','redo','restart','close'])label(k,k);
   label('sea','board');label('seek','timeline');label('audio','sound');
   $('locale').textContent=say('EN','中');$('locale').lang=en?'zh-CN':'en';
   $('locale').title=say('English','中文');
 }
 function refresh(){
   const s=now(),end=won();
   $('room').textContent=title(level);$('label').textContent=say('泊位 ','PORT ')+pad(level+1)+' / 09';
   $('orders').textContent=instructions[level][en?1:0];
   $('par').textContent=table.par;$('moves').textContent=s.moves;$('pushes').textContent=s.pushes;
   $('best').textContent=best[level]?(best[level].n===table.par?'★ ':'')+best[level].n:'—';
   $('cargo').replaceChildren(...s.b.map((p,k)=>{
     const is=p===table.docks[k],tag=make('span','',is?'delivered':'');
     let b=make('b','ABC'[k]);b.style.backgroundColor=Fresco.paint[k][0];
     tag.append(b,(is?'✓ ':'')+tr(is?'atDock':'travel'));return tag;
   }));
   document.querySelector('.ticket').classList.toggle('many',s.b.length>1);
   $('dots').replaceChildren(...rooms.map((_,i)=>make('i','',(i===level?'here ':'')+(best[i]?'past':''))));
   $('moment').textContent=track.at+' / '+track.word.length;
   $('seek').max=track.word.length;$('seek').value=track.at;
   $('seek').disabled=$('play').disabled=track.word.length===0;
   $('play').classList.toggle('playing',playing);label('play',playing?'pause':'play');
   $('undo').disabled=track.at===0;$('redo').disabled=track.at===track.word.length;$('restart').disabled=!track.word.length;
   $('hint').disabled=end;
   for(const b of all('[data-step]'))b.disabled=end;
   $('route').hidden=!tip;
   $('route').textContent=flash;
   document.body.dataset.status=end?'won':playing?'replay':tip?'hint':'open';
   document.body.dataset.port=level+1;
   describe();save();draw();
 }
 function stop(){
   if(queued!==null)clearTimeout(queued);
   if(job!==null)cancelAnimationFrame(job);
   ++version;++guard;playing=false;queued=job=null;autowalk='';tip=flash='';
 }
 function slide(old){
   from=old;
   when=performance.now();
   span=reduce.matches?0:Math.min(260,98+Math.max(0,(now().distance||0)-1)*47);
 }
 const ready=()=>tr(level<2?'across':'ice');
 function enter(i){
   stop();level=i;table=rooms[i];track=logs[i];from=null;span=0;blocked=-1000;celebration=0;
   setLocale();refresh();
   message(won()?tr('won'):ready());
   if(!won()&&track.now.pushes)scan(false);
 }
 function scan(show){
   const id=++version;
   if(won())return;
   const route=Floe.search(table,now());
   if(show)message(tr('hinting'));
   function step(){
     if(id!==version||sheet.open)return;
     let res=route.next();
     if(!res.done){job=requestAnimationFrame(step);return}
     job=null;
     const {word,pushes}=res.value;
     if(word===null){
       document.body.dataset.status='stuck';
       message(tr('bad'),true);return;
     }
     if(!show)return;
     let s=now(),last;
     for(const k of word){
       let next=Floe.act(table,s,k);tip+=k;
       if(next.pushed>=0){last=next;break}
       s=next;
     }
     const k=tip[tip.length-1],letter='ABC'[last.pushed];
     const suffix=' '+letter+' '+arrow(k),n=tip.length-1;
     flash=say('走 '+n+' 步 · 推','Walk '+n+' · Push')+suffix;
     message(say('先走 '+n+' 步，再向'+tr(k)+'推 '+letter+'。最少还要推 '+pushes+' 次。',
       'Walk '+n+' then push '+letter+' '+tr(k).toLowerCase()+'. Min. '+pushes+' pushes left.'));
     refresh();
   }
   step();
 }
 function askHint(){
   if(won())return;stop();refresh();scan(true);
 }
 function record(){
   const s=now(),old=best[level];
   if(!old||old.n>s.pushes||old.n===s.pushes&&track.at<old.word.length)best[level]={word:track.moves,n:s.pushes};
 }
 function celebrate(){
   record();celebration=performance.now()+1700;
   message(tr('won'));noise(890,.23);refresh();
   let id=guard;
   queued=setTimeout(()=>{if(id===guard&&won()&&!sheet.open)finish()},reduce.matches?80:615);
 }
 function move(k,walk=false){
   if(sheet.open||won())return;
   if(!walk)stop();
   if(track.at>=8192){stop();refresh();message(tr('limit'),true);return}
   let old=now();
   if(!track.move(k)){
     stop();from=null;blocked=performance.now();noise(97,.115);refresh();
     message(tr('blocked'),true);return;
   }
   slide(old);
   const s=now();
   if(won()){celebrate();return}
   let pushed=s.pushed>=0,safe=pushed&&s.b[s.pushed]===table.docks[s.pushed];
   noise(safe?740:pushed?232:135,safe?.17:pushed?.115:.05);
   let glide=s.distance>1;
   if(safe)message('ABC'[s.pushed]+' · '+tr('atDock')+' ✓');
   else if(glide)message(say('滑行 '+s.distance+' 格，计 1 推。','Glided '+s.distance+' squares for one push.'));
   else if(pushed)message(say('货箱 '+ 'ABC'[s.pushed]+' 移动了一格。','Crate '+'ABC'[s.pushed]+' moved one square.'));
   else message(ready());
   refresh();
   if(pushed||s.pushes&&!autowalk.length)scan(false);
 }
 function walkTo(pos){
   if(pos<0||won()||sheet.open)return;
   const k=table.off.indexOf(pos-now().p);
   if(k>=0){move(Floe.keys[k]);return}
   const word=Floe.walk(table,now(),pos);
   stop();refresh();
   if(!word){message(word===''?ready():tr('noWalk'),!word&&word!=='');return}
   autowalk=word;
   const id=guard;
   function follow(){
     if(guard!==id||!autowalk||sheet.open)return;
     const ch=autowalk[0];autowalk=autowalk.slice(1);move(ch,true);
     if(autowalk&&guard===id)queued=setTimeout(follow,105);
   }
   follow();
 }
 function navigate(n){
   stop();from=null;span=0;track.jump(n);celebration=0;
   message(won()?tr('won'):tr('stop'));refresh();
   if(!won()&&now().pushes)scan(false);
 }
 function playback(first=false){
   if(!track.word.length)return;
   if(playing){navigate(track.at);return}
   stop();from=null;span=0;celebration=0;
   if(first||track.at===track.word.length)track.jump(0);
   playing=true;refresh();message(tr('playing'));
   const id=guard;
   function frame(){
     if(id!==guard||sheet.open||!playing)return;
     const old=now();track.redo();slide(old);
     if(track.at===track.word.length){
       playing=false;
       if(won())record();
       message(won()?tr('won'):tr('stop'));refresh();if(!won())scan(false);
     }else{
       refresh();queued=setTimeout(frame,Math.max(235,span+80));
     }
   }
   queued=setTimeout(frame,310);
 }
 function dismiss(){
   if(sheet.open)sheet.close();
   sea.focus({preventScroll:true});
 }
 function modal(title){
   stop();refresh();message(won()?tr('won'):ready());
   const area=$('content');area.replaceChildren();
   $('ticketid').textContent='FF  /  '+pad(level+1)+'   ·   '+pad(best.filter(Boolean).length)+' / 09';
   $('heading').textContent=title;
   if(!sheet.open)sheet.showModal();sheet.scrollTop=0;
   return area;
 }
 function btn(label,f,cls=''){
   let b=make('button',label,cls);b.onclick=f;return b;
 }
 function acts(...buttons){
   const bar=make('div','','actions');bar.append(...buttons);$('content').append(bar);
 }
 function ports(){
   const content=modal(tr('depot')),part=make('div','','levels');
   rooms.forEach((a,i)=>{
     const b=btn('',()=>{dismiss();enter(i)}),c=make('canvas');
     c.setAttribute('aria-hidden','true');Fresco.mini(c,a);
     const h=best[i]?(best[i].n===a.par?'★ ':'✓ '):'';
     b.setAttribute('aria-current',i===level?'true':'false');
     b.append(c,make('strong',pad(i+1)+' '+title(i)),make('small',h+(best[i]?.n??'—')+' / '+a.par));part.append(b);
   });
   content.append(part,make('p',tr('intro')));
 }
 function guide(){
   const content=modal(tr('notes')),list=make('ul');
   for(let j=1;j<=6;j++)list.append(make('li',tr('rule'+j)));
   content.append(list);acts(btn(tr('back'),dismiss,'gold'));
 }
 function reset(){
   if(!track.word.length)return;
   const content=modal(tr('reset'));
   content.append(make('p',tr('caution')));
   acts(btn(tr('cancel'),dismiss),btn(tr('restart'),()=>{
     dismiss();track.restore('',0);enter(level);
   },'gold'));
 }
 function finish(){
   const content=modal(tr(best.every(Boolean)?'complete':'manifest')),s=now();
   if(s.pushes===table.par)content.append(make('b',say('★ 最少推数达成','★ Minimum pushes'),'medal'));
   content.append(make('p',title(level)+' · '+s.moves+' '+tr('moves')+' · '+s.pushes+' '+tr('push').toLowerCase()+' / '+tr('par')+' '+table.par));
   const open=best.findIndex((v,i)=>i>level&&!v),j=open<0?best.findIndex(v=>!v):open;
   acts(btn(tr('show'),()=>{dismiss();playback(true)}),btn(tr(j<0?'chart':'next'),()=>{
     if(j<0)ports();else{dismiss();enter(j)}
   },'gold'));
 }
 function paper(){
   const form=modal(tr('record')),field=make('textarea'),note=make('p'),lab=make('label',tr('routeText'));
   const prefix='FF1-'+pad(level+1)+'-';lab.htmlFor=field.id='record';
   field.value=prefix+track.word;field.spellcheck=false;field.setAttribute('autocapitalize','characters');
   note.setAttribute('role','status');note.id='feedback';
   form.append(make('p',tr('instruction')),lab,field,note);
   acts(btn(tr('select'),()=>{field.select();note.className='';note.textContent=tr('savedCode')}),
     btn(tr('import'),()=>{
       const code=field.value.trim().toUpperCase();
       const w=code.slice(prefix.length);
       if(code.length>prefix.length+8192||!code.startsWith(prefix)||!w||!track.restore(w,0)){
         note.className='warn';note.textContent=tr('rejected');return;
       }
       dismiss();playback(true);
     },'gold'));
 }
 function tap(id,f){$(id).addEventListener('click',f)}
 tap('locale',()=>{en=!en;enter(level)});
 tap('manual',guide);tap('chart',ports);tap('close',dismiss);
 tap('undo',()=>navigate(track.at-1));tap('redo',()=>navigate(track.at+1));tap('restart',reset);
 tap('hint',askHint);tap('log',paper);tap('play',()=>playback());
 tap('audio',()=>{sound=!sound;$('audio').setAttribute('aria-pressed',String(sound));if(sound)noise(460,.11)});
 $('seek').addEventListener('input',e=>navigate(Number(e.target.value)));
 sheet.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
 sheet.addEventListener('close',()=>{if(!sheet.open&&!playing&&!won()&&now().pushes)scan(false)});
 for(const b of all('[data-step]'))b.addEventListener('click',()=>move(b.dataset.step));
 sea.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||sheet.open)return;
   sea.focus({preventScroll:true});xDown=[e.pointerId,e.clientX,e.clientY];sea.setPointerCapture(e.pointerId);
 });
 sea.addEventListener('pointercancel',()=>xDown=null);
 sea.addEventListener('pointerup',e=>{
   if(!xDown||e.pointerId!==xDown[0]||sheet.open)return;
   const [,x,y]=xDown;xDown=null;
   const dx=e.clientX-x,dy=e.clientY-y;
   if(Math.max(Math.abs(dx),Math.abs(dy))>=15){
     move(Math.abs(dx)>Math.abs(dy)?(dx>0?'R':'L'):(dy>0?'D':'U'));
   }else walkTo(drawing.hit(table,e.clientX,e.clientY));
 });
 const keys={arrowup:'U',arrowright:'R',arrowdown:'D',arrowleft:'L',w:'U',a:'L',s:'D',d:'R'};
 document.addEventListener('keydown',e=>{
   if((e.ctrlKey||e.metaKey||e.altKey||e.isComposing)||sheet.open)return;
   const k=e.key.toLowerCase();
   if(e.target===$('seek')&&k.startsWith('arrow'))return;
   if(Object.hasOwn(keys,k)){e.preventDefault();if(!e.repeat)move(keys[k]);return}
   if(e.repeat)return;
   const action={z:()=>navigate(track.at-1),y:()=>navigate(track.at+1),r:reset,h:askHint,m:ports,'?':guide};
   if(Object.hasOwn(action,k)){e.preventDefault();action[k]()}
 });
 load();enter(level);
 if(damaged)message(tr('recover'),true);
 new ResizeObserver(()=>draw()).observe(sea);
 reduce.addEventListener('change',()=>draw());
 requestAnimationFrame(loop);
})();