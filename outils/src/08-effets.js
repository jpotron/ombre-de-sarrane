// ============================================================
// EFFETS : sang, étincelles, poussière, éclats de tuile, traînées, traces
// ============================================================
const BL={k:1};const PMAX=900,PA=new Float32Array(PMAX*11);let PN=0;
function part(ty,x,y,z,vx,vy,vz,life,size,grow=0){if(PN>=PMAX)return;const o=PN++*11,a=PA;a[o]=x;a[o+1]=y;a[o+2]=z;a[o+3]=vx;a[o+4]=vy;a[o+5]=vz;a[o+6]=0;a[o+7]=life;a[o+8]=size;a[o+9]=ty;a[o+10]=grow||rnd()}
const TACHES=[];function tache(x,y,z,s,nx=0,ny=1,nz=0){if(BL.k<=0||s<.01)return;if(TACHES.length>165)TACHES.shift();TACHES.push({x,y,z,s,n:[nx,ny,nz],k:rnd(.98),a:1})}
function penteEn(x,z,y){const e=.22,a=haut(x-e,z,y+.4),b=haut(x+e,z,y+.4),c=haut(x,z-e,y+.4),d=haut(x,z+e,y+.4);return unit([clamp(a-b,-.4,.4),2*e,clamp(c-d,-.4,.4)])}
function tacheSol(x,z,y,s){const h=haut(x,z,y+.3);if(h<y-6||h<-1.5)return;const n=penteEn(x,z,h);tache(x,h,z,s,...n)}
function partsTick(dt){const a=PA;for(let i=0;i<PN;i++){const o=i*11,t=a[o+9];a[o+6]+=dt;let dead=a[o+6]>=a[o+7];
    if(t===0||t===4||t===3||t===6)a[o+4]-=(t===3?7:9.8)*dt;else if(t===8){a[o+4]-=6*dt;const k=exp(-2.6*dt);a[o+3]*=k;a[o+4]*=k;a[o+5]*=k}else if(t===7)a[o+4]+=0;else{const k=exp(-2.4*dt);a[o+3]*=k;a[o+4]*=k;a[o+5]*=k}
    a[o]+=a[o+3]*dt;a[o+1]+=a[o+4]*dt;a[o+2]+=a[o+5]*dt;
    if((t===0||t===4)&&a[o+4]<0){const g=haut(a[o],a[o+2],a[o+1]+.35);if(a[o+1]<g+.015){if(t===0){if(rnd()<.5)tacheSol(a[o],a[o+2],g,rnd(4,11)*a[o+8]);dead=true}else{a[o+1]=g+.02;a[o+3]*=.4;a[o+4]=abs(a[o+4])*.3;a[o+5]*=.4}}}
    if(dead){PN--;if(i<PN){a.copyWithin(o,PN*11,PN*11+11);i--}}}
  R.parts.n=0;const d=R.parts.d;for(let i=0;i<PN;i++){const o=i*11,q=R.parts.push();if(q<0)break;const t=a[o+9],l=min(a[o+6]/a[o+7],.995);d[q]=a[o];d[q+1]=a[o+1];d[q+2]=a[o+2];d[q+3]=a[o+8]*(t===1||t===2||t===5?1+l*2.2:t===9?.7+pow(l,.4)*1.7:1);if(t===0||t===3||t===4||t===7||t===8){d[q+4]=a[o+3];d[q+5]=a[o+4];d[q+6]=a[o+5]}else{d[q+4]=a[o+10];d[q+5]=0;d[q+6]=0}d[q+7]=t+l}
  R.taches.n=0;const D=R.taches.d;for(const t of TACHES){const q=R.taches.push();if(q<0)break;D[q]=t.x;D[q+1]=t.y;D[q+2]=t.z;D[q+3]=t.s;D[q+4]=t.n[0];D[q+5]=t.n[1];D[q+6]=t.n[2];D[q+7]=t.k+100}}
function saigne(x,y,z,dx,dz,n,pw=1){if(BL.k<=0)return;n=n*1.6*BL.k|0;const c=G.cam,f=(c.x-x)**2+(c.y-y)**2+(c.z-z)**2;if(f>500)n=n*.3|0;
  for(let i=0;i<n;i++){const s=rnd(.5,1)*pw,a=rnd(-.8,.8),k=cos(a),q=sin(a);part(0,x+rnd(-.05,.05),y+rnd(-.07,.07),z+rnd(-.05,.05),(dx*k-dz*q)*s*rnd(1,4.6)+rnd(-.5,.5),rnd(.4,3.6)*s,(dz*k+dx*q)*s*rnd(1,4.6)+rnd(-.5,.5),1.6,rnd(.0028,.0090)*(1+.25*pw))}
  for(let i=0;i<min(6,1+n/7);i++){const u=rnd(.30);part(1,x+dx*u+rnd(-.06,.06),y+rnd(-.10,.12),z+dz*u+rnd(-.06,.06),dx*rnd(1,3.6)+rnd(-.8,.8),rnd(-.2,1.9),dz*rnd(1,3.6)+rnd(-.8,.8),rnd(.18,.34),rnd(.07,.15))}
  tacheSol(x+dx*rnd(.3,.9),z+dz*rnd(.3,.9),y,rnd(.10,.24)*pw);if(rnd()<.6)tacheSol(x+dx*rnd(.8,1.7)+rnd(-.3,.3),z+dz*rnd(.8,1.7)+rnd(-.3,.3),y,rnd(.05,.13)*pw);
  // éclaboussure sur le mur derrière
  const h=sonde(x,y,z,dx,dz,1.8);if(h&&rnd()<.7)tache(h.x+h.nx*.012,y+rnd(-.2,.3),h.z+h.nz*.012,rnd(.12,.26)*pw,h.nx,0,h.nz)}
function etincelles(x,y,z,n){for(let i=0;i<n;i++)part(3,x,y,z,rnd(-3.4,3.4),rnd(-.4,3.8),rnd(-3.4,3.4),rnd(.15,.45),rnd(.007,.015))}
function poussiere(x,y,z,n,s=1){for(let i=0;i<n;i++)part(2,x+rnd(-.25,.25)*s,y+rnd(.03,.2),z+rnd(-.25,.25)*s,rnd(-1,1)*s,rnd(.1,.7),rnd(-1,1)*s,rnd(.4,.95),rnd(.12,.28)*s)}
function tuiles(x,y,z,n){for(let i=0;i<n;i++)part(4,x+rnd(-.2,.2),y+.05,z+rnd(-.2,.2),rnd(-2,2),rnd(.6,2.6),rnd(-2,2),rnd(.9,2),rnd(.014,.038))}
function mark(x,y,z,s,t,a,b,d){const o=R.marks.push();if(o<0)return;const D=R.marks.d;D[o]=x;D[o+1]=y;D[o+2]=z;D[o+3]=s;D[o+4]=t;D[o+5]=a;D[o+6]=b;D[o+7]=d}
const LAME={sabre:[.34,.86],epee:[.35,.9],pique:[.95,1.45],espadon:[.6,1.3],dague:[.12,.36]};
function trailTick(){const T=R.trail;T.n=0;for(const e of G.L){const c=e.clip,on=e.wpos&&!e.dead&&c&&c.hit.length&&!c.bash&&!c.grab&&e.ct>c.hit[0]-.11&&e.ct<c.hit[c.hit.length-1]+.07;e.tr=e.tr||[];
    if(on&&(e===G.P||D3(e,G.cam)<13)){const l=LAME[e.arme]||[.3,.8],p=e.wpos,d=e.wdir;e.tr.push([p[0]+d[0]*l[0],p[1]+d[1]*l[0],p[2]+d[2]*l[0],p[0]+d[0]*l[1],p[1]+d[1]*l[1],p[2]+d[2]*l[1]]);if(e.tr.length>10)e.tr.shift()}else if(e.tr.length)e.tr.splice(0,2);
    const n=e.tr.length;if(n<3)continue;const col=e===G.P?[1,.93,.82,.26]:[1,.62,.45,.18],D=T.d,v=(p,o,a)=>{if(T.n>=890)return;const k=T.n++*8;D[k]=p[o];D[k+1]=p[o+1];D[k+2]=p[o+2];D[k+3]=1;D[k+4]=col[0];D[k+5]=col[1];D[k+6]=col[2];D[k+7]=a*col[3]};for(let i=0;i<n-1;i++){const a=e.tr[i],b=e.tr[i+1],u=i/(n-1),w=(i+1)/(n-1);v(a,0,0);v(a,3,u*u);v(b,3,w*w);v(a,0,0);v(b,3,w*w);v(b,0,0)}}}
