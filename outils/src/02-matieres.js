// ============================================================
// MATIÈRES DE LA VILLE : relief calculé par la carte graphique (enduit, pierre, tuile, bois, pavé, brique, dalle, toile, terre)
// ============================================================
const NMUR=9;
const FS_MUR=`#version 300 es
precision highp float;precision highp int;in vec2 vU;uniform int uL;uniform float uE;out vec4 o;
uint H(uvec3 p){p=p*uvec3(1597334677u,3812015801u,2798796415u);uint h=(p.x^p.y^p.z)*1597334677u;return h^(h>>15);}
float h1(ivec2 c,int s){return float(H(uvec3(uvec2(c),uint(s)))&0xffffffu)/16777215.;}
ivec2 wr(ivec2 c,ivec2 p){return ivec2(((c.x%p.x)+p.x)%p.x,((c.y%p.y)+p.y)%p.y);}
float vn(vec2 x,ivec2 p,int s){ivec2 i=ivec2(floor(x));vec2 f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(h1(wr(i,p),s),h1(wr(i+ivec2(1,0),p),s),f.x),mix(h1(wr(i+ivec2(0,1),p),s),h1(wr(i+ivec2(1,1),p),s),f.x),f.y);}
float fb(vec2 u,int p,int n,int s){float a=.5,t=0.,r=0.;for(int i=0;i<n;i++){r+=a*vn(u*float(p),ivec2(p),s+i);t+=a;a*=.52;p*=2;}return r/t;}
float rid(vec2 u,int p,int n,int s){return 1.-abs(fb(u,p,n,s)*2.-1.);}
// cellules de Voronoï répétables : distance au bord, identifiant
vec3 vor(vec2 x,ivec2 p,int s,float j){ivec2 i=ivec2(floor(x));vec2 f=fract(x);float d1=9.,d2=9.;ivec2 id=ivec2(0);
 for(int y=-1;y<=1;y++)for(int k=-1;k<=1;k++){ivec2 c=ivec2(k,y),w=wr(i+c,p);vec2 q=vec2(c)+.5+(vec2(h1(w,s),h1(w,s+7))-.5)*j-f;float d=dot(q,q);if(d<d1){d2=d1;d1=d;id=w;}else if(d<d2)d2=d;}
 return vec3(sqrt(d2)-sqrt(d1),h1(id,s+3),sqrt(d1));}
vec2 F(vec2 u){ // x relief, y teinte
 if(uL==0){float a=fb(u,3,5,1),b=fb(u,14,4,9),c=rid(u+vec2(fb(u,4,3,21)*.12),3,4,31);float cr=smoothstep(.988,.998,c)*smoothstep(.52,.62,fb(u,3,2,40));float tr=fb(vec2(u.x*.5+u.y*.5,u.y),6,2,55);
  return vec2(.45+.30*a+.22*b+.08*tr-.20*cr,.52+.55*(a-.5)+.30*(b-.5)-.22*cr);}
 if(uL==1){ // pierre de taille : quatre assises décalées
  float ny=4.,y=u.y*ny;int r=int(floor(y));float nb=2.+float(r&1);float x=u.x*nb+h1(ivec2(r,3),5);float w=.18*(vn(u*vec2(5.,5.),ivec2(5),77)-.5);x+=w*.25;
  float fx=fract(x),fy=fract(y);int ci=int(floor(x));ci=((ci%int(nb))+int(nb))%int(nb);float id=h1(ivec2(ci,r),11);
  float ex=min(fx,1.-fx)/nb,ey=min(fy,1.-fy)/ny;float e=min(ex,ey)+(fb(u,12,3,13)-.5)*.012;float j=smoothstep(.004,.022,e);
  float s=fb(u,10,5,17),p=smoothstep(.60,.75,fb(u,22,3,19));
  return vec2(j*(.52+.22*id+.30*s-.20*p),mix(.34,.42+.36*id+.35*(s-.5),j)-.12*p);}
 if(uL==2){ // tuiles canal : huit colonnes, quatre rangs qui se recouvrent
  float X=u.x*8.;int cx=int(floor(X));float ph=h1(ivec2(cx,1),3)*.12;float Y=u.y*4.+ph+(vn(u*8.,ivec2(8),71)-.5)*.10;int cy=int(floor(Y));cy=((cy%4)+4)%4;float fx=fract(X)-.5,fy=fract(Y);
  float id=h1(ivec2(cx,cy),23),id2=h1(ivec2(cx,cy),29);fx+=(id-.5)*.07;float w=.34+.05*fy;float q=1.-pow(abs(fx)/w,2.);float t=q>0.?sqrt(q):0.;
  float g=1.-smoothstep(0.,1.,q>0.?1.:0.);float cc=.16*(1.-pow(abs(abs(fx)-.5)/.2,2.));
  float lip=smoothstep(1.,.93,fy);float h=t>0.?(.30+.55*t)*(.72+.28*fy)*mix(.55,1.,lip):max(cc,0.)*.6;
  float s=fb(u,20,4,37);h+=.07*(s-.5);float ti=.40+.42*id+.25*(s-.5)-.20*step(.88,id2)+.22*step(id2,.08);
  return vec2(h,t>0.?ti:.16);}
 if(uL==3){float X=u.x*6.;int c=int(floor(X));float id=h1(ivec2(c,2),41),fx=fract(X);float gx=vn(vec2(u.x*96.,u.y*3.+id*0.),ivec2(96,3),43),gg=vn(vec2(u.x*220.,u.y*6.),ivec2(220,6),47);
  float kn=vor(vec2(X,u.y*2.),ivec2(6,2),49,.9).z;float k=smoothstep(.16,.05,kn);float e=smoothstep(.0,.035,min(fx,1.-fx));
  return vec2(e*(.50+.28*gx+.16*gg+.12*id-.25*k),(.42+.30*id+.32*(gx-.5)+.16*(gg-.5)-.25*k)*mix(.35,1.,e));}
 if(uL==4){ // pavés bombés, lits irréguliers
  vec2 q=u*vec2(9.,11.);q+=(vec2(vn(u*6.,ivec2(6),51),vn(u*6.,ivec2(6),53))-.5)*.5;int r=int(floor(q.y));r=((r%11)+11)%11;q.x+=.5*float(r&1)+(h1(ivec2(r,9),2)-.5)*.3;
  vec3 v=vor(q,ivec2(9,11),57,.32);float d=smoothstep(.02,.34,v.x);float s=fb(u,26,4,59);
  return vec2(pow(d,.55)*(.68+.22*v.y)+.10*(s-.5)*d,mix(.20,.40+.42*v.y+.22*(s-.5),smoothstep(.02,.15,v.x)));}
 if(uL==5){float ny=12.,y=u.y*ny;int r=int(floor(y));float x=u.x*4.+.5*float(r&1);int c=int(floor(x));c=((c%4)+4)%4;float fx=fract(x),fy=fract(y),id=h1(ivec2(c,r),61);
  float e=min(min(fx,1.-fx)/4.,min(fy,1.-fy)/ny)+(fb(u,20,3,63)-.5)*.010;float j=smoothstep(.003,.012,e);float s=fb(u,30,3,67);
  return vec2(j*(.62+.20*id+.24*(s-.5)),mix(.80,.30+.46*id+.3*(s-.5),j));}
 if(uL==6){vec3 v=vor(u*5.+(vec2(vn(u*9.,ivec2(9),81),vn(u*9.,ivec2(9),83))-.5)*.25,ivec2(5),79,.95);float j=smoothstep(.03,.12,v.x);float s=fb(u,12,5,85);
  return vec2(j*(.62+.16*v.y+.20*(s-.5)),mix(.30,.46+.24*v.y+.32*(s-.5),j));}
 if(uL==7){vec2 q=u*90.;float k=mod(floor(q.x)+floor(q.y),2.);float w=k>.5?abs(sin(q.x*3.1416)):abs(sin(q.y*3.1416));float f=fb(u,4,4,87);return vec2(.25*w+.6*f,.45+.25*f+.15*w);}
 float a=fb(u,5,6,91),g=fb(u,40,3,93),v=vor(u*16.,ivec2(16),95,.9).z;float p=smoothstep(.32,.12,v)*step(.55,fb(u,16,2,97));return vec2(.5*a+.22*g+.35*p,.40+.4*(a-.5)+.25*(g-.5)+.16*p+.1);}
void main(){vec2 c=F(vU),a=F(vU+vec2(uE,0.)),b=F(vU+vec2(0.,uE));float k=uL==2?.030:uL==4?.020:uL==0?.012:uL==3?.012:.016;
 vec3 n=normalize(vec3((c.x-a.x)*k/uE,(c.x-b.x)*k/uE,1.)*vec3(8.,8.,1.));o=vec4(n.xy*.5+.5,clamp(c.x,0.,1.),clamp(c.y,0.,1.));}`;
function murTexture(S){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+UNITS.uMur);gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY,round(Math.log2(S))+1,gl.RGBA8,S,S,NMUR);
  const p=program(VS_POST,FS_MUR);finish(p);GLX.progs.splice(GLX.progs.indexOf(p),1);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.useProgram(p.p);gl.bindVertexArray(R.empty);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.viewport(0,0,S,S);
  gl.uniform1f(p.u.uE,1/S);for(let l=0;l<NMUR;l++){gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,t,0,l);gl.uniform1i(p.u.uL,l);gl.drawArrays(gl.TRIANGLES,0,3)}
  gl.deleteFramebuffer(f);gl.activeTexture(gl.TEXTURE0+UNITS.uMur);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  const af=gl.getExtension('EXT_texture_filter_anisotropic');if(af)gl.texParameterf(gl.TEXTURE_2D_ARRAY,af.TEXTURE_MAX_ANISOTROPY_EXT,min(R.Q.aniso||4,gl.getParameter(af.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));R.mur=t}

// matières des bâtiments : couche, 1/échelle (m), rugosité, relief
const VM={ENDUIT:0,PIERRE:1,TUILE:2,BOIS:3,PAVE:4,BRIQUE:5,DALLE:6,TOILE:7,TERRE:8,VITRE:9,FER:10,FEUILLE:11,CUIVRE:12,LUMIERE:13,CORDE:14,PORTE:15,EAU:16,HERBE:17};
const VMT=new Float32Array([
 0,.30,.92,.75,  1,.5,.85,1.1,  2,.625,.80,1.25, 3,.7,.78,.9, 4,.62,.72,1.2, 5,1.35,.88,1.0, 6,.72,.74,.75, 7,1.6,.95,.8, 8,.35,.95,1.0,
 0,1,.10,0,  0,2,.45,.3, 8,1,.85,0, 0,1.2,.42,.5, 0,1,.5,0, 7,4,.9,.6, 3,1.1,.70,1.0, 0,1,.1,0, 8,.6,.95,.8]);
