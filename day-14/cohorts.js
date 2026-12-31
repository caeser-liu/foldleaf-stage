/* Day 14 / calendar-day model. All event dates are closed on both ends. */
(function(root){
'use strict';
const roles=['product','engineering','studio'], channels=['portal','campus','referral'];
const columns='application,intake,role,channel,screened,interview,offered,accepted,exit_reason,exited';
const day=text=>{
  if(!/^\d{4}-\d{2}-\d{2}$/.test(text))throw Error('Bad ISO date');
  const utc=Date.parse(text+'T00:00:00Z');
  if(!Number.isFinite(utc)||new Date(utc).toISOString().slice(0,10)!==text)throw Error('Invalid day');
  return utc/86400000;
};
const iso=n=>new Date(n*86400000).toISOString().slice(0,10);
const end=day('2026-10-21');
function read(csv){
  const rows=csv.trimEnd().split(/\r?\n/);
  if(rows.shift()!==columns)throw Error('Wrong columns');
  const seen=new Set();
  return rows.map((line,i)=>{
    const fail=()=>{throw Error('Invalid record at line '+(i+2))};
    const v=line.split(','),[id,date,role,channel]=v;
    if(v.length!==10||!/^A\d{4}$/.test(id)||seen.has(id)||!roles.includes(role)||!channels.includes(channel))fail();
    seen.add(id);
    const start=day(date),events=[start,...v.slice(4,8).map(s=>s?day(s):Infinity)];
    const reason=v[8],exit=v[9]?day(v[9]):Infinity;
    const last=events.filter(Number.isFinite).at(-1);
    if(events.some((d,j)=>d!==Infinity&&(d>end||(j>0&&d<=events[j-1]))))fail();
    if(reason?!['closed','withdrawn'].includes(reason)||exit>end||exit<=last||events[4]<=end:exit!==Infinity)fail();
    return {id,date,start,events,role,channel,reason,exit};
  });
}
const median=values=>{
  if(!values.length)return null;
  const a=values.slice().sort((x,y)=>x-y),m=a.length>>1;
  return a.length%2?a[m]:(a[m-1]+a[m])/2;
};
const frac=(n,d)=>d?n/d:null;
const snap=(r,w)=>{
  const until=w?r.start+w:end;
  if(until>end)return null;
  const reached=r.events.findLastIndex(d=>d<=until);
  return {r,until,reached,outcome:reached===4?'accepted':r.exit<=until?r.reason:'open'};
};
function summarize(rows){
  const count=[0,0,0,0,0], wait=Array.from({length:4},()=>[]),
    steps=wait.map(()=>({advanced:0,open:0,closed:0,withdrawn:0}));
  for(const {r,reached,outcome} of rows){
    count[0]++;
    for(let j=0;j<reached;j++){
      count[j+1]++;steps[j].advanced++;
      wait[j].push(r.events[j+1]-r.events[j]);
    }
    if(reached<4)steps[reached][outcome]++;
  }
  steps.forEach((s,j)=>{
    s.base=count[j];s.rate=frac(s.advanced,s.base);s.days=median(wait[j]);
    if(s.advanced+s.open+s.closed+s.withdrawn!==s.base)throw Error('Unbalanced flow');
  });
  return {count,steps,rate:frac(count[4],count[0])};
}
const defaults=()=>({role:'all',channel:'all',cohort:'all',window:14,step:2});
function analyze(data,opt=defaults()){
  if(![0,7,14,21].includes(opt.window)||![0,1,2,3].includes(opt.step))throw Error('Bad lens');
  const filtered=data.filter(r=>(opt.role==='all'||r.role===opt.role)&&(opt.channel==='all'||r.channel===opt.channel));
  const dates=[...new Set(data.map(r=>r.date))].sort();
  const strip=dates.map(date=>{
    const group=filtered.filter(r=>r.date===date),age=end-day(date);
    const all=summarize(group.map(r=>snap(r,0)));
    const cut=age<opt.window?null:summarize(group.map(r=>snap(r,opt.window)));
    return {date,age,all,cut};
  });
  const scoped=filtered.filter(r=>opt.cohort==='all'||opt.cohort===r.date);
  const rows=scoped.map(r=>snap(r,opt.window)).filter(Boolean);
  const here=summarize(rows),same=summarize(rows.map(x=>snap(x.r,0)));
  const omitted=scoped.length-rows.length;
  const late=same.count[4]-here.count[4];
  return {strip,rows,here,same,omitted,late,total:scoped.length};
}
const formatCSV=lines=>'\ufeff'+lines.map(v=>v.join(',')).join('\r\n')+'\r\n';
const stepKeys=['intake','screened','interview','offered','accepted'];
function detail(view){
  return formatCSV([['application','role','channel','intake','cutoff','screened','interview','offered','accepted','stage','status','exit_date'],
    ...view.rows.map(({r,until,reached,outcome})=>[r.id,r.role,r.channel,r.date,iso(until),
      ...r.events.slice(1).map(d=>d<=until?iso(d):''),stepKeys[reached],outcome,r.exit<=until?iso(r.exit):''])]);
}
function summary(view,opt){
  const dims=[opt.role,opt.channel,opt.cohort,opt.window||'snapshot',iso(end),view.omitted];
  return formatCSV([['role','channel','intake','window','snapshot','excluded','from','to','base','advanced','open','closed','withdrawn','transition_pct','median_days','total_intake','accepted','same_group_accepted_at_snapshot'],
    ...view.here.steps.map((s,i)=>[...dims,stepKeys[i],stepKeys[i+1],s.base,s.advanced,s.open,s.closed,s.withdrawn,
     s.rate===null?'':(100*s.rate).toFixed(4),s.days??'',view.here.count[0],view.here.count[4],view.same.count[4]])]);
}
const api={roles,channels,day,iso,end,read,summarize,analyze,defaults,detail,summary};
if(typeof module==='object'&&module.exports)module.exports=api;else root.FunnelData=api;
})(globalThis);
