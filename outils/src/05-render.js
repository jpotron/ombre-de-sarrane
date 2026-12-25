// ============================================================
// RENDU
// ============================================================
const PRESETS=[
 {id:'or',nom:'Fin d’après-midi',sun:[-.62,.42,-.52],sunC:[3.25,2.45,1.62],exp:.50,sky:[.40,.52,.74],fog:.0042,gnd:[.17,.14,.11],wet:0,fogC:[.60,.56,.54],scat:.8,wind:[.8,.4,.8],zen:[.115,.235,.46],cloud:.50,glow:[1.0,.52,.20],gi:.16,met:'or',nuit:.12,t:[1.02,1.0,.96],om:[.002,.006,.018],tk:.8,son:'jour'},
 {id:'nuit',nom:'Nuit de lune',sun:[.52,.60,-.50],sunC:[.40,.60,.98],exp:1.18,sky:[.062,.095,.175],fog:.0050,gnd:[.028,.032,.045],wet:.30,fogC:[.040,.058,.095],scat:.7,wind:[-.7,.5,.7],zen:[.008,.017,.045],cloud:.52,glow:[.7,.36,.14],gi:.05,met:'rien',nuit:1,t:[.98,1.0,1.08],om:[.002,.006,.018],tk:.8,son:'nuit'},
 {id:'aube',nom:'Brume de l’aube',sun:[.80,.21,-.40],sunC:[3.1,1.80,1.08],exp:.64,sky:[.36,.42,.56],fog:.0105,gnd:[.12,.11,.11],wet:.35,fogC:[.54,.45,.45],scat:.9,wind:[.5,.6,.4],zen:[.17,.25,.44],cloud:.46,glow:[1.1,.45,.25],gi:.28,met:'or',nuit:.4,t:[1.04,.99,.97],om:[.010,.006,.020],tk:.8,son:'jour'},
 {id:'orage',nom:'Orage',sun:[-.45,.62,-.42],sunC:[.80,.95,1.18],exp:1.12,sky:[.145,.180,.235],fog:.0120,gnd:[.055,.058,.064],wet:1,fogC:[.115,.140,.175],scat:.35,wind:[.9,-.4,1.8],zen:[.036,.050,.076],cloud:.18,glow:[.5,.4,.3],gi:.03,met:'pluie',rain:1,nuit:.85,t:[.97,1.01,1.05],om:[.0,.006,.014],tk:.8,son:'pluie'}];
const TIERS={
 haut:{px:1.9e6,ms:4,sh:1536,sv:4096,mur:1024,aniso:8,bloom:1,lod:[9,26],l0:8,fin:62,mou:75,low:0,met:220},
 moyen:{px:1.15e6,ms:4,sh:1024,sv:3072,mur:512,aniso:4,bloom:1,lod:[7,17],l0:5,fin:40,mou:52,low:0,met:120},
 bas:{px:.62e6,ms:0,sh:768,sv:2048,mur:512,aniso:2,bloom:0,lod:[4,12],l0:2,fin:24,mou:34,low:1,met:50}};
class Inst{constructor(st,cap){this.st=st;this.d=new Float32Array(st*cap);this.n=0;this.cap=cap}push(){if(this.n>=this.cap)return-1;return this.st*this.n++}}
const R={P:{},tier:'moyen',Q:TIERS.moyen,scale:1,W:0,H:0,preset:PRESETS[0],time:0};
const NROW=40,BONES=new Float32Array(NB*3*4*NROW);
const GIO=[-72,-1,-56],GIT=[144,32,126],GIN=[112,22,98]; // volume de lumière : origine, taille, résolution
function preparePools(){R.chars=ARCH.map(()=>[new Inst(12,16),new Inst(12,24),new Inst(12,32)]);R.shad=ARCH.map(()=>new Inst(12,28));R.rigid={};for(const k of ARMES)R.rigid[k]=new Inst(20,56);R.parts=new Inst(8,900);R.marks=new Inst(8,48);R.taches=new Inst(8,170);R.trail={d:new Float32Array(8*900),n:0};R.IB=new Float32Array(40000)}
function buildSet(lo){const P=R.P,d=lo?'#define LOWQ\n':'',s=lo?'L':'';if(P['skin'+s])return;P['ville'+s]=program(VS_VILLE,FS_VILLE,d);P['skin'+s]=program(VS_SKIN,FS_SURF,d);P['rigid'+s]=program(VS_RIGID,FS_SURF,d)}
function buildPrograms(){const P=R.P;buildSet(R.wantLow?1:0);P.villeSh=program(VS_VILLE_SH,FS_NONE);P.skinSh=program(VS_SKIN_SH,FS_NONE);P.rigidSh=program(VS_RIGID_SH,FS_NONE);P.sky=program(VS_FULL,FS_SKY);P.cote=program(VS_COTE,FS_COTE);P.eau=program(VS_EAU,FS_EAU);
  P.part=program(VS_PART,FS_PART);P.feu=program(VS_FEU,FS_FEU);P.met=program(VS_MET,FS_MET);P.trail=program(VS_TRAIL,FS_TRAIL);P.tache=program(VS_TACHE,FS_TACHE);P.mark=program(VS_MARK,FS_MARK);P.gi=program(VS_POST,FS_GI);
  P.down=program(VS_POST,FS_DOWN);P.blur=program(VS_POST,FS_BLUR);P.rays=program(VS_POST,FS_RAYS);P.final=program(VS_POST,FS_FINAL,'#define BLOOM\n');P.finalL=program(VS_POST,FS_FINAL)}
function tex2D(w,h,ifmt,fmt,type,filt,unit){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+(unit??7));gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,ifmt,w,h,0,fmt,type,null);
  for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,filt);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);return t}
const fbo=t=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);if(t)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return f};
function shadowTex(S,unit){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,S,S);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
  for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);return[t,f]}
function initTargets(){R.boneTex=tex2D(NB*3,NROW,gl.RGBA32F,gl.RGBA,gl.FLOAT,gl.NEAREST,UNITS.uBones);
  R.instB=gl.createBuffer();R.ubo=gl.createBuffer();R.uf=new Float32Array(160);R.flash=0;R.tens=0;gl.bindBuffer(gl.UNIFORM_BUFFER,R.ubo);gl.bufferData(gl.UNIFORM_BUFFER,640,gl.DYNAMIC_DRAW);gl.bindBufferBase(gl.UNIFORM_BUFFER,0,R.ubo);
  R.empty=gl.createVertexArray();R.pvao=gl.createVertexArray();R.trB=gl.createBuffer();R.tvao=gl.createVertexArray();gl.bindVertexArray(R.tvao);gl.bindBuffer(gl.ARRAY_BUFFER,R.trB);gl.bufferData(gl.ARRAY_BUFFER,R.trail.d.byteLength,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(0,4,gl.FLOAT,false,32,0);gl.vertexAttribPointer(1,4,gl.FLOAT,false,32,16);gl.bindVertexArray(null);
  R.giT=gl.createTexture();gl.activeTexture(gl.TEXTURE0+UNITS.uGI);gl.bindTexture(gl.TEXTURE_3D,R.giT);gl.texStorage3D(gl.TEXTURE_3D,1,gl.RGBA8,...GIN.map((v,i)=>GIN[[0,2,1][i]]));for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_3D,k,gl.LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_3D,k,gl.CLAMP_TO_EDGE);R.giF=gl.createFramebuffer()}
function setTier(n){R.tier=n;R.Q=TIERS[n];const Q=R.Q;buildSet(Q.low);for(const p of GLX.progs)if(!p.ready)finish(p);
  if(R.shTex){gl.deleteTexture(R.shTex);gl.deleteFramebuffer(R.shF)}if(R.svTex){gl.deleteTexture(R.svTex);gl.deleteFramebuffer(R.svF)}if(R.mur&&R.murS!==Q.mur){gl.deleteTexture(R.mur);R.mur=null}
  [R.shTex,R.shF]=shadowTex(Q.sh,0);[R.svTex,R.svF]=shadowTex(Q.sv,UNITS.uShS);if(!R.mur){murTexture(Q.mur);R.murS=Q.mur}R.W=0;resize();if(R.ville)eclaire(R.preset)}
function resize(){const w=innerWidth,h=innerHeight,Q=R.Q;document.documentElement.style.setProperty('--u',clamp(min(w,h)/400,.82,1.2).toFixed(3));const d=min(devicePixelRatio||1,3),k=min(1,sqrt(Q.px/(w*h*d*d))),W=max(2,round(w*d*k)),H=max(2,round(h*d*k));
  if(W===R.W&&H===R.H)return;R.W=cv.width=W;R.H=cv.height=H;for(const t of R.tmp||[])gl.deleteTexture(t);for(const f of R.tf||[])gl.deleteFramebuffer(f);for(const b of R.rb||[])gl.deleteRenderbuffer(b);
  const A=gl.RGBA,U=gl.UNSIGNED_BYTE;R.scT=tex2D(W,H,gl.RGBA8,A,U,gl.LINEAR);R.scF=fbo(R.scT);R.tmp=[R.scT];R.tf=[R.scF];const c=gl.createRenderbuffer(),z=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,z);
  if(Q.ms){gl.renderbufferStorageMultisample(gl.RENDERBUFFER,Q.ms,gl.DEPTH_COMPONENT24,W,H);gl.bindRenderbuffer(gl.RENDERBUFFER,c);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,Q.ms,gl.RGBA8,W,H);R.msF=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,R.msF);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,z);R.tf.push(R.msF)}
  else{gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,W,H);gl.bindFramebuffer(gl.FRAMEBUFFER,R.scF);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,z);R.msF=R.scF}R.rb=[c,z];
  if(Q.bloom){R.bw=max(2,W>>2);R.bh=max(2,H>>2);R.bT=[0,1,2,3].map(()=>tex2D(R.bw,R.bh,gl.RGBA8,A,U,gl.LINEAR));R.bF=R.bT.map(fbo);R.tmp.push(...R.bT);R.tf.push(...R.bF)}}
const useP=p=>{gl.useProgram(p.p);return p.u},bindT=(u,t)=>{gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t)};
function instAttribs(st,n,off){gl.bindBuffer(gl.ARRAY_BUFFER,R.instB);for(let i=0;i<n;i++){gl.enableVertexAttribArray(5+i);gl.vertexAttribPointer(5+i,4,gl.FLOAT,false,st*4,off+i*16);gl.vertexAttribDivisor(5+i,1)}}
function drawMesh(m,count){if(!count||!m.n)return;gl.drawElementsInstanced(gl.TRIANGLES,m.n,m.it,0,count);GLX.calls++;GLX.tris+=m.n/3*count}
const drawV=m=>{if(!m)return;gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.n,m.it,0);GLX.calls++;GLX.tris+=m.n/3};
const mV=new Float32Array(16),mP=new Float32Array(16),mVP=new Float32Array(16),mI=new Float32Array(16),mSV=new Float32Array(16),mSP=new Float32Array(16),mS=new Float32Array(16),mC=new Float32Array(16);
const s4=(u,o,a,b,d,e)=>{u[o]=a;u[o+1]=b;u[o+2]=d;u[o+3]=e};
// constantes communes à une ambiance
function constantes(pr){const u=R.uf,sl=1/hypot(...pr.sun),sx=pr.sun[0]*sl,sy=pr.sun[1]*sl,sz=pr.sun[2]*sl;R.S=[sx,sy,sz];s4(u,68,sx,sy,sz,1/R.Q.sh);s4(u,72,...pr.sunC,pr.exp);s4(u,76,...pr.sky,pr.fog);s4(u,80,...pr.gnd,pr.wet);s4(u,84,...pr.fogC,pr.scat);
  const wl=1/hypot(pr.wind[0],pr.wind[1]);s4(u,88,pr.wind[0]*wl,pr.wind[2]*(.8+.35*sin(R.time*.5)+.15*sin(R.time*1.7)),pr.wind[1]*wl,1/R.Q.sv);s4(u,92,...pr.zen,pr.cloud);s4(u,96,...pr.glow,pr.gi);s4(u,152,...GIO,pr.nuit);s4(u,156,1/GIT[0],1/GIT[1],1/GIT[2],-1.6)}
const envoie=()=>{gl.bindBuffer(gl.UNIFORM_BUFFER,R.ubo);gl.bufferSubData(gl.UNIFORM_BUFFER,0,R.uf)};
// ombres de toute la ville et lumière indirecte : une fois par ambiance
function eclaire(pr){R.preset=pr;constantes(pr);const[sx,sy,sz]=R.S,Q=R.Q,cx=0,cy=10,cz=8;M4.look(mSV,cx+sx*170,cy+sy*170,cz+sz*170,cx,cy,cz);let a=0,b=0,n0=1e9,n1=-1e9;for(const x of[-71,71])for(const y of[-2,34])for(const z of[-66,68]){const X=mSV[0]*x+mSV[4]*y+mSV[8]*z+mSV[12],Y=mSV[1]*x+mSV[5]*y+mSV[9]*z+mSV[13],Z=-(mSV[2]*x+mSV[6]*y+mSV[10]*z+mSV[14]);a=max(a,abs(X));b=max(b,abs(Y));n0=min(n0,Z);n1=max(n1,Z)}
  M4.ortho(mSP,a,b,max(1,n0-30),n1+10);M4.mul(mC,mSP,mSV);R.uf.set(mC,48);envoie();
  bindT(UNITS.uShS,null);gl.bindFramebuffer(gl.FRAMEBUFFER,R.svF);gl.viewport(0,0,Q.sv,Q.sv);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.8,4);gl.colorMask(false,false,false,false);gl.disable(gl.CULL_FACE);const U=useP(R.P.villeSh);gl.uniformMatrix4fv(U.uM,false,mC);for(const c of R.ville){drawV(c.gros);drawV(c.fin);drawV(c.mou)}gl.disable(gl.POLYGON_OFFSET_FILL);gl.colorMask(true,true,true,true);bindT(UNITS.uShS,R.svTex);
  // volume de lumière
  const L=new Float32Array(256),la=V.lampes.slice();if(la.length>64){la.sort((p,q)=>hypot(p[0],p[2]-6)-hypot(q[0],q[2]-6));la.length=64}la.forEach((l,i)=>L.set([l[0],l[1],l[2],l[3]*1.5],i*4));
  const G_=useP(R.P.gi);gl.uniform4fv(G_.uLp,L);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.bindVertexArray(R.empty);gl.bindFramebuffer(gl.FRAMEBUFFER,R.giF);gl.viewport(0,0,GIN[0],GIN[2]);gl.activeTexture(gl.TEXTURE0+UNITS.uGI);gl.bindTexture(gl.TEXTURE_3D,null);
  for(let k=0;k<GIN[1];k++){gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,R.giT,0,k);gl.uniform1f(G_.uYL,(k+.5)/GIN[1]*GIT[1]);gl.drawArrays(gl.TRIANGLES,0,3)}
  gl.activeTexture(gl.TEXTURE0+UNITS.uGI);gl.bindTexture(gl.TEXTURE_3D,R.giT);gl.enable(gl.DEPTH_TEST)}
const FR=new Float32Array(24);
function plans(m){for(let i=0;i<6;i++){const s=i&1?-1:1,r=i>>1;for(let k=0;k<4;k++)FR[i*4+k]=m[k*4+3]+s*m[k*4+r]}}
function voit(lo,hi){for(let i=0;i<5;i++){const a=FR[i*4],b=FR[i*4+1],c=FR[i*4+2];if(a*(a>0?hi[0]:lo[0])+b*(b>0?hi[1]:lo[1])+c*(c>0?hi[2]:lo[2])+FR[i*4+3]<0)return false}return true}
function render(S){const Q=R.Q,P=R.P,c=S.cam,pr=R.preset,lo=Q.low?'L':'';GLX.calls=0;GLX.tris=0;const rw=max(2,round(R.W*R.scale)),rh=max(2,round(R.H*R.scale)),u=R.uf;
  constantes(pr);const[sx,sy,sz]=R.S;M4.look(mV,c.x,c.y,c.z,c.tx,c.ty,c.tz,c.roll||0,1,0);M4.persp(mP,c.fov,rw/rh,.10,1500);M4.mul(mVP,mP,mV);M4.inv(mI,mVP);plans(mVP);
  let fx=c.tx-c.x,fz=c.tz-c.z;const fl=1/(hypot(fx,fz)||1),ext=Q.low?9:12.5;fx=S.focus[0]+fx*fl*ext*.40;fz=S.focus[2]+fz*fl*ext*.40;const fy=S.focus[1]+.5;
  M4.look(mSV,fx+sx*50,fy+sy*50,fz+sz*50,fx,fy,fz);M4.ortho(mSP,ext,ext,5,95);M4.mul(mS,mSP,mSV);{const h=Q.sh/2,ox=mS[12]*h,oy=mS[13]*h;mS[12]+=(round(ox)-ox)/h;mS[13]+=(round(oy)-oy)/h}
  u.set(mVP,0);u.set(mS,16);u.set(mI,32);s4(u,64,c.x,c.y,c.z,R.time);const ec=R.flash;if(ec>.01){u[76]+=ec*.55;u[77]+=ec*.65;u[78]+=ec*.85;u[84]+=ec*.25;u[85]+=ec*.30;u[86]+=ec*.38}u.set(S.push,100);
  {const L=V.lampes,t=R.time;for(const l of L)l[4]=hypot(l[0]-S.focus[0],l[1]-S.focus[1],l[2]-S.focus[2]);if(((R.lt=(R.lt||0)+1)&7)===1)L.sort((a,b)=>a[4]-b[4]);const sig=S.signal||0;for(let i=0;i<4;i++){const l=L[i];if(sig>0&&i===3){const p=V.pts.signal;s4(u,132+12,p[0],p[1]+1.7,p[2],sig*4*(.9+.1*sin(t*13)));continue}if(!l){s4(u,132+i*4,0,-99,0,0);continue}s4(u,132+i*4,l[0],l[1],l[2],l[3]*1.15*pr.nuit*(.9+.07*sin(t*7+l[0])+.05*sin(t*17+l[2]))*smooth(13,8,l[4]))}}
  s4(u,148,ec,pr.rain||0,R.tens,S.vue||0);envoie();
  gl.activeTexture(gl.TEXTURE0+UNITS.uBones);gl.bindTexture(gl.TEXTURE_2D,R.boneTex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,NB*3,NROW,gl.RGBA,gl.FLOAT,BONES);
  const IB=R.IB;let o=0;const put=I=>{if(o+I.n*I.st>IB.length)I.n=0;I.off=o*4;IB.set(I.d.subarray(0,I.n*I.st),o);o+=I.n*I.st};for(const a of R.chars)for(const b of a)put(b);for(const b of R.shad)put(b);for(const k in R.rigid)put(R.rigid[k]);put(R.parts);put(R.marks);put(R.taches);
  const fo=o*4;let nf=0;const F_=(x,y,z,s,t,p,h)=>{if(o+8>IB.length)return;IB.set([x,y,z,s,t,p,h,0],o);o+=8;nf++};for(const f of V.fumees)if(hypot(f[0]-c.x,f[2]-c.z)<75)for(let i=0;i<5;i++)F_(f[0],f[1],f[2],.62,1,i/5+fract(f[0]),1);
  if(S.signal>0){const p=V.pts.signal;for(let i=0;i<11;i++)F_(p[0]+sin(i*7)*.22,p[1]+1.05,p[2]+cos(i*5)*.22,.55*S.signal,0,i/11,1.5*S.signal);for(let i=0;i<8;i++)F_(p[0],p[1]+2.4,p[2],1.6,1,i/8,1)}
  gl.bindBuffer(gl.ARRAY_BUFFER,R.instB);gl.bufferData(gl.ARRAY_BUFFER,IB.subarray(0,o),gl.STREAM_DRAW);
  // --- ombres des personnages ---
  bindT(0,null);gl.bindFramebuffer(gl.FRAMEBUFFER,R.shF);gl.viewport(0,0,Q.sh,Q.sh);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.6,3);gl.colorMask(false,false,false,false);gl.disable(gl.CULL_FACE);
  useP(P.skinSh);ARCH.forEach((a,i)=>{const b=R.shad[i];if(!b.n)return;const m=R.war[i][1];gl.bindVertexArray(m.vao);instAttribs(12,3,b.off);drawMesh(m,b.n)});
  const rig=()=>{for(const k in R.rigid){const b=R.rigid[k];if(!b.n)continue;const m=R.wm[k];gl.bindVertexArray(m.vao);instAttribs(20,5,b.off);drawMesh(m,b.n)}};useP(P.rigidSh);rig();gl.disable(gl.POLYGON_OFFSET_FILL);gl.colorMask(true,true,true,true);
  // --- scène ---
  gl.bindFramebuffer(gl.FRAMEBUFFER,R.msF);gl.viewport(0,0,rw,rh);gl.clearColor(0,0,0,0);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);bindT(0,R.shTex);
  let U=useP(P['skin'+lo]);gl.uniform4fv(U.uMat,MATT);ARCH.forEach((a,i)=>{for(let l=0;l<3;l++){const b=R.chars[i][l];if(!b.n)continue;const m=R.war[i][l];gl.bindVertexArray(m.vao);instAttribs(12,3,b.off);drawMesh(m,b.n)}});
  U=useP(P['rigid'+lo]);gl.uniform4fv(U.uMat,MATT);rig();
  U=useP(P['ville'+lo]);gl.uniform4fv(U.uMv,VMT);const vis=[];for(const q of R.ville){if(!voit(q.lo,q.hi))continue;const dx=max(q.lo[0]-c.x,c.x-q.hi[0],0),dy=max(q.lo[1]-c.y,c.y-q.hi[1],0),dz=max(q.lo[2]-c.z,c.z-q.hi[2],0);q.d=hypot(dx,dy,dz);vis.push(q)}vis.sort((a,b)=>a.d-b.d);R.nvis=vis.length;
  gl.enable(gl.CULL_FACE);for(const q of vis){drawV(q.gros);if(q.d<Q.fin)drawV(q.fin)}gl.disable(gl.CULL_FACE);for(const q of vis)if(q.d<Q.mou)drawV(q.mou);
  useP(P.cote);gl.bindVertexArray(R.cote.vao);gl.drawElements(gl.TRIANGLES,R.cote.n,gl.UNSIGNED_SHORT,0);useP(P.eau);gl.bindVertexArray(R.eau.vao);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  gl.depthMask(false);useP(P.sky);gl.bindVertexArray(R.empty);gl.drawArrays(gl.TRIANGLES,0,3);GLX.calls+=3;
  // --- transparences ---
  gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(R.pvao);const strip=n=>{gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);GLX.calls++};
  if(R.taches.n){useP(P.tache);instAttribs(8,2,R.taches.off);strip(R.taches.n)}if(nf){useP(P.feu);instAttribs(8,2,fo);strip(nf)}
  if(R.trail.n){gl.bindBuffer(gl.ARRAY_BUFFER,R.trB);gl.bufferSubData(gl.ARRAY_BUFFER,0,R.trail.d.subarray(0,R.trail.n*8));useP(P.trail);gl.bindVertexArray(R.tvao);gl.drawArrays(gl.TRIANGLES,0,R.trail.n);gl.bindVertexArray(R.pvao);GLX.calls++}
  if(R.parts.n){useP(P.part);instAttribs(8,2,R.parts.off);strip(R.parts.n)}
  if(pr.met!=='rien'){U=useP(P.met);gl.uniform4f(U.uWea,pr.rain?2:1,0,rh,0);gl.bindVertexArray(R.empty);gl.drawArrays(pr.rain?gl.LINES:gl.POINTS,0,pr.rain?(Q.low?500:1200):Q.met);GLX.calls++}
  if(R.marks.n){U=useP(P.mark);gl.uniform4f(U.uRes,rw,rh,0,rh/420);gl.bindVertexArray(R.pvao);instAttribs(8,2,R.marks.off);gl.disable(gl.DEPTH_TEST);strip(R.marks.n);gl.enable(gl.DEPTH_TEST)}
  gl.disable(gl.BLEND);gl.depthMask(true);
  // --- résolution et post-traitement ---
  if(Q.ms){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,R.msF);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,R.scF);gl.blitFramebuffer(0,0,rw,rh,0,0,rw,rh,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT])}
  gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(R.empty);const ux=rw/R.W,uy=rh/R.H,tri=()=>gl.drawArrays(gl.TRIANGLES,0,3);let ray=0;
  if(Q.bloom){gl.viewport(0,0,R.bw,R.bh);U=useP(P.down);gl.uniform4f(U.uP,ux,uy,1.1/R.W,1.1/R.H);bindT(5,R.scT);gl.bindFramebuffer(gl.FRAMEBUFFER,R.bF[0]);tri();U=useP(P.blur);bindT(5,R.bT[0]);gl.uniform4f(U.uP,1.5/R.bw,0,0,0);gl.bindFramebuffer(gl.FRAMEBUFFER,R.bF[1]);tri();bindT(5,R.bT[1]);gl.uniform4f(U.uP,0,1.5/R.bh,0,0);gl.bindFramebuffer(gl.FRAMEBUFFER,R.bF[2]);tri();
    const qx=mVP[0]*sx+mVP[4]*sy+mVP[8]*sz,qy=mVP[1]*sx+mVP[5]*sy+mVP[9]*sz,qw=mVP[3]*sx+mVP[7]*sy+mVP[11]*sz;if(qw>.05){const X=qx/qw*.5+.5,Y=qy/qw*.5+.5;ray=smooth(1.6,.5,hypot(X-.5,Y-.5))*smooth(.05,.35,qw);if(ray>.01){U=useP(P.rays);bindT(5,R.bT[0]);gl.uniform4f(U.uP,X,Y,1,0);gl.bindFramebuffer(gl.FRAMEBUFFER,R.bF[3]);tri()}}bindT(6,R.bT[2]);bindT(7,R.bT[3])}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,R.W,R.H);U=useP(P[Q.bloom?'final':'finalL']);bindT(5,R.scT);gl.uniform4f(U.uP,ux,uy,0,0);gl.uniform4f(U.uQ,S.slow,S.hurt,S.fade,(R.time*60)%97);gl.uniform4f(U.uS,...pr.om,0);gl.uniform4f(U.uT,...pr.t,pr.tk);
  if(U.uR){const k=.055*ray/max(1,pr.sunC[0]*.35);gl.uniform4f(U.uR,pr.sunC[0]*k,pr.sunC[1]*k,pr.sunC[2]*k,0)}tri();bindT(5,null);bindT(6,null);bindT(7,null)}
const fract=x=>x-floor(x);
function simpleVAO(P,sz,I){const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,P,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,sz,gl.FLOAT,false,0,0);
  if(I){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW)}gl.bindVertexArray(null);return{vao,n:I?I.length:P.length/sz,it:gl.UNSIGNED_SHORT}}
