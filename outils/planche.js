// Contrôles de l'Ombre de Sarrane : mêmes lieux, mêmes heures, pour comparer deux versions de l'image ou mesurer la vitesse. Se sert de essai.html (node outils/assembler.mjs essai).
//   const p=await import('./outils/planche.js'); await p.planche(['menu0','toit1']); await p.mesure(['toit0'])      chiffre final : 0 après-midi, 1 nuit, 2 aube, 3 orage
const g=n=>window.__G(n);const graine=(a=7)=>{Math.random=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};};
const G=()=>g('G'),R=()=>g('R');export const pas=(n,dt=1/60,dessine=0)=>{for(let i=0;i<n;i++){const d=g('etape_')(dt);if(!dessine||i%dessine===0||i===n-1)g('peint')(dt,d);}};
let ou='';
// balade libre à une heure donnée ; le héros est posé où l'on veut
export function balade(h,x,z,yaw,t=1.2,haut=0){graine(11+h);G().manuel=true;G().heure=h;g('commence')(4,'normal');const P=G().P;P.x=x;P.z=z;P.y=g('haut')(x,z,haut?99:g('sol0')(x,z)+.5,.1);P.yMax=P.y;P.yaw=yaw;G().cy=yaw;G().cp=.16;g('camInit')();for(let i=0;i<t*60;i++){P.hp=P.max;g('etape_')(1/60);if(i%30===0||i>t*60-4)g('peint')(1/60,1/60);}G().fade=1;}
// contrat n° c mené t secondes : le héros est posé près des gardes, frappe et pare tout seul
export function combat(c,t=5){graine(23+c);G().manuel=true;g('commence')(c,'normal');const P=G().P,e=G().L.filter(e=>e.camp===1&&e.y-g('sol0')(e.x,e.z)<1)[0]||G().L.find(e=>e.camp===1),IN=g('IN');P.x=e.x-2.6;P.z=e.z;P.y=g('haut')(P.x,P.z,e.y+.5,.1);P.yMax=P.y;P.yaw=G().cy=Math.PI/2;g('camInit')();
  for(const q of G().L)if(q.camp===1&&Math.hypot(q.x-P.x,q.z-P.z)<16)g('alerte')(q);for(let i=0;i<t*60;i++){P.hp=P.max;if(i%46===20)g('presse')('atk');g('etape_')(1/60);if(i%40===0||i>t*60-4)g('peint')(1/60,1/60);}G().fade=1;IN.my=0;}
// caméra libre autour d'un point : az tour, el hauteur, d distance
export function libre(x,y,z,az,el,d,f=.7){const c={x:x+Math.sin(az)*Math.cos(el)*d,y:y+Math.sin(el)*d,z:z+Math.cos(az)*Math.cos(el)*d,tx:x,ty:y,tz:z,fov:f,roll:0};if(c.z>-50)c.y=Math.max(c.y,g('sol0')(c.x,c.z)+.25);R().marks.n=0;for(let i=0;i<5;i++)g('render')({cam:c,focus:[G().P.x,G().P.y,G().P.z],push:G().push,slow:0,hurt:0,fade:1,signal:0,vue:0});}
export function vue(v){const m=/^(\D+)(\d?)(.*)$/.exec(v),b=+m[2]||0,n=m[1];G().manuel=true;const S=g('sol0');
  if(n==='menu'){graine();G().sel=b;g('sceneMenu')();G().state='menu';pas(80,1/60,8);ou='';return;}
  if(n==='combat'){combat(b);ou='c'+b;return;}
  const L={rue:[-27.7,-27,0,0],toit:[-8,-30,.5,1],place:[14,-9,-2.4,0],parvis:[7,24,0,0],quai:[-10,-47.5,1.7,0]};
  if(n==='toit'){const h=g('V').maisons.filter(h=>h.toit&&!h.loin&&!h.eglise&&Math.hypot(h.x-2,h.z+10)<34).sort((a,b)=>b.y-a.y)[2];L.toit=[h.x-Math.cos(h.r)*h.hx*.55,h.z+Math.sin(h.r)*h.hx*.55,h.r+Math.PI/2+.25,1];}
  if(L[n]){const q=L[n];balade(b,q[0],q[1],q[2],1.2,q[3]);ou='b'+b;return;}
  if(ou[1]!==String(b))vue('toit'+b);const P=G().P;
  if(n==='heros')libre(P.x,P.y+1.15,P.z,P.yaw+.6,.05,2.6,.62);if(n==='tete')libre(P.x,P.y+1.62,P.z,P.yaw+.5,.03,1.15,.5);if(n==='dos')libre(P.x,P.y+1.1,P.z,P.yaw+Math.PI-.5,.12,3.2,.62);
  if(n==='mur')libre(-29.3,S(-29,-20)+1.6,-20,1.2,.02,2.6,.8);if(n==='tuiles'){const h=g('V').maisons.filter(h=>h.toit&&!h.loin).sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z))[0];libre(h.x,h.y+h.rh,h.z,h.r+.9,.55,7,.8);}
  if(n==='sol')libre(5,S(5,-16)+.05,-16,.6,.35,3.6,.8);if(n==='ville')libre(6,16,10,Math.PI-.35,.18,62,.8);if(n==='mer')libre(0,3,-52,.15,.05,26,.9);if(n==='eglise')libre(7,PV()+9,44,Math.PI-.25,-.02,36,1.0);
  if(n==='soleil'){const s=R().preset.sun,l=Math.hypot(s[0],s[2]);libre(P.x,P.y+1.6,P.z,Math.atan2(-s[0]/l,-s[2]/l),-.04,5,1.0);}}
// photos de l'icône (fenêtre carrée de 1024, ?q=ultra) : le héros aux lames croisées, puis le même décor sans lui ; outils/logo.py les assemble
export function icone(h=2){vue('menu'+h);const P=G().P,cv=document.getElementById('c');P.yaw-=.40;P.base=g('pose')(g('REST_P'),{hp:[0,-.04,.02],hr:[.04,.05,0],sp:[.10,.04,0],rh:[-.22,-.02,.34],w:[.74,.66,.08],e:[.5,-.6,.6],lh:[.25,-.02,.36],n:[-.78,.62,.05],rf:[-.17,0,-.08],lf:[.15,0,.10],hd:[.17,-.06]});P.deux=true;P.look=0;for(let i=0;i<60;i++)P.animate(1/60);
  const v=[P.x-.02*Math.cos(P.yaw),P.y+1.50,P.z+.02*Math.sin(P.yaw),P.yaw,-.10,1.50,.62];g('peint')(1/60,0);libre(...v);const A=cv.toDataURL('image/png');P.y-=60;P.animate(1/60);g('peint')(1/60,0);libre(...v);return[A,cv.toDataURL('image/png')];}
const PV=()=>g('PARVIS').y;
export async function planche(vues,{cote=2,l=960}={}){const cv=document.getElementById('c'),h=Math.round(l*innerHeight/innerWidth),C=document.createElement('canvas');C.width=l*cote;C.height=h*Math.ceil(vues.length/cote);const x=C.getContext('2d');
  for(let i=0;i<vues.length;i++){vue(vues[i]);x.drawImage(cv,(i%cote)*l,Math.floor(i/cote)*h,l,h);}
  for(const e of[...document.body.children])e.style.display='none';document.body.style.cssText='margin:0;background:#000;overflow:hidden';C.style.cssText='position:static;width:100vw;height:auto;display:block';document.body.append(C);const X=g('GLX'),M={gl:g('gl').getError(),image:[cv.width,cv.height],niveau:R().tier,dessins:X.calls,tri:Math.round(X.tris)};
  if(R().e&&R().e.oeil){const q=new Float32Array(4),L=g('gl'),E=R().e;L.bindFramebuffer(L.FRAMEBUFFER,E.oeil[E.n&1?0:1].f);L.readPixels(0,0,1,1,L.RGBA,L.FLOAT,q);M.oeil=q[0].toFixed(2);}return M;}
// durée d'une image (ms), processeur compris : plusieurs images d'affilée, puis on attend que la puce ait fini
export async function mesure(vues,n=8){const gl=g('gl'),p=new Uint8Array(4),M={},fini=()=>{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);};R().scale=1;
  for(const v of vues){vue(v);fini();const T=[],Cc=[];for(let k=0;k<3;k++){const t=performance.now();for(let i=0;i<n;i++)g('peint')(1/60,1/60);Cc.push((performance.now()-t)/n);fini();T.push((performance.now()-t)/n);}M[v]=[T.sort((a,b)=>a-b)[1],Cc.sort((a,b)=>a-b)[1]].map(q=>Math.round(q*10)/10);}M.image=[gl.canvas.width,gl.canvas.height];M.niveau=R().tier;return M;}
// ce que coûte chaque partie de l'image (ms) : on refait la même image sans elle
export async function detail(v,noms,n=6){const gl=g('gl'),P=R().P,p=new Uint8Array(4);let cur=null,sauf=null;const o={};const up=gl.useProgram;gl.useProgram=function(q){cur=q;return up.call(gl,q);};
  for(const k of['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){o[k]=gl[k];gl[k]=function(...a){if(sauf&&sauf.has(cur))return;return o[k].apply(gl,a);};}
  const fini=()=>{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);},t=()=>{const T=[];for(let k=0;k<3;k++){const t0=performance.now();for(let i=0;i<n;i++)g('peint')(1/60,1/60);fini();T.push((performance.now()-t0)/n);}return T.sort((a,b)=>a-b)[1];};
  vue(v);fini();t();const M={tout:+t().toFixed(1)};for(const k of noms){sauf=new Set(k.split('+').map(x=>P[x].p||P[x]));M[k]=+(M.tout-t()).toFixed(1);}sauf=null;M.fin=+t().toFixed(1);return M;}
