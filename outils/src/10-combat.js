// ============================================================
// COMBAT : sabre et dague, parades, exécutions, assassinats
// ============================================================
const TYPES={
 garde:{arch:1,hp:66,arme:'epee',base:'sword',dmg:11,vit:5.7,att:['ax1','ax2','sw1','ax5','ax7'],tint:[.045,.105,.078],bloc:.42,scale:1,fort:'axW'},
 pique:{arch:2,hp:92,arme:'pique',base:'spear',dmg:14,vit:4.9,att:['sp1','sp2','sp4','sp5'],tint:[.050,.085,.110],bloc:.28,scale:1.02,lourd:1,fort:'spH'},
 capitaine:{arch:3,hp:210,arme:'epee',base:'sword',dmg:14,vit:6.0,att:['ax1','ax2','sw1','ax7','sw1','ax5'],tint:[.150,.026,.030],bloc:.50,scale:1.03,chef:1,fort:'axW'},
 colosse:{arch:4,hp:560,arme:'espadon',base:'dane',dmg:24,vit:5.0,att:['da1','da3','da2'],tint:[.050,.040,.055],bloc:.30,scale:1.13,chef:1,lourd:1,roc:1},
 passeur:{arch:3,hp:60,arme:'epee',base:'sword',dmg:10,vit:6.1,att:['ax1','ax2'],tint:[.13,.085,.030],bloc:.2,scale:.98}};
// Difficulté. dmg dégâts reçus, tele durée d'annonce d'un coup, par fenêtre de parade, pause entre deux assaillants, nb assaillants à la fois, rouge part de coups imparables, oeil vue des gardes, renf renforts, flair secondes pour les semer ;
// hp vie des gardes, chef vie des chefs, bloc chance de parer en plus, rip chance de riposter après, engage part de l'élan après laquelle un coup reçu ne les arrête plus, tenue coups de suite avant qu'ils cessent de reculer ; agr délai du premier coup, cercle distance d'attente, porte et elan attaque de plus loin et plus vite ;
// acheve vie sous laquelle on peut les achever, ouvre un pied, un coup puissant ou le harpon suffit à les achever, pied durée du choc, chaine mises à mort enchaînées, merite seulement après une parade juste ou un fumigène ; soin vie rendue par ennemi tué, regen vie par seconde hors combat puis en combat, use vie perdue en bloquant, ramasse passer sur un corps pour reprendre une dague, fuyard dégâts d'une dague sur le passeur en fuite
const DIFF={
 facile:{n:'Facile',dmg:.50,tele:1.05,par:.50,pause:[1.0,1.7],nb:1,rouge:.10,oeil:.62,renf:2,flair:9.5,hp:.9,chef:1,bloc:0,rip:.45,engage:.45,tenue:9,agr:1,cercle:1,porte:0,elan:1,acheve:.30,ouvre:1,pied:1.1,chaine:2,merite:0,soin:6,regen:[9,2],use:.12,ramasse:0,fuyard:99},
 normal:{n:'Normal',dmg:.95,tele:.84,par:.40,pause:[.30,.80],nb:2,rouge:.15,oeil:1.05,renf:3,flair:10,hp:1.12,chef:1.12,bloc:.04,rip:.45,engage:.28,tenue:4,agr:.8,cercle:.85,porte:.3,elan:1.1,acheve:.28,ouvre:0,pied:1.1,chaine:1,merite:1,soin:6,regen:[9,2],use:.14,ramasse:1,fuyard:46},
 expert:{n:'Expert',dmg:1.15,tele:.74,par:.33,pause:[.0,.25],nb:2,rouge:.20,oeil:1.3,renf:4,flair:12,hp:1.35,chef:1.35,bloc:.12,rip:.60,engage:.12,tenue:2,agr:.5,cercle:.7,porte:.6,elan:1.2,acheve:.16,ouvre:0,pied:.9,chaine:1,merite:1,soin:4,regen:[7,1],use:.20,ramasse:1,fuyard:22}};
const G={state:'charge',L:[],P:null,rows:[],cam:{x:0,y:3,z:-9,tx:0,ty:1.3,tz:0,fov:1},cy:0,cp:.2,cd:4,shake:0,kick:[0,0,0,0,0,0],push:new Float32Array(32),time:0,rt:0,stop:0,cine:0,slowV:0,hurt:0,fade:0,stats:{},diff:DIFF.normal,duo:null,chaine:0,combo:0,comboT:0,tokT:0,alerte:0,plan:null,signal:0};
const vib=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};
const kickCam=(y,p,z)=>{const k=G.kick;k[3]+=y;k[4]+=p;k[5]+=z};
function nouveau(arch){const r=G.rows.pop();if(r===undefined)return null;const e=new Etre(arch,r);G.L.push(e);return e}
function libere(e){G.rows.push(e.row);const i=G.L.indexOf(e);if(i>=0)G.L.splice(i,1)}
function nouveauHeros(x,y,z,yaw){const e=nouveau(0);G.P=e;e.x=x;e.y=y;e.z=z;e.yaw=yaw;e.yMax=y;e.arme='sabre';e.deux=true;e.tint=[.062,.098,.118];e.seed=.55;e.hp=e.max=100;e.flash=.05;e.gen=0;e.dagues=5;e.fumees=2;e.inv=0;e.parT=-9;e.cd=0;e.buf=null;e.camp=0;e.vg=1.12;G.cy=yaw;G.cp=.22;return e}
function nouvelEnnemi(type,x,z,o={}){const T=TYPES[type],e=nouveau(T.arch);if(!e)return null;e.T=T;e.type=type;e.camp=1;e.x=x;e.z=z;e.y=o.rue?haut(x,z,sol0(x,z)+1.2,.1):haut(x,z,o.y!==undefined?o.y+1:99,.1);e.yMax=e.y;e.yaw=o.yaw??rnd(TAU);e.arme=T.arme;e.tint=T.tint.map(v=>v*rnd(.85,1.2));e.hp=e.max=T.hp*(T.chef?G.diff.chef:G.diff.hp)*(o.hp||1);e.scale=T.scale*rnd(.98,1.02);e.agile=!T.lourd;e.vg=.86;
  e.et='veille';e.vu=0;e.home=[x,e.y,z];e.ronde=o.ronde||null;e.ri=0;e.pau=rnd(1,4);e.cd=rnd(.5,1.5);e.perdu=0;e.tok=false;e.stunT=0;e.serie=0;e.acro=type==='passeur';e.cible=!!o.cible;e.nom=o.nom;e.voix=rnd(.85,1.12);return e}
const vivants=()=>G.L.filter(e=>e.camp===1&&!e.dead);
const devant=(a,b)=>abs(wrap(ANG(a,b)-a.yaw));
// ---- sons et bruit entendu par les gardes ----
function bruit(e,r){for(const v of G.L)if(v.camp===1&&!v.dead&&(v.et==='veille'||v.et==='doute')&&D3(v,e)<r){v.vu=max(v.vu,.42);v.doute=[e.x,e.y,e.z];v.dT=2.6}}
// ---- choix de cible et action possible ----
function cible(r,dir,cone=PI,f=null){const P=G.P;let b=null,bs=1e9;for(const v of G.L){if(v.camp!==1||v.dead||v.mode==='act'&&G.duo||f&&!f(v))continue;const d=D2(P,v);if(d>r||abs(v.y-P.y)>1.7)continue;const a=abs(wrap(ANG(P,v)-(dir??P.yaw)));if(a>cone)continue;const s=d+a*(dir!==undefined&&dir!==null?1.9:.9)-(v.stunT>0?.8:0);if(s<bs){bs=s;b=v}}return b}
const surpris=v=>v.et==='veille'||v.et==='doute'&&v.vu<.8||v.et==='fuite';
function contexte(){const P=G.P;if(!P||P.dead||G.duo||P.plonge||P.figé||G.state!=='jeu')return null;
  if(P.mode==='mur'){for(const v of G.L)if(v.camp===1&&!v.dead&&v.mode==='sol'&&D2(P,v)<2.1&&v.y-P.y>.7&&v.y-P.y<2.6)return{t:'bord',v};if(P.y-0<0)return null}
  let b=null,bs=9;if(P.mode!=='act')for(const v of G.L){if(v.camp!==1||v.dead)continue;const d=D2(P,v),dy=P.y-v.y;if(dy>1.6&&dy<13&&d<min(6.5,2.6+dy*.75)&&(P.mode!=='sol'||P.auBord||d>.9)){const s=d+abs(wrap(ANG(P,v)-P.yaw))*1.3;if(s<bs&&rayon(P.x,P.y+1.5,P.z,v.x,v.y+1.9,v.z,.5,0)>.93){bs=s;b=v}}}if(b)return{t:'air',v:b};
  if(P.mode==='foin'){const v=P.foinT>.3&&cible(3.4,null,PI,v=>v.et!=='chasse'||!G.foinVu);return v?{t:'dos',v}:null}
  if(P.mode!=='sol')return null;
  const s=cible(2.6,null,1.5,surpris);if(s&&!(s.T.lourd&&s.T.chef&&s.et!=='veille'))return{t:'dos',v:s};
  const w=cible(2.7,null,1.7,v=>v.T.chef?v.hp<=v.max*.20:v.stunT>0&&v.ouvert||v.hp<=v.max*G.diff.acheve);if(w)return{t:'fin',v:w};return null}
// ---- duos : le héros et sa victime jouent la même scène ----
function duo(v,nom,vn,dist,o={}){const P=G.P;const a=ANG(P,v);P.yaw=a;P.stop(.05);P.h=0;P.vx=P.vz=P.kx=P.kz=0;v.stop(.05);v.vx=v.vz=v.kx=v.kz=0;v.ix=v.iz=v.iv=0;v.h=0;v.tok=false;v.stunT=0;const c=P.play(nom,o.rate||1);if(vn)v.play(vn,o.rate||1);P.sorti=true;P.inv=9;G.duo={v,c,dist,a,face:o.dos?0:PI,t:0,mort:false,o,x:v.x,z:v.z,y:v.y};P.mode='sol';v.mode='sol';v.figé=1;P.figé=1;return c}
function duoTick(dt){const D=G.duo,P=G.P;if(!D)return;const v=D.v,c=D.c;D.t=P.ct;let d=D.dist,a=D.a;
  if(c===CLIPS.mo3){d=lerp(d,1.55,smooth(.18,.34,D.t));d=lerp(d,.82,smooth(.36,.62,D.t))}if(c.contour)a=D.a+PI*smooth(.10,.50,D.t);
  if(!D.mort){v.yaw=dampA(v.yaw,D.a+D.face,18,dt);if(c===CLIPS.mo3&&D.t>.18&&D.t<.36){const q={x:v.x+sin(D.a)*dt*3.6,y:v.y,z:v.z+cos(D.a)*dt*3.6};if(v.y-haut(q.x,q.z,v.y+.5,.1)<.7){pousse(q,.3);v.x=q.x;v.z=q.z}}}
  const vx=D.mort?D.x:v.x,vz=D.mort?D.z:v.z;if(!D.mort){D.x=v.x;D.z=v.z}
  const tx=vx-sin(a)*d,tz=vz-cos(a)*d,k=1-exp(-(c.contour?26:20)*dt),h=haut(tx,tz,P.y+.6,.12);if(P.y-h<.8&&!dedans(tx,P.y+.9,tz,.1)){P.x+=(tx-P.x)*k;P.z+=(tz-P.z)*k;P.y=damp(P.y,haut(P.x,P.z,P.y+.6,.12),20,dt)}P.yaw=dampA(P.yaw,D.mort?a:ANG(P,v),20,dt);
  if(!D.mort&&P.ct>=c.mort){D.mort=true;v.figé=0;const f=[sin(P.yaw),cos(P.yaw)];tue(v,P,{dx:f[0],dz:f[1],nom:c.name,v:c===CLIPS.mo3?[f[0]*.5,-2.4,f[1]*.5]:null})}
  if(!P.clip||P.clip!==c){G.duo=null;P.figé=0;P.inv=.35;if(!D.mort){v.figé=0;v.stop()}}}
const SCENES={dos:[['as1','viA',.60]],fin:[['mo1','vi1',.98],['mo2','vi2',.98],['mo3','vi3',.95]]};
function finir(v,t){const P=G.P;let L=SCENES[t];if(t==='fin'){L=L.filter(l=>l[0]!==G.derFin);const p=devantVide(v,ANG(P,v),2.2);if(p)L=L.filter(l=>l[0]!=='mo3')}const s=pick(L.length?L:SCENES[t]);if(t==='fin')G.derFin=s[0];const reste=vivants().filter(e=>e!==v&&e.et==='chasse'&&D3(e,P)<12).length;duo(v,s[0],s[1],s[2],{dos:t==='dos'});
  if(t==='fin'&&(reste===0||rnd()<.42||v.T.chef)){cinema(s[0]==='mo2'?1.15:1.3,.40);G.cine=max(G.cine,s[0]==='mo3'?1.5:1.25)}else if(t==='dos')cinema(1.0,.55)}
// caméra de mise en scène
function cinema(T,force){const P=G.P;let best=null;for(const s of[1,-1]){const y=P.yaw+s*rnd(1.0,1.5);const f=rayon(P.x,P.y+1.4,P.z,P.x-sin(y)*3,P.y+1.5,P.z-cos(y)*3,.3,.1);if(!best||f>best[1])best=[y,f]}if(best[1]<.7)return;G.plan={t:0,T,y:best[0],d:rnd(2.3,2.9),h:rnd(.9,1.35),k:force}}
function devantVide(v,a,r){for(let d=.7;d<=r;d+=.5){const x=v.x+sin(a)*d,z=v.z+cos(a)*d;if(dedans(x,v.y+.8,z,.05))return false;if(v.y-haut(x,z,v.y+.5,0)>2.4)return true}return false}
// ---- attaque du héros ----
const COUPS=[['sa1','D','G'],['sa2','G','D'],['sa4','*','D'],['sa5','*','D'],['sa3','*','G']];
function attaque(lourd){const P=G.P,S=manche(),dir=S.m>.3?atan2(S.x,S.z):null;if(P.dead||G.duo||P.figé)return false;
  if(P.mode==='foin'){const v=cible(3.4,null,PI,v=>v.et!=='chasse'||!G.foinVu);if(v&&P.foinT>.3){const f=P.foin;P.foin=null;const a=ANG(P,v);P.x=f.x+sin(a)*1.7;P.z=f.z+cos(a)*1.7;P.y=haut(P.x,P.z,f.y+.7,.1);P.mode='sol';P.yMax=P.y;brins(f.x,f.y+1.2,f.z,30,1);G.stats.furtif++;finir(v,'dos');return true}return true}
  const C=contexte();
  if(C){if(C.t==='bord'){const v=C.v,m=P.m,n=[m.nx,m.nz];P.play('as3');v.startRag(n[0]*4.2,2.6,n[1]*4.2);tueRag(v,P);v.chuteK=1;son('effort',.9,P);cri(v,1);G.stats.furtif++;G.stats.bord++;G.cine=max(G.cine,.7);UI.pop('Dans le vide');return true}
    if(C.t==='air')return plongeon(C.v);
    if(C.t==='dos'){G.stats.furtif++;finir(C.v,'dos');return true}
    if(C.t==='fin'){finir(C.v,'fin');return true}}
  if(P.mode!=='sol')return false;
  if(P.clip&&(P.clip.full||P.clip.hit.length&&P.ct<P.clip.hit[P.clip.hit.length-1]+.05)&&!P.clip.par)return false;
  P.sorti=true;P.gw=0;
  if(G.chaine>0){const v=cible(5.6,dir,dir===null?2.4:1.0,v=>!v.T.chef||v.hp<v.max*.35);if(v&&rayon(P.x,P.y+1,P.z,v.x,v.y+1,v.z,.4,0)>.95){P.yaw=ANG(P,v);const c=P.play(pick(['sa4','sa1','sa3']),1.12);P.lun=max(.2,D2(P,v)-1.15);P.fatal=v;P.inv=.45;v.tok=false;v.stunT=max(v.stunT,.6);son('fend',1,P);void c;return true}}
  const v=cible(lourd?4.6:3.9,dir,dir===null?2.8:1.25)||cible(2.4,null,PI);if(v)P.yaw=ANG(P,v);else if(dir!==null)P.yaw=dir;
  if(v&&D2(P,v)<2.4&&devantVide(v,ANG(P,v),2.3)&&!v.T.chef||v&&v.bloque>1&&!lourd&&rnd()<.6){v.bloque=0;P.play('pied',1.05);P.lun=clamp(D2(P,v)-1.05,0,1.2);son('effort',.6,P);return true}
  if(lourd){P.play('saH',1.08);P.lun=v?clamp(D2(P,v)-1.35,.2,3.4):2.2;son('effort',1,P);return true}
  if(S.m>.45&&v){ // la direction du pouce choisit la frappe
    const w=P.lock&&!P.lock.dead?P.lock:v,rel=wrap(dir-ANG(P,w));let n=null;if(w===v&&abs(rel)<.55)n='sa4';else if(abs(rel)>2.25)n='sa3';else if(abs(rel)>.8)n=rel>0?'sa1':'sa2';if(n){if(n==='sa3')P.yaw=ANG(P,w);P.der=n;P.cote=n==='sa1'?'G':'D';P.derA=G.rt;P.play(n,1.1);P.lun=n==='sa3'?.5:clamp(D2(P,v)-1.25,0,CLIPS[n].lunge[2]+.9);P.fatal=null;son('fend',.85,P);if(rnd()<.4)son('effort',.5,P);return true}}
  const cote=G.rt-(P.derA||0)>.9?'D':P.cote||'D';let L=COUPS.filter(k=>(k[1]==='*'||k[1]===cote)&&k[0]!==P.der);const near=G.L.filter(e=>e.camp===1&&!e.dead&&D2(e,P)<2.9&&abs(e.y-P.y)<1.5).length;if(near<2)L=L.filter(k=>k[0]!=='sa3'||rnd()<.35);if(v&&D2(P,v)>2.9)L=[COUPS[2]];const k=pick(L.length?L:COUPS);P.der=k[0];P.cote=k[2];P.derA=G.rt;P.play(k[0],1.1);P.lun=v?clamp(D2(P,v)-1.25,0,CLIPS[k[0]].lunge[2]+.9):CLIPS[k[0]].lunge[2]*.7;P.fatal=null;son('fend',.8,P);if(rnd()<.35)son('effort',.5,P);return true}
function plongeon(v){const P=G.P,dx=v.x-P.x,dz=v.z-P.z,d=hypot(dx,dz),dy=v.y-P.y,T=max((3.0+sqrt(max(0,9-2*GR*dy)))/GR,d/9.5,.34);const px=v.x+v.vx*T*.8,pz=v.z+v.vz*T*.8,a=atan2(dx,dz),x1=px-sin(a)*.42,z1=pz-cos(a)*.42,vy=dy/T+.5*GR*T;P.mode='air';P.stop(.05);P.saut={t:0,T,x0:P.x,y0:P.y,z0:P.z,x1,y1:v.y,z1,vy,mur:null,S:null};P.vx=(x1-P.x)/T;P.vz=(z1-P.z)/T;P.vy=vy;P.yMax=P.y;P.tyaw=a;P.yaw=a;P.sorti=true;P.inv=9;P.li=null;v.vx=v.vz=0;v.iv=0;v.proie=T+.3;son('elan',1,P);son('air',.8,P);G.cine=max(G.cine,T*1.5);G.stats.air++;
  P.plonge=e=>{e.plonge=null;e.play('as2');e.inv=.8;const ok=!v.dead&&D3(e,v)<2.2;G.shake=max(G.shake,.55);vib(45);poussiere(e.x,e.y,e.z,9,1.1);son('chute',.8,e);if(ok){const f=[sin(e.yaw),cos(e.yaw)];if(v.T.chef&&v.hp>v.max*.6&&v.et==='chasse'){v.hp-=v.max*.5;v.hpT=3;v.x=e.x+f[0]*.95;v.z=e.z+f[1]*.95;v.kx=f[0]*4;v.kz=f[1]*4;assomme(v,2.6);saigne(v.x,v.y+1.2,v.z,f[0],f[1],24,1);impact('p',2,0,v.x,v.z,1)}else{v.x=e.x+f[0]*.35;v.z=e.z+f[1]*.35;tue(v,e,{dx:f[0],dz:f[1],nom:'as2',v:[f[0]*1.6,-3.2,f[1]*1.6]});G.stats.furtif++}G.cine=max(G.cine,.75)}};return true}
// un coup porte
function touche(P,c,i){const fx=sin(P.yaw),fz=cos(P.yaw);let n=0,mort=0;if(c.name==='saH'){G.shake=max(G.shake,.5);poussiere(P.x+fx*1.3,P.y,P.z+fz*1.3,8,1.1);const S=P.surf;if(S&&S.rh)tuiles(P.x+fx*1.2,P.y,P.z+fz*1.2,10)}
  for(const v of G.L.slice()){if(v.camp!==1||v.dead||v.figé)continue;const d=D2(P,v),dy=v.y-P.y;if(d>c.reach+.15||abs(dy)>1.5||devant(P,v)>c.arc*.62+(d<1.3?.7:0))continue;n++;const a=ANG(P,v),dx=sin(a),dz=cos(a);
    if(P.fatal===v){P.fatal=null;G.enCh=1;tue(v,P,{dx,dz,dir:c.dir||0,nom:c.name});mort++;G.stats.chaines++;continue}
    if(c.bash){v.stop();v.kx+=dx*c.push;v.kz+=dz*c.push;impact('b',2,0,v.x,v.z,1);G.stop=max(G.stop,.05);G.shake=max(G.shake,.3);assomme(v,G.diff.pied);v.poussé=.6;v.hp-=c.dmg;son('souffle',.8,v);kickCam(0,-.02,.3);continue}
    const face=devant(v,P)<1.5,pre=v.clip&&v.clip.hit.length&&v.ct<v.clip.hit[0];
    if(face&&!pre&&v.stunT<=0&&(c.heavy||0)<2&&v.et==='chasse'&&rnd()<v.T.bloc+G.diff.bloc+(v.serie>1?.25:0)&&(v.bloque||0)<3){v.bloque=(v.bloque||0)+1;v.play(v.arme==='pique'?'pareP':'pareE');v.kx+=dx*2;v.kz+=dz*2;const p=v.wpos||v.joint(10);etincelles(lerp(p[0],P.wpos?P.wpos[0]:p[0],.3),p[1]+.2,lerp(p[2],P.wpos?P.wpos[2]:p[2],.3),14);son('clang',.9,v);G.stop=max(G.stop,.045);kickCam(.02*(c.dir||0),0,.15);if(v.T.chef&&v.bloque>1||rnd()<G.diff.rip){v.cd=0;v.vite=1;v.tok=true;G.derTok=v}continue}
    const D=c.dmg*(v.stunT>0?1.5:1)*rnd(.92,1.1);v.hp-=D;v.serie++;v.bloque=0;v.hpT=3;const y=v.y+1.18;impact(c.type||'s',c.heavy?2:1,v.arch===2||v.arch===4,v.x,v.z,1,v.hp<=0);saigne(v.x,y,v.z,dx+(c.dir||0)*dz*.8,dz-(c.dir||0)*dx*.8,c.heavy?30:17,c.heavy?1.3:1);v.blood=min(.42,v.blood+.10);P.bw=min(1,P.bw+.25);G.combo++;G.comboT=2.4;
    if(v.hp<=0){tue(v,P,{dx,dz,dir:c.dir||0,nom:c.name});mort++}
    else{const eng=pre&&v.tele>0&&v.ct>v.clip.hit[0]*G.diff.engage&&!c.heavy;v.flinch(c.type==='p'?4:2.4,-(c.dir||0)*4.5,(c.dir||0)*2.5);const tient=!v.T.chef&&v.serie>G.diff.tenue&&!c.heavy&&v.stunT<=0;if(tient){if(!(v.clip&&v.clip.hit.length)){v.stop(.08);v.cd=0;v.vite=1;v.tok=true;G.derTok=v}}else if(!eng&&(!v.T.chef||!v.T.roc&&v.serie%3===0||c.heavy||v.stunT>0)){v.play(c.type==='p'?'hitC':c.dir>0?'hitA':'hitB');v.tok=false}v.kx+=dx*(c.heavy?4:2.2);v.kz+=dz*(c.heavy?4:2.2);if(rnd()<.6)son('mal',.8,v);if(c.heavy)assomme(v,1.4)}
    G.stop=max(G.stop,c.heavy?.09:.05);kickCam(.035*(c.dir||0),c.dir===0?-.03:0,.25);G.shake=max(G.shake,c.heavy?.35:.14);vib(c.heavy?30:14)}
  if(!n){const w=P.wpos;if(w){const h=sonde(P.x,P.y+1.2,P.z,fx,fz,1.25);if(h&&!h.S.poteau){etincelles(h.x,P.y+1.2,h.z,7);son('ting',.6,P)}}}return n}
// ouvre : assez sonné pour être achevé d'un seul geste (parade juste, fumigène ; en Facile, tout ce qui sonne)
function assomme(v,t,ouvre=0){if(v.dead)return;if(v.T.roc)t*=.6;v.ouvert=v.stunT>0&&v.ouvert||ouvre||G.diff.ouvre;v.stunT=max(v.stunT,t);v.tok=false;if(!v.clip||v.clip.hit.length)v.play('stun')}
function bascule(e){const vx=e.kx,vz=e.kz;e.startRag(vx*.9,1.8,vz*.9);tueRag(e,G.P);cri(e,1);G.stats.bord++;if(D3(e,G.P)<9){G.cine=max(G.cine,.8);UI.pop('Par-dessus bord')}}
const cri=(v,k)=>{son(k?'cri':'mort',1,v)};
function tueRag(v,a){v.dead=true;v.deadT=0;v.tok=false;v.stunT=0;v.sorti=v.sorti;if(a===G.P){if(!v.pris&&!G.diff.ramasse){v.pris=1;if(G.P.dagues<5)G.P.dagues++}G.stats.morts++;G.nch=G.enCh?(G.nch||0)+1:0;G.enCh=0;G.chaine=G.nch<G.diff.chaine&&(!G.diff.merite||v.ouvert)?2.2:0;v.ouvert=0;G.P.hp=min(100,G.P.hp+G.diff.soin)}if(v.cible)G.cibleMorte=v;temoins(v)}
function tue(v,a,o){const P=G.P;v.hp=0;const p=v.joint(2);saigne(p[0],p[1],p[2],o.dx,o.dz,o.nom==='mo2'||o.nom==='mo1'?46:34,1.4);impact(o.nom&&/as|mo3|sa4/.test(o.nom)?'p':'s',2,v.arch===2||v.arch===4,v.x,v.z,1,1);v.blood=min(.5,v.blood+.18);P.bw=1;P.blood=min(.5,P.blood+.06);
  const s=o.dir||0,q=o.v||[o.dx*2.4+o.dz*s*1.2,1.0,o.dz*2.4-o.dx*s*1.2];const hit=o.nom==='sa1'||o.nom==='sa2'||o.nom==='sa3'?[[2,o.dz*s*3,1,-o.dx*s*3],[1,o.dx*2,1.5,o.dz*2]]:o.nom==='mo1'?[[1,o.dz*3,1.6,-o.dx*3],[2,o.dz*2,.5,-o.dx*2]]:null;v.startRag(...q,hit);tueRag(v,a);cri(v,0);
  G.stop=max(G.stop,.08);G.shake=max(G.shake,.3);vib(40);const r=vivants().filter(e=>e.et==='chasse'&&D3(e,P)<14).length;if(r===0&&v.et==='chasse'){G.cine=max(G.cine,1.1);if(!G.plan&&!o.v)cinema(1.3,.5)}else G.cine=max(G.cine,.28);tacheSol(v.x,v.z,v.y,rnd(.35,.6))}
function temoins(v){for(const e of G.L)if(e.camp===1&&!e.dead&&e.et!=='chasse'&&e.et!=='fuite'&&D3(e,v)<13&&rayon(e.x,e.y+1.6,e.z,v.x,v.y+1,v.z,.6,0)>.95&&(devant(e,v)<1.2||D3(e,v)<3.5)){e.vu=max(e.vu,.8);e.doute=[v.x,v.y,v.z];e.dT=5;if(devant(e,G.P)<1.1)alerte(e)}for(const e of G.L)if(e.camp===2&&D3(e,v)<14)e.peur=rnd(6,10)}
// ---- le héros encaisse ----
function blesse(P,d){if(P.dead)return;P.hp-=d;P.reg=0;G.hurt=min(1,.45+d*.02);son('mal',.9,P);if(P.hp<=0){P.hp=0;P.dead=true;P.deadT=0;P.stop();P.startRag(P.vx*.5,1.2,P.vz*.5);G.cine=1.6;perdu()}}
function coupEnnemi(e,c){const P=G.P;if(P.dead||G.duo||P.mode==='foin')return;const d=D2(e,P),dy=abs(P.y-e.y);if(d>c.reach+.35||dy>1.6||devant(e,P)>c.arc*.6+.3){son('fend',.5,e);return}
  if(P.inv>0){if(P.clip===CLIPS.pas||P.clip===CLIPS.roule){G.cine=max(G.cine,.5);G.stats.esq++;P.contre=e;G.contreT=1.2}return}const a=ANG(e,P),dx=sin(a),dz=cos(a),face=devant(P,e)<2.0,juste=G.rt-P.parT<G.diff.par+.06&&P.mode==='sol';const m=e.wpos||e.joint(10);
  if(juste&&(face||P.veutP)&&!(e.rouge&&!e.T.roc)){P.yaw=ANG(P,e);P.sorti=true;P.play('pare');P.gw=.6;P.inv=.25;/* un second coup porté au même instant ne punit pas une parade réussie */etincelles(m[0]*.5+P.x*.5,P.y+1.45,m[2]*.5+P.z*.5,26);son('clang',1,P);son('ting',.7,P);G.stop=.10;G.cine=max(G.cine,.6);G.shake=max(G.shake,.28);kickCam(.05,0,.3);vib(28);G.stats.par++;assomme(e,2.1,1);e.flinch(-5,5,2);e.kx+=dx*-3.0;e.kz+=dz*-3.0;G.rip=1.6;P.parT=-9;if(e.T.chef){e.hp-=e.max*.05;e.hpT=3}return}
  if(P.veutP&&face&&!c.unblock&&P.mode==='sol'){P.play('touche');P.kx+=dx*(c.heavy?5:3);P.kz+=dz*(c.heavy?5:3);etincelles(m[0]*.5+P.x*.5,P.y+1.35,m[2]*.5+P.z*.5,12);son('clang',.8,P);P.hp-=c.dmg?e.T.dmg*G.diff.dmg*G.diff.use:0;G.stop=.04;G.shake=max(G.shake,.2);if(P.hp<=0)blesse(P,1);return}
  const D=e.T.dmg*G.diff.dmg*(c.heavy?1.35:1)*rnd(.9,1.1);impact(c.type||'s',c.heavy||1,0,P.x,P.z,1);saigne(P.x,P.y+1.2,P.z,dx,dz,14,.9);P.blood=min(.75,P.blood+.12);if(P.mode==='mur')lache(P);else if(P.mode==='sol'){P.stop();P.play(rnd()<.5?'hitA':'hitB',1.15);P.kx+=dx*3.4;P.kz+=dz*3.4}G.stop=.07;G.shake=max(G.shake,.45);vib(45);G.combo=0;blesse(P,D)}
// avancée des gestes : anticipation lisible, puis frappe
function avance(e,dt){const c=e.clip;if(!c)return;if(c.jet&&e.hi<1&&e.ct+dt*e.rate>=c.hit[0]){e.hi=1;jette(e)}const h=c.hit.length?c.hit[0]:0;let r=e.rate;if(e.tele>0&&e.ct<h){const l=h-.10;r=e.ct<l?l/max(.12,e.tele-.10):1}const t0=e.ct;e.ct+=dt*r;
  while(e.hi<c.hit.length&&e.ct>=c.hit[e.hi]){const i=e.hi++;if(e===G.P){if(!G.duo&&!e.dead&&c.name!=='as2'&&c.name!=='as3'&&c.name!=='allume')touche(e,c,i);else if(G.duo&&c.hit.length>1&&i===0){const v=G.duo.v;if(c===CLIPS.mo3){impact('b',2,0,v.x,v.z,1);son('souffle',.7,v)}else{impact('p',1,0,v.x,v.z,1);saigne(v.x,v.y+1.15,v.z,sin(e.yaw),cos(e.yaw),16,1)}G.stop=.07;v.blood=min(.42,v.blood+.12)}}else if(!e.dead)coupEnnemi(e,c)}
  void t0;if(e.ct>=c.d&&!c.loop){e.stop(c.full?.16:.12);e.tele=0;if(e.camp===1){e.tok=false}}}
