// ============================================================
// CHARRETTES DE FOIN ET PLAN DES RUES
// ============================================================
// charrette de foin : ridelles, grandes roues et un tas épais où l'on peut tomber sans mal
function charretteFoin(C,x,z,r){cadre(x,z,r);const y=sol0(x,z),F_=C.fin,M_=C.duv,rg=RNG((x*97+z*31+999)|0),g=[],N=22,K=9,or=[.66,.53,.31],R_=.58;
  bo(F_,0,y+.60,0,1.30,.05,.80,BOIS,VM.BOIS);
  for(const s of[1,-1]){for(let i=0;i<4;i++)bo(F_,-1.2+i*.8,y+.88,s*.84,.035,.32,.03,BOIS,VM.BOIS,{w:1});for(const h of[.80,1.08])bo(F_,0,y+h,s*.86,1.34,.045,.022,BOISF,VM.BOIS);bo(F_,s*1.30,y+.90,0,.03,.30,.80,BOIS,VM.BOIS);
    for(let i=0;i<16;i++){const a=i/16*TAU,b=(i+1)/16*TAU,P=t=>[cos(t)*R_,y+R_+.02+sin(t)*R_,s*1.0];tu(F_,P(a),P(b),.045,.045,5,BOISF,VM.BOIS);if(i%2===0)tu(F_,[0,y+R_+.02,s*1.0],P(a),.024,.022,5,BOISF,VM.BOIS)}
    tu(F_,[0,y+.60,s*.92],[0,y+.60,s*1.08],.09,.07,8,BOISF,VM.BOIS,{bout:1});tu(F_,[1.25,y+.60,s*.5],[2.55,y+.16,s*.42],.045,.035,6,BOIS,VM.BOIS,{bout:1})}
  const arr=(a,k)=>pow(abs(a),.62)*sign(a)*k;
  for(let j=0;j<=K;j++)for(let i=0;i<=N;i++){const a=i/N*TAU,q=j/K,e=q*PI*.5,ca=cos(a),sa=sin(a),bs=1+.05*sin(a*5+j*1.7)+.04*sin(a*9+j*3.1),rr=cos(e*.96)*bs,X=arr(ca,1.28)*rr,Z=arr(sa,.86)*rr,Y=y+.62+sin(e)*.86*(1+.05*sin(a*3+2)),n=unit([arr(ca,1)*cos(e)*.8,sin(e)+.25,arr(sa,1)*cos(e)]),c=(i===N?.70:.42+.55*rg())*(.62+.38*q);
    g.push(F_.v(wx_(X,Z),Y,wz_(X,Z),n[0]*O_.c+n[2]*O_.s,n[1],n[2]*O_.c-n[0]*O_.s,[or[0]*c,or[1]*c,or[2]*c],a*1.6,q*1.8,VM.PAILLE,.4,0,.55+.45*q))}
  for(let j=0;j<K;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i;F_.t(g[a],g[a+N+1],g[a+N+2]);F_.t(g[a],g[a+N+2],g[a+1])}
  // brins qui dépassent, puis paille tombée au sol
  for(let i=0;i<1000;i++){const a=rg()*TAU,e=pow(rg(),.8)*PI*.5,ca=cos(a),sa=sin(a),X=arr(ca,1.30)*cos(e*.96),Z=arr(sa,.88)*cos(e*.96),Y=y+.62+sin(e)*.88,d=unit([ca*.8+rg()-.5,rg()*.9-.25,sa*.8+rg()-.5]),l=.10+rg()*.22,w=unit(cross(d,[rg()-.5,1,rg()-.5])),c=.62+rg()*.85,W=.007,P=(k,t)=>[X+d[0]*l*t+w[0]*W*k,Y+d[1]*l*t-t*t*.05+w[1]*W*k,Z+d[2]*l*t+w[2]*W*k];
    qd(M_,P(-1,-.2),P(1,-.2),P(.4,1),P(-.4,1),[or[0]*c,or[1]*c,or[2]*c],VM.PAILLE,[[0,0],[.1,0],[.1,.4],[0,.4]],rg(),[0,0,.3,.3],.9)}
  for(let i=0;i<150;i++){const a=rg()*TAU,q=1.2+rg()*1.1,X=cos(a)*q*1.1,Z=sin(a)*q*.85,b=rg()*TAU,l=.08+rg()*.14,Y=sol0(wx_(X,Z),wz_(X,Z))+.012,c=.7+rg()*.5,ux=cos(b)*l,uz=sin(b)*l;
    qd(M_,[X-uz*.05,Y,Z+ux*.05],[X+uz*.05,Y,Z-ux*.05],[X+ux+uz*.05,Y+.01,Z+uz-ux*.05],[X+ux-uz*.05,Y+.01,Z+uz+ux*.05],[or[0]*c,or[1]*c,or[2]*c],VM.PAILLE,[[0,0],[.1,0],[.1,.4],[0,.4]],rg(),0,.9)}
  const S=solide({x,z,r,hx:1.32,hz:.98,y0:y-.4,y1:y+1.30,petit:1,foin:1,col:or});solide({x:wx_(1.9,0),z:wz_(1.9,0),r,hx:.6,hz:.5,y0:y-.4,y1:y+.5,petit:1,col:BOIS});const f={x,z,y,r,S};S.f=f;V.foins.push(f);return f}
// au pied des façades : autant de points de chute
function poseFoins(H){const Q=RNG(4242),L=[],pose=(x,z,r)=>{if(z<-48.4||abs(x)>63||z>62)return false;const y=sol0(x,z);if(L.some(q=>hypot(q[0]-x,q[1]-z)<11.5))return false;const c=cos(r),s=sin(r);for(const[a,b]of[[0,0],[1.3,.9],[-1.3,.9],[1.3,-.9],[-1.3,-.9],[2.2,0],[0,1],[0,-1]]){const X=x+a*c+b*s,Z=z+b*c-a*s;if(bouche(X,y,Z,.28,.2,3.2)||abs(sol0(X,Z)-y)>.30)return false}L.push([x,z]);charretteFoin(morceau(x,z),x,z,r);return true};
  pose(-7,36.0,0);pose(-1.9,41.5,PI/2);pose(14.6,34.0,0);pose(-9.4,-26.2,.02);pose(17.5,-26.0,-.03);
  const F_=[];for(const h of H)for(let f=0;f<4;f++)F_.push([h,f,Q()]);F_.sort((a,b)=>a[2]-b[2]);
  for(const[h,f]of F_){if(L.length>=34)break;cadre(h.x,h.z,h.r);const lo=(f<2?h.hx:h.hz)-1.6,u=(Q()-.5)*2*max(.2,lo),p=h.PO(f,u,0,1.75),x=wx_(p[0],p[2]),z=wz_(p[0],p[2]);if(h.y-sol0(x,z)<5)continue;pose(x,z,h.r+(f<2?0:PI/2)+(Q()<.5?PI:0))}}

// ---- plan des rues : une case par mètre, où un homme peut courir ----
const NV={x0:-68,z0:-49,w:136,h:114,ok:null,d:null,q:null,nb:0},NAV8=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];
const navI=(x,z)=>{const i=floor(x-NV.x0),j=floor(z-NV.z0);return i<0||j<0||i>=NV.w||j>=NV.h?-1:j*NV.w+i},navX=k=>NV.x0+k%NV.w+.5,navZ=k=>NV.z0+(k/NV.w|0)+.5;
// voisin d'une case : -1 s'il est hors carte, bouché, ou si la diagonale frotte un angle
function navV(k,dx,dz){const X=k%NV.w+dx;if(X<0||X>=NV.w)return-1;const t=k+dx+dz*NV.w;if(t<0||t>=NV.ok.length||!NV.ok[t]||dx&&dz&&(!NV.ok[k+dx]||!NV.ok[k+dz*NV.w]))return-1;return t}
function planRues(){const n=NV.w*NV.h,ok=NV.ok=new Uint8Array(n);NV.d=new Float32Array(n);NV.q=new Int32Array(n*6);for(let k=0;k<n;k++){const x=navX(k),z=navZ(k);ok[k]=bouche(x,sol0(x,z),z,.36,.5,1.75)?0:1}
  // on ne garde que le réseau principal, relié à la place
  const vu=new Uint8Array(n),q=NV.q;let a=0,b=0,s=navI(4,-22);for(let r=0;r<8&&!ok[s];r++)s=navI(4+r,-22);q[b++]=s;vu[s]=1;
  while(a<b){const k=q[a++];for(let i=0;i<4;i++){const t=navV(k,NAV8[i][0],NAV8[i][1]);if(t>=0&&!vu[t]){vu[t]=1;q[b++]=t}}}NV.ok=vu;NV.nb=b}
// case praticable la plus proche
function navPres(x,z,R_=9){let b=-1,bd=1e9;const i0=floor(x-NV.x0),j0=floor(z-NV.z0);for(let r=0;r<=R_;r++){if(b>=0&&r-1>bd)break;for(let j=j0-r;j<=j0+r;j++)for(let i=i0-r;i<=i0+r;i++){if(max(abs(i-i0),abs(j-j0))!==r||i<0||j<0||i>=NV.w||j>=NV.h)continue;const k=j*NV.w+i;if(!NV.ok[k])continue;const d=hypot(navX(k)-x,navZ(k)-z);if(d<bd){bd=d;b=k}}}return b}
// distances de rue vers un point : une seule carte, partagée par tous les poursuivants
function navVers(x,z){const D=NV.d.fill(1e9),q=NV.q,s=navPres(x,z,14);if(s<0)return false;let a=0,b=0;D[s]=0;q[b++]=s;while(a<b){const k=q[a++],c=D[k];for(const[dx,dz,w]of NAV8){const t=navV(k,dx,dz);if(t<0||c+w>=D[t]-1e-3)continue;D[t]=c+w;if(b<q.length)q[b++]=t}}return true}
// prochain point à viser en descendant la carte
function navSuit(x,z,pas=4){let k=navPres(x,z,3);if(k<0)return null;for(let s=0;s<pas;s++){let b=k,bd=NV.d[k];for(const[dx,dz]of NAV8){const t=navV(k,dx,dz);if(t>=0&&NV.d[t]<bd){bd=NV.d[t];b=t}}if(b===k)break;k=b}return{x:navX(k),z:navZ(k),d:NV.d[k]}}
const navLibre=(x0,z0,x1,z1)=>{const n=ceil(hypot(x1-x0,z1-z0)/.4);for(let i=1;i<=n;i++){const k=navI(lerp(x0,x1,i/n),lerp(z0,z1,i/n));if(k<0||!NV.ok[k])return false}return true};
