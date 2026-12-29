'use strict'
const $=s=>document.getElementById(s), all=q=>Array.from(document.querySelectorAll(q))
const trace=report.paths, tests=report.tests
let t=101, side="keep", idx=1, playing=0
const names=["Kite","Mara","Plover"], freight=["Grain","Flour","Bread"]
const words=["on standby","unload & return","crew rest","permit check","tide window","hold for stock","load & sail"]
const islands=["Rill","Mere","Haven"],goods=["grain","flour","bread"]
const day=t=>1+Math.floor(t/4), slot=t=>["Dawn","Noon","Dusk","Night"][t%4]
const line=t=>"Day "+day(t)+" · "+slot(t)
const net=v=>v>0?"+"+v:String(v)
const attr=(o,n,v)=>o.setAttribute(n,v)
const paths=names.map((q,i)=>$('lane'+i))
const setText=(id,txt)=>$(id).textContent=txt
const ns='http://www.w3.org/2000/svg'
const boats=names.map((n,i)=>{
 const g=document.createElementNS(ns,'g')
 g.innerHTML='<g id="symbol'+i+'"><use href="#mast"/></g><g transform="translate(0,'+(i===2?35:-36)+')"><rect x="-41" y="-15" width="82" height="25" stroke="#151515"/><text text-anchor="middle" class="ship" y="3">'+n+'</text></g>'
 $('ships').appendChild(g)
 return g
})
const panels=[["Mere","Grain waiting to be milled",1],["Haven","Flour in the bakery",2],["Rill","Bread left after breakfast",0]]
$('ports').innerHTML=panels.map(([n,d,i])=>'<div><div class="bodyline"><h3>'+n+'</h3><span class="mono" id="value'+i+'"></span></div><svg viewBox="0 0 380 94" class="mini" id="path'+i+'" role="img" aria-label="'+d+' for both choices"></svg><p>'+d+'. <span id="delta'+i+'"></span></p></div>').join('')
function plot(i,x,y){
 const svg=$('path'+i), vals=k=>trace[k].watch.map(r=>r.bins[i])
 const a=vals(side),b=vals(side==='keep'?'return':'keep'), top=Math.max(1,...a,...b)
 const X=j=>4+372*j/159, Y=z=>88-81*z/top, draw=data=>data.map((v,j)=>(j?'L':'M')+X(j).toFixed(1)+' '+Y(v).toFixed(1)).join(' ')
 svg.innerHTML='<path d="M0 88H380M0 48H380M0 7H380" stroke="#deded9"/><path d="'+draw(b)+'" fill="none" stroke="#797978" stroke-width="1.8" stroke-dasharray="5 3"/><path d="'+draw(a)+'" fill="none" stroke="#181818" stroke-width="1.8"/><path d="M'+X(t)+' 0V92" stroke="#212122"/><circle cx="'+X(t)+'" cy="'+Y(a[t])+'" r="4" fill="#121212" stroke="white"/>'
 setText('value'+i,x.bins[i]+' units')
 setText('delta'+i,a[t]===b[t]?'Both choices match.':net(a[t]-b[t])+' against the other route.')
}
function narrative(r){
 const bad=side==='keep'
 if(t<12)return ['The morning run','Each dawn, Rill takes seven loaves from its bin. Its farmers ship grain to Mere. The mill sends flour to Haven. Every boat brings one decision back to the table.']
 if(t<96)return [bad?'An unpaid advance':'A clean ledger',bad?'Mara takes the advance. The clerk records an obligation due in 21 days. Freight continues as usual.':'Mara returns the 18 coins. The clerk keeps a dated receipt. Neither route gets a new price until the hearing.']
 if(t<98)return ['A delayed ruling',bad?'The guild closes Mara’s berth. She is already at sea with 13 sacks. Her existing crossing stays valid.':'The guild grants Mara the priority rate. The 13 sacks already at sea are priced at the previous rate.']
 if(t<101)return ['A protected delivery','Mara receives the fee agreed before the hearing. Mara heads home. The ruling will affect her next loading decision at noon on day 26.']
 if(t<116)return [bad?'The locked berth':'Cleared to sail',bad?'Mara’s boat is empty. The licence check stops her before she can load. Switch to “Return the 18” to see the same watch without the ban.':'The receipt clears Mara to sail. Her next price includes the licence bonus. Try the other choice and inspect the same watch.']
 if(t<128)return ['The gate opens',bad?'Five days are up. Mara can load again, but the bakery still needs her delivery. The village lives on the bread left in its stores.':'Flour reached the bakery during the five days the other lane was closed. Compare both histories lower down.']
 if(t<159)return [bad?'The missing loaves':'Breakfast at Rill',bad?'The ban has expired. Empty bins still work downstream. A missed meal remains on the books even after fresh loaves arrive.':'The village has received every daily ration so far. Compare its stores and the cost of keeping the advance below.']
 return ['Forty days later',bad?'Mara kept the 18 but made less overall. A five-day ban cut off mill traffic. By the end, Rill had missed '+r.missed+' meals.':'The return cost 18 coins on day 4. It protected future flour runs and kept the village fed.']
}
function draw(){
 const here=trace[side].watch[t],other=trace[side==='keep'?'return':'keep'].watch[t]
 const [heading,story]=narrative(here)
 setText('step',heading)
 setText('story',story)
 setText('clock',line(t))
 setText('marker','Watch '+(t+1)+' of 160')
 setText('standing',here.debt?'Hearing · D25':here.reputation===-3?'Suspended':here.reputation===3?'Licensed':'Open')
 setText('cash',here.coins)
 setText('hunger',here.missed)
 setText('dc',net(here.coins-other.coins)+' vs other choice')
 setText('dh',net(here.missed-other.missed)+' vs other choice')
 setText('mass',here.total+' units accounted for. '+here.eaten+' have been eaten and '+(here.total-here.eaten)+' remain in boats, stores or bins.')
 $('scrub').value=t
 attr($('scrub'),'aria-valuetext',line(t))
 $('prev').disabled=t===0
 $('next').disabled=t===159
 attr($('pay'),'aria-pressed',side==='return')
 attr($('take'),'aria-pressed',side==='keep')
 attr($('rotor'),'transform','translate(0 -17) rotate('+(32+17*t)+')')
 attr($('wait'),'visibility',here.fleet[1][0]===3?'visible':'hidden')
 all('[data-j]').forEach(v=>v.classList.toggle('chosen',Number(v.dataset.j)===t))
 all('[data-i]').forEach(v=>attr(v,'aria-pressed',Number(v.dataset.i)===idx))
 here.fleet.forEach(([rule,load,a,b],i)=>{
    const p=Math.max(0,Math.min(1,(t-a)/Math.max(1,b-a)))
    const d=rule===6?p:rule===1?1-p:0
    const path=paths[i],pos=path.getPointAtLength(path.getTotalLength()*d)
    const g=boats[i]
    attr(g,'transform','translate('+pos.x+' '+pos.y+')')
    attr($('symbol'+i),'transform','scale('+((rule===1)!==(i===2)?-1:1)+' 1)')
    attr(g.querySelector('rect'),'fill',idx===i?'#161616':'#fbfbf7')
    g.querySelector('text').style.fill=idx===i?'#fff':'#1b1b1a'
    attr(path,'stroke-dasharray',idx===i?'none':'3 6')
    attr(path,'stroke',idx===i?'#141414':'#6b6b6a')
    attr(path,'stroke-width',idx===i?'2.6':'1.8')
 })
 $('ships').append(boats[idx])
 const [rule,q,a,b,price,what]=here.fleet[idx]
 setText('inside',names[idx].toUpperCase()+' / '+freight[idx].toUpperCase())
 setText('mid',q?q+' units aboard':rule===1?'Returning':rule===3?'Embargo':'At berth')
 setText('rule','Rule '+rule+' · '+words[rule])
 setText('action',what)
 setText('watch',(rule?'Decided '+line(a).toLowerCase()+'. ':'')+'Next check '+line(b).toLowerCase()+'.')
 $('stock').innerHTML=islands.map((n,i)=>'<tr><td>'+n+'</td><td>'+here.store[i]+' '+goods[i]+'</td><td>'+here.bins[i]+' '+goods[(i+2)%3]+'</td><td>'+here.offer[i]+'</td></tr>').join('')
 for(let i=0;i<3;i++)plot(i,here,other)
}
function stop(){clearInterval(playing);playing=0;setText('play','Play');attr($('play'),'aria-label','Play timeline')}
function move(x){stop();t=Math.min(159,Math.max(0,x));draw()}
$('play').onclick=()=>{
 if(playing){stop();return}
 if(t===159)t=0
 draw();setText('play','Stop');attr($('play'),'aria-label','Pause timeline')
 playing=setInterval(()=>{t++;draw();if(t>=159)stop()},445)
}
$('next').onclick=()=>move(t+1)
$('prev').onclick=()=>move(t-1)
$('scrub').oninput=e=>move(+e.target.value)
$('take').onclick=()=>{side='keep';move(t)}
$('pay').onclick=()=>{side='return';move(t)}
all('[data-j]').forEach(el=>el.onclick=()=>move(+el.dataset.j))
all('[data-i]').forEach(el=>el.onclick=()=>{idx=+el.dataset.i;draw()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
document.addEventListener('keydown',e=>{
 if(e.target.matches('input,button,a,summary')||e.altKey||e.ctrlKey||e.metaKey)return
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(t+(e.key==='ArrowRight'?1:-1))}
})
setText('headline',tests.checks.toLocaleString('en-US')+' checks passed')
setText('ids',tests.digest.map(x=>x.slice(0,12)).join('  /  '))
$('profile').innerHTML=tests.profiles.map(([a,b])=>'<tr><td>'+a.vessels.toLocaleString('en-US')+'</td><td>'+a.p95_us+' μs</td><td>'+b.p95_us+' μs</td><td>'+((1-b.touched/a.touched)*100).toFixed(1)+'%</td></tr>').join('')
setText('scope','Godot '+tests.engine.split('.')[0]+'.'+tests.engine.split('.')[1]+'.'+tests.engine.split('.')[2]+' on Linux, single process. Three runs of 128 watches after 24 warm-up watches per run. I/O, drawing and snapshot checks are outside the timer.')
setText('version',report.note)
draw()
