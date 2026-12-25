// ============================================================
// PERSONNAGES : état, animation, envoi au rendu
// ============================================================
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=v=>{const l=hypot(...v)||1;return[v[0]/l,v[1]/l,v[2]/l]};
const D2=(a,b)=>hypot(a.x-b.x,a.z-b.z),D3=(a,b)=>hypot(a.x-b.x,a.y-b.y,a.z-b.z),ANG=(a,b)=>atan2(b.x-a.x,b.z-a.z);
let UID=0;const _T=new Float32Array(NP),_C=new Float32Array(NP),FEET=[26,27,28,29,30,31,32,33],GP=pose(BASES.lame,PARADE),GQ=pose(BASES.sword,PIQ);
class Etre{
  constructor(arch,row){this.id=++UID;this.arch=arch;this.row=row;this.K=mk();this.P=new Float32Array(NP);this.P0=new Float32Array(NP);this.bs=new Float32Array(REST_P);
    this.x=this.y=this.z=0;this.h=0;this.vx=this.vy=this.vz=0;this.kx=this.kz=0;this.yaw=0;this.vyaw=0;this.turn=0;this.scale=1;this.mode='sol';this.base=BASES.calme;this.bk=13;
    this.ix=0;this.iz=0;this.iv=0;this.clip=null;this.ct=0;this.rate=1;this.hi=0;this.bT=1;this.bD=.1;this.phase=rnd();this.lspd=0;this.lvx=0;this.lvz=0;this.gw=0;this.fl=[0,0,0,0,0,0];this.cp=[.1,0,.1,0,0,0,0,0];this.spin=0;this.rag=null;
    this.ov={w:0,rh:[0,1,0],lh:[0,1,0],rf:[0,0,0],lf:[0,0,0]};this.li=null;this.act=null;this.saut=null;this.m=null;this.bordT=0;this.pousseT=0;this.yMax=0;this.equi=0;
    this.arme=null;this.deux=false;this.sorti=false;this.tint=[.2,.3,.4];this.seed=rnd();this.blood=0;this.bw=0;this.flash=0;this.hasCape=!!(ARCH[arch].cape||ARCH[arch].pans);this.hp=this.max=60;this.dead=false;this.t=rnd(9);this.look=0;this.tilt=0;this.vis=true;this.camp=0}
  fade(d){this.P0.set(this.P);this.bT=0;this.bD=d}
  play(n,rate=1){const c=CLIPS[n];this.clip=c;this.ct=0;this.rate=rate;this.hi=0;this.tele=0;this.spin=0;this.fade(c.bt||.09);return c}
  stop(d=.16){if(this.clip){this.clip=null;this.fade(d)}this.spin=0}
  flinch(p,y,r){this.fl[3]+=p;this.fl[4]+=y;this.fl[5]+=r}
  animate(dt){const K=this.K,T=_T;this.t+=dt;
    if(this.rag){const g=this.rag;if(g.still<.8)g.step(min(dt,.034));this.x=g.x;this.y=g.y;this.z=g.z;this.vyaw=0;g.out(K,this.x,this.y,this.z);writeBones(K,this.row,null);return}
    const b=this.base,bk=1-exp(-this.bk*dt);for(let i=0;i<NP;i++)this.bs[i]+=(b[i]-this.bs[i])*bk;T.set(this.bs);
    const br=sin(this.t*2.1+this.seed*9);T[6]+=.020*br;T[21]+=.006*br;T[12]+=.006*br;T[1]+=.004*br;
    const c=cos(this.yaw),s=sin(this.yaw),lx=this.vx*c-this.vz*s,lz=this.vx*s+this.vz*c,sol=this.mode==='sol';this.lvx=damp(this.lvx,sol?lx:0,14,dt);this.lvz=damp(this.lvz,sol?lz:0,14,dt);this.lspd=hypot(this.lvx,this.lvz);
    const wk=sol?smooth(.15,1.0,this.lspd):0,tq=sol&&abs(this.turn)>2&&this.lspd<.6?min(1,abs(this.turn)/5)*.6:0;
    this.phase=(this.phase+dt/lerp(1.02,.56,clamp((this.lspd-.8)/5.4))*(wk>.01?1:tq?1.2:0))%1;
    if(wk>.01){locomotion(T,this,wk);const run=smooth(2.4,5.5,this.lspd),q=sin(this.phase*TAU);if(!this.sorti&&run>0){T[13]-=.17*q*run;T[12]+=.05*abs(q)*run;T[22]+=.17*q*run;T[21]+=.05*abs(q)*run;T[7]-=.10*q*run}T[3]+=.05*run;T[5]-=clamp(this.turn*.035,-.22,.22)*run}
    else if(tq){const a=this.phase*TAU;T[27]+=max(0,sin(a))*.10*tq;T[30]+=max(0,-sin(a))*.10*tq}
    this.eqv=damp(this.eqv||0,this.equi&&sol?1:0,8,dt);if(this.eqv>.01){const k=this.eqv,o=sin(this.t*2.3)*.06;const S_=(i,v)=>T[i]=lerp(T[i],v,k);S_(11,-.52);S_(12,.16+o);S_(13,.04);S_(20,.52);S_(21,.16-o);S_(22,.04);T[26]=lerp(T[26],T[26]*.1,k);T[29]=lerp(T[29],T[29]*.1,k);T[5]+=o*.5*k;T[8]-=o*k}
    const g=this.gw;if(g>.01){const G_=this.deux?GP:GQ;for(const i of[1,3,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25])T[i]=lerp(T[i],G_[i]+(i===21?.012*br:0),g)}
    let roll=0;
    if(this.clip){const C=_C,cl=this.clip;let t=this.ct;if(cl.loop)t%=cl.d;sample(C,cl,t);if(!cl.full){const w=(cl.lunge?smooth(cl.d*.62,cl.d,this.ct):1)*wk;for(const i of FEET)C[i]=lerp(C[i],T[i],w);C[1]=lerp(C[1],min(C[1],T[1]),w)}T.set(C);
      if(cl.roll){const u=clamp((this.ct-cl.roll[0])/(cl.roll[1]-cl.roll[0]));roll=(u*u*(3-2*u)*.4+u*.6)*TAU;if(this.ct>=cl.roll[1])roll=0}
      if(cl.spin){const u=clamp((this.ct-cl.spin[0])/(cl.spin[1]-cl.spin[0]));this.spin=u*u*(3-2*u)*cl.spin[2];if(u>=1)this.spin=0}}
    if(this.bT<this.bD){this.bT+=dt;const u=clamp(this.bT/this.bD),k=u*u*(3-2*u);for(let i=0;i<NP;i++)this.P[i]=lerp(this.P0[i],T[i],k)}else this.P.set(T);
    const f=this.fl;for(let i=0;i<3;i++){f[i+3]+=(-f[i]*190-f[i+3]*15)*dt;f[i]+=f[i+3]*dt}
    const P=T;P.set(this.P);P[6]+=f[0];P[7]+=f[1];P[8]+=f[2];P[3]+=f[0]*.35;P[5]+=f[2]*.4;P[9]+=f[0]*.7;P[10]+=f[1]*.8;
    if(roll){P[3]+=roll;P[1]+=.15-.17*cos(roll);P[2]-=.17*sin(roll)}if(this.look)P[10]=clamp(P[10]+this.look*(1-P[34]),-1.1,1.1);
    let gl_=0,gr=0;if(sol&&P[34]<.1&&this.h<.02&&this.vis){const q=i=>{const fx=P[i],fz=P[i+2],y=haut(this.x+fx*c+fz*s,this.z+fz*c-fx*s,this.y+.42,.02);return clamp(y-this.y,-.34,.42)};gr=q(26);gl_=q(29);const d=min(gr,gl_);if(d<-.02)P[1]+=max(d,-.28)*.8}
    this.vyaw=this.yaw+this.spin;const o=this.ov;
    if(this.li&&(this.mode==='mur'||this.mode==='act'&&this.act&&this.act.tient)){o.w=damp(o.w,1,18,dt);const cy=cos(this.vyaw),sy=sin(this.vyaw),q=(a,d)=>{const X=a[0]-this.x,Z=a[2]-this.z;d[0]=X*cy-Z*sy;d[1]=a[1]-this.y-this.h;d[2]=X*sy+Z*cy};q(this.li.rh.p,o.rh);q(this.li.lh.p,o.lh);q(this.li.rf.p,o.rf);q(this.li.lf.p,o.lf);const m=(o.rh[0]+o.lh[0])*.25;P[0]+=m*.5;P[5]-=clamp((o.rh[1]-o.lh[1])*.22,-.15,.15);P[8]+=clamp((o.rh[1]-o.lh[1])*.35,-.22,.22);if(this.act)o.w=min(o.w,this.act.tient)}else o.w=damp(o.w,0,16,dt);
    solve(P,K,this.arme==='espadon'&&this.sorti&&(!this.clip||this.clip.name.startsWith('da'))?-.24:0,gl_,gr,o.w>.01?o:null);
    let cape=null;if(this.hasCape){const q=this.cp,pit=P[3]+P[6],v=this.mode==='air'?hypot(this.vx,this.vz)*.8:this.lvz,sw=this.spin?1.2:0,up=this.mode==='air'?clamp(-this.vy*.10,-.2,.9):0,W=R.preset?R.preset.wind[2]*.05:0;
      const tg=[clamp(.05+v*.125+sw*.6+up+W,-.05,1.45),clamp(this.lvx*.07+this.turn*.045,-.6,.6)+sw*.4,clamp(.06+v*.17+sw*.8+up*1.3+W*1.5,-.1,1.8),clamp(this.lvx*.10+this.turn*.07,-.8,.8)+sw*.5],fl_=sin(this.t*7+this.seed*8)*(.03+.022*(this.lspd+(this.mode==='air'?5:0)));tg[2]+=fl_;tg[3]+=fl_*.9+W*sin(this.t*2.3);
      if(this.mode==='mur'){tg[0]=.10;tg[2]=.16}for(let i=0;i<4;i++){const K_=i<2?85:52,D_=i<2?11:7;q[i+4]+=((tg[i]-q[i])*K_-q[i+4]*D_)*dt;q[i]+=q[i+4]*dt}const lo=pit*.95+.02;if(q[0]<lo)q[0]=lo;if(q[2]<min(q[0],lo*.6))q[2]=min(q[0],lo*.6);if(P[34]<.3)cape=q}
    writeBones(K,this.row,cape)}
  pt(x,y,z,o=[0,0,0]){const c=cos(this.vyaw),s=sin(this.vyaw),k=this.scale;o[0]=(x*c+z*s)*k+this.x;o[1]=y*k+this.y+this.h;o[2]=(z*c-x*s)*k+this.z;return o}
  dir(x,y,z){const c=cos(this.vyaw),s=sin(this.vyaw);return[x*c+z*s,y,z*c-x*s]}
  joint(i){const J=this.K.J;return this.pt(J[i*3],J[i*3+1],J[i*3+2])}
  startRag(vx,vy,vz,hit){const g=this.ragS||(this.ragS=new Ragdoll());g.start(this.K.J,this.x,this.y+this.h,this.z,this.vyaw,this.scale,vx,vy,vz,hit);this.rag=g;this.h=0;this.clip=null;this.spin=0;this.gw=0;this.mode='corps'}
}
function pushRigid(kind,p,Y,Z,s,blood=0,flash=0,seed=.5){const I=R.rigid[kind],o=I.push();if(o<0)return;const d=I.d;let zx=Z[0],zy=Z[1],zz=Z[2];const k=zx*Y[0]+zy*Y[1]+zz*Y[2];zx-=Y[0]*k;zy-=Y[1]*k;zz-=Y[2]*k;const l=hypot(zx,zy,zz)||1;zx/=l;zy/=l;zz/=l;const xx=Y[1]*zz-Y[2]*zy,xy=Y[2]*zx-Y[0]*zz,xz=Y[0]*zy-Y[1]*zx;
  d[o]=xx*s;d[o+1]=Y[0]*s;d[o+2]=zx*s;d[o+3]=p[0];d[o+4]=xy*s;d[o+5]=Y[1]*s;d[o+6]=zy*s;d[o+7]=p[1];d[o+8]=xz*s;d[o+9]=Y[2]*s;d[o+10]=zz*s;d[o+11]=p[2];d[o+12]=1;d[o+13]=1;d[o+14]=1;d[o+15]=blood;d[o+16]=flash;d[o+17]=seed;d[o+18]=0;d[o+19]=0}
let L0N=0;
function dessine(e,cam){const d=hypot(e.x-cam.x,e.y-cam.y,e.z-cam.z),Q=R.Q;let l=d<Q.lod[0]?0:d<Q.lod[1]?1:2;if(e===G.P)l=0;else if(l===0&&L0N>=Q.l0)l=1;else if(l===0)L0N++;
  const w=I=>{const o=I.push();if(o<0)return;const a=I.d;a[o]=e.x;a[o+1]=e.y+e.h;a[o+2]=e.z;a[o+3]=e.vyaw;a[o+4]=e.row;a[o+5]=e.scale;a[o+6]=e.blood*BL.k;a[o+7]=clamp(e.flash,0,3)+(e.camp===1&&!e.dead?10:0);a[o+8]=e.tint[0];a[o+9]=e.tint[1];a[o+10]=e.tint[2];a[o+11]=e.seed};
  if(!e.cache)w(R.chars[e.arch][l]);if(d<30)w(R.shad[e.arch]);if(e.cache&&e!==G.P)return;const K=e.K,J=K.J,s=e.scale,H=K.H;
  const hp=(x,y,z)=>e.pt(J[0]+H[0]*x+H[1]*y+H[2]*z,J[1]+H[3]*x+H[4]*y+H[5]*z,J[2]+H[6]*x+H[7]*y+H[8]*z),hv=(x,y,z)=>e.dir(H[0]*x+H[1]*y+H[2]*z,H[3]*x+H[4]*y+H[5]*z,H[6]*x+H[7]*y+H[8]*z);
  if(e.arme==='sabre'){const p=hp(.185,.02,.10),Y=unit(hv(.14,-.76,-.58)),Z=hv(0,-.7,.6);pushRigid('fourreau',p,Y,Z,s);if(!e.sorti)pushRigid('sabre',p,Y,Z,s,0,0,e.seed);if(!e.sorti)pushRigid('dague',hp(-.10,.05,-.155),unit(hv(.95,-.25,-.1)),hv(0,0,-1),s,0,0,e.seed)}
  if(e.arme&&(e.sorti||e.arme==='pique')&&!e.lache){const p=e.joint(10),Y=e.dir(K.w[0],K.w[1],K.w[2]),Z=e.dir(K.e[0],K.e[1],K.e[2]);pushRigid(e.arme,p,Y,Z,s,e.bw,e.eclat||0,e.seed);e.wpos=p;e.wdir=Y;if(e.deux){const q=e.joint(7),Y2=e.dir(K.n[0],K.n[1],K.n[2]);pushRigid('dague',q,Y2,e.dir(K.C[2],K.C[5]-.3,K.C[8]),s,e.bw,0,e.seed);e.wpo2=q;e.wdi2=Y2}}
  else if(e.arme==='epee'||e.arme==='espadon'){pushRigid(e.arme,hp(e.arme==='epee'?.19:.10,e.arme==='epee'?.03:.55,e.arme==='epee'?.08:-.24),unit(e.arme==='epee'?hv(.12,-.70,-.66):hv(-.45,-.88,-.05)),hv(0,-.6,.7),s,0,0,e.seed);e.wpos=null}else e.wpos=null}
