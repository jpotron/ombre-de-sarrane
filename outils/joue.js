// joueur automatique : joue un contrat avec les commandes du jeu, image par image, et rend un compte rendu
export async function joue(i,diff='normal',T=240,o={}){const g=window.__G,G=g('G'),IN=g('IN'),gl=g('gl'),dodo=ms=>new Promise(r=>setTimeout(r,ms));window.ER=window.ER||[];
  addEventListener('error',e=>ER.push(e.message));const J={i,aides:0,modes:{},etapes:[],gl:0,nan:0,morts:0};
  G.selD=diff;G.sel=i;g('store').set('ouvert',4);g('lancer')(i);for(let k=0;k<200&&G.state!=='jeu';k++)await dodo(50);G.manuel=true;await dodo(60);
  let t=0,bloc=0,px=0,pz=0,py=0,ref=0,att=0,cote=0,best=1e9,bt=0,et=-2,n=0,cy=null,perche=0;const pas=1/60,press=a=>g('presse')(a);const h0=performance.now();
  const ang=(x,z)=>Math.atan2(x-G.P.x,z-G.P.z);
  while(t<T&&G.state==='jeu'){const P=G.P,m=G.m;t+=pas;n++;att-=pas;IN.mx=IN.my=0;IN.pare=false;J.modes[P.mode]=(J.modes[P.mode]||0)+1;
    if(m.i!==et){et=m.i;J.etapes.push([et,+t.toFixed(1),J.aides]);best=1e9;bt=t;}
    if(![P.x,P.y,P.z,P.yaw,G.cam.x,G.cam.y,G.cam.z].every(Number.isFinite)){J.nan++;break;}
    // face à un garde trop haut ou trop bas pour être touché : on court vers lui et on saute, comme un joueur
    const L0=P.lock,haut0=P.combat&&L0&&Math.abs(L0.y-P.y)>1.05;perche=haut0?perche+pas:Math.max(0,perche-pas*.5);
    if(G.duo){}
    else if(perche>1.5&&P.combat&&P.mode==='sol'){G.cy=ang(L0.x,L0.z)+(perche>5?Math.sin(t)*2:0);IN.my=1;if(att<=0){press('saut');att=.7;}bt=t;}
    else if(o.joueur&&P.combat&&P.mode==='sol'){o.joueur.combat(pas);bt=t;}
    else if(P.combat&&P.mode==='sol'&&!o.fuit){let menace=null;for(const e of G.L){const c=e.clip;if(e.camp===1&&!e.dead&&c&&c.hit&&c.hit.length&&!c.par&&e.ct<c.hit[0]&&Math.hypot(e.x-P.x,e.z-P.z)<4&&c.hit[0]-e.ct<.24)menace=e;}
      if(menace){if(menace.rouge){if(att<.2){press('esq');att=.4;}}else{IN.pare=true;if(att<.2){press('pare');att=.3;}}}
      else if(att<=0){const L=P.lock;if(L&&Math.hypot(L.x-P.x,L.z-P.z)>2.4){G.cy=ang(L.x,L.z);IN.my=.7;}press(n%7===0?'pied':n%11===0?'lourd':'atk');att=.34;}
      bt=t;}
    else{let c=m.but?m.but.slice():m.v&&!m.v.dead?[m.v.x,m.v.y,m.v.z]:null;if(!c){let d=1e9;for(const e of G.L)if(e.camp===1&&!e.dead){const q=Math.hypot(e.x-P.x,e.z-P.z);if(q<d){d=q;c=[e.x,e.y,e.z];}}}
      if(i===3&&et===0){let d=1e9;for(const e of G.L)if(e.camp===1&&!e.dead){const q=Math.hypot(e.x-P.x,e.z-P.z)+Math.abs(e.y-P.y)*5;if(q<d){d=q;c=[e.x,e.y,e.z];}}}
      if(!c)c=[P.x+10*Math.sin(t*.2),P.y,P.z+10];
      const d=Math.hypot(c[0]-P.x,c[2]-P.z)+Math.abs(c[1]-P.y);if(d<best-.6){best=d;bt=t;}
      if(P.mode==='mur'){IN.my=1;if(att<=0&&n%50===0){press('saut');att=.5;}if(n%97===0)cote=cote?0:(n%2?1:-1);IN.mx=cote*.6;}
      else if(P.mode==='foin'){if(att<=0){press('saut');att=.6;}}
      else{if(cy!==null&&t<cy[1])G.cy=cy[0];else{cy=null;G.cy=ang(c[0],c[2]);}IN.my=Math.hypot(c[0]-P.x,c[2]-P.z)<1.2?.5:1;
        if(P.mode==='sol'&&m.v&&!m.but&&d<2.3&&att<=0){press('atk');att=.4;}
        if(n%20===0){const v=Math.hypot(P.x-px,P.z-pz)+Math.abs(P.y-py);px=P.x;pz=P.z;py=P.y;if(v<.35&&P.mode==='sol'){bloc++;if(att<=0){press(G.grC&&bloc%2?'grap':'saut');att=.5;}if(bloc%4===3)cy=[G.cy+(bloc%8===3?1.3:-1.3),t+1.2];}}
        if(G.grC&&(c[1]-P.y>3||i===0&&et===0)&&att<=0&&P.mode==='sol'){press('grap');att=1;}}
      if(t-bt>(o.patience||14)&&P.mode!=='act'){J.aides++;bt=t;best=1e9;const y=c[1];const r=m.but?0:3.2,a=n%6;const X=c[0]+Math.sin(a)*r,Z=c[2]+Math.cos(a)*r;P.x=X;P.z=Z;P.y=g('haut')(X,Z,y+1.2,.1);P.yMax=P.y;P.vx=P.vy=P.vz=0;P.mode='sol';P.m=null;P.act=null;}}
    g('etape_')(pas);if(n%(o.peint||24)===0){g('peint')(pas,pas);g('UI').hud();const e=gl.getError();if(e)J.gl++;}else g('camera')(pas);
    if(n%120===0)await dodo(0);if(performance.now()-h0>(o.max||48000)){J.long=1;break;}}
  J.t=+t.toFixed(1);J.etat=G.state;J.pv=G.P.hp|0;J.stats=G.stats;for(const k in J.modes)J.modes[k]=+(J.modes[k]/60).toFixed(1);for(const k in J.stats)J.stats[k]=Math.round(J.stats[k]);J.ER=ER;J.reel=Math.round(performance.now()-h0);
  G.manuel=false;await dodo(o.fin||2500);J.ecran=document.body.dataset.s;return J;}
