/* Tideworks studio. The same vector paths drive the sheet, masks and shaded proof. */
'use strict';
const Tile=(()=>{
  const canvas=(w,h=w)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
  const $ctx=c=>c.getContext('2d',{willReadFrequently:true})
  const palette=['#fafafa','#eaeaea','#555555','#202020','#b6b6b6']
  const path=(e)=>{
    const p=new Path2D()
    e.p.forEach(([x,y],i)=>i?p.lineTo(x,-y):p.moveTo(x,-y))
    if(e.closed)p.closePath()
    return p
  }
  function proof(g,art,depth=false,mono=false,targets=null,paint='normal'){
    const colors=depth?['#585858','#727272','#b9b9b9','#efefef','#989898']:mono?palette:art.colors
    g.lineCap='round';g.lineJoin='round'
    for(const e of art.parts){
      const p=path(e)
      if(targets){
        if(!targets.has(e.role))continue
        if(e.fill!=null&&e.role!=='base'){
          g.fillStyle='rgba(0,0,0,.13)';g.fill(p)
        }
        g.strokeStyle='#fff';g.lineWidth=Math.max(.021,e.w+.012);g.stroke(p)
        g.strokeStyle='#090909';g.lineWidth=Math.max(.012,e.w*.9);g.setLineDash([.026,.014]);g.stroke(p);g.setLineDash([])
        continue
      }
      if(e.fill!=null){
        g.fillStyle=paint==='etch'?e.role==='base'?'#c99b67':'#a37048':colors[e.fill]
        g.fill(p)
      }
      if(e.ink!=null){
        g.lineWidth=e.w
        g.strokeStyle=paint==='etch'?e.ink===2?'#6b3821':'#edcd8e':colors[e.ink]
        g.stroke(p)
      }
    }
  }
  function drawThumb(c,art,mono=false){
    const g=c.getContext('2d'),s=c.width
    g.clearRect(0,0,s,c.height)
    g.save();g.translate(s/2,c.height/2);g.scale(.47*s,.47*s)
    proof(g,art,false,mono);g.restore()
  }
  const noise=(i,j)=>{
    let n=(Math.imul(i,2246822519)^Math.imul(j,3266489917))>>>0
    n=Math.imul(n^(n>>>16),2246822519)
    return ((n^(n>>>13))>>>0)/4294967295-.5
  }
  const cache=new Map()
  function relief(art,material,s){
    const key=JSON.stringify([art.prompt,art.seed,art.shape,art.style,art.colors,art.latent,art.count,art.parts[2].p[10],material,s])
    if(cache.has(key))return cache.get(key)
    const raw=canvas(s),height=canvas(s),out=canvas(s),wood=material==='wood',cloth=material==='cloth'
    for(const c of [raw,height]){
      const g=$ctx(c)
      g.translate(s/2,s/2);g.scale(.478*s,.478*s)
      proof(g,art,c===height,false,null,wood&&c===raw?'etch':'normal')
    }
    const hc=canvas(s);const hctx=$ctx(hc)
    hctx.fillStyle='#111';hctx.fillRect(0,0,s,s);hctx.filter='blur('+Math.max(1.05,s/540)+'px)';hctx.drawImage(height,0,0)
    const data=$ctx(raw).getImageData(0,0,s,s)
    const pixels=data.data,heights=hctx.getImageData(0,0,s,s).data
    const field=$ctx(height).getImageData(0,0,s,s).data
    const pi=Math.PI,coeff=s/970,step=Math.max(1,Math.round(s/580))
    const warm=[1,.905,.759]
    for(let y=step;y<s-step;y++)for(let x=step;x<s-step;x++){
      const i=(y*s+x)*4
      if(pixels[i+3]===0)continue
      const a=x/s-.5,b=y/s-.5
      const m=field[i]>183,polish=m&&!wood&&!cloth
      const n=noise(x,y)
      const dx=heights[i+step*4]-heights[i-step*4],dy=heights[i+4*s*step]-heights[i-4*s*step]
      const scale=wood?.013:cloth?.0018:.017
      const nx=-dx*scale+n*.02+a*.24,ny=-dy*scale+n*.036+b*.24
      const z=1/Math.sqrt(nx*nx+ny*ny+1)
      const d=Math.max(0,(.65-.35*nx-.67*ny)*z)
      const fx=2*nx*z*z+a*.21,fy=2*ny*z*z+b*.25
      const rz=2*z*z-1
      const p=fx*.913+fy*.451
      const rim=Math.pow(1-Math.abs(rz),2)
      const soft=Math.exp(-42*(p+.33)*(p+.33))*(.66+.34*Math.cos(fy*3))
      const strip=Math.exp(-410*(p-.107)*(p-.107))
      const strip2=Math.exp(-75*(p+.74)*(p+.74))
      const dark=Math.exp(-157*(p+.028)*(p+.028))
      const ao=Math.max(-.42,Math.min(.15,(field[i]-heights[i])*.004))
      if(wood){
        const sap=y+Math.cos(a*10-b*3)*5+7*Math.sin(a*3)+3*Math.sin(b*26+a)
        const grain=Math.sin(sap*.6)+.71*Math.sin(sap*1.7)+noise(x>>4,y)*2.2+n*1.26
        for(let c=0;c<3;c++)pixels[i+c]=(pixels[i+c]+grain*6.2)*(.71+.39*d+ao-.16*b)+warm[c]*strip2*28
      }else if(cloth){
        const thread=(Math.sin(x*2.5)+Math.cos(y*2.64))*(.63+.25*Math.sin((x-y)*.54))*15
        for(let c=0;c<3;c++)pixels[i+c]=(pixels[i+c]+thread+n*24)*(.98+.113*Math.sin(a*12+1.8*b)+ao)
      }else{
        const shine=polish?(.46+.51*d+.52*soft+.39*strip+.46*strip2-.31*dark+.55*rim+ao):
              (.59+.633*d+ao+.128*soft-.16*b)
        const spec=polish?(38*strip+66*soft+75*strip2+51*rim):
              (9*soft+10*strip+12*strip2+18*rim+12*Math.exp(-8*((a+.101)**2+(b+.25)**2)))
        for(let c=0;c<3;c++)pixels[i+c]=pixels[i+c]*shine+(spec+n*(polish?10:6))*(polish?warm[c]:1)
      }
    }
    $ctx(out).putImageData(data,0,0)
    if(cache.size>=8)cache.delete(cache.keys().next().value)
    cache.set(key,out)
    return out
  }
  function ring(g,x,y,r,w){
    g.save()
    const metal=g.createLinearGradient(x-r,y-r,x+r,y+r)
    for(const [p,c]of [[0,'#5a361b'],[.16,'#f9d899'],[.23,'#fff2c7'],[.30,'#ba7236'],[.55,'#946032'],[.65,'#e4b466'],[.79,'#ffe6a6'],[1,'#7b431a']])metal.addColorStop(p,c)
    g.lineWidth=w;g.beginPath();g.arc(x,y,r,0,Math.PI*2)
    g.strokeStyle='#764525';g.stroke()
    g.translate(0,-.004);g.strokeStyle=metal;g.lineWidth=w*.91;g.stroke()
    g.beginPath();g.arc(x,y-.002,r-w*.13,.25,Math.PI*1.18);g.lineWidth=w*.10;g.strokeStyle='#ffedbb';g.stroke()
    g.restore()
  }
  function scene(c,art,options={}){
    const {material='gold',zoom=1,marks=[],tilt=0,grid=false}=options
    const g=c.getContext('2d'),w=c.width,h=c.height,n=Math.min(w,h)
    g.clearRect(0,0,w,h)
    const flat=material==='plan',hanging=material==='gold'
    const R=n*(hanging?.329:.363)*zoom
    g.save();g.translate(w*.5,h*(hanging?.546:.5))
    if(grid||flat){
      g.save();g.strokeStyle='#12121213';g.lineWidth=1
      for(let k=-12;k<=12;k++){
        const p=k*R/5
        g.beginPath();g.moveTo(-w,p);g.lineTo(w,p);g.stroke()
        g.beginPath();g.moveTo(p,-h);g.lineTo(p,h);g.stroke()
      }
      g.restore()
    }
    g.save()
    g.scale(R,R)
    g.rotate(tilt)
    const high=Math.max(...art.parts[0].p.map(p=>p[1]))/.956
    const q=2/.956
    if(hanging){
      g.save()
      g.shadowColor='#33190932';g.shadowOffsetY=n*.014;g.shadowBlur=n*.012
      ring(g,0,-high-.112,.16,.039)
      g.restore()
    }
    if(flat){proof(g,art,false,true)}else{
      const s=Math.min(1060,Math.max(480,Math.round(R*q)))
      const texture=relief(art,material,s)
      g.save()
      g.shadowColor='#150e0631';g.shadowOffsetY=n*.036;g.shadowOffsetX=n*.022;g.shadowBlur=n*.038
      g.drawImage(texture,-q/2,-q/2,q,q)
      g.shadowColor='#170d024d';g.shadowOffsetY=n*.011;g.shadowOffsetX=n*.01;g.shadowBlur=n*.012
      g.drawImage(texture,-q/2,-q/2+.012,q,q)
      g.restore()
      if(material!=='cloth'){
        g.save()
        let edge=g.createLinearGradient(-1,0,1,.1),colors=material==='wood'?['#7a4a26','#452715','#ad7446']:['#855121','#d19854','#623a1e','#edbc67','#6b4023','#ffd681','#794620']
        colors.forEach((t,j)=>edge.addColorStop(j/(colors.length-1),t))
        g.scale(1/.956,1/.956)
        g.lineWidth=.021
        const outline=path(art.parts[0])
        for(let y=10;y>0;y--){
          g.save();g.translate(.00083*y,.00244*y);g.strokeStyle=edge;g.stroke(outline);g.restore()
        }
        g.restore()
      }
      g.drawImage(texture,-q/2,-q/2,q,q)
      if(hanging){
        ring(g,.0,-high+.039,.053,.022)
        g.beginPath();g.moveTo(0,-high-.059);g.lineTo(.0,-high+.044)
        g.lineWidth=.026;g.strokeStyle='#99632d';g.stroke()
        g.lineWidth=.011;g.strokeStyle='#ffe5ac';g.stroke()
      }
    }
    if(marks.length){
      g.save();if(!flat)g.scale(1/.956,1/.956)
      proof(g,art,false,true,new Set(marks));g.restore()
    }
    g.restore();g.restore()
  }
  function svg(art){
    const color=i=>i==null?'none':art.colors[i]
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1.06 -1.06 2.12 2.12" width="840" height="840"><g transform="scale(1,-1)" stroke-linecap="round" stroke-linejoin="round">'+art.parts.map(a=>'<path data-zone="'+a.role+'" d="M'+a.p.map(p=>p.join(',')).join(' ')+(a.closed?'Z':'')+'" stroke="'+color(a.ink)+'" fill="'+color(a.fill)+'" stroke-width="'+a.w+'"/>').join('')+'</g></svg>'
  }
  return {scene,drawThumb,svg,proof}
})()
