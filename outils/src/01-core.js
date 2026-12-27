// ============================================================
// 1. MATHS ET OUTILS
// ============================================================
const {sin,cos,sqrt,abs,min,max,PI,atan2,floor,ceil,exp,pow,hypot,sign,round}=Math;
const TAU=PI*2;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const pick=a=>a[Math.random()*a.length|0];
const wrap=a=>{a=(a+PI)%TAU;if(a<0)a+=TAU;return a-PI};
const damp=(a,b,k,dt)=>lerp(a,b,1-exp(-k*dt));
const dampA=(a,b,k,dt)=>a+wrap(b-a)*(1-exp(-k*dt));
const $=s=>document.querySelector(s);
// Générateur pseudo-aléatoire à graine (décor identique à chaque partie)
function RNG(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

// --- matrices 4x4 (colonnes) ---
const M4={
  persp(o,f,a,n,r){const t=1/Math.tan(f/2);o.fill(0);o[0]=t/a;o[5]=t;o[10]=(r+n)/(n-r);o[11]=-1;o[14]=2*r*n/(n-r);return o},
  ortho(o,w,h,n,f){o.fill(0);o[0]=1/w;o[5]=1/h;o[10]=-2/(f-n);o[14]=-(f+n)/(f-n);o[15]=1;return o},
  look(o,ex,ey,ez,tx,ty,tz,ux=0,uy=1,uz=0){
    let zx=ex-tx,zy=ey-ty,zz=ez-tz,l=1/hypot(zx,zy,zz);zx*=l;zy*=l;zz*=l;
    let xx=uy*zz-uz*zy,xy=uz*zx-ux*zz,xz=ux*zy-uy*zx;l=1/hypot(xx,xy,xz);xx*=l;xy*=l;xz*=l;
    const yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
    o[0]=xx;o[1]=yx;o[2]=zx;o[3]=0;o[4]=xy;o[5]=yy;o[6]=zy;o[7]=0;o[8]=xz;o[9]=yz;o[10]=zz;o[11]=0;
    o[12]=-(xx*ex+xy*ey+xz*ez);o[13]=-(yx*ex+yy*ey+yz*ez);o[14]=-(zx*ex+zy*ey+zz*ez);o[15]=1;return o},
  mul(o,a,b){for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o},
  inv(o,m){
    const a=m[0],b=m[1],c=m[2],d=m[3],e=m[4],f=m[5],g=m[6],h=m[7],i=m[8],j=m[9],k=m[10],l=m[11],n=m[12],p=m[13],q=m[14],r=m[15];
    const A=a*f-b*e,B=a*g-c*e,C=a*h-d*e,D=b*g-c*f,E=b*h-d*f,F=c*h-d*g,G=i*p-j*n,H=i*q-k*n,I=i*r-l*n,J=j*q-k*p,K=j*r-l*p,L=k*r-l*q;
    let t=1/(A*L-B*K+C*J+D*I-E*H+F*G);
    o[0]=(f*L-g*K+h*J)*t;o[1]=(c*K-b*L-d*J)*t;o[2]=(p*F-q*E+r*D)*t;o[3]=(k*E-j*F-l*D)*t;
    o[4]=(g*I-e*L-h*H)*t;o[5]=(a*L-c*I+d*H)*t;o[6]=(q*C-n*F-r*B)*t;o[7]=(i*F-k*C+l*B)*t;
    o[8]=(e*K-f*I+h*G)*t;o[9]=(b*I-a*K-d*G)*t;o[10]=(n*E-p*C+r*A)*t;o[11]=(j*C-i*E-l*A)*t;
    o[12]=(f*H-e*J-g*G)*t;o[13]=(a*J-b*H+c*G)*t;o[14]=(p*B-n*D-q*A)*t;o[15]=(i*D-j*B+k*A)*t;return o}
};
// --- matrices 3x3 (lignes) ---
function rot3(o,p,y,r){ // Ry * Rx * Rz ; tangage>0 = vers l'avant, lacet>0 = vers la gauche
  const cx=cos(p),sx=sin(p),cy=cos(y),sy=sin(y),cz=cos(r),sz=sin(r),a=sy*sx,b=cy*sx;
  o[0]=cy*cz+a*sz;o[1]=a*cz-cy*sz;o[2]=sy*cx;o[3]=cx*sz;o[4]=cx*cz;o[5]=-sx;o[6]=b*sz-sy*cz;o[7]=sy*sz+b*cz;o[8]=cy*cx;return o}
function mul3(o,a,b){for(let r=0;r<9;r+=3){const x=a[r],y=a[r+1],z=a[r+2];o[r]=x*b[0]+y*b[3]+z*b[6];o[r+1]=x*b[1]+y*b[4]+z*b[7];o[r+2]=x*b[2]+y*b[5]+z*b[8]}return o}

// ============================================================
// 2. WEBGL2 : PROGRAMMES, TEXTURES, CIBLES
// ============================================================
const cv=$('#c');
let GP=null;try{GP=new GPU(cv)}catch(e){} // outils du moteur commun
const gl=GP&&GP.gl;
const GLX={progs:[],calls:0,tris:0,defs:''};

// Constantes d'image partagées par tous les shaders
const FRAME=`layout(std140) uniform Frame{
 mat4 uVP; mat4 uVPA; mat4 uIVP; // image en cours, image précédente, inverse
 vec4 uCam;   // xyz caméra, w temps
 vec4 uSun;   // direction du soleil (ou de la lune), w 0 : vrai coucher de soleil, 1 : vrais nuages éclairés par nous
 vec4 uSunC;  // couleur, w exposition
 vec4 uSky;   // ambiance du ciel, w densité du brouillard
 vec4 uGnd;   // ambiance du sol, w humidité
 vec4 uFogC;  // couleur de brume, w diffusion
 vec4 uWind;  // xz direction, y force
 vec4 uZen;   // zénith, w couverture nuageuse
 vec4 uGlow;  // lueur d'horizon rgb, w intensité
 vec4 uPush[8]; // pieds des personnages : ombre de contact
 vec4 uFire[4]; // lanternes proches
 vec4 uStorm;   // x éclair, y pluie, z tension, w éclat des repères
 vec4 uGO;      // origine du volume de lumière, w nuit
 vec4 uGS;      // 1/taille du volume, w hauteur d'eau
};`;
const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DArray;precision highp sampler2DShadow;precision highp sampler2D;precision highp sampler3D;
${FRAME}
#define uSol uSun.xyz
#define PLI .5
float grain(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 fireL(vec3 p,vec3 N){vec3 c=vec3(0);
#ifdef LOWQ
 for(int i=0;i<2;i++){
#else
 for(int i=0;i<4;i++){
#endif
  vec3 d=uFire[i].xyz-p;float q=dot(d,d);c+=uFire[i].w*max(dot(N,d)*inversesqrt(q+.01)*.7+.3,0.)/(1.+q*.55)*smoothstep(110.,20.,q);}
 return c*vec3(1.9,.92,.34);}
`;
const LIGHT=OMBRES+`
uniform sampler3D uGI;uniform samplerCube uEnv; // lumière indirecte de la ville ; ciel, mer et côte tout autour, de net à très flou
vec3 autour(vec3 d,float ro){return textureLod(uEnv,d,ro*6.).rgb*(1.+uStorm.x*1.2);}
vec3 depl(vec3 c){return c/max(1.-PLI*max(c.r,max(c.g,c.b)),.016)/uSunC.w;}
// reflet des lanternes sur ce qui est mouillé ou en métal
vec3 fireS(vec3 p,vec3 N,vec3 V,float ro){
#ifdef LOWQ
 return vec3(0.);
#else
 vec3 R=reflect(V,N),c=vec3(0);float e=2./max(ro*ro*ro*ro,.0004);
 for(int i=0;i<4;i++){vec3 d=uFire[i].xyz-p;float q=dot(d,d);float s=max(dot(R,d)*inversesqrt(q+.01),0.);c+=uFire[i].w*min(exp2((s-1.)*e*.72)*(e+2.)*.16,30.)/(1.+q*.30)*smoothstep(110.,20.,q);}
 return c*vec3(1.9,.92,.34)*.35;
#endif
}
vec3 skyCol(vec3 d){
 float s=max(dot(d,uSun.xyz),0.),y=max(d.y,0.);
 vec3 c=mix(uFogC.rgb,uZen.rgb,1.-exp(-y*3.4));
 c+=uSunC.rgb*(pow(s,5.)*.050+pow(s,42.)*.15);
 c+=uGlow.rgb*uGlow.w*exp(-y*6.)*(.5+.5*max(dot(normalize(d.xz+1e-4),normalize(uSun.xz+1e-4)),0.));
 return c;}
float shadow(vec3 wp,vec3 N){return ombreL(wp,N,gl_FragCoord.xy,1.);}
float shVille(vec3 q){return ombreL(q,vec3(0.,1.,0.),gl_FragCoord.xy,1.);}
// lumière indirecte : visibilité du ciel (a) et rebond du soleil et des lanternes (rgb), calculés dans un volume
vec4 giAt(vec3 wp,vec3 N){vec3 q=(wp+N*.95-uGO.xyz)*uGS.xyz;vec4 g=texture(uGI,q);vec2 e=abs(q.xz-.5);float o=max(smoothstep(.46,.5,max(e.x,e.y)),smoothstep(.96,1.,q.y));return mix(g,vec4(0.,0.,0.,1.),o);}
vec3 brumeC(vec3 d){float s=max(dot(d,uSun.xyz),0.);return uFogC.rgb+uSunC.rgb*(pow(s,5.)*.055+pow(s,26.)*.09)*uFogC.w+uGlow.rgb*uGlow.w*.35*max(dot(d,normalize(vec3(uSun.x,0.,uSun.z))),0.);}
vec3 fogIt(vec3 c,vec3 wp){
 vec3 d=wp-uCam.xyz;float L=length(d);d/=L;
 float k=.045,dy=wp.y-uCam.y,h=exp(-max(uCam.y,0.)*k)*(abs(dy)>.05?(1.-exp(-clamp(dy*k,-3.,6.)))/(dy*k):1.);
 return mix(c,brumeC(d),1.-exp(-L*uSky.w*h));}
// lumière à grande plage, repliée ; le passage à l'écran se fait à la fin (moteur commun)
vec3 tone(vec3 c){c=max(c,0.)*uSunC.w;return c/(1.+PLI*max(c.r,max(c.g,c.b)));}
// couleur d'écran voulue (traînées, poussières) -> lumière
vec3 lum1(vec3 c){c=pow(c,vec3(2.2))*.9;return c/(1.+PLI*max(c.r,max(c.g,c.b)));}
// Éclairage physique : diffus + reflet GGX + ciel occulté par la ville + rebonds
vec3 lit(vec3 wp,vec3 N,vec3 Ng,vec3 alb,float ro,float me,float ao,float sh,float wr){
 vec3 V=normalize(uCam.xyz-wp),L=uSun.xyz,H=normalize(V+L);
 float nl=dot(N,L),nv=max(dot(N,V),.02),nh=max(dot(N,H),0.),vh=max(dot(V,H),0.);
 float dl=clamp((nl+wr)/(1.+wr),0.,1.)*sh;
 vec3 F0=mix(vec3(.04),alb,me),dif=alb*(1.-me);
 float a=max(ro*ro,.006),a2=a*a,dn=nh*nh*(a2-1.)+1.;
 float D=a2/(3.1416*dn*dn),k=a*.5+.04;
 float G=.25/((max(nl,0.)*(1.-k)+k)*(nv*(1.-k)+k));
 vec3 F=F0+(1.-F0)*pow(1.-vh,5.);
 vec3 c=uSunC.rgb*(dif*dl+F*min(D*G,40.)*max(nl,0.)*sh);
 vec4 gi=giAt(wp,Ng);float vis=gi.a;
 vec3 amb=mix(uGnd.rgb,uSky.rgb,N.y*.5+.5);
#ifndef LOWQ
 amb=mix(amb,textureLod(uEnv,N,5.5).rgb,.35);
#endif
 amb=amb*vis+gi.rgb*2.2;
 vec3 R=reflect(-V,N);float fr=pow(1.-nv,5.);
 vec3 Fe=F0+(max(vec3(1.-ro),F0)-F0)*fr;
 vec3 env=autour(R,ro)*mix(.22,1.,vis*smoothstep(-.6,.25,R.y+ro*.4))+gi.rgb;
 env=mix(env,amb,ro*ro);
 c+=dif*amb*ao+Fe*env*ao*(1.-ro*.55);
 return c;}
`;
function shader(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o}
function program(vs,fs,defs=''){
  const add=s=>s.replace('#version 300 es\n','#version 300 es\n'+(GLX.defs||'')+defs);
  const p=gl.createProgram(),a=shader(gl.VERTEX_SHADER,add(vs)),b=shader(gl.FRAGMENT_SHADER,add(fs));
  gl.attachShader(p,a);gl.attachShader(p,b);gl.linkProgram(p);
  const o={p,a,b,u:{},ready:false};GLX.progs.push(o);return o}
// de 0 à 7 : prises à tour de rôle par les étapes du moteur commun ; au-delà : posées une fois pour toutes (uEnv, uGI, uMon, uMonN ne sont pas des images plates : elles restent en place ; uAc et uAd, plates, partagent leurs places)
const UNITS={uBra:0,uCiel:1,uEnv:2,uGI:3,uAvant:4,uProfA:5,uMon:6,uMonN:7,uAc:6,uAd:7,uNoise:8,uDet:9,uBones:10,uHM:11,uOmS:12,uOmH:13,uOmB:14,uOmD:15};
function finish(o){
  if(!gl.getProgramParameter(o.p,gl.LINK_STATUS))
    throw new Error('Shader : '+(gl.getShaderInfoLog(o.a)||'')+(gl.getShaderInfoLog(o.b)||'')+(gl.getProgramInfoLog(o.p)||''));
  const n=gl.getProgramParameter(o.p,gl.ACTIVE_UNIFORMS);gl.useProgram(o.p);
  for(let i=0;i<n;i++){const f=gl.getActiveUniform(o.p,i),k=f.name.replace('[0]',''),l=gl.getUniformLocation(o.p,f.name);
    if(l){o.u[k]=l;if(k in UNITS)gl.uniform1i(l,UNITS[k])}}
  const bi=gl.getUniformBlockIndex(o.p,'Frame');if(bi!==gl.INVALID_INDEX)gl.uniformBlockBinding(o.p,bi,0);
  gl.deleteShader(o.a);gl.deleteShader(o.b);o.ready=true}

// ============================================================
// 3. TEXTURES PROCÉDURALES (aucune image chargée)
// ============================================================
function tileNoise(seed){ // bruit de valeur répétable
  const R=RNG(seed),T=new Float32Array(4096);for(let i=0;i<4096;i++)T[i]=R();
  return(x,y,p)=>{let xi=floor(x),yi=floor(y);const fx=x-xi,fy=y-yi,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
    const m=n=>((n%p)+p)%p,h=(a,b)=>T[(m(a)*57+m(b)*131+p*7)&4095];
    return lerp(lerp(h(xi,yi),h(xi+1,yi),u),lerp(h(xi,yi+1),h(xi+1,yi+1),u),v)}}
function fbm(n,x,y,p,o){let s=0,a=.5,t=0;for(let i=0;i<o;i++){s+=a*n(x*p,y*p,p);t+=a;a*=.5;p*=2}return s/t}
function noiseTexture(){
  const S=256,d=new Uint8Array(S*S*4),n1=tileNoise(1),n2=tileNoise(2),n3=tileNoise(3),R=RNG(9);
  for(let y=0,i=0;y<S;y++)for(let x=0;x<S;x++,i+=4){const u=x/S,v=y/S;
    d[i]=clamp((fbm(n1,u,v,4,6)-.2)*1.65)*255;
    d[i+1]=clamp((fbm(n2,u,v,8,5)-.2)*1.65)*255;
    d[i+2]=(1-abs(fbm(n3,u,v,5,5)*2-1))*255;
    d[i+3]=R()*255}
  const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+UNITS.uNoise);gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,S,S,0,gl.RGBA,gl.UNSIGNED_BYTE,d);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);return t}
// Couches de détail : relief -> normale (xy), creux (z), variation de teinte (w)
const DET={cloth:0,mail:1,leather:2,hair:3,skin:4,metal:5,wood:6,scale:7,mud:8,rock:9};
function detailHeights(){
  const a=tileNoise(11),b=tileNoise(12),c=tileNoise(13);
  const f=(n,u,v,p,o)=>fbm(n,u,v,p,o);
  const ring=(u,v)=>{ // maille rivetée : anneaux entrelacés
    let h=0;const N=8;const y0=v*N*1.5;for(let j=-1;j<=1;j++){const r=floor(y0)+j,cx=u*N+(r&1)*.5;
      for(let i=-1;i<=1;i++){const X=floor(cx)+i+.5,dx=cx-X,dy=(y0-r-.5)/1.15,l=hypot(dx,dy);
        const t=1-abs(l-.44)/.17;if(t>0)h=max(h,sqrt(t)*(.72+.28*(dy>0?1:.55)))}}return h};
  return[
    (u,v)=>{const s=40,x=u*s,y=v*s,k=(floor(x)+floor(y))&1,p=k?abs(sin(x*PI)):abs(sin(y*PI)); // laine tissée et froissée
      const w=f(b,u,v,2,2)*.35,r=1-abs(b((u+w)*6,(v+w*.6)*2,2)*2-1),q=1-abs(c((u-w)*8,(v+w)*4,4)*2-1);return[.20*p+.62*r*r+.42*q*q+.12*f(a,u,v,8,3),.30+.38*f(c,u,v,4,4)+.34*r]},
    (u,v)=>{const h=ring(u,v);return[h,.25+.75*h]},
    (u,v)=>{const w=f(a,u,v,12,4),k=abs(f(b,u,v,7,3)*2-1);return[.6*w+.5*min(k*3,1),.35+.65*f(c,u,v,5,5)]},
    (u,v)=>{const w=f(a,u,v,3,2)*.12;const h=.5*b((u+w)*64,v*4,64)*1+.5*c((u+w)*32,v*2,32);return[h*1.3,.25+.85*h]},
    (u,v)=>[.5*f(a,u,v,16,3),.72+.36*f(b,u,v,5,4)],
    (u,v)=>{const s=c(u*4,v*96,96)>.86?.25:0;return[.8*f(a,u,v,7,3)+s*.4,.62+.4*f(b,u,v,6,5)-s*.4]},
    (u,v)=>{const w=f(a,u,v,2,3),g=b(u*48+w*3,v*3,48),r=.5+.5*sin((u*9+w*2.2)*TAU);return[.6*g+.25*r,.4+.45*g+.25*r]},
    (u,v)=>{const N=7,y=v*N,r=floor(y),x=u*N*1.4+(r&1)*.5,fx=x-floor(x)-.5,fy=y-r;const e=1-smooth(.36,.5,abs(fx)),t=e*(1-smooth(.9,1,fy))*(.4+.6*fy);return[t*1.1,.35+.65*t]},
    (u,v)=>{const s=f(a,u,v,5,5),k=f(b,u,v,16,3);return[s*1.3+.5*k,.4+.7*f(c,u,v,4,5)]},
    (u,v)=>{const s=1-abs(f(a,u,v,4,5)*2-1);return[s*1.6+.4*f(b,u,v,16,3),.4+.7*f(c,u,v,6,4)]}]}
function* detailTexture(){
  const S=256,F=detailHeights(),t=gl.createTexture();
  gl.activeTexture(gl.TEXTURE0+UNITS.uDet);gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY,9,gl.RGBA8,S,S,F.length);
  const amp=[1.9,3.2,2,2.6,1.1,.9,2.2,3.4,3.2,3.4];
  for(let l=0;l<F.length;l++){
    const H=new Float32Array(S*S),W=new Float32Array(S*S),d=new Uint8Array(S*S*4);
    for(let y=0,i=0;y<S;y++)for(let x=0;x<S;x++,i++){const q=F[l](x/S,y/S);H[i]=q[0];W[i]=q[1]}
    for(let y=0,i=0;y<S;y++)for(let x=0;x<S;x++,i++){
      const g=(a,b)=>H[((b+S)%S)*S+(a+S)%S];
      const nx=(g(x-1,y)-g(x+1,y))*amp[l]*2.2,ny=(g(x,y-1)-g(x,y+1))*amp[l]*2.2,q=1/sqrt(nx*nx+ny*ny+1);
      d[i*4]=(nx*q*.5+.5)*255;d[i*4+1]=(ny*q*.5+.5)*255;d[i*4+2]=clamp(H[i])*255;d[i*4+3]=clamp(W[i])*255}
    gl.activeTexture(gl.TEXTURE0+UNITS.uDet);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,l,S,S,1,gl.RGBA,gl.UNSIGNED_BYTE,d);yield l/F.length}
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  const af=gl.getExtension('EXT_texture_filter_anisotropic');
  if(af)gl.texParameterf(gl.TEXTURE_2D_ARRAY,af.TEXTURE_MAX_ANISOTROPY_EXT,min(4,gl.getParameter(af.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  return t}
// ---- matières : [couche, échelle, rugosité, métal], [relief, teinte d'équipe, diffusion, -] ----
const MAT={SKIN:0,CLOTH:1,CLOTH2:2,MAIL:3,LEATHER:4,FUR:5,HAIR:6,IRON:7,WOOD:8,SCALE:9,EYE:10,GOLD:11,SHIELD:12,BANNER:13,ROCK:14,THATCH:15,PINE:16,EMBER:17};
const MATT=new Float32Array([
 4,5,.52,0,  .5,0,.3,0,     0,5.6,.92,0, .75,1,.12,0,    0,6.2,.9,0, .75,0,.12,0,    1,7,.42,.85, 1.25,0,0,0,
 2,4,.58,0,  .55,0,.05,0,    3,3.2,.95,0,1.3,0,.35,0,   3,4,.55,0, 1.2,0,.2,0,   5,3,.34,.95, .8,0,0,0,
 6,2.2,.7,0, .9,0,0,0,      7,4.2,.42,.8,1.2,0,0,0,    4,1,.12,0, 0,0,0,0,      5,3,.3,1, .7,0,0,0,
 6,1.6,.62,0,.9,0,0,0,      0,2,.9,0, .6,1,.5,0,       9,.45,.85,0,1.4,0,0,0,   3,.8,.95,0,1.6,0,.1,0,
 2,.8,.9,0,  1.2,0,.3,0,    9,1.1,.9,0,1.2,0,0,0]);
