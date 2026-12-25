// ============================================================
// 11. SON : coups, pas et chocs viennent d'enregistrements réels (donnees/sons.bin) ; le reste est synthétisé au chargement
// ============================================================
const SR=22050,SND={};let AC=null;
const A={on:true,vol:.8,slow:0,last:{},li:{},voices:0};
// sons.bin : « SONS », taille, index JSON, puis prises en ADPCM 4 bits. S'il manque, tout est synthétisé.
function lireSons(b){const d=new DataView(b);if(d.getUint32(0)!==0x534F4E53)return;const h=d.getUint32(4,true),I=JSON.parse(new TextDecoder().decode(new Uint8Array(b,8,h))),D=new Uint8Array(b,8+h),P=I.pas,K=P.length-1,X=[-1,-1,-1,-1,2,4,6,8];
  for(const n in I.sons)SND[n]=Object.assign(I.sons[n].map(([o,l])=>{const f=new Float32Array(l);let v=0,k=0;for(let i=0;i<l;i++){const c=D[o+(i>>1)]>>(4*(i&1))&15,q=c&7,s=P[k],e=(s*q>>2)+(s>>3);v=max(-32768,min(32767,c&8?v-e:v+e));k=max(0,min(K,k+X[q]));f[i]=v/32768}f.sr=I.sr;return f}),{reel:1})}
function* synthAll(){
  const RN=RNG(42),nz=()=>RN()*2-1;
  const mkb=(d,f)=>{const n=d*SR|0,b=new Float32Array(n);f(b,n);let m=0;for(let i=0;i<n;i++)m=max(m,abs(b[i]));if(m>0)for(let i=0;i<n;i++)b[i]*=.92/m;const e=min(300,n>>2);for(let i=0;i<e;i++)b[n-1-i]*=i/e;return b};
  const bp=(f,q)=>{let a=0,b=0;const g=()=>{};void g;return(x,fr=f)=>{const w=2*sin(PI*min(fr,SR*.23)/SR);const h=x-a-b/q;b+=w*h;a+=w*b;return b}},lp=f=>{let a=0;return(x,fr=f)=>{a+=(1-exp(-TAU*fr/SR))*(x-a);return a}};
  const many=(name,n,fn)=>{if(SND[name]&&SND[name].reel)return;SND[name]=[];for(let i=0;i<n;i++)SND[name].push(fn(i,n))};
  // outils à 44,1 kHz : bruit filtré et résonances très amorties, aucun balayage de note
  const HR=44100,H=(d,f)=>{const n=d*HR|0,b=new Float32Array(n);f(b,n);let m=0;for(let j=0;j<n;j++)m=max(m,abs(b[j]));const e=n>>2;for(let j=0;j<n;j++)b[j]*=.92/(m||1)*(j>n-e?(n-j)/e:1);b.sr=HR;return b},
   hbp=()=>{let a=0,b=0;return(x,f,q)=>{const w=2*sin(PI*min(f,7000)/HR),h=x-a-b/q;b+=w*h;a+=w*b;return b}},hlp=()=>{let a=0;return(x,f)=>a+=(1-exp(-TAU*f/HR))*(x-a)},
   mode=(b,t,f,d,a)=>{const o=t*HR|0,r=exp(-d/HR),w=TAU*f/HR,c=2*cos(w)*r,q=r*r,n=min(b.length-o,7*HR/d|0);let y=0,z=-a*sin(w)/r;for(let j=0;j<n;j++){const s=c*y-q*z;z=y;y=s;b[o+j]+=s}};
  // paquet de résonances excitées par un même bruit : la matière (bois, cuir, os) vient des fréquences et des amortissements
  const mat=(L)=>{const F=L.map(q=>[hbp(),q[0],q[1],q[2],q[3]]);return(x,t)=>{let s=0;for(const f of F)s+=f[0](x*exp(-t*f[4]),f[1],f[2])*f[3];return s}};
  // acier contre acier
  many('clang',6,i=>H(.62,(b,n)=>{const N=30,k=.8+RN()*.5,q=hbp(),w=hbp();for(let m=0;m<N;m++){const f=(900+8200*pow(RN(),1.35))*k,d=5+f/9000*22+RN()*11,a=(.25+RN()*.75)*(f<1600?.35:1);mode(b,RN()*.0015,min(f,11000),d,a*.16);if(m<9)mode(b,.001,min(f*(1+.002+RN()*.004),11000),d,a*.13)}
    const o=.012+RN()*.03;for(let j=0;j<n;j++){const t=j/HR,x=nz();b[j]+=x*exp(-t*420)*1.1+q(x,3400,1.1)*exp(-t*75)*1.3+(t>o?w(x,5200,1.6)*exp(-(t-o)*46)*.55:0)}}));yield;
  many('block',8,i=>H(.34,(b,n)=>{const k=.80+RN()*.42,B=mat([[118*k,2.2,2.6,20],[196*k,5,1.7,26],[335*k,6,1.5,30],[540*k,6,1.2,38],[860*k,5,.9,52],[1480*k,4,.55,75]]),l=hlp(),o=.006+RN()*.016,g=.3+RN()*.5;for(let j=0;j<n;j++){const t=j/HR,x=nz();b[j]=Math.tanh((B(x*exp(-t*18),t)+(t>o?g*l(x,2400)*exp(-(t-o)*95):0)+l(x,5200)*exp(-t*330)*1.4)*1.1)}if(RN()<.45)for(let m=0;m<7;m++)mode(b,.001,1500+RN()*3600,34+RN()*40,.05+RN()*.05)}));yield;
  many('ting',3,i=>H(.26,(b,n)=>{const q=hbp();for(let m=0;m<16;m++)mode(b,RN()*.012,2600+RN()*5200,22+RN()*30,.05+RN()*.07);for(let j=0;j<n;j++){const t=j/HR;b[j]=(b[j]+q(nz(),5200,1.4)*exp(-t*38)*.32)*min(1,t*260)}}));
  many('whoosh',3,i=>mkb(.36,(b,n)=>{const q=bp(700,1.6),l=lp(3200);for(let j=0;j<n;j++){const u=j/n,e=pow(sin(PI*pow(u,.75)),2);b[j]=l(q(nz(),380+1150*e+i*120))*e}}));
  many('step',4,i=>mkb(.16,(b,n)=>{const l=lp(520+i*90),q=bp(1700,1.3);for(let j=0;j<n;j++){const t=j/SR;b[j]=l(nz())*exp(-t*45)*2+q(nz())*exp(-t*60)*.35*(t>.02?1:.3)}}));yield;
  many('fall',3,i=>mkb(.55,(b,n)=>{const l=lp(260+i*40),q=bp(1900,1.2);for(let j=0;j<n;j++){const t=j/SR,h=t>.13?exp(-(t-.13)*16)*.6:0;b[j]=l(nz())*(exp(-t*17)+h)*3+sin(TAU*(55*t-25*t*t))*exp(-t*12)+q(nz())*(exp(-t*30)*.2+h*.25)}}));
  many('stick',3,i=>mkb(.4,(b,n)=>{const q=bp(240+i*30,9),l=lp(1500);for(let j=0;j<n;j++){const t=j/SR,x=nz()*exp(-t*140);b[j]=l(x)*1.6+q(x)*4+sin(TAU*(26+i*3)*t)*exp(-t*11)*sin(TAU*190*t)*.5}}));yield;
  // voix : impulsions glottiques dans des résonateurs de voyelles
  // un effort ou une douleur, c'est d'abord de l'air : le souffle passe devant, la corde vocale derrière, instable
  const voice=(d,pitch,fm,rough,env,air=.6)=>mkb(d,(b,n)=>{const F=fm.map(f=>bp(f[0],f[1]*.62)),l=lp(3600),sp=bp(1500,.7),tr=lp(38);let ph=0,jit=0;for(let j=0;j<n;j++){const u=j/n;if((j&127)===0)jit=jit*.55+nz()*rough*.7;const f=pitch(u)*(1+jit*.09+tr(nz())*2.2);ph+=f/SR;if(ph>1)ph-=1;const op=ph<.62?sin(PI*ph/.62):0,x=nz(),g=(ph<.62?op:-.9*(1-ph)*2.4)*(1-air)*(1+.4*jit)*(1-.35*u)+x*(.35+.65*op)*air*1.7;let s=sp(x)*air*.35;for(let k=0;k<F.length;k++)s+=F[k](g,fm[k][0]*(fm[k][3]?lerp(1,fm[k][3],u):1))*fm[k][2];b[j]=l(Math.tanh(s*1.7))*env(u)}});
  const V={a:[[720,5,1,.85],[1180,7,.75,.9],[2550,8,.35],[3400,8,.18]],o:[[470,5,1,.9],[840,7,.6],[2450,8,.22]],e:[[540,5,1],[1750,8,.6],[2550,8,.4]],u:[[330,5,1],[760,7,.35],[2300,8,.12]]};
  const at=(a,r)=>u=>min(1,u/a)*pow(1-u,r);
  many('grunt',5,i=>voice(.26+.03*i,u=>(118+i*9)*(1.18-.42*u),[V.a,V.o,V.e,V.o,V.a][i],.8,at(.05,1.5),.80));yield;
  many('shout',5,i=>voice(.75+.12*i,u=>(150+i*13)*(1+.34*sin(PI*min(u*1.5,1))-.25*u),[V.a,V.o,V.a,V.e,V.a][i],1.0,at(.08,.9),.46));yield;
  const cou=(v1,v2,k)=>V[v1].map((f,j)=>[f[0]*k,f[1],f[2],(V[v2][j]||f)[0]/f[0]]),vo='aoeu';
  many('mal',12,i=>{const k=.86+RN()*.26,h=92+RN()*88,m=i%4,d=[.17,.26,.36,.52][m]*(.85+RN()*.35),up=RN()*.5,dn=.35+RN()*.35;return voice(d,u=>h*(1+up*sin(PI*min(1,u*2.2))-dn*u*u),cou(vo[RN()*3|0],vo[RN()*4|0],k),.75+RN()*.7,u=>min(1,u/(.03+.05*RN()*0+.02*m))*pow(1-u,.8+m*.35)*(m===3?1-.55*smooth(.30,.42,u)*smooth(.62,.48,u):1),.62+RN()*.24)});yield;
  many('death',8,i=>{const k=.86+RN()*.24,h=105+RN()*95,d=.55+RN()*.95,up=RN()*.45,tr=3+RN()*6,g=RN()<.5?1:0;return voice(d,u=>h*(1+up*sin(PI*min(1,u*2.6))-.60*pow(u,.7+RN()*0))*(1+.05*sin(TAU*tr*u*d)),cou(vo[RN()*3|0],vo[RN()*4|0],k),.9+RN()*.7,u=>min(1,u/.035)*pow(1-u,1.1)*(g?1-.75*max(0,sin(TAU*(9+i)*u*d))*smooth(.35,.7,u):1),.58+RN()*.24)});yield;
  many('horn',2,i=>mkb(3.2,(b,n)=>{const f0=i?116.5:87.3,l=lp(900),r=bp(520,2);let p=0;for(let j=0;j<n;j++){const u=j/n,t=j/SR,f=f0*(1-.05*exp(-t*7)+.006*sin(TAU*5*t)*smooth(.3,.8,t));p+=f/SR;let s=0;for(let k=1;k<9;k++)s+=sin(TAU*p*k)*pow(k,-.75)*min(1,t*(9-k)*1.2);const e=smooth(0,.12,u)*(1-smooth(.72,1,u));b[j]=(l(Math.tanh(s*1.3),500+1500*e)+r(s)*.4+nz()*.03)*e}}));yield;
  many('drum',2,i=>mkb(i?.4:1.1,(b,n)=>{const l=lp(i?1900:700);for(let j=0;j<n;j++){const t=j/SR;b[j]=sin(TAU*((i?96:47)*t+(i?1.1:2.0)*(1-exp(-t*30))))*exp(-t*(i?15:5.5))+l(nz())*exp(-t*(i?70:45))*.55}}));
  many('boom',1,()=>mkb(1.6,(b,n)=>{const l=lp(300);for(let j=0;j<n;j++){const t=j/SR;b[j]=sin(TAU*(34*t+4*(1-exp(-t*16))))*exp(-t*3.2)+l(nz())*exp(-t*5)*2.6+nz()*exp(-t*60)*.6}}));yield;
  many('crack',2,i=>mkb(.45,(b,n)=>{const q=bp(900+i*200,3),l=lp(2600);for(let j=0;j<n;j++){const t=j/SR,g=(t<.02||(t>.05&&t<.065)||(t>.1&&t<.108))?1:.05;b[j]=(l(nz())*g+q(nz())*g*2)*exp(-t*11)}}));
  many('heart',1,()=>mkb(.5,(b,n)=>{for(let j=0;j<n;j++){const t=j/SR,h=(o,a)=>t>o?sin(TAU*(48*(t-o)))*exp(-(t-o)*24)*a:0;b[j]=h(0,1)+h(.19,.7)}}));
  many('air',1,()=>mkb(1.2,(b,n)=>{const q=bp(260,1.2);for(let j=0;j<n;j++){const u=j/n;b[j]=q(nz(),900-650*u)*sin(PI*pow(u,.4))}}));yield;
  many('thunder',3,i=>mkb(4.2,(b,n)=>{const l=lp(300),h=lp(2600),w=lp(3.2),r=lp(80);for(let j=0;j<n;j++){const t=j/SR,g=abs(w(nz()))*95,e=exp(-t*.85)*min(1,t*(i?14:120));b[j]=Math.tanh((l(nz(),420*exp(-t*1.1)+90)*(1.2+g)*e*2.2+r(nz())*e*5)*.8)+h(nz())*(i?0:exp(-t*13)*1.2)*(RN()<.6?1:.2)}}));yield;
  // pas sur la pierre et sur la tuile, main sur le mur, toile, eau, cloche, mouettes
  many('pas',6,i=>H(.13,(b,n)=>{const q=hbp(),r=hbp(),l=hlp(),f=900+RN()*700,o=.018+RN()*.02;for(let j=0;j<n;j++){const t=j/HR,x=nz(),e=exp(-t*95),g=t>o?exp(-(t-o)*70)*.5:0;b[j]=l(x,700)*exp(-t*70)*1.4+q(x,f,1.6)*e*.9+r(x,f*2.6,1.4)*(e*.4+g)}}));
  many('tuile',6,i=>H(.16,(b,n)=>{const k=.85+RN()*.4,l=hlp();for(const[f,d,a]of[[640,60,.5],[1180,75,.42],[1930,95,.30],[3100,120,.22]])mode(b,RN()*.004,f*k,d,a*(.6+RN()*.6));if(RN()<.5)for(const[f,d,a]of[[820,80,.3],[1650,100,.25]])mode(b,.03+RN()*.03,f*k,d,a);for(let j=0;j<n;j++){const t=j/HR;b[j]+=l(nz(),1800)*exp(-t*110)*.9}}));yield;
  many('main',5,i=>H(.12,(b,n)=>{const q=hbp(),l=hlp(),f=1500+RN()*900;for(let j=0;j<n;j++){const t=j/HR,x=nz();b[j]=l(x,900)*exp(-t*85)*1.2+q(x,f,1.1)*exp(-t*50)*(.4+.6*sin(t*260)*sin(t*260))*.7}}));
  many('toile',2,i=>H(.5,(b,n)=>{const q=hbp(),l=hlp();for(let j=0;j<n;j++){const t=j/HR,x=nz();b[j]=l(x,380)*exp(-t*14)*2+q(x,700+500*exp(-t*9),1)*exp(-t*11)*.8*(1+.5*sin(t*120))}}));
  many('paille',3,i=>H(.55,(b,n)=>{const q=hbp(),r=hbp();let g=0;for(let j=0;j<n;j++){const t=j/HR,x=nz();if((j%180)===0)g=RN()<.6?RN():.1;b[j]=(q(x,2600+i*300,.8)*g*.9+r(x,5200,1)*g*.5)*exp(-t*7)*min(1,t*90)+q(x,2600,.8)*exp(-t*26)*.6}}));
  many('eau',2,i=>H(1.3,(b,n)=>{const q=hbp(),r=hbp(),w=hlp();for(let j=0;j<n;j++){const t=j/HR,x=nz(),g=.4+max(0,w(nz(),30)*30);b[j]=(q(x,500+1500*exp(-t*4),.8)*exp(-t*4.5)+r(x,2600,1)*g*exp(-t*3.2)*.5)*min(1,t*60)}}));yield;
  many('cloche',1,()=>H(5.5,(b,n)=>{const f0=196;for(const[k,d,a]of[[.5,.55,.5],[1,.8,.62],[1.19,1.1,.45],[1.5,1.5,.30],[2,1.7,.42],[2.51,2.4,.22],[3.01,3,.18],[4.1,4.5,.12],[5.4,6.5,.08]]){mode(b,0,f0*k,d,a);mode(b,0,f0*k*1.004,d,a*.5)}const q=hbp();for(let j=0;j<4000;j++)b[j]+=q(nz(),2400,1)*exp(-j/HR*90)*.5}));
  many('mouette',3,i=>mkb(1.25,(b,n)=>{const q=bp(2100,3),r=bp(3300,4);let p=0;for(let j=0;j<n;j++){const t=j/SR,N=2+i,u=(t*N/1.2)%1,e=t<1.15?pow(sin(PI*pow(u,.55)),1.5):0,f=(980-330*u+i*70)*(1+.02*sin(TAU*28*t));p+=f/SR;const x=sin(TAU*p)+.5*sin(TAU*2*p)+.3*((p%1)*2-1)+nz()*.05;b[j]=(q(x)+r(x)*.5)*e}}));yield;
  many('hum',3,i=>voice(.34+.06*i,u=>(118+i*12)*(1+.32*u),i===1?V.o:V.e,.5,at(.12,1.1),.45));
  many('alerte',3,i=>voice(.62+.1*i,u=>(172+i*16)*(1+.22*sin(PI*min(u*1.7,1))),[V.o,V.a,V.e][i],.9,at(.05,.7),.34));
  many('cri',3,i=>voice(1.35+.2*i,u=>(235+i*24)*(1.12-.42*u),V.a,1.1,at(.04,.8),.38));yield;
  // luth : corde pincée (Karplus-Strong), trois registres
  SND.luth=[110,196,329.6].map(f=>{const d=2.6,n=d*44100|0,N=44100/f,L=floor(N),fr=N-L,b=new Float32Array(n),z=new Float32Array(L+2);let p=0,y=0,m=0;for(let j=0;j<=L+1;j++)z[j]=nz();for(let k=0;k<2;k++)for(let j=1;j<=L+1;j++)z[j]=(z[j]+z[j-1])*.5;for(let j=0;j<=L+1;j++)z[j]-=z[(j+floor(L*.18))%(L+1)]*.55;
    for(let j=0;j<n;j++){const a=z[p%(L+1)],c=z[(p+1)%(L+1)],s=a*(1-fr)+c*fr;y=s*.52+y*.48;z[p%(L+1)]=y*(.9965-.0009*f/200);b[j]=s*min(1,(n-j)/9000);p++;m=max(m,abs(s))}for(let j=0;j<n;j++)b[j]*=.8/m;b.sr=44100;b.f=f;return b});yield;
  // ---- coups dans le corps : couches séparées (masse, lame, chair, os, mailles), mélangées au hasard à chaque impact ----
  many('corps',10,i=>H(.26,(b,n)=>{const k=.78+RN()*.5,B=mat([[92*k,1.5,3.4,24+RN()*12],[158*k,1.8,2.6,30+RN()*16],[290*k,1.6,1.7,44],[620*k,1.3,1.1,70],[1350*k,1.1,.8,110]]),l=hlp(),o=.009+RN()*.02,g=.25+RN()*.5,q=hbp();for(let j=0;j<n;j++){const t=j/HR,x=nz();b[j]=Math.tanh((B(x,t)+l(x,6500)*exp(-t*420)*1.1+(t>o?q(x,430*k,1.2)*exp(-(t-o)*62)*g*1.6:0))*1.15)}}));yield;
  many('tranche',8,i=>H(.17,(b,n)=>{const q=hbp(),r=hbp(),l=hlp(),w=hlp(),hi=3600+RN()*2600,lo=900+RN()*700,v=24+RN()*18,o=.010+RN()*.02;for(let j=0;j<n;j++){const t=j/HR,x=nz(),g=.55+max(0,w(nz(),190)*13),f=lo+(hi-lo)*exp(-t*v*1.5);b[j]=(q(x,f,.9)*g+(t>o?r(x,f*.40,1.3)*exp(-(t-o)*18)*g*1.1:0)+l(x,7000)*exp(-t*500)*.7)*min(1,t*900)*exp(-t*v)}}));yield;
  many('perce',7,i=>H(.24,(b,n)=>{const k=.8+RN()*.45,B=mat([[125*k,1.6,2.8,40],[260*k,1.8,1.9,52],[720*k,1.4,1.1,80]]),l=hlp(),q=hbp(),w=hlp(),o=.03+RN()*.05,m=70+RN()*60;for(let j=0;j<n;j++){const t=j/HR,x=nz(),u=(t-o)/.12,g=max(0,w(nz(),m)*12);b[j]=B(x,t)+l(x,5200)*exp(-t*300)*1.3+(u>0&&u<1?q(x,900+900*u*k,1.3)*sin(PI*sqrt(u))*g*.8:0)}}));yield;
  many('gicle',8,i=>H(.32,(b,n)=>{const q=hbp(),r=hbp(),w=hlp(),l=hlp(),f0=900+RN()*1100,m=45+RN()*70,d=12+RN()*8;for(let j=0;j<n;j++){const t=j/HR,x=nz(),g=pow(max(0,w(nz(),m)*sqrt(HR/m)*.42),1.3);b[j]=(q(x,f0*(1-.5*t/.32),1.0)*1.2+r(x,f0*2.3,1.1)*.4+l(x,600)*.5)*g*exp(-t*d)*min(1,t*120)}}));yield;
  many('os',7,i=>H(.15,(b,n)=>{const N=2+RN()*4|0;let t=.001;for(let k=0;k<N;k++){const a=(.5+RN()*.6)*(k?.75:1),f=700+RN()*1100,F=[hbp(),hbp(),hbp()],o=t*HR|0,d=130+RN()*150;for(let j=0;j<1800&&o+j<n;j++){const u=j/HR,x=nz()*exp(-u*d*1.6);b[o+j]+=(F[0](x,f,3)+F[1](x,f*1.9,3)*.8+F[2](x,f*3.4,2.4)*.6+x*exp(-u*900))*a}t+=.005+RN()*.024}}));yield;
  many('mailles',6,i=>H(.34,(b,n)=>{const N=50+RN()*50|0;for(let k=0;k<N;k++){const t=-Math.log(1-RN()*.985)*.045;if(t<.3)mode(b,t,2300+RN()*RN()*6800,120+RN()*300,(.10+RN()*.4)*exp(-t*9))}const l=hbp();for(let j=0;j<n;j++){const t=j/HR;b[j]+=l(nz(),2600,1.2)*exp(-t*60)*1.4}}));yield;
  many('cuir',6,i=>H(.20,(b,n)=>{const q=hbp(),r=hbp(),f=520+RN()*900,o=.012+RN()*.03,d=45+RN()*40;for(let j=0;j<n;j++){const t=j/HR,x=nz(),e=exp(-t*d)+(t>o?.55*exp(-(t-o)*d*1.2):0);b[j]=Math.tanh((q(x,f,1.5)*1.6+r(x,f*2.7,1.4)*.6)*e*1.5)}}));yield;
  // fonds sonores qui bouclent : vent, brasiers, pluie
  const loop=(d,f)=>{const n=d*SR|0,e=SR*.5|0,b=new Float32Array(n+e);f(b,n+e);let m=0;for(const v of b)m=max(m,abs(v));for(let j=0;j<e;j++){const t=j/e;b[j]=b[j]*sqrt(t)+b[n+j]*sqrt(1-t)}for(let j=0;j<n;j++)b[j]*=.8/m;return[b.slice(0,n)]};
  SND.vent=loop(7,(b,n)=>{const q=bp(420,4),r=bp(260,1.4),w=lp(.7),x=lp(.4);for(let j=0;j<n;j++){const g=clamp(.45+w(nz())*70,.08,1.2),k=clamp(.5+x(nz())*80,0,1);b[j]=q(nz(),280+520*g*k)*g*.8+r(nz(),190+160*k)*(.4+g*.5)}});yield;
  SND.feu=loop(6,(b,n)=>{const l=lp(210),h=bp(2600,1.2),w=lp(3);let c=0,k=0;for(let j=0;j<n;j++){if(RN()<14/SR){c=.35+RN()*RN()*1.6;k=.988-.012*RN()}c*=k;b[j]=l(nz())*(.9+w(nz())*22)+h(nz())*c*2.4+(c>.9?nz()*c*.35:0)}});
  SND.pluie=loop(5,(b,n)=>{const l=lp(5200),h=bp(3400,.8),r=lp(420);let c=0;for(let j=0;j<n;j++){const x=nz();if(RN()<260/SR)c=.5+RN();c*=.90;b[j]=l(x)*.32+h(x)*.35+r(nz())*.9+h(nz())*c*.7}});yield;
  // rumeur de la ville : voix lointaines, sabots, oiseaux
  {const n=9*SR,b=new Float32Array(n),mix=(s,o,g,rt)=>{for(let j=0;j*rt<s.length-2;j++){const x=j*rt,k=x|0;b[(o+j)%n]+=(s[k]+(s[k+1]-s[k])*(x-k))*g}};for(let i=0;i<46;i++){const s=SND.hum[RN()*3|0];mix(s,RN()*n|0,.07+RN()*.10,(.7+RN()*.8))}yield;const l=lp(900),w=lp(200);for(let j=0;j<n;j++)b[j]=l(b[j])*1.3+w(nz())*.06;for(let i=0;i<9;i++){const o=RN()*n|0,f=2300+RN()*1500;for(let k=0,N=3+RN()*4|0;k<N;k++)for(let j=0;j<1500;j++){const u=j/1500;b[(o+k*2600+j)%n]+=sin(TAU*(f+900*u*(k&1?1:-1))*j/SR)*sin(PI*u)*.05}}const e=SR*.3|0;for(let j=0;j<e;j++){const u=j/e;b[j]=b[j]*u+b[n-e+j]*(1-u)}SND.crowd=[b.slice(0,n-e)]}}
function audioStart(){if(AC){AC.resume();return}try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  for(const k in SND)SND[k]=SND[k].map(d=>{const b=AC.createBuffer(1,d.length,d.sr||SR);b.copyToChannel(d,0);return d.f?{buf:b,f:d.f}:b});
  A.out=AC.createGain();A.out.gain.value=A.on?A.vol:0;const c=AC.createDynamicsCompressor();c.threshold.value=-18;c.ratio.value=7;c.attack.value=.002;c.release.value=.18;
  // les coups et les voix proches passent à part : le ralenti étouffe la bataille, jamais l'impact
  A.sec=AC.createBiquadFilter();A.sec.type='lowpass';A.sec.frequency.value=18000;A.sec.Q.value=.3;const c2=AC.createDynamicsCompressor();c2.threshold.value=-10;c2.ratio.value=4;c2.attack.value=.006;c2.release.value=.12;A.sec.connect(c2);c2.connect(A.out);
  A.lp=AC.createGain();A.dry=AC.createGain();A.wet=AC.createGain();A.wet.gain.value=0;const mf=AC.createBiquadFilter();mf.type='lowpass';mf.frequency.value=750;A.lp.connect(A.dry);A.dry.connect(c);A.lp.connect(mf);mf.connect(A.wet);A.wet.connect(c);c.connect(A.out);{const m=AC.createDynamicsCompressor();m.threshold.value=-4;m.ratio.value=16;m.attack.value=.002;m.release.value=.08;m.knee.value=3;A.out.connect(m);m.connect(AC.destination)};
  const L=1.7*AC.sampleRate|0,ir=AC.createBuffer(2,L,AC.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<L;i++)d[i]=(Math.random()*2-1)*pow(1-i/L,3.2)*(i<900?i/900:1)}
  const rv=AC.createConvolver();rv.buffer=ir;A.rv=AC.createGain();A.rv.gain.value=.20;A.rv.connect(rv);rv.connect(A.lp);
  {const n=.55*AC.sampleRate|0,k=AC.createBuffer(2,n,AC.sampleRate);for(let ch=0;ch<2;ch++){const d=k.getChannelData(ch);let y=0;for(let i=0;i<n;i++){y+=.35*((Math.random()*2-1)-y);d[i]=y*pow(1-i/n,4)*(i<500?0:1)}}const v=AC.createConvolver();v.buffer=k;A.air=AC.createGain();A.air.gain.value=.10;A.air.connect(v);v.connect(A.sec)}
  A.mus=AC.createGain();A.mus.gain.value=.55;A.mus.connect(A.lp);A.mus.connect(A.rv);
  const s=AC.createBufferSource();s.buffer=SND.crowd[0];s.loop=true;A.cr=AC.createGain();A.cr.gain.value=0;s.connect(A.cr);A.cr.connect(A.lp);s.start();A.crS=s;
  A.am={};for(const k of['vent','feu','pluie']){const q=AC.createBufferSource(),g=AC.createGain();q.buffer=SND[k][0];q.loop=true;g.gain.value=0;q.connect(g);g.connect(A.lp);q.start();A.am[k]=g}
  A.dr=AC.createGain();A.dr.gain.value=0;for(const[f,d,g]of[[55,0,.5],[55,7,.4],[82.4,-4,.22],[110,3,.12]]){const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=d;const q=AC.createGain();q.gain.value=g;o.connect(q);q.connect(A.dr);o.start()}
  const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=260;f.Q.value=5;A.dr.connect(f);f.connect(A.mus);A.df=f;A.next=AC.currentTime+.2;A.step=0}
const CAMP={x:0,y:0,z:0,yaw:0};
// position dans l'espace : volume et côté
function lieu(vol,x,z){if(x===null)return[vol,0];const dx=x-CAMP.x,dz=z-CAMP.z,d=hypot(dx,dz);return[vol/(1+max(0,d-3)*.16),clamp((-dx*cos(CAMP.yaw)+dz*sin(CAMP.yaw))/max(d,2),-1,1)*.75]}
function sortie(pan){const p=AC.createStereoPanner?AC.createStereoPanner():AC.createGain();if(p.pan)p.pan.value=pan;p.connect(A.sec);p.connect(A.air);return p}
// jamais deux fois de suite la même prise
function prise(n){const L=SND[n],k=L.length;let i=rnd(k)|0;if(k>1&&i===A.li[n])i=(i+1+(rnd(k-1)|0))%k;A.li[n]=i;return L[i]}
function voix(n,g,rate,o,dt=0){const s=AC.createBufferSource(),v=AC.createGain();s.buffer=prise(n);s.playbackRate.value=rate*lerp(1,.80,A.slow);v.gain.value=g;s.connect(v);v.connect(o);A.voices++;s.onended=()=>A.voices--;s.start(AC.currentTime+dt)}
function play(n,vol=1,x=null,z=0,rate=1){if(!AC||!A.on||AC.state!=='running')return;const now=AC.currentTime;if(now-(A.last[n]||0)<.035||A.voices>30)return;A.last[n]=now;const[g,pan]=lieu(vol,x,z);if(g<.03)return;voix(n,g,rate*rnd(.92,1.08),sortie(pan))}
// un coup dans le corps. ty : s tranche, p perce, b choc ; fort 0..2 ; mail : cotte de mailles ; mort : coup fatal
function impact(ty,fort,mail,x=null,z=0,vol=1,mort=0){if(!AC||!A.on||AC.state!=='running')return;const now=AC.currentTime;if(now-(A.last.imp||0)<.03||A.voices>34)return;A.last.imp=now;const[g,pan]=lieu(vol,x,z);if(g<.04)return;
  const o=sortie(pan),r=(a,b)=>rnd(a,b),gr=fort>1?.86:fort?.94:1.03,loin=g<.3; // plus c'est lourd, plus c'est grave
  voix('corps',g*(ty==='p'?.62:.92)*(fort?1.12:.9)*r(.8,1.1),gr*r(.9,1.12),o);
  if(ty==='s')voix('tranche',g*.80*r(.75,1.15),gr*r(.9,1.12),o);else if(ty==='p')voix('perce',g*.95*r(.8,1.1),gr*r(.9,1.12),o);else voix('cuir',g*.8,gr*r(.8,1.15),o);
  if(loin)return;
  if(mail)voix('mailles',g*.50*r(.7,1.2),r(.85,1.2),o,r(0,.008));else if(ty==='s'&&rnd()<.6)voix('cuir',g*.42*r(.6,1.2),r(.85,1.3),o,r(0,.012));
  if(ty!=='b'&&(mort||rnd()<.72))voix('gicle',g*(mort?.70:.42)*r(.6,1.1),gr*r(.88,1.15),o,r(.015,.06));
  if(fort>1||mort||rnd()<(fort?.55:.16))voix('os',g*(fort>1?.72:.5)*r(.7,1.1),r(.85,1.12),o,r(.004,.03))}
// ---- musique : luth, tambour et bourdon, composés au fil du jeu ----
const MODE_=[0,2,3,5,7,8,10],ACC=[[0,2,4],[5,0,2],[3,5,0],[4,6,1]];const note=(d,o)=>110*pow(2,(MODE_[((d%7)+7)%7]+12*(o+floor(d/7))+5)/12);
function pince(f,g,t,pan=0){if(!SND.luth)return;const L=SND.luth;let b=L[0];for(const q of L)if(abs(Math.log(q.f/f))<abs(Math.log(b.f/f)))b=q;const s=AC.createBufferSource(),v=AC.createGain();s.buffer=b.buf;s.playbackRate.value=f/b.f*(1+rnd(-.0015,.0015));v.gain.value=g;s.connect(v);let o=v;if(AC.createStereoPanner){o=AC.createStereoPanner();o.pan.value=pan;v.connect(o)}o.connect(A.mus);s.start(t)}
function frappeT(k,g,t,r=1){const s=AC.createBufferSource(),v=AC.createGain();s.buffer=SND.drum[k];s.playbackRate.value=r*rnd(.97,1.03);v.gain.value=g;s.connect(v);v.connect(A.mus);s.start(t)}
function audioTick(mode,slow){if(!AC||AC.state!=='running')return;A.slow=slow;const t=AC.currentTime;A.dry.gain.setTargetAtTime(lerp(1,.34,slow),t,.10);A.wet.gain.setTargetAtTime(.55*slow,t,.10);A.sec.frequency.setTargetAtTime(lerp(18000,6500,slow),t,.08);
  const co=mode==='combat',jour=R.preset.son==='jour',nu=R.preset.son==='nuit',pl=R.preset.son==='pluie',P=G.P,alt=P?clamp((P.y-sol0(P.x,P.z))/14):0;A.cr.gain.setTargetAtTime(jour?lerp(.42,.10,alt):nu?.05:.02,t,.8);A.dr.gain.setTargetAtTime(co?.17:mode==='soupcon'?.13:.035,t,.7);A.df.frequency.setTargetAtTime(co?420:220,t,.5);
  A.am.vent.gain.setTargetAtTime((pl?.24:.05)+alt*.20,t,.6);A.am.pluie.gain.setTargetAtTime(pl?.26:0,t,.6);A.am.feu.gain.setTargetAtTime(G.signal>0&&P?.7*G.signal/(1+D3(P,{x:V.pts.signal[0],y:V.pts.signal[1],z:V.pts.signal[2]})*.25):0,t,.4);
  A.vie=(A.vie||6)-.016;if(A.vie<0){A.vie=rnd(5,13);if(jour&&P)play('mouette',rnd(.10,.22),P.x+rnd(-20,20),P.z+rnd(-20,20))}
  const sp=60/(co?132:mode==='soupcon'?92:mode==='menu'?76:80)/3*lerp(1,1.6,slow);
  while(A.next<t+.14){const i=A.step++,m=i%12,mes=floor(i/12),A_=ACC[floor(mes/2)%4],q=max(A.next,t);
    if(co){if(m===0||m===6)frappeT(0,.52,q);if(m===3||m===9||m===10&&mes&1)frappeT(1,.24,q);if(m%2===0)frappeT(1,.07,q,1.8);const p=[0,1,2,1,2,1][m%6];pince(note(A_[p],m<6?1:0),.16,q,-.25);if(m%3===0)pince(note(A_[0],-1),.26,q,.1);if(m===0||m===5||m===7){A.mel=clamp((A.mel??4)+(rnd()<.5?-1:1)*(rnd()<.3?2:1),0,9);pince(note(A.mel,1),.30,q,.25)}}
    else{const k=mode==='menu'?.9:mode==='soupcon'?.45:.62;if(mode==='soupcon'&&m===0)frappeT(0,.22,q,.8);if(m%2===0){const p=[0,1,2,1,2,1][m/2];if(rnd()<.86)pince(note(A_[p],p?1:0),.17*k,q,-.3)}if(m===0)pince(note(A_[0],-1),.28*k,q);if((m===0||m===4||m===8||m===10)&&(mes%4!==3)&&rnd()<.62){A.mel=clamp((A.mel??4)+[-2,-1,-1,1,1,2][rnd(6)|0],1,10);pince(note(m===0?A_[rnd(3)|0]+(A.mel>6?7:0):A.mel,1),.26*k*rnd(.8,1.1),q,.3)}}
    A.next+=sp}if(A.next<t-.5)A.next=t+.1}
// raccourci : un son au nom du jeu, placé sur un personnage
const SONS={pas:['pas',1],chute:['fall',.9],elan:['whoosh',.6],fend:['whoosh',1],main:['main',1],effort:['grunt',.8],souffle:['grunt',1],toile:['toile',1],eau:['eau',1],clang:['clang',.85],ting:['ting',.7],mal:['mal',.95],mort:['death',1],cri:['cri',1.1],alerte:['alerte',1],hum:['hum',.9],air:['air',.7],cloche:['cloche',1]};
function son(n,v,e){const s=SONS[n]||[n,1];let k=s[0],g=s[1]*v;if(n==='pas'){const S=e.surf;if(S&&S.m&&S.rh)k='tuile';g*=e===G.P?.5:.8}const r=e.voix&&/grunt|mal|death|cri|alerte|hum/.test(k)?e.voix:1;const d=e.x===undefined?0:hypot(e.y-CAMP.y,0);play(k,g/(1+max(0,d-3)*.12),e.x??null,e.z,r)}
function setSound(on){A.on=on;if(A.out)A.out.gain.setTargetAtTime(on?A.vol:0,AC.currentTime,.05)}
