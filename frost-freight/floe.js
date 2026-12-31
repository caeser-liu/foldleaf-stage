/* FROST FREIGHT · document-independent rules and minimum-push oracle. */
(function(root){
  'use strict';
  const keys='URDL';
  function read(level){
    if(!level||!Array.isArray(level.layout)||level.layout.length<3||level.layout.some(row=>typeof row!=='string'))throw new Error('bad layout');
    const w=level.layout[0].length,h=level.layout.length;
    const map=level.layout.join(''), chars='ABC';
    if(w<3||w>10||h>8||level.layout.some(row=>row.length!==w)||/[^.#~@ABCabc]/.test(map))throw new Error('bad board');
    if(level.layout.some((row,y)=>y===0||y===h-1?/[^#]/.test(row):row[0]!=='#'||row[w-1]!=='#'))throw new Error('open boundary');
    const tally=c=>map.split(c).length-1;
    if(tally('@')!==1||tally('A')!==1||tally('C')>tally('B')||[...chars].some(c=>tally(c)>1||tally(c)!==tally(c.toLowerCase())))throw new Error('unpaired cargo');
    const find=c=>map.indexOf(c);
    const squares=map.replace(/[ABCabc@]/g,'.');
    const boxes=Array.from(chars,find).filter(x=>x!==-1);
    const docks=Array.from('abc',find).filter(x=>x!==-1);
    const p=find('@');
    if(boxes.length===0||docks.length!==boxes.length||p===-1)throw new Error('missing cargo');
    return {w,h,map,squares,docks,off:[-w,1,w,-1],start:{p,b:boxes,face:'D',moves:0,pushes:0},par:level.par};
  }
  const free=(a,b,t)=>a.squares[t]!==undefined&&a.squares[t]!=='#'&&!b.includes(t);
  const solved=(a,s)=>s.b.every((x,i)=>x===a.docks[i]);
  function slide(a,b,x,d){
    let e=x+d;
    if(!free(a,b,e))return -1;
    while(a.squares[e]==='~'&&free(a,b,e+d))e+=d;
    return e;
  }
  function act(a,s,char){
    if(typeof char!=='string'||char.length!==1||solved(a,s))return null;
    const n=keys.indexOf(char);
    if(n<0)return null;
    const d=a.off[n],t=s.p+d,i=s.b.indexOf(t);
    if(a.squares[t]==='#')return null;
    let boxes=s.b,dist=0;
    if(i!==-1){
      let finish=slide(a,boxes,t,d);
      if(finish<0)return null;
      boxes=boxes.slice();boxes[i]=finish;
      dist=Math.abs((finish-t)/d);
    }
    return {p:t,b:boxes,face:char,moves:s.moves+1,pushes:s.pushes+(i>=0?1:0),pushed:i,distance:dist};
  }
  function region(a,p,b) {
    const seen=new Int16Array(a.squares.length);
    const cells=[p];seen[p]=-1;
    let anchor=p;
    for(let cur=0;cur<cells.length;cur++){
      const here=cells[cur];
      for(let j=0;j<4;j++){
        const t=here+a.off[j];
        if(seen[t]||!free(a,b,t))continue;
        seen[t]=j+1;cells.push(t);anchor=Math.min(anchor,t);
      }
    }
    return {anchor,seen};
  }
  function route(a,r,t){
    if(!r.seen[t])return null;
    const chars=[];
    while(r.seen[t]!==-1){
      const q=r.seen[t]-1;
      chars.push(keys[q]);t-=a.off[q];
    }
    return chars.reverse().join('');
  }
  const walk=(a,s,t)=>route(a,region(a,s.p,s.b),t);
  function fingerprint(b,p){
    let id=p;
    for(let k=0;k<b.length;k++)id=id*81+b[k];
    return id;
  }
  // Every possible stopping point on ice is retained for this *relaxed* bound.
  // A cell without a reverse path in this larger graph cannot be rescued.
  function reachBack(a,goal){
    const ok=new Set([goal]), q=[goal];
    for(let z=0;z<q.length;z++)for(const d of a.off){
      let x=q[z]-d;
      while(a.squares[x]!=='#'&&a.squares[x-d]!=='#'){
        if(!ok.has(x)){ok.add(x);q.push(x);}
        if(a.squares[x]!=='~')break;
        x-=d;
      }
    }
    return ok;
  }
  function* search(a,s){
    if(solved(a,s))return {word:'',pushes:0,visited:1};
    const bounds=a.docks.map(x=>reachBack(a,x));
    const todo=[{p:s.p,b:s.b,prev:-1,edge:''}];
    const seen=new Set([fingerprint(s.b,region(a,s.p,s.b).anchor)]);
    for(let j=0;j<todo.length;j++){
      if(j&&!(j%160))yield {visited:j};
      const cur=todo[j], r=region(a,cur.p,cur.b);
      for(let who=0;who<cur.b.length;who++){
        const x=cur.b[who];
        for(let dir=0;dir<4;dir++){
          const d=a.off[dir];
          if(!r.seen[x-d])continue;
          const y=slide(a,cur.b,x,d);
          if(y<0||!bounds[who].has(y))continue;
          const b=cur.b.slice();b[who]=y;
          const sig=fingerprint(b,region(a,x,b).anchor);
          if(seen.has(sig))continue;
          seen.add(sig);
          const link={p:x,b,prev:j,edge:route(a,r,x-d)+keys[dir]};
          if(solved(a,link)){
            const words=[link.edge];
            for(let k=j;todo[k].prev!==-1;k=todo[k].prev)words.push(todo[k].edge);
            return {word:words.reverse().join(''),pushes:words.length,visited:j+1};
          }
          todo.push(link);
        }
      }
    }
    return {word:null,pushes:null,visited:todo.length};
  }
  function solve(a,s){const g=search(a,s);let x;do{x=g.next()}while(!x.done);return x.value}
  function trace(a,word) {
    if(typeof word!=='string'||word.length>8192||/[^URDL]/.test(word))return null;
    const states=[a.start];
    for(const ch of word){
      const t=act(a,states[states.length-1],ch);
      if(!t)return null;
      states.push(t);
    }
    return states;
  }
  class Log{
    constructor(a){this.board=a;this.states=[a.start];this.at=0;this.word=''}
    get now(){return this.states[this.at]}
    get moves(){return this.word.slice(0,this.at)}
    move(key){
      if(this.at>=8192)return false;
      const s=act(this.board,this.now,key);if(!s)return false;
      this.states.length=this.at+1;this.states.push(s);
      this.word=this.moves+key;++this.at;return true;
    }
    undo(){if(this.at===0)return false;--this.at;return true}
    redo(){if(this.at===this.states.length-1)return false;++this.at;return true}
    jump(n){if(!Number.isInteger(n)||n<0||n>=this.states.length)return false;this.at=n;return true}
    restore(word,at){
      if(!Number.isInteger(at)||typeof word!=='string'||at<0||at>word.length)return false;
      const s=trace(this.board,word);if(!s)return false;
      this.word=word;this.states=s;this.at=at;return true;
    }
  }
  const api={read,keys,free,solved,act,slide,walk,solve,search,trace,Log,reachBack};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.Floe=api;
})(typeof window==='object'?window:null);
