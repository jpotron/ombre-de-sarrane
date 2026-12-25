// ============================================================
// MOUVEMENT : marche, course, sauts assistés, escalade, chutes
// ============================================================
const GR=19.5,RAY=.30;
const agile=e=>e.agile!==false;
function physique(e,dt){if(e.mode==='corps')return;if(e.kx||e.kz){const k=exp(-7*dt);e.kx*=k;e.kz*=k;if(abs(e.kx)+abs(e.kz)<.05)e.kx=e.kz=0}
  if(e.mode==='act')acte(e,dt);else if(e.mode==='mur')grimpe(e,dt);else if(e.mode==='air')vole(e,dt);else marche(e,dt)}
// geste scripté : trajectoire imposée
function acte(e,dt){const a=e.act;a.t+=dt;const u=clamp(a.t/a.T);a.f(u,a);if(a.t>=a.T){e.act=null;e.mode='sol';if(a.fin)a.fin()}}
function lance(e,T,f,fin,o={}){e.mode='act';e.act=Object.assign({t:0,T,f,fin,tient:0},o);e.vx=e.vz=0;e.vy=0;e.saut=null}
function marche(e,dt){const k=1-exp(-(e.iv>.1?11:15)*dt),libre=!e.clip||!e.clip.lunge&&!e.clip.full;const wx=libre||e.clip.roll?e.ix*e.iv:0,wz=libre||e.clip.roll?e.iz*e.iv:0;e.vx+=(wx-e.vx)*k;e.vz+=(wz-e.vz)*k;
  let ax=e.kx,az=e.kz;const c=e.clip;if(c&&c.lunge&&e.ct>=c.lunge[0]&&e.ct<c.lunge[1]){const v=(e.lun??c.lunge[2])/(c.lunge[1]-c.lunge[0])*e.rate*(e.ts||1);ax+=sin(e.yaw)*v;az+=cos(e.yaw)*v}
  if(c&&c.hop){const u=(e.ct-c.hop[0])/(c.hop[1]-c.hop[0]);e.h=u>0&&u<1?4*u*(1-u)*c.hop[2]:0}else e.h=0;
  const sp=hypot(e.vx,e.vz),p={x:e.x+(e.vx+ax)*dt,y:e.y,z:e.z+(e.vz+az)*dt};
  // poutres et cordes : on reste dans l'axe
  haut(e.x,e.z,e.y+.3,.10);const B=HR.S;e.surf=B;e.equi=B&&B.fin?1:0;
  if(e.equi){const dx=p.x-B.x,dz=p.z-B.z,lx=dx*B.c-dz*B.s,lz=dx*B.s+dz*B.c,nz_=lz*exp(-14*dt);const bout=abs(lx)>B.hx-.25;if(!bout||abs(lz)<.4){p.x=B.x+lx*B.c+nz_*B.s;p.z=B.z+nz_*B.c-lx*B.s}}
  // bord du vide
  const hy=haut(p.x,p.z,e.y+.5,.12),chute=e.y-hy;e.auBord=0;
  if(chute>1&&!e.equi||chute>.85&&e.equi&&!haut2(e,p)){const dx=sp>.3?e.vx/sp:e.ix,dz=sp>.3?e.vz/sp:e.iz;
    if(agile(e)&&e.iv>(e===G.P&&e.combat?3.3:4.2)&&!e.clip&&sp>2.2&&bond(e,dx,dz,false))return;
    e.auBord=chute;if(!(e.kx*e.kx+e.kz*e.kz>9)){e.bordT+=e.iv>2?dt:0;
      if(e.bordT>.30&&chute<3.6&&libre){e.bordT=0;e.mode='air';e.vx=dx*2.6;e.vz=dz*2.6;e.vy=1.2;e.yMax=e.y;e.saut=null;return}
      // glisser le long du bord
      const t1=haut(p.x,e.z,e.y+.5,.12),t2=haut(e.x,p.z,e.y+.5,.12);if(e.y-t1<=1)p.z=e.z;else if(e.y-t2<=1)p.x=e.x;else{p.x=e.x;p.z=e.z;e.vx*=.5;e.vz*=.5}}
    else if(!e.dead&&e!==G.P){bascule(e);return}}else e.bordT=0;
  const S=pousse(p,RAY);if(S&&e.iv>1.2&&libre){const f=-(e.ix*CT.nx+e.iz*CT.nz);if(f>.55&&!S.poteau){e.pousseT+=dt;const H=CT.top-e.y,vite=e.iv>4.2;if(agile(e)&&(e===G.P||!S.petit||G.P.y>e.y+1)&&(e.pousseT>(vite?.03:.22))&&!(e.combat&&!vite)){e.pousseT=0;if(obstacle(e,H,CT.nx,CT.nz,CT.top,S))return}}}else e.pousseT=0;
  const v0x=e.x,v0z=e.z;e.x=p.x;e.z=p.z;if(S){const r=1/max(dt,.001);const rx=(e.x-v0x)*r,rz=(e.z-v0z)*r;if(hypot(rx,rz)<sp*.6){e.vx=lerp(e.vx,rx,.4);e.vz=lerp(e.vz,rz,.4)}}
  const ny=haut(e.x,e.z,e.y+.5,.12);if(e.y-ny>.75){e.mode='air';e.vy=0;e.yMax=e.y;e.saut=null}else e.y=ny>e.y?damp(e.y,ny,26,dt):damp(e.y,ny,20,dt);
  if(e.y<-1.2&&e.z<-50)aLEau(e)}
const haut2=(e,p)=>{const h=haut(p.x,p.z,e.y+.5,.30);return e.y-h<.85};
function obstacle(e,H,nx,nz,top,S){if(H<.47)return false;
  if(H<=1.28){ // muret, caisse, parapet : on passe la main dessus
    let L=1.55;let qx=e.x-nx*L,qz=e.z-nz*L,yq=haut(qx,qz,top+.35,.1);if(top-yq<.35||e.y-yq>1.2&&yq<top-1.4||dedans(qx,yq+.9,qz,.2)){L=.62;qx=e.x-nx*L;qz=e.z-nz*L;yq=haut(qx,qz,top+.5,.05);if(abs(yq-top)>.7||dedans(qx,yq+.9,qz,.1))return false}
    const x0=e.x,y0=e.y,z0=e.z,v=max(4.5,hypot(e.vx,e.vz)),T=clamp(L/v,.24,.42),ya=max(top-.30,y0,yq);e.play('passe',.42/T);son('pas',.5,e);const vx=e.ix*e.iv,vz=e.iz*e.iv;
    lance(e,T,u=>{e.x=lerp(x0,qx,u);e.z=lerp(z0,qz,u);e.y=u<.5?lerp(y0,ya,smooth(0,.5,u)):lerp(ya,yq,smooth(.5,1,u));e.yaw=dampA(e.yaw,atan2(-nx,-nz),14,.016)},()=>{e.stop(.12);e.vx=vx*.9;e.vz=vz*.9;e.y=yq;if(e.surf&&!S.petit)0});return true}
  if(S.petit&&H<2.2||H<=2.75){const qx=e.x-nx*.75,qz=e.z-nz*.75,yq=haut(qx,qz,top+.6,.05);if(abs(yq-top)<.8&&!dedans(qx,yq+.9,qz,.12)){const w=sonde(e.x,e.y+min(1.2,H-.1),e.z,-nx,-nz,1.1);if(w){membres(e,w);hisse(e,qx,yq,qz,w,.16+.10*max(0,H-1.3));return true}}}
  if(H<1.9)return false;const w=sonde(e.x,e.y+1.3,e.z,-nx,-nz,1.0);if(!w)return false;accroche(e,w,e.iv>4.2?1:.5);return true}
// ---- sauts : on cherche une réception atteignable, puis on calcule la trajectoire exacte ----
function bond(e,dx,dz,force,o={}){const l=hypot(dx,dz)||1;dx/=l;dz/=l;let b=null,bs=-1e9;const y0=e.y,av=o.mur?1.2:1.7;
  for(const a of[0,.17,-.17,.36,-.36,.58,-.58]){const c=cos(a),s=sin(a),ux=dx*c+dz*s,uz=dz*c-dx*s;let vide=!!o.mur;
    for(let d=.6;d<=7.9;d+=.36){const x=e.x+ux*d,z=e.z+uz*d,y=haut(x,z,y0+1.45,.0),S=HR.S;if(y0-y>.8)vide=true;if(!vide||d<av)continue;if(z<-50&&!S)continue;const dr=y0-y;if(dr>11||S&&(S.mou||S.poteau))continue;if(!force&&dr>4.2)continue;if(!S&&dr>5&&!force)continue;if(dedans(x,y+.9,z,.22))continue;
      const edge=S&&!S.fin?min(S.hx-abs(HR.lx),S.hz-abs(HR.lz)):1;let sc=-abs(a)*3.4-abs(dr)*.42-(dr<0?-dr*.5:0)-d*.24+(S?1.4:-1.6)-(edge<.25?1.2:0)+(S&&S.fin&&abs(HR.lz)<.2?1.1:0);if(S&&S.fin&&abs(a)<.2)sc+=.8;if(dr>4)sc-=3;if(e.but)sc-=hypot(x-e.but.x,z-e.but.z)*.55;if(sc>bs){bs=sc;b={x,y,z,S}}}}
  // façade en face : on s'y agrippe
  const w=sonde(e.x+dx*.8,y0+1.2,e.z+dz*.8,dx,dz,6.6);if(w&&w.d>.5&&-(w.nx*dx+w.nz*dz)>.45&&w.top>y0+1.5){const y=min(y0-.15,w.top-1.75),sc=-1.9-w.d*.18+(o.mur?2.2:0);if(sc>bs&&w.S!==o.sauf){bs=sc;b={x:w.x+w.nx*.36,y,z:w.z+w.nz*.36,mur:w}}}
  if(!b&&!force)return false;if(!b){ // saut libre
    e.mode='air';e.saut=null;e.vx=dx*5.6;e.vz=dz*5.6;e.vy=6.2;e.yMax=e.y;e.yaw=atan2(dx,dz);e.stop(.05);son('elan',.5,e);return true}
  if(b.S&&b.S.fin){const S=b.S,ox=b.x-S.x,oz=b.z-S.z,lx=ox*S.c-oz*S.s;b.x=S.x+lx*S.c;b.z=S.z-lx*S.s}
  const d=hypot(b.x-e.x,b.z-e.z),dy=b.y-y0,T=max((3.4+sqrt(max(0,11.56-2*GR*min(dy,.55))))/GR,d/8.2,.36),vy=dy/T+.5*GR*T;
  // trajectoire dégagée ?
  for(let i=1;i<5;i++){const t=T*i/5,x=lerp(e.x,b.x,i/5),z=lerp(e.z,b.z,i/5),y=y0+vy*t-.5*GR*t*t;if(dedans(x,y+.6,z,.05)&&!(b.mur&&i>3)){if(!force)return false;break}}
  e.saut={t:0,T,x0:e.x,y0,z0:e.z,x1:b.x,y1:b.y,z1:b.z,vy,mur:b.mur,S:b.S};e.mode='air';e.vx=(b.x-e.x)/T;e.vz=(b.z-e.z)/T;e.vy=vy;e.yMax=y0;e.tyaw=atan2(b.x-e.x,b.z-e.z);e.stop(.05);son('elan',.55,e);poussiere(e.x,e.y,e.z,3,.7);if(e===G.P)G.stats.sauts++;return true}
function vole(e,dt){const s=e.saut;if(s){s.t+=dt;const t=min(s.t,s.T),u=t/s.T;e.x=lerp(s.x0,s.x1,u);e.z=lerp(s.z0,s.z1,u);e.y=s.y0+s.vy*t-.5*GR*t*t;e.vy=s.vy-GR*t;e.yMax=max(e.yMax,e.y);e.yaw=dampA(e.yaw,e.tyaw,14,dt);
    if(s.t>=s.T){e.saut=null;e.x=s.x1;e.y=s.y1;e.z=s.z1;if(s.mur){accroche(e,s.mur,0);son('main',.7,e);poussiere(e.x,e.y+1.6,e.z,3,.5)}else pose_(e,s.S)}return}
  e.vy-=GR*dt;const k=1-exp(-2.2*dt);if(e.iv>.5){e.vx+=(e.ix*max(e.iv,4)-e.vx)*k;e.vz+=(e.iz*max(e.iv,4)-e.vz)*k}const p={x:e.x+(e.vx+e.kx)*dt,y:e.y+e.vy*dt,z:e.z+(e.vz+e.kz)*dt};const S=pousse(p,RAY,.10,1.7);e.yMax=max(e.yMax,e.y);
  if(S&&!S.poteau&&agile(e)&&e.vy<4&&!e.lacheT&&(e.iv<.5?-(e.vx*CT.nx+e.vz*CT.nz)>1.5:-(e.ix*CT.nx+e.iz*CT.nz)>.3)&&e.yMax-p.y<13){const w=sonde(p.x,p.y+1.35,p.z,-CT.nx,-CT.nz,.9)||sonde(p.x,p.y+.8,p.z,-CT.nx,-CT.nz,.9);if(w&&w.top>p.y+.9){e.x=p.x;e.y=p.y;e.z=p.z;accroche(e,w,0);son('main',.8,e);return}}
  if(e.lacheT)e.lacheT=max(0,e.lacheT-dt);if(hypot(e.vx,e.vz)>1)e.yaw=dampA(e.yaw,atan2(e.vx,e.vz),6,dt);
  const h=haut(p.x,p.z,e.y+.25,.12),B=HR.S;e.x=p.x;e.z=p.z;if(p.y<=h){e.y=h;pose_(e,B)}else e.y=p.y;if(e.y<-1.3&&e.z<-50)aLEau(e)}
// réception
function pose_(e,S){const H=e.yMax-e.y,sp=hypot(e.vx,e.vz);e.vy=0;e.lacheT=0;
  if(S&&S.mou){e.mode='air';e.vy=5.2;e.yMax=e.y;son('toile',1,e);const n=S.r!==undefined?[sin(S.r),cos(S.r)]:[0,1];if(abs(e.vx)+abs(e.vz)<2){e.vx=n[0]*2.5;e.vz=n[1]*2.5}for(let i=0;i<4;i++)part(2,e.x+rnd(-.5,.5),e.y,e.z+rnd(-.5,.5),0,.5,0,.8,.2);e.saut=null;return}
  e.mode='sol';e.saut=null;e.surf=S;if(e.plonge){e.plonge(e);return}
  const dur=H>9.5?(H-9.5)*14+18:0;if(e===G.P&&dur){blesse(e,dur);G.shake=max(G.shake,.6)}if(e.dead)return;
  if(H>2.6){if(sp>2&&!(S&&S.fin)){e.play('roule',1.05);e.vx*=.9;e.vz*=.9}else e.play('sol',H>5?.8:1.2);son('chute',min(1,.35+H*.07),e);poussiere(e.x,e.y,e.z,H>5?10:5,1);if(S&&S.m)tuiles(e.x,e.y,e.z,3);if(e===G.P){G.shake=max(G.shake,min(.5,H*.04));vib(12)}}
  else{son('pas',.8,e);if(H>.6&&sp<2)e.play('sol',1.5);poussiere(e.x,e.y,e.z,3,.6)}if(e===G.P&&H>2)bruit(e,H>5?9:5)}
function aLEau(e){if(e!==G.P){e.gone=true;return}for(let i=0;i<40;i++)part(6,e.x+rnd(-.4,.4),-1.4,e.z+rnd(-.4,.4),rnd(-2,2),rnd(2,6),rnd(-2,2),rnd(.5,1),rnd(.03,.1));son('eau',1,e);G.fade=0;UI.pop('Tu regagnes le quai');e.x=clamp(e.x,-55,55);e.z=-47.5;e.y=0;e.vx=e.vz=e.vy=0;e.mode='sol';e.saut=null;e.stop();blesse(e,8)}
// ---- escalade ----
function accroche(e,w,elan){e.mode='mur';e.saut=null;e.stop(.08);e.h=0;e.vx=e.vz=e.vy=0;e.m={S:w.S,nx:w.nx,nz:w.nz,top:w.top,elan:elan*.34,x:w.x,z:w.z,vu:0,vl:0};e.bordT=0;e.pousseT=0;e.yMax=e.y;membres(e,w);if(elan){son('pas',.7,e);poussiere(e.x,e.y+.4,e.z,2,.5)}}
const LIM={rh:[-.21,1.80,.055],lf:[.14,.42,.14],lh:[.21,1.64,.055],rf:[-.14,.22,.14]};
function membres(e,w){const Lx=-w.nz,Lz=w.nx;e.li={};for(const k in LIM){const q=LIM[k];const s=-1;void s;const X=w.x+w.nx*q[2]+lat(w,q[0])[0],Z=w.z+w.nz*q[2]+lat(w,q[0])[1];e.li[k]={p:[X,min(e.y+q[1],w.top+.03),Z],a:[0,0,0],b:[0,0,0],t:1}}void Lx;void Lz;const o=e.ov;if(o.w<.05)o.w=.05}
// décalage latéral : la gauche du grimpeur quand il fait face au mur
const lat=(w,u)=>{const y=atan2(-w.nx,-w.nz);return[cos(y)*u,-sin(y)*u]};
function grimpe(e,dt){const m=e.m,k=m;const L=lat(m,1);let up=-(e.ix*m.nx+e.iz*m.nz)*min(1,e.iv/3),la=(e.ix*L[0]+e.iz*L[1])*min(1,e.iv/3);if(abs(up)<.25)up=0;if(abs(la)<.25)la=0;if(e.monte!==undefined)up=e.monte;
  const vit=e.vg||1;let vu=up*(up>0?2.55:2.9)*vit;if(m.elan>0){m.elan-=dt;vu=max(vu,4.6)}m.vu=damp(m.vu,vu,12,dt);m.vl=damp(m.vl,la*2.1*vit,12,dt);let ny=e.y+m.vu*dt;
  // changement de façade : angle rentrant, mur voisin, angle sortant
  let px=e.x+L[0]*m.vl*dt,pz=e.z+L[1]*m.vl*dt;const sg=sign(m.vl);const yp=min(ny+1.2,m.top-.15);let w=null;
  if(abs(m.vl)>.15){const c=sonde(e.x,yp,e.z,L[0]*sg,L[1]*sg,.42);if(c&&c.top>yp+.2&&c.S!==m.S)w=c}
  if(!w)w=sonde(px+m.nx*.1,yp,pz+m.nz*.1,-m.nx,-m.nz,1.0);
  if(!w&&abs(m.vl)>.15){w=sonde(px-m.nx*.72+L[0]*sg*.35,yp,pz-m.nz*.72+L[1]*sg*.35,-L[0]*sg,-L[1]*sg,1.1);if(!w){px=e.x;pz=e.z;m.vl=0;w=sonde(px+m.nx*.1,yp,pz+m.nz*.1,-m.nx,-m.nz,1.0)}}
  if(w){if(w.nx*m.nx+w.nz*m.nz<.8){const l2=lat(w,1);void l2;m.vl*=.3}m.S=w.S;m.nx=w.nx;m.nz=w.nz;m.top=w.top;m.x=w.x;m.z=w.z}
  else{const t=haut(e.x-m.nx*.5,e.z-m.nz*.5,e.y+2.2,.05);if(t<e.y+.4){e.mode='air';e.vy=0;e.vx=e.vz=0;e.yMax=e.y;e.lacheT=.15;return}m.top=t}
  // surplomb : une toiture ou une dalle au-dessus
  const tgx=m.x+m.nx*.345,tgz=m.z+m.nz*.345;e.x=damp(e.x,tgx,17,dt);e.z=damp(e.z,tgz,17,dt);e.yaw=dampA(e.yaw,atan2(-m.nx,-m.nz),12,dt);
  const lim=m.top-1.52;if(ny>lim){let q,yq,clair=false;for(const pr of[.82,.50,.44]){q=[e.x-m.nx*pr,e.z-m.nz*pr];yq=haut(q[0],q[1],m.top+1.0,.05);clair=yq>m.top-.6&&!dedans(q[0],yq+.9,q[1],pr>.6?.14:.02);if(clair)break}
    if((up>.2||m.elan>0)&&clair){hisse(e,q[0],yq,q[1],{x:m.x,z:m.z,nx:m.nx,nz:m.nz,top:m.top},.10);return}
    if(up>.2&&!clair){const w2=sonde(e.x-m.nx*.4,m.top+.5,e.z-m.nz*.4,-m.nx,-m.nz,1.2);if(w2&&w2.top>m.top+.6){m.S=w2.S;m.top=w2.top;m.x=w2.x;m.z=w2.z;m.nx=w2.nx;m.nz=w2.nz}else ny=min(ny,max(e.y,lim))}else ny=min(ny,max(lim,e.y-dt*2))}
  e.y=ny;const g=haut(e.x,e.z,e.y+.35,.0);if(e.y<=g+.02&&up<=0&&m.elan<=0){e.y=g;e.mode='sol';e.vx=e.vz=0;return}if(e.y<g)e.y=g;
  // mains et pieds : une prise à la fois, en diagonale
  const li=e.li,v=hypot(m.vu,m.vl);let bouge=0;for(const n in li)if(li[n].t<1)bouge++;const ordre=['rh','lf','lh','rf'];
  for(const n of ordre){const q=LIM[n],l=li[n],pr=n[1]==='h'?.30:.22,ty=min(e.y+q[1]+m.vu*pr,n[1]==='h'?m.top+.03:m.top-.3),lv=q[0]+m.vl*pr,X=e.x-m.nx*(.345-q[2])+L[0]*lv,Z=e.z-m.nz*(.345-q[2])+L[1]*lv,Y=round(ty/.23)*.23;
    if(l.t<1){l.t=min(1,l.t+dt/clamp(.24-.03*v,.10,.24));const u=l.t,s=u*u*(3-2*u),a=sin(u*PI)*.10;for(let i=0;i<3;i++)l.p[i]=lerp(l.a[i],l.b[i],s);l.p[0]+=m.nx*a;l.p[2]+=m.nz*a;if(l.t>=1&&n[1]==='h'&&e===G.P)son('main',.22,e)}
    else{const d=hypot(l.p[0]-(e.x-m.nx*(.345-q[2])+L[0]*q[0]),l.p[1]-(e.y+q[1]),l.p[2]-(e.z-m.nz*(.345-q[2])+L[1]*q[0]));if(d>.30&&bouge<2||d>.62){l.a=l.p.slice();l.b=[X,min(Y,n[1]==='h'?m.top+.03:m.top-.3),Z];l.t=0;bouge++}}}
  e.base=BASES.mur}
// se hisser sur le bord
function hisse(e,qx,yq,qz,w,av){const x0=e.x,y0=e.y,z0=e.z,T=clamp(.40+av,.42,.72),top=w.top;e.play('hisse',.68/T);son('effort',.4,e);const lx=w.x+w.nx*.345,lz=w.z+w.nz*.345;for(const n of['rh','lh']){const o=lat(w,LIM[n][0]);e.li[n].p=[w.x-w.nx*.04+o[0],top+.05,w.z-w.nz*.04+o[1]]}for(const n of['rf','lf']){const o=lat(w,LIM[n][0]);e.li[n].p=[w.x+w.nx*.14+o[0],top-.85+(n==='rf'?.25:0),w.z+w.nz*.14+o[1]]}
  lance(e,T,(u,a)=>{a.tient=1-smooth(.38,.62,u);const v=smooth(0,.62,u),f=smooth(.42,1,u);e.y=lerp(y0,yq,v*.86+.14*f);e.x=lerp(lerp(x0,lx,v),qx,f);e.z=lerp(lerp(z0,lz,v),qz,f);e.yaw=dampA(e.yaw,atan2(-w.nx,-w.nz),16,.016)},()=>{e.y=yq;e.yMax=yq;e.vx=e.ix*e.iv*.6;e.vz=e.iz*e.iv*.6;e.stop(.14);son('pas',.6,e);if(w.S&&w.S.m&&w.S.rh)tuiles(e.x,e.y,e.z,2)},{tient:1})}
// se laisser pendre au bord du toit
function descend(e){for(const a of[0,.5,-.5,1,-1,PI/2,-PI/2,2.4,-2.4,PI]){const y=e.yaw+a,dx=sin(y),dz=cos(y);for(const d of[.45,.8,1.15]){const x=e.x+dx*d,z=e.z+dz*d;if(e.y-haut(x,z,e.y+.3,.0)<2.2)continue;const w=sonde(x+dx*.35,e.y-1.3,z+dz*.35,-dx,-dz,1.9);if(!w||w.top>e.y+.5||w.top<e.y-1.0)continue;const x0=e.x,y0=e.y,z0=e.z,x1=w.x+w.nx*.345,z1=w.z+w.nz*.345,y1=w.top-1.55;membres(e,w);for(const n of['rh','lh'])e.li[n].p[1]=w.top+.04;for(const n of['rf','lf'])e.li[n].p[1]=y1+LIM[n][1];
      e.stop(.1);e.base=BASES.mur;lance(e,.34,(u,ac)=>{const s=smooth(0,1,u);ac.tient=smooth(.3,.8,u);e.x=lerp(x0,x1,smooth(0,.7,u));e.z=lerp(z0,z1,smooth(0,.7,u));e.y=lerp(y0,y1,s*s);e.yaw=dampA(e.yaw,atan2(-w.nx,-w.nz),16,.016)},()=>{accroche(e,w,0);e.y=y1;for(const n of['rh','lh'])e.li[n].p[1]=w.top+.03},{tient:.01});son('main',.6,e);return true}}return false}
function lache(e){const m=e.m;e.mode='air';e.vx=m.nx*.8;e.vz=m.nz*.8;e.vy=0;e.yMax=e.y;e.lacheT=.45;e.saut=null}
function sautMur(e){const m=e.m,d=e.iv>1?[e.ix,e.iz]:[m.nx,m.nz],f=d[0]*m.nx+d[1]*m.nz;if(e.iv>1&&f<.25){const L=lat(m,1),l=d[0]*L[0]+d[1]*L[1];if(abs(l)>.75){m.vl=sign(l)*5.5;m.elan=.10;son('elan',.4,e);return}if(m.elan<=0){m.elan=.30;son('elan',.45,e)}return}
  const q=f<.25?[m.nx,m.nz]:d;if(!bond(e,q[0],q[1],false,{mur:1,sauf:m.S})){e.mode='air';e.vx=q[0]*5;e.vz=q[1]*5;e.vy=5.4;e.yMax=e.y;e.lacheT=.35;e.saut=null;e.yaw=atan2(q[0],q[1]);son('elan',.5,e)}}
