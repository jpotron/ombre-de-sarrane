// ============================================================
// MOUVEMENT : marche, course, sauts, escalade par les prises, grappin, saut de l'ange
// ============================================================
const GR=19.5,RAY=.30,PEND=1.90; // PEND : hauteur des mains au-dessus des pieds quand on est suspendu
const agile=e=>e.agile!==false;          // enjambe les obstacles bas
const acrobate=e=>e===G.P||!!e.acro;     // grimpe et saute de toit en toit (héros, passeur)
function physique(e,dt){if(e.mode==='corps')return;if(e.kx||e.kz){const k=exp(-7*dt);e.kx*=k;e.kz*=k;if(abs(e.kx)+abs(e.kz)<.05)e.kx=e.kz=0}
  if(e.mode==='act')acte(e,dt);else if(e.mode==='mur')grimpe(e,dt);else if(e.mode==='air')vole(e,dt);else if(e.mode==='foin')dansFoin(e,dt);else marche(e,dt)}
// geste scripté : trajectoire imposée
function acte(e,dt){const a=e.act;a.t+=dt;const u=clamp(a.t/a.T);a.f(u,a,dt);if(a.t>=a.T){e.act=null;e.mode='sol';if(a.fin)a.fin()}}
function lance(e,T,f,fin,o={}){e.mode='act';e.act=Object.assign({t:0,T,f,fin,tient:0},o);e.vx=e.vz=0;e.vy=0;e.saut=null}
function marche(e,dt){if(e.colle>0)e.colle-=dt;if(e.frot>0)e.frot-=dt;const k=1-exp(-(e.iv>.1?11:15)*dt),libre=!e.clip||!e.clip.lunge&&!e.clip.full;const wx=libre||e.clip.roll?e.ix*e.iv:0,wz=libre||e.clip.roll?e.iz*e.iv:0;e.vx+=(wx-e.vx)*k;e.vz+=(wz-e.vz)*k;
  let ax=e.kx,az=e.kz;const c=e.clip;if(c&&c.lunge&&e.ct>=c.lunge[0]&&e.ct<c.lunge[1]){const v=(e.lun??c.lunge[2])/(c.lunge[1]-c.lunge[0])*e.rate*(e.ts||1);ax+=sin(e.yaw)*v;az+=cos(e.yaw)*v}
  if(c&&c.hop){const u=(e.ct-c.hop[0])/(c.hop[1]-c.hop[0]);e.h=u>0&&u<1?4*u*(1-u)*c.hop[2]:0}else e.h=0;
  const sp=hypot(e.vx,e.vz),p={x:e.x+(e.vx+ax)*dt,y:e.y,z:e.z+(e.vz+az)*dt},acro=acrobate(e);
  // poutres et cordes : on reste dans l'axe
  haut(e.x,e.z,e.y+.3,.10);const B=HR.S;e.surf=B;e.equi=B&&B.fin?1:0;if(B&&B.foin&&e===G.P&&abs(HR.lx)<1.2&&!e.clip){entreFoin(e,B.f);return}
  if(e.equi){const dx=p.x-B.x,dz=p.z-B.z,lx=dx*B.c-dz*B.s,lz=dx*B.s+dz*B.c,nz_=lz*exp(-14*dt);const bout=abs(lx)>B.hx-.25;if(!bout||abs(lz)<.4){p.x=B.x+lx*B.c+nz_*B.s;p.z=B.z+nz_*B.c-lx*B.s}}
  // bord du vide
  const hy=haut(p.x,p.z,e.y+.5,.12),chute=e.y-hy;e.auBord=0;
  if(chute>1&&!e.equi||chute>.85&&e.equi&&!haut2(e,p)){const dx=sp>.3?e.vx/sp:e.ix,dz=sp>.3?e.vz/sp:e.iz;
    if(acro&&e.iv>(e===G.P&&e.combat?3.3:4.2)&&!e.clip&&sp>2.2){if(e===G.P&&chute>3.4){const f=foinVise(e,dx,dz,.55);if(f&&ange(e,f))return}if(bond(e,dx,dz,false))return}
    e.auBord=chute;if(!(e.kx*e.kx+e.kz*e.kz>9)){e.bordT+=e.iv>2?dt:0;
      if(e.bordT>.30&&chute<(acro?3.6:1.7)&&libre){e.bordT=0;e.mode='air';e.vx=dx*2.6;e.vz=dz*2.6;e.vy=1.2;e.yMax=e.y;e.saut=null;return}
      // glisser le long du bord
      const t1=haut(p.x,e.z,e.y+.5,.12),t2=haut(e.x,p.z,e.y+.5,.12);if(e.y-t1<=1)p.z=e.z;else if(e.y-t2<=1)p.x=e.x;else{p.x=e.x;p.z=e.z;e.vx*=.5;e.vz*=.5}}
    else if(!e.dead&&e!==G.P){bascule(e);return}}else e.bordT=0;
  const S=pousse(p,c&&c.roll?.48:RAY);if(S){e.frot=.15;const vn=e.vx*CT.nx+e.vz*CT.nz;if(vn<0){e.vx-=vn*CT.nx;e.vz-=vn*CT.nz}}
  if(S&&e.iv>1.2&&libre){const f=-(e.ix*CT.nx+e.iz*CT.nz);if(f>.55)e.colle=.22;if(f>.55&&!S.poteau&&!S.mou){e.pousseT+=dt;const H=CT.top-e.y,vite=e.iv>4.2;if(agile(e)&&e.pousseT>(vite?.03:.22)&&!(e.combat&&!vite)){e.pousseT=0;if(obstacle(e,H,CT.nx,CT.nz,CT.top,S))return}}}else e.pousseT=0;
  const v0x=e.x,v0z=e.z;e.x=p.x;e.z=p.z;if(S){const r=1/max(dt,.001);const rx=(e.x-v0x)*r,rz=(e.z-v0z)*r;if(hypot(rx,rz)<sp*.6){e.vx=lerp(e.vx,rx,.4);e.vz=lerp(e.vz,rz,.4)}}
  const ny=haut(e.x,e.z,e.y+.5,.12);if(e.y-ny>.75){e.mode='air';e.vy=0;e.yMax=e.y;e.saut=null}else e.y=ny>e.y?damp(e.y,ny,26,dt):damp(e.y,ny,20,dt);
  if(e.y<-1.2&&e.z<-50)aLEau(e)}
const haut2=(e,p)=>{const h=haut(p.x,p.z,e.y+.5,.30);return e.y-h<.85};
function obstacle(e,H,nx,nz,top,S){if(H<.47||S&&S.foin)return false;const acro=acrobate(e);
  if(H<=1.28){ // muret, caisse, parapet : on passe la main dessus
    let L=1.55;let qx=e.x-nx*L,qz=e.z-nz*L,yq=haut(qx,qz,top+.35,.1);if(top-yq<.35||e.y-yq>1.2&&(yq<top-1.4||!acro)||bouche(qx,yq,qz,.16)||bouche((e.x+qx)/2,top-.3,(e.z+qz)/2,.05,.5,1.5)){L=.62;qx=e.x-nx*L;qz=e.z-nz*L;yq=haut(qx,qz,top+.5,.05);if(abs(yq-top)>.7||bouche(qx,yq,qz,.12))return false}
    const x0=e.x,y0=e.y,z0=e.z,v=max(4.5,hypot(e.vx,e.vz)),T=clamp(L/v,.24,.42),ya=max(top-.30,y0,yq);e.play('passe',.42/T);son('pas',.5,e);const vx=e.ix*e.iv,vz=e.iz*e.iv;
    lance(e,T,u=>{e.x=lerp(x0,qx,u);e.z=lerp(z0,qz,u);e.y=u<.5?lerp(y0,ya,smooth(0,.5,u)):lerp(ya,yq,smooth(.5,1,u));e.yaw=dampA(e.yaw,atan2(-nx,-nz),14,.016)},()=>{e.stop(.12);e.vx=vx*.9;e.vz=vz*.9;e.y=yq});return true}
  if(!acro)return false;
  if(H<=2.05){const w=sommet(e.x,e.y+min(1.2,H-.1),e.z,nx,nz);if(w&&w.top-e.y<2.3){const r=retabli(e,w);if(r){membres(e,bordQ(w));hisse(e,r[0],r[1],r[2],w,.16+.10*max(0,H-1.3));return true}}}
  return depuisSol(e,nx,nz,e.iv>4.2)}
// ---- façades : sommet du mur, avancée du toit, point où se rétablir ----
function sommet(x,y,z,nx,nz,d=1.25){let w=sonde(x,y,z,-nx,-nz,d);if(!w||w.nx*nx+w.nz*nz<.7)return null;for(let i=0;i<4;i++){const v=sonde(x,w.top+.22,z,-nx,-nz,d);if(!v||v.d>w.d+.55||v.top<w.top+.08||v.nx*nx+v.nz*nz<.7)break;w=v}
  const S=w.S;w.av=0;w.yb=w.top;if(S.m&&S.rh){const lz=w.nx*S.s+w.nz*S.c;if(abs(lz)>.7){w.av=.29;w.yb=S.y1-.05}else{w.av=.17;w.yb=w.top+.09}}else if(S.muret){w.av=.06;w.yb=w.top}return w}
const bordQ=w=>({x:w.x,y:w.yb,z:w.z,nx:w.nx,nz:w.nz,w:9,o:w.av+.02,t:'bord',W:w});
function retabli(e,w){for(const pr of[.82,.55,.44,.30]){const x=w.x-w.nx*pr,z=w.z-w.nz*pr,y=haut(x,z,w.top+1.0,.05);if(y>w.top-.6&&!bouche(x,y,z,pr>.6?.16:.05))return[x,y,z]}return null}
// ---- sauts : on cherche une réception atteignable, puis on calcule la trajectoire exacte ----
function bond(e,dx,dz,force,o={}){const l=hypot(dx,dz)||1;dx/=l;dz/=l;const C=[],y0=e.y,av=o.mur?1.2:1.7;
  for(const a of[0,.17,-.17,.36,-.36,.58,-.58]){const c=cos(a),s=sin(a),ux=dx*c+dz*s,uz=dz*c-dx*s;let vide=!!o.mur;
    for(let d=.6;d<=7.9;d+=.36){const x=e.x+ux*d,z=e.z+uz*d,y=haut(x,z,y0+1.45,.0),S=HR.S;if(y0-y>.8)vide=true;if(!vide||d<av)continue;if(z<-50&&!S)continue;const dr=y0-y;if(dr>11||S&&S.poteau)continue;if(!force&&dr>4.2)continue;if(!S&&dr>5&&!force)continue;if(bouche(x,y,z,.18))continue;
      const edge=S&&!S.fin?min(S.hx-abs(HR.lx),S.hz-abs(HR.lz)):1;let sc=-abs(a)*3.4-abs(dr)*.42-(dr<0?-dr*.5:0)-d*.24+(S?1.4:-1.6)-(edge<.25?1.2:0)+(S&&S.fin&&abs(HR.lz)<.2?1.1:0);if(S&&S.fin&&abs(a)<.2)sc+=.8;if(dr>4)sc-=3;if(e.but)sc-=hypot(x-e.but.x,z-e.but.z)*.55;C.push({x,y,z,S,sc,lx:HR.lx})}}
  // façade en face : on s'agrippe au bord du toit ou à une prise qui dépasse
  const w=sonde(e.x+dx*.8,y0+1.2,e.z+dz*.8,dx,dz,6.6);if(w&&w.d>.5&&-(w.nx*dx+w.nz*dz)>.45&&w.top>y0+1.5&&w.S!==o.sauf){const m=sommet(w.x+w.nx*.4,y0+1.2,w.z+w.nz*.4,w.nx,w.nz);let q=null,a=0;if(m&&m.yb-y0>1.3&&m.yb-y0<2.55)q=bordQ(m);else{let bs=1e9;for(const h of prises(w.x,w.z)){if(h.nx*w.nx+h.nz*w.nz<.9||h.y<y0-.3||h.y>y0+2.45||h.t==='auvent')continue;const aa=(w.x-h.x)*-h.nz+(w.z-h.z)*h.nx,a1=clamp(aa,-max(0,h.w-.22),max(0,h.w-.22)),k=abs(aa-a1)+abs(h.y-y0-1.6)*.5;if(abs(aa-a1)<1.5&&k<bs){bs=k;q=h;a=a1}}}
    if(q){const p=lieuP(q,a);if(!bouche(p[0],p[1],p[2],.12))C.push({x:p[0],y:p[1],z:p[2],mur:{q,a},sc:-1.9-w.d*.18+(o.mur?2.2:0)+(force?.6:0)})}}
  C.sort((a,b)=>b.sc-a.sc);let b=null,T=0,vy=0;
  for(let i=0;i<min(C.length,9)&&!b;i++){const q=C[i];if(q.S&&q.S.fin){q.x=q.S.x+q.lx*q.S.c;q.z=q.S.z-q.lx*q.S.s}const d=hypot(q.x-e.x,q.z-e.z),dy=q.y-y0;T=max((3.4+sqrt(max(0,11.56-2*GR*min(dy,.55))))/GR,d/8.2,.36);vy=dy/T+.5*GR*T;if(voieLibre(e.x,y0,e.z,q.x,q.y,q.z,T,vy,GR,q.mur?.80:.90))b=q}
  if(!b&&!force)return false;if(!b){ // saut libre
    e.mode='air';e.saut=null;e.vx=dx*5.6;e.vz=dz*5.6;e.vy=6.2;e.yMax=e.y;e.yaw=atan2(dx,dz);e.stop(.05);son('elan',.5,e);return true}
  e.saut={t:0,T,x0:e.x,y0,z0:e.z,x1:b.x,y1:b.y,z1:b.z,vy,mur:b.mur,S:b.S};e.mode='air';e.vx=(b.x-e.x)/T;e.vz=(b.z-e.z)/T;e.vy=vy;e.yMax=y0;e.tyaw=atan2(b.x-e.x,b.z-e.z);e.stop(.05);son('elan',.55,e);poussiere(e.x,e.y,e.z,3,.7);if(e===G.P)G.stats.sauts++;return true}
// la parabole passe-t-elle sans heurter un mur, une toile ou une arche ?
function voieLibre(x0,y0,z0,x1,y1,z1,T,vy,g,fin=.9,r=.12){const n=max(6,ceil(hypot(x1-x0,z1-z0)/.45+abs(y1-y0)/.9));for(let i=1;i<n;i++){const u=i/n;if(u<.08||u>fin)continue;const t=T*u,y=y0+vy*t-.5*g*t*t;if(bouche(lerp(x0,x1,u),y,lerp(z0,z1,u),r,.20,1.55))return false}return true}
function vole(e,dt){const s=e.saut;if(s){const g=s.g||GR;s.t+=dt;const t=min(s.t,s.T),u=t/s.T;e.x=lerp(s.x0,s.x1,u);e.z=lerp(s.z0,s.z1,u);e.y=s.y0+s.vy*t-.5*g*t*t;e.vy=s.vy-g*t;e.yMax=max(e.yMax,e.y);e.yaw=dampA(e.yaw,e.tyaw,14,dt);
    if(s.t>=s.T){e.saut=null;e.x=s.x1;e.y=s.y1;e.z=s.z1;if(s.foin)entreFoin(e,s.foin);else if(s.mur){fixe(e,s.mur.q,s.mur.a);son('main',.7,e);poussiere(e.x,e.y+1.6,e.z,3,.5)}else pose_(e,s.S)}return}
  e.vy-=GR*dt;const k=1-exp(-2.2*dt);if(e.iv>.5){e.vx+=(e.ix*max(e.iv,4)-e.vx)*k;e.vz+=(e.iz*max(e.iv,4)-e.vz)*k}const p={x:e.x+(e.vx+e.kx)*dt,y:e.y+e.vy*dt,z:e.z+(e.vz+e.kz)*dt};
  if(e.vy>0){const C=plafond(e.x,e.y+1.55,e.z,p.y+1.80);if(C){e.vy=0;p.y=e.y}}
  const S=pousse(p,RAY,.12+max(0,-e.vy)*dt,1.7);e.yMax=max(e.yMax,e.y);
  // se rattraper à une prise en tombant ou en sautant contre un mur
  if(acrobate(e)&&e.vy<3.5&&!e.lacheT&&!e.dead&&e.yMax-p.y<13&&(S&&!S.poteau&&!S.mou||e.iv>.5)&&attrape(e,p,S))return;
  if(e.lacheT)e.lacheT=max(0,e.lacheT-dt);if(hypot(e.vx,e.vz)>1)e.yaw=dampA(e.yaw,atan2(e.vx,e.vz),6,dt);
  const h=haut(p.x,p.z,max(e.y,p.y)+.25,.12),B=HR.S;e.x=p.x;e.z=p.z;if(p.y<=h){e.y=h;pose_(e,B)}else e.y=p.y;if(e.y<-1.3&&e.z<-50)aLEau(e)}
function attrape(e,p,S){const f=e.iv>.5?[e.ix,e.iz]:S?[-CT.nx,-CT.nz]:[sin(e.yaw),cos(e.yaw)],mg=.34+abs(e.vy)*.034;let b=null,bs=1e9,ba=0;
  for(const q of prises(p.x,p.z)){const fr=-(q.nx*f[0]+q.nz*f[1]);if(fr<.25||abs(q.y-p.y-1.72)>mg)continue;const dn=(p.x-q.x)*q.nx+(p.z-q.z)*q.nz-q.o;if(dn<-.25||dn>.85)continue;const aa=(p.x-q.x)*-q.nz+(p.z-q.z)*q.nx,a=clamp(aa,-max(0,q.w-.18),max(0,q.w-.18));if(abs(aa-a)>.6)continue;const k=abs(q.y-p.y-1.72)+abs(aa-a)*.7+dn*.3;if(k<bs){const P=lieuP(q,a);if(bouche(P[0],P[1],P[2],.10))continue;bs=k;b=q;ba=a}}
  if(S){const w=sommet(p.x,p.y+1.25,p.z,CT.nx,CT.nz,.95);if(w&&w.yb-p.y>1.15&&w.yb-p.y<2.2&&!(w.S.poteau)){b=bordQ(w);ba=0}}
  if(!b)return false;e.x=p.x;e.y=p.y;e.z=p.z;e.stop(.08);versPrise(e,b,ba,.16);son('main',.8,e);return true}
// réception
function pose_(e,S){const H=e.yMax-e.y,sp=hypot(e.vx,e.vz);e.vy=0;e.lacheT=0;e.saut=null;
  if(S&&S.foin&&e===G.P&&!e.plonge){entreFoin(e,S.f);return}
  if(S&&S.mou&&H>3){e.mode='air';e.vy=min(5,2.6+H*.25);e.yMax=e.y;son('toile',1,e);if(abs(e.vx)+abs(e.vz)<2){e.vx=S.c*2.5;e.vz=-S.s*2.5}for(let i=0;i<4;i++)part(2,e.x+rnd(-.5,.5),e.y,e.z+rnd(-.5,.5),0,.5,0,.8,.2);return}
  e.mode='sol';e.surf=S;if(e.plonge){e.plonge(e);return}
  const dur=H>9.5?(H-9.5)*14+18:0;if(e===G.P&&dur){blesse(e,dur);G.shake=max(G.shake,.6)}if(e.dead)return;
  if(H>2.6){if(sp>2&&!(S&&S.fin)){e.play('roule',1.05);e.vx*=.9;e.vz*=.9}else e.play('sol',H>5?.8:1.2);son('chute',min(1,.35+H*.07),e);poussiere(e.x,e.y,e.z,H>5?10:5,1);if(S&&S.m)tuiles(e.x,e.y,e.z,3);if(e===G.P){G.shake=max(G.shake,min(.5,H*.04));vib(12)}}
  else{son(S&&S.mou?'toile':'pas',.8,e);if(H>.6&&sp<2)e.play('sol',1.5);poussiere(e.x,e.y,e.z,3,.6)}if(e===G.P&&H>2)bruit(e,H>5?9:5)}
function aLEau(e){if(e!==G.P){e.gone=true;return}for(let i=0;i<40;i++)part(6,e.x+rnd(-.4,.4),-1.4,e.z+rnd(-.4,.4),rnd(-2,2),rnd(2,6),rnd(-2,2),rnd(.5,1),rnd(.03,.1));son('eau',1,e);G.fade=0;UI.pop('Tu regagnes le quai');e.x=clamp(e.x,-55,55);e.z=-47.5;e.y=0;for(let i=0;i<20&&bouche(e.x,0,e.z,.3);i++)e.x+=.5;e.vx=e.vz=e.vy=0;e.mode='sol';e.saut=null;e.stop();blesse(e,8)}

// ============ escalade : jamais sur le mur lisse, toujours d'une prise à l'autre ============
const LIMB=['rh','lh','rf','lf'];
// a : décalage le long de la prise, positif vers la gauche du grimpeur
const lieuP=(q,a)=>{const d=q.t==='auvent'?q.o+.14:max(.36,q.o+.25);return[q.x-q.nz*a+q.nx*d,max(q.y-PEND,q.ymin??-1e9),q.z+q.nx*a+q.nz*d]};
function cibles(e,q,a,y){const P=(b,h,o)=>[q.x-q.nz*b+q.nx*o,h,q.z+q.nx*b+q.nz*o],lim=max(.05,q.w-.07),s=q.w<.3?.075:.20,pend=q.t==='auvent',d=pend?q.o+.10:.13,R_={rh:P(clamp(a-s,-lim,lim),q.y+.015,q.o-.035),lh:P(clamp(a+s,-lim,lim),q.y+.015,q.o-.035),rf:P(a-.13,y+(pend?.06:.20),d),lf:P(a+.13,y+(pend?.12:.42),d)};
  // les jambes passent devant les rebords ; un appui sous les pieds, s'il y en a un
  if(!pend)for(const h of prises(e.x,e.z)){if(h.id===q.id||h.nx*q.nx+h.nz*q.nz<.9||h.y<y-.05||h.y>y+1.15||h.t==='auvent')continue;const b0=(q.x-h.x)*-h.nz+(q.z-h.z)*h.nx;for(const[n,b]of[['rf',a-.13],['lf',a+.13]])if(abs(b0+b)<h.w+.10&&h.y>R_[n][1]-.02){const o=h.o+.09,c=(R_[n][0]-q.x)*q.nx+(R_[n][2]-q.z)*q.nz;if(o>c){R_[n][0]+=q.nx*(o-c);R_[n][2]+=q.nz*(o-c)}}}
  if(!pend)for(const h of prises(e.x,e.z)){if(h.id===q.id||h.nx*q.nx+h.nz*q.nz<.9||h.y<y-.02||h.y>y+.62)continue;const b0=(q.x-h.x)*-h.nz+(q.z-h.z)*h.nx;for(const[n,b]of[['rf',a-.13],['lf',a+.13]]){const c=clamp(b0+b,-h.w+.05,h.w-.05);if(abs(c-b0-b)<.22){R_[n]=[h.x-h.nz*c+h.nx*max(.10,h.o-.03),h.y+.035,h.z+h.nx*c+h.nz*max(.10,h.o-.03)]}}}
  return R_}
function membres(e,q,a=0){const c=cibles(e,q,a,e.y);e.li={};for(const n of LIMB)e.li[n]={p:c[n],a:c[n],b:c[n],t:1};if(e.ov.w<.05)e.ov.w=.05}
function prendMur(e){e.mode='mur';e.saut=null;e.h=0;e.vx=e.vz=e.vy=0;e.bordT=0;e.pousseT=0;e.yMax=e.y;e.dash=null}
// suspendu tout de suite à la prise
function fixe(e,q,a){const p=lieuP(q,a);e.stop(.08);prendMur(e);e.x=p[0];e.y=p[1];e.z=p[2];e.yaw=atan2(-q.nx,-q.nz);e.m={q,a,nx:q.nx,nz:q.nz,tr:null,vl:0,at:.06,x:q.x,z:q.z};membres(e,q,a);sousMur(e)}
function sousMur(e){const m=e.m,w=sommet(e.x+m.nx*.25,e.y+PEND-.25,e.z+m.nz*.25,m.nx,m.nz,m.q.o+1.5);m.S=w?w.S:null;m.W=w;m.top=w?w.top:m.q.y}
// aller d'où l'on est jusqu'à la prise q
function versPrise(e,q,a,T,saut=true){const p=lieuP(q,a),m0=e.mode==='mur'?e.m:null;if(!e.li||e.mode!=='mur'){const s=[-1,1,-1,1],c=cos(e.yaw),n=sin(e.yaw);e.li={};LIMB.forEach((k,i)=>{const h=i<2?1.25:.12,f=i<2?.35:.05,x=-s[i]*-.2;e.li[k]={p:[e.x+c*x+n*f,e.y+h,e.z-n*x+c*f],t:1}});e.ov.w=max(e.ov.w,.05)}
  prendMur(e);const g=cibles({x:p[0],z:p[2]},q,a,p[1]),coin=m0&&m0.nx*q.nx+m0.nz*q.nz<.5;for(const n of LIMB){const l=e.li[n];l.a=l.p.slice();l.b=g[n]}
  e.m={q:m0?m0.q:q,a:m0?m0.a:a,nx:q.nx,nz:q.nz,x:q.x,z:q.z,vl:0,at:.05,S:m0?m0.S:null,W:null,top:q.y,tr:{t:0,T,x0:e.x,y0:e.y,z0:e.z,x1:p[0],y1:p[1],z1:p[2],q,a,saut,bx:coin?(m0.nx+q.nx)*.42:q.nx*.05,bz:coin?(m0.nz+q.nz)*.42:q.nz*.05}}}
const FEN={saut:{rh:[.20,.80],lh:[.24,.88],rf:[.26,.92],lf:[.32,1]},pas:{rh:[0,.50],lh:[.38,.92],rf:[.30,.80],lf:[.52,1]},pasG:{lh:[0,.50],rh:[.38,.92],lf:[.30,.80],rf:[.52,1]}};
// cherche la meilleure prise dans une direction (v : haut +1 / bas -1, l : gauche +1 / droite -1)
function cherche(e,v,l,R_,C_){const m=e.m,y=e.y+PEND;let b=null,bs=1e9;for(const q of prises(e.x,e.z)){if(q.id===m.q.id||q.nx*m.nx+q.nz*m.nz<.88)continue;const pd=(q.x-m.x)*m.nx+(q.z-m.z)*m.nz;if(abs(pd)>.5)continue;const dy=q.y-y,a0=(e.x-q.x)*-q.nz+(e.z-q.z)*q.nx,lim=max(0,q.w-(q.w<.3?0:.22)),a=clamp(a0+l*.45,-lim,lim),da=a-a0;let k;
    if(v){if(v>0?dy<.24||dy>R_:dy>-.24||dy<-R_)continue;if(abs(da)>C_)continue;k=abs(abs(dy)-1.15)*.55+abs(da-l*.5)*1.05+(q.t==='pierre'?.12:0)+(q.t==='auvent'?(m.q.t==='auvent'?0:.5):0)}
    else{if(sign(da)!==sign(l)||abs(dy)>.85||abs(da)<.12||abs(da)>R_)continue;k=abs(da)+abs(dy)*1.3}
    if(k>=bs)continue;const p=lieuP(q,a);if(bouche(p[0],p[1],p[2],.12,.30,1.68)||bouche((p[0]+e.x)/2,(p[1]+e.y)/2,(p[2]+e.z)/2,.08,.40,1.60)||q.t==='auvent'&&v>0&&bouche(p[0],p[1]+.2,p[2],.05,.2,1.4))continue;if(p[1]<haut(p[0],p[2],p[1]+.8,0)-.12)continue;bs=k;b={q,a}}return b}
function cherchCoin(e,l){const m=e.m,L=[-m.nz*l,m.nx*l];let b=null,bs=1.5;for(const q of prises(e.x,e.z)){const d=q.nx*m.nx+q.nz*m.nz;if(abs(d)>.5||abs(q.y-e.y-PEND)>.7)continue;const conv=q.nx*L[0]+q.nz*L[1];const a0=(e.x-q.x)*-q.nz+(e.z-q.z)*q.nx,lim=max(0,q.w-.24),a=clamp(a0,-lim,lim),p=lieuP(q,a),k=hypot(p[0]-e.x,p[2]-e.z)+abs(p[1]-e.y);if(abs(conv)<.5||k>bs||bouche(p[0],p[1],p[2],.12,.30,1.68))continue;bs=k;b={q,a}}return b}
// bord de toit à portée au-dessus
function bordHaut(e,R_){const m=e.m;sousMur(e);const w=m.W;if(!w||w.S.poteau)return null;const dy=w.yb-(e.y+PEND);if(dy<-.35||dy>R_)return null;const q=bordQ(w),p=lieuP(q,0);if(dy>.5&&bouche(p[0],p[1],p[2],.12,.30,1.68))return null;return{q,a:0,dy}}
function grimpe(e,dt){const m=e.m;
  if(m.tr){const r=m.tr;r.t+=dt;const u=min(1,r.t/r.T),v=r.saut?smooth(.14,.92,u):smooth(.04,.96,u),h=r.saut?smooth(.10,.86,u):v,fl=r.saut?-.09*sin(PI*min(1,u/.24))+.05*sin(PI*clamp((u-.7)/.3)):0,g=sin(PI*u);
    e.x=lerp(r.x0,r.x1,h)+r.bx*g;e.z=lerp(r.z0,r.z1,h)+r.bz*g;e.y=lerp(r.y0,r.y1,v)+fl;e.yaw=dampA(e.yaw,atan2(-m.nx,-m.nz),13,dt);const la=(r.x1-r.x0)*-m.nz+(r.z1-r.z0)*m.nx,F_=r.saut?FEN.saut:la>.05?FEN.pasG:FEN.pas;
    for(const n of LIMB){const l=e.li[n],w=F_[n],s=clamp((u-w[0])/(w[1]-w[0])),q=s*s*(3-2*s),o=sin(s*PI)*(r.saut?.05:.09);for(let i=0;i<3;i++)l.p[i]=lerp(l.a[i],l.b[i],q);l.p[0]+=m.nx*o;l.p[2]+=m.nz*o}
    e.base=r.saut&&u<.75?BASES.elanMur:BASES.mur;if(u>=1){m.q=r.q;m.a=r.a;m.tr=null;m.at=.045;sousMur(e);if(e===G.P)son('main',.35,e);if(r.apres)r.apres()}return}
  const L=[-m.nz,m.nx];let up=-(e.ix*m.nx+e.iz*m.nz)*min(1,e.iv/3),la=(e.ix*L[0]+e.iz*L[1])*min(1,e.iv/3);if(abs(up)<.30)up=0;if(abs(la)<.30)la=0;if(e.monte!==undefined)up=e.monte;if(m.at>0){m.at-=dt;if(m.at>0){up=0;la=0}}
  const vit=e.vg||1;e.base=BASES.mur;e.yaw=dampA(e.yaw,atan2(-m.nx,-m.nz),12,dt);
  if(up>.3&&up>=abs(la)*.6){const B=bordHaut(e,1.95);if(B&&(B.dy<.55||m.q.t==='bord')){const w=B.q.W,r=retabli(e,w);if(r){hisse(e,r[0],r[1],r[2],w,.10);return}}
    if(m.q.t==='auvent'){const n=m.q,x=e.x-n.nx*.62,z=e.z-n.nz*.62,y=haut(x,z,n.y+.8,.02);if(y>n.y-.35&&!bouche(x,y,z,.10)){hisse(e,x,y,z,{x:n.x+n.nx*n.o,z:n.z+n.nz*n.o,nx:n.nx,nz:n.nz,top:n.y,yb:n.y,av:0,S:null,L:m.a},.10);return}}
    const c=cherche(e,1,la,1.92,1.2);if(B&&m.q.t!=='bord'&&(!c||B.dy<1.5||c.q.y>B.q.y-.4)){versPrise(e,B.q,B.a,(.34+.07*max(0,B.dy))/vit);return}
    if(c){const dy=c.q.y-e.y-PEND;versPrise(e,c.q,c.a,(dy>1?.36+.08*dy:.30+.10*dy)/vit,dy>1);return}m.bloc=.4}
  else if(up<-.3&&-up>=abs(la)*.6){const g=haut(e.x,e.z,e.y+.35,0);if(e.y-g<1.5){lache(e);return}const c=cherche(e,-1,la,1.95,1.2);if(c){versPrise(e,c.q,c.a,.40/vit,false);return}m.bloc=.4}
  else if(la){const s=sign(la),q=m.q,pas=la*1.55*vit*dt;if(q.t==='bord'){const x=e.x+L[0]*pas,z=e.z+L[1]*pas,w=sommet(x+m.nx*.2,q.y-.35,z+m.nz*.2,m.nx,m.nz,q.o+1.2);if(w&&abs(w.yb-q.y)<.3&&!bouche(x,w.yb-PEND,z,.12,.3,1.68)){m.q=bordQ(w);m.a=0;const p=lieuP(m.q,0);e.x=damp(e.x,p[0],22,dt)+0;e.x=p[0];e.y=p[1];e.z=p[2];m.x=w.x;m.z=w.z;m.vl=la;pasMains(e,dt);return}}
    else{const lim=q.w-(q.w<.3?.04:.16),na=m.a+pas;if(abs(na)<=max(lim,abs(m.a))){const p=lieuP(q,na);if(!bouche(p[0],p[1],p[2],.12,.3,1.68)){m.a=na;e.x=p[0];e.y=p[1];e.z=p[2];m.vl=la;pasMains(e,dt);return}}}
    const c=cherche(e,0,s,1.55,9)||cherchCoin(e,s);if(c){versPrise(e,c.q,c.a,(.34+.10*hypot(...lieuP(c.q,c.a).map((v,i)=>v-[e.x,e.y,e.z][i])))/vit,false);return}m.bloc=.4}
  m.vl=0;pasMains(e,dt);const p=lieuP(m.q,m.a);e.x=damp(e.x,p[0],14,dt);e.y=damp(e.y,p[1]+.010*sin(e.t*2.1),14,dt);e.z=damp(e.z,p[2],14,dt)}
// mains et pieds suivent la prise, un membre à la fois
function pasMains(e,dt){const m=e.m,g=cibles(e,m.q,m.a,e.y);let n_=0;for(const n of LIMB)if(e.li[n].t<1)n_++;for(const n of LIMB){const l=e.li[n],c=g[n];if(l.t<1){l.t=min(1,l.t+dt/.15);const s=l.t*l.t*(3-2*l.t),o=sin(l.t*PI)*.07;for(let i=0;i<3;i++)l.p[i]=lerp(l.a[i],l.b[i],s);l.p[0]+=m.nx*o;l.p[2]+=m.nz*o;if(l.t>=1&&n[1]==='h'&&e===G.P)son('main',.20,e)}
    else{const d=hypot(l.p[0]-c[0],l.p[1]-c[1],l.p[2]-c[2]);if(d>.62||d>.17&&n_<2){l.a=l.p.slice();l.b=c.map((v,i)=>i===1?v:v+(m.vl?(i?m.nx:-m.nz)*sign(m.vl)*.10:0));l.t=0;n_++}}}}
// depuis le sol : trois pas sur le mur, puis la première prise à portée
function depuisSol(e,nx,nz,elan){const w=sommet(e.x,e.y+1.0,e.z,nx,nz);if(!w||w.S.poteau)return false;let b=null,bs=1e9;const R_=elan?3.25:2.95;if(w.yb-e.y<R_&&w.yb-e.y>1.2){const q=bordQ(w),p=lieuP(q,0);if(!bouche(p[0],max(p[1],e.y),p[2],.10,.4,1.6)&&retabli(e,w)){b={q,a:0}}}
  if(!b)for(const q of prises(e.x,e.z)){if(q.nx*nx+q.nz*nz<.88||q.t==='auvent')continue;const h=q.y-e.y;if(h<1.62||h>R_)continue;const pd=(q.x-w.x)*nx+(q.z-w.z)*nz;if(abs(pd)>.45)continue;const a0=(e.x-q.x)*-q.nz+(e.z-q.z)*q.nx,lim=max(0,q.w-(q.w<.3?0:.22)),a=clamp(a0,-lim,lim);if(abs(a-a0)>1.0)continue;const k=abs(h-2.4)*.5+abs(a-a0);if(k>=bs)continue;const p=lieuP(q,a);if(bouche(p[0],max(p[1],e.y),p[2],.12,.35,1.68))continue;bs=k;b={q,a}}
  if(!b){if(e===G.P)G.lisse=1.1;return false}
  e.stop(.06);const h=b.q.y-e.y;b.q={...b.q,ymin:e.y+.02};versPrise(e,b.q,b.a,.30+.07*max(0,h-1.6));son('elan',.45,e);son('pas',.7,e);poussiere(e.x,e.y+.2,e.z,2,.5);return true}
// se hisser sur le bord
function hisse(e,qx,yq,qz,w,av){const x0=e.x,y0=e.y,z0=e.z,T=clamp(.40+av,.42,.72),top=w.yb??w.top,ec=(w.av||0)+.36;e.play('hisse',.68/T);son('effort',.4,e);const L=w.L||0,P=(b,h,o)=>[w.x-w.nz*(b+L)+w.nx*o,h,w.z+w.nx*(b+L)+w.nz*o],lx=w.x+w.nx*ec-w.nz*L,lz=w.z+w.nz*ec+w.nx*L;if(!e.li)membres(e,bordQ({...w,yb:top,av:w.av||0}));
  const M={rh:P(-.22,top+.04,(w.av||0)-.05),lh:P(.22,top+.04,(w.av||0)-.05),rf:P(-.14,top-.62,(w.av||0)+.17),lf:P(.14,top-.88,(w.av||0)+.17)};for(const n of LIMB)e.li[n].p=M[n];
  lance(e,T,(u,a)=>{a.tient=1-smooth(.38,.62,u);const v=smooth(0,.60,u),f=smooth(.50,1,u);e.y=lerp(y0,yq,v*.90+.10*f)+.17*sin(PI*clamp((u-.36)/.58));e.x=lerp(lerp(x0,lx,v),qx,f);e.z=lerp(lerp(z0,lz,v),qz,f);e.yaw=dampA(e.yaw,atan2(-w.nx,-w.nz),16,.016)},()=>{e.y=yq;e.yMax=yq;e.vx=e.ix*e.iv*.6;e.vz=e.iz*e.iv*.6;e.stop(.14);son('pas',.6,e);if(w.S&&w.S.m&&w.S.rh)tuiles(e.x,e.y,e.z,2)},{tient:1})}
// se laisser pendre au bord du toit
function descend(e){for(const a of[0,.5,-.5,1,-1,PI/2,-PI/2,2.4,-2.4,PI]){const y=e.yaw+a,dx=sin(y),dz=cos(y);for(const d of[.45,.8,1.15]){const x=e.x+dx*d,z=e.z+dz*d;if(e.y-haut(x,z,e.y+.3,.0)<2.2)continue;const s=sonde(x+dx*.35,e.y-1.3,z+dz*.35,-dx,-dz,1.9);if(!s)continue;const w=sommet(s.x+s.nx*.4,e.y-1.3,s.z+s.nz*.4,s.nx,s.nz);if(!w||w.top>e.y+1.1||w.top<e.y-1.0||w.S.poteau)continue;const q=bordQ(w),p=lieuP(q,0);if(bouche(p[0],p[1],p[2],.12,.3,1.6))continue;const x0=e.x,y0=e.y,z0=e.z;membres(e,q);e.stop(.1);e.base=BASES.mur;
      lance(e,.36,(u,ac)=>{const v=smooth(0,1,u);ac.tient=smooth(.3,.8,u);e.x=lerp(x0,p[0],smooth(0,.7,u));e.z=lerp(z0,p[2],smooth(0,.7,u));e.y=lerp(y0,p[1],v*v);e.yaw=dampA(e.yaw,atan2(-w.nx,-w.nz),16,.016)},()=>{fixe(e,q,0)},{tient:.01});son('main',.6,e);return true}}return false}
function lache(e){const m=e.m;e.mode='air';e.vx=m.nx*.9;e.vz=m.nz*.9;e.vy=0;e.yMax=e.y;e.lacheT=.45;e.saut=null}
// bond depuis le mur : plus loin que le bras, vers le haut, de côté, ou dans le dos
function sautMur(e){const m=e.m;if(m.tr)return;const d=e.iv>1?[e.ix,e.iz]:[-m.nx,-m.nz],f=d[0]*m.nx+d[1]*m.nz;
  if(f<.25){const L=[-m.nz,m.nx],l=e.iv>1?d[0]*L[0]+d[1]*L[1]:0;if(abs(l)>.7){const c=cherche(e,0,sign(l),2.9,9)||cherchCoin(e,sign(l));if(c){versPrise(e,c.q,c.a,.50);son('elan',.45,e);return}}
    const B=bordHaut(e,2.75),c=cherche(e,1,abs(l)>.3?l:0,2.75,1.7);if(B&&(!c||B.q.y>=c.q.y-.3)){versPrise(e,B.q,0,.40+.06*max(0,B.dy));son('elan',.45,e);return}if(c){versPrise(e,c.q,c.a,.52);son('elan',.45,e);return}m.bloc=.5;return}
  if(!bond(e,d[0],d[1],false,{mur:1,sauf:m.S})){e.mode='air';e.vx=d[0]*5;e.vz=d[1]*5;e.vy=5.4;e.yMax=e.y;e.lacheT=.35;e.saut=null;e.yaw=atan2(d[0],d[1]);son('elan',.5,e)}}

// ============ paille : saut de l'ange et cachette ============
// charrette visée depuis une hauteur, dans la direction donnée
function foinVise(e,dx,dz,cone=1.35){const l=hypot(dx,dz)||1;let b=null,bs=1e9;for(const f of V.foins){const x=f.x-e.x,z=f.z-e.z,d=hypot(x,z),h=e.y-f.y-1.1;if(h<2.6||d<.7||d>min(9.5,3.4+h*.62))continue;const a=Math.acos(clamp((x*dx+z*dz)/(d*l),-1,1));if(a>cone)continue;const k=a*3+d*.3;if(k>=bs)continue;const q=trajAnge(e,f);if(!voieLibre(e.x,e.y,e.z,f.x,q.y1,f.z,q.T,q.vy,q.g,.86,.20))continue;bs=k;b=f}return b}
const trajAnge=(e,f)=>{const g=14.5,vy=4.6,y1=f.y+.55,h=e.y-y1;return{g,vy,y1,T:(vy+sqrt(vy*vy+2*g*h))/g}};
function ange(e,f){const q=trajAnge(e,f);e.stop(.05);e.saut={t:0,T:q.T,x0:e.x,y0:e.y,z0:e.z,x1:f.x,y1:q.y1,z1:f.z,vy:q.vy,g:q.g,mur:null,S:null,foin:f};e.mode='air';e.vx=(f.x-e.x)/q.T;e.vz=(f.z-e.z)/q.T;e.vy=q.vy;e.yMax=e.y;e.tyaw=atan2(f.x-e.x,f.z-e.z);e.yaw=e.tyaw;e.sorti=false;e.play('ange',CLIPS.ange.d/q.T);son('elan',.8,e);son('air',1,e);if(e===G.P){G.stats.anges=(G.stats.anges||0)+1;G.ange={t:0,T:q.T};if(q.T>.9)G.cine=max(G.cine,.35)}return true}
function brins(x,y,z,n,k=1){for(let i=0;i<n;i++){const a=rnd(TAU),s=rnd(.4,3)*k;part(8,x+cos(a)*rnd(.1,.9),y+rnd(-.1,.3),z+sin(a)*rnd(.1,.7),cos(a)*s,rnd(1,4.6)*k,sin(a)*s,rnd(.7,1.7),rnd(.030,.075))}}
function entreFoin(e,f){const H=e.yMax-e.y;e.saut=null;e.stop(.05);e.mode='foin';e.foin=f;e.foinT=0;e.x=f.x;e.z=f.z;e.y=f.y+.30;e.vx=e.vz=e.vy=e.kx=e.kz=0;e.h=0;e.yMax=e.y;e.dash=null;e.li=null;son('paille',1,e);if(H>3)son('chute',.30,e);brins(f.x,f.y+1.35,f.z,H>3?70:26,H>3?1.15:.7);if(e===G.P){vib(20);G.ange=null;G.shake=max(G.shake,H>3?.35:.1);if(typeof cacheFoin==='function')cacheFoin(e)}}
function dansFoin(e,dt){e.foinT+=dt;e.vx=e.vz=0;e.base=BASES.foin;e.x=e.foin.x;e.z=e.foin.z;if(e.iv>1&&e.foinT>.35){sortFoin(e,atan2(e.ix,e.iz));return}if(rnd()<dt*.8)brins(e.x,e.foin.y+1.4,e.z,2,.3)}
function sortFoin(e,a0){const f=e.foin;for(const o of[0,.5,-.5,1,-1,1.6,-1.6,2.3,-2.3,PI]){const a=a0+o,dx=sin(a),dz=cos(a);for(const d of[1.55,1.9,2.3]){const x=f.x+dx*d,z=f.z+dz*d,y=haut(x,z,f.y+.7,.1);if(y>f.y+.6||bouche(x,y,z,.26,.3,1.7))continue;e.foin=null;e.play('roule',1.15);brins(f.x+dx*.8,f.y+1.2,f.z+dz*.8,24,.8);son('paille',.7,e);const x0=f.x+dx*.5,z0=f.z+dz*.5,y0=f.y+.75;e.yaw=a;lance(e,.42,u=>{e.x=lerp(x0,x,u);e.z=lerp(z0,z,u);e.y=lerp(y0,y,u*u)+.55*4*u*(1-u)},()=>{e.y=y;e.yMax=y;e.stop(.12);son('pas',.7,e)});return}}}

// ============ grappin ============
// bord de toit, créneau ou cheminée accessible dans l'axe du regard
function viseGrappin(e){const y0=e.y+1.5;let b=null,bs=1e9;const essai=(w,k)=>{if(!w||w.S.poteau||w.S.mou)return;const h=w.yb-e.y;if(h<2.7||h>17)return;const r=retabli(e,w);if(!r)return;const q=bordQ(w),p=[w.x+w.nx*(w.av+.36),w.yb-1.55,w.z+w.nz*(w.av+.36)],d=hypot(p[0]-e.x,p[2]-e.z);if(d>19||k>=bs)return;if(rayon(e.x,y0,e.z,w.x+w.nx*(w.av+.16),w.yb+.05,w.z+w.nz*(w.av+.16),.3,.02)<.985)return;
      const n=max(5,ceil(hypot(d,h)/.6));for(let i=1;i<n;i++){const u=i/n;if(bouche(lerp(e.x,p[0],u),lerp(e.y,p[1],u),lerp(e.z,p[2],u),.10,.35,1.5,e.surf&&u<.3?e.surf:null))return}bs=k;b={q,w,p,d,h}};
  if(e.mode==='mur'){const m=e.m;essai(sommet(e.x+m.nx*.25,e.y+1.2,e.z+m.nz*.25,m.nx,m.nz,2.2),0);if(b)return b}
  for(const a of[0,.13,-.13,.28,-.28,.46,-.46,.68,-.68]){const dx=sin(G.cy+a),dz=cos(G.cy+a);let h0=e.y,x0=e.x,z0=e.z;for(let d=.6;d<=18.5;d+=.6){const x=e.x+dx*d,z=e.z+dz*d;if(z<-49.5||abs(x)>71||z>68)break;const h=haut(x,z,99,0,false),S=HR.S;if(h>h0+1.9&&h-e.y>2.6&&S&&!S.mou&&!S.poteau){const w=sonde(x0-dx*.25,h-.45-(S.rh?S.rh*.3:0),z0-dz*.25,dx,dz,1.9);if(w){const t=sommet(w.x+w.nx*.35,min(w.top,h)-.35,w.z+w.nz*.35,w.nx,w.nz);if(-(w.nx*dx+w.nz*dz)>.25)essai(t,abs(a)*7+d*.22)}}h0=h;x0=x;z0=z}}
  return b}
function grappin(e,c){const{q,w,p}=c,mu=e.mode==='mur';e.stop(.08);const x0=e.x,y0=e.y,z0=e.z,hk=[w.x+w.nx*(w.av-.02),w.yb+.06,w.z+w.nz*(w.av-.02)],L=hypot(p[0]-x0,p[1]-y0,p[2]-z0),d=hypot(p[0]-x0,p[2]-z0),T0=mu?.20:.36,T1=clamp(L/8.6,.55,1.9),ya=atan2(p[0]-x0,p[2]-z0),sag=min(1.3,d*.07);e.m=null;e.li=null;e.vx=e.vz=e.vy=0;e.sorti=false;if(!mu)e.play('lanceG',.42/T0);son('elan',.7,e);son('air',.5,e);
  e.filT=null;const fil=e.fil={a:hk,u:0,k:0};let ph=0,pas=0;
  lance(e,T0+T1,(u,a,dt)=>{const t=a.t;e.yaw=dampA(e.yaw,d>.5?ya:atan2(-w.nx,-w.nz),12,dt);
    if(e.fil!==fil)e.fil=fil;if(t<T0){fil.u=clamp((t-T0*.42)/(T0*.52));return}
    if(!ph){ph=1;fil.u=1;fil.k=1;son('ting',.9,e);son('clang',.25,e);etincelles(hk[0],hk[1],hk[2],6);e.stop(.14);e.li={};for(const n of LIMB)e.li[n]={p:[e.x,e.y+1.5,e.z],t:1}}
    const v=clamp((t-T0)/T1),s=v*v*(3-2*v)*.55+v*.45;let y=lerp(y0,p[1],s)-sag*4*s*(1-s);const x=lerp(x0,p[0],s),z=lerp(z0,p[2],s),g=haut(x,z,y+1.2,.05);y=max(y,g+.02);e.x=x;e.y=y;e.z=z;e.base=BASES.fil;a.tient=smooth(0,.12,v);
    // les mains sur la corde, les pieds qui courent sur le mur quand il est tout près
    const sx=x,sy=y+1.42,sz=z,dx=hk[0]-sx,dy=hk[1]-sy,dz=hk[2]-sz,l=hypot(dx,dy,dz)||1,c=cos(e.yaw),n=sin(e.yaw);const m1=.50+.10*sin(t*17),m2=.50-.10*sin(t*17);e.li.rh.p=[sx+dx/l*m1-c*.04,sy+dy/l*m1,sz+dz/l*m1+n*.04];e.li.lh.p=[sx+dx/l*m2*.72+c*.04,sy+dy/l*m2*.72,sz+dz/l*m2*.72-n*.04];
    const mur=sonde(x,y+.9,z,-w.nx,-w.nz,1.15);if(mur){pas+=dt*3.2;for(const[k,f,o]of[['rf',0,-.12],['lf',.5,.12]]){const q=(pas+f)%1,yy=.55-.62*q,out=q<.72?.25:.25+.16*sin((q-.72)/.28*PI);e.li[k].p=[mur.x+w.nx*out-w.nz*o,y+(q<.72?yy+.05:-.0+(q-.72)*2.0),mur.z+w.nz*out+w.nx*o]}if(floor(pas*2)!==a.pp){a.pp=floor(pas*2);son('pas',.35,e)}}
    else for(const[k,o,f]of[['rf',-.11,0],['lf',.11,1.6]]){const q=sin(t*6+f)*.10;e.li[k].p=[x+c*o-n*(.22+q),y+.10+.07*cos(t*6+f),z-n*o-c*(.22+q)]}},
   ()=>{e.fil=null;fixe(e,bordQ(w),0);const r=retabli(e,w);if(r)hisse(e,r[0],r[1],r[2],w,.08)},{tient:0,fil:1})}
