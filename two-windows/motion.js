/* Two Windows · SI coordinates, continuous time, y up. */
((root)=>{
  'use strict';
  const G=9.8, stride=0.05;
  const bounds={u:[0,5,.1],v:[2,8,.1],a:[30,150,1],h:[0,2,.1]};
  const samples=[["A","车上竖抛","Up on board",3,4.9,90,0],["B","向后却向前","Back, yet ahead",3,4,120,0.8],["C","站台看竖直","Up at the station",2,4,120,0.8],["D","两边都向后","Back in both",0.8,6,135,1.6],["E","顺车抛出","With the train",1.5,6,45,0.8]].map(([id,zh,en,u,v,a,h])=>({id,zh,en,u,v,a,h}));
  const clean=x=>Math.abs(x)<1e-12?0:x;
  function system({u,v,a,h}){
    const pick={u,v,a,h};
    for(const k of Object.keys(bounds)){
      const [l,r]=bounds[k];
      if(!Number.isFinite(pick[k])||pick[k]<l||pick[k]>r)throw new RangeError(k);
    }
    const phi=a*Math.PI/180;
    const cx=clean(v*Math.cos(phi)), sx=clean(cx+u),vy=v*Math.sin(phi);
    const peak=vy/G,top=h+vy**2/(2*G);
    const end=(vy+Math.sqrt(vy**2+2*G*h))/G;
    return {...pick,cx,sx,vy,peak,top,end};
  }
  function at(m,time){
    if(!Number.isFinite(time))throw new RangeError('time');
    const t=Math.min(m.end,Math.max(0,time));
    const y=t===m.end?0:Math.max(0,m.h+t*(m.vy-.5*G*t));
    const rise=clean(m.vy-G*t);
    return {t,xc:t*m.cx,xs:t*m.sx,dx:t*m.u,y,rise};
  }
  function frames(m){
    const ts=[0,m.peak,m.end];
    for(let j=1;j*stride<m.end;j++)ts.push(j*stride);
    ts.sort((a,b)=>a-b);
    return ts.filter((t,j)=>!j||t-ts[j-1]>1e-10).map(t=>at(m,Math.abs(t-m.end)<1e-10?m.end:t));
  }
  function seek(m,t,sign){
    const rows=frames(m);
    const q=sign<0?rows.reverse().find(p=>p.t<t-1e-9):rows.find(p=>p.t>t+1e-9);
    return q?q.t:sign<0?0:m.end;
  }
  function csv(m){
    const rows=['event,t_s,x_station_m,x_car_m,y_m,car_shift_m,vx_station_m_s,vx_car_m_s,vy_m_s,u_m_s,v_m_s,angle_deg,h_m,g_m_s2'];
    for(const {t,xs,xc,y,dx,rise} of frames(m)){
      const tag=!t?'release':t===m.end?'land':Math.abs(t-m.peak)<1e-10?'apex':'sample';
      rows.push([tag,...[t,xs,xc,y,dx,m.sx,m.cx,rise,m.u,m.v,m.a,m.h,G].map(x=>clean(x).toFixed(8))].join(','));
    }
    return rows.join('\r\n')+'\r\n';
  }
  // Equal scale in both panes. Keep both the moving launch mark and the ball visible.
  function axis(m,w,h){
    const left=Math.min(0,m.cx*m.end,m.sx*m.end);
    const right=Math.max(0,m.u*m.end,m.sx*m.end,m.cx*m.end);
    const pad=Math.min(w*.132,59),base=h-62;
    const s=Math.min((w-pad*2)/Math.max(2.45,right-left),(base-27)/Math.max(.74,m.top));
    return {s,ox:(w-s*(right+left))*.5,base,w,h,left,right};
  }
  const api={G,bounds,samples,system,at,frames,seek,csv,axis};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.Twin=api;
})(typeof window==='object'?window:null);