/* Borrowed Form. Gallery, inspection table and export share the same cut schedule. */
(()=>{
'use strict';
const {PI,vadd,mul,unit,clamp,map4,mm,view,ortho,origins,ranges,profile,pick,move,seats,HOME,gaze}=Spatial;
const rad=PI/180, by=id=>document.getElementById(id);
const works=ranges(FORM_SECTIONS), seen=new Set(),keys=new Set();
const V=by('view'),paper=by('paper'),stage=by('stage');
let engine=null,preview=null;
try{engine=newGalleryRenderer(V,works);}catch{preview=paper.getContext('2d');V.hidden=true;paper.hidden=false;}
const surface=engine?V:paper;
let eye=HOME.slice(),yaw=0,pitch=.013,index=-1,az=0,tilt=0,scale=1,ink=false,turning=false;
let plate=-1,current=47,warm=0,en=false,modalPage='',cold=false;
let change=true,shadowPose=null,minute=0,tween=null,fingers=null,held=null,dirtyUntil=-1;
const t=(zh,eng)=>en?eng:zh,book=()=>t([
 ['归航','帆船','灯塔','赤铜','入港之前，光先穿过了帆。转过九十度，船身收进塔基，桅杆在灯室点亮。'],
 ['潮汐','新月','环星','黄铜','月弧的空缺藏着一圈轨道。转到右侧，看细环如何从同一摞金属片里浮现。'],
 ['余时','沙漏','双耳瓶','铜绿','盛时间的窄口换了方向，成了盛水的器皿。瓶耳和漏斗之间，留有同一片空隙。']
],[
 ['Return','Sail','Beacon','Copper','The keel becomes a foundation. Turn the work a quarter turn and the mast lights a lantern.'],
 ['Tide','Moon','Planet','Brass','A crescent hides an orbit. Look from the right to see a ring emerge from the same stack of metal.'],
 ['Vessel','Hourglass','Urn','Verdigris','A vessel for time becomes a vessel for water. Follow the spaces between its handles and the neck.']
]);
const write=(id,x)=>by(id).textContent=x;
const press=(id,x)=>by(id).setAttribute('aria-pressed',String(x));
const ar=(id,x)=>by(id).setAttribute('aria-label',x);
const listen=(id,fn)=>by(id).addEventListener('click',fn);
const show=(id,x)=>by(id).hidden=!x;
const num=i=>'0'+(i+1);
const fmt=v=>Number(v.toFixed(3));
const f=(n)=>n.toFixed(2);
function sprite(i,k){
 let path='';
 for(const l of works[i]){
   for(const [a,b] of profile(l,k*PI/2)){
     path+='M'+fmt(50+40*a)+' '+l.j+'h'+fmt((b-a)*40)+'v.9H'+fmt(50+40*a)+'Z';
   }
 }
 return '<path d="'+path+'"/>';
}
const seals=works.map((_,i)=>[sprite(i,0),sprite(i,1)]);
const icon=(i,k)=>'<svg viewBox="0 0 100 96" aria-hidden="true">'+seals[i][k]+'</svg>';
function ticket(){
 const names=book();
 let out='<svg xmlns="http://www.w3.org/2000/svg" width="1050" height="630" viewBox="0 0 1050 630" role="img" aria-label="'+t('借形馆观展票','Borrowed Form visitor ticket')+'">'+
 '<rect width="1050" height="630" fill="#f1ede2"/><g fill="#22211e" font-family="Arial,Noto Sans CJK SC,Microsoft YaHei,sans-serif">'+
 '<text x="44" y="63" font-size="38" font-weight="700">'+t('借形馆　/　一体两面','BORROWED FORM')+'</text>'+
 '<text x="1006" y="62" font-size="22" text-anchor="end">'+t('观展票','GALLERY TICKET')+'　'+seen.size+' / 6</text>'+
 '<path d="M44 92H1006M44 548H1006" stroke="#333" stroke-width="2"/>';
 for(let i=0;i<3;i++)for(let k=0;k<2;k++){
   const flag=seen.has(2*i+k);
   const c=['#984626','#87551e','#245955'][i],x=196+i*329,y=195+k*223;
   out+='<g transform="translate('+x+','+y+')" fill="'+(flag?c:'#827d71')+'"><circle r="81" fill="none" stroke="currentColor" color="'+(flag?c:'#a8a08e')+'" stroke-width="1.6" '+(flag?'':'stroke-dasharray="5 6"')+'/>';
   out+=flag?'<g transform="translate(-63,-60.48) scale(1.26)">'+seals[i][k]+'</g>':'<text text-anchor="middle" y="12" font-size="38">'+(k?'90°':'0°')+'</text>';
   out+='<text text-anchor="middle" y="110" font-size="22">'+num(i)+(k?'B':'A')+'　'+names[i][1+k]+'</text></g>';
 }
 const mask=[0,1,2,3,4,5].map(i=>seen.has(i)?1:0).join('');
 return out+'<text x="44" y="600" font-size="22">'+t('每一枚印记都是一件雕塑的正投影。','Each stamp is an orthographic view of one sculpture.')+'</text><text x="1006" y="600" font-size="21" text-anchor="end">BF · '+mask+'</text></g></svg>';
}
function popup(type){
 modalPage=type; stopMotion();endGesture();
 write('modalTitle',type==='ticket'?t('你的观展票','Your gallery ticket'):t('参观方法','Visitor guide'));
 show('download',type==='ticket');
 if(type==='ticket')by('page').innerHTML=ticket()+'<p>'+(seen.size===6?t('六个轮廓已收齐。','All six stamps collected.'):t('空位标着观看角度。正面和右侧各有一枚印记。','The empty spots show the angles to find.'))+'</p>';
 else by('page').innerHTML=t([
 '在展厅中拖动环视。用 WASD、方向键或按住屏幕方向按钮行走。点击雕塑、展签或按 1 / 2 / 3 近看。Home 回入口。',
 '近看时横拖旋转，竖拖俯仰，滚轮缩放。也可用方向键和 + / −，空格启停旋转。键盘 A、B 或两枚图形按钮锁定正交视角。Esc 返回展厅。',
 '一件作品分 96 层，每层由正面与右侧的区间相乘生成。单层模式可对照切片平面。切回完整作品，在正面和右侧收集六枚印记。',
 '进度只在本次打开时保留。可直接下载无个人资料的 SVG 观展票。'
 ],[
 'Drag to look. Walk with WASD, arrow keys or the on-screen direction pad. Select a sculpture or use keys 1–3. Home returns to the entrance.',
 'In detail view, drag to turn and tilt. Use the wheel or + / − to zoom. Arrows rotate, Space toggles spin, A and B align the front and right views. Esc returns.',
 'Each of 96 layers is the Cartesian product of two sets of intervals. Isolate a plate to compare its plan, then restore the full work to collect both profile stamps.',
 'Progress stays in this page only. The SVG ticket contains no personal data.'
 ]).map(p=>'<p>'+p+'</p>').join('');
 by('modal').showModal();
}
function download(){
 const u=URL.createObjectURL(new Blob([ticket()],{type:'image/svg+xml;charset=utf-8'})),a=document.createElement('a');
 a.href=u;a.download='Borrowed-Form-'+seen.size+'-of-6.svg';a.click();setTimeout(()=>URL.revokeObjectURL(u),1800);
}

function updateTicket(){
 write('stamps',seen.size+' / 6');by('ticket').classList.toggle('done',seen.size===6);
 ar('ticket',t('观展票','My ticket')+' '+seen.size+'/6');
 for(let i=0;i<3;i++){
   const list=[0,1].map(j=>seen.has(i*2+j)?'●':'○');
   write('log'+i,list.join(' '));
 }
}
function lobbyLabels(){
 let labels='',pins='';
 for(const [i,b]of book().entries()){
   labels+='<button id="work'+i+'" data-index="'+i+'">'+icon(i,0)+'<span><small>0'+(i+1)+' / 03</small><b>'+b[0]+'</b><i id="log'+i+'" class="medal"></i></span></button>';
   pins+='<button class="pin" id="pin'+i+'" data-index="'+i+'" aria-label="'+t('近看','Inspect ')+b[0]+'">'+num(i)+' <span>↗</span></button>';
 }
 by('shelf').innerHTML=labels;by('pins').innerHTML=pins;
 updateTicket();
}
function axisButtons(){
 if(index<0)return;
 const b=book()[index];
 for(const k of [0,1]){
   const id=k?'faceB':'faceA',tag=seen.has(2*index+k)?'●':'○';
   const name=(k?t('右侧','Right'):t('正面','Front'))+' '+(k?'90°':'0°');
   const data='<small>'+name+' <span>'+tag+'</span></small>'+icon(index,k)+'<b>'+b[k+1]+'</b>';
   if(by(id).dataset.work!==index+'-'+en+'-'+tag){
     by(id).innerHTML=data;by(id).dataset.work=index+'-'+en+'-'+tag;
   }
   ar(id,name+' · '+b[k+1]+(tag==='●'?t(' · 已收集',' · Collected'):''));
 }
}
function updateSlice(){
 const sliced=plate>=0;
 show('technical',sliced);press('cut',sliced);write('cut',sliced?t('看完整作品','Full work'):t('查看单层','One layer'));
 if(!sliced||index<0)return;
 const row=works[index][plate];write('depth',String(plate+1).padStart(2,'0')+' / 96');
 by('layer').value=plate+1;
 let svg='<path d="M0 0H100V100H0Z M50 0V100M0 50H100" stroke="#969080" stroke-width=".5" fill="none"/>';let area=0;
 for(const {lo,hi}of row.bars){
   const dx=hi[0]-lo[0],dz=hi[2]-lo[2];area+=dx*dz;
   svg+='<rect x="'+fmt(lo[0]*40+50)+'" y="'+fmt(lo[2]*40+50)+'" width="'+fmt(dx*40)+'" height="'+fmt(dz*40)+'" fill="#594733"/>';
 }
 by('section').innerHTML=svg;
 write('measure',row.a.length+' × '+row.b.length+' = '+row.bars.length+t(' 块',' blocks')+'　'+area.toFixed(4)+' m²');
}
function labels(){
 document.documentElement.lang=en?'en':'zh-CN';document.title=t('借形馆 · 一体两面','Borrowed Form · Two Profiles');
 document.querySelectorAll('[data-zh]').forEach(b=>b.textContent=en?b.dataset.en:b.dataset.zh);
 write('lang',t('EN','中文'));lobbyLabels();
 if(matchMedia('(max-width:730px)').matches)document.querySelector('.hint>span').textContent=t('滑动环视，按住方向键行走。点选作品，找齐正面和右侧的印记。','Swipe to look, hold the arrows to move. Inspect the front and right views.');
 by('sun').querySelector('span').textContent=warm?t('傍晚','Dusk'):t('白昼','Daylight');press('sun',!!warm);
 ar('sun',t('切换光照','Change the light'));
 show('systemNote',!engine||cold);
 write('systemNote',cold?t('正在恢复画面','Restoring view'):t('二维导览 · WebGL 2 不可用','2D guide · WebGL 2 unavailable'));
 if(!engine){
   if(index<0)document.querySelector('.hint>span').textContent=t('当前显示二维导览，选择作品查看轮廓。','2D guide. Select a work to examine its profiles.');
   show('sun',false);show('arrows',false);show('mapPane',false);show('home',false);
 }
 if(index>=0){
   const b=book()[index];write('title',b[0]);write('story',b[4]);write('object',num(index)+' / 03');
   write('metal',b[3]);axisButtons();updateSlice();
 }
 invalidate();
}
function lookLabel(){
 const found=plate<0&&!turning&&!tween&&Math.abs(tilt)<.01;
 const a=found&&Math.abs(az)<.01,b=found&&Math.abs(az-90)<.01;
 if(a||b){
   const key=index*2+(b?1:0);
   if(!seen.has(key)){seen.add(key);updateTicket();axisButtons();}
 }
 press('faceA',a);press('faceB',b);
 by('angle').value=Math.round(az);write('degrees',Math.round(az)+'°');
 press('spin',turning);write('spin',turning?t('暂停','Pause'):t('转动','Spin'));
 press('ink',ink);write('ink',ink?t('还原材质','Material'):t('剪影','Silhouette'));
 let text=plate>=0?t('单层 · 方框内为未倒角的俯视图。','One layer. The small plan excludes edge bevels.'):
   a||b?book()[index][b?2:1]+t(' · 已收入观展票',' · Stamped'):t('拖动旋转 · 滚轮缩放 · A / B 对齐','Drag to orbit · Wheel to zoom · A / B to align');
 if(!engine&&plate<0&&!a&&!b)text=t('二维投影 · 左右拖动可改变角度','2D projection · Drag sideways to rotate');
 if(by('readout').textContent!==text)write('readout',text);
}
function plan(cam){
 const [x,_,z]=cam.eye;
 const [a,b]=[-1,1].map(m=>[x+3*(cam.dir[0]+m*.52*cam.right[0]),z+3*(cam.dir[2]+m*.52*cam.right[2])]);
 let svg='<rect x="-9" y="-5.6" width="18" height="14.6" fill="none" stroke="#8d897e" stroke-width=".17"/>';
 svg+='<path d="M'+x+' '+z+'L'+a.join(' ')+'L'+b.join(' ')+'Z" fill="#b25d38" fill-opacity=".4"/>';
 for(const [u,v]of seats)svg+='<rect x="'+(u-.99)+'" y="'+(v-.32)+'" width="1.98" height=".64" fill="#afa99e"/>';
 for(const [u,,v]of origins)svg+='<circle cx="'+u+'" cy="'+v+'" r="1.32" fill="#4a463e"/>';
 svg+='<circle cx="'+x+'" cy="'+z+'" r=".62" fill="#aa4720" stroke="#fff" stroke-width=".17"/>';
 by('plan').innerHTML=svg;
}
function tags(cam,w,h){
 const placed=[];
 for(const [i,[x,,z]]of origins.entries()){
   const node=by('pin'+i),p=map4(cam.pv,[x,.46,z]),u=(.5+.5*p[0]/p[3])*w,v=(.5-.5*p[1]/p[3])*h;
   let visible=p[3]>1.05&&u>35&&u<w-35&&v>64&&v<h-70;
   if(visible&&u<164&&v<173&&!by('mapPane').classList.contains('fold'))visible=false;
   if(visible){
     // Reject a pin when a nearer pedestal obscures it.
     const dx=x-eye[0],dz=z-eye[2];
     for(const [a,,b]of origins){
       const k=((a-eye[0])*dx+(b-eye[2])*dz)/(dx*dx+dz*dz);
       if(k>0&&k<.96&&Math.hypot(eye[0]+k*dx-a,eye[2]+k*dz-b)<1.4)visible=false;
     }
   }
   if(placed.some(([l,r])=>Math.abs(u-l)<69&&Math.abs(v-r)<42))visible=false;
   node.hidden=!visible;
   if(visible){node.style.left=u+'px';node.style.top=v+'px';placed.push([u,v]);}
 }
}

function flat(w,h,s){
 const c=preview;
 c.save();c.fillStyle='#f4f2eb';c.fillRect(0,0,w,h);
 const all=index<0;
 const vertical=w/h<1;
 for(let j=0;j<3;j++){
   const node=by('pin'+j);
   if(!all&&j!==index)continue;
   c.save();
   let d,u,v;
   if(all){
     d=vertical?Math.min(w*.38,h*.205):Math.min(w*.235,h*.56);
     u=vertical?w*.45:w*(.17+j*.33);v=vertical?h*(.205+j*.281):h*.46;
     node.hidden=false;node.style.left=(vertical?w*.81:u)/s+'px';node.style.top=(vertical?v:v+d*.5+26*s)/s+'px';
   }else{
     d=Math.min(w*.73,h*.65)*scale;u=w*.5;v=h*.49;
   }
   c.translate(u,v);c.scale(d/2.5,d/2.5);c.fillStyle=ink&&!all?'#191919':['#8c4929','#a4732e','#285452'][j];
   for(const row of works[j]){
     if(!all&&plate>=0&&row.j!==plate)continue;
     for(const [a,b]of profile(row,all?0:az*rad))c.fillRect(a,-row.y-.01125,b-a,.0225);
   }
   c.restore();
 }
 c.restore();
}
function paint(moving=false){
 const W=stage.clientWidth,H=stage.clientHeight;
 if(!W||!H||cold)return;
 const ratio=Math.min(devicePixelRatio||1,moving ? .9 : 1.65,Math.sqrt((moving ? 440000 : 2550000)/(W*H)));
 const w=Math.max(1,Math.round(W*ratio)),h=Math.max(1,Math.round(H*ratio));
 if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h;}
 if(!engine){flat(w,h,ratio);if(index>=0)lookLabel();return;}
 const aspect=W/H;
 if(index<0){
   const c=shadowPose=gaze(eye,yaw,pitch,aspect);
   engine.draw({...c,time:warm});plan(c);tags(c,W,H);
 }else{
   const e=[9*Math.cos(tilt*rad)*Math.sin(az*rad),9*Math.sin(tilt*rad),9*Math.cos(tilt*rad)*Math.cos(az*rad)];
   const shift=plate===-1?[0,0,0]:[0,works[index][plate].y,0];
   const safeX=W<430?120:78;
   const freeW=Math.max(W*.56,W-safeX),freeH=Math.max(H*.43,H-157);
   const size=(plate<0?3.08:3.15)*Math.max(H/freeH,H/freeW)/scale;
   const focusEye=vadd(e,shift);
   const pv=mm(ortho(size*aspect,size),view(focusEye,shift));
   engine.draw({eye:focusEye,pv,time:warm,focus:index,ink,cut:plate});lookLabel();
 }
}
const wrap=a=>a>180?a-360:a< -180?a+360:a;
let frame=0,last=0;
function invalidate(active=false){
 change=true;
 if(active)dirtyUntil=performance.now()+110;
 if(!frame)frame=requestAnimationFrame(step);
}
function step(now){
 frame=0;
 const dt=last?Math.min(.11,Math.max(.001,(now-last)*.001)):.02;last=now;
 const expired=held&&now>held.until;
 const walk=!!keys.size&&index<0;
 if(walk){
   const speed=dt*2.72, dx=Number(keys.has('d'))-Number(keys.has('a')),dz=Number(keys.has('w'))-Number(keys.has('s'));
   const l=speed/Math.max(1,Math.hypot(dx,dz));
   eye=move(eye,(dx*Math.cos(yaw)+dz*Math.sin(yaw))*l,(dx*Math.sin(yaw)-dz*Math.cos(yaw))*l);
   change=true;
 }
 if(turning&&index>=0){az=wrap(az+dt*25);change=true;}
 if(tween&&index>=0){
   const f=clamp((now-tween.start)/tween.ms,0,1),k=.5-.5*Math.cos(f*PI);
   az=wrap(tween.from+tween.d*k);tilt=tween.p+(tween.alt-tween.p)*k;
   if(f>=1){az=tween.to;tilt=tween.alt;tween=null;}
   change=true;
 }
 if(expired){keys.delete(held.k);held=null;}
 const keep=!!(walk||turning||tween);
 const fast=keep||dirtyUntil>now;
 if(change||(!fast&&minute)){paint(fast);change=false;minute=fast?1:0;}
 if(keep||fast)frame=requestAnimationFrame(step);else last=0;
}
function stopMotion(){turning=false;tween=null;keys.clear();held=null;dirtyUntil=-1;invalidate();}
function arrive(i){
 stopMotion();endGesture();
 index=i;plate=-1;az=35;tilt=12;ink=false;scale=1;current=[26,80,19][i]??47;
 document.body.className=i<0?'lobby':'solo';
 labels();by('stage').scrollTop=0;document.querySelector('aside').scrollTop=0;
 if(i<0)surface.focus({preventScroll:true});else by('back').focus({preventScroll:true});
}
function align(a,alt=0,keep=false){
 stopMotion();scale=1;
 if(!keep){plate=-1;updateSlice();}
 if(!engine)alt=0;
 const d=wrap(a-az);
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||Math.abs(d)+Math.abs(alt-tilt)<1){az=a;tilt=alt;}
 else tween={start:performance.now(),ms:390+Math.abs(d)*1.25,from:az,d,to:a,p:tilt,alt};
 invalidate();
}
function entrance(){
 eye=HOME.slice();yaw=0;pitch=.013;arrive(-1);
}
function nudge(d){
 stopMotion();scale=clamp(scale*Math.exp(d),.65,2.6);invalidate();
}
function endGesture(){fingers=null;}
function pressKey(k,allow){
 if(allow)keys.add(k);else keys.delete(k);
 invalidate();
}
function changePlate(){
 plate=plate===-1?current:-1;
 const to=plate===-1?[35,12]:[0,73];
 updateSlice();align(...to,true);
 if(plate>=0)by('technical').scrollIntoView({block:'nearest',behavior:'instant'});
}
for(const v of ['shelf','pins'])by(v).addEventListener('click',e=>{
 const el=e.target.closest('[data-index]');if(el)arrive(+el.dataset.index);
});
listen('back',()=>arrive(-1));listen('home',entrance);
listen('prev',()=>arrive((index+2)%3));listen('next',()=>arrive((index+1)%3));
listen('sun',()=>{warm=1-warm;labels();});
listen('mapButton',()=>{
 const fold=by('mapPane').classList.toggle('fold');by('mapButton').setAttribute('aria-expanded',String(!fold));
 by('mapButton').querySelector('strong').textContent=fold?'+':'−';invalidate();
});
listen('lang',()=>{en=!en;labels();});
listen('ticket',()=>popup('ticket'));listen('help',()=>popup('help'));
listen('cancel',()=>by('modal').close());listen('download',download);
listen('cut',changePlate);
listen('faceA',()=>align(0));listen('faceB',()=>align(90));listen('diag',()=>align(45));
listen('zoomOut',()=>nudge(-.16));listen('zoomIn',()=>nudge(.16));
listen('fit',()=>{ink=false;align(35,12);});
listen('ink',()=>{ink=!ink;invalidate();});
listen('spin',()=>{tween=null;turning=!turning;invalidate();});
by('layer').addEventListener('input',e=>{current=plate=e.target.value-1;updateSlice();invalidate(true);});
by('angle').addEventListener('input',e=>{
 stopMotion();az=+e.target.value;tilt=plate>=0?tilt:0;invalidate(true);
});

for(const btn of document.querySelectorAll('[data-dir]')){
 const k=btn.dataset.dir;let began=0;
 btn.addEventListener('pointerdown',e=>{
   if(e.button!==0)return;
   began=performance.now();btn.setPointerCapture(e.pointerId);pressKey(k,true);
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(type,()=>pressKey(k,false));
 btn.addEventListener('click',e=>{
   if(e.detail===0||performance.now()-began<110){if(held)keys.delete(held.k);held={k,until:performance.now()+170};pressKey(k,true);}
 });
}
surface.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0||by('modal').open)return;
 if(index>=0)stopMotion();
 surface.setPointerCapture(e.pointerId);surface.focus({preventScroll:true});
 fingers={x:e.clientX,y:e.clientY,dx:0,dy:0,startX:e.clientX,startY:e.clientY};
});
surface.addEventListener('pointermove',e=>{
 if(!fingers||!e.isPrimary)return;
 const dx=e.clientX-fingers.x,dy=e.clientY-fingers.y;
 fingers.x=e.clientX;fingers.y=e.clientY;
 fingers.dx+=Math.abs(dx);fingers.dy+=Math.abs(dy);
 if(fingers.dx+fingers.dy<4)return;
 if(index<0){yaw-=dx*.0044;pitch=clamp(pitch+dy*.0036,-1.15,1.14);}
 else{az=wrap(az-dx*190/stage.clientWidth);tilt=engine?clamp(tilt+dy*.26,-78,78):0;}
 invalidate(true);
});
surface.addEventListener('pointerup',e=>{
 if(!fingers||!e.isPrimary)return;
 const tap=fingers.dx+fingers.dy<4;
 endGesture();invalidate();
 if(index>=0||!tap)return;
 const b=surface.getBoundingClientRect();
 if(!engine){
   const horizontal=b.width/b.height>=1;
   const k=horizontal?(e.clientX-b.left)/b.width:(e.clientY-b.top)/b.height;
   arrive(clamp(Math.floor(3*k),0,2));return;
 }
 if(!shadowPose)return;
 const ray=shadowPose.ray(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height);
 const n=pick(works,shadowPose.eye,ray);
 if(n>=0)arrive(n);
});
surface.addEventListener('pointercancel',endGesture);
surface.addEventListener('wheel',e=>{
 if(index<0)return;e.preventDefault();nudge(clamp(-e.deltaY*.0016,-.22,.22));
},{passive:false});
const walkers={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'};
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||by('modal').open)return;
 const k=e.key.toLowerCase();
 if(k==='escape'){if(index>=0)arrive(-1);return;}
 if(e.target.tagName==='INPUT'&&['arrowright','arrowleft','arrowup','arrowdown','home','end'].includes(k))return;
 if((k===' '||k==='enter')&&e.target.tagName==='BUTTON')return;
 if(['1','2','3'].includes(k)){arrive(Number(k)-1);return;}
 if(k==='home'){entrance();return;}
 if(index<0){
   const d=walkers[k]||k;
   if(['w','a','s','d'].includes(d)){e.preventDefault();pressKey(d,true);}
   return;
 }
 if(k==='a'||k==='b'){align(k==='a'?0:90);return;}
 if(k===' '){e.preventDefault();by('spin').click();surface.focus({preventScroll:true});return;}
 if(k==='+'||k==='='||k==='-'){nudge(k==='-'?-.15:.15);return;}
 if(!walkers[k])return;
 e.preventDefault();stopMotion();
 if(k==='arrowup'||k==='arrowdown')tilt=engine?clamp(tilt+(k==='arrowup'?5:-5),-78,78):0;
 else az=wrap(az+(k==='arrowleft'?-5:5));
 invalidate();
});
addEventListener('keyup',e=>{let k=e.key.toLowerCase();keys.delete(walkers[k]||k);if(index<0)invalidate();});
addEventListener('blur',()=>{endGesture();stopMotion();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMotion();else invalidate();});
V.addEventListener('webglcontextlost',e=>{e.preventDefault();cold=true;stopMotion();labels();});
V.addEventListener('webglcontextrestored',()=>{engine=newGalleryRenderer(V,works);cold=false;labels();});
new ResizeObserver(()=>invalidate()).observe(stage);
labels();
})();