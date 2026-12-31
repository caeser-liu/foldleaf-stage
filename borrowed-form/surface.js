/* Real-time shading. The ceiling is treated as a daylight diffuser for the key-light pass. */
(function(root){
const vertex=`#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 info;
uniform mat4 vp;
uniform mat4 lightSpace;
uniform vec3 offset;
uniform vec2 spin;
uniform float flip;
uniform int separate;
out vec3 p;
out vec3 n;
out vec3 model;
out vec4 lit;
flat out int mat;
vec3 rotate(vec3 a){return vec3(spin.x*a.x+spin.y*a.z,a.y,spin.x*a.z-spin.y*a.x);}
void main(){
 p=separate==1?position:rotate(position)+offset;
 n=separate==1?normal:rotate(normal);
 model=position;
 mat=int(info.x+.5);
 lit=lightSpace*vec4(p,1);
 gl_Position=vp*vec4(p.x,p.y*flip,p.z,1);
}`;
const depth=`#version 300 es
precision highp float;
precision highp int;
in vec3 p;
void main(){if(p.y>5.8)discard;}`;
const frag=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DShadow;
in vec3 p;
in vec3 n;
in vec3 model;
in vec4 lit;
flat in int mat;
uniform vec3 eye;
uniform vec3 sun;
uniform vec2 viewport;
uniform sampler2D grain;
uniform sampler2D mirror;
uniform sampler2DShadow shadow;
uniform float texel;
uniform int separate;
uniform int ink;
uniform float sky;
uniform float highlight;
uniform float clipLayer;
uniform float reflected;
out vec4 pixel;
float sat(float v){return clamp(v,0.,1.);}
float spot(float x,float radius){return exp(-x*x/(radius*radius));}
float gr(vec2 uv){return texture(grain,uv).r;}
float cloud(vec2 uv){
 return .56*(gr(uv*.039)-.5)+.24*(gr(uv*.095)-.5)+.2*(gr(uv*.34)-.5);
}
float shade(vec3 nn){
 vec3 q=.5+.5*lit.xyz/lit.w;
 if(any(lessThan(q,vec3(.001)))||any(greaterThan(q,vec3(.999))))return 1.;
 q.z-=.00018+.00051*(1.-sat(dot(nn,sun)));
 float total=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
   total+=texture(shadow,q+vec3(float(i)*texel*1.24,float(j)*texel*1.24,0.));
 }
 return total/9.;
}
float axis(float u){return abs(mod(u+3.06,6.12)-3.06);}
float mortar(float t,float line){
 float w=max(fwidth(t),.0001);
 return (1.-smoothstep(line,line+w,abs(fract(t+.5)-.5)))*min(1.,.0035/w);
}
vec3 lightMetal(vec3 norm,vec3 V,vec3 base,vec3 point,float light){
 vec3 R=reflect(-V,norm);
 vec3 H=normalize(V+sun);
 float grazing=pow(1.-sat(dot(norm,V)),4.);
 float diffuse=sat(dot(norm,sun));
 float horizon=smoothstep(-.6,.65,R.y);
 vec3 panels=mix(vec3(.16,.145,.13),vec3(.77,.82,.9),horizon);
 float side=smoothstep(.55,.98,abs(R.x))*.93;
 float upper=spot(R.y-.56,.28)*smoothstep(.25,.95,-R.z);
 float edge=spot(R.y-.04,.27)*smoothstep(.14,.96,R.z);
 float arch=spot(R.x-.42,.25)*smoothstep(.64,.96,abs(R.z));
 panels+=side*vec3(1.15,1.03,.89)+upper*1.3+edge*.47+arch*.63;
 float streak=.84+.14*gr(vec2(point.x+point.z,point.y*14.)*.12);
 float shine=pow(sat(dot(norm,H)),54.)*light;
 vec3 key=mix(vec3(1.03,.99,.96),vec3(1.38,.97,.67),sky);
 return base*streak*(.11+.79*diffuse*light*key+.66*panels)+mix(base,vec3(1),.32)*(shine+.30*grazing*panels);
}
void main(){
 if(separate==1&&clipLayer>=0.&&abs(model.y-(47.5-clipLayer)*.025)>.01245)discard;
 if(ink==1){pixel=vec4(.085,.093,.09,1);return;}
 vec3 N=normalize(n),V=normalize(eye-p);
 float light=separate==1?1.:shade(N);
 float direct=sat(dot(N,sun))*light;
 vec3 warm=mix(vec3(1.02,.995,.955),vec3(1.38,.98,.69),sky);
 vec3 indirect=mix(vec3(.78,.83,.91),vec3(.72,.70,.72),sky);
 vec3 color;
 float column=axis(p.x);
 float edgeX=abs(p.x);
   float d=length(vec2(min(edgeX,abs(edgeX-4.55)),p.z+1.64));
 float edge=abs(p.x);
 if(mat==4){
   color=mix(vec3(2.35,2.43,2.57),vec3(3.1,2.04,1.29),sky);
 }else if(mat>=10){
   vec3 base=mat==10?vec3(.40,.127,.049):mat==11?vec3(.54,.315,.088):vec3(.037,.133,.129);
   float variation=gr(vec2(.23,(model.y+1.2)*.084));
   float soft=cloud((model.xy+model.zy*.38)*1.25);
   if(mat==12)base=mix(base,vec3(.056,.248,.214),smoothstep(-.1,.42,soft));
   base*=.89+.18*variation; 
   color=lightMetal(N,V,base,model,light)*(.93+soft*.26);
   color*=1.+.29*highlight;
   color*=.82+.18*smoothstep(-1.15,1.15,model.y);
   color+=vec3(.24,.185,.119)*pow(1.-abs(dot(N,V)),4.0)*sat(.31+N.y);
 }else if(mat==1){
   float stone=cloud(p.xz);
   float seam=max(mortar(p.x*.42,.0013),mortar(p.z*.42,.0013));
   vec3 base=vec3(.54,.50,.43)*(1.+stone*.21+.052*(gr(p.xz*.91)-.5));
   base*=1.-seam*.42;
   float band=p.x+p.z*.57;
   float shaft=(.15+.85*smoothstep(-5.,4.,p.z))*(1.-smoothstep(.55,.72,abs(mod(band+1.,2.)-1.)));
   float rim=1.-.18*exp(-max(0.,p.z+5.19)*5.);
   float plinth=1.-.51*exp(-max(0.,d-1.18)*3.85)-.16*spot(d,2.12);
   float bench=1.-.32*spot(max(abs(edge-3.90)-.82,0.),.48)*spot(p.z-4.35,.56);
   color=base*(.51*indirect+warm*(.25+.56*shaft)*direct)*plinth*rim*bench;
   vec2 uv=gl_FragCoord.xy/viewport;
   vec3 sheen=vec3(0.);
   float spread=.0025+.016*smoothstep(2.,12.,length(eye-p));
   for(int i=-2;i<=2;i++){
     vec2 q=uv+vec2(stone*.004,float(i)*spread*.45);
     vec3 s=texture(mirror,q).rgb;
     sheen+=s*s*.2;
   }
   float gloss=.11+.28*pow(1.-sat(dot(N,V)),3.);
   color=mix(color,sheen,gloss)*(.95+.05*plinth);
 }else if(mat==2||mat==5){
   color=lightMetal(N,V,mat==2?vec3(.46,.285,.132):vec3(.042,.043,.04),p,light);
 }else if(mat==3||mat==6){
   float vein=cloud(p.xz+p.y*vec2(.17,2.5));
   float streak=sin(16.*p.x+21.*p.z+p.y*6.+12.*vein);
   float stripe=smoothstep(.971,1.,streak)*.065;
   vec3 base=(mat==3?vec3(.073,.069,.061):vec3(.097,.096,.089))*(.93+vein*.75+stripe);
   color=base*(.68*indirect+.63*direct*warm);
   if(mat==3)color*=.64+.36*smoothstep(0.,.7,p.y);
 }else if(mat==8){
   float grain=gr(vec2(p.x*.03,p.z*.87)+cloud(p.xz)*.05);
   color=vec3(.24,.104,.046)*(.72+.59*grain)*(.71*indirect+direct*.43*warm);
 }else{
   vec2 q=abs(n.y)>.5?p.xz:vec2(abs(n.z)>.5?p.x:p.z,p.y);
   float grit=gr(q*.89)-.5;
   vec3 base=vec3(.785,.742,.658)*(1.+.18*cloud(q)+.065*grit);
   float corner=1.-.18*exp(-max(0.,p.y)*2.4)-.13*exp(-abs(6.22-p.y)*4.);
   float shaft=1.-smoothstep(.54,.78,abs(mod(p.x+p.z*.57-p.y*.62+1.,2.)-1.));
   float sunlit=smoothstep(-.2,3.8,p.y)*smoothstep(3.2,8.7,abs(p.x));
   color=base*(.60*indirect+warm*(.25*direct+.31*sunlit*shaft));
   if(mat==7){
     float s=length(vec2(column,max(0.,p.y-2.75)));
     float surround=smoothstep(1.18,2.33,s);
     float glow=spot(column,1.91)*spot(p.y-3.33,2.65);
     color=base*(.47*indirect+warm*(.13+glow*.83+.17*direct))*(1.-surround*.46);
   }
   color*=corner;
 }
 float distanceFade=separate==1?0.:.07*sat((length(eye-p)-6.)/10.);
 color=mix(color,vec3(.93,.84,.71),distanceFade);
 color*=separate==1?1.08:.98;
 vec3 mapped=color/(.76+color*.35);
 vec3 srgb=sqrt(max(vec3(0),mapped));
 pixel=vec4(clamp(srgb,0.,1.),1.);
}`;
root.FormShaders={vertex,depth,frag};
})(globalThis);
