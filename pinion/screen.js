(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const labels={
    room:['图版室　/　套印校样','Print room　/　Press proof'],
    series:['水鸟图鉴　/　涉禽','Waterbirds　/　Waders'],sub:['红鹮　·　四色木刻习作','Four-block study'],
    caption:['红鹮涉过金色浅滩，夕阳下芦苇和水纹相接。','A scarlet ibis steps through sunlit water between beds of reeds.'],
    motion:['减弱动态','Less motion'],trace:['回放数据','Scenario'],restart:['重播','Restart'],
    direct:['正常传送','Clean transfer'],gap:['乱序与停顿','Gap and delay'],cut:['中途断流','Dropped link'],register:['终检失败','Proof rejected'],
    offline:['本地模拟 · 无网络请求','Local simulation · No network'],
    ochre:['藤黄','Ochre'],teal:['海绿','Teal'],red:['朱砂','Red'],black:['墨黑','Black'],
    waiting:['等候图版清单','Waiting for manifest'],stalled:['传送停顿','Transfer stalled'],checking:['核对套印结果','Checking registration'],
    paused:['已暂停','Paused'],failed:['无法完成套印','Proof interrupted'],ready:['套印完成','Print ready'],cancelled:['已取消','Cancelled'],
    printing:['正在套印','Printing'],pause:['暂停','Pause'],resume:['继续','Resume'],cancel:['取消','Cancel'],
    retry:['从断点继续','Resume transfer'],retryProof:['重新核对','Retry check'],again:['重新套印','Run again'],
    compare:['对照底图','Compare'],close:['结束对照','Finish comparison'],reset:['复位对照','Centre split'],
    waitingText:['数据总量尚未确认。','Waiting for the total size.'],
    receivingText:['连续数据推动印版，缺失的分段会暂停显影。','The press follows the continuous part of the transfer.'],
    missingText:['后续数据已缓存，正在等候缺失的分段。','Later packets are buffered. Waiting for the missing bytes.'],
    stalledText:['已保留当前图层，信号恢复后自动继续。','Plates are held in place. The transfer will resume automatically.'],
    checkingText:['四版已收齐，核对通过后才能查看成品。','All four plates arrived. Waiting for final approval.'],
    pausedText:['画面和计时都已暂停，可以从这里继续。','The print and its clock are on hold. Resume at this point.'],
    line:['传送中断。保留已印部分，只补齐缺失的数据。','Connection lost. Resume without reprinting completed sections.'],
    silence:['长时间未收到新数据，可以从断点继续。','No new data arrived. Resume from this checkpoint.'],
    registerError:['图版已齐，终检未通过。可直接重试终检。','All plates arrived. Repeat the failed check without a new transfer.'],
    readyText:['拖动图版，或用方向键移动分界线，对照套印前后。','Drag across the print or use the arrow keys on it to compare layers.'],
    cancelledText:['本轮已停止。重新套印会从空白进度开始。','This run has stopped. Run again to start from zero.'],
    split:['拖动对照套印前后','Compare proof against underprint'],proof:['套印预览','Press proof'],finish:['成品　/　拖动对照','Final　/　Drag to compare'],
    bar:['图版加载进度','Plate loading progress'],full:['全幅成品','Full print'],blank:['底图','Underprint'],
    counted:['连续接收','Received'],stored:['含缓存','With buffer'],ink:['色版','Block']
  };
  const plates=['ochre','teal','red','black'],tones=['#db9111','#0b786f','#dd3a20','#142d32'];
  const sim=new Pinion.Replay(),c=sim.core,os=matchMedia('(prefers-reduced-motion: reduce)');
  let lang=0, userReduced=false, reduced=os.matches, preview=100, last=performance.now(), pending=0;
  const tr=k=>labels[k][lang],inks=[...document.querySelectorAll('.inks li')];
  const pair=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value};
  function attribute(el,k,x){if(el.getAttribute(k)!==String(x))el.setAttribute(k,String(x))}
  function localize(){
    document.documentElement.lang=lang?'en':'zh-CN';
    document.querySelectorAll('[data-t]').forEach(el=>el.textContent=tr(el.dataset.t));
    pair('lang',lang?'中文':'EN');$('lang').lang=lang?'zh-CN':'en';
    pair('caption',tr('caption'));$('split').setAttribute('aria-label',tr('split'));
    $('motion').setAttribute('aria-label',tr('motion'));$('meter').setAttribute('aria-label',tr('bar'));
    for(const option of $('trace').options)option.textContent=tr(option.value);
  }
  function place(v){
    const finish=v.state==='ready',cut=finish&&preview!==100;
    const q=v.ink.map(p=>reduced&&p<1?0:p);
    let x;
    q.forEach((p,i)=>{
      const w=finish?preview*9.6:p*960;
      const left=finish||i%2===0?0:960-w;
      const rect=$('ink'+i);
      attribute(rect,'x',left.toFixed(3));attribute(rect,'width',w.toFixed(3));
      if(i===v.plate)x=i%2===0?w:960-w;
      inks[i].style.setProperty('--p',(v.ink[i]*100).toFixed(2)+'%');
      inks[i].className=v.ink[i]===1?'done':(i===v.plate&&v.known?'printing':'');
    });
    if(finish)x=preview*9.6;
    attribute($('blade'),'transform','translate('+x.toFixed(3)+' 0)');
    attribute($('blade'),'visibility',cut||(!finish&&!reduced&&v.head>0&&v.head<v.total&&v.state!=='cancelled')?'visible':'hidden');
    $('wipe').hidden=!finish;
    if(finish){
      $('split').value=preview;
      attribute($('split'),'aria-valuetext',preview===100?tr('full'):preview===0?tr('blank'):preview+'%');
    }
    pair('proofnote',finish?tr('finish'):tr('proof'));
  }
  function show(v) {
    const s=v.state,ready=s==='ready',cancel=s==='cancelled',failed=s==='failed',cut=ready&&preview!==100;
    const ink=plates[v.plate];
    attribute(document.body,'data-state',s);
    attribute(document.body,'data-reduced',reduced?'on':'off');
    attribute($('motion'),'aria-pressed',reduced);
    $('motion').disabled=os.matches;
    const status=s==='receiving'?tr('printing')+'　'+(v.plate+1)+'/4 · '+tr(ink):tr(s);
    const detail=failed?(v.reason==='register'?'registerError':v.reason):v.stored>v.head&&['receiving','stalled'].includes(s)?'missingText':s+'Text';
    pair('status',status);pair('explain',tr(detail));pair('percent',v.percent===null?'–':String(v.percent));
    $('unit').style.visibility=v.percent===null?'hidden':'visible';
    if(v.percent===null)$('meter').removeAttribute('aria-valuenow');
    else attribute($('meter'),'aria-valuenow',v.percent);
    attribute($('meter'),'aria-valuetext',status+(v.percent===null?'':' · '+v.percent+'%'));
    pair('tally',v.known?(v.head/1000).toFixed(1)+' / 320 kB':'—');
    $('tally').title=tr('counted')+' '+v.head+' B · '+tr('stored')+' '+v.stored+' B';
    $('fill').style.transform='scaleX('+(v.percent===null?0:v.percent/100)+')';
    document.body.style.setProperty('--tone',failed?'#c23b22':ready?'#167269':tones[v.plate]);
    pair('clock',(v.elapsed/1000).toFixed(2).padStart(5,'0')+' s');
    pair('action',tr(ready||cancel?'again':failed?(v.head===v.total?'retryProof':'retry'):s==='paused'?'resume':'pause'));
    pair('abort',tr(ready?(cut?'close':'compare'):'cancel'));
    $('abort').disabled=cancel;
    place(v);
  }
  function draw(){show(c.view())}
  function step(at) {
    pending=0;
    if(document.hidden)return;
    if(at>last){sim.advance(at-last);last=at;}
    draw();
    if(c.live)pending=requestAnimationFrame(step);
  }
  function wake(){
    if(pending)cancelAnimationFrame(pending);
    pending=0;last=performance.now();draw();
    if(c.live&&!document.hidden)pending=requestAnimationFrame(step);
  }
  function run(){
    sim.start($('trace').value);preview=100;wake();
  }
  $('trace').onchange=run;$('restart').onclick=run;
  $('action').onclick=()=>{
    if(c.status==='failed')sim.retry();
    else if(['ready','cancelled'].includes(c.status))return run();
    else c.pause();
    wake();
  };
  $('abort').onclick=()=>{
    if(c.status==='ready')preview=preview===100?50:100;
    else {c.cancel();$('action').focus({preventScroll:true});}
    wake();
    if(preview!==100)$('split').focus({preventScroll:true});
  };
  $('split').oninput=e=>{preview=Number(e.target.value);draw()};
  $('lang').onclick=()=>{lang=1-lang;localize();draw()};
  $('motion').onclick=()=>{userReduced=!userReduced;reduced=userReduced||os.matches;draw()};
  os.addEventListener('change',()=>{reduced=userReduced||os.matches;draw()});
  document.addEventListener('visibilitychange',wake);
  localize();wake();
})();
