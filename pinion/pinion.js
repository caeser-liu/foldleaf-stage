/* PINION. Fixed-width proof contracts. No DOM, timers or network. */
(function(root) {
  'use strict';
  const caps = Object.freeze([64000,160000,272000,320000]);
  const total = caps[3], stallAfter = 1200, failAfter = 3800;
  const active = ['waiting','receiving','stalled','checking'];
  function portions(bytes) {
    return caps.map((end,i)=>{
      const start = caps[i-1] || 0;
      return Math.min(1,Math.max(0,(bytes-start)/(end-start)));
    });
  }
  class Receiver {
    constructor() {
      this.id = 0;
      this.reset();
    }
    reset() {
      ++this.id;
      this.status = 'waiting';
      this.halted = false;
      this.identified = false;
      this.ranges = [];
      this.idle = this.elapsed = 0;
      this.reason = '';
      this.retries = 0;
      return this.id;
    }
    get head() { return this.ranges[0]?.[0]===0 ? this.ranges[0][1] : 0; }
    get stored() { return this.ranges.reduce((s,v)=>s+v[1]-v[0],0); }
    get live() { return active.includes(this.status) && !this.halted; }
    accept(id) { return id===this.id && this.live; }
    open(id,limit) {
      if(!this.accept(id)||this.identified||limit!==total) return false;
      this.identified=true;
      this.status='receiving';
      this.idle=0;
      return true;
    }
    // Packet ranges are half-open. We draw only the longest complete prefix.
    chunk(id,lo,hi) {
      if(!this.accept(id)||!this.identified||this.status==='checking') return false;
      if(!Number.isSafeInteger(lo)||!Number.isSafeInteger(hi)||lo<0||hi>total||hi<=lo) return false;
      const prior=this.stored, sorted=this.ranges.concat([[lo,hi]]).sort((a,b)=>a[0]-b[0]);
      const out=[];
      for (const [a,b] of sorted) {
        let last=out[out.length-1];
        if(!last||last[1]<a) out.push([a,b]);
        else last[1]=Math.max(last[1],b);
      }
      this.ranges=out;
      if(this.stored===prior) return false;
      this.status=this.head===total?'checking':'receiving';
      this.idle=0;
      return true;
    }
    tick(dt) {
      if(!this.live||!Number.isFinite(dt)||dt<0) return false;
      this.elapsed+=dt;
      this.idle+=dt;
      if(this.idle>=failAfter) return this.fail(this.id,'silence');
      if(this.idle>=stallAfter&&this.status!=='checking') this.status='stalled';
      return true;
    }
    pause() {
      if(!active.includes(this.status)) return false;
      this.halted=!this.halted;
      return true;
    }
    cancel() {
      if(!active.includes(this.status)&&this.status!=='failed') return false;
      ++this.id;
      this.halted=false;
      this.status='cancelled';
      this.reason='';
      return true;
    }
    fail(id,why) {
      if(!this.accept(id)) return false;
      this.status='failed';
      this.reason=['silence','register','line'].includes(why)?why:'line';
      return true;
    }
    retry() {
      if(this.status!=='failed') return false;
      ++this.id;
      ++this.retries;
      this.reason='';
      this.idle=0;
      this.status=!this.identified?'waiting':this.head===total?'checking':'receiving';
      return this.id;
    }
    seal(id,ok) {
      if(!this.accept(id)||this.head!==total||this.status!=='checking'||typeof ok!=='boolean') return false;
      if(!ok) return this.fail(id,'register');
      this.status='ready';
      return true;
    }
    view() {
      const filled=portions(this.head);
      return {id:this.id,state:this.halted?'paused':this.status,reason:this.reason,
        known:this.identified,ink:filled,head:this.head,stored:this.stored,total,
        plate:Math.min(filled.filter(x=>x===1).length,3),
        elapsed:this.elapsed,retries:this.retries,
        percent:!this.identified?null:this.status==='ready'?100:Math.min(99,Math.floor(100*this.head/total))};
    }
  }
  // Local source. Events are deterministic fixture callbacks, not a network speed test.
  const profiles = Object.freeze(['direct','gap','cut','register']);
  function script(name) {
    if(!profiles.includes(name)) throw RangeError('unknown fixture');
    const q=[[600,'open',total]];
    let time=600, head=0;
    function pass(end,ms,n) {
      let a=head;
      for(let j=1;j<=n;j++){
        let b=head+Math.floor((end-head)*j/n);
        q.push([time+Math.round(ms*j/n),'chunk',a,b]);
        a=b;
      }
      head=end;time+=ms;
    }
    pass(64000,1800,60);
    pass(112000,1200,40);
    if(name==='gap') {
      q.push([time+250,'chunk',132000,160000],[time+355,'chunk',132000,154000]);
      time+=2450;
      q.push([time,'chunk',109000,132000]);head=160000;
    } else pass(160000,1200,40);
    pass(196000,900,30);
    if(name==='cut'){q.push([time+120,'fail','line']);return q;}
    pass(272000,1900,64);
    pass(total,1720,58);
    q.push([time+780,'seal',name!=='register']);
    return q;
  }
  class Replay {
    constructor(mode='direct'){this.core=new Receiver();this.start(mode);}
    start(mode=this.mode) {
      this.events=script(mode);
      this.mode=mode;
      this.cursor=0;
      this.pos=0;
      this.id=this.core.reset();
      return this.id;
    }
    retry(){
      const r=this.core, old=this.id, next=r.retry();
      if(!next) return false;
      this.id=next;
      this.cursor=this.pos=0;
      const a=r.head;
      this.events=[[50,'stale',old]];
      if(!r.identified)this.events.push([180,'open',total]);
      let n=Math.ceil((total-a)/1200);
      for(let k=0;k<n;k++)this.events.push([225+30*k,'chunk',a+1200*k,Math.min(total,a+1200*(k+1))]);
      this.events.push([n*30+825,'seal',true]);
      return next;
    }
    advance(dt) {
      const c=this.core;
      if(!c.live||!Number.isFinite(dt)||dt<0)return c.view();
      let target=this.pos+dt;
      while(this.cursor<this.events.length&&this.events[this.cursor][0]<=target&&c.live){
        const [at,kind,a,b]=this.events[this.cursor++];
        c.tick(at-this.pos);this.pos=at;
        if(kind==='stale')c.chunk(a,0,total);
        else if(kind==='open')c.open(this.id,a);
        else if(kind==='chunk')c.chunk(this.id,a,b);
        else if(kind==='fail')c.fail(this.id,a);
        else if(kind==='seal')c.seal(this.id,a);
      }
      if(c.live){c.tick(target-this.pos);this.pos=target;}
      return c.view();
    }
  }
  const api=Object.freeze({Receiver,Replay,script,caps,total,stallAfter,failAfter,profiles,portions});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.Pinion=api;
})(typeof window==='object'?window:null);
