/* Calendar-window recruiting exercise. The component owns only its own DOM. */
(()=>{
'use strict';
const M=window.FunnelData;
const formatCount=n=>n.toLocaleString('en-US');
const pct=(v,k=1)=>v===null?'—':(v*100).toFixed(k)+'%';
const md=date=>date.slice(5).replace('-','/');
const saveFile=(bytes,name)=>{
  const url=URL.createObjectURL(new Blob([bytes],{type:'text/csv;charset=utf-8'}));
  const anchor=document.createElement('a');anchor.href=url;anchor.download=name;anchor.click();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
};
const dd='<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 1v9M4.5 6.5 8 10l3.5-3.5M2 10v4h12v-4"/></svg>';
class CohortFunnel extends HTMLElement{
  connectedCallback(){
    if(this.active)return;
    this.active=true;this.en=false;this.opt=M.defaults();
    try{this.data=M.read(window.DAY14_SOURCE);}
    catch{this.textContent='输入文件有误，已停止计算。 Invalid fixture.';return;}
    this.addEventListener('change',e=>{
      const t=e.target;
      if(t.id==='channel'||t.id==='role'){this.opt[t.id]=t.value;this.draw(t.id);}
    });
    this.addEventListener('click',e=>{
      const btn=e.target.closest('button');
      if(!btn||btn.disabled)return;
      const id=btn.id,opt=this.opt;
      if(id==='lang')this.en=!this.en;
      else if(id==='reset')this.opt=M.defaults();
      else if(id==='showNow'){opt.window=0;this.draw('w0');return;}
      else if(id==='cohortAll')opt.cohort='all';
      else if(id==='csv'||id==='aggregate'){
        const name=['day14',opt.window?'d'+opt.window:'snapshot',opt.cohort,opt.role,opt.channel,id==='csv'?'visible':'flow'].join('-')+'.csv';
        saveFile(id==='csv'?M.detail(this.view):M.summary(this.view,opt),name);
        return;
      }
      else if(btn.dataset.window!==undefined)opt.window=Number(btn.dataset.window);
      else if(btn.dataset.step!==undefined)opt.step=Number(btn.dataset.step);
      else if(btn.dataset.date)opt.cohort=opt.cohort===btn.dataset.date?'all':btn.dataset.date;
      else return;
      this.draw(id);
    });
    this.draw();
  }
  draw(focus){
    const o=this.opt,en=this.en,t=(a,b)=>en?b:a,fmt=formatCount;
    const V=this.view=M.analyze(this.data,o);
    const {here:h,strip,same,late,omitted,total}=V,[n,,,,a]=h.count;
    const st=t(['收到申请','通过初筛','完成面试','发出录用','接受录用'],['Applied','Screened in','Interviewed','Offered','Accepted']);
    const role=t(['产品','工程','创意'],['Product','Engineering','Creative']);
    const ch=t(['招聘网站','校园渠道','内部推荐'],['Job board','Campus','Referral']);
    const label=t(['已推进','仍在等待','流程关闭','主动撤回'],['Advanced','Still open','Closed','Withdrew']);
    const cutoff=o.window?'D+'+o.window:t('截至 10/21','At Oct 21');
    const cohort=o.cohort==='all'?t('全部批次','All intakes'):md(o.cohort)+t(' 批次',' intake');
    const flow=h.steps[o.step],elapsed=flow.days===null?'—':flow.days+t(' 天',flow.days===1?' day':' days');
    const group=(id,title,list,labs)=>'<label for="'+id+'"><span>'+title+'</span><select id="'+id+'">'+['all',...list].map((v,i)=>'<option value="'+v+'" '+(v===o[id]?'selected':'')+'>'+(i?labs[i-1]:t('全部','All'))+'</option>').join('')+'</select></label>';
    const time=[7,14,21,0].map(w=>'<button id="w'+w+'" data-window="'+w+'" aria-pressed="'+(w===o.window)+'">'+(w?'D+'+w:t('截至日','As of'))+'</button>').join('');
    const notYet=strip.filter(b=>!b.cut&&b.all.count[0]&&(o.cohort==='all'||b.date===o.cohort));
    const offText=!total?t('该筛选没有申请。','No applications match these selections.'):!o.window?
      t('各批次均取 10/21 的进度，观察天数不同。','All intakes at Oct 21, with different ages.'):
      omitted?t(notYet.map(b=>md(b.date)+'（'+b.age+' 天）').join('、')+'未满 '+o.window+' 天，'+fmt(omitted)+' 份暂不计入。',
      notYet.map(b=>md(b.date)+' ('+b.age+'d)').join(', ')+' below '+o.window+' days. '+fmt(omitted)+' excluded.'):
      t('所选批次都已满 '+o.window+' 天。','All selected intakes have reached day '+o.window+'.');
    const pair=st[o.step]+' → '+st[o.step+1];
    const rows=st.map((name,i)=>{
      const curr=h.count[i], q=n?curr/n:0;
      const next=i===4?0:n?h.count[i+1]/n:0;
      const band='<span class="axis" aria-hidden="true"><span class="ink" style="width:'+100*q+'%"></span>'+
        (i<4?'<span class="join" style="clip-path:polygon('+(50-q*50)+'% 0,'+(50+q*50)+'% 0,'+(50+next*50)+'% 100%,'+(50-next*50)+'% 100%)"></span>':'')+'</span>';
      const text='<span class="stage">'+name+'</span>'+band+'<b id="count'+i+'">'+fmt(curr)+'</b><span class="adj">'+(i?pct(h.steps[i-1].rate):'—')+'</span><span class="arr" aria-hidden="true">'+(i?'›':'')+'</span>';
      return i?'<button class="stageRow" id="step'+(i-1)+'" data-step="'+(i-1)+'" aria-pressed="'+(o.step===i-1)+'" aria-label="'+st[i-1]+' → '+name+' · '+curr+' · '+pct(h.steps[i-1].rate)+'">'+text+'</button>':'<div class="stageRow first">'+text+'</div>';
    }).join('');
    const parts=['advanced','open','closed','withdrawn'].map((name,i)=>({name,i,count:flow[name],fraction:flow.base?flow[name]/flow.base:null}));
    const rule=parts.map(v=>'<i class="pat'+v.i+'" style="width:'+100*(v.fraction||0)+'%"></i>').join('');
    const legend=parts.map(v=>'<li><span><i class="pat'+v.i+'"></i>'+label[v.i]+'</span><b id="'+v.name+'">'+v.count+'</b><span class="share">'+pct(v.fraction)+'</span></li>').join('');
    const body=strip.map((b,i)=>{
      const eligible=b.cut!==null&&!!b.cut.count[0],k=eligible?b.cut.rate:0;
      const all=b.all.rate,active=o.cohort===b.date;
      const shown=b.cut?pct(b.cut.rate,2):t('未满期','Too early');
      const cap=b.cut?b.cut.count[4]:'—';
      const accessible=md(b.date)+' · '+b.age+t(' 天，',' days, ')+cutoff+' '+shown+' ('+cap+'/'+b.all.count[0]+') · 10/21 '+pct(all,2);
      const base=eligible?100*k:0,rest=100*all;
      return '<button id="batch'+i+'" class="batch '+(!b.cut?'early':'')+'" data-date="'+b.date+'" aria-pressed="'+active+'" aria-label="'+accessible+'">'+
        '<span class="when"><b>'+md(b.date)+'</b><small>'+b.age+t(' 天','d')+'</small></span>'+
        '<span class="batchPct">'+shown+'</span>'+
        '<span class="bar100" aria-hidden="true"><i style="width:'+base+'%"></i><i style="width:'+rest+'%"></i></span>'+
        '<span class="mini">'+(b.cut?cap+' / '+b.all.count[0]:b.all.count[0]+t(' 份',' apps'))+'</span>'+
        (o.window?'<span class="asof">10/21 · '+b.all.count[4]+' <strong>'+pct(all,2)+'</strong></span>':'')+'</button>';
    }).join('');
    const note=!n?t('切换至截至日，或选择已满期批次。','Choose As of or a mature intake.'):
      o.window?t('同批到 10/21 又有 '+late+' 份接受录用，累计 '+same.count[4]+' 份。',late+' more accepted in this group by Oct 21, '+same.count[4]+' in total.'):
      t('按申请计数，同一批次只在一个日期进入。','Counts are per application. Each intake starts on a single date.');
    const controls=group('role',t('岗位','Role'),M.roles,role)+group('channel',t('渠道','Source'),M.channels,ch);
    const eqn=flow.base?parts.map(v=>v.count).join(' + ')+' = '+flow.base:'—';
    const foot=t('申请日记为 D+0，按自然日计算，含截止当日。各阶段按曾到达计数，转化率以上一步为分母。未满期批次整批排除。等待表示截至所选日期尚未推进、关闭或撤回。耗时只统计已推进的申请，偶数个样本取中间两项的平均值。接受录用不代表入职。','Application date is D+0. Cutoffs include the specified calendar day. Stages count applications that reached each milestone. Step rates use the previous stage as the base. Entire immature intakes are excluded. Open means no advance or exit at cutoff. The median uses advanced applications only, averaging the two central gaps for even samples. Acceptance is distinct from joining.');
    document.documentElement.lang=en?'en':'zh-CN';
    document.title=t('第十四天 · 招聘漏斗','Day 14 · Recruiting funnel');
    const expanded=this.querySelector('details')?.open;
    this.innerHTML=`<header>
        <div class="brand"><img width="33" height="33" alt="" src="day.svg"><h1>${t('第十四天','Day 14')}</h1><span>${t('招聘漏斗','Recruiting funnel')}</span></div>
        <div class="right"><small>${t('模拟数据','Synthetic')} <span>· 2026/10/21</span></small><button class="text" id="lang">${t('EN','中文')}</button></div>
      </header>
      <main><div class="options"><div class="timing" role="group" aria-label="${t('观察窗口','Window')}"><span>${t('观察窗口','Window')}</span><div class="tabs">${time}</div></div>
      <div class="selectors">${controls}<button id="reset" class="text">${t('重置','Reset')}</button></div></div>
      <section class="headline" aria-live="polite">
        <div class="score"><small>${t('接受录用占全部纳入申请','Offer acceptances / eligible applications')}</small><div><strong id="rate">${pct(h.rate,2)}</strong><span id="ratio">${n?fmt(a)+' / '+fmt(n):t('暂无可比申请','No eligible apps')}</span></div></div>
        <div class="mainnote"><h2>${cohort} <em>·</em> ${cutoff}</h2><div id="scope">${offText}</div><div id="follow">${note}</div>${!n&&omitted?'<button class="text" id="showNow">'+t('查看截至 10/21 的进度','See Oct 21 progress')+' →</button>':''}</div>
      </section>
      <div class="analysis">
      <section class="chart">
         <div class="lineTitle"><h2>${t('阶段转化','Funnel')}</h2><small>${t('点选一行，查看该步去向','Select a row to inspect the step')}</small></div>
         <div class="stageRow key"><span>${t('阶段','Stage')}</span><span>${t('条宽 = 申请量','Width = volume')}</span><span>${t('到达','Count')}</span><span>${t('上步转化','Step rate')}</span><span></span></div>
         ${rows}
      </section>
      <section class="inspect" aria-live="polite">
        <div class="lineTitle"><h2 id="pair">${pair}</h2><small id="base">${flow.base}${t(' 份',' apps')}</small></div>
        <div class="stack" aria-hidden="true">${rule}</div>
        <ul>${legend}</ul>
        <div class="med"><span>${t('已推进申请的耗时中位数','Median time for advances')}</span><b id="median">${elapsed}</b></div>
        <div class="check">${t('核对','Check')} &nbsp; <span id="sum">${eqn}</span></div>
      </section>
      </div>
      <section class="cohorts">
        <div class="lineTitle"><h2>${t('按申请批次对照','Intake comparison')}</h2>
        <button id="cohortAll" class="text" aria-pressed="${o.cohort==='all'}">${t('全部批次','All intakes')}</button></div>
        <div class="explainer"><span>${t('点选批次筛选上方漏斗，再点取消。','Select an intake to filter, again to clear.')}</span>
          <span class="keys"><i></i>${cutoff}${o.window?'<i></i>'+t('灰底至 10/21 累计','Background to Oct 21 total'):''} &nbsp;·&nbsp; 0–100%</span></div>
        <div class="batches">${body}</div>
      </section>
      <footer><details ${expanded?'open':''}><summary>${t('统计口径与日期','Definitions and dates')}</summary><p>${foot}</p></details>
        <div class="downloads"><button id="aggregate" ${n?'':'disabled'}>${dd}${t('汇总 CSV','Flow CSV')}</button>
        <button id="csv" ${n?'':'disabled'}>${dd}${t('截止日明细 CSV','Snapshot CSV')}</button></div></footer></main>`;
    if(focus)this.querySelector('#'+focus)?.focus({preventScroll:true});
  }
}
customElements.define('cohort-funnel',CohortFunnel);
})();
