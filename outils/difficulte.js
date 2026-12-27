// Mesure de la difficulté : des joueurs simulés, avec des réflexes et des oublis humains, se battent des dizaines de fois. Se sert de essai.html (node outils/assembler.mjs essai).
//   const d=await import('/outils/difficulte.js'); await d.duels('normal','moyen',3,40)      combats de rue : nombre de gardes, nombre d'essais
//   await d.contrat(3,'normal','moyen')                                                      un contrat entier (0 à 3)
const g=n=>window.__G(n),G=()=>g('G'),dodo=ms=>new Promise(r=>setTimeout(r,ms));
// voit : chance de remarquer un coup qui arrive ; ec : imprécision du geste (s) ; cad : temps entre deux appuis ; pied : part de coups de pied ; dague : lance une dague de loin
export const PROFILS={martele:{voit:.12,rouge:.12,ec:.10,cad:.30,pied:0,dague:0},debutant:{voit:.40,rouge:.35,ec:.10,cad:.42,pied:.05,dague:0},moyen:{voit:.68,rouge:.62,ec:.085,cad:.36,pied:.12,dague:.3},bon:{voit:.88,rouge:.85,ec:.065,cad:.31,pied:.20,dague:.5}};
export function graine(a){Math.random=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
const norm=()=>{let s=0;for(let i=0;i<6;i++)s+=Math.random();return(s-3)/.707;},dans=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z),ecart=a=>{a%=2*Math.PI;if(a>Math.PI)a-=2*Math.PI;if(a<-Math.PI)a+=2*Math.PI;return Math.abs(a);};
const reste=e=>{const c=e.clip,l=c.hit[0]-.10;return e.ct<l?(l-e.ct)/(l/Math.max(.12,e.tele-.10))+.1:c.hit[0]-e.ct;};
export class Joueur{constructor(nom){this.p=PROFILS[nom];this.att=0;this.vus=new Map();this.tient=0;}
  // une décision par image de combat ; rend vrai s'il s'occupe du combat
  combat(dt){const P=G().P,IN=g('IN'),p=this.p,A=g('presse');this.att-=dt;this.tient-=dt;IN.pare=this.tient>0;if(G().duo||P.dead)return true;if(!P.combat||P.mode!=='sol')return false;
    let geste=null,proche=9;for(const e of G().L){if(e.camp!==1||e.dead)continue;const c=e.clip;if(!c||!c.hit.length||c.par||!e.tele||e.ct>=c.hit[0]||Math.hypot(e.x-P.x,e.z-P.z)>4.6){this.vus.delete(e);continue;}
      let v=this.vus.get(e);if(!v||v.c!==c||e.ct<v.ct){const hors=ecart(dans(P,e)-G().cy)>.95;v={c,ok:Math.random()<(e.rouge?p.rouge:p.voit)*(hors?.6:1),quand:(e.rouge?.20:.17)+norm()*p.ec,fait:0};this.vus.set(e,v);}v.ct=e.ct;const r=reste(e);
      if(v.ok&&!v.fait){proche=Math.min(proche,r);if(r<=v.quand){v.fait=1;geste=e.rouge?'esq':'pare';}}}
    if(geste){if(geste==='pare'){this.tient=.18;IN.pare=true;}A(geste);this.att=.30;return true;}
    const L=P.lock;IN.mx=0;IN.my=0;if(L){const d=Math.hypot(L.x-P.x,L.z-P.z);let a=dans(P,L)-G().cy;a=Math.atan2(Math.sin(a),Math.cos(a));G().cy+=a*Math.min(1,dt*4);if(d>2.3)IN.my=.7;
      if(P.hp<38&&P.fumees>0&&Math.random()<dt*1.5&&this.p.voit>.3){A('fumee');this.att=.6;return true;}
      if(proche<.42)return true; // il attend le coup qu'il a vu venir
      if(this.att<=0&&d<4.2){A(Math.random()<p.pied?'pied':Math.random()<.10?'lourd':'atk');this.att=Math.max(.16,p.cad+norm()*.08);}}
    return true;}}
export function pose(n,diff,types){const g_=G();g_.manuel=true;g_.heure=0;g('commence')(4,diff);for(const e of g_.L.slice())if(e!==g_.P)g('libere')(e);const P=g_.P;P.x=4;P.z=-16;P.y=g('haut')(4,-16,g('sol0')(4,-16)+.5,.1);P.yMax=P.y;g('camInit')();
  const T=types||['garde','garde','pique','garde','garde','pique'];for(let i=0;i<n;i++){const a=i/n*6.283+.4,e=g('nouvelEnnemi')(T[i%T.length],4+Math.sin(a)*5,-16+Math.cos(a)*5,{rue:1});if(e)g('alerte')(e,false);}}
export async function duels(diff,profil,n,essais=40,types,renfort=false){const S={gagne:0,pv:0,t:0,coups:0};const c4=g('CONTRATS')[4];c4.sansRenfort=!renfort;
  for(let k=0;k<essais;k++){graine(1000*n+k*17+3);pose(n,diff,types);const P=G().P,J=new Joueur(profil);let t=0,perte=0,h=P.hp,m=0;while(t<100){J.combat(1/60);g('etape_')(1/60);g('camera')(1/60);t+=1/60;if(P.hp<h-.01){perte+=h-P.hp;if(h-P.hp>3)S.coups++;}h=P.hp;if(P.dead)break;m=g('vivants')().length;if(!m)break;if(G().state!=='jeu')break;}
    if(!P.dead&&!m)S.gagne++;S.pv+=perte;S.t+=t;for(const q of g('vivants')())if(!q)break;if(k%4===3)await dodo(0);}
  c4.sansRenfort=false;return{victoires:Math.round(S.gagne/essais*100)+' %',pvPerdus:Math.round(S.pv/essais),coupsRecus:+(S.coups/essais).toFixed(1),duree:+(S.t/essais).toFixed(1)};}
export async function contrat(i,diff,profil,essais=6){const{joue}=await import('./joue.js'),S={gagne:0,t:0,aides:0,vus:0,morts:0};for(let k=0;k<essais;k++){graine(77+k*31+i*7);const J=await joue(i,diff,300,{joueur:new Joueur(profil),max:200000,fin:0,peint:1e9});if(J.etat==='gagne')S.gagne++;S.t+=J.t;S.aides+=J.aides;S.vus+=J.stats.vus;S.morts+=J.stats.morts;if(J.ER.length||J.nan)S.erreurs=J.ER;}return{victoires:S.gagne+'/'+essais,duree:Math.round(S.t/essais),ennemisTues:+(S.morts/essais).toFixed(1),repere:+(S.vus/essais).toFixed(1),aides:+(S.aides/essais).toFixed(1),erreurs:S.erreurs};}
