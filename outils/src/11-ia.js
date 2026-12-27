// ============================================================
// GARDES ET HABITANTS : rondes, soupçon, alerte, poursuite dans les rues, recherche, duel
// ============================================================
function alerte(e,cri_=true){if(e.et==='chasse'||e.dead||e.et==='fuite')return;const av=e.et;e.et='chasse';e.vu=1;e.perdu=0;e.sorti=true;e.cd=rnd(.6,1.6)*G.diff.agr;if(cri_&&av!=='chasse'){son('alerte',1,e);if(!e.clip&&D3(e,G.P)>5)e.play('cri',1.5)}G.stats.vus++;G.tension=1;traqueVu();
  for(const v of G.L)if(v!==e&&v.camp===1&&!v.dead&&(v.et==='veille'||v.et==='doute')&&D3(v,e)<15&&abs(v.y-e.y)<9)setTimeoutJeu(rnd(.3,1.1),()=>{if(!v.dead&&v.et!=='chasse'&&G.state==='jeu')alerte(v,rnd()<.4)})}
const DIFFERE=[];function setTimeoutJeu(t,f){DIFFERE.push([t,f])}
function voit_(e){const P=G.P,d=D3(e,P);if(d>26||P.dead||P.mode==='foin'||fumeCache(e.x,e.y+1.6,e.z,P.x,P.y+1.2,P.z))return 0;const a=devant(e,P),dy=P.y-e.y;let cone=a<.55?1:a<1.05?.55:a<1.5&&d<4?.5:0;if(d<1.6&&abs(dy)<1.5)cone=max(cone,.35);if(!cone)return 0;if(dy>3.2)cone*=.45;if(dy<-3)cone*=.6;const nuit=R.preset.nuit>.8?.62:R.preset.id==='aube'?.75:1;const vit=P.mode==='mur'?.75:P.tapi?.45:P.iv>4?1.35:1;const f=cone*nuit*vit*clamp(1.25-d/21);if(f<=.02)return 0;return rayon(e.x,e.y+1.62,e.z,P.x,P.y+1.25,P.z,.45,0)>.94?f*(d<4?2.4:d<8?1.35:.8):0}
// en poursuite, le garde cherche activement : il voit loin, presque tout autour de lui
function voitC(e){const P=G.P;if(P.dead)return 0;if(P.mode==='foin')return G.foinVu?1:0;const d=D3(e,P);if(d>34)return 0;const a=devant(e,P);if(a>2.0&&d>4.5)return 0;if(fumeCache(e.x,e.y+1.6,e.z,P.x,P.y+1.2,P.z))return 0;return rayon(e.x,e.y+1.62,e.z,P.x,P.y+1.35,P.z,.45,0)>.93||rayon(e.x,e.y+1.62,e.z,P.x,P.y+1.75,P.z,.45,0)>.96?1:0}
// ---- la traque : ce que les gardes savent, ensemble, de ta position ----
G.tr={on:false,t:0,f:0,der:null,nT:0,rT:0};
function traqueVu(){const P=G.P,T=G.tr;if(!P)return;T.on=true;T.t=0;T.f=0;T.der=[P.x,P.y,P.z]}
const poursuivants=()=>G.L.filter(e=>e.camp===1&&!e.dead&&e.et==='chasse');
function traque(dt){const T=G.tr,P=G.P;if(T.rT>0)T.rT-=dt;if(!T.on)return;const L=poursuivants();if(!L.length||P.dead){T.on=false;T.f=0;return}
  let vu=false,pres_=99;for(const e of L){if(e.vf>0)vu=true;pres_=min(pres_,D3(e,P))}if(vu||pres_<2.2&&P.mode!=='foin'&&!G.fum){T.t=0;T.f=0;T.der=[P.x,P.y,P.z]}else{T.t+=dt;if(T.t>.8)T.f+=dt/(P.mode==='foin'?5:pres_>30?5:G.diff.flair)}
  T.nT-=dt;if(T.nT<=0&&T.der){T.nT=T.t<1?.30:1.0;navVers(T.der[0],T.der[2])}
  if(T.rT<=0&&T.t<1&&L.length&&G.state==='jeu'&&!G.duo){T.rT=26;renfort()}
  if(T.f>=1){T.on=false;T.f=0;G.foinVu=false;for(const e of L){if(e.T.chef&&e.cible&&D3(e,P)<9)continue;rentre(e)}G.stats.semes=(G.stats.semes||0)+1;UI.pop('Tu les as semés');son('hum',.5,P)}}
// d'autres gardes accourent des rues voisines, hors de vue
function renfort(){const P=G.P,n=G.diff.renf-poursuivants().filter(e=>e.y-sol0(e.x,e.z)<1.5).length;if(n<=0||G.c&&G.c.sansRenfort)return;navVers(P.x,P.z);const C=[];for(let k=0;k<400&&C.length<n;k++){const i=rnd(NV.w*NV.h)|0,d=NV.d[i];if(!NV.ok[i]||d<17||d>34)continue;const x=navX(i),z=navZ(i),y=sol0(x,z);if(rayon(G.cam.x,G.cam.y,G.cam.z,x,y+1.3,z,.6,0)>.9||C.some(q=>hypot(q[0]-x,q[1]-z)<3))continue;C.push([x,z])}
  for(const[x,z]of C){if(G.L.length>30)break;const e=nouvelEnnemi(rnd()<.24?'pique':'garde',x,z,{rue:1});if(!e)break;e.renf=1;e.ronde=[[x,z]];alerte(e,rnd()<.5)}}
// fin de l'alerte : retour au poste par les rues
function rentre(e){e.et='retour';e.vu=0;e.perdu=0;e.tok=false;e.combat=false;e.stop(.2);e.cher=null;e.retT=0;const q=e.poste||e.home;e.chem=e.y-sol0(e.x,e.z)>2||e.y-q[1]>2?null:navChemin(e.x,e.z,q[0],q[2]);if(e.chem&&!e.chem.length)e.chem=null}
function navChemin(x0,z0,x1,z1){if(!navVers(x1,z1))return null;const L=[];let x=x0,z=z0;for(let i=0;i<90;i++){const s=navSuit(x,z,3);if(!s||s.d>=1e8)return L;L.push([s.x,s.z]);x=s.x;z=s.z;if(s.d<1.5)break}G.tr.nT=0;return L}
// courir dans les rues vers la dernière position connue, puis fouiller le quartier
function poursuitRue(e,d2,dt){const T=G.tr,P=G.P,q=T.der||[P.x,P.y,P.z],vu=T.t<1.0,h=q[1]-sol0(q[0],q[2]),vit=(e.T.lourd?5.5:6.15)*(G.diff===DIFF.facile?.90:1);let x=q[0],z=q[2],v=vit;
  if(!vu){ // recherche
    if(!e.cher||e.cherT<=0){const der=!e.cher&&hypot(e.x-q[0],e.z-q[2])>4;let c=null;if(der)c=[q[0],q[2]];else for(let k=0;k<12&&!c;k++){const a=rnd(TAU),r=rnd(4,15),i=navPres(q[0]+cos(a)*r,q[2]+sin(a)*r,4);if(i>=0)c=[navX(i),navZ(i)]}e.cher=c||[e.x,e.z];e.cherT=rnd(3,6.5);e.chem=navChemin(e.x,e.z,e.cher[0],e.cher[1])}
    e.cherT-=dt;if(e.chem&&e.chem.length){const c=e.chem[0];if(versPoint(e,c[0],c[1],4.2,dt)<.9)e.chem.shift()}else{e.look=sin(G.time*1.7+e.id)*1.0;e.cherT-=dt}bloque(e,dt);return}
  e.cher=null;e.chem=null;
  if(h>2.2&&P.mode!=='sol'||h>2.2){ // il est là-haut : on l'encercle au pied des murs, sans le lâcher des yeux
    if(d2<13){const a=e.id*2.4+G.time*.05,i=navPres(q[0]+cos(a)*4.5,q[2]+sin(a)*4.5,5);if(i>=0&&navLibre(e.x,e.z,navX(i),navZ(i))){x=navX(i);z=navZ(i);if(hypot(x-e.x,z-e.z)<1.3){tourne(e,ANG(e,P),6,dt);e.look=0;e.criT=(e.criT??rnd(1,4))-dt;if(e.criT<=0){e.criT=rnd(4,8);son('alerte',.8,e);if(!e.clip)e.play('cri',1.4)}return}versPoint(e,x,z,v*.8,dt);bloque(e,dt);return}}}
  if(d2<11&&abs(q[1]-e.y)<1.6&&navLibre(e.x,e.z,q[0],q[2])){versPoint(e,q[0],q[2],v,dt);bloque(e,dt);return}
  const s=navSuit(e.x,e.z,5);if(s){let g=s;if(!navLibre(e.x,e.z,s.x,s.z))g=navSuit(e.x,e.z,2)||s;versPoint(e,g.x,g.z,v,dt)}else versPoint(e,x,z,v,dt);bloque(e,dt)}
// l'assaillant n'avance plus (fontaine, puits, étal entre lui et toi) : il fait le tour par les rues ; sinon il laisse sa place à un autre
function contourne(e,d2,dt){if(!(e.apT>0)||d2<e.apD-.12){e.apD=d2;e.apT=max(e.apT>.35?.36:0,dt)}else e.apT+=dt;if(e.apT>.35&&e.y-sol0(e.x,e.z)<1.2){const s=navSuit(e.x,e.z,2);if(s&&s.d<1e8){const l=hypot(s.x-e.x,s.z-e.z);if(l>.2){e.ix=(s.x-e.x)/l;e.iz=(s.z-e.z)/l}}}if(e.apT>2.4){e.tok=false;e.cd=.8;e.apT=0}}
function bloque(e,dt){e.blT=(e.blT||0)+dt;if(e.blT>.9){const d=hypot(e.x-(e.bx??1e9),e.z-(e.bz??1e9));if(d<.5&&e.iv>2){const i=navPres(e.x+rnd(-1.6,1.6),e.z+rnd(-1.6,1.6),4);if(i>=0){e.deg=[navX(i),navZ(i)];e.degT=.6}}e.bx=e.x;e.bz=e.z;e.blT=0}if(e.degT>0){e.degT-=dt;const a=atan2(e.deg[0]-e.x,e.deg[1]-e.z);e.ix=sin(a);e.iz=cos(a);e.iv=4}}
// garde en hauteur : il reste sur son toit, mais il te montre du doigt
function guette(e,dt){const P=G.P;tourne(e,ANG(e,P),6,dt);e.criT=(e.criT??rnd(1,3))-dt;if(e.criT<=0&&e.vf>0){e.criT=rnd(3.5,6);son('alerte',.9,e);if(!e.clip)e.play('cri',1.4)}if(D2(e,P)>3&&e.home){const a=ANG(e,P),x=e.x+sin(a)*1.2,z=e.z+cos(a)*1.2;if(e.y-haut(x,z,e.y+.5,.12)<.6){e.ix=sin(a);e.iz=cos(a);e.iv=2.6}}}
// fouille de la charrette où il t'a vu plonger
function fouille(e,d2,dt){const P=G.P,f=P.foin;if(d2>2.5){poursuitRue(e,d2,dt);if(d2<7)versPoint(e,f.x,f.z,5,dt);return}tourne(e,ANG(e,P),9,dt);if(!(e.fouT>0)&&e.clip)return;e.fouT=(e.fouT||0)+dt;if(!e.clip&&e.fouT>.5&&e.fouT<.9)e.play(e.arme==='pique'?'sp1':'sw1',.8);if(e.fouT>1.15){e.fouT=0;brins(f.x,f.y+1.3,f.z,30,1);son('paille',1,P);G.foinVu=false;blesse(P,12*G.diff.dmg);if(!P.dead){P.inv=.9;sortFoin(P,ANG(e,P))}}}
function versPoint(e,x,z,v,dt){const dx=x-e.x,dz=z-e.z,d=hypot(dx,dz);if(d<.25){e.iv=0;return d}e.ix=dx/d;e.iz=dz/d;e.iv=v;const a=atan2(dx,dz);e.turn=clamp(wrap(a-e.yaw)*6,-6,6);e.yaw=dampA(e.yaw,a,7,dt);return d}
const tourne=(e,a,k,dt)=>{e.turn=clamp(wrap(a-e.yaw)*5,-6,6);e.yaw=dampA(e.yaw,a,k,dt)};
function baseGarde(e){return e.sorti?BASES[e.T.base]:e.arme==='pique'?BASES.pique0:BASES.garde}
function ia(e,dt){const P=G.P;if(e.camp===2)return civil(e,dt);if(e.dead){e.deadT+=dt;return}if(e.figé||e.proie>0){if(e.proie>0){e.proie-=dt;e.iv=0;e.ix=e.iz=0}else{e.iv=0}avance(e,dt);if(!e.figé)physique(e,dt);return}
  e.ix=e.iz=0;e.iv=0;e.turn=0;e.monte=undefined;e.but=null;if(e.hpT>0)e.hpT-=dt;if(e.poussé>0)e.poussé-=dt;
  if(e.stunT>0){e.stunT-=dt;if(e.stunT<=0){if(e.clip===CLIPS.stun)e.stop();e.serie=0;e.ouvert=0;e.cd=max(e.cd,.5)}else if(!e.clip)e.play('stun');avance(e,dt);physique(e,dt);return}
  const d=D3(e,P),d2=D2(e,P);e.vt=(e.vt||0)-dt;if(e.vt<=0){e.vt=d<14?.10:.22;e.vf=e.et==='fuite'?0:e.et==='chasse'?voitC(e):voit_(e)}if(!e.poste&&(e.et==='veille'))e.poste=[e.x,e.y,e.z];
  if(e.et==='fuite'){fuit(e,dt);avance(e,dt);physique(e,dt);return}
  if(e.et==='veille'||e.et==='doute'){
    if(e.vf>0){e.vu=min(1.05,e.vu+e.vf*dt*1.15*G.diff.oeil);if(e.vu>.32){if(e.et==='veille'){e.et='doute';son('hum',.7,e)}e.doute=[P.x,P.y,P.z];e.dT=3.2}if(e.vu>=1){alerte(e)}}else e.vu=max(0,e.vu-dt*(e.et==='doute'?.10:.22));
    if(e.et==='doute'){e.dT-=dt;const q=e.doute;tourne(e,atan2(q[0]-e.x,q[2]-e.z),4,dt);if(e.vu>.55&&abs(q[1]-e.y)<1.5&&hypot(q[0]-e.x,q[2]-e.z)>2.2&&!e.garde)versPoint(e,q[0],q[2],1.5,dt);if(e.dT<=0&&e.vu<.35){e.et='veille';e.sorti=false}}
    else if(e.ronde&&e.ronde.length>1){if(e.pau>0){e.pau-=dt;e.look=sin(G.time*.8+e.seed*9)*.7}else{e.look=damp(e.look,0,4,dt);const q=e.ronde[e.ri];if(versPoint(e,q[0],q[1],1.35,dt)<.6){e.ri=(e.ri+1)%e.ronde.length;e.pau=rnd(1.2,4)}if(e.auBord||e.pousseT>.15){e.ri=(e.ri+1)%e.ronde.length;e.pau=1;e.pousseT=0}}}
    else{e.look=sin(G.time*.6+e.seed*9)*.8;if(hypot(e.x-e.home[0],e.z-e.home[2])>.8&&abs(e.y-e.home[1])<1.5)versPoint(e,e.home[0],e.home[2],1.4,dt);else if(e.garde!==undefined)tourne(e,e.garde,3,dt)}
    e.base=baseGarde(e);avance(e,dt);physique(e,dt);return}
  if(e.et==='retour'){e.base=baseGarde(e);e.sorti=false;e.retT+=dt;if(e.vf>0){e.vu=min(1.05,e.vu+e.vf*dt*1.6*G.diff.oeil);if(e.vu>=1){alerte(e);return}}else e.vu=max(0,e.vu-dt*.2);
    if(e.chem&&e.chem.length&&e.retT<45){const c=e.chem[0];if(versPoint(e,c[0],c[1],1.6,dt)<.8)e.chem.shift();bloque(e,dt)}else{if(e.renf&&D3(e,P)>26){e.gone=true}e.et='veille';e.chem=null;if(!e.poste||e.renf){e.home=[e.x,e.y,e.z];e.ronde=null}}avance(e,dt);physique(e,dt);return}
  // ---- poursuite et combat ----
  e.look=0;e.base=BASES[e.T.base];const niv=abs(P.y-e.y)<1.35&&e.mode==='sol'&&(P.mode==='sol'||P.mode==='air'||P.mode==='act');e.combat=niv&&d2<7&&(e.vf>0||d2<3);
  if(e.mode!=='sol'){physique(e,dt);return}
  if(P.mode==='foin'){if(e.y-sol0(e.x,e.z)>1.8)e.iv=0;else if(G.foinVu)fouille(e,d2,dt);else if(!e.clip||e.clip.loop)poursuitRue(e,d2,dt);avance(e,dt);physique(e,dt);return}
  const a=ANG(e,P);if(e.clip&&!e.clip.loop){if(e.clip.hit.length&&e.ct<e.clip.hit[0]-.08&&P.mode!=='foin')tourne(e,a,e.T.lourd?5:9,dt);avance(e,dt);physique(e,dt);return}
  if(!e.combat){if(e.y-sol0(e.x,e.z)>1.8&&!niv)guette(e,dt);else poursuitRue(e,d2,dt);avance(e,dt);physique(e,dt);return}
  tourne(e,a,8,dt);const R0=e.tok?(e.arme==='pique'?2.3:e.arme==='espadon'?2.2:1.65)+G.diff.porte:((e.arme==='pique'?3.9:3.3)+(e.id%3)*.35)*G.diff.cercle;
  if(e.cd>0)e.cd-=dt;const dv=[(P.x-e.x)/(d2||1),(P.z-e.z)/(d2||1)];
  if(!e.tok)e.apT=0;if(e.tok){if(d2>R0+.15){e.ix=dv[0];e.iz=dv[1];e.iv=min(e.T.vit,3+d2)*G.diff.elan;contourne(e,d2,dt)}else{const ro=e.T.fort&&!e.vite&&rnd()<G.diff.rouge*(e.T.chef?1.4:1),c=ro?e.T.fort:pick(e.T.att);e.play(c,1);e.rouge=ro||!!CLIPS[c].unblock;e.tele=G.diff.tele*(e.vite?.72:1)*(e.T.lourd?1.12:1)*(e.rouge?1.30:1);if(ro)son('effort',1,e);e.vite=0;e.serie=0;e.bloque=0;if(rnd()<.5)son('effort',.8,e)}}
  else{const s=(e.id&1?1:-1)*(sin(G.time*.5+e.seed*20)>-.3?1:-1),er=clamp((d2-R0)*1.2,-1,1);let x=dv[0]*er+dv[1]*s*.55,z=dv[1]*er-dv[0]*s*.55;for(const v of G.L)if(v!==e&&v.camp===1&&!v.dead){const q=D2(e,v);if(q<1.7&&q>.01){x+=(e.x-v.x)/q*(1.7-q)*1.4;z+=(e.z-v.z)/q*(1.7-q)*1.4}}const l=hypot(x,z);if(l>.12){e.ix=x/l;e.iz=z/l;e.iv=min(2.3,l*2.2)}}
  avance(e,dt);physique(e,dt)}
// un seul assaillant à la fois, dans le champ de vision
function tours(dt){const P=G.P;G.tokT-=dt;const A=G.L.filter(e=>e.camp===1&&!e.dead&&e.et==='chasse'&&e.combat&&e.stunT<=0&&!e.figé);// pendant une mise à mort, les autres attendent ; en Normal et Expert, ils arment leur coup juste avant la fin
  const apres=G.duo&&G.duo.mort&&G.diff.nb>1&&P.clip&&P.clip.d-P.ct<G.diff.tele-.36;if(!apres&&(G.duo||P.dead||P.inv>.6)){for(const e of A)if(e.tok&&!e.clip)e.tok=false;G.tokT=max(G.tokT,.28);return}
  if(G.tokT>0||!A.length||A.filter(e=>e.tok).length>=G.diff.nb)return;const c=A.filter(e=>e.cd<=0&&!e.clip&&!e.tok);if(!c.length)return;c.sort((a,b)=>score(a)-score(b));function score(e){return D2(e,P)+abs(wrap(ANG(G.cam,e)-atan2(G.cam.tx-G.cam.x,G.cam.tz-G.cam.z)))*2.2+(e===G.derTok?1.5:0)}
  const e=c[0];e.tok=true;e.tokT=G.rt;G.derTok=e;G.tokT=rnd(...G.diff.pause)+(G.diff.nb>1?.35:G.diff.tele);if(A.length<2)G.tokT+=.25}
// fuyard : court de toit en toit le long d'un itinéraire
function fuit(e,dt){const P=G.P,F=e.route;e.sorti=false;e.base=BASES.rapide;if(!F||e.ri>=F.length){e.et='chasse';e.vu=1;e.sorti=true;e.cd=1;UI.pop('Il est acculé');return}
  const q=F[e.ri],d=D2(e,P);e.but={x:q[0],z:q[1]};e.souffle=(e.souffle||0)+dt;const fa=smooth(16,42,e.souffle),v=d>30?3.6:d>19?5.4:lerp(7.1,5.4,fa)*(G.diff===DIFF.facile?.92:1);e.blocT=(e.blocT||0)+dt;const dd=hypot(q[0]-e.x,q[1]-e.z);if(dd<1.7){e.ri++;e.blocT=0;return}if(dd<(e.dmin??99)-.3){e.dmin=dd;e.blocT=min(e.blocT,.3)}
  if(e.mode==='mur'){e.ix=-e.m.nx;e.iz=-e.m.nz;e.iv=4;e.monte=1;if(e.blocT>2.6){e.blocT=0;const y=haut(q[0],q[1],99,.1);sautVers(e,q[0],y,q[1])}return}if(e.mode!=='sol')return;versPoint(e,q[0],q[1],v,dt);if(e.blocT>1.5){e.blocT=0;e.dmin=99;const y=haut(q[0],q[1],99,.1);sautVers(e,q[0],y,q[1])}}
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
