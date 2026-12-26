// ============================================================
// LA VILLE DE SARRANE : plan, bâtiments, objets, collisions
// ============================================================
// --- relief : la ville monte du port vers l'église ---
const boite=(x,z,x0,z0,x1,z1,m)=>{const dx=max(x0-x,x-x1,0),dz=max(z0-z,z-z1,0);return 1-smooth(0,m,hypot(dx,dz))};
const PLACE={x0:-11,z0:-24.5,x1:21,z1:-7.5,y:0},PARVIS={x0:-13,z0:18,x1:27,z1:60,y:0};
const sol1=(x,z)=>10.5*smooth(-40,62,z)+.22*sin(x*.11)*cos(z*.09)*smooth(-46,-30,z);
PLACE.y=sol1(5,-16);PARVIS.y=sol1(7,34);
function sol0(x,z){if(z<-50)return-7;let h=sol1(x,z);h=lerp(h,PLACE.y,boite(x,z,PLACE.x0,PLACE.z0,PLACE.x1,PLACE.z1,4.5));h=lerp(h,PARVIS.y,boite(x,z,PARVIS.x0,PARVIS.z0,PARVIS.x1,PARVIS.z1,5));return h}

// --- accumulateur de sommets compact : position, normale + creux, teinte, coordonnées, matière ---
class Tas{
  constructor(c=2048){this.cap=c;this.buf=new ArrayBuffer(c*32);this.vues();this.n=0;this.ix=new Uint32Array(c*2);this.ni=0;this.lo=[1e9,1e9,1e9];this.hi=[-1e9,-1e9,-1e9]}
  vues(){this.f=new Float32Array(this.buf);this.s=new Int8Array(this.buf);this.u=new Uint8Array(this.buf)}
  v(x,y,z,nx,ny,nz,c,u,v,m,sd=0,k=0,ao=1){if(this.n>=this.cap){this.cap*=2;const o=this.u;this.buf=new ArrayBuffer(this.cap*32);this.vues();this.u.set(o)}
    const i=this.n++,o=i*8,b=i*32,f=this.f,s=this.s,q=this.u;f[o]=x;f[o+1]=y;f[o+2]=z;s[b+12]=nx*127;s[b+13]=ny*127;s[b+14]=nz*127;s[b+15]=ao*127;q[b+16]=min(255,c[0]*255);q[b+17]=min(255,c[1]*255);q[b+18]=min(255,c[2]*255);q[b+19]=255;f[o+5]=u;f[o+6]=v;q[b+28]=m;q[b+29]=sd*255;q[b+30]=k*255;q[b+31]=0;
    const l=this.lo,h=this.hi;if(x<l[0])l[0]=x;if(y<l[1])l[1]=y;if(z<l[2])l[2]=z;if(x>h[0])h[0]=x;if(y>h[1])h[1]=y;if(z>h[2])h[2]=z;return i}
  t(a,b,c){if(this.ni+3>this.ix.length){const o=this.ix;this.ix=new Uint32Array(o.length*2);this.ix.set(o)}this.ix[this.ni++]=a;this.ix[this.ni++]=b;this.ix[this.ni++]=c}
  upload(){if(!this.ni)return null;const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(this.buf,0,this.n*32),gl.STATIC_DRAW);
    gl.vertexAttribPointer(0,3,gl.FLOAT,false,32,0);gl.vertexAttribPointer(1,4,gl.BYTE,true,32,12);gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,32,16);gl.vertexAttribPointer(3,2,gl.FLOAT,false,32,20);gl.vertexAttribIPointer(4,4,gl.UNSIGNED_BYTE,32,28);for(let i=0;i<5;i++)gl.enableVertexAttribArray(i);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());const g=this.n>65535,I=this.ix.subarray(0,this.ni);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,g?I:new Uint16Array(I),gl.STATIC_DRAW);gl.bindVertexArray(null);
    const r={vao,n:this.ni,it:g?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,lo:this.lo,hi:this.hi,verts:this.n};this.buf=this.ix=this.f=this.s=this.u=null;return r}}

// --- volumes solides et table de recherche ---
const V={S:[],prises:[],foins:[],maisons:[],lampes:[],fumees:[],feux:[],terrasses:[],poutres:[],cordes:[],pts:{},ch:new Map()};
const HN=64,HC=4,HH=Array.from({length:HN*HN},()=>[]),RIEN=[];
const cel=(x,z)=>{const i=floor(x/HC)+HN/2,j=floor(z/HC)+HN/2;return i<0||j<0||i>=HN||j>=HN?-1:j*HN+i};
const pres=(x,z)=>{const c=cel(x,z);return c<0?RIEN:HH[c]};
function solide(o){o.rh=o.rh||0;o.c=cos(o.r||0);o.s=sin(o.r||0);o.id=V.S.length;V.S.push(o);const ex=abs(o.c)*o.hx+abs(o.s)*o.hz+1.1,ez=abs(o.s)*o.hx+abs(o.c)*o.hz+1.1;
  for(let j=floor((o.z-ez)/HC);j<=floor((o.z+ez)/HC);j++)for(let i=floor((o.x-ex)/HC);i<=floor((o.x+ex)/HC);i++){const a=i+HN/2,b=j+HN/2;if(a>=0&&b>=0&&a<HN&&b<HN)HH[b*HN+a].push(o)}return o}
const hautL=(S,lx,lz)=>S.cone?S.y1+S.cone*max(0,1-hypot(lx,lz)/S.R):S.rh?S.y1+S.rh*(1-min(1,abs(lz)/S.hz)):S.sag?S.y1+S.pen*(lx/S.hx)-S.sag*(1-(lx/S.hx)**2):S.pen?S.y1+S.pen*(lx/S.hx):S.y1;
const HR={y:0,S:null,lx:0,lz:0};
// plus haute surface praticable sous yMax
function haut(x,z,yMax,ra=0,fin=true){let b=sol0(x,z),B=null,bx=0,bz=0;if(b>yMax+1.5)b=yMax;for(const S of pres(x,z)){if(!fin&&S.fin)continue;const dx=x-S.x,dz=z-S.z,lx=dx*S.c-dz*S.s,lz=dx*S.s+dz*S.c,m=S.fin?max(ra,.10):ra;if(abs(lx)>S.hx+(S.fin?0:m)||abs(lz)>S.hz+m)continue;const t=hautL(S,clamp(lx,-S.hx,S.hx),clamp(lz,-S.hz,S.hz));if(t<=yMax&&t>b){b=t;B=S;bx=lx;bz=lz}}HR.y=b;HR.S=B;HR.lx=bx;HR.lz=bz;return b}
let VOILE=false; // la caméra tient compte des toiles, les regards non
function dedans(x,y,z,m=0){for(const S of pres(x,z)){if(S.fin||S.mou&&!VOILE||S.bal)continue;const dx=x-S.x,dz=z-S.z,lx=dx*S.c-dz*S.s,lz=dx*S.s+dz*S.c;if(abs(lx)<S.hx+m&&abs(lz)<S.hz+m&&y>S.y0-m&&y<hautL(S,clamp(lx,-S.hx,S.hx),clamp(lz,-S.hz,S.hz))+m)return S}return null}
// repousse un cercle hors des murs ; renvoie le contact le plus franc
const CT={S:null,nx:0,nz:0,top:0};
function pousse(p,r,marche=.46,ht=1.7){CT.S=null;let bd=0;for(let it=0;it<3;it++){let n=0;for(const S of pres(p.x,p.z)){if(S.fin)continue;const dx=p.x-S.x,dz=p.z-S.z,lx=dx*S.c-dz*S.s,lz=dx*S.s+dz*S.c;if(abs(lx)>S.hx+r||abs(lz)>S.hz+r)continue;
    const px=clamp(lx,-S.hx,S.hx),pz=clamp(lz,-S.hz,S.hz),t=hautL(S,px,pz);if(t<=p.y+marche||S.y0>=p.y+ht)continue;let nx=lx-px,nz=lz-pz,d=hypot(nx,nz),pe;
    if(d>1e-4){if(d>=r)continue;nx/=d;nz/=d;pe=r-d}else{const ax=S.hx-abs(lx),az=S.hz-abs(lz);if(ax<az){nx=sign(lx)||1;nz=0;pe=ax+r}else{nx=0;nz=sign(lz)||1;pe=az+r}}
    const wx=nx*S.c+nz*S.s,wz=nz*S.c-nx*S.s;p.x+=wx*pe;p.z+=wz*pe;if(pe>1e-3)n++;if(pe>bd){bd=pe;CT.S=S;CT.nx=wx;CT.nz=wz;CT.top=t}}if(!n)break}return CT.S}
// un corps debout tient-il ici ? renvoie l'obstacle qui gêne
function bouche(x,y,z,r=.17,h0=.40,h1=1.72,sauf=null){for(const S of pres(x,z)){if(S.fin||S===sauf)continue;const dx=x-S.x,dz=z-S.z,lx=dx*S.c-dz*S.s,lz=dx*S.s+dz*S.c;if(abs(lx)>=S.hx+r||abs(lz)>=S.hz+r)continue;if(S.y0<y+h1&&hautL(S,clamp(lx,-S.hx,S.hx),clamp(lz,-S.hz,S.hz))>y+h0)return S}return null}
// plafond : dessous de toile, d'arche ou de dalle juste au-dessus de la tête
function plafond(x,y0,z,y1){for(const S of pres(x,z)){if(S.fin)continue;const dx=x-S.x,dz=z-S.z;if(abs(dx*S.c-dz*S.s)<S.hx&&abs(dx*S.s+dz*S.c)<S.hz&&S.y0>=y0&&S.y0<y1)return S}return null}
// octogone plein : quatre boîtes croisées
function rond(o,R){for(let i=0;i<4;i++)solide({...o,r:i*PI/4,hx:R,hz:R*.4142,R:o.R||R})}
// ---- prises : tout ce qui dépasse assez d'une façade pour y poser les mains ----
const PH=Array.from({length:HN*HN},()=>[]);
function prisE(x,y,z,nx,nz,w,o,t){const q={x,y,z,nx,nz,w,o,t,id:V.prises.length},ex=abs(nz)*w+2.4,ez=abs(nx)*w+2.4;V.prises.push(q);for(let j=floor((z-ez)/HC);j<=floor((z+ez)/HC);j++)for(let i=floor((x-ex)/HC);i<=floor((x+ex)/HC);i++){const a=i+HN/2,b=j+HN/2;if(a>=0&&b>=0&&a<HN&&b<HN)PH[b*HN+a].push(q)}return q}
const prises=(x,z)=>{const c=cel(x,z);return c<0?RIEN:PH[c]};
// sonde horizontale : premier mur rencontré à la hauteur y
function sonde(x,y,z,dx,dz,dist,tout=false){let b=dist,R_=null;const seen=[];for(const q of[pres(x,z),pres(x+dx*dist,z+dz*dist)])for(const S of q){if(S.fin||S.mou||S.bal&&!tout||seen.includes(S))continue;seen.push(S);if(S.y0>=y)continue;
    const ox=x-S.x,oz=z-S.z,lx=ox*S.c-oz*S.s,lz=ox*S.s+oz*S.c,vx=dx*S.c-dz*S.s,vz=dx*S.s+dz*S.c;let t0=-1e9,t1=1e9,f=-1;
    if(abs(vx)<1e-6){if(abs(lx)>S.hx)continue}else{let a=(-S.hx-lx)/vx,c=(S.hx-lx)/vx,g=vx>0?3:2;if(a>c){const k=a;a=c;c=k}if(a>t0){t0=a;f=g}t1=min(t1,c)}
    if(abs(vz)<1e-6){if(abs(lz)>S.hz)continue}else{let a=(-S.hz-lz)/vz,c=(S.hz-lz)/vz,g=vz>0?1:0;if(a>c){const k=a;a=c;c=k}if(a>t0){t0=a;f=g}t1=min(t1,c)}
    if(t0>t1||t1<0||t0>b||t0<-.6)continue;const hx=clamp(lx+vx*t0,-S.hx,S.hx),hz=clamp(lz+vz*t0,-S.hz,S.hz),top=hautL(S,hx,hz);if(top<=y)continue;
    const n=[[0,1],[0,-1],[1,0],[-1,0]][f];b=t0;R_={S,f,d:t0,nx:n[0]*S.c+n[1]*S.s,nz:n[1]*S.c-n[0]*S.s,x:x+dx*t0,z:z+dz*t0,top}}return R_}
// ligne de vue / recul de caméra : fraction libre du segment
function rayon(ax,ay,az,bx,by,bz,pas=.35,m=.05){const dx=bx-ax,dy=by-ay,dz=bz-az,L=hypot(dx,dy,dz),n=ceil(L/pas);for(let i=1;i<=n;i++){const t=i/n,x=ax+dx*t,y=ay+dy*t,z=az+dz*t;if(y<sol0(x,z)+m||dedans(x,y,z,m))return(i-1)/n}return 1}

// ============ outils de construction ============
const CS=30;let RG=RNG(77),O_={x:0,z:0,c:1,s:0};
const cadre=(x,z,r=0)=>{O_={x,z,c:cos(r),s:sin(r)}};
const wx_=(x,z)=>O_.x+x*O_.c+z*O_.s,wz_=(x,z)=>O_.z+z*O_.c-x*O_.s;
let CH=null;
function morceau(x,z){const k=floor(x/CS)+'.'+floor(z/CS);let c=V.ch.get(k);if(!c)V.ch.set(k,c={gros:new Tas(4096),fin:new Tas(8192),mou:new Tas(1024),duv:new Tas(1024)});c.mou.duv=c.duv;return CH=c}
function qd(T,a,b,c,d,col,m,uv,sd=0,k=0,ao=1){ // quadrilatère en repère local
  const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e_=d[0]===a[0]&&d[1]===a[1]&&d[2]===a[2]?c:d,w=[e_[0]-a[0],e_[1]-a[1],e_[2]-a[2]];let nx=u[1]*w[2]-u[2]*w[1],ny=u[2]*w[0]-u[0]*w[2],nz=u[0]*w[1]-u[1]*w[0];const l=hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;const X=nx*O_.c+nz*O_.s,Z=nz*O_.c-nx*O_.s,P=[a,b,c,d],I=[];
  for(let i=0;i<4;i++){const p=P[i];I.push(T.v(wx_(p[0],p[2]),p[1],wz_(p[0],p[2]),X,ny,Z,col,uv[i][0],uv[i][1],m,sd,Array.isArray(k)?k[i]:k,Array.isArray(ao)?ao[i]:ao))}T.t(I[0],I[1],I[2]);T.t(I[0],I[2],I[3])}
// boîte : centre, demi-tailles ; faces : masque +z -z +x -x +y -y
const petite=(m,a,b,c)=>m===VM.PIERRE&&a+b+c-max(a,b,c)-min(a,b,c)<.44?VM.TAILLE:m;
function bo(T,x,y,z,a,b,c,col,m,o={}){m=petite(m,a,b,c);const sd=o.sd??RG(),ao=o.ao??1,F=o.f??63,v0=o.v0??0,ou=o.ou??0,p=(i,j,k)=>[x+i*a,y+j*b,z+k*c],W=o.w?(u,v)=>[v,u]:(u,v)=>[u,v];
  const fc=(A,B,C,D,u,v,uo,vo)=>qd(T,A,B,C,D,col,m,[W(uo-u,vo-v),W(uo+u,vo-v),W(uo+u,vo+v),W(uo-u,vo+v)],sd,0,ao);
  if(F&1)fc(p(-1,-1,1),p(1,-1,1),p(1,1,1),p(-1,1,1),a,b,x+ou,y-v0);if(F&2)fc(p(1,-1,-1),p(-1,-1,-1),p(-1,1,-1),p(1,1,-1),a,b,-x+ou,y-v0);
  if(F&4)fc(p(1,-1,1),p(1,-1,-1),p(1,1,-1),p(1,1,1),c,b,-z+ou,y-v0);if(F&8)fc(p(-1,-1,-1),p(-1,-1,1),p(-1,1,1),p(-1,1,-1),c,b,z+ou,y-v0);
  if(F&16)fc(p(-1,1,1),p(1,1,1),p(1,1,-1),p(-1,1,-1),a,c,x,-z);if(F&32)fc(p(-1,-1,-1),p(1,-1,-1),p(1,-1,1),p(-1,-1,1),a,c,x,z)}
// tube entre deux points locaux
function tu(T,A,B,r0,r1,sg,col,m,o={}){if(m===VM.PIERRE&&max(r0,r1)<1.2)m=VM.TAILLE;let d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]];const L=hypot(...d)||1;d=d.map(q=>q/L);const h=abs(d[1])>.9?[1,0,0]:[0,1,0];let u=unit(cross(h,d)),v=cross(d,u);const a=[],b=[],sd=o.sd??RG();
  for(let i=0;i<=sg;i++){const t=i/sg*TAU*(o.arc||1)+(o.a0||0),x=cos(t),y=sin(t),n=[u[0]*x+v[0]*y,u[1]*x+v[1]*y,u[2]*x+v[2]*y],X=n[0]*O_.c+n[2]*O_.s,Z=n[2]*O_.c-n[0]*O_.s,q=(P,r,vv)=>{const x_=P[0]+n[0]*r,y_=P[1]+n[1]*r,z_=P[2]+n[2]*r;return T.v(wx_(x_,z_),y_,wz_(x_,z_),X,n[1],Z,col,t*max(r0,.05)+(o.uo||0),vv,m,sd,o.k||0,o.ao??1)};a.push(q(A,r0,0));b.push(q(B,r1,L))}
  for(let i=0;i<sg;i++){T.t(a[i],a[i+1],b[i+1]);T.t(a[i],b[i+1],b[i])}
  if(o.bout)for(const[P,r,s]of[[A,r0,-1],[B,r1,1]]){if(r<.01)continue;const N=[d[0]*s,d[1]*s,d[2]*s],X=N[0]*O_.c+N[2]*O_.s,Z=N[2]*O_.c-N[0]*O_.s,c=T.v(wx_(P[0],P[2]),P[1],wz_(P[0],P[2]),X,N[1],Z,col,0,0,m,sd,0,1),e=[];for(let i=0;i<=sg;i++){const t=i/sg*TAU,x=cos(t)*r,y=sin(t)*r,p=[P[0]+u[0]*x+v[0]*y,P[1]+u[1]*x+v[1]*y,P[2]+u[2]*x+v[2]*y];e.push(T.v(wx_(p[0],p[2]),p[1],wz_(p[0],p[2]),X,N[1],Z,col,x,y,m,sd,0,1))}for(let i=0;i<sg;i++)s>0?T.t(c,e[i],e[i+1]):T.t(c,e[i+1],e[i])}}
// feuillage : petites feuilles orientées au hasard dans un volume
function feuilles(T,x,y,z,rx,ry,rz,n,col,t=.11,k=.6,cy=0){const fleur=col[0]>.8;for(let i=0;i<n;i++){let a,b,c,l;do{a=RG()*2-1;b=RG()*2-1;c=RG()*2-1;l=hypot(a,b,c)}while(l>1);const q=l<.01?1:lerp(1,pow(l,-.55),.75);a*=q;b*=q;c*=q;const p=[x+a*rx,y+b*ry,z+c*rz],n_=unit([a+RG()-.5,b+.4+RG()-.5,c+RG()-.5]),u=unit(cross(n_,[RG()-.5,RG()-.5,RG()-.5])),w=cross(n_,u),s=t*(.7+RG()*.6),e=.62+.38*clamp(.5+b*.5)*l,co=[col[0]*(.85+RG()*.3),col[1]*(.85+RG()*.3),col[2]*(.85+RG()*.3)],P=(i,j)=>[p[0]+(u[0]*i+w[0]*j)*s,p[1]+(u[1]*i+w[1]*j)*s,p[2]+(u[2]*i+w[2]*j)*s];
    const g=RG();if(fleur){qd(T.duv||T,P(-1,-1),P(1,-1),P(1,1),P(-1,1),co,VM.FEUILLE,[[0,0],[1,0],[1,1],[0,1]],g,k,e);continue}
    if(cy){if(i%3===2)continue;const W=unit([a*.45+n_[0]*.25,1,c*.45+n_[2]*.25]),V_=unit(cross([-a+n_[0]*.5,.0,-c+n_[2]*.5],W)),s2=s*3.6,Q=(i,j)=>[p[0]+(V_[0]*i*.72+W[0]*j)*s2,p[1]+(V_[1]*i*.72+W[1]*j)*s2,p[2]+(V_[2]*i*.72+W[2]*j)*s2];qd(T,Q(-1,-1),Q(1,-1),Q(1,1),Q(-1,1),co,VM.FEUILLE,[[4,1],[5,1],[5,0],[4,0]],g,k*.5,e);continue}
    if(i%3)continue;const o=2+(i/3&1),r=t<.08?2.5:2.35;qd(T,P(-r,-r),P(r,-r),P(r,r),P(-r,r),co,VM.FEUILLE,[[o,1],[o+1,1],[o+1,0],[o,0]],g,k,e)}}
const FACE=[[0,1,1,0],[0,-1,-1,0],[1,0,0,-1],[-1,0,0,1]]; // nx,nz,tx,tz
const PIER=[.78,.72,.62],BOIS=[.52,.40,.29],BOISF=[.40,.30,.22],TUILE=[.80,.57,.45],FERC=[.28,.27,.27],CRE=[.86,.78,.64];
const MURS=[[.84,.74,.60],[.84,.71,.63],[.87,.82,.74],[.77,.62,.53],[.84,.82,.78],[.86,.77,.62],[.77,.71,.62],[.81,.67,.57],[.86,.80,.70]],VOLETS=[[.42,.52,.45],[.36,.46,.54],[.45,.33,.25],[.52,.28,.24],[.50,.53,.46],[.30,.40,.38]];

let RK=RNG(31);
function maison(h){ // h : x,z,w,d,r,ht,toit(1 pans,0 terrasse),loin
  const hx=h.w/2,hz=h.d/2;cadre(h.x,h.z,h.r);const cs=[[-hx,-hz],[hx,-hz],[hx,hz],[-hx,hz]].map(p=>sol0(wx_(...p),wz_(...p))),g0=min(...cs),g1=max(...cs),ye=(g0+g1)/2+h.ht,yb=g0-1,rh=h.toit?hz*.46:0;h.y=ye;h.rh=rh;h.g=g0;h.hx=hx;h.hz=hz;
  const S=solide({x:h.x,z:h.z,r:h.r,hx,hz,y0:yb-3,y1:ye,rh,m:1,h,col:h.toit?TUILE:[.7,.62,.52]});h.S=S;V.maisons.push(h);
  const C=morceau(h.x,h.z),G_=C.gros,F_=C.fin,M_=C.mou,sd=RG(),mur=h.col||MURS[RG()*MURS.length|0],vol=VOLETS[RG()*VOLETS.length|0],PO=(f,u,y,o)=>{const q=FACE[f],H=f<2?hz:hx;return[q[0]*(H+o)+q[2]*u,y,q[1]*(H+o)+q[3]*u]},Lf=f=>f<2?hx:hz;
  const fq=(T,f,u0,y0,u1,y1,o,col,m,uv,s=sd,k=0,ao=1)=>qd(T,PO(f,u0,y0,o),PO(f,u1,y0,o),PO(f,u1,y1,o),PO(f,u0,y1,o),col,m,uv,s,k,ao);
  // boîte plaquée sur une façade (sans le dos)
  const fb=(T,f,u,y,o,a,b,c,col,m,s=RG(),w=0)=>{m=petite(m,a,b,c);const A=PO(f,u-a,y-b,o+c),B=PO(f,u+a,y-b,o+c),D=PO(f,u+a,y+b,o+c),E=PO(f,u-a,y+b,o+c),a0=PO(f,u-a,y-b,o-c),b0=PO(f,u+a,y-b,o-c),d0=PO(f,u+a,y+b,o-c),e0=PO(f,u-a,y+b,o-c),uv=(p,q,x,z)=>w?[[z,x],[z,x+p],[z+q,x+p],[z+q,x]]:[[x,z],[x+p,z],[x+p,z+q],[x,z+q]];
    qd(T,A,B,D,E,col,m,uv(2*a,2*b,u,y-g0),s);qd(T,E,D,d0,e0,col,m,uv(2*a,2*c,u,0),s);qd(T,a0,b0,B,A,col,m,uv(2*a,2*c,u,0),s,0,.7);qd(T,B,b0,d0,D,col,m,uv(2*c,2*b,0,y-g0),s);qd(T,a0,A,E,e0,col,m,uv(2*c,2*b,0,y-g0),s)};
  const pri=(f,u,y,w,o,t)=>{const p=PO(f,u,y,0),q=FACE[f];return prisE(wx_(p[0],p[2]),y,wz_(p[0],p[2]),q[0]*O_.c+q[1]*O_.s,q[1]*O_.c-q[0]*O_.s,w,o,t)};h.pri=pri;h.PO=PO;h.fb=fb;const bandeau=RG()<.5,chaine=RG()<.42&&!h.loin,uo=RG()*20;
  for(let f=0;f<4;f++){const L=Lf(f),q=FACE[f],gm=sol0(wx_(q[0]*hx,q[1]*hz),wz_(q[0]*hx,q[1]*hz)),pg=h.toit&&f>1;
    fq(G_,f,-L,yb,L,ye,0,mur,VM.ENDUIT,[[uo+f*31-L,yb-gm],[uo+f*31+L,yb-gm],[uo+f*31+L,ye-gm],[uo+f*31-L,ye-gm]]);
    if(pg){const a=PO(f,-L,ye,0),b=PO(f,L,ye,0),c=PO(f,0,ye+rh,0),U=uo+f*31;qd(G_,a,b,c,c,mur,VM.ENDUIT,[[U-L,ye-gm],[U+L,ye-gm],[U,ye+rh-gm],[U,ye+rh-gm]],sd)}
    if(h.loin){const n=max(1,floor(2*L/3)),k=floor(h.ht/3.1);for(let i=0;i<n;i++)for(let j=0;j<k;j++)if(RG()<.8){const u=-L+(i+.5)*2*L/n,y=gm+1.9+j*3.05;fq(G_,f,u-.45,y-.65,u+.45,y+.65,.02,[.1,.1,.1],VM.VITRE,[[0,0],[1,0],[1,1],[0,1]],RG())}continue}
    const vue=(u,y)=>{const p=PO(f,u,y,.75);return!dedansPlan(wx_(p[0],p[2]),y,wz_(p[0],p[2]),h)};
    // soubassement de pierre et corniche
    fb(G_,f,0,gm-.1,.02,L+.04,.95,.05,PIER,VM.PIERRE,sd);if(!pg){fb(G_,f,0,ye-.12,.04,L+.10,.12,.10,PIER,VM.PIERRE,sd);if(!h.toit)pri(f,0,ye,L,.14,'corniche')}
    const nf=floor((h.ht-.5)/3.05),nc=max(1,floor((2*L-.9)/2.45)),pas=(2*L-.7)/nc;
    if(bandeau)for(let j=1;j<nf;j++){fb(G_,f,0,gm+3.0*j+.15,.04,L+.03,.07,.08,PIER,VM.PIERRE,sd);pri(f,0,gm+3.0*j+.22,L,.12,'corniche')}
    if(chaine)for(const s of[1,-1])for(let y=gm+.9,i=0;y<ye-.3;y+=.42,i++){const uu=s*(L-(i&1?.16:.24));fb(F_,f,uu,y+.2,.025,i&1?.17:.25,.185,.040,PIER,VM.PIERRE);if((i&1)===0&&y>gm+1.4&&vue(uu,y))pri(f,s*(L-.26),y+.385,.21,.07,'pierre')}
    let porte=-1;if(vue(0,gm+1.2)&&RG()<.85)porte=RG()*nc|0;
    if(h.eglise){if(f<2)for(const k of[-.62,-.2,.2,.62]){const u=k*L,y=gm+7;fq(G_,f,u-.55,y-2.4,u+.55,y+2.4,.02,[.2,.2,.2],VM.VITRE,[[0,0],[1,0],[1,1.8],[0,1.8]],RG());for(const s of[1,-1])fb(F_,f,u+s*.68,y,.05,.13,2.5,.10,PIER,VM.PIERRE);fb(F_,f,u,y+2.6,.06,.85,.16,.13,PIER,VM.PIERRE);fb(F_,f,u,y-2.55,.08,.9,.12,.18,PIER,VM.PIERRE);fb(G_,f,(k+.21)*L,gm+5.5,.2,.42,5.6,.24,PIER,VM.PIERRE);{const p=PO(f,(k+.21)*L,0,.22);solide({x:wx_(p[0],p[2]),z:wz_(p[0],p[2]),r:h.r,hx:.42,hz:.24,y0:gm-1,y1:gm+11.1,petit:1,col:PIER})}pri(f,u,y+2.76,.85,.19,'linteau');pri(f,u,y-2.43,.9,.26,'appui');for(let q=y-1.2;q<y+2.4;q+=1.1){fb(F_,f,u+(k>0?-1:1)*.98,q,.05,.14,.08,.07,PIER,VM.PIERRE);pri(f,u+(k>0?-1:1)*.98,q+.08,.14,.12,'pierre')}for(let q=gm+1.7;q<y-2.6;q+=1.15){fb(F_,f,u,q,.05,.16,.08,.07,PIER,VM.PIERRE);pri(f,u,q+.08,.16,.12,'pierre')}for(let q=y+3.7;q<ye-.5;q+=1.2){fb(F_,f,u,q,.05,.16,.08,.07,PIER,VM.PIERRE);pri(f,u,q+.08,.16,.12,'pierre')}}continue}
    for(let i=0;i<nc;i++){const u=-L+.35+(i+.5)*pas,p0=V.prises.length;for(let j=0;j<nf;j++){const y=gm+1.95+3.05*j,hd=j===nf-1?.55:.74,wd=.46;if(y+hd>ye-.32)continue;if(!vue(u,y))continue;const s=RG();
        if(j===0&&i===porte){ // porte
          const ph=1.12,yy=gm+ph;fq(G_,f,u-.55,gm-.1,u+.55,gm+2*ph,.075,vol,VM.PORTE,[[0,0],[1.1,0],[1.1,2.2],[0,2.2]],s);for(const k of[1,-1])fb(F_,f,u+k*.68,yy,.06,.12,ph+.1,.10,PIER,VM.PIERRE);fb(F_,f,u,gm+2*ph+.14,.07,.86,.15,.13,PIER,VM.PIERRE);pri(f,u,gm+2*ph+.29,.84,.20,'linteau');fb(F_,f,u,gm+.02,.16,.85,.13,.22,PIER,VM.PIERRE);fb(F_,f,u+.36,gm+1.05,.11,.03,.05,.03,[.7,.55,.3],VM.FER);
          if(RG()<.7){const p=PO(f,u+1.0,gm+2.6,.34);if(!V.lampes.some(l=>hypot(l[0]-wx_(p[0],p[2]),l[2]-wz_(p[0],p[2]))<9))lanterne(C,p)}continue}
        if(RG()<.10)continue;
        if(j===0&&RG()<.35&&i!==porte){fq(G_,f,u-.42,y-.5,u+.42,y+.5,.03,vol,VM.BOIS,[[0,0],[1,0],[1,1],[0,1]],s);for(let b=-1;b<2;b++)fb(F_,f,u+b*.22,y,.08,.018,.55,.018,FERC,VM.FER);fb(F_,f,u,y+.60,.05,.58,.09,.07,PIER,VM.PIERRE);fb(F_,f,u,y-.60,.07,.60,.06,.11,PIER,VM.PIERRE);pri(f,u,y+.69,.56,.12,'linteau');pri(f,u,y-.54,.58,.18,'appui');continue}
        fq(G_,f,u-wd,y-hd,u+wd,y+hd,.014,[.5,.42,.34],VM.VITRE,[[0,0],[1,0],[1,1],[0,1]],s);
        const ou=RG();fb(F_,f,u,y+hd+.09,.05,wd+.20,.09,.07,PIER,VM.PIERRE);fb(F_,f,u,y-hd-.055,.08,wd+.24,.055,.13,PIER,VM.PIERRE);pri(f,u,y+hd+.18,wd+.18,.12,'linteau');pri(f,u,y-hd,wd+.22,.21,'appui');for(const k of[1,-1])fb(F_,f,u+k*(wd+.065),y,.035,.065,hd,.055,PIER,VM.PIERRE);
        if(ou<.72)for(const k of[1,-1]){const cl=ou<.14,cx=cl?u+k*wd*.5:u+k*(wd*1.5+.16);fq(G_,f,cx-wd*.49,y-hd,cx+wd*.49,y+hd,cl?.06:.05,vol,VM.BOIS,[[0,0],[wd,0],[wd,2*hd],[0,2*hd]],s);fb(F_,f,cx,y,cl?.075:.065,wd*.49,hd,.025,vol,VM.BOIS,s);for(const b of[.55,-.55])fb(F_,f,cx,y+b*hd,cl?.105:.095,wd*.47,.045,.014,vol,VM.BOIS,s,1)}
        if(RG()<.16&&j>0){const p=PO(f,u,y-hd+.10,.14);fb(F_,f,u,y-hd+.09,.12,.34,.085,.08,[.72,.42,.30],VM.TERRE);const q2=[.48,.56,.27];feuilles(M_,p[0],p[1]+.14,p[2],.34,.15,.14,26,q2,.055,.3);if(RG()<.7)feuilles(M_,p[0],p[1]+.22,p[2],.30,.09,.12,9,[.86,.30,.28],.035,.3)}}
      // une voie se lit de bas en haut : là où l'écart est trop grand, une pierre dépasse
      if(RK()<.80&&vue(u,gm+1.6)){const Y=V.prises.slice(p0).filter(q=>q.t!=='pierre').map(q=>q.y).sort((a,b)=>a-b),fin=(pg?ye+rh*(1-abs(u)/L):ye)-.1;let y=gm+.95;for(const h of[...Y,fin]){while(h-y>1.72){const e=h-y,n=ceil(e/1.55),yy=y+e/n,uu=clamp(u+(RK()-.5)*.5,-L+.35,L-.35);if(yy>gm+1.5&&vue(uu,yy)){const w=.13+RK()*.05,b=.08+RK()*.03;fb(F_,f,uu,yy-b,.07,w,b,.09,PIER,VM.PIERRE);pri(f,uu,yy,w,.16,'pierre')}y=yy}if(h>y)y=h}}
      // pierres saillantes : prises
      for(let y=gm+1.3;y<ye-.6;y+=.92)if(RG()<.55){const uu=u+pas*.5+(RG()-.5)*.25;if(abs(uu)<L-.35&&vue(uu,y)){const py=y+(RG()-.5)*.2,pw=.11+RG()*.05,ph_=.075+RG()*.03;fb(F_,f,uu,py,.06,pw,ph_,.08,PIER,VM.PIERRE);pri(f,uu,py+ph_,pw,.14,'pierre')}}}
    if(RG()<.10&&L>3&&vue(0,gm+2)){const u=(RG()-.5)*L,p=PO(f,u,0,.08),n=300;for(let i=0;i<9;i++){const y=gm+.4+i*(min(h.ht-1.5,6.5))/9,w=1.3*(1-i/13);feuilles(M_,p[0]+FACE[f][2]*(RG()-.5)*.8,y,p[2]+FACE[f][3]*(RG()-.5)*.8,.12+abs(FACE[f][2])*w,.55,.12+abs(FACE[f][3])*w,n/9|0,[.40,.50,.25],.085,.25);pri(f,u,y+.2,.55,.10,'lierre')}}}
  if(h.toit)toit(h,C,uo);else terrasse(h,C,mur,sd)}
// pendant la construction, les murs mitoyens se testent sur le plan complet
let PLAN=[];const dedansPlan=(x,y,z,h)=>{for(const p of PLAN){if(p===h)continue;const dx=x-p.x,dz=z-p.z,c=cos(p.r),s=sin(p.r);if(abs(dx*c-dz*s)<p.w/2&&abs(dx*s+dz*c)<p.d/2&&y<sol0(p.x,p.z)+p.ht+(p.toit?1:.6))return true}return false};
function toit(h,C,uo){const{hx,hz,y:ye,rh}=h,G_=C.gros,F_=C.fin,ov=.24,og=.14,tn=rh/hz,sl=hypot(hz,rh),Le=sl*(hz+ov)/hz,sd=RG(),ty=h.tuile||[TUILE[0]*(.92+RG()*.14),TUILE[1]*(.9+RG()*.18),TUILE[2]*(.88+RG()*.2)],X=hx+og,yo=ye-ov*tn+.07,yr=ye+rh+.07,ua=floor(uo);
  for(const s of[1,-1]){const a=[-X*s,yo,s*(hz+ov)],b=[X*s,yo,s*(hz+ov)],c=[X*s,yr,0],d=[-X*s,yr,0];qd(G_,a,b,c,d,ty,VM.TUILE,[[ua-X,Le],[ua+X,Le],[ua+X,0],[ua-X,0]],sd);
    qd(G_,[X*s,yo-.09,s*(hz+ov)],[-X*s,yo-.09,s*(hz+ov)],[-X*s,ye-.09,s*hz],[X*s,ye-.09,s*hz],BOISF,VM.BOIS,[[0,0],[2*X,0],[2*X,.3],[0,.3]],sd,0,.5);
    qd(G_,[-X*s,yo-.09,s*(hz+ov)],[X*s,yo-.09,s*(hz+ov)],b,a,BOISF,VM.BOIS,[[0,0],[0,2*X],[.09,2*X],[.09,0]],sd,0,.7);
    if(h.loin)continue;
    for(let i=0,n=floor(2*X/.2);i<n;i++){const u=-X+(ceil((ua-X)/.2)*.2-(ua-X))+i*.2+.1;if(u>X-.05)break;const x=u*s,z=s*(hz+ov);tu(F_,[x,yo+.012-.02*tn,z+s*.05],[x,yo+.035,z-s*.10],.078,.07,5,ty,VM.TUILE,{arc:.5,a0:s>0?0:0,uo:.06,ao:.95,sd})}
    for(let u=-hx+.3;u<hx;u+=.62)bo(F_,u,yo-.12+.02,s*(hz+ov*.5),.045,.055,ov*.5+.04,BOISF,VM.BOIS,{f:35|(s>0?1:2)})}
  // rives et faîtage
  for(const s of[1,-1])for(const q of[1,-1]){const a=[s*X,yo-.10,q*(hz+ov)],b=[s*X,yr-.10,0],c=[s*X,yr,0],d=[s*X,yo,q*(hz+ov)];s*q>0?qd(G_,a,b,c,d,PIER,VM.TERRE,[[0,0],[3,0],[3,.1],[0,.1]],sd):qd(G_,b,a,d,c,PIER,VM.TERRE,[[0,0],[3,0],[3,.1],[0,.1]],sd);
    if(!h.loin){const n=ceil(Le/.4);for(let i=0;i<n;i++){const t0=i/n,t1=(i+1.12)/n,P=t=>[s*(X-.02),lerp(yr,yo,t)+.02,q*(hz+ov)*t];tu(F_,P(t0),P(min(t1,1.01)),.075,.092,5,ty,VM.TUILE,{sd:RG(),ao:.95})}}}
  if(!h.loin){const n=ceil(2*X/.42);for(let i=0;i<n;i++){const a=-X+i*2*X/n,b=a+2*X/n*1.12;tu(F_,[a,yr+.015,0],[min(b,X+.02),yr+.035,0],.105,.125,7,ty,VM.TUILE,{sd:RG()})}}
  if(h.loin||RG()<.22)return;
  const cx=(RG()<.5?-1:1)*hx*(.25+RG()*.45),cz=(RG()-.5)*hz*.8,yc=ye+rh*(1-abs(cz)/hz),ch=1.15+RG()*.5,q=RG()<.5?[.80,.70,.58]:[.66,.42,.32],mt=RG()<.5?VM.ENDUIT:VM.BRIQUE;bo(G_,cx,yc+ch*.5-.4,cz,.42,ch*.5+.4,.32,q,mt,{f:31});bo(G_,cx,yc+ch+.05,cz,.50,.06,.40,PIER,VM.PIERRE);for(const k of[-.2,.2])tu(F_,[cx+k,yc+ch+.1,cz],[cx+k,yc+ch+.42,cz],.10,.075,8,[.76,.46,.34],VM.TERRE);
  solide({x:wx_(cx,cz),z:wz_(cx,cz),r:h.r,hx:.46,hz:.36,y0:yc-1,y1:yc+ch+.1,petit:1,col:q});if(RG()<.45)V.fumees.push([wx_(cx,cz),yc+ch+.4,wz_(cx,cz)])}
function terrasse(h,C,mur,sd){const{hx,hz,y:ye}=h,G_=C.gros,F_=C.fin,M_=C.mou,e=.13,ph=.42;
  qd(G_,[-hx,ye,hz],[hx,ye,hz],[hx,ye,-hz],[-hx,ye,-hz],[.80,.66,.54],VM.DALLE,[[-hx,-hz],[hx,-hz],[hx,hz],[-hx,hz]],sd);
  const P=(x,z,a,c)=>{bo(G_,x,ye+ph,z,a,ph,c,mur,VM.ENDUIT,{f:15,v0:ye-1.2,sd});bo(G_,x,ye+2*ph+.035,z,a+.05,.045,c+.05,PIER,VM.PIERRE,{sd});solide({x:wx_(x,z),z:wz_(x,z),r:h.r,hx:a,hz:c,y0:ye-.5,y1:ye+2*ph+.08,muret:1,col:mur})};
  P(0,hz-e,hx,e);P(0,-hz+e,hx,e);P(hx-e,0,e,hz-2*e);P(-hx+e,0,e,hz-2*e);h.terr=1;const T={x:h.x,z:h.z,y:ye,hx:hx-.7,hz:hz-.7,r:h.r,h,libre:1};V.terrasses.push(T);if(h.nu)return;
  const k=RG();
  if(hx>3.4&&hz>3.4&&k<.42){ // édicule d'escalier
    const x=(hx-1.7)*(RG()<.5?1:-1),z=(hz-1.6)*(RG()<.5?1:-1),a=1.25,c=1.15,H=2.35;bo(G_,x,ye+H/2,z,a,H/2,c,mur,VM.ENDUIT,{f:15,v0:ye-.6,sd});bo(G_,x,ye+H+.06,z,a+.14,.08,c+.14,PIER,VM.PIERRE);const s=x>0?-1:1;qd(F_,[x+s*(a+.02),ye,z-s*.45],[x+s*(a+.02),ye,z+s*.45],[x+s*(a+.02),ye+1.95,z+s*.45],[x+s*(a+.02),ye+1.95,z-s*.45].map(q=>q),BOIS,VM.PORTE,[[0,0],[.9,0],[.9,1.95],[0,1.95]],.3);solide({x:wx_(x,z),z:wz_(x,z),r:h.r,hx:a+.1,hz:c+.1,y0:ye-1,y1:ye+H+.14,col:mur});T.obst=1}
  else if(hx>3&&hz>3&&k<.72){ // treille
    const a=min(hx-1,2.3),c=min(hz-1,1.7),x=(hx-a-.6)*(RG()-.5)*1.4,z=(hz-c-.6)*(RG()-.5)*1.4;for(const i of[1,-1])for(const j of[1,-1]){bo(F_,x+i*a,ye+1.2,z+j*c,.06,1.2,.06,BOIS,VM.BOIS,{f:15,w:1});solide({x:wx_(x+i*a,z+j*c),z:wz_(x+i*a,z+j*c),r:h.r,hx:.07,hz:.07,y0:ye,y1:ye+2.4,petit:1,poteau:1,col:BOIS})}
    for(const j of[1,-1])bo(F_,x,ye+2.42,z+j*c,a+.25,.06,.05,BOIS,VM.BOIS);for(let i=0;i<7;i++)bo(F_,x-a+i*a/3,ye+2.52,z,.035,.045,c+.3,BOIS,VM.BOIS,{w:1});feuilles(M_,x,ye+2.62,z,a+.2,.16,c+.2,190,[.44,.54,.26],.11,.4);feuilles(M_,x+a,ye+1.5,z-c,.20,1.1,.20,60,[.44,.54,.26],.10,.4);V.lampes.push([wx_(x,z),ye+2.0,wz_(x,z),.8]);lampion(C,[x,ye+2.05,z])}
  else if(hz>2.6){ // linge qui sèche
    const x0=-hx+.6,x1=hx-.6,z=(RG()-.5)*hz;for(const x of[x0,x1]){bo(F_,x,ye+1.42,z,.045,1.42,.045,BOIS,VM.BOIS,{f:31,w:1});solide({x:wx_(x,z),z:wz_(x,z),r:h.r,hx:.06,hz:.06,y0:ye,y1:ye+2.84,petit:1,poteau:1,col:BOIS})}const n=8,yy=t=>ye+2.76-.16*4*t*(1-t);for(let i=0;i<n;i++)tu(F_,[lerp(x0,x1,i/n),yy(i/n),z],[lerp(x0,x1,(i+1)/n),yy((i+1)/n),z],.008,.008,3,[.6,.5,.4],VM.CORDE);
    let x=x0+.5;while(x<x1-.8){const w=.5+RG()*.7,l=.42+RG()*.34,t=(x+w/2-x0)/(x1-x0),c=[[.9,.88,.83],[.78,.42,.34],[.52,.60,.68],[.88,.76,.52]][RG()*4|0];linge(M_,x,yy(t),z,w,l,c);x+=w+.15+RG()*.5}}
  for(let i=0,n=RG()*4|0;i<n;i++){const x=(RG()<.5?1:-1)*(hx-.65),z=(RG()-.5)*(hz*2-1.6);pot(C,x,ye,z)}
  if(RG()<.45){const x=(RG()-.5)*hx,z=(RG()<.5?1:-1)*(hz-.75);caisse(C,x,ye,z,.38+RG()*.12,h.r)}}
function linge(M,x,y,z,w,l,c){const N=4,K=5,g=[];for(let j=0;j<=K;j++)for(let i=0;i<=N;i++){const u=i/N,v=j/K,q=[x+u*w,y-v*l-.02*sin(u*PI)*(1-v),z+.03*sin(u*9+v*2)*v];g.push(M.v(wx_(q[0],q[2]),q[1],wz_(q[0],q[2]),O_.s,.1,O_.c,c,u*w,v*l,VM.TOILE,.5,v*.8,1))}for(let j=0;j<K;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i;M.t(g[a],g[a+N+1],g[a+N+2]);M.t(g[a],g[a+N+2],g[a+1])}}
function pot(C,x,y,z){const F_=C.fin,r=.17+RG()*.08;tu(F_,[x,y,z],[x,y+r*1.7,z],r*.72,r,9,[.78,.47,.34],VM.TERRE);tu(F_,[x,y+r*1.7,z],[x,y+r*1.95,z],r*1.12,r*1.12,9,[.78,.47,.34],VM.TERRE,{bout:1});const k=RG();if(k<.5)feuilles(C.mou,x,y+r*3.4,z,r*1.5,r*1.9,r*1.5,46,[.42,.52,.25],.07,.4);else feuilles(C.mou,x,y+r*4.6,z,r*.85,r*3,r*.85,60,[.34,.45,.24],.06,.3)}
function caisse(C,x,y,z,a,r=0){const F_=C.fin,c=[.62,.48,.33];bo(F_,x,y+a,z,a*.96,a*.96,a*.96,c,VM.BOIS);for(const i of[1,-1])for(const j of[1,-1]){bo(F_,x+i*a*.93,y+a,z+j*a*.93,.045,a,.045,BOIS,VM.BOIS,{w:1});bo(F_,x+i*a*.93,y+a+j*a*.93,z,.045,.045,a,BOIS,VM.BOIS);bo(F_,x,y+a+j*a*.93,z+i*a*.93,a,.045,.045,BOIS,VM.BOIS)}solide({x:wx_(x,z),z:wz_(x,z),r,hx:a,hz:a,y0:y-.5,y1:y+2*a,petit:1,col:c})}
function tonneau(C,x,y,z){const F_=C.fin,c=[.52,.38,.26],R_=[.26,.31,.33,.31,.26];for(let i=0;i<4;i++)tu(F_,[x,y+i*.21,z],[x,y+i*.21+.21,z],R_[i],R_[i+1],10,c,VM.BOIS,{sd:.4});tu(F_,[x,y+.80,z],[x,y+.82,z],.25,.25,10,c,VM.BOIS,{bout:1});for(const h of[.1,.32,.52,.74])tu(F_,[x,y+h-.02,z],[x,y+h+.02,z],.335-.055*abs(h-.42)*2,.335-.055*abs(h-.42)*2,10,FERC,VM.FER);solide({x:wx_(x,z),z:wz_(x,z),r:0,hx:.29,hz:.29,y0:y-.5,y1:y+.84,petit:1,col:c})}
function lampion(C,p){const F_=C.fin;tu(F_,[p[0],p[1]-.13,p[2]],[p[0],p[1]+.13,p[2]],.085,.085,6,[1,.8,.5],VM.LUMIERE);for(const s of[1,-1])tu(F_,[p[0],p[1]+s*.13,p[2]],[p[0],p[1]+s*.20,p[2]],.11,.03,6,FERC,VM.FER,{bout:1})}
function lanterne(C,p){lampion(C,p);tu(C.fin,[p[0],p[1]+.2,p[2]],[p[0],p[1]+.42,p[2]],.012,.012,4,FERC,VM.FER);const l=hypot(p[0],p[2]);V.lampes.push([wx_(p[0],p[2]),p[1],wz_(p[0],p[2]),1]);void l}
// toile rayée : chaque bande a ses propres sommets, les couleurs restent nettes
function toileRayee(M,P,N,K,col,W,D,n){for(let i=0;i<N;i++){const st=i&1?col:[.80,.74,.62],g=[];for(let j=0;j<=K;j++)for(const e of[0,1]){const s=(i+e)/N,t=j/K,p=P(s,t);g.push(M.v(wx_(p[0],p[2]),p[1],wz_(p[0],p[2]),n[0]*O_.c+n[2]*O_.s,n[1],n[2]*O_.c-n[0]*O_.s,st,s*W,t*D,VM.TOILE,.5,p[3]||0,1))}for(let j=0;j<K;j++){const a=j*2;M.t(g[a],g[a+2],g[a+3]);M.t(g[a],g[a+3],g[a+1])}}}
function auvent(C,h,f,u,y,w,dp,col){ // toile tendue : on s'y agrippe, on monte dessus, elle amortit les chutes
  const PO=h.PO,q=FACE[f];toileRayee(C.mou,(s,t)=>[...PO(f,u-w+2*w*s,y-t*.62-.05*sin(PI*s)*sin(PI*t),.05+t*dp),.05*sin(PI*s)*t],8,4,col,2*w,dp,[q[0]*.38,.92,q[1]*.38]);
  { // lambrequin
    const st=8;for(let i=0;i<st;i++){const a=-w+2*w*i/st,b=-w+2*w*(i+1)/st,c=i&1?col:[.80,.74,.62],A=PO(f,u+a,y-.62,.05+dp),B=PO(f,u+b,y-.62,.05+dp),D=PO(f,u+(a+b)/2,y-.84,.05+dp);qd(C.mou,D,B,A,D,c,VM.TOILE,[[.1,.2],[.2,0],[0,0],[.1,.2]],.5,[.3,0,0,.3])}}
  for(const s of[-1,1]){const a=PO(f,u+s*w,y-.62,.05+dp),b=PO(f,u+s*w,y-1.0,.05);tu(C.fin,a,b,.022,.022,5,FERC,VM.FER);tu(C.fin,a,PO(f,u+s*w,y,.04),.022,.022,5,FERC,VM.FER)}tu(C.fin,PO(f,u-w-.04,y-.62,.05+dp),PO(f,u+w+.04,y-.62,.05+dp),.026,.026,6,FERC,VM.FER);
  const p=PO(f,u,0,.05+dp/2),nx=q[0]*O_.c+q[1]*O_.s,nz=q[1]*O_.c-q[0]*O_.s;solide({x:wx_(p[0],p[2]),z:wz_(p[0],p[2]),r:atan2(-nz,nx),hx:dp/2+.03,hz:w,y0:y-.66,y1:y-.31,pen:-.31,mou:1,col});h.pri(f,u,y-.60,w,.05+dp,'auvent')}
function etal(C,x,z,r,col){cadre(x,z,r);const y=sol0(x,z),F_=C.fin;for(const i of[1,-1])for(const j of[1,-1])bo(F_,i*1.25,y+1.05+(j>0?0:.18),j*.75,.045,1.05+(j>0?0:.18),.045,BOIS,VM.BOIS,{f:15,w:1});bo(F_,0,y+.82,.15,1.3,.04,.62,BOIS,VM.BOIS);bo(F_,0,y+.42,.72,1.28,.36,.03,BOISF,VM.BOIS);
  toileRayee(C.mou,(s,t)=>[(s*2-1)*1.42,y+2.26-.36*t-.04*sin(PI*s)*sin(PI*t),(t*2-1)*.95,.04*sin(PI*t)],8,3,col,2.8,1.9,[0,.98,.19]);
  for(let i=0;i<4;i++){const cx=-.95+i*.63,cc=[[.85,.45,.16],[.75,.20,.16],[.55,.62,.25],[.88,.72,.30],[.50,.28,.40]][RG()*5|0];bo(F_,cx,y+.92,.2,.26,.07,.32,[.66,.52,.36],VM.BOIS);for(let k=0;k<17;k++){const a=cx+(RG()-.5)*.40,b=.2+(RG()-.5)*.50,h=y+1.0+(k>11?.05:0),q=.034+RG()*.010;for(const[p0,p1,r0,r1]of[[-1,-.55,.02,.80],[-.55,.1,.80,1],[.1,.65,1,.72],[.65,1,.72,.05]])tu(F_,[a,h+p0*q,b],[a,h+p1*q,b],r0*q,r1*q,9,cc,VM.TERRE,{sd:.2})}}
  // l'étal entier fait bloc : on ne se glisse pas entre le comptoir et la toile
  solide({x,z,r:r-PI/2,hx:.95,hz:1.40,y0:y+.9,y1:y+2.10,pen:-.18,mou:1,col});solide({x:wx_(0,.12),z:wz_(0,.12),r,hx:1.3,hz:.66,y0:y-.5,y1:y+.95,petit:1,col:BOIS});for(const[f,b]of[[1,.95],[-1,.95]])prisE(x,y+(f>0?1.93:2.27),z,f*O_.s,f*O_.c,1.35,b,'auvent')}
function arbre(C,x,z,H,cy){cadre(x,z,0);const y=sol0(x,z);if(cy){tu(C.fin,[0,y-.2,0],[0,y+1.2,0],.14,.11,6,[.45,.36,.28],VM.BOIS);for(let i=0;i<11;i++){const t=i/11,r=.92*sin(PI*pow(t*.90+.10,.62))+.06;feuilles(C.mou,0,y+.9+t*H,0,r,H/14,r,125,[.25,.33,.20],.105,.2+.6*t,1);if(i<10)tu(C.fin,[0,y+.8+t*H,0],[0,y+.8+(i+1)/11*H,0],r*.62,(.92*sin(PI*pow((i+1)/11*.90+.10,.62))+.06)*.62,8,[.17,.22,.13],VM.TERRE,{sd:.3})}}
  else{tu(C.fin,[0,y-.2,0],[.05,y+H*.5,.03],.15,.10,7,[.47,.38,.30],VM.BOIS);for(let i=0;i<4;i++){const a=i*1.7+RG();tu(C.fin,[.05,y+H*.48,.03],[cos(a)*.8,y+H*.72,sin(a)*.8],.07,.03,5,[.47,.38,.30],VM.BOIS)}for(let i=0;i<5;i++){const a=i*1.26+RG();feuilles(C.mou,cos(a)*H*.17,y+H*(.72+RG()*.14),sin(a)*H*.17,H*.21,H*.15,H*.21,150,[.38,.48,.24],.13,.7)}if(RG()<.7)feuilles(C.mou,0,y+H*.74,0,H*.33,H*.18,H*.33,34,[.92,.52,.14],.055,.6)}
  solide({x,z,r:0,hx:.16,hz:.16,y0:y-1,y1:y+(cy?1.2:H*.5),petit:1,poteau:1,col:[.35,.4,.2]});if(cy)solide({x,z,r:0,hx:.42,hz:.42,y0:y-1,y1:y+H+.4,poteau:1,col:[.25,.33,.2]})}
function charrette(C,x,z,r){cadre(x,z,r);const y=sol0(x,z),F_=C.fin;bo(F_,0,y+.82,0,1.0,.05,.62,BOIS,VM.BOIS);for(const s of[1,-1]){bo(F_,0,y+1.03,s*.6,1.0,.17,.03,BOIS,VM.BOIS);const N=12;for(let i=0;i<N;i++){const a=i/N*TAU,b=(i+1)/N*TAU;tu(F_,[cos(a)*.52+.1,y+.52+sin(a)*.52,s*.75],[cos(b)*.52+.1,y+.52+sin(b)*.52,s*.75],.045,.045,4,BOISF,VM.BOIS);if(i%2===0)tu(F_,[.1,y+.52,s*.75],[cos(a)*.52+.1,y+.52+sin(a)*.52,s*.75],.022,.022,4,BOISF,VM.BOIS)}}for(const s of[1,-1])tu(F_,[-.95,y+.8,s*.4],[-2.2,y+.25,s*.35],.035,.03,5,BOIS,VM.BOIS);
  for(let i=0;i<5;i++){const a=-.7+i*.34,b=(RG()-.5)*.5;tu(F_,[a,y+.86,b],[a+.05,y+1.25,b+.04],.20,.14,7,[.76,.66,.48],VM.TOILE,{bout:1})}solide({x,z,r,hx:1.0,hz:.80,y0:y-.4,y1:y+1.2,petit:1,col:BOIS});solide({x:wx_(-1.55,0),z:wz_(-1.55,0),r,hx:.65,hz:.42,y0:y-.4,y1:y+.62,petit:1,col:BOIS})}
function fontaine(C,x,z){cadre(x,z,0);const y=sol0(x,z),G_=C.gros,F_=C.fin,N=12;for(let i=0;i<N;i++){const a=(i-.5)/N*TAU,b=(i+.5)/N*TAU,R0=2.1,R1=1.82,p=(r,t)=>[cos(t)*r,sin(t)*r],A=p(R0,a),B=p(R0,b),c=p(R1,a),d=p(R1,b),q=(y0,y1,P,Q)=>qd(G_,[Q[0],y0,Q[1]],[P[0],y0,P[1]],[P[0],y1,P[1]],[Q[0],y1,Q[1]],PIER,VM.PIERRE,[[0,y0-y],[1.1,y0-y],[1.1,y1-y],[0,y1-y]],.3);q(y-.3,y+.72,A,B);q(y+.1,y+.72,d,c);qd(G_,[B[0],y+.72,B[1]],[A[0],y+.72,A[1]],[c[0],y+.72,c[1]],[d[0],y+.72,d[1]],PIER,VM.PIERRE,[[0,0],[1,0],[1,.3],[0,.3]],.3);
    qd(G_,[0,y+.55,0],[d[0],y+.55,d[1]],[c[0],y+.55,c[1]],[0,y+.55,0],[.18,.27,.29],VM.EAU,[[0,0],[1,0],[1,1],[0,1]],.1)}
  const R_=[[.42,0],[.34,.5],[.22,.8],[.20,1.5],[.34,1.75],[.95,1.98],[1.0,2.08],[.5,2.06],[.16,2.1],[.13,2.7],[.28,2.85],[.05,3.2]];for(let i=0;i<R_.length-1;i++)tu(F_,[0,y+R_[i][1],0],[0,y+R_[i+1][1],0],R_[i][0],R_[i+1][0],14,PIER,VM.PIERRE,{sd:.6});
  rond({x,z,y0:y-1,y1:y+.72,petit:1,col:PIER},2.04);rond({x,z,y0:y+1.7,y1:y+2.08,bal:1,col:PIER},.96);solide({x,z,r:0,hx:.36,hz:.36,y0:y,y1:y+1.9,poteau:1,col:PIER});V.pts.fontaine=[x,y,z]}

// --- église et beffroi ---
function eglise(){const P=PARVIS.y;let C=morceau(9,49);const col=[.83,.75,.63];
  const n={x:9,z:48,w:22,d:13,r:PI/2,ht:13,toit:1,col,nu:1,eglise:1};PLAN.push(n);maison(n);
  cadre(9,48,0);const G_=C.gros,F_=C.fin,z=-11.05;
  // façade : pilastres, portail, rosace
  for(const x of[-6.1,-3.2,3.2,6.1]){bo(G_,x,P+6.4,z-.15,.42,6.4,.28,PIER,VM.PIERRE,{v0:P});bo(F_,x,P+12.9,z-.2,.56,.18,.42,PIER,VM.PIERRE);bo(F_,x,P+.5,z-.2,.56,.5,.42,PIER,VM.PIERRE)}
  for(const x of[-6.1,-3.2,3.2,6.1])solide({x:9+x,z:48+z-.17,r:0,hx:.46,hz:.32,y0:P-1,y1:P+13.05,petit:1,col:PIER});for(const s of[1,-1])solide({x:9+s*1.62,z:48+z-.22,r:0,hx:.28,hz:.32,y0:P-1,y1:P+4.4,petit:1,col:PIER});prisE(9,P+13.48,48+z,0,-1,6.9,.62,'corniche');prisE(9,P+7.06,48+z,0,-1,6.7,.42,'corniche');prisE(9,P+5.8,48+z,0,-1,.8,.46,'linteau');for(const a of[-4.65,4.65])for(let q=1.6;q<12.6;q+=1.18){if(abs(q-7)<.5)continue;bo(F_,a,P+q,z-.06,.17,.08,.08,PIER,VM.PIERRE);prisE(9+a,P+q+.08,48+z,0,-1,.17,.14,'pierre')}
  bo(G_,0,P+13.2,z-.2,6.9,.28,.42,PIER,VM.PIERRE,{v0:P});bo(G_,0,P+6.9,z-.12,6.7,.16,.30,PIER,VM.PIERRE,{v0:P});
  bo(F_,0,P+2.1,z-.03,1.35,2.1,.05,[.44,.30,.22],VM.PORTE,{v0:P});for(const s of[1,-1])bo(F_,s*1.62,P+2.2,z-.22,.26,2.2,.30,PIER,VM.PIERRE,{v0:P});for(let i=0;i<9;i++){const a=i/8*PI,b=(i+1)/8*PI;if(i<8)tu(F_,[cos(a)*1.62,P+4.4+sin(a)*1.3,z-.2],[cos(b)*1.62,P+4.4+sin(b)*1.3,z-.2],.26,.26,6,PIER,VM.PIERRE)}
  {const y=P+9.9;for(let i=0;i<16;i++){const a=i/16*TAU,b=(i+1)/16*TAU;tu(F_,[cos(a)*1.45,y+sin(a)*1.45,z-.12],[cos(b)*1.45,y+sin(b)*1.45,z-.12],.17,.17,5,PIER,VM.PIERRE);if(i%2===0)tu(F_,[0,y,z-.08],[cos(a)*1.4,y+sin(a)*1.4,z-.08],.06,.05,4,PIER,VM.PIERRE)}for(let i=0;i<8;i++){const a=i/8*TAU,b=(i+1)/8*TAU;qd(G_,[0,y,z-.06],[cos(a)*1.4,y+sin(a)*1.4,z-.06],[cos(b)*1.4,y+sin(b)*1.4,z-.06],[0,y,z-.06],[.3,.3,.3],VM.VITRE,[[.5,.5],[.6,.6],[.4,.6],[.5,.5]],.9)}}
  for(let i=0;i<3;i++)bo(G_,0,P-.2+.13*(3-i)-.0,z-.55-i*.42,3.4+i*.35,.2,.5+i*.05,PIER,VM.PIERRE);solide({x:9,z:48+z-.8,r:0,hx:3.7,hz:.8,y0:P-1,y1:P+.36,petit:1,col:PIER});
  V.lampes.push([9-2.6,P+3,48+z-1,1.2],[9+2.6,P+3,48+z-1,1.2]);for(const s of[1,-1])lampion(C,[s*2.6,P+3,z-.75]);
  // beffroi
  const bx=-7,bz=41,H=22;C=morceau(bx,bz);cadre(bx,bz,0);const g=C.gros,f=C.fin,W=3;bo(g,0,P+H/2-1,0,W,H/2+1,W,[.80,.70,.57],VM.PIERRE,{f:31,v0:P,sd:.4});solide({x:bx,z:bz,r:0,hx:W,hz:W,y0:P-4,y1:P+H,col:PIER,tour:1});
  for(const y of[4.6,9.2,13.8,18.4,21.8])bo(g,0,P+y,0,W+.16,.14,W+.16,PIER,VM.PIERRE,{v0:P});
  for(const s of[1,-1])for(const t of[1,-1])for(let y=.3,i=0;y<21.5;y+=.52,i++)bo(f,s*(W-.22+(i&1?.05:0)),P+y,t*(W-.22),(i&1?.36:.30),.23,(i&1?.30:.36),PIER,VM.PIERRE,{f:31});
  for(let q=0;q<4;q++){const a=q*PI/2;cadre(bx,bz,a);for(const y of[6.6,11.3,15.9]){qd(g,[-.35,P+y-.9,W+.02],[.35,P+y-.9,W+.02],[.35,P+y+.9,W+.02],[-.35,P+y+.9,W+.02],[.2,.2,.2],VM.VITRE,[[.1,.1],[.4,.1],[.4,.9],[.1,.9]],.2);bo(f,0,P+y+1.05,W+.05,.62,.12,.10,PIER,VM.PIERRE);bo(f,0,P+y-1.0,W+.08,.62,.09,.16,PIER,VM.PIERRE);for(const s of[1,-1])bo(f,s*.45,P+y,W+.04,.10,.92,.08,PIER,VM.PIERRE)}const nx=sin(a),nz=cos(a),pr=(u,y,w,o,t)=>prisE(bx+u*nz+W*nx,P+y,bz-u*nx+W*nz,nx,nz,w,o,t);for(const y of[4.6,9.2,13.8,18.4,21.8])pr(0,y+.14,W+.1,.16,'corniche');for(const y of[6.6,11.3,15.9]){pr(0,y+1.17,.60,.15,'linteau');pr(0,y-.91,.60,.24,'appui')}for(let y=1.2;y<21;y+=.95)for(const x of[-1.5+RG()*.4,1.5-RG()*.4]){bo(f,x,P+y,W+.05,.15,.09,.10,PIER,VM.PIERRE);pr(x,y+.09,.15,.15,'pierre')}}
  cadre(bx,bz,0);for(const s of[1,-1])for(const t of[1,-1]){bo(g,s*(W-.55),P+H+2.1,t*(W-.55),.55,2.1,.55,PIER,VM.PIERRE,{f:15,v0:P});solide({x:bx+s*(W-.55),z:bz+t*(W-.55),r:0,hx:.55,hz:.55,y0:P+H-.2,y1:P+H+4.2,poteau:1,col:PIER})}
  bo(g,0,P+H+4.45,0,W+.25,.27,W+.25,PIER,VM.PIERRE,{v0:P});solide({x:bx,z:bz,r:0,hx:W+.2,hz:W+.2,y0:P+H+4.2,y1:P+H+4.72,bal:1,col:PIER});
  const yt=P+H+4.72,t=[0,yt+5.2,0],b=[[W,yt,W],[W,yt,-W],[-W,yt,-W],[-W,yt,W]];for(let i=0;i<4;i++){const A=b[i],B=b[(i+1)%4];qd(g,A,B,t,t,[.5,.6,.5],VM.CUIVRE,[[0,0],[6,0],[3,6],[3,6]],.4)}tu(f,[0,yt+4.9,0],[0,yt+7.2,0],.07,.03,6,FERC,VM.FER);tu(f,[0,yt+5.5,0],[0,yt+5.9,0],.05,.22,8,[.8,.62,.3],VM.CUIVRE);tu(f,[0,yt+5.9,0],[0,yt+6.2,0],.22,.04,8,[.8,.62,.3],VM.CUIVRE);
  // cloche, poutre et vasque du signal
  bo(f,0,P+H+3.9,0,W-1,.13,.13,BOISF,VM.BOIS);const cl=[[.10,3.72],[.32,3.6],[.38,3.2],[.46,2.85],[.62,2.6],[.66,2.5]];for(let i=0;i<5;i++)tu(f,[0,P+H+cl[i][1],0],[0,P+H+cl[i+1][1],0],cl[i][0],cl[i+1][0],14,[.62,.50,.30],VM.FER);
  tu(f,[0,P+H,-1.5],[0,P+H+.75,-1.5],.16,.10,8,PIER,VM.PIERRE);tu(f,[0,P+H+.75,-1.5],[0,P+H+1.0,-1.5],.16,.46,10,FERC,VM.FER);tu(f,[0,P+H+.95,-1.5],[0,P+H+.97,-1.5],.42,.42,10,[.16,.12,.10],VM.TERRE,{bout:1});solide({x:bx,z:bz-1.5,r:0,hx:.3,hz:.3,y0:P+H-.2,y1:P+H+1.0,petit:1,col:FERC});V.pts.signal=[bx,P+H,bz-1.5];V.pts.tour=[bx,P+H,bz]}

function bateau(x,z,r,L,mats){cadre(x,z,r);const C=morceau(clamp(x,-59,59),-55),G_=C.gros,F_=C.fin,y=-1.6,N=14,K=6,g=[],hw=L*.13;
  const pt=(i,j)=>{const t=i/N,s=t*2-1,e=pow(max(0,1-pow(abs(s),s>0?2.4:4)),.62),q=j/K,w=hw*e*pow(q,.42)+.03,yy=y-1.1+q*(2.5+1.0*s*s*(s>0?1.3:1)),X=s*L/2+(s>0?q*.9*t:0);return[X,yy,w]};
  for(const sd of[1,-1]){const I=[];for(let j=0;j<=K;j++)for(let i=0;i<=N;i++){const p=pt(i,j),a=pt(min(i+1,N),j),b=pt(i,min(j+1,K)),c=pt(max(i-1,0),j),d=pt(i,max(j-1,0));let n=cross([a[0]-c[0],a[1]-c[1],(a[2]-c[2])],[b[0]-d[0],b[1]-d[1],b[2]-d[2]]);n=unit(n);if(n[2]<0)n=n.map(q=>-q);const X=n[0]*O_.c+n[2]*sd*O_.s,Z=n[2]*sd*O_.c-n[0]*O_.s;I.push(G_.v(wx_(p[0],p[2]*sd),p[1],wz_(p[0],p[2]*sd),X,n[1],Z,j===K-1||j===K?[.55,.36,.24]:j===K-2?[.30,.40,.42]:[.36,.27,.20],p[1]*1.0,p[0],VM.BOIS,.3,0,1))}
    for(let j=0;j<K;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i;sd>0?(G_.t(I[a],I[a+1],I[a+N+2]),G_.t(I[a],I[a+N+2],I[a+N+1])):(G_.t(I[a],I[a+N+2],I[a+1]),G_.t(I[a],I[a+N+1],I[a+N+2]))}}
  for(let i=0;i<N;i++){const a=pt(i,K-1),b=pt(i+1,K-1);qd(G_,[a[0],a[1]-.1,a[2]],[b[0],b[1]-.1,b[2]],[b[0],b[1]-.1,-b[2]],[a[0],a[1]-.1,-a[2]],[.62,.50,.36],VM.BOIS,[[a[2],a[0]],[b[2],b[0]],[-b[2],b[0]],[-a[2],a[0]]],.3)}
  const pont=y+.95;solide({x,z,r,hx:L*.40,hz:hw*.8,y0:y-2,y1:pont,petit:1,col:BOIS});
  for(let k=0;k<mats;k++){const mx=mats>1?lerp(-L*.24,L*.20,k/(mats-1)):-.05*L,H=L*(.62-.08*k);tu(F_,[mx,pont-.5,0],[mx,pont+H,0],.16,.07,8,[.55,.43,.30],VM.BOIS);solide({x:wx_(mx,0),z:wz_(mx,0),r,hx:.14,hz:.14,y0:pont,y1:pont+H,poteau:1,petit:1,col:BOIS});
    for(const[t,w]of[[.58,.26],[.84,.17]]){const yy=pont+H*t,W=L*w;tu(F_,[mx+.2,yy,-W],[mx+.2,yy,W],.07,.07,6,[.55,.43,.30],VM.BOIS);for(let i=0;i<8;i++){const a=-W*.92+i*W*.23,rr=.17+.05*sin(i*2.1);tu(F_,[mx+.24,yy-.17,a],[mx+.24,yy-.17+.02*sin(i),a+W*.235],rr,rr*.92,7,[.87,.81,.69],VM.TOILE)}}
    for(const s of[1,-1])for(const o of[-.9,0,.9])tu(F_,[mx+o,pont+.3,s*hw*.9],[mx,pont+H*.82,0],.014,.012,3,[.3,.25,.2],VM.CORDE)}
  if(mats)tu(F_,[L*.46,pont+.7,0],[L*.70,pont+2.0,0],.11,.05,6,[.55,.43,.30],VM.BOIS)}

function construireVille(){
  RG=RNG(77);PLAN=[];const R_=RG;
  // --- îlots : [x0,z0,x1,z1,inclinaison] ---
  const I=[[-62,-45.5,-44,-30.5,.0],[-40,-45.5,-20,-30,.03],[-16,-45.5,4,-30.5,-.02],[8.5,-45.5,30,-30.5,.02],[34.5,-45.5,60,-30,.0],
   [-60,-25,-38,-9,-.03],[-33.5,-25.5,-15.5,-8.5,.04],[25.5,-25,42.5,-8.5,-.03],[47,-25,62,-9,.03],
   [-62,-3.5,-42,12.5,.02],[-37.5,-3.5,-18.5,13,-.03],[-14,-3,5.5,12.5,.02],[10,-3,30,12.5,-.02],[35,-3.5,60,13,.03],
   [-60,18.5,-40.5,35,-.03],[-36,18,-17.5,35.5,.03],[31.5,18,60,35.5,.02],
   [-62,41,-36.5,57,.02],[-32,41,-17.5,57.5,-.04],[31.5,41,46,57,.03],[50.5,41,62,57,-.02]];
  for(const[x0,z0,x1,z1,r]of I){const W=x1-x0,D=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2,co=cos(r),si=sin(r),rows=D>13?2:1;let base=7+R_()*3;
    for(let k=0;k<rows;k++){const n=max(1,round(W/(7.4+R_()*2.2)));let w=[];for(let i=0;i<n;i++)w.push(.82+R_()*.36);const s=w.reduce((a,b)=>a+b);w=w.map(v=>v/s*W);let x=-W/2;
      for(let i=0;i<n;i++){const d=D/rows*(.93+R_()*.07),lx=x+w[i]/2,lz=rows>1?(k?1:-1)*(D/2-d/2):0,terr=R_()<.36,ht=clamp(base+(R_()-.5)*4.4,5.6,12.2);x+=w[i];if(R_()<.035&&rows>1)continue;
        PLAN.push({x:cx+lx*co+lz*si,z:cz+lz*co-lx*si,w:w[i]+.02,d,r,ht:round(ht*2)/2,toit:terr?0:1})}}}
  for(const h of PLAN.slice())maison(h);
  eglise();
  // --- faubourgs et remparts : décor lointain ---
  const rem=(x,z,hx,hz)=>{cadre(x,z,0);const y=min(sol0(x-hx,z-hz),sol0(x+hx,z+hz)),C=morceau(x,z),y1=sol0(x,z)+7.5;bo(C.gros,0,(y-3+y1)/2,0,hx,(y1-y+3)/2,hz,[.74,.66,.54],VM.PIERRE,{f:31,v0:y});for(let u=-max(hx,hz)+.5;u<max(hx,hz);u+=1.7){const ax=hx>hz,ex=ax?(z>0?1:-1):(x>0?1:-1),px=ax?u:ex*(hx-.24),pz=ax?ex*(hz-.24):u;bo(C.gros,px,y1+.44,pz,ax?.5:.24,.46,ax?.24:.5,[.74,.66,.54],VM.PIERRE,{f:31});solide({x:x+px,z:z+pz,r:0,hx:ax?.5:.24,hz:ax?.24:.5,y0:y1-.3,y1:y1+.90,petit:1,merlon:1,col:PIER})}solide({x,z,r:0,hx,hz,y0:y-3,y1,col:PIER})};
  for(let z=-42;z<62;z+=17){rem(-68.5,z+8.5,.9,8.6);rem(68.5,z+8.5,.9,8.6)}for(let x=-68;x<68;x+=17)rem(x+8.5,66,8.6,.9);
  for(const[x,z]of[[-68.5,-42],[68.5,-42],[-68.5,66],[68.5,66],[-68.5,10],[68.5,10],[0,66]]){cadre(x,z,0);const y=sol0(x,max(z,-49)),C=morceau(x,z),r=2.6,y1=y+11;for(let i=0;i<1;i++)tu(C.gros,[0,y-4,0],[0,y1,0],r,r,14,[.74,.66,.54],VM.PIERRE,{bout:1,sd:.4});tu(C.gros,[0,y1-.9,0],[0,y1-.4,0],r,r+.3,14,PIER,VM.PIERRE);tu(C.gros,[0,y1-.4,0],[0,y1+.7,0],r+.3,r+.3,14,PIER,VM.PIERRE,{bout:1});tu(C.gros,[0,y1+.7,0],[0,y1+3.4,0],r+.55,.05,16,TUILE,VM.TUILE);tu(C.gros,[0,y1+.55,0],[0,y1+.7,0],r+.2,r+.55,16,BOISF,VM.BOIS);rond({x,z,y0:y-4,y1:y1+.66,col:PIER},r+.12);rond({x,z,y0:y1+.5,y1:y1+.70,cone:2.70,R:r+.55,tourR:1,col:TUILE},r+.50)}
  // --- le port ---
  for(let x=-64;x<64;x+=4){cadre(x+2,-50,0);const C=morceau(x+2,-49);bo(C.gros,0,-1.4,0,2,1.52,.35,PIER,VM.PIERRE,{f:19,v0:-3,ou:x});if(((x/4)|0)%2===0){tu(C.fin,[0,.1,.35],[0,.62,.35],.14,.17,8,FERC,VM.FER,{bout:1});solide({x:x+2,z:-49.65,r:0,hx:.17,hz:.17,y0:-.5,y1:.63,petit:1,col:FERC})}}
  bateau(-24,-57.5,.06,19,2);bateau(17,-58,3.05,22,3);bateau(44,-56,.1,11,1);for(const[x,z,r]of[[-46,-53,.3],[-6,-53,-.2],[33,-53.3,.1],[54,-53,.5],[3,-62,.8]])bateau(x,z,r,5.2,0);
  // --- places, objets de rue ---
  let C=morceau(5,-16);fontaine(C,5,-16);
  const T=[[-4,-20,.1,[.74,.28,.22]],[-6.5,-13.5,1.5,[.25,.42,.46]],[12,-21,.05,[.82,.58,.22]],[16.5,-12.5,-1.6,[.70,.30,.24]],[.5,-10.2,3.1,[.30,.46,.40]],[9.5,-10.3,3.2,[.80,.55,.25]]];for(const[x,z,r,c]of T)etal(morceau(x,z),x,z,r,c);
  for(const[x,z]of[[-8.5,-22.5],[18.5,-22],[-8.6,-9.5],[18.8,-9.2]])arbre(morceau(x,z),x,z,4.6+R_(),0);for(const[x,z]of[[-11,30],[24.5,24],[24.5,30],[24.5,36],[24.5,44],[-11.5,52],[-3,58]])arbre(morceau(x,z),x,z,6.5+R_()*2,1);
  const lampadaire=(x,z)=>{cadre(x,z,0);const D=morceau(x,z),y=sol0(x,z);bo(D.fin,0,y+.22,0,.30,.24,.30,PIER,VM.PIERRE);tu(D.fin,[0,y+.45,0],[0,y+2.7,0],.075,.055,8,FERC,VM.FER);tu(D.fin,[0,y+2.7,0],[0,y+2.8,0],.12,.12,6,FERC,VM.FER,{bout:1});lampion(D,[0,y+3.0,0]);V.lampes.push([x,y+3,z,1.25]);solide({x,z,r:0,hx:.3,hz:.3,y0:y-1,y1:y+.46,petit:1,poteau:1,col:PIER})},banc=(x,z,r)=>{cadre(x,z,r);const D=morceau(x,z),y=sol0(x,z);bo(D.fin,0,y+.44,0,1.0,.06,.26,PIER,VM.PIERRE);for(const s of[1,-1])bo(D.fin,s*.72,y+.19,0,.12,.2,.22,PIER,VM.PIERRE);solide({x,z,r,hx:1,hz:.26,y0:y-.5,y1:y+.5,petit:1,col:PIER})},bac=(x,z)=>{cadre(x,z,0);const D=morceau(x,z),y=sol0(x,z);bo(D.fin,0,y+.34,0,.5,.36,.5,[.72,.44,.32],VM.TERRE);bo(D.fin,0,y+.72,0,.56,.05,.56,[.72,.44,.32],VM.TERRE);solide({x,z,r:0,hx:.55,hz:.55,y0:y-.5,y1:y+.77,petit:1,col:[.7,.45,.33]});tu(D.fin,[0,y+.7,0],[.03,y+1.7,.02],.06,.045,6,[.47,.38,.30],VM.BOIS);feuilles(D.mou,0,y+2.15,0,.62,.55,.62,260,[.36,.47,.23],.10,.5);feuilles(D.mou,0,y+2.1,0,.66,.55,.66,22,[.93,.53,.14],.05,.5)};
  for(const[x,z]of[[-3,24],[-3,32],[20,26],[20,34.5],[-8.4,-15],[19,-16]])lampadaire(x,z);for(const[x,z,r]of[[-6,28,PI/2],[22.4,30,PI/2],[4.5,19.6,0],[13.5,19.6,0]])banc(x,z,r);for(const[x,z]of[[4.2,34.6],[13.8,34.6],[-9.6,24],[22.6,21.5]])bac(x,z);
  charrette(morceau(14,-16.5),14.5,-17,.5);charrette(morceau(-30,-28),-28,-27.6,.1);charrette(morceau(18,22),17,23,2.2);charrette(morceau(-10,-47.8),-9,-47.6,.05);
  const rues=[-27.7,-5.8,15.5,38.3];for(let i=0;i<34;i++){const z=rues[R_()*4|0]+(R_()<.5?-1.5:1.5)*.95,x=-58+R_()*116;if(abs(z+16)<9&&x>-12&&x<22||z>17&&z<60&&x>-12&&x<27||dedans(x,sol0(x,z)+.4,z,.5))continue;const D=morceau(x,z);cadre(x,z,R_()*3);const y=sol0(x,z);R_()<.5?tonneau(D,0,y,0):caisse(D,0,y,0,.34+R_()*.14,0);if(R_()<.4)tonneau(D,.75,sol0(wx_(.75,0),wz_(.75,0)),.1)}
  for(let x=-56;x<60;x+=7.5){const z=-48.6+R_()*.8,D=morceau(x,z);cadre(x,z,R_()*2);const k=R_();if(k<.4){caisse(D,0,0,0,.5,0);caisse(D,1.05,0,.1,.42,0);if(R_()<.6)caisse(D,.4,1.0,0,.38,0)}else if(k<.8)for(let i=0;i<3;i++)tonneau(D,i*.7,0,(i&1)*.4);else charrette(D,x,z,.2)}
  // --- toiles tendues au-dessus des boutiques ---
  for(const h of V.maisons){if(h.loin||h.eglise)continue;for(let f=0;f<4;f++){if(R_()>.17)continue;cadre(h.x,h.z,h.r);const p=h.PO(f,0,0,1.2),x=wx_(p[0],p[2]),z=wz_(p[0],p[2]),y=sol0(x,z);if(dedans(x,y+1.5,z,.3)||z<-50)continue;auvent(morceau(h.x,h.z),h,f,0,y+3.1,min(1.7,(f<2?h.hx:h.hz)*.55),1.5,[[.74,.28,.22],[.25,.42,.46],[.82,.58,.22],[.36,.48,.36]][R_()*4|0])}}
  // --- ponts de bois, cordes et arches entre les toits ---
  const H=V.maisons.filter(h=>!h.loin&&!h.eglise);const bord=(h,q)=>{const dx=q.x-h.x,dz=q.z-h.z,lx=dx*h.S.c-dz*h.S.s,lz=dx*h.S.s+dz*h.S.c;return[lx,lz]};
  for(let i=0;i<H.length;i++)for(let j=i+1;j<H.length;j++){const a=H[i],b=H[j];if(hypot(a.x-b.x,a.z-b.z)>18)continue;
    // segment le plus court entre deux façades en vis-à-vis
    for(const f of[0,1,2,3]){cadre(a.x,a.z,a.r);const L=(f<2?a.hx:a.hz)-.9,u=(R_()-.5)*2*L,p=a.PO(f,u,0,0),x0=wx_(p[0],p[2]),z0=wz_(p[0],p[2]),nx=(FACE[f][0]*O_.c+FACE[f][1]*O_.s),nz=(FACE[f][1]*O_.c-FACE[f][0]*O_.s);
      const y0=a.toit?(f<2?a.y:a.y+a.rh*(1-abs(p[2])/a.hz)):a.y+.92;const q=sonde(x0+nx*.3,min(a.y,b.y)-.5,z0+nz*.3,nx,nz,8.5);if(!q||q.S!==b.S||q.d<2.2||q.d>7)continue;
      const g=q.d+.3,x1=x0+nx*g,z1=z0+nz*g,[lx,lz]=bord(b,{x:x1,z:z1}),y1=b.toit?hautL(b.S,clamp(lx,-b.hx,b.hx),clamp(lz,-b.hz,b.hz)):b.y+.92,dy=y1-y0;if(abs(dy)>1.7)continue;const pris=V.poutres.some(k=>hypot(k.x-(x0+x1)/2,k.z-(z0+z1)/2)<4.5);if(pris)continue;const k=R_();if(k>.62)continue;
      const mx=(x0+x1)/2,mz=(z0+z1)/2,rr=atan2(-nz,nx),C2=morceau(mx,mz);cadre(mx,mz,rr);
      if(k<.40){const l=g/2+.75,pe=dy*l/(g/2);for(const s of[-.085,.085]){const A=[-l,(y0+y1)/2-pe/2+.02,s],B=[l,(y0+y1)/2+pe/2+.02,s];tu(C2.fin,A,B,.095,.085,7,[.50,.38,.27],VM.BOIS,{bout:1})}for(let t=-l+.4;t<l;t+=.8)bo(C2.fin,t,(y0+y1)/2+pe/2*t/l+.06,0,.03,.045,.20,[.6,.5,.38],VM.CORDE);solide({x:mx,z:mz,r:rr,hx:l,hz:.20,y0:(y0+y1)/2-.3,y1:(y0+y1)/2+.11,pen:pe/2,fin:1,poutre:1,col:BOIS});V.poutres.push({x:mx,z:mz,a:[x0,y0,z0],b:[x1,y1,z1]})}
      else{ // corde à fanions
        const l=g/2+.15,ym=(y0+y1)/2+.05,pe=dy/2,N=10,Y=t=>ym+pe*t-.32*(1-t*t);for(let s=0;s<N;s++){const a=s/N*2-1,b=(s+1)/N*2-1;tu(C2.fin,[a*l,Y(a),0],[b*l,Y(b),0],.018,.018,4,[.58,.48,.36],VM.CORDE);const m=(a+b)/2,cc=[[.78,.26,.20],[.88,.72,.36],[.26,.44,.50],[.88,.84,.74]][s%4],y=Y(m)-.02,w=.15;const I=[[-w,0],[w,0],[0,-.42]].map((q,i)=>C2.mou.v(wx_(m*l+q[0],0),y+q[1],wz_(m*l+q[0],0),O_.s,0,O_.c,cc,q[0],q[1],VM.TOILE,.5,i===2?.7:0,1));C2.mou.t(I[0],I[2],I[1])}
        solide({x:mx,z:mz,r:rr,hx:l,hz:.09,y0:ym-.6,y1:ym+.02,pen:pe,sag:.32,fin:1,corde:1,col:BOIS});V.cordes.push({x:mx,z:mz});V.poutres.push({x:mx,z:mz,a:[x0,y0,z0],b:[x1,y1,z1],corde:1})}}}
  // arches de pierre au-dessus des ruelles
  let na=0;for(let i=0;i<H.length&&na<9;i++){const a=H[i];for(const f of[0,2]){if(na>=9)break;cadre(a.x,a.z,a.r);const p=a.PO(f,(R_()-.5)*1.5,0,0),x0=wx_(p[0],p[2]),z0=wz_(p[0],p[2]),nx=FACE[f][0]*O_.c+FACE[f][1]*O_.s,nz=FACE[f][1]*O_.c-FACE[f][0]*O_.s,gy=sol0(x0,z0),q=sonde(x0+nx*.3,gy+4.8,z0+nz*.3,nx,nz,6);if(!q||q.d<3||q.d>5.6||R_()<.5)continue;const g=q.d+.3,mx=x0+nx*g/2,mz=z0+nz*g/2;if(V.S.some(s=>s.arche&&hypot(s.x-mx,s.z-mz)<9))continue;cadre(mx,mz,atan2(-nz,nx));const C2=morceau(mx,mz),y=sol0(mx,mz)+4.4,N=9,W=.55,G_=C2.gros,Rr=g/2;
      for(let k=0;k<N;k++){const A=k/N*2-1,B=(k+1)/N*2-1,ya=y-.1-1.1*(1-sqrt(max(0,1-A*A*.96))),yb=y-.1-1.1*(1-sqrt(max(0,1-B*B*.96)));qd(G_,[A*Rr,ya,-W],[B*Rr,yb,-W],[B*Rr,yb,W],[A*Rr,ya,W],PIER,VM.PIERRE,[[0,0],[.6,0],[.6,1.1],[0,1.1]],.4,0,.6);for(const s of[1,-1]){const P=[[A*Rr,ya,s*W],[B*Rr,yb,s*W],[B*Rr,y+.35,s*W],[A*Rr,y+.35,s*W]],U=[[A*Rr,ya-y],[B*Rr,yb-y],[B*Rr,.35],[A*Rr,.35]];s>0?qd(G_,...P,PIER,VM.PIERRE,U,.4):qd(G_,P[1],P[0],P[3],P[2],PIER,VM.PIERRE,[U[1],U[0],U[3],U[2]],.4)}}
      bo(G_,0,y+.42,0,Rr,.08,W+.07,PIER,VM.PIERRE);solide({x:mx,z:mz,r:atan2(-nz,nx),hx:Rr,hz:W,y0:y-.4,y1:y+.5,arche:1,col:PIER});V.lampes.push([mx,y-.45,mz,1.1]);lampion(C2,[0,y-.5,0]);na++}}
  // --- sol : pavés, dalles, jardins ---
  const pas=2;for(let x=-70;x<70;x+=pas)for(let z=-50;z<70;z+=pas){const C2=morceau(x+1,z+1);cadre(0,0,0);const cxx=x+1,czz=z+1,pl=boite(cxx,czz,PLACE.x0,PLACE.z0,PLACE.x1,PLACE.z1,.1)>.5,pv=boite(cxx,czz,PARVIS.x0+1,PARVIS.z0+1,PARVIS.x1-1,PARVIS.z1,.1)>.5,qu=z<-46,ex=abs(cxx)>67||czz>65,m=ex?VM.HERBE:pl||pv||qu?VM.DALLE:VM.PAVE,c=ex?[.55,.52,.34]:pl?[.80,.72,.60]:pv?[.82,.75,.64]:qu?[.72,.67,.59]:[.68,.62,.55],P=(a,b)=>{const zz=max(b,-49.99);return[a,sol0(a,zz),zz]};
    const A=P(x,z+pas),B=P(x+pas,z+pas),D=P(x+pas,z),E=P(x,z),nn=p=>{const e=.6,q=unit([sol0(p[0]-e,p[2])-sol0(p[0]+e,p[2]),2*e,sol0(p[0],max(p[2]-e,-49.9))-sol0(p[0],p[2]+e)]);return q};const I_=[A,B,D,E].map(p=>{const n=nn(p);return C2.gros.v(p[0],p[1],p[2],n[0],n[1],n[2],c,p[0],p[2],m,.3,0,1)});C2.gros.t(I_[0],I_[1],I_[2]);C2.gros.t(I_[0],I_[2],I_[3])}
  // --- lanternes de rue supplémentaires sur les longues façades ---
  for(const h of H)for(const f of[0,1]){if(R_()<.55)continue;cadre(h.x,h.z,h.r);const u=(R_()-.5)*h.hx,p=h.PO(f,u,0,.36),x=wx_(p[0],p[2]),z=wz_(p[0],p[2]),y=sol0(x,z)+2.9;if(z<-49||dedans(x+FACE[f][0]*.5,y,z+FACE[f][1]*.5,.4)||V.lampes.some(l=>hypot(l[0]-x,l[2]-z)<11))continue;p[1]=y;const C2=morceau(h.x,h.z);lanterne(C2,p);const q=h.PO(f,u,y+.42,.0);tu(C2.fin,[p[0],y+.42,p[2]],q,.014,.014,4,FERC,VM.FER)}
  poseFoins(H);
  // faubourgs : silhouettes derrière les remparts
  const q0=[];for(let i=0;i<150;i++){const s=i%3,t=R_(),x=s===0?-76-R_()*46:s===1?76+R_()*46:-110+t*220,z=s===2?74+R_()*52:-40+t*150;if(q0.some(p=>hypot(p[0]-x,p[1]-z)<9))continue;q0.push([x,z])}
  for(const[x,z]of q0)maison({x,z,w:7+R_()*4,d:7+R_()*3,r:R_()*6,ht:5+R_()*4,toit:1,loin:1});
  V.terrasses=V.terrasses.filter(t=>abs(t.x)<62&&t.z<58);
  planRues();return V}
function monteVille(){R.ville=[];for(const[k,c]of V.ch){void k;const o={gros:c.gros.upload(),fin:c.fin.upload(),mou:c.mou.upload(),duv:c.duv.upload()};const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const n of['gros','fin','mou','duv'])if(o[n])for(let i=0;i<3;i++){lo[i]=min(lo[i],o[n].lo[i]);hi[i]=max(hi[i],o[n].hi[i])}o.lo=lo;o.hi=hi;R.ville.push(o)}V.ch.clear()}
// carte des hauteurs (teinte + altitude) pour la lumière indirecte
function carteHauteurs(){const N=256,d=new Float32Array(N*N*4),x0=GIO[0],z0=GIO[2],px=GIT[0]/N,pz=GIT[2]/N;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=x0+(i+.5)*px,z=z0+(j+.5)*pz;haut(x,z,99,0,false);const S=HR.S,o=(j*N+i)*4,c=S&&S.col?S.col:z<-50?[.15,.25,.3]:[.62,.56,.49];let y=HR.y;if(S&&(S.mou||S.bal||S.poteau||S.arche||S.foin))y=haut(x,z,S.y0-.1,0,false);d[o]=c[0];d[o+1]=c[1];d[o+2]=c[2];d[o+3]=z<-50?-1.6:y}
  const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+UNITS.uHM);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,N,N,0,gl.RGBA,gl.FLOAT,d);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);R.hm=t}
// côte et collines au loin
function coteMesh(){const P=[],N=[],I=[],nz=tileNoise(5),A=120,Rn=22,h=(x,z)=>{const r=hypot(x,z),a=atan2(z,x);const terre=smooth(-.10,.28,sin(a)+.18*sin(a*3+1))+.85*smooth(330,520,r)*smooth(.35,.75,fbm(nz,a/TAU+.5,.3,4,3));const n=fbm(nz,x/900+.5,z/900+.5,3,5);const pr=smooth(66,130,z)*1+smooth(68,150,abs(x));return-9+terre*(9+min(10.5,max(0,10.5*smooth(-40,62,z)))-.8)*1.0*min(1,pr+.0)+terre*(150*pow(n,1.7)+20)*smooth(130,620,r)-(1-min(1,pr))*0};
  for(let j=0;j<=Rn;j++)for(let i=0;i<=A;i++){const r=62*pow(1.17,j),a=i/A*TAU,x=cos(a)*r,z=sin(a)*r;let y=h(x,z);if(abs(x)<69&&z<67)y=-9;P.push(x,y,z);const e=r*.03;const n=unit([h(x-e,z)-h(x+e,z),2*e,h(x,z-e)-h(x,z+e)]);N.push(...n)}
  for(let j=0;j<Rn;j++)for(let i=0;i<A;i++){const a=j*(A+1)+i,b=a+A+1;I.push(a,a+1,b,b,a+1,b+1)}
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);for(const[k,q]of[[0,P],[1,N]]){gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(q),gl.STATIC_DRAW);gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,3,gl.FLOAT,false,0,0)}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),gl.STATIC_DRAW);gl.bindVertexArray(null);return{vao,n:I.length}}
