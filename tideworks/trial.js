'use strict'
const $=id=>document.getElementById(id)
const scale=1000000n
const dec=s=>{const [a,b='']=String(s).split('.');return BigInt(a)*scale+BigInt(b.padEnd(6,'0'))}
const quant=n=>String(Number(n)/1e12)
const rows=(s,kind='fields')=>book[kind].filter(x=>x.sector===s)
const cell=id=>book.machines.find(m=>m.id===id)

function judge(model,dev,values){
 const data=Object.fromEntries(Object.entries(values).map(([k,v])=>[k,Number(v)]))
 const d=data,m=dev
 let x=model==='jewel'?
   [d.prong,d.prong/d.stone,d.gap,d.wall,d.gate,d.span/m.span_cap,d.width,d.width/m.tool_min,d.depth/d.wall,d.depth/m.depth_cap]:
   [d.tenon/d.board,d.gap,d.span/m.span_cap,d.radius/m.tool_min,d.depth/m.depth_cap,d.depth/d.board,d.web,d.water,d.film]
 const net=book.net[model]
 x=x.map((v,i)=>Math.max(-4,Math.min(4,(v-net.mu[i])/net.sd[i])))
 for(let i=0;i<net.layers.length;i+=2){
   const w=net.layers[i],b=net.layers[i+1]
   x=b.map((bias,j)=>{
     const z=x.reduce((a,v,t)=>a+v*w[t][j],0)+bias
     return i+2===net.layers.length?z:Math.max(0,z)
   })
 }
 const score=1/(1+Math.exp(-Math.max(-100,Math.min(100,x[0]))))
 const checks=rows(model,'rules').map(r=>{
   const f=rows(model).find(f=>f.key===r.field),a=dec(values[r.field])*scale
   const b=dec(r.device?m[r.device]:r.bound)*(r.by?dec(values[r.by]):scale)
   const ok=r.op==='ge'?a>=b:a<=b
   return {...r,label:f.label,ok,info:`${values[r.field]}${f.unit} / 须${r.op==='ge'?'≥':'≤'} ${quant(b)}${f.unit}`}
 })
 const fail=checks.filter(c=>!c.ok)
 return {checks,fail,score,yes:score>=.5,raw:fail.map(c=>c.id).join('|')}
}
const options=book.cases
let ref=null,s=null,device=null
const modelName=k=>k==='jewel'?'珠宝':'木作'
function pick(id){
 ref=options.find(x=>x.id===id);s=ref.sector;device=ref.device
 $('case').value=id
 $('fields').innerHTML=rows(s).map(f=>`<label>${f.label} <small>${f.unit}</small><input inputmode="decimal" autocomplete="off" name="${f.key}" value="${ref.values[f.key]}"></label>`).join('')
 for(let el of $('cases').children)el.classList.toggle('on',el.dataset.id===id)
 verify()
}
function verify(){
 const dev=cell(device)
 $('cell').innerHTML=rows(s,'machines').map(m=>`<button data-cell="${m.id}" aria-pressed="${m.id===device}">${m.id}　${m.label}</button>`).join('')
 $('plant').textContent=device+' · '+dev.center
 let params={},err=''
 for(let f of rows(s)){
   const input=$('fields').querySelector('[name="'+f.key+'"]'),v=input.value.trim()
   input.parentElement.classList.remove('bad')
   if(!/^(0|[1-9]\d{0,8})(\.\d{1,6})?$/.test(v)||Number(v)<+f.range_min||Number(v)>+f.range_max){
     err=err||f.label+'请输入 '+f.range_min+' 到 '+f.range_max+' '+f.unit+'，最多保留 6 位小数。'
     input.parentElement.classList.add('bad')
   }else params[f.key]=v
 }
 if(err){
   $('decision').textContent='请检查输入';$('reasons').textContent=err
   for(const el of ['score','trace','human','total'])$(el).textContent=''
   $('level').style.width='0%'
   return
 }
 const {fail,score,checks,yes}=judge(s,dev,params)
 $('total').textContent=(checks.length-fail.length)+' / '+checks.length+' 通过'
 $('decision').textContent=fail.length?fail.length+' 项条件不满足':'交工艺师复核'
 $('score').textContent=(yes?'可试制':'建议复查')+' · '+(score*100).toFixed(1)
 $('human').textContent=!!fail.length===yes?
  '模型与规则结论不同。先查临界尺寸，再由工艺师复核。模型无权放行。':
  '初判与硬规则一致。分数衡量模型倾向，不能用来推测真实工厂的良率。'
 $('level').style.width=(score*100)+'%'
 for(const f of fail)$('fields').querySelector('[name="'+f.field+'"]').parentElement.classList.add('bad')
 let next=rows(s,'machines').find(x=>x.id!==device&&!judge(s,x,params).fail.length)
 $('reasons').innerHTML=fail.length?fail.map(f=>`<div class="reason"><b><code>${f.id}</code> ${f.reason}</b><p>${f.label}　${f.info}</p><p>${f.fix}。</p></div>`).join('')+
   (next?`<button class="text" data-swap="${next.id}">尺寸不变，换到 ${next.id} ${next.label} →</button>`:'<p class="little">只换工位仍有冲突。请先调整上方标出的项目。</p>'):
   `<div class="reason"><b>${dev.label} · ${dev.cell.replaceAll('|',' / ')}</b><p>最大夹持 ${dev.span_cap} mm，刀具下限 ${dev.tool_min} mm，最大行程 ${dev.depth_cap} mm。</p><p>工位基准周期 ${dev.days} 天，合成产能 ${dev.capacity} 件。正式打样前还需核对授权、材料、装夹和工艺图。</p></div>`
 $('trace').innerHTML=checks.map(c=>`<div class="space"><span>${c.ok?'✓':'×'} ${c.id}　${c.label}</span><span>${c.info}</span></div>`).join('')
}
function compareAll(){
 let n=0,agreed=0,model=0,hard=0
 const lines=[]
 for(const c of options){
   const y=judge(c.sector,cell(c.device),c.values)
   const ok=y.raw===c.expected_failures
   const ai=y.yes===!c.expected_failures
   if(ok)n++
   if(ai)agreed++
   if(y.yes===c.ai.prediction&&Math.abs(c.ai.score-y.score)<.000051)model++
   if(c.expected_failures)hard++
   lines.push(`<button data-id="${c.id}" title="${c.manual_note}" aria-label="样例 ${c.id} ${c.manual_note}" class="${c.id===ref?.id?'on ':''}${ai?'':'flag'}">${c.id}${ok?'':'×'}</button>`)
 }
 $('cases').innerHTML=lines.join('')
 $('tally').textContent='规则命中 '+n+' / 28　'+hard+' 个反例'
 $('proofline').textContent='选择编号载入预设。下划线表示模型与人工预期不一致。初判命中 '+agreed+'/28，浏览器与离线模型一致 '+model+'/28。复跑使用原始参数。'
 return {n,hard,agreed,model}
}
$('case').innerHTML=options.map(c=>`<option value="${c.id}">${c.id}　${modelName(c.sector)} · ${c.device}　${c.manual_note}</option>`).join('')
$('case').onchange=e=>pick(e.target.value)
$('cell').onclick=e=>{if(e.target.dataset.cell){device=e.target.dataset.cell;verify()}}
$('cases').onclick=e=>{if(e.target.dataset.id){pick(e.target.dataset.id);$('trial').scrollIntoView()}}
$('fields').oninput=verify
$('reset').onclick=()=>pick(ref.id)
$('compare').onclick=()=>{device=rows(s,'machines').find(m=>m.id!==device).id;verify()}
$('reasons').onclick=e=>{if(e.target.dataset.swap){device=e.target.dataset.swap;verify()}}
$('runall').onclick=()=>{compareAll();$('runall').textContent='已复跑 ✓';setTimeout(()=>$('runall').textContent='复跑 28 例 ↻',1200)}
compareAll()
pick('07')
let idx=0,mat='gold'
function draw(){
 const a=glyphs[idx]
 $('gname').textContent='SWELL–1 / '+a.seed+'　'+a.count+' 瓣'
 Tile.scene($('art'),a,{material:mat,zoom:1.03})
 for(const b of document.querySelectorAll('button[data-m]'))b.setAttribute('aria-pressed',String(b.dataset.m===mat))
}
$('looks').onclick=e=>{if(e.target.dataset.m){mat=e.target.dataset.m;draw()}}
$('spin').onclick=()=>{idx=(idx+1)%4;draw()}
const sequence=[
 ['std','创意工作站','输入文字或参考图，用本地模型生成轮廓，切换材质和四个系列方案。'],
 ['repair','锁住尺寸','保持 72 毫米外廓，比对不同工位能否同时满足刀宽和底厚。'],
 ['lib','权利凭据','来源和使用范围都是必填。访问全球站点时，系统再次检查相应的展示许可。'],
 ['ret','质检返工','定制件 34.16 毫米，超出上限 0.01 毫米。先保留失败的检验记录，再复测。'],
 ['fin','分成对账','用户签收后按整数分分账。争议与退款在独立记录中对冲，余额可追溯。'],
 ['woodwork','行业切换','进入木作行业，问榫肩问题，看知识出处、工位余量与负责岗位。'],
 ['foreign','出海询盘','在英文站留下模拟需求，中文、英文、日文使用同一产品与授权来源。'],
 ['report','跟进与分析','从询盘、跟进到报价与成交意向。经营分析与制造账目分开。'],
 ['roles','双角色衍生','同一枚家徽出现在两位守望者胸前。角色转面、脚本、分镜和品类规范都有记录。']
]
function page(j){
 const [fn,label]=sequence[j]
 $('steps').innerHTML=sequence.map(([n,heading,note],i)=>`<button aria-pressed="${j===i}" class="${j===i?'active':''}" data-step="${i}"><span>0${i+1}</span><b>${heading}</b>${j===i?'<p>'+note+'</p>':''}</button>`).join('')
 $('frame').src=fn+'.jpg';$('frame').alt=label+' · 本机实测'
}
$('steps').onclick=e=>{let b=e.target.closest('button[data-step]');if(b){page(+b.dataset.step);if(innerWidth<741)$('open').scrollIntoView({block:'nearest'})}}
$('open').onclick=()=>{$('big').src=$('frame').src;$('big').alt=$('frame').alt;document.querySelector('dialog').showModal()}
$('close').onclick=()=>document.querySelector('dialog').close()
$('products').innerHTML=['jewel','wood','wear','health','carve','heritage'].map((k,i)=>`<figure><img loading="lazy" src="${k}.svg" alt=""><figcaption>${['珠宝吊饰','木作屏风','鞋服联名','健康收纳','雕刻摆件','工艺挂饰'][i]}<small>ST–0${i+1}</small></figcaption></figure>`).join('')
document.querySelectorAll('video').forEach(v=>v.addEventListener('play',()=>{for(const u of document.querySelectorAll('video'))if(v!==u)u.pause()}))
page(0)
draw()

document.querySelector('.scenejump').addEventListener('click',async e=>{
 const b=e.target.closest('[data-time]')
 if(!b)return
 const v=$('tour')
 v.scrollIntoView({block:'center'})
 v.currentTime=Number(b.dataset.time)
 try{await v.play()}catch(err){if(err.name!=='AbortError')v.focus()}
})
