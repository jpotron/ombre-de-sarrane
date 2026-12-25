// ============================================================
// 5. MAILLAGES : sculpture par champs de distance + objets
// ============================================================
const BN={hip:0,spi:1,che:2,nec:3,hea:4,clL:5,uaL:6,faL:7,haL:8,clR:9,uaR:10,faR:11,haR:12,thL:13,shL:14,foL:15,thR:16,shR:17,foR:18,ca1:19,ca2:20};
const NB=21;
// articulations au repos (mètres) : la droite du personnage est du côté -X
const L1=.29,L2=.32,T1=.43,T2=.415,AD=[.77,-.638];
const REST=(()=>{const J=new Float32Array(51),s=(i,x,y,z)=>{J[i*3]=x;J[i*3+1]=y;J[i*3+2]=z};
  s(0,0,.96,0);s(1,0,1.09,0);s(2,0,1.29,0);s(3,0,1.53,-.01);s(4,0,1.62,.005);
  for(const k of[1,-1]){const a=k>0?5:8,l=k>0?11:14;
    s(a,k*.185,1.45,-.01);s(a+1,k*(.185+AD[0]*L1),1.45+AD[1]*L1,-.01);s(a+2,k*(.185+AD[0]*(L1+L2)),1.45+AD[1]*(L1+L2),-.01);
    s(l,k*.095,.92,0);s(l+1,k*.1,.49,.012);s(l+2,k*.105,.075,-.008)}
  return J})();

// --- primitives de sculpture ---
const cap=(a,b,ra,rb)=>{const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],q=1/(bx*bx+by*by+bz*bz);
  return(x,y,z)=>{const px=x-a[0],py=y-a[1],pz=z-a[2],h=clamp((px*bx+py*by+pz*bz)*q),dx=px-bx*h,dy=py-by*h,dz=pz-bz*h;return sqrt(dx*dx+dy*dy+dz*dz)-(ra+(rb-ra)*h)}};
const ell=(c,r,p=0)=>{const cp=cos(p),sp=sin(p);return(x,y,z)=>{const px=x-c[0];let py=y-c[1],pz=z-c[2];if(p){const t=py*cp+pz*sp;pz=pz*cp-py*sp;py=t}
  const a=px/r[0],b=py/r[1],d=pz/r[2],k=sqrt(a*a+b*b+d*d);if(k<1e-4)return-min(r[0],r[1],r[2]);
  const e=px/(r[0]*r[0]),f=py/(r[1]*r[1]),g=pz/(r[2]*r[2]);return k*(k-1)/sqrt(e*e+f*f+g*g)}};
const band=(rx,rz,y0,hw,th,tilt=0,cz=0)=>(x,y,z)=>{const k=hypot(x/rx,(z-cz)/rz),dr=abs((k-1)*min(rx,rz))-th,dy=abs(y-y0-tilt*(z-cz))-hw;return max(dr,dy)};
const sn3=(x,y,z)=>sin(x)*sin(y+1.3)*sin(z+2.1);
const furN=(x,y,z)=>.5*sn3(x*47,y*31,z*47)+.35*sn3(x*83+2,y*55,z*83)+.3*sin(x*21+z*17)*sin(y*19);

function field(prims){const n=prims.length;return(x,y,z)=>{let d=9;for(let i=0;i<n;i++){const p=prims[i],q=p.f(x,y,z),k=p.k;
  if(p.sub){const h=max(k-abs(d+q),0)/k;d=max(d,-q)+h*h*k*.25}
  else{if(q-d>k)continue;const h=max(k-abs(d-q),0)/k;d=min(d,q)-h*h*k*.25}}return d}}

// Extraction de surface (surface nets), puis projection exacte sur la forme
function polygonize(f,lo,hi,h){
  const nx=ceil((hi[0]-lo[0])/h)+2,ny=ceil((hi[1]-lo[1])/h)+2,nz=ceil((hi[2]-lo[2])/h)+2,D=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
  const B=6;for(let k0=0;k0<nz;k0+=B)for(let j0=0;j0<ny;j0+=B)for(let i0=0;i0<nx;i0+=B){
    const c=f(lo[0]+(i0+B/2)*h,lo[1]+(j0+B/2)*h,lo[2]+(k0+B/2)*h),far=abs(c)>B*h*1.25;
    for(let k=k0;k<min(k0+B,nz);k++)for(let j=j0;j<min(j0+B,ny);j++)for(let i=i0;i<min(i0+B,nx);i++)
      D[id(i,j,k)]=far?c:f(lo[0]+i*h,lo[1]+j*h,lo[2]+k*h)}
  const V=new Int32Array(nx*ny*nz).fill(-1),P=[],I=[];
  const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],q=new Float32Array(8);
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
    let m=0;for(let c=0;c<8;c++){q[c]=D[id(i+(c&1),j+(c>>1&1),k+(c>>2))];if(q[c]<0)m|=1<<c}
    if(!m||m===255)continue;
    let x=0,y=0,z=0,n=0;for(const[a,b]of E)if((m>>a&1)!==(m>>b&1)){const t=q[a]/(q[a]-q[b]);
      x+=(a&1)+((b&1)-(a&1))*t;y+=(a>>1&1)+((b>>1&1)-(a>>1&1))*t;z+=(a>>2)+((b>>2)-(a>>2))*t;n++}
    V[id(i,j,k)]=P.length/3;P.push(lo[0]+(i+x/n)*h,lo[1]+(j+y/n)*h,lo[2]+(k+z/n)*h)}
  const quad=(a,b,c,d,s)=>{if(a<0||b<0||c<0||d<0)return;s?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c)};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const a=D[id(i,j,k)]<0;
    if(a!==D[id(i+1,j,k)]<0)quad(V[id(i,j-1,k-1)],V[id(i,j,k-1)],V[id(i,j,k)],V[id(i,j-1,k)],a);
    if(a!==D[id(i,j+1,k)]<0)quad(V[id(i-1,j,k-1)],V[id(i-1,j,k)],V[id(i,j,k)],V[id(i,j,k-1)],a);
    if(a!==D[id(i,j,k+1)]<0)quad(V[id(i-1,j-1,k)],V[id(i,j-1,k)],V[id(i,j,k)],V[id(i-1,j,k)],a)}
  const N=[],e=h*.35;
  for(let i=0;i<P.length;i+=3){let x=P[i],y=P[i+1],z=P[i+2],gx,gy,gz;
    for(let s=0;s<3;s++){const d=f(x,y,z);gx=f(x+e,y,z)-f(x-e,y,z);gy=f(x,y+e,z)-f(x,y-e,z);gz=f(x,y,z+e)-f(x,y,z-e);
      const l=hypot(gx,gy,gz)||1;gx/=l;gy/=l;gz/=l;if(s<2){const t=clamp(d*min(1,2*e/l),-h*.5,h*.5);x-=gx*t;y-=gy*t;z-=gz*t}}
    P[i]=x;P[i+1]=y;P[i+2]=z;N.push(gx,gy,gz)}
  return{P,N,I}}

const VSIZE=28;
class Geo{ // accumulateur de sommets, format commun à tout le moteur
  constructor(){this.P=[];this.N=[];this.C=[];this.B=[];this.W=[];this.I=[];this.F=[];this.X=null}
  get n(){return this.P.length/3}
  v(p,n,c,m,ao=1,w=0,b=null){let q=p,k=n;if(this.X){const x=this.X;q=[x[0]*p[0]+x[1]*p[1]+x[2]*p[2]+x[3],x[4]*p[0]+x[5]*p[1]+x[6]*p[2]+x[7],x[8]*p[0]+x[9]*p[1]+x[10]*p[2]+x[11]];
      k=[x[0]*n[0]+x[1]*n[1]+x[2]*n[2],x[4]*n[0]+x[5]*n[1]+x[6]*n[2],x[8]*n[0]+x[9]*n[1]+x[10]*n[2]]}
    const l=hypot(k[0],k[1],k[2])||1;this.P.push(q[0],q[1],q[2]);this.N.push(k[0]/l,k[1]/l,k[2]/l,ao);this.C.push(c[0],c[1],c[2],w);
    if(b)this.B.push(b[0],b[1],b[2],m),this.W.push(b[3],b[4],b[5],0);else this.B.push(0,0,0,m),this.W.push(1,0,0,0);return this.n-1}
  t(a,b,c){this.I.push(a,b,c)}
  q(a,b,c,d){this.I.push(a,b,c,a,c,d)}
  flat(ps,c,m,ao=1,w=0){const u=[ps[1][0]-ps[0][0],ps[1][1]-ps[0][1],ps[1][2]-ps[0][2]],k=ps[ps.length-1],v=[k[0]-ps[0][0],k[1]-ps[0][1],k[2]-ps[0][2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const i=ps.map(p=>this.v(p,n,c,m,ao,w));for(let j=1;j<i.length-1;j++)this.t(i[0],i[j],i[j+1])}
  box(c,s,col,m,ao=1){const[x,y,z]=c,[a,b,d]=s;const p=(i,j,k)=>[x+i*a,y+j*b,z+k*d];
    for(const f of[[p(1,-1,1),p(1,-1,-1),p(1,1,-1),p(1,1,1)],[p(-1,-1,-1),p(-1,-1,1),p(-1,1,1),p(-1,1,-1)],[p(-1,1,1),p(1,1,1),p(1,1,-1),p(-1,1,-1)],[p(-1,-1,-1),p(1,-1,-1),p(1,-1,1),p(-1,-1,1)],[p(-1,-1,1),p(1,-1,1),p(1,1,1),p(-1,1,1)],[p(1,-1,-1),p(-1,-1,-1),p(-1,1,-1),p(1,1,-1)]])this.flat(f,col,m,ao)}
  // tube le long d'une liste [centre, rayon, couleur?]
  tube(rings,seg,col,m,ao=1,capEnds=true){let prev=null;const R=rings.length;
    for(let r=0;r<R;r++){const[c,ra]=rings[r],a=rings[max(r-1,0)][0],b=rings[min(r+1,R-1)][0];let d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];const l=hypot(...d)||1;d=d.map(x=>x/l);
      const h=abs(d[1])>.9?[1,0,0]:[0,1,0];let u=[h[1]*d[2]-h[2]*d[1],h[2]*d[0]-h[0]*d[2],h[0]*d[1]-h[1]*d[0]];const k=hypot(...u);u=u.map(x=>x/k);
      const v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]],cur=[];
      for(let s=0;s<=seg;s++){const t=s/seg*TAU,x=cos(t),y=sin(t),n=[u[0]*x+v[0]*y,u[1]*x+v[1]*y,u[2]*x+v[2]*y];cur.push(this.v([c[0]+n[0]*ra,c[1]+n[1]*ra,c[2]+n[2]*ra],n,rings[r][2]||col,m,ao))}
      if(prev)for(let s=0;s<seg;s++)this.q(prev[s],prev[s+1],cur[s+1],cur[s]);
      if(capEnds&&(r===0||r===R-1)&&ra>.004){const s=r?1:-1,o=this.v(c,[d[0]*s,d[1]*s,d[2]*s],col,m,ao);const e=[];for(let i=0;i<=seg;i++)e.push(this.v(this.X?[c[0]+(u[0]*cos(i/seg*TAU)+v[0]*sin(i/seg*TAU))*ra,c[1]+(u[1]*cos(i/seg*TAU)+v[1]*sin(i/seg*TAU))*ra,c[2]+(u[2]*cos(i/seg*TAU)+v[2]*sin(i/seg*TAU))*ra]:this.P.slice(cur[i]*3,cur[i]*3+3),[d[0]*s,d[1]*s,d[2]*s],col,m,ao));
        for(let i=0;i<seg;i++)s>0?this.t(o,e[i],e[i+1]):this.t(o,e[i+1],e[i])}
      prev=cur}}
  // lame plate : contour (z,y), épaisseur selon une fonction
  blade(poly,th,col,m){const n=poly.length;let cz=0,cy=0;for(const p of poly){cz+=p[0]/n;cy+=p[1]/n}
    for(const s of[1,-1]){const c=this.v([s*th(cz,cy),cy,cz],[s,0,0],col,m);const ids=poly.map(p=>{const t=th(p[0],p[1]),dz=p[0]-cz,dy=p[1]-cy,l=hypot(dz,dy);return this.v([s*t,p[1],p[0]],[s,dy/l*.35,dz/l*.35],col,m)});
      for(let i=0;i<n;i++){const j=(i+1)%n;s>0?this.t(c,ids[j],ids[i]):this.t(c,ids[i],ids[j])}}
    for(let i=0;i<n;i++){const a=poly[i],b=poly[(i+1)%n],ta=th(...a),tb=th(...b);if(max(ta,tb)<.0022)continue;this.flat([[ta,a[1],a[0]],[tb,b[1],b[0]],[-tb,b[1],b[0]],[-ta,a[1],a[0]]].reverse(),col,m)}}
  // sculpture : ajoute une surface extraite, avec matières et poids d'os
  sculpt(prims,lo,hi,h,skinK=.016,around=null){let f=field(prims);const g=polygonize(f,lo,hi,h),base=this.n,n=g.P.length/3,solid=prims.filter(p=>!p.sub),q=new Float32Array(solid.length),w=new Float32Array(NB);if(around)f=field(around);
    for(let i=0;i<n;i++){const x=g.P[i*3],y=g.P[i*3+1],z=g.P[i*3+2],nx=g.N[i*3],ny=g.N[i*3+1],nz=g.N[i*3+2];
      let mn=9,mb=9,best=null;w.fill(0);for(let j=0;j<solid.length;j++){const d=solid[j].f(x,y,z);q[j]=d;if(d<mn)mn=d;const e=d-(solid[j].pr||0);if(e<mb){mb=e;best=solid[j]}}
      for(let j=0;j<solid.length;j++){const u=exp(-(q[j]-mn)/skinK);if(u<.02)continue;const b=solid[j].b;if(typeof b==='number')w[b]+=u;else for(const[bi,bw]of b(x,y,z))w[bi]+=u*bw}
      let a=0,b=-1,c=-1;for(let j=1;j<NB;j++)if(w[j]>w[a])a=j;for(let j=0;j<NB;j++)if(j!==a&&(b<0||w[j]>w[b]))b=j;for(let j=0;j<NB;j++)if(j!==a&&j!==b&&(c<0||w[j]>w[c]))c=j;
      const t=w[a]+w[b]+w[c];
      const ao=clamp(.18+.42*clamp(f(x+nx*.035,y+ny*.035,z+nz*.035)/.035)+.40*clamp(f(x+nx*.11,y+ny*.11,z+nz*.11)/.11));
      const col=typeof best.c==='function'?best.c(x,y,z):best.c;
      this.v([x,y,z],[nx,ny,nz],col,best.m,ao,0,[a,b,c,w[a]/t,w[b]/t,w[c]/t])}
    const dup=new Map(),mt=i=>this.B[i*4+3],as=(i,m,src)=>{if(mt(i)===m)return i;const k=i*32+m;let j=dup.get(k);if(j===undefined){j=this.n;
        for(let q=0;q<3;q++)this.P.push(this.P[i*3+q]);for(let q=0;q<4;q++){this.N.push(this.N[i*4+q]);this.C.push(this.C[src*4+q]);this.B.push(q===3?m:this.B[i*4+q]);this.W.push(this.W[i*4+q])}dup.set(k,j)}return j};
    for(let i=0;i<g.I.length;i+=3){let a=g.I[i]+base,b=g.I[i+1]+base,c=g.I[i+2]+base;const ma=mt(a),mb=mt(b),mc=mt(c);
      if(ma!==mb||mb!==mc){const m=mb===mc?mb:ma,src=mb===mc?b:a;a=as(a,m,src);b=as(b,m,src);c=as(c,m,src)}
      const m=mt(a);(m===MAT.FUR||m===MAT.HAIR?this.F:this.I).push(a,b,c)}}
  upload(){const n=this.n,buf=new ArrayBuffer(n*VSIZE),f=new Float32Array(buf),s=new Int8Array(buf),u=new Uint8Array(buf);
    for(let i=0;i<n;i++){const o=i*VSIZE;f[o/4]=this.P[i*3];f[o/4+1]=this.P[i*3+1];f[o/4+2]=this.P[i*3+2];
      for(let k=0;k<4;k++){s[o+12+k]=round(clamp(this.N[i*4+k],-1,1)*127);u[o+16+k]=clamp(this.C[i*4+k])*255;u[o+20+k]=this.B[i*4+k];u[o+24+k]=clamp(this.W[i*4+k])*255}}
    const all=this.I.concat(this.F),vao=gl.createVertexArray();gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,buf,gl.STATIC_DRAW);
    gl.vertexAttribPointer(0,3,gl.FLOAT,false,VSIZE,0);gl.vertexAttribPointer(1,4,gl.BYTE,true,VSIZE,12);gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,VSIZE,16);gl.vertexAttribIPointer(3,4,gl.UNSIGNED_BYTE,VSIZE,20);gl.vertexAttribPointer(4,4,gl.UNSIGNED_BYTE,true,VSIZE,24);
    for(let i=0;i<5;i++)gl.enableVertexAttribArray(i);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());const big=n>65535,ia=big?new Uint32Array(all):new Uint16Array(all);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ia,gl.STATIC_DRAW);gl.bindVertexArray(null);
    return{vao,n:all.length,it:big?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,is:big?4:2,f0:this.I.length,fn:this.F.length,verts:n}}
}

// ============================================================
// 6. GUERRIERS : anatomie, armures, barbes, fourrures
// ============================================================
const SKINC=[.73,.58,.49],HAIRC=[.86,.79,.68];
function warrior(o){ // o : description de l'archétype -> primitives {corps, tête, mains}
  const body=[],head=[],hand=[],acc=[],k0=o.bulk||1;
  const add=(L,f,m,c,b,k=.035,pr=0)=>L.push({f,m,c,b,k,pr});
  const T=o.torso,tc=T.c,tm=T.m,th=(T.t||0);
  const mix2=(a,b,y0,y1)=>(x,y)=>{const t=smooth(y0,y1,y);return[[a,1-t],[b,t]]};
  
  // --- torse ---
  add(body,ell([0,.975,0],[.163+th,.125,.125+th]),tm,tc,BN.hip);
  add(body,ell([0,1.11,.004],[.15*k0+th,.16,.115*k0+th]),tm,tc,mix2(BN.hip,BN.spi,1.0,1.12),.05);
  add(body,ell([0,1.31,-.006],[.182*k0+th,.19,.132*k0+th]),tm,tc,mix2(BN.spi,BN.che,1.13,1.27),.06);
  for(const s of[1,-1]){
    const cl=s>0?BN.clL:BN.clR,ua=s>0?BN.uaL:BN.uaR,fa=s>0?BN.faL:BN.faR,ha=s>0?BN.haL:BN.haR,t=s>0?BN.thL:BN.thR,sh=s>0?BN.shL:BN.shR,fo=s>0?BN.foL:BN.foR;
    const j=i=>[REST[i*3],REST[i*3+1],REST[i*3+2]],S=j(s>0?5:8),El=j(s>0?6:9),W=j(s>0?7:10),H=j(s>0?11:14),K=j(s>0?12:15),A=j(s>0?13:16);
    const at=(a,b,u,z=0)=>[lerp(a[0],b[0],u),lerp(a[1],b[1],u),lerp(a[2],b[2],u)+z];
    add(body,ell([s*.078,1.355,.068*k0],[.092*k0,.075,.062*k0+th*.6]),tm,tc,BN.che,.04);
    add(body,ell([s*.10,1.33,-.075],[.09*k0,.12,.055*k0+th*.6]),tm,tc,BN.che,.05);
    add(body,ell([s*.178,1.452,-.008],[.078*k0+th*.7,.076*k0+th*.6,.078*k0+th*.7]),tm,tc,(x,y,z)=>[[cl,.55],[ua,.45]],.05);
    add(body,cap([s*.05,1.545,-.03],[s*.16,1.475,-.02],.045,.05),o.neckM||tm,o.neckC||tc,(x)=>[[BN.che,.55],[cl,.45]],.05);
    // bras
    const sl=o.sleeve;
    add(body,cap(S,at(S,El,.98),.062*k0+sl.t,.05*k0+sl.t),sl.m,sl.c,ua,.03);
    if(o.bare)add(body,ell(at(S,El,.45,.02),[.05*k0,.052*k0,.05*k0]),MAT.SKIN,SKINC,ua,.05);
    if(sl.hem)add(body,cap(at(S,El,.70),at(S,El,.98),.062*k0+sl.t,.060*k0+sl.t),sl.m,sl.c,ua,.012);
    const wr=at(El,W,.80);
    add(body,cap(at(El,W,.02),wr,.05*k0,.033),o.foreM??MAT.SKIN,o.foreC||SKINC,fa,.03);
    const br=cap(at(El,W,.22),at(El,W,.74),.053*k0,.040);
    if(o.bracer)add(acc,(x,y,z)=>br(x,y,z)+.0025*sin((x*s*AD[0]+y*AD[1])*230),MAT.LEATHER,o.bracer,fa,.006,.002);
    // poing serré
    const w=W;add(hand,ell([w[0]-s*.012,w[1]+.012,w[2]],[.037,.040,.046]),o.glove?MAT.LEATHER:MAT.SKIN,o.glove||SKINC,ha,.018);
    for(let f=0;f<4;f++){const z=w[2]-.031+f*.0205;add(hand,cap([w[0]+s*.022,w[1]+.022,z],[w[0]+s*.012,w[1]-.030,z],.0125,.011),o.glove?MAT.LEATHER:MAT.SKIN,o.glove||SKINC,ha,.006);add(hand,cap([w[0]+s*.012,w[1]-.030,z],[w[0]-s*.022,w[1]-.030,z],.011,.0105),o.glove?MAT.LEATHER:MAT.SKIN,o.glove||SKINC,ha,.006)}
    add(hand,cap([w[0]-s*.028,w[1]+.012,w[2]+.03],[w[0]-s*.018,w[1]-.028,w[2]+.04],.013,.011),o.glove?MAT.LEATHER:MAT.SKIN,o.glove||SKINC,ha,.008);
    add(hand,cap(wr,at(El,W,.92),.032,.028),o.glove?MAT.LEATHER:(o.foreM??MAT.SKIN),o.glove||o.foreC||SKINC,(x)=>[[fa,.6],[ha,.4]],.02);
    // jambes
    const fold=(f,a)=>(x,y,z)=>f(x,y,z)+a*sin(y*70+x*20)*sin(z*31+y*18);
    add(body,fold(cap(H,at(H,K,1),.088*k0,.063),.0035),MAT.CLOTH2,o.legs,t,.035);
    add(body,ell([K[0],K[1]+.0,K[2]+.018],[.053,.062,.05]),MAT.CLOTH2,o.legs,(x,y)=>{const u=smooth(K[1]+.05,K[1]-.05,y);return[[t,1-u],[sh,u]]},.03);
    const wrp=cap(at(K,A,.06),at(K,A,.95),.060,.044),calf=ell([K[0]+s*.004,.36,-.022],[.05,.105,.052]);
    const wf=q=>(x,y,z)=>q(x,y,z)-.0035*abs(sin(y*62+atan2(x-K[0],z)*1.0));
    add(body,wf(wrp),MAT.CLOTH2,o.wraps,sh,.03);add(body,wf(calf),MAT.CLOTH2,o.wraps,sh,.03);
    const bh=o.bh||.27,bt=cap([lerp(A[0],K[0],(bh-.075)/.415),bh,lerp(-.012,.004,bh)],[A[0],.075,-.01],bh>.3?.072:.061,.052);
    add(body,(x,y,z)=>max(bt(x,y,z),y-bh+.01*sin(atan2(x-A[0],z)*3)),MAT.LEATHER,o.boots,sh,.008,.002);if(bh>.3)add(body,(x,y,z)=>band(.076,.074,bh-.02,.028,.010,.10,-.002)(x-K[0],y,z),MAT.LEATHER,o.revers||o.boots.map(q=>q*1.25),sh,.006,.004);
    if(o.bootFur)add(body,(x,y,z)=>band(.063,.060,.262,.026,.014,0,-.012)(x-A[0],y,z)+.006*furN(x*1.5,y*1.5,z*1.5),MAT.FUR,o.bootFur,sh,.012,.003);
    const ft=cap([A[0],.05,-.045],[A[0]+s*.012,.040,.135],.047,.036),fm=ell([A[0]+s*.006,.062,.05],[.044,.038,.08]);
    add(body,(x,y,z)=>max(ft(x,y,z),.008-y),MAT.LEATHER,o.boots,fo,.02);add(body,(x,y,z)=>max(fm(x,y,z),.008-y),MAT.LEATHER,o.boots,fo,.02);
  }
  // --- jupe de tunique ou de maille ---
  const y0=o.skirt.y,sr=o.skirt.r||0;
  add(body,(x,y,z)=>{const t=clamp((1.03-y)/.42),a=atan2(x,z),rx=lerp(.168,.225+sr,t)*k0,rz=lerp(.132,.195+sr,t)*k0,q=hypot(x/rx,z/rz)*(1-.05*t*sin(a*9+sin(y*9)*.7)-.02*t*sin(a*17));
    return max((q-1)*min(rx,rz)*.92,max(y-1.032,y0-y+.012*sin(a*6)))},o.skirt.m,o.skirt.c,(x,y)=>{const t=smooth(1.0,.62,y)*.82,s=smooth(-.09,.09,x);return[[BN.hip,1-t],[BN.thL,t*s],[BN.thR,t*(1-s)]]},.02);
  if(o.skirt2){const q=o.skirt2;add(body,(x,y,z)=>{const t=clamp((1.03-y)/.42),a=atan2(x,z),rx=lerp(.16,.215+(q.r||0),t)*k0,rz=lerp(.125,.19+(q.r||0),t)*k0;return max((hypot(x/rx,z/rz)*(1-.06*t*sin(a*11))-1)*min(rx,rz)*.92,max(y-1.0,q.y-y))},q.m,q.c,(x,y)=>{const t=smooth(1.0,.6,y)*.86,s=smooth(-.09,.09,x);return[[BN.hip,1-t],[BN.thL,t*s],[BN.thR,t*(1-s)]]},.01)}
  // --- ceinture, bourse, couteau, baudrier ---
  add(acc,band(.172*k0+th,.138*k0+th,1.03,.025,.013),MAT.LEATHER,o.belt,BN.hip,.004,.004);
  add(acc,ell([0,1.03,.150*k0+th],[.033,.030,.012]),MAT.GOLD,[.80,.62,.32],BN.hip,.003,.004);
  add(acc,ell([.13,.965,.095],[.043,.055,.032]),MAT.LEATHER,[.30,.19,.11],BN.hip,.008,.002);
  add(acc,cap([.15,1.0,-.10],[-.10,.955,-.155],.021,.015),MAT.LEATHER,[.20,.13,.09],BN.hip,.004,.002);
  if(!o.bare)add(acc,band(.083*k0,.080*k0,1.512,.014,.011,.35,-.004),o.collarM??MAT.CLOTH2,o.collar||[.40,.32,.22],BN.che,.004,.004);
  if(o.strap){const n=[.72,.69,0],f=(x,y,z)=>{const k=hypot(x/(.20*k0+th),z/(.155*k0+th)),e=(y-1.30)/.25;return max(abs((hypot(k,e*.55)-1)*.14+.004)-.010,abs((x*n[0]+(y-1.28)*n[1]))-.021)};add(acc,f,MAT.LEATHER,o.strap,BN.che,.004,.005)}
  add(body,cap([0,1.47,-.012],[0,1.62,.008],.062*k0,.057),o.bare?MAT.SKIN:o.neckM||MAT.SKIN,o.neckC&&!o.bare?o.neckC:SKINC,mix2(BN.che,BN.nec,1.47,1.56),.03);
  // --- manteau de fourrure ---
  if(o.fur){const c=o.fur,g=(x,y,z)=>.017*furN(x,y,z),F=(f,b,k=.05)=>add(body,(x,y,z)=>f(x,y,z)+g(x,y,z),MAT.FUR,(x,y,z)=>{const n=.5+.5*furN(x*.5+1,y*.5,z*.5+2),e=.72+.5*n;return[c[0]*e,c[1]*e,c[2]*e]},b,k,.01);
    F(ell([0,1.495,-.055],[.215,.082,.125]),BN.che);F(ell([0,1.40,-.125],[.205,.15,.062]),BN.che);
    for(const s of[1,-1]){const cl=s>0?BN.clL:BN.clR,ua=s>0?BN.uaL:BN.uaR;F(ell([s*.198,1.478,-.018],[.115,.082,.118]),()=>[[cl,.6],[ua,.4]]);F(ell([s*.118,1.465,.075],[.075,.085,.052]),BN.che)}}
  // ============ tête ============
  const sk=o.face||SKINC,H=(f,m,c,k=.02,pr=0,b=BN.hea)=>add(head,f,m,c,b,k,pr);
  const skc=(x,y,z)=>{let c=sk;const lip=exp(-((x*x)/.0006+(y-1.652)**2/.00006))*.4;if(o.paint){const p=o.paint(x,y,z);if(p)return p}
    const e=smooth(.02,.008,hypot(abs(x)-.031,y-1.714)-.004)*.55;return[c[0]*(1-e*.7)+lip*.05,c[1]*(1-e*.8)-lip*.2,c[2]*(1-e*.8)-lip*.18]};
  H(ell([0,1.728,-.012],[.077,.099,.094]),MAT.SKIN,skc);
  H(ell([0,1.69,.032],[.062,.085,.066]),MAT.SKIN,skc,.03);
  H(ell([0,1.637,.046],[.047,.038,.046]),MAT.SKIN,skc,.03);
  H(cap([0,1.745,.088],[0,1.735,.092],.03,.025),MAT.SKIN,skc,.03);
  for(const s of[1,-1]){H(ell([s*.044,1.69,.068],[.022,.018,.024]),MAT.SKIN,skc,.025);H(cap([s*.012,1.734,.097],[s*.050,1.733,.078],.0125,.010),MAT.SKIN,skc,.012);H(ell([s*.081,1.70,-.002],[.010,.030,.019]),MAT.SKIN,skc,.008)}
  H(cap([0,1.722,.098],[0,1.682,.120],.0095,.0150),MAT.SKIN,skc,.014);for(const s of[1,-1])H(ell([s*.012,1.679,.108],[.010,.008,.011]),MAT.SKIN,skc,.008);
  for(const s of[1,-1]){head.push({f:ell([s*.031,1.713,.106],[.020,.0125,.018]),sub:1,k:.014});H(ell([s*.031,1.712,o.capuche?.0845:.0800],[.0135,.0105,.0135]),MAT.EYE,[.5,.47,.43],.003,.0012);H(ell([s*.031,1.7215,.0835],[.0185,.0075,.0145]),MAT.SKIN,skc,.006)}
  H(cap([0,1.62,.0],[0,1.45,-.012],.057,.066),o.aventail?MAT.MAIL:MAT.SKIN,o.aventail||SKINC,.03,0,mix2(BN.che,BN.nec,1.46,1.56));
  const hn=(x,y,z)=>.005*sin(x*190+y*22)*sin(z*150+y*14)+.004*sin(x*95+z*83);
  const hc=(x,y,z)=>{const e=.72+.45*(.5+.5*sin(x*160+z*140+y*12));return[HAIRC[0]*e,HAIRC[1]*e,HAIRC[2]*e]};
  const hr=(f,k=.02,pr=.002,b=BN.hea)=>H((x,y,z)=>f(x,y,z)+hn(x,y,z),MAT.HAIR,hc,k,pr,b);
  if(o.hair!=='none'){
    hr((x,y,z)=>max(ell([0,1.742,-.022],[.090,.099,.103])(x,y,z),(z-.052-(y-1.76)*.55)),.012);
    if(o.hair==='long'||o.hair==='braid'){hr(cap([0,1.72,-.075],[0,1.55,-.105],.076,.066),.04);for(const s of[1,-1])hr(cap([s*.072,1.73,-.02],[s*.088,1.545,-.03],.026,.030),.02)}
    if(o.hair==='braid')for(let i=0;i<9;i++){const y=1.53-i*.036,z=-.150-.035*sin(min(i/5,1)*1.5),r=.031-.0014*i;hr(ell([(i&1?.007:-.007),y,z],[r,.026,r*.85]),.006,.004,(x,yy)=>{const t=smooth(1.52,1.38,yy);return[[BN.hea,1-t],[BN.che,t]]})}
    if(o.hair==='braid')H(band(.027,.024,1.215,.012,.007,0,-.186),MAT.GOLD,[.8,.6,.3],.003,.006,BN.che)}
  if(o.beard){const l=o.beard;hr(ell([0,1.632,.060],[.058,.046,.050]),.018);hr(cap([0,1.615,.082],[0,1.625-l,.094],.045,.018),.03);for(const s of[1,-1]){hr(cap([s*.062,1.685,.028],[s*.044,1.622,.062],.016,.024),.015);hr(cap([s*.008,1.665,.112],[s*.040,1.638,.098],.0115,.009),.006,.004)}
    if(l>.17)H(band(.024,.022,1.655-l,.010,.007,0,.094),MAT.IRON,[.6,.6,.6],.003,.006)}
  // casques
  const IR=o.helmC||[.50,.52,.55];
  if(o.helm){const HM=(f,k=.004,pr=.006,m=MAT.IRON,c=IR)=>H(f,m,c,k,pr);
    const cone=o.helm==='cone';
    HM((x,y,z)=>{const e=ell([0,1.725,-.002],[.104,cone?.150:.128,.120])(x,y,z);return max(max(e,-(e+.012)),1.738-y-(z<-.02?.03:0))});
    HM(band(.107,.123,1.742,.013,.0065,0,-.002),.003,.008,MAT.GOLD,o.trim||[.62,.50,.30]);
    if(cone)HM(ell([0,1.878,-.002],[.013,.02,.013]),.006,.008,MAT.GOLD,o.trim||[.62,.50,.30]);
    else HM((x,y,z)=>max(max(abs(x)-.011,abs(ell([0,1.725,-.002],[.106,.130,.122])(x,y,z))-.006),1.74-y),.003,.008,MAT.GOLD,o.trim||[.62,.50,.30]);
    HM((x,y,z)=>max(max(abs(x)-.0125-.004*smooth(1.70,1.67,y),abs(z-.127)-.006),abs(y-1.708)-.044),.004,.008);
    if(o.helm==='spec')for(const s of[1,-1]){HM((x,y,z)=>{const dx=(x-s*.040)/.0415,dy=(y-1.7135)/.031,q=(hypot(dx,dy)-1)*.033;return max(abs(q)-.0085,abs(z-(.120-abs(x)*abs(x)*5.5))-.007)},.004,.008);
      HM(cap([s*.012,1.746,.121],[s*.075,1.752,.090],.009,.007),.006,.008)}
    if(o.aventail)H((x,y,z)=>{const e=ell([0,1.62,-.006],[.112,.15,.122])(x,y,z);const cut=max(z-.028+(abs(x)-.09)*.3,-.2);return max(max(abs(e)-.008,cut),max(y-1.742,1.50-y))},MAT.MAIL,o.aventail,.006,.004,mix2(BN.che,BN.hea,1.50,1.62))}
  if(o.wolf){ // tête de loup en capuche (berserker)
    const g=o.wolf,F=(f,k=.03)=>H((x,y,z)=>f(x,y,z)+.010*furN(x*1.4,y*1.4,z*1.4),MAT.FUR,(x,y,z)=>{const e=.65+.6*(.5+.5*furN(x*.7,y*.7,z*.7));return[g[0]*e,g[1]*e,g[2]*e]},k,.008);
    F((x,y,z)=>max(ell([0,1.75,-.03],[.115,.115,.125])(x,y,z),z-.05-(y-1.78)*.9));F(cap([0,1.835,.03],[0,1.805,.155],.050,.026));F(cap([0,1.72,-.10],[0,1.5,-.13],.10,.10));
    for(const s of[1,-1]){F(cap([s*.058,1.85,-.01],[s*.078,1.915,-.025],.024,.006),.015);H(ell([s*.026,1.835,.110],[.007,.006,.007]),MAT.EYE,[.05,.04,.03],.002,.02)}H(ell([0,1.812,.182],[.012,.010,.010]),MAT.LEATHER,[.05,.04,.04],.004,.02)}
  // --- coiffes et étoffes propres à Sarrane ---
  if(o.queue){hr(cap([0,1.765,-.105],[0,1.70,-.150],.026,.034),.02);hr(cap([0,1.70,-.150],[0,1.585,-.165],.032,.010),.02);H(band(.028,.026,1.752,.010,.006,-.5,-.118),MAT.LEATHER,[.55,.30,.18],.003,.006)}
  if(o.masque)H((x,y,z)=>{const e=ell([0,1.652,.044],[.066,.062,.072])(x,y,z);return max(max(abs(e)-.0065,y-1.694+.35*abs(x)*.4-(z>.09?.006:0)),.0-z)},MAT.CLOTH2,o.masque,.004,.006);
  // capuche ronde, posée sur l'arrière du crâne, qui descend se perdre sous l'écharpe
  if(o.capuche){const c=o.capuche,E1=ell([0,1.742,.002],[.120,.133,.158]),E2=ell([0,1.60,-.022],[.116,.155,.118]),PT=cap([0,1.785,-.085],[0,1.625,-.150],.080,.045),pli=(x,y,z)=>.0055*sin(y*46+abs(x)*60+z*22)*smooth(.03,-.08,z)+.0030*sin(atan2(x,z)*11+y*17)+.004*sin(y*30-abs(x)*50)*smooth(1.70,1.58,y);
    const vol=(x,y,z)=>{const a=E1(x,y,z),q=E2(x,y,z),t=PT(x,y,z),s1=.05,h=max(s1-abs(a-q),0)/s1,m=min(a,q)-h*h*s1*.25,k=max(.05-abs(m-t),0)/.05;return min(m,t)-k*k*.05*.25+pli(x,y,z)};
    // ouverture du visage : un ovale taillé dans l'étoffe, un peu avancé au front
    const ouv=(x,y,z)=>(hypot(x/(.082+.010*smooth(1.74,1.60,y)),(y-1.690)/(y>1.690?.092:.150))-1)*.082,av=(x,y,z)=>max(ouv(x,y,z),.028+.20*max(0,y-1.77)-z),col=(x,y,z)=>{const r=abs(ouv(x,y,z)),bord=z>.03&&r<.013?1:0,k=(vol(x,y,z)<-.001?.42:1)*(.90+.12*sin(x*90+y*40)*sin(z*70));return bord?[c[0]*1.42,c[1]*1.36,c[2]*1.32]:[c[0]*k,c[1]*k,c[2]*k]};
    const os=mix2(BN.che,BN.hea,1.50,1.63),fn=(x,y,z)=>max(max(max(vol(x,y,z)-.0085,-(vol(x,y,z)+.0085)),-av(x,y,z)),1.505-y);fn.plein=(x,y,z)=>max(max(vol(x,y,z)-.0085,-max(av(x,y,z),.05-z)),1.505-y);H(fn,MAT.CLOTH2,col,.004,.010,os);
    // ourlet épais autour du visage
    const our=(x,y,z)=>{const v=vol(x,y,z),q=max(ouv(x,y,z),.030+.20*max(0,y-1.77)-z);return hypot(v,q)-.0088};H((x,y,z)=>z>.0?max(our(x,y,z),1.54-y):9,MAT.CLOTH2,[c[0]*1.42,c[1]*1.36,c[2]*1.32],.006,.012,os)}
  if(o.echarpe){const c=o.echarpe,w=(x,y,z)=>.004*sin(atan2(x,z)*9+y*60)+.003*sin(atan2(x,z)*17);
    for(const[y,rx,rz,h,ti]of[[1.535,.092,.090,.022,.22],[1.500,.108,.102,.024,-.12],[1.572,.080,.080,.016,.10]])H((x,yy,z)=>{const k=hypot(x/rx,(z+.004)/rz),dr=(k-1)*min(rx,rz),dy=yy-y-ti*z;return hypot(dr,dy*.52)-h*.92+w(x,yy,z)},MAT.CLOTH2,c,.010,.004,BN.che);
    H(ell([.055,1.505,.085],[.030,.026,.024]),MAT.CLOTH2,c,.012,.004,BN.che)}
  if(o.coiffe){const c=o.coiffe;H((x,y,z)=>{const e=ell([0,1.745,-.020],[.099,.108,.114])(x,y,z)+.003*sin(x*70+z*40);return max(e,z-.060-(y-1.76)*.55)},MAT.CLOTH2,c,.010,.006);if(o.fichu){H(cap([0,1.66,-.085],[0,1.50,-.115],.075,.095),MAT.CLOTH2,c,.05,.004,mix2(BN.che,BN.hea,1.5,1.64));H(ell([0,1.61,.066],[.022,.018,.016]),MAT.CLOTH2,c,.012,.006)}}
  if(o.epaule){const c=o.epaule,s=1;for(let i=0;i<3;i++){const q=ell([s*(.208+i*.022),1.462-i*.035,-.008],[.098,.080,.100]),fn=(x,y,z)=>max(abs(q(x,y,z))-.0075,(y-1.462+i*.035)*-1-.018+(s*x-.2)*.4);fn.plein=(x,y,z)=>max(q(x,y,z)-.0075,(y-1.462+i*.035)*-1-.018+(s*x-.2)*.4);add(acc,fn,o.epM??MAT.LEATHER,c,()=>[[BN.clL,.45],[BN.uaL,.55]],.006,.008)}}
  if(o.plastron){const c=o.plastron,q=(x,y,z)=>ell([0,1.285,.004],[.200*k0,.235,.160*k0])(x,y,z)-.006*exp(-(x*x)/.0006)*(z>0?1:0),cut=(x,y)=>max(y-1.462+abs(x)*-.10+(abs(x)<.09?.045:0),1.075-y),fn=(x,y,z)=>max(abs(q(x,y,z))-.008,cut(x,y));fn.plein=(x,y,z)=>max(q(x,y,z)-.008,cut(x,y));add(acc,fn,MAT.IRON,c,mix2(BN.spi,BN.che,1.12,1.26),.006,.008);
    for(let i=0;i<3;i++)add(acc,(x,y,z)=>{const yy=1.055-i*.045,k=hypot(x/((.185+i*.016)*k0+th),z/((.150+i*.016)*k0+th));return max(abs((k-1)*.16)-.006,abs(y-yy)-.028)},MAT.IRON,c,BN.hip,.005,.007)}
  if(o.sash){const c=o.sash;for(let i=0;i<3;i++)add(acc,band(.176*k0+th,.142*k0+th,1.055+i*.030,.018,.014,(i-1)*.10),MAT.CLOTH2,c.map(q=>q*(1-.06*(i&1))),BN.hip,.010,.005);add(acc,cap([-.12,1.03,.105],[-.165,.80,.13],.026,.036),MAT.CLOTH2,c,(x,y)=>{const u=smooth(1.0,.78,y);return[[BN.hip,1-u*.7],[BN.thR,u*.7]]},.02,.005)}
  return{body,head,hand,acc}}
function capeSheet(G,o,lod){ // cape : feuille de tissu animée par deux os à ressort
  const X=lod?5:9,Y=lod?5:13,g=[[],[]];
  for(let sd=0;sd<2;sd++)for(let j=0;j<=Y;j++)for(let i=0;i<=X;i++){const u=i/X*2-1,t=j/Y,y=lerp(1.455,o.y,t),w=lerp(.215,.36,pow(t,.8)),f=.030*t*sin(u*9.5+1)+.018*t*sin(u*17);
    const x=u*w,z=-.135-.055*smooth(0,.35,t)-.04*t+.085*u*u*(1-t*.35)+f-(sd?0:.014);
    const w1=smooth(.02,.45,t),w2=smooth(.35,1,t),c=1-w1,b=w1*(1-w2),d=w1*w2,ny=0,nx=(-u*.5-.9*t*cos(u*9.5+1)*.3)*(sd?-1:1),e=.8+.2*sin(u*9.5+1);
    g[sd].push(G.v([x,y+(j===Y?.012*sin(u*23):0),z],[nx,ny+.1,sd?1:-1],o.c.map(q=>q*(sd?.55:1)),o.m||MAT.CLOTH,sd?.35:clamp(.55+.45*e),0,[BN.che,BN.ca1,BN.ca2,c,b,d]))}
  const w=X+1;for(let j=0;j<Y;j++)for(let i=0;i<X;i++){const a=j*w+i;G.q(g[0][a],g[0][a+1],g[0][a+w+1],g[0][a+w]);G.q(g[1][a],g[1][a+w],g[1][a+w+1],g[1][a+1])}
  for(let j=0;j<Y;j++)for(const i of[0,X]){const a=j*w+i;i?G.q(g[0][a],g[1][a],g[1][a+w],g[0][a+w]):G.q(g[0][a],g[0][a+w],g[1][a+w],g[1][a])}
  for(let i=0;i<X;i++){const a=Y*w+i;G.q(g[0][a],g[0][a+1],g[1][a+1],g[1][a])}}
// écharpe : deux pans étroits animés par les os à ressort
function scarfSheet(G,o,lod){const Y=lod?6:14;for(const[sx,w0,l]of[[-.045,.060,.80],[.050,.055,.66]]){const g=[[],[]];for(let sd=0;sd<2;sd++)for(let j=0;j<=Y;j++)for(let i=0;i<=3;i++){const u=i/3*2-1,t=j/Y,y=lerp(1.515,1.515-l,t),w=w0*(1+.45*t),f=.014*sin(u*3+t*9)+.022*sin(t*7+sx*40)*t,x=sx*(1+t*1.3)+u*w,z=-.105-.055*smooth(0,.25,t)-.05*t+f-(sd?0:.007),w1=smooth(.0,.35,t),w2=smooth(.35,1,t);
    g[sd].push(G.v([x,y+(j===Y?.022*(i&1):0),z],[u*.35,.05,sd?1:-1],o.echarpe.map(q=>q*(sd?.86:1)*(.92+.08*sin(t*40))),MAT.CLOTH2,sd?.7:.95,0,[BN.che,BN.ca1,BN.ca2,1-w1,w1*(1-w2),w1*w2]))}
  for(let j=0;j<Y;j++)for(let i=0;i<3;i++){const a=j*4+i;G.q(g[0][a],g[0][a+1],g[0][a+5],g[0][a+4]);G.q(g[1][a],g[1][a+4],g[1][a+5],g[1][a+1])}}}
// coiffes de métal et de feutre : profils tournés, attachés à la tête
function tourne3(G,pr,sg,col,m,defo,o={}){const g=[];for(let j=0;j<pr.length;j++){const a=pr[max(j-1,0)],b=pr[min(j+1,pr.length-1)],tr=b[0]-a[0],ty=b[1]-a[1],l=hypot(tr,ty)||1,nr=ty/l*-1*(o.inv?-1:1),ny=tr/l*(o.inv?-1:1),r=[];for(let i=0;i<=sg;i++){const t=i/sg*TAU,p=[sin(t)*pr[j][0],pr[j][1],cos(t)*pr[j][0]*1.09-.004];if(defo)defo(p,t,pr[j][0]);r.push(G.v(p,[sin(t)*-nr,-ny*-1,cos(t)*-nr],Array.isArray(col[0])?col[j]:col,m,o.ao??1,0,[BN.hea,BN.hea,BN.hea,1,0,0]))}g.push(r)}
  for(let j=0;j<pr.length-1;j++)for(let i=0;i<sg;i++)G.q(g[j][i],g[j+1][i],g[j+1][i+1],g[j][i+1])}
function coiffes(G,o,lod){const S=lod?10:26;if(o.chapel){const c=o.chapel,d=c.map(q=>q*.8);tourne3(G,[[.001,1.892],[.035,1.888],[.068,1.872],[.094,1.842],[.108,1.805],[.112,1.774],[.128,1.764],[.160,1.750],[.196,1.724],[.200,1.720]],S,c,MAT.IRON);tourne3(G,[[.200,1.720],[.193,1.721],[.155,1.744],[.105,1.760]],S,d,MAT.IRON,null,{ao:.45});tourne3(G,[[.1135,1.790],[.1165,1.786],[.1165,1.774],[.1135,1.770]],S,[.62,.50,.30],MAT.GOLD)}
  if(o.feutre){const c=o.feutre,d=c.map(q=>q*.7),D=(p,t,r)=>{if(r>.125){const k=(r-.125)/.12,q=sin(t);p[1]+=k*k*(q>0?.095*pow(q,1.5):.018*abs(q))-k*.016*cos(t);p[0]*=1-(q>0?.22*k*q:0)}};tourne3(G,[[.001,1.880],[.045,1.884],[.080,1.878],[.100,1.862],[.110,1.830],[.116,1.795],[.120,1.782],[.150,1.780],[.200,1.782],[.245,1.786],[.248,1.783]],S,c,MAT.LEATHER,D);tourne3(G,[[.248,1.783],[.243,1.780],[.180,1.775],[.105,1.776]],S,d,MAT.LEATHER,D,{ao:.42});tourne3(G,[[.1185,1.812],[.1215,1.808],[.1245,1.789],[.1215,1.785]],S,o.ruban||[.7,.25,.2],MAT.CLOTH2);
    if(o.plume){const N=lod?5:12,c2=o.plume;for(const s of[1,-1])for(let i=0;i<N;i++){const P=u=>[.125+.030*sin(u*3),1.80+.115*sin(u*2.1),.03-.30*u],W=u=>.036*pow(sin(PI*min(1,u*.92+.06)),.6)*(1+.12*sin(u*50)),a=i/N,b=(i+1)/N,p=P(a),q=P(b),v=(k,u,e)=>G.v([k[0]+e*W(u)*.55,k[1]+e*W(u),k[2]],[s*.8,.5,.1],c2,MAT.CLOTH2,.9,0,[BN.hea,BN.hea,BN.hea,1,0,0]),A=v(p,a,-1),B=v(q,b,-1),C=v(q,b,1),E=v(p,a,1);s>0?G.q(A,B,C,E):G.q(A,E,C,B)}}}}
const pleins=L=>L.map(p=>p.f.plein?{...p,f:p.f.plein}:p);
const STEEL=[.66,.68,.72],DARKM=[.42,.43,.46];
const ARCH=[
 {name:'heros',torso:{m:MAT.LEATHER,c:[.40,.30,.23],t:.010},sleeve:{m:MAT.CLOTH2,c:[.80,.77,.70],t:.018},skirt:{m:MAT.CLOTH,c:[.9,.9,.9],y:.70,r:.0},skirt2:{m:MAT.LEATHER,c:[.34,.25,.19],y:.84,r:.012},bracer:[.42,.29,.20],legs:[.31,.31,.34],wraps:[.31,.31,.34],boots:[.33,.23,.16],revers:[.46,.33,.23],bh:.42,belt:[.30,.20,.14],strap:[.36,.25,.17],hair:'court',capuche:[.215,.305,.345],face:[.76,.62,.54],masque:[.27,.33,.37],echarpe:[.76,.45,.29],sash:[.76,.45,.29],epaule:[.36,.26,.19],foreM:MAT.CLOTH2,foreC:[.80,.77,.70],neckM:MAT.CLOTH2,neckC:[.76,.45,.29],glove:[.30,.21,.15],bulk:.99,pans:1,fin:.0165},
 {name:'garde',torso:{m:MAT.CLOTH,c:[.9,.9,.9],t:.020},sleeve:{m:MAT.CLOTH,c:[.85,.85,.85],t:.016},skirt:{m:MAT.CLOTH,c:[.85,.85,.85],y:.66,r:.012},bracer:[.32,.23,.16],legs:[.62,.57,.48],wraps:[.62,.57,.48],boots:[.24,.17,.13],bh:.36,belt:[.28,.19,.13],strap:[.70,.64,.52],hair:'court',beard:.07,chapel:[.62,.64,.67],foreM:MAT.CLOTH,foreC:[.75,.75,.75],neckM:MAT.MAIL,neckC:STEEL,bulk:1.03,glove:[.26,.19,.14]},
 {name:'cuirassier',torso:{m:MAT.CLOTH,c:[.8,.8,.8],t:.012},sleeve:{m:MAT.MAIL,c:STEEL,t:.014,hem:1},skirt:{m:MAT.CLOTH,c:[.8,.8,.8],y:.64,r:.016},bracer:[.28,.20,.14],legs:[.30,.29,.29],wraps:[.30,.29,.29],boots:[.20,.15,.12],bh:.42,belt:[.24,.17,.12],hair:'court',beard:.05,chapel:[.52,.54,.58],plastron:[.60,.62,.66],epaule:[.58,.60,.64],epM:MAT.IRON,foreM:MAT.CLOTH,foreC:[.7,.7,.7],neckM:MAT.MAIL,neckC:STEEL,bulk:1.08,glove:[.22,.16,.12]},
 {name:'capitaine',torso:{m:MAT.CLOTH,c:[.92,.92,.92],t:.016},sleeve:{m:MAT.CLOTH,c:[.88,.88,.88],t:.022},skirt:{m:MAT.CLOTH,c:[.88,.88,.88],y:.50,r:.03},bracer:[.62,.48,.26],legs:[.26,.24,.25],wraps:[.26,.24,.25],boots:[.18,.13,.11],revers:[.40,.28,.20],bh:.46,belt:[.62,.48,.26],strap:[.70,.56,.32],hair:'long',beard:.09,feutre:[.24,.20,.20],ruban:[.80,.64,.34],plume:[.90,.86,.78],foreM:MAT.CLOTH,foreC:[.8,.8,.8],neckM:MAT.CLOTH2,neckC:[.88,.84,.76],cape:{y:.82,c:[.7,.7,.7]},sash:[.80,.64,.34],bulk:1.04,glove:[.55,.45,.34]},
 {name:'colosse',torso:{m:MAT.SCALE,c:[.42,.39,.38],t:.022},sleeve:{m:MAT.MAIL,c:DARKM,t:.018,hem:1},skirt:{m:MAT.CLOTH,c:[.7,.7,.7],y:.42,r:.03},skirt2:{m:MAT.SCALE,c:[.42,.39,.38],y:.74,r:.03},bracer:[.40,.34,.26],legs:[.20,.18,.19],wraps:[.20,.18,.19],boots:[.16,.12,.10],bh:.44,belt:[.55,.43,.24],strap:[.28,.20,.15],hair:'none',beard:.17,fur:[.24,.21,.20],epaule:[.40,.40,.43],epM:MAT.IRON,foreM:MAT.CLOTH2,foreC:[.24,.21,.21],neckM:MAT.MAIL,neckC:DARKM,cape:{y:.34,c:[.6,.6,.6]},bulk:1.16,glove:[.18,.14,.11]},
 {name:'civil',torso:{m:MAT.CLOTH,c:[.92,.92,.92],t:.014},sleeve:{m:MAT.CLOTH2,c:[.80,.76,.68],t:.020},skirt:{m:MAT.CLOTH,c:[.88,.88,.88],y:.72,r:.01},legs:[.46,.38,.30],wraps:[.62,.57,.50],boots:[.30,.21,.15],bh:.20,belt:[.36,.25,.17],hair:'court',beard:.04,coiffe:[.55,.34,.26],neckM:MAT.SKIN,bulk:.99},
 {name:'civile',torso:{m:MAT.CLOTH,c:[.92,.92,.92],t:.006},sleeve:{m:MAT.CLOTH2,c:[.84,.81,.74],t:.022},skirt:{m:MAT.CLOTH,c:[.88,.88,.88],y:.10,r:.10},legs:[.4,.35,.3],wraps:[.5,.45,.4],boots:[.28,.2,.15],bh:.14,belt:[.5,.34,.24],hair:'long',coiffe:[.82,.76,.66],fichu:1,neckM:MAT.SKIN,bulk:.88}];
const DETAIL=[.0265,.0125,.0125,.0140];
function* buildWarrior(a){ // trois niveaux de détail par personnage
  const w=warrior(a),out=[],H=REST[7*3],hy=REST[7*3+1],fin=a.fin||.0215;
  {const G=new Geo();G.sculpt(w.body,[-.68,.0,-.32],[.68,1.66,.32],fin,.016,w.body.concat(w.acc));yield;
   G.sculpt(w.acc,[-.64,.62,-.25],[.64,1.58,.27],.0125,.016,w.body.concat(w.acc));yield;
   G.sculpt(w.head,[-.15,1.42,-.27],[.15,1.95,.24],a.fin?.0098:.0120,.02);yield;
   for(const s of[1,-1])G.sculpt(w.hand.filter(p=>p.f(s*H,hy,-.01)<.12),[s*H-.095,hy-.075,-.085],[s*H+.095,hy+.085,.07],.0125);
   if(a.cape)capeSheet(G,a.cape,0);if(a.pans)scarfSheet(G,a,0);coiffes(G,a,0);out.push(G);yield}
  {const G=new Geo();G.sculpt(w.body.concat(pleins(w.acc),w.hand.filter((p,i)=>i%11===0)),[-.72,.0,-.34],[.72,1.68,.34],.037,.03);
   G.sculpt(pleins(w.head),[-.17,1.42,-.29],[.17,1.97,.26],.0245,.02);if(a.cape)capeSheet(G,a.cape,1);if(a.pans)scarfSheet(G,a,1);coiffes(G,a,1);out.push(G);yield}
  {const G=new Geo();G.sculpt(w.body.concat(pleins(w.acc),pleins(w.head).filter(p=>!p.sub),w.hand.filter((p,i)=>i%11===0)),[-.74,.0,-.36],[.74,1.99,.36],.066,.04);if(a.cape)capeSheet(G,a.cape,1);coiffes(G,a,1);out.push(G);yield}
  return out}
