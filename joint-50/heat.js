/* Joint No. 50 / SI throughout the solver. Input contact resistance r is expressed in
   millionths of one square metre kelvin per watt. Every face transfers one and
   the same power out of one control volume and into the next. */
(function (global) {
'use strict';
const size=100, delta=.001, area=.0004, cv=2500000, initial=50, duration=300, dt=.025;
const mid=size/2,steps=Math.round(1/dt);
const cases=[
 {code:'A',left:90,right:10,ka:50,kb:200,r:750},
 {code:'B',left:90,right:10,ka:50,kb:200,r:0},
 {code:'C',left:90,right:10,ka:200,kb:50,r:750},
 {code:'D',left:10,right:90,ka:50,kb:200,r:750},
 {code:'E',left:50,right:50,ka:50,kb:200,r:750},
 {code:'F',left:100,right:0,ka:50,kb:50,r:0}
];
const levels=[25,50,100,200];
const C=area*cv*delta;
function check(c){
 const {left,right,ka,kb,r}=c;
 if(![left,right].every(x=>Number.isInteger(x)&&x>=0&&x<=100)
   || ![ka,kb].every(x=>levels.includes(x)) || !Number.isInteger(r)||r%25!==0||r<0||r>2000)throw new RangeError('Specimen outside parameter grid');
 return {left,right,ka,kb,r};
}
function equilibrium(c){
 const {left:L,right:R,ka:a,kb:b,r}=check(c);
 const flux=(L-R)/(.05/a+r*1e-6+.05/b);
 const ta=L-flux*.05/a,tb=R+flux*.05/b;
 const cells=Array.from({length:size},(_,i)=>i<mid?L-flux*(i+.5)*delta/a:R+flux*(size-i-.5)*delta/b);
 return {t:null,cells,ta,tb,flow:flux*area,jump:ta-tb,inlet:flux*area,outlet:flux*area,
    net:null,heat:cells.reduce((e,u)=>e+C*(u-initial),0),balance:null,received:null,released:null};
}
function solve(parameters,seconds=duration){
 const c=check(parameters);
 if(!Number.isInteger(seconds)||seconds<0||seconds>duration)throw new RangeError('Invalid duration');
 const {left:L,right:R,ka:a,kb:b,r}=c;
 const vec=()=>new Float64Array(size);
 const g=new Float64Array(size+1),l=vec(),u=vec(),w=vec(),rhs=vec(),T=vec().fill(initial);
 for(let i=0;i<=size;i++){
  let resistance=i===0?delta/(2*a):i===size?delta/(2*b):
      i===mid?delta/(2*a)+r*1e-6+delta/(2*b):delta/(i<mid?a:b);
  g[i]=area/resistance;
 }
 // Factor the tridiagonal backward-Euler system once. Boundary temperatures
 // are prescribed on the outside surfaces, one half cell from the centres.
 const mass=C/dt;
 for(let i=0;i<size;i++){
  l[i]=i?g[i]:0;
  w[i]=1/(mass+g[i]+g[i+1]-(i?l[i]*u[i-1]:0));
  u[i]=(i===size-1?0:g[i+1]*w[i]);
 }
 let received=0,released=0;
 function read(t){
  const flow=(T[mid-1]-T[mid])*g[mid],
   ta=T[mid-1]-flow*delta/(2*area*a),tb=T[mid]+flow*delta/(2*area*b),
   heat=T.reduce((e,v)=>e+C*(v-initial),0);
  return {t,cells:Array.from(T),ta,tb,flow,jump:ta-tb,inlet:(L-T[0])*g[0],outlet:(T[size-1]-R)*g[size],
     heat,received,released,net:received-released,balance:received-released-heat};
 }
 const timeline=[read(0)];
 for(let step=1;step<=seconds*steps;step++){
  rhs[0]=(mass*T[0]+g[0]*L)*w[0];
  for(let i=1;i<size;i++)rhs[i]=(mass*T[i]+l[i]*rhs[i-1]+(i===size-1?g[size]*R:0))*w[i];
  T[size-1]=rhs[size-1];
  for(let i=size-2;i>=0;i--)T[i]=rhs[i]+u[i]*T[i+1];
  received+=(L-T[0])*g[0]*dt;
  released+=(T[size-1]-R)*g[size]*dt;
  if(step%steps===0)timeline.push(read(step/steps));
 }
 return {c,timeline,infinity:equilibrium(c)};
}
function profile(c,s){
 return [[0,c.left,'A'],...s.cells.slice(0,mid).map((v,i)=>[i+.5,v,'A']),[50,s.ta,'A'],
  [50,s.tb,'B'],...s.cells.slice(mid).map((v,i)=>[50.5+i,v,'B']),[100,c.right,'B']];
}
function probe(c,s,x,side='A'){
 if(!Number.isFinite(x)||x<0||x>100||!['A','B'].includes(side))throw new RangeError('Probe outside specimen');
 if(x===50)return side==='A'?s.ta:s.tb;
 const p=profile(c,s);
 for(let j=1;j<p.length;j++){
  const [a,u]=p[j-1],[b,v]=p[j];
  if(b>=x&&b!==a)return u+(v-u)*(x-a)/(b-a);
 }
 return c.right;
}
function output(run,state,x,side,mode){
 const {left,right,ka,kb,r}=run.c;
 const prefix=['left_C','right_C','k_A_W_mK','k_B_W_mK','R_micro_m2K_W'];
 const base=[left,right,ka,kb,r];
 const value=v=>v===null?'':Math.abs(v)<5e-10?'0.000000000':v.toFixed(9);
 let body;
 if(mode==='profile'){
  body=[[...prefix,'time_s','position_mm','region','temperature_C'],
    ...profile(run.c,state).map(([p,t,region])=>[...base,state.t??'steady',p,region,value(t)])];
 }else{
  body=[[...prefix,'time_s','joint_A_C','joint_B_C','jump_K','joint_W','left_in_W','right_out_W','storage_J','net_in_J','residual_J','probe_mm','probe_region','probe_C'],
    ...run.timeline.map(s=>[...base,s.t,...[s.ta,s.tb,s.jump,s.flow,s.inlet,s.outlet,s.heat,s.net,s.balance].map(value),
      x,x===50?side:(x<50?'A':'B'),value(probe(run.c,s,x,side))])];
 }
 return body.map(row=>row.join(',')).join('\r\n')+'\r\n';
}
const api={solve,cases,check,levels,probe,output,profile,equilibrium,size,area,delta,cv,dt,duration,initial};
if(typeof module==='object'&&module.exports)module.exports=api;else global.JointLab=api;
})(globalThis);
