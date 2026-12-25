// ============================================================
// ARMES : sabre et dague du héros, épée des gardes, hallebarde, espadon
// ============================================================
const WOODC=[.46,.33,.21],IRONC=[.62,.64,.67],LAITON=[.80,.62,.32];const ARMES=['sabre','dague','epee','pique','espadon','fourreau','corde','crochet'];
function weaponGeos(){const O={},wrap=(G,y0,y1,r,n=5,c=[.24,.15,.09])=>{for(let i=0;i<n;i++){const y=lerp(y0,y1,(i+.5)/n),h=(y1-y0)/n*.46;G.tube([[[0,y-h,0],r],[[0,y,0],r*1.12],[[0,y+h,0],r]],8,c,MAT.LEATHER,.9,false)}};
  const courbe=(y,L,k)=>-k*pow(clamp((y-.1)/L),2); // le dos de la lame recule vers la pointe
  {const G=new Geo(),L=.76,N=14;G.tube([[[0,-.085,.004],.015],[[0,.075,0],.0145]],8,[.18,.13,.10],MAT.LEATHER);wrap(G,-.08,.07,.0150,6,[.50,.27,.16]);G.box([0,.092,0],[.013,.012,.058],LAITON,MAT.GOLD);G.tube([[[0,-.095,.002],.018],[[0,-.112,.002],.021],[[0,-.125,.002],.010]],8,LAITON,MAT.GOLD);
   G.tube([[[0,.09,.055],.007],[[0,.05,.075],.007],[[0,-.03,.070],.0065],[[0,-.09,.030],.006]],6,LAITON,MAT.GOLD); // garde en arc devant les doigts
   // lame courbe en ruban : dos épais, tranchant fin, pointe effilée
   for(const s of[1,-1]){let pv=null;for(let i=0;i<=N;i++){const u=i/N,y=.105+L*u,c=courbe(y,L,.115),w=lerp(.034,.026,u)*(u>.84?sqrt(max(0,(1-u)/.16)):1),dos=c-w*.45,mi=c-w*.10,fil=c+w*.55,e=.0030*(1-.5*u),q=[G.v([s*e*.8,y,dos],[s*.9,0,-.5],[.70,.72,.76],MAT.IRON),G.v([s*e,y,mi],[s,0,.05],[.80,.82,.86],MAT.IRON),G.v([s*.0004,y,fil],[s*.93,0,.38],[.92,.94,.97],MAT.IRON)];
     if(pv)for(let k=0;k<2;k++)s>0?G.q(pv[k],q[k],q[k+1],pv[k+1]):G.q(pv[k],pv[k+1],q[k+1],q[k]);pv=q}}O.sabre=G}
  {const G=new Geo();G.tube([[[0,-.055,0],.012],[[0,.05,0],.012]],7,[.18,.13,.10],MAT.LEATHER);wrap(G,-.05,.045,.0125,5,[.50,.27,.16]);G.box([0,.062,0],[.011,.009,.042],LAITON,MAT.GOLD);G.tube([[[0,-.060,0],.015],[[0,-.078,0],.013]],7,LAITON,MAT.GOLD);
   G.blade([[0,.36],[-.009,.33],[-.0155,.22],[-.017,.072],[.017,.072],[.0155,.22],[.009,.33]].reverse(),z=>lerp(.0050,.0010,clamp(abs(z)/.016)),[.76,.78,.82],MAT.IRON);O.dague=G}
  {const G=new Geo();G.tube([[[0,-.075,0],.0145],[[0,.075,0],.014]],8,[.20,.14,.10],MAT.LEATHER);wrap(G,-.07,.07,.0145,6);G.box([0,.092,0],[.013,.012,.082],IRONC,MAT.IRON);G.tube([[[0,.09,.07],.006],[[0,.02,.085],.006],[[0,-.09,.02],.005]],5,IRONC,MAT.IRON);G.tube([[[0,-.085,0],.018],[[0,-.108,0],.022],[[0,-.128,0],.010]],8,IRONC,MAT.IRON);
   G.blade([[0,.92],[-.010,.88],[-.017,.76],[-.021,.40],[-.022,.105],[.022,.105],[.021,.40],[.017,.76],[.010,.88]].reverse(),z=>lerp(.0052,.0010,clamp(abs(z)/.021)),[.70,.72,.76],MAT.IRON);O.epee=G}
  {const G=new Geo();G.tube([[[0,-.85,0],.013],[[0,-.4,0],.0160],[[0,.4,0],.0160],[[0,.98,0],.014]],8,WOODC,MAT.WOOD);wrap(G,-.10,.12,.0172,5);G.tube([[[0,.90,0],.019],[[0,1.06,0],.014]],8,IRONC,MAT.IRON);
   G.blade([[0,1.52],[-.012,1.40],[-.018,1.20],[-.012,1.02],[.012,1.02],[.018,1.20],[.012,1.40]].reverse(),z=>lerp(.0075,.0012,clamp(abs(z)/.018)),IRONC,MAT.IRON);G.blade([[.010,1.20],[.010,1.00],[.06,.98],[.15,.90],[.185,.98],[.19,1.10],[.165,1.22],[.09,1.17]],z=>lerp(.009,.0010,smooth(.02,.18,z)),IRONC,MAT.IRON);G.blade([[-.010,1.12],[-.05,1.13],[-.13,1.06],[-.05,1.07],[-.010,1.04]].reverse(),z=>.004,IRONC,MAT.IRON);O.pique=G}
  {const G=new Geo();G.tube([[[0,-.42,0],.019],[[0,.10,0],.0175]],8,[.20,.14,.10],MAT.LEATHER);wrap(G,-.40,.08,.0185,12);G.box([0,.125,0],[.018,.016,.16],[.45,.43,.42],MAT.IRON);G.tube([[[0,-.43,0],.024],[[0,-.47,0],.030],[[0,-.50,0],.014]],8,LAITON,MAT.GOLD);
   G.blade([[0,1.30],[-.022,1.20],[-.034,.90],[-.040,.40],[-.042,.14],[.042,.14],[.040,.40],[.034,.90],[.022,1.20]].reverse(),z=>lerp(.0075,.0012,clamp(abs(z)/.040)),[.60,.62,.66],MAT.IRON);O.espadon=G}
  {const G=new Geo(),L=.78,r=[];for(let i=0;i<=8;i++){const y=.10+L*i/8;r.push([[0,y,courbe(y,L,.115)],lerp(.027,.016,i/8)])}G.tube(r,8,[.26,.18,.13],MAT.LEATHER);G.tube([[[0,.095,0],.030],[[0,.14,0],.030]],8,LAITON,MAT.GOLD);G.tube([[[0,.80,courbe(.8,L,.115)],.021],[[0,.89,courbe(.89,L,.115)],.012]],8,LAITON,MAT.GOLD);O.fourreau=G}
  {const G=new Geo();G.tube([[[0,0,0],.013],[[0,1,0],.013]],6,[.62,.50,.34],MAT.CLOTH2,1,false);O.corde=G}
  {const G=new Geo(),f=[.46,.47,.50];G.tube([[[0,-.16,0],.013],[[0,.02,0],.013]],7,f,MAT.IRON);G.tube([[[0,-.17,0],.022],[[0,-.145,0],.022]],8,f,MAT.IRON);for(let k=0;k<3;k++){const a=k*TAU/3,c=cos(a),s=sin(a),P=(r,y)=>[c*r,y,s*r];G.tube([[P(0,.0),.011],[P(.045,.055),.011],[P(.095,.045),.010],[P(.120,-.005),.008],[P(.118,-.045),.002]],6,f,MAT.IRON)}O.crochet=G}
  return O}
