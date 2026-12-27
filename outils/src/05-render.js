// ============================================================
// RENDU
// ============================================================
// amb : réglages de l'image finale (moteur commun) : air [densité, hauteur, base, part], oeil [clarté visée, mini, maxi, vitesse], ton [fondu, contraste, couleurs, douceur], teintes des ombres et des clartés, halos, netteté, éclat du soleil
const PRESETS=[
 {id:'or',nom:'Fin d’après-midi',sun:[-.62,.42,-.52],sunC:[4.1,3.35,2.4],exp:.72,sky:[.42,.57,.86],fog:.0019,gnd:[.21,.18,.145],wet:0,fogC:[.43,.58,.85],scat:.8,wind:[.8,.4,.8],ciel:1,zen:[.055,.21,.74],cloud:.7,glow:[1.0,.52,.20],gi:.16,met:'or',nuit:.12,amb:{air:[.0002,75,.05,.5],oeil:[1.2,1.8,6.6,.22],ton:[1,2.65,1.26,.42],teinteO:[.92,.97,1.05],teinteC:[1.02,1,.97],halo:.05,net:.22,soleil:.45},son:'jour'},
 {id:'nuit',nom:'Nuit de lune',sun:[.52,.60,-.50],sunC:[.40,.60,.98],exp:1.18,sky:[.062,.095,.175],fog:.0050,gnd:[.028,.032,.045],wet:.30,fogC:[.040,.058,.095],scat:.7,wind:[-.7,.5,.7],ciel:1,zen:[.006,.013,.036],cloud:.9,glow:[.7,.36,.14],gi:.05,met:'rien',nuit:1,amb:{air:[.0020,60,.05,.5],oeil:[.36,1.6,4.6,.12],ton:[1,2.5,1.08,.42],teinteO:[.86,.95,1.10],teinteC:[1.02,1,.98],halo:.08,net:.2,soleil:0},son:'nuit'},
 {id:'aube',nom:'Brume de l’aube',sun:[.80,.21,-.40],sunC:[3.1,1.80,1.08],exp:.72,sky:[.36,.42,.56],fog:.0085,gnd:[.12,.11,.11],wet:.35,fogC:[.50,.42,.42],scat:.9,wind:[.5,.6,.4],ciel:0,zen:[.70,.68,.74],cloud:.46,glow:[1.1,.45,.25],gi:.28,met:'or',nuit:.4,amb:{air:[.0009,60,.05,.7],oeil:[.76,1.8,6.2,.2],ton:[1,2.45,1.2,.42],teinteO:[.92,.96,1.06],teinteC:[1.03,1,.97],halo:.07,net:.22,soleil:.5},son:'jour'},
 {id:'orage',nom:'Orage',sun:[-.45,.62,-.42],sunC:[.80,.95,1.18],exp:1.05,sky:[.145,.180,.235],fog:.0070,gnd:[.055,.058,.064],wet:1,fogC:[.100,.125,.160],scat:.35,wind:[.9,-.4,1.8],ciel:1,zen:[.026,.038,.062],cloud:1,glow:[.5,.4,.3],gi:.03,met:'pluie',rain:1,nuit:.85,amb:{air:[.0008,60,.05,.4],oeil:[.66,2,7,.18],ton:[1,2.65,1.12,.5],teinteO:[.90,.98,1.06],teinteC:[1,1,1],halo:.06,net:.22,soleil:0},son:'pluie'}];
// quatre niveaux, choisis d'après la puce graphique ou dans les réglages. h : finesse (plus petit côté, en points) ; msaa : bords lissés ; ombre, petite, corps : cartes d'ombre de la ville et des personnages ;
// direct : pas de copie de l'image (aucun reflet) ; douce : ombres qui s'adoucissent ; creuse : joints et pavés creusés ; miroir : reflets ; rayons : lumière dans l'air ; fin, mou : distance des petits détails et des feuillages ; low : matières allégées
const NIVEAUX={
 leger:{mat:512,heros:1024,aniso:2,ciel:2048,h:560,msaa:0,direct:1,ombre:2048,petite:1024,corps:1,rayons:0,net:1,lod:[4,12],l0:2,fin:24,mou:34,low:1,met:50},
 moyen:{mat:1024,heros:2048,aniso:4,ciel:4096,h:760,msaa:2,ombre:4096,petite:1536,corps:1,rayons:8,net:1,lod:[7,17],l0:5,fin:42,mou:54,low:0,met:120},
 beau:{mat:1024,heros:2048,aniso:8,ciel:4096,creuse:1,miroir:1,h:1000,msaa:4,ombre:4096,douce:1,petite:1536,corps:2,rayons:12,net:1,lod:[9,26],l0:8,fin:62,mou:75,low:0,met:220},
 ultra:{mat:1024,heros:2048,aniso:12,ciel:4096,creuse:1,miroir:1,h:1440,msaa:4,ombre:4096,douce:1,petite:2048,corps:2,rayons:18,net:1,lod:[12,32],l0:10,fin:85,mou:100,low:0,met:260}};
const NOMS=['leger','moyen','beau','ultra'];
class Inst{constructor(st,cap){this.st=st;this.d=new Float32Array(st*cap);this.n=0;this.cap=cap}push(){if(this.n>=this.cap)return-1;return this.st*this.n++}}
const R={P:{},tier:'moyen',Q:NIVEAUX.moyen,scale:1,preset:PRESETS[0],time:0,saut:true,amb:{air:[0,60,.02,.7],oeil:[1,.5,2,.2],ton:[1,2.5,1.2,.4],teinteO:[1,1,1],teinteC:[1,1,1],halo:.05,net:.2}};
const NROW=40,BONES=new Float32Array(NB*3*4*NROW);
const GIO=[-72,-1,-56],GIT=[144,32,126],GIN=[112,22,98]; // volume de lumière : origine, taille, résolution
function preparePools(){R.chars=ARCH.map(()=>[new Inst(12,16),new Inst(12,24),new Inst(12,32)]);R.shad=ARCH.map(()=>new Inst(12,28));R.rigid={};for(const k of ARMES)R.rigid[k]=new Inst(20,56);R.parts=new Inst(8,900);R.marks=new Inst(8,48);R.taches=new Inst(8,170);R.trail={d:new Float32Array(8*900),n:0};R.IB=new Float32Array(40000)}
function buildPrograms(){const P=R.P,Q=R.Q,d=Q.low?'#define LOWQ\n':'';GLX.defs='#define CORPS_OMBRE\n#define NB_CORPS '+Q.corps+'\n#define BIAIS_CORPS .0011\n#define BIAIS_FIXE .00025\n#define DECALE '+(Q.ombre>2048?'1.7':'2.6')+'\n'+(Q.douce?'#define DOUCE\n':'')+(Q.low?'#define UNE\n#define CORPS_UNE\n':'')+(Q.creuse?'#define CREUSE\n':'')+(Q.miroir&&!Q.direct?'#define MIROIR\n':'')+(Q.msaa?'#define LISSE\n':'');
  P.ville=program(VS_VILLE,FS_VILLE,d);P.mou=program(VS_VILLE,FS_VILLE,d+'#define MOU\n#undef CREUSE\n#undef MIROIR\n#undef DOUCE\n#undef UNE\n#define UNE\n#undef CORPS_UNE\n#define CORPS_UNE\n');P.skin=program(VS_SKIN,FS_SURF,d);P.heros=program(VS_SKIN,FS_SURF,d+'#define ATLAS\n');P.rigid=program(VS_RIGID,FS_SURF,d);P.villeSh=program(VS_VILLE_SH,FS_NONE);P.mouSh=program(VS_VILLE_SH,FS_MOU_SH);P.skinSh=program(VS_SKIN_SH,FS_NONE);P.rigidSh=program(VS_RIGID_SH,FS_NONE);
  P.sky=program(VS_FULL,FS_SKY,d);P.cote=program(VS_COTE,FS_COTE,d);P.skyB=program(VS_FULL,FS_SKY,'#define BRUT\n');P.coteB=program(VS_COTE,FS_COTE,'#define BRUT\n');P.eau=program(VS_EAU,FS_EAU,d);
  P.part=program(VS_PART,FS_PART,d);P.feu=program(VS_FEU,FS_FEU,d);P.met=program(VS_MET,FS_MET);P.trail=program(VS_TRAIL,FS_TRAIL);P.tache=program(VS_TACHE,FS_TACHE,d);P.mark=program(VS_MARK,FS_MARK);P.gi=program(VS_POST,FS_GI);
  R.e=new Ecran(GP,Q,R.amb,['VITESSE','MAL','SOLEIL','SOLEIL_VU']);R.om=new Ombres(GP,Q,{petite:Q.petite,corps:Q.corps})}
function tex2D(w,h,ifmt,fmt,type,filt,unit){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+(unit??7));gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,ifmt,w,h,0,fmt,type,null);
  for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,filt);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);return t}
function initTargets(){R.boneTex=tex2D(NB*3,NROW,gl.RGBA32F,gl.RGBA,gl.FLOAT,gl.NEAREST,UNITS.uBones);
  R.instB=gl.createBuffer();R.ubo=gl.createBuffer();R.uf=new Float32Array(144);R.flash=0;R.tens=0;gl.bindBuffer(gl.UNIFORM_BUFFER,R.ubo);gl.bufferData(gl.UNIFORM_BUFFER,576,gl.DYNAMIC_DRAW);gl.bindBufferBase(gl.UNIFORM_BUFFER,0,R.ubo);
  R.empty=gl.createVertexArray();R.pvao=gl.createVertexArray();R.trB=gl.createBuffer();R.tvao=gl.createVertexArray();gl.bindVertexArray(R.tvao);gl.bindBuffer(gl.ARRAY_BUFFER,R.trB);gl.bufferData(gl.ARRAY_BUFFER,R.trail.d.byteLength,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(0,4,gl.FLOAT,false,32,0);gl.vertexAttribPointer(1,4,gl.FLOAT,false,32,16);gl.bindVertexArray(null);
  R.giT=gl.createTexture();gl.activeTexture(gl.TEXTURE0+UNITS.uGI);gl.bindTexture(gl.TEXTURE_3D,R.giT);gl.texStorage3D(gl.TEXTURE_3D,1,gl.RGBA8,...GIN.map((v,i)=>GIN[[0,2,1][i]]));for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_3D,k,gl.LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_3D,k,gl.CLAMP_TO_EDGE);R.giF=gl.createFramebuffer()}
// niveau de qualité : fixé au chargement (en changer recharge la page)
function choisirNiveau(){const an={bas:'leger',haut:'beau'},w=store.get('qual','auto'),q=new URLSearchParams(location.search).get('q'),c=NOMS.includes(q)?q:an[w]||w;R.choix=NOMS.includes(c)?c:'auto';
  R.tier=R.choix==='auto'?NOMS[min(niveauPuce(GP.puce),store.get('plafond',3))]:R.choix;const Q=R.Q={...NIVEAUX[R.tier]};Q.msaa=min(Q.msaa,GP.msaaMax);
  for(const x of(new URLSearchParams(location.search).get('regl')||'').split(',')){const[k,v]=x.split(':');if(k in NIVEAUX.ultra)Q[k]=+v}} // ?regl=nom:valeur,… : essais de réglages
function resize(){document.documentElement.style.setProperty('--u',clamp(min(innerWidth,innerHeight)/400,.82,1.2).toFixed(3));if(R.e.tailles(R.scale))R.saut=true}
// matières, ciels et feuillages photographiés (outils/atelier) ; chaque relief est rangé en quatre quarts : pente x, pente y, rugosité, hauteur
async function chargePhotos(pas){const Q=R.Q,n=Q.mat,L=PHOTOS.length,T=gl.TEXTURE_2D_ARRAY,u=x=>'donnees/mat/'+x+'.webp',op={premultiplyAlpha:'none',colorSpaceConversion:'none'};gl.activeTexture(gl.TEXTURE0);
  const cou=GP.pile(n,L,true,Q.aniso),rel=GP.pile(n,L,false,min(Q.aniso,8)),fu=GP.prog(src(PLEIN_V),src(FUSION_F),'fusion'),fb=gl.createFramebuffer();
  const ciel=async nom=>{const b=await(await fetch(u(nom))).blob();return createImageBitmap(b,{...op,resizeWidth:Q.ciel,resizeHeight:Q.ciel/4,resizeQuality:'high'})};
  const Ci=PHOTOS.map(x=>Promise.all([GP.image(u(x+'-c'),n),GP.image(u(x+'-d'))])),Cl=['ciel-soir','ciel-nues'].map(ciel),Br=GP.image(u('feuilles'));
  for(let i=0;i<L;i++){const[c,d]=await Ci[i];gl.activeTexture(gl.TEXTURE0);gl.bindTexture(T,cou);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texSubImage3D(T,0,0,0,i,n,n,1,gl.RGBA,gl.UNSIGNED_BYTE,c);c.close();
    const t=GP.tex(d,{mip:false});gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,rel,0,i);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);GP.plein(GP.fini(fu),{f:fb,w:n,h:n},{uA:t,uB:t},U=>gl.uniform1i(U.uMode,1));gl.deleteTexture(t);pas((i+1)/(L+3))}
  gl.deleteFramebuffer(fb);gl.activeTexture(gl.TEXTURE0+UNITS.uMon);gl.bindTexture(T,cou);gl.generateMipmap(T);gl.activeTexture(gl.TEXTURE0+UNITS.uMonN);gl.bindTexture(T,rel);gl.generateMipmap(T);gl.activeTexture(gl.TEXTURE0);
  R.ciels=(await Promise.all(Cl)).map(im=>GP.tex(im,{rep:1,repY:false}));pas((L+2)/(L+3));R.bra=GP.tex(await Br);
  R.env=gl.createTexture();gl.activeTexture(gl.TEXTURE0+UNITS.uEnv);gl.bindTexture(gl.TEXTURE_CUBE_MAP,R.env);gl.texStorage2D(gl.TEXTURE_CUBE_MAP,8,GP.HDR,128,128);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_CUBE_MAP,k,v);R.envF=GP.cible(128,128,GP.HDR,{prof:'tampon'});pas(1)}
// vue tout autour de la ville : elle donne la lumière et les reflets ; refaite à chaque changement d'ambiance
const FACES=[[1,0,0,0,-1,0],[-1,0,0,0,-1,0],[0,1,0,0,0,1],[0,-1,0,0,0,-1],[0,0,1,0,-1,0],[0,0,-1,0,-1,0]];
function faireAutour(u){const v=u.slice(),A=new Float32Array(16),B=new Float32Array(16),C=new Float32Array(16),I=new Float32Array(16),y=14;M4.persp(B,PI/2,1,.5,2500);v[48]=0;v[49]=y;v[50]=0;v[132]=0;gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
  FACES.forEach((f,i)=>{M4.look(A,0,y,0,f[0],y+f[1],f[2],f[3],f[4],f[5]);M4.mul(C,B,A);M4.inv(I,C);v.set(C,0);v.set(I,32);gl.bindBuffer(gl.UNIFORM_BUFFER,R.ubo);gl.bufferSubData(gl.UNIFORM_BUFFER,0,v);gl.bindFramebuffer(gl.FRAMEBUFFER,R.envF.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,R.env,0);gl.viewport(0,0,128,128);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.depthMask(false);useP(R.P.skyB);gl.bindVertexArray(R.empty);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthMask(true);useP(R.P.coteB);gl.bindVertexArray(R.cote.vao);gl.drawElements(gl.TRIANGLES,R.cote.n,gl.UNSIGNED_SHORT,0)});
  gl.activeTexture(gl.TEXTURE0+UNITS.uEnv);gl.bindTexture(gl.TEXTURE_CUBE_MAP,R.env);gl.generateMipmap(gl.TEXTURE_CUBE_MAP);gl.bufferSubData(gl.UNIFORM_BUFFER,0,u)}
const useP=p=>{gl.useProgram(p.p);return p.u},bindT=(u,t)=>{gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t)};
function instAttribs(st,n,off){gl.bindBuffer(gl.ARRAY_BUFFER,R.instB);for(let i=0;i<n;i++){gl.enableVertexAttribArray(5+i);gl.vertexAttribPointer(5+i,4,gl.FLOAT,false,st*4,off+i*16);gl.vertexAttribDivisor(5+i,1)}}
function drawMesh(m,count){if(!count||!m.n)return;gl.drawElementsInstanced(gl.TRIANGLES,m.n,m.it,0,count);GLX.calls++;GLX.tris+=m.n/3*count}
const drawV=m=>{if(!m)return;gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.n,m.it,0);GLX.calls++;GLX.tris+=m.n/3};
const mV=new Float32Array(16),mP=new Float32Array(16),mVP=new Float32Array(16),mVA=new Float32Array(16),mI=new Float32Array(16),mSV=new Float32Array(16),mSP=new Float32Array(16),mO=[new Float32Array(16),new Float32Array(16)];
const s4=(u,o,a,b,d,e)=>{u[o]=a;u[o+1]=b;u[o+2]=d;u[o+3]=e};
// carte d'ombre des personnages : carré de r mètres autour d'un point, calé sur les points de la carte pour que l'ombre ne tremble pas
function boiteOmbre(o,s,x,y,z,r,n){M4.look(mSV,x+s[0]*40,y+s[1]*40,z+s[2]*40,x,y,z);M4.ortho(mSP,r,r,12,68);M4.mul(o,mSP,mSV);const h=n/2;o[12]+=(round(o[12]*h)-o[12]*h)/h;o[13]+=(round(o[13]*h)-o[13]*h)/h;return o}
// constantes communes à une ambiance
function constantes(pr){const u=R.uf,sl=1/hypot(...pr.sun),sx=pr.sun[0]*sl,sy=pr.sun[1]*sl,sz=pr.sun[2]*sl;R.S=[sx,sy,sz];s4(u,52,sx,sy,sz,pr.ciel);s4(u,56,...pr.sunC,pr.exp);s4(u,60,...pr.sky,pr.fog+(R.brume?.0075:0));s4(u,64,...pr.gnd,pr.wet);s4(u,68,...pr.fogC,pr.scat);
  const wl=1/hypot(pr.wind[0],pr.wind[1]);s4(u,72,pr.wind[0]*wl,pr.wind[2]*(.8+.35*sin(R.time*.5)+.15*sin(R.time*1.7)),pr.wind[1]*wl,0);s4(u,76,...pr.zen,pr.cloud);s4(u,80,...pr.glow,pr.gi);s4(u,136,...GIO,pr.nuit);s4(u,140,1/GIT[0],1/GIT[1],1/GIT[2],-1.6)}
const envoie=()=>{gl.bindBuffer(gl.UNIFORM_BUFFER,R.ubo);gl.bufferSubData(gl.UNIFORM_BUFFER,0,R.uf)};
// ombres de toute la ville, lumière indirecte et reflets du ciel : une fois par ambiance
function eclaire(pr){R.preset=pr;R.saut=true;constantes(pr);u_nul();envoie();const s=R.S,om=R.om,ce=[0,12,2];bindT(UNITS.uCiel,R.ciels[pr.ciel]);bindT(UNITS.uBra,R.bra);
  {const l=hypot(s[0],s[2]),X=[s[2]/l,0,-s[0]/l],Y=[s[1]*X[2],s[2]*X[0]-s[0]*X[2],-s[1]*X[0]];let a=0,z=0;for(const x of[-71,71])for(const y of[-3,34])for(const w of[-66,68]){const d=[x-ce[0],y-ce[1],w-ce[2]],p=v=>abs(d[0]*v[0]+d[1]*v[1]+d[2]*v[2]);a=max(a,p(X),p(Y));z=max(z,p(s))}
   om.fixe(s,ce,a+1,z+12,VP=>{let U=useP(R.P.villeSh);gl.uniformMatrix4fv(U.uM,false,VP);for(const c of R.ville){drawV(c.gros);drawV(c.fin)}U=useP(R.P.mouSh);gl.uniformMatrix4fv(U.uM,false,VP);for(const c of R.ville)drawV(c.mou)})}
  // volume de lumière
  const L=new Float32Array(256),la=V.lampes.slice();if(la.length>64){la.sort((p,q)=>hypot(p[0],p[2]-6)-hypot(q[0],q[2]-6));la.length=64}la.forEach((l,i)=>L.set([l[0],l[1],l[2],l[3]*1.5],i*4));
  const G_=useP(R.P.gi);gl.uniform4fv(G_.uLp,L);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.bindVertexArray(R.empty);gl.bindFramebuffer(gl.FRAMEBUFFER,R.giF);gl.viewport(0,0,GIN[0],GIN[2]);gl.activeTexture(gl.TEXTURE0+UNITS.uGI);gl.bindTexture(gl.TEXTURE_3D,null);
  for(let k=0;k<GIN[1];k++){gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,R.giT,0,k);gl.uniform1f(G_.uYL,(k+.5)/GIN[1]*GIT[1]);gl.drawArrays(gl.TRIANGLES,0,3)}
  gl.activeTexture(gl.TEXTURE0+UNITS.uGI);gl.bindTexture(gl.TEXTURE_3D,R.giT);faireAutour(R.uf);gl.enable(gl.DEPTH_TEST)}
const u_nul=()=>{s4(R.uf,48,0,14,0,R.time);s4(R.uf,132,0,0,0,0)};
const FR=new Float32Array(24);
function plans(m){for(let i=0;i<6;i++){const s=i&1?-1:1,r=i>>1;for(let k=0;k<4;k++)FR[i*4+k]=m[k*4+3]+s*m[k*4+r]}}
function voit(lo,hi){for(let i=0;i<5;i++){const a=FR[i*4],b=FR[i*4+1],c=FR[i*4+2];if(a*(a>0?hi[0]:lo[0])+b*(b>0?hi[1]:lo[1])+c*(c>0?hi[2]:lo[2])+FR[i*4+3]<0)return false}return true}
function render(S){const Q=R.Q,P=R.P,c=S.cam,pr=R.preset,E=R.e,om=R.om,rw=E.W,rh=E.H,u=R.uf;GLX.calls=0;GLX.tris=0;mVA.set(mVP);
  constantes(pr);const[sx,sy,sz]=R.S;M4.look(mV,c.x,c.y,c.z,c.tx,c.ty,c.tz,c.roll||0,1,0);M4.persp(mP,c.fov,rw/rh,.10,1500);M4.mul(mVP,mP,mV);M4.inv(mI,mVP);plans(mVP);
  if(hypot(c.x-u[48],c.y-u[49],c.z-u[50])>4)R.saut=true;if(R.saut)mVA.set(mVP); // la caméra a changé de place d'un coup : pas de reflet de l'ancienne image
  const fx=c.tx-c.x,fz=c.tz-c.z,fl=1/(hypot(fx,fz)||1);
  u.set(mVP,0);u.set(mVA,16);u.set(mI,32);s4(u,48,c.x,c.y,c.z,R.time);const ec=R.flash;if(ec>.01){u[60]+=ec*.55;u[61]+=ec*.65;u[62]+=ec*.85;u[68]+=ec*.25;u[69]+=ec*.30;u[70]+=ec*.38}u.set(S.push,84);
  {const L=V.lampes,t=R.time;for(const l of L)l[4]=hypot(l[0]-S.focus[0],l[1]-S.focus[1],l[2]-S.focus[2]);if(((R.lt=(R.lt||0)+1)&7)===1)L.sort((a,b)=>a[4]-b[4]);const sig=S.signal||0;for(let i=0;i<4;i++){const l=L[i];if(sig>0&&i===3){const p=V.pts.signal;s4(u,116+12,p[0],p[1]+1.7,p[2],sig*4*(.9+.1*sin(t*13)));continue}if(!l){s4(u,116+i*4,0,-99,0,0);continue}s4(u,116+i*4,l[0],l[1],l[2],l[3]*1.15*pr.nuit*(.9+.07*sin(t*7+l[0])+.05*sin(t*17+l[2]))*smooth(13,8,l[4]))}}
  s4(u,132,ec,pr.rain||0,R.tens,S.vue||0);envoie();bindT(UNITS.uCiel,R.ciels[pr.ciel]);bindT(UNITS.uBra,R.bra);
  gl.activeTexture(gl.TEXTURE0+UNITS.uBones);gl.bindTexture(gl.TEXTURE_2D,R.boneTex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,NB*3,NROW,gl.RGBA,gl.FLOAT,BONES);
  const IB=R.IB;let o=0;const put=I=>{if(o+I.n*I.st>IB.length)I.n=0;I.off=o*4;IB.set(I.d.subarray(0,I.n*I.st),o);o+=I.n*I.st};for(const a of R.chars)for(const b of a)put(b);for(const b of R.shad)put(b);for(const k in R.rigid)put(R.rigid[k]);put(R.parts);put(R.marks);put(R.taches);
  const fo=o*4;let nf=0;const F_=(x,y,z,s,t,p,h)=>{if(o+8>IB.length)return;IB.set([x,y,z,s,t,p,h,0],o);o+=8;nf++};for(const f of V.fumees)if(hypot(f[0]-c.x,f[2]-c.z)<75)for(let i=0;i<5;i++)F_(f[0],f[1],f[2],.62,1,i/5+fract(f[0]),1);
  if(S.signal>0){const p=V.pts.signal;for(let i=0;i<11;i++)F_(p[0]+sin(i*7)*.22,p[1]+1.05,p[2]+cos(i*5)*.22,.55*S.signal,0,i/11,1.5*S.signal);for(let i=0;i<8;i++)F_(p[0],p[1]+2.4,p[2],1.6,1,i/8,1)}
  gl.bindBuffer(gl.ARRAY_BUFFER,R.instB);gl.bufferData(gl.ARRAY_BUFFER,IB.subarray(0,o),gl.STREAM_DRAW);
  // --- ombres des personnages : une ou deux cartes fines, à chaque image ---
  const rig=()=>{for(const k in R.rigid){const b=R.rigid[k];if(!b.n)continue;const m=R.wm[k];gl.bindVertexArray(m.vao);instAttribs(20,5,b.off);drawMesh(m,b.n)}};
  {const vol=VP=>{gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.4,2.5);let U=useP(P.skinSh);gl.uniformMatrix4fv(U.uOVP,false,VP);ARCH.forEach((a,i)=>{const b=R.shad[i];if(!b.n)return;const m=R.war[i][1];gl.bindVertexArray(m.vao);instAttribs(12,3,b.off);drawMesh(m,b.n)});U=useP(P.rigidSh);gl.uniformMatrix4fv(U.uOVP,false,VP);rig();gl.disable(gl.POLYGON_OFFSET_FILL)};
   om.mobiles((Q.corps>1?[[5,1.6],[16,7.5]]:[[Q.low?10:14,Q.low?4:6]]).map(([r,d],i)=>[boiteOmbre(mO[i],R.S,S.focus[0]+fx*fl*d,S.focus[1]+.5,S.focus[2]+fz*fl*d,r,Q.petite),vol]))}
  // --- scène ---
  E.debut();gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,1);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);gl.disable(gl.CULL_FACE);
  for(const[n,t,s]of[['uOmS',om.omS.t,om.eCmp],['uOmH',om.omH.t,null],['uOmB',om.omS.t,om.eLit],['uOmD',om.omD.t,om.eCmp]]){bindT(UNITS[n],t);gl.bindSampler(UNITS[n],s)}
  bindT(UNITS.uCiel,R.ciels[pr.ciel]);bindT(UNITS.uBra,R.bra);if(!Q.direct){bindT(UNITS.uAvant,E.sc.t);bindT(UNITS.uProfA,E.sc.z)}
  const proj=[-mP[14],mP[10],0,0],met=p=>{const U=useP(p);if(U.uOmM){gl.uniformMatrix4fv(U.uOmM,false,om.VO);gl.uniform4fv(U.uOmK,om.K)}if(U.uOmN){gl.uniformMatrix4fv(U.uOmN,false,om.VOd);gl.uniform1f(U.uOmDOn,om.on)}if(U.uProj)gl.uniform4fv(U.uProj,proj);return U};
  let U;if(R.heros){bindT(UNITS.uAc,R.hc);bindT(UNITS.uAd,R.hd);U=met(P.heros);gl.uniform4fv(U.uMat,MATT);const b=R.chars[0][0];if(b.n){const m=R.war[0][0];gl.bindVertexArray(m.vao);instAttribs(12,3,b.off);drawMesh(m,b.n)}}
  U=met(P.skin);gl.uniform4fv(U.uMat,MATT);ARCH.forEach((a,i)=>{if(!i&&R.heros)return;for(let l=0;l<3;l++){const b=R.chars[i][l];if(!b.n)continue;const m=R.war[i][l];gl.bindVertexArray(m.vao);instAttribs(12,3,b.off);drawMesh(m,b.n)}});
  U=met(P.rigid);gl.uniform4fv(U.uMat,MATT);rig();
  const vis=[];for(const q of R.ville){if(!voit(q.lo,q.hi))continue;const dx=max(q.lo[0]-c.x,c.x-q.hi[0],0),dy=max(q.lo[1]-c.y,c.y-q.hi[1],0),dz=max(q.lo[2]-c.z,c.z-q.hi[2],0);q.d=hypot(dx,dy,dz);vis.push(q)}vis.sort((a,b)=>a.d-b.d);R.nvis=vis.length;
  U=met(P.ville);gl.uniform4fv(U.uMv,VMT);gl.uniform4fv(U.uMk,VMK);gl.enable(gl.CULL_FACE);for(const q of vis){drawV(q.gros);if(q.d<Q.fin)drawV(q.fin)}gl.disable(gl.CULL_FACE);
  U=met(P.mou);gl.uniform4fv(U.uMv,VMT);gl.uniform4fv(U.uMk,VMK);if(Q.msaa)gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);for(const q of vis){if(q.d<Q.mou)drawV(q.mou);if(q.d<Q.mou*.28)drawV(q.duv)}gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  met(P.cote);gl.bindVertexArray(R.cote.vao);gl.drawElements(gl.TRIANGLES,R.cote.n,gl.UNSIGNED_SHORT,0);met(P.eau);gl.bindVertexArray(R.eau.vao);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  gl.depthMask(false);met(P.sky);gl.bindVertexArray(R.empty);gl.drawArrays(gl.TRIANGLES,0,3);GLX.calls+=3;
  // --- transparences ---
  gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(R.pvao);const strip=n=>{gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);GLX.calls++};
  if(R.taches.n){met(P.tache);instAttribs(8,2,R.taches.off);strip(R.taches.n)}if(nf){met(P.feu);instAttribs(8,2,fo);strip(nf)}
  if(R.trail.n){gl.bindBuffer(gl.ARRAY_BUFFER,R.trB);gl.bufferSubData(gl.ARRAY_BUFFER,0,R.trail.d.subarray(0,R.trail.n*8));met(P.trail);gl.bindVertexArray(R.tvao);gl.drawArrays(gl.TRIANGLES,0,R.trail.n);gl.bindVertexArray(R.pvao);GLX.calls++}
  if(R.parts.n){met(P.part);instAttribs(8,2,R.parts.off);strip(R.parts.n)}
  if(pr.met!=='rien'){U=met(P.met);gl.uniform4f(U.uWea,pr.rain?2:1,0,rh,0);gl.bindVertexArray(R.empty);gl.drawArrays(pr.rain?gl.LINES:gl.POINTS,0,pr.rain?(Q.low?500:1200):Q.met);GLX.calls++}
  gl.disable(gl.BLEND);gl.depthMask(true);E.lisse();
  // --- image finale (moteur commun) : œil, halos, rayons, couleurs ; ralenti et blessure par-dessus ---
  const a=R.amb,b=pr.amb,sl=S.slow,mix3=(p,q,k)=>p.map((v,i)=>lerp(v,q[i],k));
  a.air=b.air;a.oeil=b.oeil;a.halo=b.halo;a.net=b.net;a.ton=[b.ton[0]*S.fade*S.fade,b.ton[1]*(1+.04*sl),b.ton[2]*lerp(1,.50,sl),b.ton[3]+.35*sl];a.teinteO=mix3(b.teinteO,[.72,.95,1.14],sl*.7);a.teinteC=mix3(b.teinteC,[.90,1,1.07],sl*.6);
  let so=null;{const v=mVP,w=v[3]*sx+v[7]*sy+v[11]*sz;if(w>0&&b.soleil){const X=(v[0]*sx+v[4]*sy+v[8]*sz)/w,Y=(v[1]*sx+v[5]*sy+v[9]*sz)/w,k=clamp((1.35-max(abs(X),abs(Y)))/.45)*b.soleil*S.fade;if(k>.003)so=[X*.5+.5,Y*.5+.5,k]}}
  E.fin({VP:mVP,proj,cam:[c.x,c.y,c.z],dt:S.dt||1/60,saut:R.saut,ombre:om.omS.t,bruit:R.noise,vite:sl*.16,vers:[.5,.48],mal:S.hurt,soleil:so,
    communs:p=>{const U=p.u;gl.uniform3f(U.uCam,c.x,c.y,c.z);if(U.uSol)gl.uniform3f(U.uSol,sx,sy,sz);if(U.uSolC)gl.uniform3f(U.uSolC,u[56]*pr.exp,u[57]*pr.exp,u[58]*pr.exp);if(U.uOmM)gl.uniformMatrix4fv(U.uOmM,false,om.VO);if(U.uTemps)gl.uniform1f(U.uTemps,R.time)}});R.saut=false;
  // repères de jeu (vie, alerte, cible) : posés sur l'image finie, toujours nets
  if(R.marks.n&&S.fade>.3){const W=cv.width,H=cv.height;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);U=useP(P.mark);gl.uniform4f(U.uRes,W,H,0,H/420);gl.bindVertexArray(R.pvao);instAttribs(8,2,R.marks.off);strip(R.marks.n);gl.disable(gl.BLEND)}
  gl.bindVertexArray(null);gl.enable(gl.DEPTH_TEST);gl.depthMask(true)}
const fract=x=>x-floor(x);
function simpleVAO(P,sz,I){const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,P,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,sz,gl.FLOAT,false,0,0);
  if(I){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW)}gl.bindVertexArray(null);return{vao,n:I?I.length:P.length/sz,it:gl.UNSIGNED_SHORT}}
