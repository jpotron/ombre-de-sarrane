// ============================================================
// JOUEUR ET CAMÉRA
// ============================================================
const IN={mx:0,my:0,pare:false,pareT:0,atk:false,atkT:0,cdx:0,cdy:0,camT:0,keys:{},buf:null,bufT:0};
function manche(){let x=IN.mx,y=IN.my;const k=IN.keys;if(k.KeyW||k.KeyZ||k.ArrowUp)y=1;if(k.KeyS||k.ArrowDown)y=-1;if(k.KeyA||k.KeyQ||k.ArrowLeft)x=-1;if(k.KeyD||k.ArrowRight)x=1;const l=hypot(x,y),m=min(1,l);if(l>1){x/=l;y/=l}if(k.CapsLock||k.AltLeft){x*=.35;y*=.35}
  const c=cos(G.cy),s=sin(G.cy);return{x:-x*c+y*s,z:x*s+y*c,m:min(1,hypot(x,y)),lx:x,ly:y}}
function presse(a){IN.buf=a;IN.bufT=.26;if(a==='pare')G.P.parT=G.rt}
function agit(a){const P=G.P,S=manche();if(P.dead||P.figé&&!P.clip)return true;
  if(a==='atk')return attaque(false);if(a==='lourd')return attaque(true);
  if(a==='pied')return coupPied();if(a==='dague')return lanceDague();if(a==='fumee')return fumigene();if(a==='grap')return lanceGrappin();
  if(P.mode==='foin'){if(P.foinT>.3)sortFoin(P,S.m>.25?atan2(S.x,S.z):G.cy+1.7);return true}
  if(a==='saut'){if(P.mode==='mur'){sautMur(P);return true}if(P.mode==='sol'&&G.foinC&&!(P.clip&&P.clip.full)){const f=foinVise(P,sin(G.cy),cos(G.cy),1.5);if(f){ange(P,f);return true}}if(P.mode!=='sol'||P.clip&&P.clip.full&&!P.clip.roll)return false;const d=S.m>.25?[S.x,S.z]:[sin(P.yaw),cos(P.yaw)];P.gw=0;
    const w=sonde(P.x,P.y+1.3,P.z,d[0],d[1],1.5);if(w&&!w.S.poteau&&w.top-P.y>1.3&&-(w.nx*d[0]+w.nz*d[1])>.5&&depuisSol(P,w.nx,w.nz,true))return true;const au=auventPres(P,d);if(au){versPrise(P,au.q,au.a,.42);son('elan',.5,P);return true}bond(P,d[0],d[1],true);P.sorti=P.combat&&P.sorti;return true}
  if(a==='esq'){if(P.mode==='mur'){if(!P.m.tr)lache(P);return true}if(P.mode!=='sol')return false;if(!(P.clip&&P.clip.full)){const f=foinPres(P);if(f&&!(P.combat&&P.lock&&D2(P,P.lock)<3)){plongeFoin(P,f);return true}}if(P.auBord>2.4&&!P.combat||!P.combat&&P.auB2>0){if(descend(P))return true}
    if(P.clip&&P.clip.full&&P.ct<P.clip.d*.6)return false;const d=S.m>.25?atan2(S.x,S.z):P.combat?P.yaw+PI:P.yaw;P.gw=0;if(P.combat&&S.m<=.25||P.combat&&G.rt-(P.esqT||-9)>.9&&S.m<.8){P.play('pas',1.1);P.dash=[sin(d)*7.5,cos(d)*7.5,.20]}else{P.yaw=d;P.play('roule',1.08);P.dash=[sin(d)*6.6,cos(d)*6.6,.40]}P.esqT=G.rt;P.inv=.40;son('elan',.5,P);son('pas',.8,P);poussiere(P.x,P.y,P.z,3,.7);return true}
  return true}
// bord d'auvent ou de toile à portée de saut, au-dessus de la tête
function auventPres(P,d){let b=null,bs=1e9;for(const q of prises(P.x,P.z)){if(q.t!=='auvent')continue;const h=q.y-P.y;if(h<1.5||h>3.3)continue;const a0=(P.x-q.x)*-q.nz+(P.z-q.z)*q.nx,a=clamp(a0,-q.w+.2,q.w-.2),p=lieuP(q,a),dx=p[0]-P.x,dz=p[2]-P.z,l=hypot(dx,dz);if(l>2.1||l>.7&&(dx*d[0]+dz*d[1])/l<.2)continue;if(bouche(p[0],max(p[1],P.y),p[2],.08,.4,1.6))continue;if(l<bs){bs=l;b={q:{...q,ymin:P.y+.05},a}}}return b}
function joueur(dt,reel){const P=G.P,S=manche();P.ts=1;if(P.dead){P.deadT+=reel;return}P.inv=max(0,P.inv-dt);if(P.hpT>0)P.hpT-=dt;P.reg=(P.reg||0)+dt;if(P.reg>5&&P.hp<100)P.hp=min(100,P.hp+dt*G.diff.regen[P.combat?1:0]);reprendDagues(P);P.blood=max(0,P.blood-dt*.004);P.bw=max(0,P.bw-dt*.02);
  G.chaine=max(0,G.chaine-dt);if(G.rip>0)G.rip-=dt;if(IN.bufT>0)IN.bufT-=reel;
  if(IN.atk&&IN.atkT&&performance.now()-IN.atkT>270){IN.atkT=0;presse('lourd')}
  // combat proche ?
  let n=0,pr=null,pd=99,sou=0;for(const v of G.L)if(v.camp===1&&!v.dead){const d=D3(v,P);if(v.et==='chasse'&&d<11){n++;if(abs(v.y-P.y)<1.7&&d<pd){pd=d;pr=v}}if((v.et==='veille'||v.et==='doute')&&d<11&&abs(v.y-P.y)<3)sou=1}
  G.nb=n;P.lock=pr;P.combat=n>0&&pr!==null&&P.mode!=='foin';if(P.filT)P.filT(dt);if(P.combat)P.cT=G.time;const recent=G.time-(P.cT??-99)<2.4;
  if(P.combat&&pd<6&&!P.sorti&&P.mode==='sol'&&S.m<.9){P.sorti=true;son('ting',.35,P)}if(!recent&&P.sorti&&!P.clip&&!G.duo&&P.mode==='sol'&&G.time-(P.cT??-99)>3.2)P.sorti=false;if(P.mode==='mur')P.sorti=false;
  if(G.duo){avance(P,dt);duoTick(dt);return}
  if(IN.bufT>0&&IN.buf&&IN.buf!=='pare'){if(agit(IN.buf)){IN.buf=null;IN.bufT=0}}
  if(G.duo){avance(P,dt);return}
  // déplacement voulu
  P.ix=P.iz=0;P.iv=0;const vv=S.m<.12?0:S.m<.62?1.0+2.2*S.m/.62:S.m<.93?5.0:6.9;if(vv){const l=hypot(S.x,S.z);P.ix=S.x/l;P.iz=S.z/l;P.iv=vv}
  if(P.mode==='foin'){P.gw=0;P.sorti=false;avance(P,dt);physique(P,dt);return}
  P.veutP=(IN.pare||IN.keys.KeyF||G.rt-P.parT<.32)&&P.mode==='sol'&&(!P.clip||P.clip.par||P.clip.blk);if(P.veutP){P.sorti=true;P.iv=min(P.iv,1.8)}P.gw=damp(P.gw,P.veutP?1:0,P.veutP?22:9,dt);
  const lock=P.combat&&pr&&pd<5.2&&P.sorti&&P.iv<5.5;if(P.sorti&&P.combat&&P.iv>3.4&&P.iv<6)P.iv=3.6;
  P.tapi=!P.combat&&sou&&P.iv>0&&P.iv<3.3&&P.mode==='sol';
  if(P.dash){P.dash[2]-=dt;P.ix=P.iz=0;P.iv=0;const k=P.dash[2]>0?1:0;P.kx=P.dash[0]*k;P.kz=P.dash[1]*k;if(P.dash[2]<=0)P.dash=null;
    if(P.dash){const x=P.x+P.kx*dt*3,z=P.z+P.kz*dt*3;if(P.y-haut(x,z,P.y+.5,.12)>.9){P.dash=null;P.kx=P.kz=0}}}
  if(P.mode==='sol'){P.turn=0;if(!P.clip||P.clip.roll||P.clip.par||P.clip.blk||P.clip===CLIPS.sol){if(lock){const a=ANG(P,pr);P.turn=clamp(wrap(a-P.yaw)*6,-7,7);P.yaw=dampA(P.yaw,a,11,dt)}else if(P.iv>.1){const gl_=P.frot>0&&hypot(P.vx,P.vz)>1.6,a=gl_?atan2(P.vx,P.vz):atan2(P.ix,P.iz),d=wrap(a-P.yaw);P.turn=clamp(d*7,-8,8);P.yaw=dampA(P.yaw,a,P.iv>5?8.5:11,dt)}}
    P.base=P.colle>0&&P.lspd<1.2&&!P.sorti?BASES.paume:P.sorti?BASES.lame:P.tapi?BASES.tapi:P.lspd>2.6?BASES.rapide:BASES.calme;P.bk=12;P.look=damp(P.look,P.iv>.1||lock?0:clamp(wrap(G.cy-P.yaw),-1,1)*.7,4,dt)}
  else if(P.mode==='air'){const s=P.saut;P.look=0;P.base=s&&s.mur?BASES.airL:P.plonge?BASES.airL:P.vy>-1.5?BASES.airM:BASES.airD;P.bk=11}
  // pas
  const ph=floor(P.phase*2);if(P.mode==='sol'&&P.lspd>1&&ph!==P.ph){P.ph=ph;son(P.equi?'main':'pas',clamp(.25+P.lspd*.11),P);if(P.lspd>5){poussiere(P.x,P.y,P.z,1,.5);if(P.surf&&P.surf.m&&P.surf.rh&&rnd()<.35)tuiles(P.x,P.y,P.z,2);bruitPas(P)}}
  const av=P.auBord;avance(P,dt);physique(P,dt);if(P.auBord>2.2){P.auB2=.35}else P.auB2=max(0,(P.auB2||0)-dt);void av}
function bruitPas(P){for(const v of G.L)if(v.camp===1&&!v.dead&&v.et==='veille'&&D3(v,P)<4.2&&rnd()<.5){v.vu=max(v.vu,.36);v.doute=[P.x,P.y,P.z];v.dT=1.8}}
// ---- caméra ----
function camInit(){const P=G.P,c=G.cam;G.cq=undefined;c.tx=P.x;c.ty=P.y+1.5;c.tz=P.z;G.pv=[P.x,P.y+1.5,P.z];G.cd=4;G.kick.fill(0);G.cm=null;G.shake=0;camera(.016);camera(.5)}
function camera(dt){const P=G.P,c=G.cam;if(!P)return;const por=innerHeight>innerWidth,S=manche();
  if(IN.cdx||IN.cdy){G.cy=wrap(G.cy+IN.cdx);G.cp=clamp(G.cp+IN.cdy,-.75,1.25);IN.cdx=IN.cdy=0;G.camT=1.3}else G.camT=max(0,(G.camT||0)-dt);
  const jeu=G.state==='jeu';if(jeu&&G.camT<=0&&!P.dead){if(P.mode==='sol'&&S.m>.3||P.mode==='air'&&P.saut){const dy=wrap(P.yaw-G.cy);G.cy=wrap(G.cy+clamp(dy,-1.1,1.1)*dt*(abs(S.lx)>.2||P.saut?1.25:.5));G.cp=damp(G.cp,P.combat?.24:P.y-sol0(P.x,P.z)>4?.25:.16,1.1,dt)}else if(P.mode==='mur'){G.cy=dampA(G.cy,P.yaw,1.2,dt);G.cp=damp(G.cp,-.12,1.2,dt)}}
  const v=hypot(P.vx,P.vz),fil=P.mode==='act'&&P.act&&P.act.fil,fo=P.mode==='foin';if(G.ange){G.ange.t+=dt;if(G.ange.t>G.ange.T||P.mode!=='air')G.ange=null}const an=G.ange;let d=fo?5.2:an?5.6:fil?5.0:P.mode==='mur'?4.1:P.combat?3.95+min(.9,(G.nb||1)*.2):3.3+clamp((v-3)/4)*.6,h=P.mode==='mur'?1.35:1.50,cote=P.mode==='mur'||P.combat?.20:.42,fov=(por?1.22:1.02)+clamp((v-4)/4)*.10+(P.mode==='air'?.06:0);if(por){d*=1.18;cote*=.5}if(fo){h=1.9;cote=0}if(an){h=.95;cote=0;if(G.camT<=0){G.cp=damp(G.cp,.62,3.2,dt);G.cy=dampA(G.cy,P.yaw,3,dt)}}else if(fil&&G.camT<=0){G.cy=dampA(G.cy,P.yaw,1.8,dt);G.cp=damp(G.cp,-.05,1.5,dt)}
  G.cd=damp(G.cd,d,4,dt);G.cv=damp(G.cv||1,fov,4,dt);const pv=G.pv||(G.pv=[P.x,P.y+h,P.z]);const ax=P.rag?P.x:P.x,ay=(P.rag?P.y+.5:P.y+h)+P.h*.5;pv[0]=damp(pv[0],ax,18,dt);pv[1]=damp(pv[1],ay,P.mode==='mur'||P.mode==='air'?11:9,dt);pv[2]=damp(pv[2],P.z,18,dt);
  if(P.combat&&!G.duo){let mx=0,mz=0,n=0;for(const e of G.L)if(e.camp===1&&!e.dead&&e.et==='chasse'&&D2(e,P)<7){mx+=e.x-P.x;mz+=e.z-P.z;n++}G.cm=G.cm||[0,0];G.cm[0]=damp(G.cm[0],n?mx/n*.22:0,3,dt);G.cm[1]=damp(G.cm[1],n?mz/n*.22:0,3,dt)}else if(G.cm){G.cm[0]=damp(G.cm[0],0,3,dt);G.cm[1]=damp(G.cm[1],0,3,dt)}
  const m=G.cm||[0,0];let y=G.cy,p=G.cp,D=G.cd,F=G.cv,ty=pv[1],pk=0;const pl=G.plan;if(pl){pl.t+=dt;pk=smooth(0,.22,pl.t)*(1-smooth(pl.T-.35,pl.T,pl.t));if(pl.t>=pl.T)G.plan=null}
  if(G.state==='menu'){const t=G.time;y=wrap(P.yaw+2.93+sin(t*.09)*.20);p=-.05+sin(t*.06)*.03;D=por?2.75:2.55;F=por?.92:.66;ty=P.y+(por?1.30:1.25);cote=por?0:-.80}
  if(G.state==='gagne'){G.cy=wrap(G.cy+dt*.14)}
  if(pk>0){y=G.cy+wrap(pl.y-G.cy)*pk;p=lerp(p,.05,pk);D=lerp(D,pl.d,pk);F=lerp(F,.88,pk);ty=lerp(ty,P.y+pl.h,pk);cote*=1-pk}
  const cp=cos(p),fx=sin(y)*cp,fy=-sin(p),fz=cos(y)*cp,rx=-cos(y),rz=sin(y);let ox=pv[0]+m[0]*(1-pk),oy=ty,oz=pv[2]+m[1]*(1-pk);
  // l'épaule, puis le recul, sans traverser les murs
  const s0=rayon(ox,oy,oz,ox+rx*(cote+.25*sign(cote)),oy,oz+rz*(cote+.25*sign(cote)),.12,.05);const co=cote*clamp(s0*1.4-.4+ (s0>=1?.4:0),0,1);ox+=rx*co;oz+=rz*co;
  let f=1;VOILE=true;for(const[u,w]of[[0,0],[.16,.1],[-.16,.1]]){f=min(f,rayon(ox,oy,oz,ox-fx*D+rx*u*D*.4,oy-fy*D+w,oz-fz*D+rz*u*D*.4,.16,.16))}VOILE=false;const L=max(.55,D*f-.10);G.cl=G.cl===undefined||L<G.cl?damp(G.cl??L,L,30,dt):damp(G.cl,L,3.2,dt);if(G.cl>L+.25)G.cl=L+.25;const l=G.cl;
  const k=G.kick;for(let i=0;i<3;i++){k[i+3]+=(-k[i]*160-k[i+3]*16)*dt;k[i]+=k[i+3]*dt}G.shake=max(0,G.shake-dt*1.9);const q=G.shake*G.shake,t=G.rt*31,sx=(sin(t*1.1)+sin(t*2.3))*q*.10,sy=(sin(t*1.7+1)+sin(t*2.9))*q*.09;
  c.x=ox-fx*(l+k[2]*.3)+rx*sx;c.y=oy-fy*l+sy;c.z=oz-fz*(l+k[2]*.3)+rz*sx;const g=sol0(c.x,c.z)+.25;if(c.y<g&&c.z>-50)c.y=g;c.tx=c.x+fx*4+rx*(k[0]*3+sx*.6);c.ty=c.y+fy*4+k[1]*3+sy*.6;c.tz=c.z+fz*4+rz*(k[0]*3+sx*.6);if(por&&G.state==='menu')c.ty-=1.02;/* portrait : on baisse le regard, le héros reste au-dessus du titre */c.fov=F;c.roll=damp(c.roll||0,P.mode==='sol'?clamp(-P.turn*.004*clamp(v/6),-.03,.03):0,5,dt)+sx*.05;
  P.cache=l<.95||P.mode==='foin';CAMP.x=c.x;CAMP.y=c.y;CAMP.z=c.z;CAMP.yaw=y}
