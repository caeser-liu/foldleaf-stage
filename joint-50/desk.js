/* No network, external assets or global storage. Only the selected case is solved. */
(function(){
'use strict';
const $=id=>document.getElementById(id), J=window.JointLab;
const cn={"brand":"热传导实验台","help":"读图方法","title":"接缝两侧","sub":"两根棒贴在一起，接触面的温度会一样吗？","reset":"还原实验","axis":"沿棒温度","probe":"探针","infty":"稳态","conditions":"边界与材料","left":"左端恒温","ka":"A 棒导热系数","right":"右端恒温","kb":"B 棒导热系数","r":"接触热阻","ideal":"消除热阻","flip":"互换端温","ta":"A 侧接触面","tb":"B 侧接触面","jump":"温差 A − B","flow":"通过接缝的功率","plus":"正方向从左至右 · 每格 1 mm","book":"热量收支","dp":"当前剖面 ↓ CSV","dt":"全程记录 ↓ CSV","heat":"棒内储热变化","net":"边界净输入","error":"守恒误差","limits":"左端输入 / 右端输出","model":"模型、假设与复核公式","label":"一维非稳态导热 · 教学模拟"},en={"brand":"Heat lab","help":"How to read","title":"At the joint","sub":"Two rods touch. Must their surfaces have the same temperature?","reset":"Reset","axis":"Temperature","probe":"Probe","infty":"Steady","conditions":"Boundary & material","left":"Left end","ka":"Conductivity A","right":"Right end","kb":"Conductivity B","r":"Contact resistance","ideal":"Perfect contact","flip":"Swap ends","ta":"A face","tb":"B face","jump":"Jump A − B","flow":"Joint power","plus":"Positive to the right · 1 mm per cell","book":"Energy ledger","dp":"Profile ↓ CSV","dt":"History ↓ CSV","heat":"Stored energy change","net":"Net input","error":"Residual","limits":"Left in / Right out","model":"Model, assumptions & cross-check","label":"Transient 1D conduction · Learning model"};
const zhNames=['接缝','无热阻','换材料','反向','等温','整棒'],enNames=['Joint','Ideal','Swap k','Reverse','Uniform','Solid'];
const guideZH=[
'横轴是沿棒的距离（毫米），纵轴是温度（°C）。下方每个小格代表 1 毫米，越黑表示温度越高。圆点和空心方块分别是接缝左、右两侧。两者重合时，方块内有一个小点。',
'点击或拖动剖面移动探针。50⁻ 和 50⁺ 在同一位置分别读取 A、B 两侧。离散点之间使用线性插值。',
'点击稳态，再保留曲线，选择“无热阻”。虚线保留原实验，实线显示当前实验。再点“移除对照”清除虚线。',
'播放时每秒推进 20 个模拟秒。点稳态显示解析解，再点一次返回原来时刻。切换参数时保留当前时刻并由 0 秒重新计算。',
'正功率表示从左到右。边界净输入与棒内储热变化应相等。当前剖面包含两个接触面，全程记录总是导出 0–300 秒和所选探针。'];
const guideEN=[
'Distance in mm runs across the plot, temperature in °C up the plot. Darker cells are hotter. Each cell is 1 mm long. A solid circle and a hollow square show the two faces. A dot inside the square means they overlap.',
'Click or drag to move the probe. Use 50⁻ for face A and 50⁺ for face B at the same position. Values between samples are linearly interpolated.',
'Choose Steady and Pin curve, then Ideal. The dashed curve keeps the previous profile. The solid line follows the current case. Use Clear pin to remove the comparison.',
'Playback runs at 20 simulated seconds per second. Steady shows the analytical solution. Press it again to return to the saved time. A change in conditions recomputes history from zero at the selected instant.',
'Positive power points right. Net boundary input should match stored energy change. The profile has two rows at the joint. History always exports 0–300 seconds with the current probe.'];
let english=false,run=J.solve(J.cases[0]),clock=60,steady=false,x=25,side='A',pin=null,playing=false,handle=0,stamp=0,base=0;
const tr=(a,b)=>english?b:a;
const pretty=(v,dp=2)=>(Math.abs(v)<.5*10**(-dp)?0:v).toFixed(dp).replace('-','−');
const set=(id,v)=>{const el=$(id);if(el.textContent!==String(v))el.textContent=String(v)};
const press=(id,state)=>$(id).setAttribute('aria-pressed',String(state));
const param=['left','right','ka','kb','r'];
const key=c=>J.cases.find(k=>param.every(p=>c[p]===k[p]))?.code;
const label=c=>key(c)||tr('自定','Custom');
const snap=()=>steady?run.infinity:run.timeline[clock];
const timeLabel=s=>s.t===null?tr('稳态','Steady'):s.t+' s';
const content=()=>{
 const dict=english?en:cn;
 document.documentElement.lang=english?'en':'zh-CN';
 document.querySelectorAll('[data-t]').forEach(e=>e.textContent=dict[e.dataset.t]);
 document.title=dict.title+' · '+dict.brand;
 set('lang',tr('English','中文'));$('lang').lang=tr('en','zh-CN');
 for(let [id,a,b] of [['probe','探针位置（毫米）','Probe position in mm'],['seek','实验时间（秒）','Simulation time in seconds'],['nearA','接缝左侧','Joint, face A'],['nearB','接缝右侧','Joint, face B'],['close','关闭','Close'],['presets','对照实验','Experiments'],['chart','温度剖面与双棒温度分布','Temperature plot and the two rods']])
   $(id).setAttribute('aria-label',tr(a,b));
 const names=english?enNames:zhNames;
 [...$('presets').children].forEach((b,i)=>b.querySelector('span').textContent=names[i]);
 $('guide').replaceChildren(...(english?guideEN:guideZH).map(s=>{const l=document.createElement('li');l.textContent=s;return l}));
 const notes=english?[
  'Two 50 mm rods, area 400 mm², insulated sides, perfect end reservoirs. The whole interior starts at 50 °C. At 0 s the two outside faces are set to their prescribed temperatures. No internal source, lateral loss or joint capacitance. Conductivity is constant within each material.',
  'Volumetric heat capacity 2.50 MJ/(m³·K). 100 equal cells, Δx = 1 mm, C = 1 J/K per cell. Add the two half-cell resistances and the joint resistance in series. At the ends use just one half-cell. Backward Euler, Δt = 0.025 s. The integral uses boundary powers at the new time.',
  'Steady power P = S (Tₗ − Tᵣ) / (0.05/kₐ + R″ + 0.05/kᵦ). At any time, Tₐ − Tᵦ = P R″ / S for the power at the joint. Input R″ is multiplied by 10⁻⁶ to obtain m²·K/W. The transient ends at 300 s. The steady limit is calculated separately.',
  'The curves and ledger use unrounded cell values. The residual is integrated left input minus integrated right output minus storage change. A steady profile gives a storage change, but no finite-time ledger. This teaching example uses synthetic parameters.']:
 ['两段各长 50 mm，截面均为 400 mm²，侧面绝热。内部初始温度 50 °C，0 秒时两端外表面瞬间改为给定恒温。材料各自的导热系数恒定，无内热源、横向散热或接触层热容。',
  '体积热容 2.50 MJ/(m³·K)。100 个等长控制体，Δx = 1 mm，每格热容 C = 1 J/K。面热阻由两侧各半格的热阻串联，接缝处额外加接触热阻。外端只取半格。后向欧拉步长 Δt = 0.025 s，收支按每步末的边界功率积分。',
  '稳态功率 P = S (Tₗ − Tᵣ) / (0.05/kₐ + R″ + 0.05/kᵦ)。任意时刻用接缝功率计算 Tₐ − Tᵦ = P R″ / S。热阻输入值乘以 10⁻⁶ 才是 m²·K/W。瞬态只算到 300 s，稳态独立求解析解。',
  '曲线和收支使用未舍入的格心温度。守恒误差是左端累计输入减去右端累计输出，再减去储热变化。稳态可算储热变化，不对应有限时段的收支。参数为教学用合成值。'];
 $('formula').replaceChildren(...notes.map(s=>{const p=document.createElement('p');p.textContent=s;return p}));
};
function draw(){
 const s=snap(), c=run.c;
 JointPlot.paint(c,s,x,side,pin,english);JointHistory.paint(run,s,x,side);
}
function update(){
 const s=snap(), c=run.c,tag=label(c),inAir=Math.abs(s.flow)<.005;
 const info=key(c),when=timeLabel(s);
 for(const b of $('presets').children)b.setAttribute('aria-current',String(b.dataset.id===info));
 param.forEach(id=>{if(+$(id).value!==c[id])$(id).value=c[id]});
 set('L',c.left+' °C');set('R',c.right+' °C');set('rv',c.r);
 $('ideal').disabled=!c.r;$('flip').disabled=c.left===c.right;
 set('config',info?tr('实验 ','Run ')+tag:tag);
 set('state',tag+' · '+when);
 press('hold',!!pin);set('hold',pin?tr('移除对照','Clear pin'):tr('保留曲线','Pin curve'));
 $('refrow').hidden=!pin;
 if(pin){
  const a=pin.c,b=pin.s;
  set('refrow',tr('虚线 ','Dashed ')+label(a)+' · '+timeLabel(b)+' · '+a.left+' / '+a.right+' °C · k '+a.ka+' / '+a.kb+' W/(m·K) · R″ '+a.r+' × 10⁻⁶ m²·K/W · ΔT '+pretty(b.jump)+' K · '+pretty(b.flow)+' W');
 }
 const val=J.probe(c,s,x,side),where=(x===50?'50'+(side==='A'?'⁻':'⁺'):x)+' mm';
 $('probe').value=x;set('where',where);set('reading',pretty(val)+' °C');
 $('probe').setAttribute('aria-valuetext',where+' / '+pretty(val)+' °C');
 for(const q of ['A','B'])press('near'+q,x===50&&side===q);
 $('seek').value=clock;set('time',when);$('seek').setAttribute('aria-valuetext',clock+' s');
 set('endcap',steady?tr('返回 ','Return ')+clock+' s':'300 s');
 press('steady',steady);$('back').disabled=clock===0&&!steady;$('step').disabled=clock===J.duration&&!steady;
 $('play').replaceChildren(Object.assign(document.createElement('span'),{textContent:playing?'Ⅱ':'▶'}),document.createTextNode(playing?tr('暂停','Pause'):clock===J.duration&&!steady?tr('重播','Replay'):tr('播放','Play')));
 for(const k of ['ta','tb','jump','flow'])set(k,pretty(s[k]));
 set('dir',inAir?'·':s.flow>0?'→':'←');
 set('fact',tr('接缝热流密度 ','Joint heat flux ')+pretty(s.flow/J.area/1000)+' kW/m²   ·   '+tr('稳态功率 ','Steady power ')+pretty(run.infinity.flow)+' W');
 set('summary',when+' · '+tr('接触面','Joint faces')+' '+pretty(s.ta)+' °C / '+pretty(s.tb)+' °C · ΔT '+pretty(s.jump)+' K · '+pretty(s.flow)+' W · '+where+' / '+pretty(val)+' °C');
 set('mTitle',tr('温度随时间和位置的变化','Temperature through time'));
 set('mNote',tr('横轴为时间（秒），纵轴从上到下对应 0–100 mm。点击图内可定位时刻和探针，也可用上方两个滑块。','Time runs to the right. Position increases downwards from 0 to 100 mm. Pick a point or use the time and probe sliders.')+(steady?tr(' 稳态在图外。',' The steady limit is off this chart.'):''));
 const eq=run.infinity;
 let what,why;
 if(c.left===50&&c.right===50){
   what=tr('处处同温','No gradient');why=tr('端温等于初温。再高的接触热阻也不会凭空产生温差。','Both ends match the initial temperature. Extra resistance cannot create a temperature jump on its own.');
 }else if(!c.r){
   what=tr('界面温度连续','One surface temperature');why=c.ka===c.kb?
    tr('两段材料也相同。稳态时温度沿棒长呈一条直线。','The conductivities match too. The steady temperature profile is a straight line.'):
    tr('接触热阻为零。两侧温度相同，材料不同仍会使曲线斜率改变。','The faces match at zero contact resistance. Different conductivities can still change the slope.');
 }else if(c.left===c.right){
   what=tr('两端同温','Equal end temperatures');why=tr('内部初温与端温不同。两段响应速度可不同，稳态时整棒才回到同温。','The interior starts at a different temperature. The halves may respond at different rates before reaching a uniform steady state.');
 }else{
   what=tr('只有热流穿过，接缝才有温差','Heat flow makes the jump');
   why=tr('热阻不变时，温差与穿过接缝的功率成正比。当前条件下，稳态温差为 ','With fixed contact resistance, the jump is proportional to power at the joint. Steady jump ')+pretty(eq.jump)+' K'+tr('。','.');
 }
 set('what',what);set('why',why);
 set('period',steady?tr('解析稳态 · 相对 50 °C 初始值','Steady solution · relative to the initial 50 °C'):tr('从 0 秒累计至 ','From 0 s to ')+clock+' s');
 set('heat',pretty(s.heat)+' J');set('net',steady?'—':pretty(s.net)+' J');
 set('res',steady?'—':(Math.abs(s.balance)<1e-8?'< 10⁻⁸ J':Math.abs(s.balance).toExponential(2)+' J'));
 set('powers',pretty(s.inlet)+' / '+pretty(s.outlet)+' W');
 set('account',steady?tr('解析稳态不指定到达时刻，故不列累计量与误差。全程记录保留前 300 秒的瞬态。','The analytical limit has no arrival time. The integral and residual are omitted. History still contains the first 300 seconds.'):tr('左端流入减右端流出，按每个 0.025 秒步长积分。这里列出误差绝对值，CSV 保留正负号。','Left input minus right output is integrated every 0.025 s. The displayed residual is absolute. The CSV keeps its sign.'));
 draw();
}
function pause(){
 playing=false;cancelAnimationFrame(handle);
}
function recalc(values){
 pause();run=J.solve(values);update();
}
function locate(v,s){
 x=Math.round(Math.min(100,Math.max(0,v)));
 side=x===50?(s||(v>50?'B':v<50?'A':side)):x<50?'A':'B';update();
}
function seek(t){
 pause();steady=false;clock=Math.min(J.duration,Math.max(0,t));update();
}
function loop(now){
 if(!playing)return;
 const t=Math.min(J.duration,base+Math.max(0,Math.floor((now-stamp)/50)));
 if(t!==clock){clock=t;if(clock===J.duration)pause();update()}
 if(playing)handle=requestAnimationFrame(loop);
}
function download(which){
 const profile=which==='profile',s=snap();
 const csv=J.output(run,s,x,side,which);
 const a=document.createElement('a'),blob=new Blob([csv],{type:'text/csv;charset=utf-8'});
 a.href=URL.createObjectURL(blob);a.download='Joint50-'+(key(run.c)||'custom')+'-'+(profile?'x-'+(s.t===null?'steady':s.t+'s'):'t-'+x+'mm-'+side)+'.csv';
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),8000);
 set('confirm',tr('已请求保存 ','Download requested ')+a.download);
}
for(const item of J.cases){
 const button=document.createElement('button');
 const b=document.createElement('b');b.textContent=item.code;
 button.dataset.id=item.code;
 button.append(b,document.createElement('span'));
 button.onclick=()=>recalc(item);$('presets').append(button);
}
for(const id of ['ka','kb'])for(const k of J.levels)$(id).add(new Option(k+' W/(m·K)',String(k)));
for(const id of param){
 const action=()=>{
  const v=+$(id).value;
  if(v!==run.c[id])recalc({...run.c,[id]:v});
 };
 $(id).addEventListener('input',action);$(id).addEventListener('change',action);
}
$('ideal').onclick=()=>recalc({...run.c,r:0});
$('flip').onclick=()=>recalc({...run.c,left:run.c.right,right:run.c.left});
$('play').onclick=()=>{
 if(playing){pause();update();return}
 if(clock===J.duration)clock=0;
 steady=false;playing=true;stamp=performance.now();base=clock;update();
 handle=requestAnimationFrame(loop);
};
$('steady').onclick=()=>{pause();steady=!steady;update()};
$('seek').oninput=e=>seek(+e.target.value);
$('zero').onclick=()=>seek(0);$('step').onclick=()=>seek(clock+1);$('back').onclick=()=>seek(clock-1);
$('probe').oninput=e=>locate(+e.target.value);
$('nearA').onclick=()=>locate(50,'A');$('nearB').onclick=()=>locate(50,'B');
$('hold').onclick=()=>{pause();pin=pin?null:{c:run.c,s:snap()};update()};
$('normal').onclick=()=>{clock=60;steady=false;pin=null;x=25;side='A';$('extra').open=false;recalc(J.cases[0])};
$('manual').onclick=()=>{pause();update();$('dialog').showModal()};
$('close').onclick=()=>$('dialog').close();
$('lang').onclick=()=>{english=!english;content();update()};
$('dlP').onclick=()=>download('profile');$('dlT').onclick=()=>download('history');
const canvas=$('chart');
function read(e){locate(JointPlot.position(e.clientX))}
canvas.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;canvas.setPointerCapture(e.pointerId);read(e)});
canvas.addEventListener('pointermove',e=>{if(e.isPrimary&&canvas.hasPointerCapture(e.pointerId))read(e)});
canvas.addEventListener('pointerup',e=>{if(e.isPrimary&&canvas.hasPointerCapture(e.pointerId))read(e)});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){pause();update()}});
JointHistory.bind((t,p)=>{pause();steady=false;clock=t;locate(p)});
new ResizeObserver(draw).observe($('history'));new ResizeObserver(draw).observe(canvas);window.addEventListener('resize',draw);
content();update();
})();