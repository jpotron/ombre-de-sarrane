// parcours complet avec de vrais appuis : réglages, contrat, manche, vue, boutons, pause, reprise, défaite, recommencer, menu
export async function doigts(){const g=window.__G,G=g('G'),dodo=ms=>new Promise(r=>setTimeout(r,ms)),R=[],q=s=>document.querySelector(s);window.ER=window.ER||[];addEventListener('error',e=>ER.push(e.message));
  const ev=(el,t,x,y,id)=>el.dispatchEvent(new PointerEvent(t,{pointerId:id,pointerType:'touch',clientX:x,clientY:y,bubbles:true,cancelable:true,isPrimary:id===1})),W=innerWidth,H=innerHeight,z=q('#zone');
  const appui=async(s,ms=60)=>{const b=q(s),r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,h=document.elementFromPoint(x,y);if(!(h===b||b.contains(h)))R.push(s+' caché par '+(h&&(h.id||h.className)));ev(b,'pointerdown',x,y,7);await dodo(ms);ev(b,'pointerup',x,y,7);};
  const attend=async(f,ms)=>{for(let t=0;t<ms&&!f();t+=50)await dodo(50);return f();};
  for(const b of document.querySelectorAll('[data-ouvre]')){b.click();await dodo(80);R.push('volet '+document.body.dataset.v);b.click();}
  q('#contrats button,#contrats li,#contrats>*').click();q('#jouer').click();R.push('jeu '+await attend(()=>G.state==='jeu',9000));await dodo(600);
  const P=G.P,x0=P.x,z0=P.z,c0=G.cy;ev(z,'pointerdown',W*.18,H*.75,1);ev(z,'pointermove',W*.18,H*.75-70,1);await dodo(1500);R.push('marche '+Math.hypot(P.x-x0,P.z-z0).toFixed(1)+' m');
  ev(z,'pointerdown',W*.6,H*.4,2);ev(z,'pointermove',W*.6+80,H*.4,2);await dodo(200);R.push('vue '+(G.cy-c0).toFixed(2));ev(z,'pointerup',W*.6+80,H*.4,2);
  const y0=P.y;let h=0;const s=setInterval(()=>h=Math.max(h,P.y-y0),16);await appui('#bS');await dodo(900);clearInterval(s);R.push('saut '+h.toFixed(2));ev(z,'pointerup',W*.18,H*.75-70,1);await dodo(300);
  for(const b of['#bA','#bK','#bE','#bP','#bD','#bF','#bG']){const a=P.clip,m=P.mode;await appui(b,140);let ok=false;await attend(()=>ok=ok||P.clip!==a||P.mode!==m||P.gw>.2,500);R.push(b+(ok?' ok':' rien'));await dodo(500);}
  if(q('#jeu')===null&&document.body.dataset.s!=='jeu')R.push('écran '+document.body.dataset.s);
  q('#bPause').click();await dodo(300);R.push('pause '+G.state+' '+document.body.dataset.s);const t0=G.time;await dodo(300);R.push('figé '+(G.time===t0));q('#reprendre').click();await dodo(300);R.push('reprise '+G.state);
  P.hp=.5;P.reg=0;const e=G.L.find(e=>e.camp===1&&!e.dead);P.x=e.x+1.2;P.z=e.z;P.y=e.y;g('alerte')(e);R.push('défaite '+await attend(()=>{if(G.state==='jeu'&&P.hp>.5)P.hp=.5;return G.state==='perdu'},16000));await attend(()=>document.body.dataset.s==='fin',6000);R.push('écran '+document.body.dataset.s+' « '+q('#fT').textContent+' »');
  q('#rejouer').click();R.push('rejoue '+await attend(()=>G.state==='jeu',6000)+' vie '+G.P.hp);await dodo(500);const d=Math.hypot(G.cam.x-G.P.x,G.cam.y-G.P.y,G.cam.z-G.P.z);R.push('caméra à '+d.toFixed(1)+' m');
  q('#bPause').click();await dodo(200);q('#pause .versmenu').click();await dodo(700);R.push('menu '+G.state,'gl '+g('gl').getError(),'niveau '+g('R').tier+' finesse '+(+g('R').scale).toFixed(2),...ER);return R;}
