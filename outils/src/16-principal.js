// ============================================================
// BOUCLE PRINCIPALE ET CHARGEMENT
// ============================================================
const PIX1=new Uint8Array(4);
// coût réel d'une image, attente de l'écran exclue : lire un pixel oblige la puce graphique à finir
function finit(){gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,PIX1)}
function cout(n){let m=1e9;for(let i=0;i<n;i++){const t=performance.now();peint(.016,.016);finit();const d=performance.now()-t;if(i>1)m=min(m,d);if(i&&d>90)return d}return m}
// réglage automatique : on dessine quelques images du menu et on choisit d'après leur coût
function etalonne(){let c=cout(7),t='moyen';if(c<7)t='haut';else if(c>24)t='bas';if(t!=='moyen')setTier(t);if(t==='bas')c=cout(6);R.scale=t==='haut'?1:clamp(sqrt(13.5/c),.55,1);R.autoTier=t;R.cout=c;R.eclaire=R.preset.id;PERF.reset()}
function qualite(v){R.auto=v==='auto';const t=R.auto?(R.autoTier||'moyen'):v;R.scale=1;PERF.reset();setTier(t);R.eclaire=R.preset.id}
const PERF={n:0,s:0,a:0,cool:0,base:16.7,sonde:0,c:0,k:0,pause:8,vu:0,monte:0,reset(){this.monte=0;this.n=this.s=this.k=0;this.pause=8;this.cool=2;this.base=16.7;this.sonde=0},
 // cadence sur 36 images ; si elle baisse, ou de temps en temps pour regagner en netteté, on mesure trois images
 add(ms,dt){this.cool-=dt;if(ms>120)return;this.n++;this.s+=ms;if(this.n<36)return;const a=this.s/this.n;this.n=this.s=0;this.a=R.ms=a;if(a<this.base*.8)this.base=max(16.7,a);if(this.cool>0||this.sonde)return;
  if(R.auto&&R.tier==='moyen'&&R.scale>.99&&G.state==='menu'&&this.vu<3&&a<=this.base*1.13){this.vu++;this.monte=1;this.sonde=3;this.c=1e9;return}
  if(a>this.base*1.13||R.scale<.99&&++this.k>=this.pause){this.k=0;this.sonde=3;this.c=1e9}},
 // coût réel trouvé : est-ce le jeu qui est trop lourd, ou l'écran qui plafonne (économie d'énergie, onglet bridé) ?
 mesure(ms){this.c=min(this.c,ms);if(--this.sonde)return;const c=R.cout=this.c,b=this.base,lent=this.a>b*1.13;
  if(this.monte){this.monte=0;if(c<7&&G.state==='menu'){R.autoTier='haut';setTier('haut');R.eclaire=R.preset.id;this.cool=2.5}else this.cool=1.5;return}
  if(!lent){if(c<b*.62){R.scale=min(1,R.scale*clamp(sqrt(b*.74/c),1.04,1.15));this.cool=1.5;this.pause=3}else this.pause=min(60,this.pause*2);return}
  if(c<b*.80){this.base=max(16.7,this.a);this.cool=2;this.pause=2;return}
  this.pause=16;if(R.scale>.56){R.scale=max(.55,R.scale*clamp(sqrt(b*.74/c),.72,.95));this.cool=.8}else if(R.auto&&R.tier!=='bas'){R.autoTier=R.tier==='haut'?'moyen':'bas';setTier(R.autoTier);R.eclaire=R.preset.id;R.scale=.8;this.cool=2.5}else this.cool=8}};
function etape_(reel){G.rt+=reel;const st=G.state,P=G.P;let ts=1;if(G.stop>0){G.stop-=reel;ts=.05}if(G.cine>0){G.cine-=reel;ts*=lerp(.34,1,1-smooth(0,.25,G.cine))}
  G.slowV=damp(G.slowV,G.cine>.1?.55:0,8,reel);G.hurt=max(P&&P.hp<30&&!P.dead&&st==='jeu'?.22+.10*sin(G.rt*5):0,G.hurt-reel*1.3);G.fade=min(1,G.fade+reel*1.5);const dt=min(reel*ts,.045);R.time+=dt;G.time+=dt;
  for(let i=DIFFERE.length-1;i>=0;i--){const d=DIFFERE[i];d[0]-=dt;if(d[0]<=0){DIFFERE.splice(i,1);d[1]()}}
  if(st==='jeu'||st==='gagne'||st==='perdu'){if(st==='jeu'){G.stats.t+=reel;if(G.comboT>0){G.comboT-=dt;if(G.comboT<=0)G.combo=0}}
    if(st!=='gagne')joueur(dt,reel);else{P.ix=P.iz=P.iv=0;P.gw=0;if(G.duo){avance(P,dt);duoTick(dt)}else{avance(P,dt);physique(P,dt);if(P.mode==='air')P.base=BASES.airD;else if(P.mode==='sol'){P.base=P.sorti?BASES.lame:BASES.calme;G.finT+=dt;if(G.finT>1.6)P.sorti=false}}}
    if(st==='jeu'){tours(dt);traque(dt)}projTick(dt);fumTick(dt);for(const e of G.L.slice())if(e!==P)ia(e,dt);separe();if(st==='jeu')contratTick(dt)}
  G.signal=damp(G.signal,G.sigV||0,1.2,dt);
  let morts=0;for(let i=G.L.length-1;i>=0;i--){const e=G.L[i];if(e.gone){libere(e);continue}if(e.dead&&e!==P&&(++morts>9&&D3(e,P)>14||e.deadT>50&&D3(e,P)>18)){libere(e)}}
  const c=G.cam;for(const e of G.L){const d=hypot(e.x-c.x,e.z-c.z);e.vis=d<30;e.sk=(e.sk||0)+dt;if(e===P||d<34||(G.fr+e.id)%3===0){e.animate(min(e.sk,.1));e.sk=0}}
  ambiance(dt,reel);partsTick(dt);return dt}
let ECL=6;
function ambiance(dt,reel){const pr=R.preset;R.flash=max(0,R.flash-reel*(R.flash>.5?6:2.4));if(pr.rain&&G.state!=='pause'){ECL-=dt;if(ECL<=0){ECL=rnd(6,15);R.flash=rnd(.6,1.4);setTimeoutJeu(.09,()=>{R.flash=max(R.flash,rnd(.6,1.2))});const d=rnd(.4,2);setTimeoutJeu(d,()=>play('thunder',rnd(.5,1)*(1.2-d*.3),null))}
    // la pluie rebondit autour du héros
    const P=G.P;if(P)for(let i=0;i<3;i++){const x=P.x+rnd(-6,6),z=P.z+rnd(-6,6),y=haut(x,z,P.y+3);part(6,x,y+.02,z,rnd(-.3,.3),rnd(.6,1.3),rnd(-.3,.3),.16,rnd(.012,.022))}}
  // oiseaux qui s'envolent devant le coureur
  const P=G.P;if(P&&G.state==='jeu'&&pr.nuit<.8&&!pr.rain&&P.iv>5&&P.y-sol0(P.x,P.z)>5&&rnd()<dt*.35){const x=P.x+sin(P.yaw)*9+rnd(-2,2),z=P.z+cos(P.yaw)*9+rnd(-2,2),y=haut(x,z,P.y+3);if(y>P.y-3)for(let i=0;i<7;i++){const a=P.yaw+rnd(-1.2,1.2),s=rnd(3,6);part(7,x+rnd(-1,1),y+.2,z+rnd(-1,1),sin(a)*s,rnd(2.4,4.2),cos(a)*s,rnd(3,5),rnd(.10,.14))}}}
function peint(reel,dt){void dt;L0N=0;const c=G.cam,P=G.P;for(const a of R.chars)for(const b of a)b.n=0;for(const b of R.shad)b.n=0;for(const k in R.rigid)R.rigid[k].n=0;R.marks.n=0;camera(reel);const fx=c.tx-c.x,fz=c.tz-c.z,fl=1/(hypot(fx,fz)||1),px=G.push;px.fill(0);for(let i=0;i<8;i++)px[i*4+1]=-99;
  const L=G.L.slice().sort((a,b)=>(a===P?-1:D3(a,c))-(b===P?-1:D3(b,c)));let k=0;for(const e of L){const d=D3(e,c);if(k<8&&d<30){px[k*4]=e.x;px[k*4+1]=e.y;px[k*4+2]=e.z;px[k*4+3]=e.h>.3||e.mode==='air'||e.mode==='mur'?0:e.dead?.7:.9;k++}
    const f=(e.x-c.x)*fx*fl+(e.z-c.z)*fz*fl;if(f<-3)continue;if(d>85)continue;if(e!==P)e.cache=d<.8;dessine(e,c);if(e.fil)dessineFil(e);if(G.state!=='jeu'||e.camp!==1||e.dead)continue;const top=e.y+e.scale*2.08;
    if(e.hpT>0&&!e.T.chef&&!e.figé)mark(e.x,top,e.z,20,0,max(0,e.hp/e.max),max(0,e.hp/e.max)+clamp(e.hpT-2.6)*.3,1);
    const cl=e.clip;if(e.et==='chasse'&&cl&&cl.hit.length&&!cl.par&&e.ct<cl.hit[0]&&e.tele){const l=cl.hit[0]-.10,u=e.ct<l?e.ct/l*(1-.10/e.tele):1-.1/e.tele+(e.ct-l)/.1*(.1/e.tele),re=(1-u)*e.tele;mark(e.x,top+.24,e.z,e.rouge?25:re<G.diff.par?23:19,2,smooth(0,.15,u),u,e.rouge?2:re<G.diff.par?1:0)}
    else if((e.et==='veille'&&e.vu>.03||e.et==='doute')&&d<32)mark(e.x,top+.25,e.z,15,3,1,clamp(e.vu),0)}
  dessineProj();if(G.state==='jeu'&&!P.dead){if(G.foinC){const f=G.foinC;mark(f.x,f.y+1.9,f.z,13,5,.9,0,0)}if(G.grC&&!P.combat){const q=G.grC;mark(q.p[0],q.w.yb+.25,q.p[2],10,6,.95,0,0)}if(P.combat&&G.jC&&!G.ctx&&!G.jC.dead){const v=G.jC;mark(v.x,v.y+1.15,v.z,8,6,.55,0,0)}if(P.mode==='mur'&&G.prC){const q=G.prC;mark(q[0],q[1],q[2],7,6,.75,0,0)}const C=G.ctx;if(C&&!C.v.dead)mark(C.v.x,C.v.y+1.25,C.v.z,9,6,.85,0,0);const m=G.m;let b=null;if(m.but)b=[m.but[0],m.but[1]+1.3,m.but[2]];else if(m.v&&!m.v.dead&&(m.v.et!=='chasse'||D3(m.v,P)>9))b=[m.v.x,m.v.y+2.75,m.v.z];if(b){const d=hypot(b[0]-P.x,b[1]-P.y,b[2]-P.z);mark(...b,12,5,.92,0,0);UI.set('di',round(d),v=>{$('#dist').textContent=v+' m'})}else UI.set('di','',()=>{$('#dist').textContent=''})}
  trailTick();render({cam:c,focus:[P.x,P.y,P.z],push:px,slow:G.slowV,hurt:clamp(G.hurt),fade:G.fade,signal:G.signal,vue:G.state==='jeu'?1:0})}
let lastT=0;G.fr=0;
function frame(t){requestAnimationFrame(frame);if(G.manuel)return;const ms=t-lastT;if(ms<10)return;lastT=t;const reel=clamp(ms/1000,.001,.05);if(G.state==='pause'||G.state==='charge')return;G.fr++;const t0=performance.now(),dt=etape_(reel);peint(reel,dt);if(PERF.sonde){finit();PERF.mesure(performance.now()-t0)}PERF.add(ms,reel);UI.hud();audioTick(G.state==='menu'?'menu':G.state!=='jeu'?'calme':G.nb>0?'combat':document.body.dataset.a==='1'?'soupcon':'calme',G.slowV)}
function unpackWarriors(buf){const h=new Uint32Array(buf,0,2),hd=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,h[0])));let o=8+h[0];o+=(4-o%4)%4;const base=o;
  return hd.map(a=>a.map(m=>{const n=m.n,p=new Int16Array(buf,base+m.o,n*3),q=new Uint8Array(buf,base+m.o+n*6,n*16),out=new ArrayBuffer(n*VSIZE),f=new Float32Array(out),u=new Uint8Array(out);for(let i=0;i<n;i++){f[i*7]=p[i*3]/12000;f[i*7+1]=p[i*3+1]/12000;f[i*7+2]=p[i*3+2]/12000;u.set(q.subarray(i*16,i*16+16),i*28+12)}return uploadRaw(out,new Uint16Array(buf,base+m.io,m.ni),n)}))}
function uploadRaw(buf,idx,n){const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,buf,gl.STATIC_DRAW);gl.vertexAttribPointer(0,3,gl.FLOAT,false,VSIZE,0);gl.vertexAttribPointer(1,4,gl.BYTE,true,VSIZE,12);gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,VSIZE,16);gl.vertexAttribIPointer(3,4,gl.UNSIGNED_BYTE,VSIZE,20);gl.vertexAttribPointer(4,4,gl.UNSIGNED_BYTE,true,VSIZE,24);for(let i=0;i<5;i++)gl.enableVertexAttribArray(i);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);gl.bindVertexArray(null);return{vao,n:idx.length,it:gl.UNSIGNED_SHORT,is:2,verts:n}}
async function charge(){const bar=v=>{$('#jauge').style.transform=`scaleX(${v})`},souffle=()=>new Promise(r=>setTimeout(r,0)),dit=t=>{$('#chargeT').textContent=t};
  R.wantLow=store.get('qual','auto')==='bas';preparePools();buildPrograms();bar(.04);await souffle();initTargets();noiseTexture();for(const p of detailTexture()){bar(.04+p*.10);await souffle()}
  const sons=fetch('donnees/sons.bin').then(r=>r.ok?r.arrayBuffer():0).then(b=>{if(b)lireSons(b)}).catch(()=>{});dit('Les gens de Sarrane…');
  try{await caches.delete('sarrane-lourd-1')}catch(e){} // anciens personnages gardés hors ligne
  let W=null;try{const r=await fetch('donnees/personnages.bin');if(r.ok){const b=await r.arrayBuffer();if(b.byteLength>1e5)W=unpackWarriors(b)}}catch(e){}bar(.34);if(!W){W=[];for(let i=0;i<ARCH.length;i++){const g=buildWarrior(ARCH[i]);let r;while(!(r=g.next()).done)await souffle();W.push(r.value.map(q=>q.upload()));bar(.14+.2*(i+1)/ARCH.length)}}
  R.war=W;const wg=weaponGeos();R.wm={};for(const k in wg)R.wm[k]=wg[k].upload();dit('On pose les tuiles, on ouvre les volets…');await souffle();construireVille();bar(.50);await souffle();monteVille();carteHauteurs();R.cote=coteMesh();R.eau=simpleVAO(new Float32Array([-1500,-1500,1500,-1500,-1500,-50.2,1500,-50.2]),2);bar(.60);dit('Le luth s’accorde…');await souffle();
  await sons;let k=0;for(const _ of synthAll()){bar(.60+.22*min(1,k++/22));await souffle()}for(let i=0;i<GLX.progs.length;i++){finish(GLX.progs[i]);if(i%4===3){bar(.82+.12*i/GLX.progs.length);await souffle()}}
  G.sel=store.get('ouvert',0);majMenu();R.preset=PRESETS[CONTRATS[G.sel].pre];const vq=store.get('qual','auto');qualite(vq);bar(.96);await souffle();sceneMenu();if(vq==='auto')etalonne();else cout(2);bar(.99);await souffle();G.state='menu';G.ready=true;bar(1);UI.show('menu');lastT=performance.now();requestAnimationFrame(frame)}
if('serviceWorker'in navigator&&location.hostname.endsWith('.github.io'))navigator.serviceWorker.register('sw.js').catch(()=>{});
if(!gl){$('#erreur').hidden=false;$('#erreur p').textContent='Ce navigateur ne propose pas WebGL2, nécessaire au moteur 3D.'}
else{commandes();charge().catch(e=>{console.error(e);$('#erreur').hidden=false;$('#erreur p').textContent='Le moteur 3D n’a pas pu démarrer. '+String(e.message||e).slice(0,300)})}
