/* Square modes are the source of both the drawing and the measurement.
 * One tick is 1 / C.hz of model time. Coordinates are fractions of the side.
 * No frame counter enters the random sequence. No canvas or raster fallback.
 */
'use strict';
const C=JSON.parse(document.querySelector('#spec').textContent);
const PI=Math.PI, N=C.size;
const cap=(v,l,h)=>Math.min(h,Math.max(l,v));
const copy=a=>a.slice();
function modeAt(index,coef) {
  const preset=C.modes[index], m=preset.m*PI, n=preset.n*PI;
  const b=coef/100, w=1/(1+Math.abs(b));
  return {
    value(x,y) {return w*(Math.cos(m*x)*Math.cos(n*y)+b*Math.cos(n*x)*Math.cos(m*y))},
    /* Reuse the caller's output buffer. */
    gradient(x,y,d) {
      const mx=m*x,nx=n*x,my=m*y,ny=n*y;
      const a=Math.cos(mx),e=Math.cos(ny),c=Math.cos(nx),f=Math.cos(my);
      d[0]=w*(-m*Math.sin(mx)*e-b*n*Math.sin(nx)*f);
      d[1]=w*(-n*a*Math.sin(ny)-b*m*c*Math.sin(my));
      return w*(a*e+b*c*f);
    },index,coef
  };
}
function sequence(state) {
  let a=state.r;
  a^=a<<13; a^=a>>>17; a^=a<<5;
  state.r=a>>>0;
  return state.r/4294967296;
}
function sprinkle(index,coef,seed=C.seed) {
  const make=()=>new Float64Array(N);
  const s={index,coef,seed,r:seed,time:0,after:0,x:make(),y:make(),u:make(),v:make(),
    pigment:new Uint8Array(N),offset:make(),series:[],near:0,mean:0};
  for(let i=0;i<N;i++){
    s.x[i]=(.04+.92*sequence(s)+i%C.columns)/C.columns;
    s.y[i]=(.04+.92*sequence(s)+Math.floor(i/C.columns))/C.rows;
    const z=sequence(s);
    s.pigment[i]=i%32===(((i>>5)*13+(i>>7)*3)%32)?4:z<.19?0:z<.49?1:z<.84?2:3;
    s.offset[i]=(sequence(s)+sequence(s)+sequence(s)-1.5)*(.004+.013*(1-z)**4);
  }
  return s;
}
function cloneState(s) {
  return {...s,x:copy(s.x),y:copy(s.y),u:copy(s.u),v:copy(s.v),pigment:copy(s.pigment),
    offset:copy(s.offset),series:copy(s.series)};
}
function measure(s,field,track=true) {
  let sum=0,near=0;
  for(let i=0;i<N;i++){
    const a=Math.abs(field.value(s.x[i],s.y[i])); sum+=a;
    if(a<=C.threshold)near++;
  }
  s.near=near; s.mean=sum/N;
  if(track){s.series.push(near);if(s.series.length>216)s.series.shift()}
  return near;
}
const edge=.0022;
function tick(s,field) {
  const d=[0,0];
  for(let i=0;i<N;i++){
    let x=s.x[i],y=s.y[i];
    const f=field.gradient(x,y,d), g=d[0]*d[0]+d[1]*d[1];
    // Softened distance to the local tangent, followed by a capped spring.
    const shift=s.offset[i]*Math.sqrt(g);
    const scale=cap((shift-f)*.044/(g+1.8),-.0024,.0024);
    const wash=.00052+(s.pigment[i]===0?.00135:0)+.0031*Math.min(1,Math.abs(f)*5);
    let u=.746*s.u[i]+d[0]*scale+(sequence(s)-.5)*wash;
    let v=.746*s.v[i]+d[1]*scale+(sequence(s)-.5)*wash;
    const drag=Math.min(1,.016/Math.sqrt(u*u+v*v+1e-15));
    u*=drag;v*=drag;
    x+=u;y+=v;
    if(x<edge||x>1-edge){x=x<edge?2*edge-x:2-2*edge-x;u*=-.63}
    if(y<edge||y>1-edge){y=y<edge?2*edge-y:2-2*edge-y;v*=-.63}
    s.x[i]=x;s.y[i]=y;s.u[i]=u;s.v[i]=v;
  }
  s.time++; s.after++; measure(s,field);
}
function disturb(s,px,py,power=1) {
  for(let i=0;i<N;i++){
    const x=s.x[i]-px,y=s.y[i]-py,length=Math.sqrt(x*x+y*y);
    if(length>=.149)continue;
    const k=(1-length/.149)**2*power/(length+.004);
    s.x[i]=cap(s.x[i]+k*.069*(x-.37*y),edge,1-edge);
    s.y[i]=cap(s.y[i]+k*.069*(y+.37*x),edge,1-edge);
    s.u[i]+=k*.032*(x-.37*y);s.v[i]+=k*.032*(y+.37*x);
  }
  s.after=0;
}
/* Draw F=0 independently on a marching grid. A slight offset from exact zeros
   prevents corner double-counts. The centre sign resolves saddle cells. */
function contour(field,grid=C.fieldGrid) {
  const count=grid+1, table=new Float64Array(count*count);
  for(let y=0;y<=grid;y++)for(let x=0;x<=grid;x++)
    table[y*count+x]=field.value(x/grid,y/grid)+1e-10;
  const pos=(x,y)=>[(1000*x/grid).toFixed(2),(1000*y/grid).toFixed(2)].join(',');
  let result='';
  for(let y=0;y<grid;y++)for(let x=0;x<grid;x++){
    let i=y*count+x, a=table[i],b=table[i+1],c=table[i+1+count],d=table[i+count];
    const q=[];
    if(a*b<0)q.push(pos(x+a/(a-b),y));
    if(b*c<0)q.push(pos(x+1,y+b/(b-c)));
    if(c*d<0)q.push(pos(x+d/(d-c),y+1));
    if(d*a<0)q.push(pos(x,y+a/(a-d)));
    if(q.length===4) {
      if(field.value((x+.5)/grid,(y+.5)/grid)*a<0)q.push(q.shift());
      result+='M'+q[2]+'L'+q[3];
    }
    if(q.length>=2)result+='M'+q[0]+'L'+q[1];
  }
  return result;
}
