// ============================================================
// GARDES ET HABITANTS : rondes, soupçon, alerte, poursuite sur les toits, duel
// ============================================================
function alerte(e,cri_=true){if(e.et==='chasse'||e.dead||e.et==='fuite')return;const av=e.et;e.et='chasse';e.vu=1;e.perdu=0;e.sorti=true;e.cd=rnd(.6,1.6);if(cri_&&av!=='chasse'){son('alerte',1,e);if(!e.clip&&D3(e,G.P)>5)e.play('cri',1.5)}G.stats.vus++;G.tension=1;
  for(const v of G.L)if(v!==e&&v.camp===1&&!v.dead&&(v.et==='veille'||v.et==='doute')&&D3(v,e)<15&&abs(v.y-e.y)<9)setTimeoutJeu(rnd(.3,1.1),()=>{if(!v.dead&&v.et!=='chasse'&&G.state==='jeu')alerte(v,rnd()<.4)})}
const DIFFERE=[];function setTimeoutJeu(t,f){DIFFERE.push([t,f])}
function voit_(e){const P=G.P,d=D3(e,P);if(d>26||P.dead)return 0;const a=devant(e,P),dy=P.y-e.y;let cone=a<.55?1:a<1.05?.55:a<1.5&&d<4?.5:0;if(d<1.6&&abs(dy)<1.5)cone=max(cone,.35);if(!cone)return 0;if(dy>3.2)cone*=.45;if(dy<-3)cone*=.6;const nuit=R.preset.nuit>.8?.62:R.preset.id==='aube'?.75:1;const vit=P.mode==='mur'?.75:P.tapi?.45:P.iv>4?1.35:1;const f=cone*nuit*vit*clamp(1.25-d/21);if(f<=.02)return 0;return rayon(e.x,e.y+1.62,e.z,P.x,P.y+1.25,P.z,.45,0)>.94?f*(d<4?2.4:d<8?1.35:.8):0}
function versPoint(e,x,z,v,dt){const dx=x-e.x,dz=z-e.z,d=hypot(dx,dz);if(d<.25){e.iv=0;return d}e.ix=dx/d;e.iz=dz/d;e.iv=v;const a=atan2(dx,dz);e.turn=clamp(wrap(a-e.yaw)*6,-6,6);e.yaw=dampA(e.yaw,a,7,dt);return d}
const tourne=(e,a,k,dt)=>{e.turn=clamp(wrap(a-e.yaw)*5,-6,6);e.yaw=dampA(e.yaw,a,k,dt)};
function baseGarde(e){return e.sorti?BASES[e.T.base]:e.arme==='pique'?BASES.pique0:BASES.garde}
function ia(e,dt){const P=G.P;if(e.camp===2)return civil(e,dt);if(e.dead){e.deadT+=dt;return}if(e.figé||e.proie>0){if(e.proie>0){e.proie-=dt;e.iv=0;e.ix=e.iz=0}else{e.iv=0}avance(e,dt);if(!e.figé)physique(e,dt);return}
  e.ix=e.iz=0;e.iv=0;e.turn=0;e.monte=undefined;e.but=null;if(e.hpT>0)e.hpT-=dt;if(e.poussé>0)e.poussé-=dt;
  if(e.stunT>0){e.stunT-=dt;if(e.stunT<=0){if(e.clip===CLIPS.stun)e.stop();e.serie=0;e.cd=max(e.cd,.5)}else if(!e.clip)e.play('stun');avance(e,dt);physique(e,dt);return}
  const d=D3(e,P),d2=D2(e,P);e.vt=(e.vt||0)-dt;if(e.vt<=0){e.vt=d<14?.09:.22;e.vf=e.et==='fuite'?0:voit_(e)}
  if(e.et==='fuite'){fuit(e,dt);avance(e,dt);physique(e,dt);return}
  if(e.et==='veille'||e.et==='doute'){
    if(e.vf>0){e.vu=min(1.05,e.vu+e.vf*dt*1.15*G.diff.oeil);if(e.vu>.32){if(e.et==='veille'){e.et='doute';son('hum',.7,e)}e.doute=[P.x,P.y,P.z];e.dT=3.2}if(e.vu>=1){alerte(e)}}else e.vu=max(0,e.vu-dt*(e.et==='doute'?.10:.22));
    if(e.et==='doute'){e.dT-=dt;const q=e.doute;tourne(e,atan2(q[0]-e.x,q[2]-e.z),4,dt);if(e.vu>.55&&abs(q[1]-e.y)<1.5&&hypot(q[0]-e.x,q[2]-e.z)>2.2&&!e.garde)versPoint(e,q[0],q[2],1.5,dt);if(e.dT<=0&&e.vu<.35){e.et='veille';e.sorti=false}}
    else if(e.ronde&&e.ronde.length>1){if(e.pau>0){e.pau-=dt;e.look=sin(G.time*.8+e.seed*9)*.7}else{e.look=damp(e.look,0,4,dt);const q=e.ronde[e.ri];if(versPoint(e,q[0],q[1],1.35,dt)<.6){e.ri=(e.ri+1)%e.ronde.length;e.pau=rnd(1.2,4)}if(e.auBord||e.pousseT>.15){e.ri=(e.ri+1)%e.ronde.length;e.pau=1;e.pousseT=0}}}
    else{e.look=sin(G.time*.6+e.seed*9)*.8;if(hypot(e.x-e.home[0],e.z-e.home[2])>.8&&abs(e.y-e.home[1])<1.5)versPoint(e,e.home[0],e.home[2],1.4,dt);else if(e.garde!==undefined)tourne(e,e.garde,3,dt)}
    e.base=baseGarde(e);avance(e,dt);physique(e,dt);return}
  // ---- poursuite et combat ----
  e.look=0;if(e.vf>0||d<5){e.perdu=0;e.der=[P.x,P.y,P.z]}else{e.perdu+=dt;if(e.perdu>7&&d>12){e.et='doute';e.vu=.5;e.doute=e.der||[P.x,P.y,P.z];e.dT=4;e.home=[e.x,e.y,e.z];e.ronde=null;e.tok=false;e.stop();return}}
  e.base=BASES[e.T.base];const niv=abs(P.y-e.y)<1.35&&e.mode==='sol'&&P.mode!=='mur';e.combat=niv&&d2<7;
  if(e.mode==='mur'){const m=e.m;e.ix=-m.nx;e.iz=-m.nz;e.iv=3;e.monte=P.y>e.y-1.5?1:-1;e.mT=(e.mT||0)+dt;if(e.mT>9){lache(e);e.mT=0}physique(e,dt);return}e.mT=0;
  if(e.mode!=='sol'){physique(e,dt);return}
  const a=ANG(e,P);if(e.clip&&!e.clip.loop){if(e.clip.hit.length&&e.ct<e.clip.hit[0]-.08)tourne(e,a,e.T.lourd?5:9,dt);avance(e,dt);physique(e,dt);return}
  if(!niv||d2>7.5){const q=e.perdu>1&&e.der?e.der:[P.x,P.y,P.z];e.but={x:q[0],z:q[2]};if(e.agile===false&&(abs(q[1]-e.y)>2)){tourne(e,a,5,dt);if(d2>5)versPoint(e,q[0],q[2],2,dt)}
    else{versPoint(e,q[0],q[2],min(e.T.vit,4.4+d*.12),dt);if(d2<1.6&&q[1]>e.y+1.5){const r=G.time*.7+e.id;e.ix=sin(r);e.iz=cos(r);e.iv=3}if(e.auBord>3.6&&q[1]<e.y-2.5){e.descT=(e.descT||0)+dt;if(e.descT>.5){e.descT=0;const y=e.yaw;e.yaw=a;if(!descend(e))e.yaw=y}}}
    avance(e,dt);physique(e,dt);return}
  tourne(e,a,8,dt);const R0=e.tok?(e.arme==='pique'?2.3:e.arme==='espadon'?2.2:1.65):(e.arme==='pique'?3.9:3.3)+(e.id%3)*.35;
  if(e.cd>0)e.cd-=dt;const dv=[(P.x-e.x)/(d2||1),(P.z-e.z)/(d2||1)];
  if(e.tok){if(d2>R0+.15){e.ix=dv[0];e.iz=dv[1];e.iv=min(e.T.vit,3+d2)}else{const c=pick(e.T.att);e.play(c,1);e.tele=G.diff.tele*(e.vite?.72:1)*(e.T.lourd?1.12:1);e.vite=0;e.serie=0;e.bloque=0;if(rnd()<.5)son('effort',.8,e)}}
  else{const s=(e.id&1?1:-1)*(sin(G.time*.5+e.seed*20)>-.3?1:-1),er=clamp((d2-R0)*1.2,-1,1);let x=dv[0]*er+dv[1]*s*.55,z=dv[1]*er-dv[0]*s*.55;for(const v of G.L)if(v!==e&&v.camp===1&&!v.dead){const q=D2(e,v);if(q<1.7&&q>.01){x+=(e.x-v.x)/q*(1.7-q)*1.4;z+=(e.z-v.z)/q*(1.7-q)*1.4}}const l=hypot(x,z);if(l>.12){e.ix=x/l;e.iz=z/l;e.iv=min(2.3,l*2.2)}}
  avance(e,dt);physique(e,dt)}
// un seul assaillant à la fois, dans le champ de vision
function tours(dt){const P=G.P;G.tokT-=dt;const A=G.L.filter(e=>e.camp===1&&!e.dead&&e.et==='chasse'&&e.combat&&e.stunT<=0&&!e.figé);if(G.duo||P.dead||P.inv>.6){for(const e of A)if(e.tok&&!e.clip)e.tok=false;G.tokT=max(G.tokT,.28);return}
  if(G.tokT>0||!A.length||A.filter(e=>e.tok).length>=G.diff.nb)return;const c=A.filter(e=>e.cd<=0&&!e.clip&&!e.tok);if(!c.length)return;c.sort((a,b)=>score(a)-score(b));function score(e){return D2(e,P)+abs(wrap(ANG(G.cam,e)-atan2(G.cam.tx-G.cam.x,G.cam.tz-G.cam.z)))*2.2+(e===G.derTok?1.5:0)}
  const e=c[0];e.tok=true;e.tokT=G.rt;G.derTok=e;G.tokT=rnd(...G.diff.pause)+(G.diff.nb>1?.35:G.diff.tele);if(A.length<2)G.tokT+=.25}
// fuyard : court de toit en toit le long d'un itinéraire
function fuit(e,dt){const P=G.P,F=e.route;e.sorti=false;e.base=BASES.rapide;if(!F||e.ri>=F.length){e.et='chasse';e.vu=1;e.sorti=true;e.cd=1;UI.pop('Il est acculé');return}
  const q=F[e.ri],d=D2(e,P);e.but={x:q[0],z:q[1]};e.souffle=(e.souffle||0)+dt;const fa=smooth(16,42,e.souffle),v=d>30?3.6:d>19?5.4:lerp(7.1,5.4,fa)*(G.diff===DIFF.facile?.92:1);e.blocT=(e.blocT||0)+dt;const dd=hypot(q[0]-e.x,q[1]-e.z);if(dd<1.7){e.ri++;e.blocT=0;return}if(dd<(e.dmin??99)-.3){e.dmin=dd;e.blocT=min(e.blocT,.3)}
  if(e.mode==='mur'){e.ix=-e.m.nx;e.iz=-e.m.nz;e.iv=4;e.monte=1;return}if(e.mode!=='sol')return;versPoint(e,q[0],q[1],v,dt);if(e.blocT>1.5){e.blocT=0;e.dmin=99;const y=haut(q[0],q[1],99,.1);sautVers(e,q[0],y,q[1])}}
function sautVers(e,x,y,z){const d=hypot(x-e.x,z-e.z),dy=y-e.y,T=max((5+sqrt(max(0,25-2*GR*min(dy,1))))/GR,d/8.5,.45);e.saut={t:0,T,x0:e.x,y0:e.y,z0:e.z,x1:x,y1:y,z1:z,vy:dy/T+.5*GR*T,mur:null,S:null};e.mode='air';e.vx=(x-e.x)/T;e.vz=(z-e.z)/T;e.yMax=e.y;e.tyaw=atan2(x-e.x,z-e.z);e.act=null}
// itinéraire de toit en toit
function itineraire(x0,z0,x1,z1){const H=V.maisons.filter(h=>!h.loin&&!h.eglise),n=H.length,near=(x,z)=>{let b=0,d=1e9;H.forEach((h,i)=>{const q=hypot(h.x-x,h.z-z);if(q<d){d=q;b=i}});return b},a=near(x0,z0),b=near(x1,z1),D=new Float32Array(n).fill(1e9),pr=new Int16Array(n).fill(-1),vu=new Uint8Array(n);D[a]=0;
  for(;;){let i=-1,m=1e9;for(let k=0;k<n;k++)if(!vu[k]&&D[k]<m){m=D[k];i=k}if(i<0||i===b)break;vu[i]=1;const h=H[i];for(let k=0;k<n;k++){if(vu[k])continue;const g=H[k],d=hypot(g.x-h.x,g.z-h.z);if(d>19)continue;const w=sonde(h.x+(g.x-h.x)/d*.01,min(h.y,g.y)-.6,h.z+(g.z-h.z)/d*.01,(g.x-h.x)/d,(g.z-h.z)/d,.01);void w;let vide=0;for(let t=0;t<=d;t+=.5){const x=h.x+(g.x-h.x)*t/d,z=h.z+(g.z-h.z)*t/d;if(haut(x,z,99,0,false)<min(h.y,g.y)-1.5)vide+=.5}if(vide>5.4)continue;const dy=g.y-h.y;if(dy>3.2||dy<-5.5)continue;const c=D[i]+d+vide*1.5+max(0,dy)*3+abs(dy)*.8;if(c<D[k]){D[k]=c;pr[k]=i}}}
  const L=[];for(let k=b;k>=0;k=pr[k])L.unshift([H[k].x,H[k].z]);return L}
// ---- habitants ----
const RUES=[-47.6,-27.6,-5.9,15.4,38.2];
function nouveauCivil(){const f=rnd()<.5,e=nouveau(f?6:5);if(!e)return null;e.camp=2;e.agile=false;e.scale=f?rnd(.92,.97):rnd(.97,1.03);e.tint=pick([[.18,.07,.05],[.10,.12,.17],[.20,.14,.06],[.07,.11,.08],[.16,.12,.10],[.13,.06,.09]]).map(v=>v*rnd(.8,1.2));e.et='civil';for(let k=0;k<20;k++){const pl=rnd()<.4;e.x=pl?rnd(-8,18):rnd(-52,52);e.z=pl?rnd(-22,-10):pick(RUES)+rnd(-.7,.7);if(!dedans(e.x,sol0(e.x,e.z)+.5,e.z,.6)&&D2(e,G.P)>6)break}e.y=haut(e.x,e.z,sol0(e.x,e.z)+.4,.1);e.yaw=rnd(TAU);e.pau=rnd(0,4);e.dest=null;e.peur=0;e.marche=rnd(1.0,1.5);return e}
function civil(e,dt){e.ix=e.iz=0;e.iv=0;e.turn=0;if(e.dead)return;const P=G.P;if(e.peur>0){e.peur-=dt;const a=ANG(P,e)+sin(e.id)*.5;if(D2(e,P)<15&&e.id%3){if(e.clip)e.stop();e.base=BASES.rapide;e.ix=sin(a);e.iz=cos(a);e.iv=4.0;tourne(e,a,8,dt)}else if(!e.clip)e.play('peur');if(e.peur<=0&&e.clip)e.stop();avance(e,dt);physique(e,dt);return}
  e.base=BASES.calme;if(e.pau>0){e.pau-=dt;if(!e.clip&&e.pau>2&&rnd()<dt*.4)e.play('cause');if(e.pau<=0&&e.clip)e.stop();e.look=sin(G.time*.5+e.seed*30)*.6;const d=D2(e,P);if(d<5&&abs(P.y-e.y)<3)e.look=clamp(wrap(ANG(e,P)-e.yaw),-1,1)}
  else{e.look=0;if(!e.dest){const z=RUES.find(r=>abs(r-e.z)<3)??null;e.dest=z!==null?[clamp(e.x+rnd(-26,26),-54,54),z+rnd(-.8,.8)]:[rnd(-8,18),rnd(-22,-10)];e.dT=0}e.dT+=dt;if(versPoint(e,e.dest[0],e.dest[1],e.marche,dt)<.7||e.dT>22||e.pousseT>.4||e.auBord){e.dest=null;e.pau=rnd(2,8);e.pousseT=0}}
  avance(e,dt);physique(e,dt)}
function separe(){const L=G.L;for(let i=0;i<L.length;i++){const a=L[i];if(a.dead||a.mode!=='sol')continue;for(let j=i+1;j<L.length;j++){const b=L[j];if(b.dead||b.mode!=='sol'||a.figé&&b.figé||abs(a.y-b.y)>1.4)continue;const dx=b.x-a.x,dz=b.z-a.z,d=hypot(dx,dz),m=.62;if(d<m&&d>.001){const k=(m-d)/d*.5,pa=a.figé||a===G.P&&a.clip?0:1,pb=b.figé||b===G.P&&b.clip?0:1,s=2/max(1,pa+pb);const bouge=(e,x,z)=>{const y=haut(x,z,e.y+.5,.12);if(e.y-y<.6&&!dedans(x,e.y+.8,z,.15)){e.x=x;e.z=z}};if(pa)bouge(a,a.x-dx*k*s,a.z-dz*k*s);if(pb)bouge(b,b.x+dx*k*s,b.z+dz*k*s)}}}}
