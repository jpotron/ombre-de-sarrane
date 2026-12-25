// ============================================================
// SHADERS
// ============================================================
const VS_VILLE=HEAD+`layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aC;layout(location=3) in vec2 aU;layout(location=4) in uvec4 aM;
out vec3 vW,vN;out vec2 vU;out vec4 vC;flat out ivec3 vM;
void main(){vec3 p=aP;int m=int(aM.x);
 if(m==11){float k=float(aM.z)/255.;p.xz+=uWind.xz*uWind.y*k*(sin(uCam.w*1.7+p.x*.9+p.z*.7)*.10+sin(uCam.w*4.3+p.y*3.)*.03);}
 if(m==7&&aM.z>0u){float k=float(aM.z)/255.;float w=sin(uCam.w*2.6+p.x*1.7+p.z*1.3)*.5+sin(uCam.w*4.7+p.y*2.+p.x)*.3;p+=vec3(uWind.x,.12,uWind.z)*uWind.y*k*(w*.16+.10);}
 vW=p;vN=aN.xyz;vC=vec4(aC.rgb,aN.w);vU=aU;vM=ivec3(m,int(aM.y),int(aM.z));gl_Position=uVP*vec4(p,1.);}`;
const VS_VILLE_SH=HEAD+`layout(location=0) in vec3 aP;uniform mat4 uM;void main(){gl_Position=uM*vec4(aP,1.);}`;
const FS_NONE=`#version 300 es
precision mediump float;void main(){}`;
const FS_VILLE=HEAD+LIGHT+`
uniform sampler2DArray uMur;uniform sampler2D uNoise;uniform vec4 uMv[18];
in vec3 vW,vN;in vec2 vU;in vec4 vC;flat in ivec3 vM;out vec4 o;
void main(){
 int m=vM.x;float sd=float(vM.y)*.0039216;vec3 Ng=normalize(vN);
 if(!gl_FrontFacing)Ng=-Ng;
 vec4 mp=uMv[m];vec3 N=Ng;vec2 uv=vU*mp.y;vec2 ux=dFdx(uv),uy=dFdy(uv);
 float dist=distance(uCam.xyz,vW);
 vec3 p1=dFdx(vW),p2=dFdy(vW),b0=cross(p2,Ng),a0=cross(Ng,p1);vec3 T=b0*ux.x+a0*uy.x,B=b0*ux.y+a0*uy.y;float iv=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-14));T*=iv;B*=iv;
 vec4 t=textureGrad(uMur,vec3(uv,mp.x),ux,uy);
 vec4 n1=texture(uNoise,vU*.055+sd*3.1),n2=texture(uNoise,vU*.27+sd*7.7);
 vec3 alb=vC.rgb*vC.rgb;float ro=mp.z,me=0.,ao=vC.a,rel=mp.w,wr=0.;vec3 em=vec3(0);float hs=vU.y;
 vec2 tn=(t.xy*2.-1.);
 if(m==0){ // enduit à la chaux : coulures, éclats, brique mise à nu, pied humide
  float mac=n1.r*.6+n1.g*.4;alb*=mix(.74,1.16,mac)*(.62+.72*t.w);
  alb=mix(alb,alb*vec3(1.10,.98,.84),n2.g*.5);
  float st=texture(uNoise,vec2(vU.x*.85+sd*5.,vU.y*.045)).g;alb*=1.-.28*smoothstep(.45,.85,st)*smoothstep(-.5,2.5,vU.y);
  float k=n1.b*.45+n2.r*.55+.16*smoothstep(2.6,.2,hs);float br=smoothstep(.800,.825,k);
  if(br>.001){vec2 u5=vU*uMv[5].y;vec4 q=textureGrad(uMur,vec3(u5,5.),dFdx(vU)*uMv[5].y,dFdy(vU)*uMv[5].y);vec3 bc=vec3(.33,.19,.135)*(.45+.95*q.w);alb=mix(alb,bc,br);tn=mix(tn,q.xy*2.-1.,br);ao*=1.-.35*br*(1.-q.z);
   float ed=smoothstep(.77,.80,k)*(1.-br);alb*=1.+.15*ed;}
  float hu=smoothstep(1.5,-.1,hs+(n2.r-.5)*1.4);alb=mix(alb,alb*vec3(.50,.50,.44),hu*.85);ao*=mix(1.,.72,smoothstep(.45,.0,hs));
 }else if(m==1){alb*=(.42+1.02*t.w)*mix(.78,1.12,n1.g);alb=mix(alb,vec3(.10,.115,.055),smoothstep(.62,.86,n1.r*.6+n2.g*.5)*smoothstep(-.2,.8,Ng.y+.35)*.55);
  float st=texture(uNoise,vec2(vU.x*.7+sd*3.,vU.y*.05)).r;alb*=1.-.35*smoothstep(.5,.9,st)*step(abs(Ng.y),.5);ao*=mix(.62,1.,smoothstep(.1,.5,t.z));
 }else if(m==2){alb*=mix(vec3(.55,.42,.36),vec3(1.32,1.22,1.05),t.w)*mix(.80,1.14,n1.r);
  float li=smoothstep(.60,.80,n1.g*.55+n2.b*.45);alb=mix(alb,vec3(.20,.20,.135),li*.55*smoothstep(.2,.7,t.z));alb=mix(alb,vec3(.055,.07,.03),smoothstep(.70,.86,n2.r*.6+n1.b*.4)*(1.-t.z)*.8);
  ao*=mix(.30,1.,smoothstep(.08,.55,t.z));
 }else if(m==3||m==15){alb*=(.35+1.15*t.w)*mix(.8,1.1,n1.r);ao*=mix(.6,1.,t.z);if(m==15){alb*=mix(1.,.55,smoothstep(.9,.0,hs));}
 }else if(m==4){alb*=(.40+1.05*t.w)*mix(.72,1.12,n1.r);ao*=mix(.42,1.,smoothstep(.1,.6,t.z));alb=mix(alb,vec3(.07,.085,.035),smoothstep(.55,.75,n1.g)*(1.-smoothstep(.2,.5,t.z))*.8);ro=mix(ro,.55,smoothstep(.5,.9,t.z)*.6);
 }else if(m==5){alb*=.45+.95*t.w;ao*=mix(.6,1.,t.z);
 }else if(m==6){alb*=(.45+.95*t.w)*mix(.76,1.12,n1.r);ao*=mix(.5,1.,smoothstep(.1,.5,t.z));
 }else if(m==7){alb*=.62+.6*t.w;wr=.45;float sb=max(dot(-normalize(uCam.xyz-vW),uSun.xyz),0.);em=alb*uSunC.rgb*max(dot(-Ng,uSun.xyz),0.)*.35*shadow(vW,-Ng);
 }else if(m==8||m==17){alb*=(.5+.9*t.w)*mix(.75,1.15,n1.r);
 }else if(m==9){ // vitre à petits carreaux ; vU est en fraction de fenêtre
  vec2 g=abs(fract(vU*vec2(2.,3.))-.5);float mu=smoothstep(.455,.475,max(g.x,g.y));vec2 ce=floor(vU*vec2(2.,3.));float r1=fract(sin(dot(ce,vec2(12.9,78.2))+sd*91.)*4375.5);
  float lum=step(.52,sd)*uGO.w;alb=mix(vec3(.018,.022,.026),vec3(.10,.075,.05),mu);ro=mix(.09+.1*r1,.8,mu);rel=0.;N=normalize(N+(T*(r1-.5)+B*(fract(r1*7.)-.5))*.05*(1.-mu));
  ao*=mix(.45,1.,smoothstep(.0,.12,min(1.-vU.y,min(vU.x,1.-vU.x))));em=vec3(1.35,.60,.17)*lum*(1.-mu*.92)*(.22+.78*smoothstep(.75,.05,length((vU-vec2(.5,.30))*vec2(1.,.8))))*(.7+.6*r1);
 }else if(m==10){alb*=.6+.6*n2.r;me=.75;alb=mix(alb,vec3(.16,.07,.03),smoothstep(.55,.8,n2.g)*.7);me*=1.-smoothstep(.55,.8,n2.g)*.7;
 }else if(m==11){vec2 q=vU*2.-1.;float r=abs(q.x)*(1.+.35*q.y)+max(q.y*q.y-.0,0.)*.55;if(r>.62+.2*n2.r)discard;rel=0.;alb*=.65+.75*fract(sd*7.3);alb*=1.-.35*smoothstep(.05,.0,abs(q.x));wr=.35;
  float sb=pow(max(dot(-normalize(uCam.xyz-vW),uSun.xyz),0.),3.);em=alb*uSunC.rgb*(.35*max(dot(-Ng,uSun.xyz),0.)+sb*.5)*shadow(vW,vec3(0,1,0));
 }else if(m==12){float k=smoothstep(.35,.65,n1.r*.6+n2.g*.4);alb=mix(vec3(.13,.30,.25),vec3(.30,.17,.09),k*.45)*(.6+.7*t.w);me=.35;
 }else if(m==13){em=vec3(4.2,2.0,.62)*max(uGO.w,.10)*vC.a;alb=vec3(.4,.3,.15);rel=0.;
 }else if(m==14){alb*=.6+.7*t.w;
 }else if(m==16){vec2 rw=texture(uNoise,vW.xz*.55+vec2(uCam.w*.05,uCam.w*.03)).rg+texture(uNoise,vW.zx*1.3-vec2(uCam.w*.09,0.)).gr-1.;alb=vec3(.045,.105,.105);ro=.07;rel=0.;N=normalize(vec3(rw.x*.45,1.,rw.y*.45));vec3 vv=normalize(uCam.xyz-vW);em=uSky.rgb*(.03+.50*pow(1.-clamp(dot(N,vv),0.,1.),2.5))+uSky.rgb*vec3(.45,.85,.80)*.035*(1.+rw.x);}
 N=normalize(N+(T*tn.x+B*tn.y)*rel*mix(1.,.45,smoothstep(12.,70.,dist)));
 // pluie : surfaces sombres et luisantes, flaques
 float we=uGnd.w;if(we>.02&&m!=9&&m!=13&&m!=11){float up=smoothstep(.2,.8,Ng.y);alb*=1.-we*(.22+.20*up);ro=mix(ro,ro*mix(.62,.34,up),we);
  if(up>.5&&(m==4||m==6)){float pu=smoothstep(.50,.62,n1.g*.7+n1.r*.35-.12+.10*(1.-t.z))*we;vec2 rp=(texture(uNoise,vW.xz*2.1+vec2(fract(uCam.w*3.7),fract(uCam.w*2.9))).xy-.5)*uStorm.y*smoothstep(18.,4.,dist);N=normalize(mix(N,normalize(vec3(rp.x*.4,1.,rp.y*.4)),pu));ro=mix(ro,.05,pu);alb*=1.-.45*pu;}}
 // ombre de contact sous les personnages
 if(Ng.y>.3&&dist<40.){for(int i=0;i<8;i++){vec3 d=vW-uPush[i].xyz;float q=dot(d.xz,d.xz)+d.y*d.y*3.;ao*=1.-uPush[i].w*.72*exp(-q*7.);}}
 float nz=dot(N,normalize(uCam.xyz-vW));if(nz<0.)N=normalize(N-1.02*nz*normalize(uCam.xyz-vW));
 float sh=shadow(vW,Ng);
 vec3 c=lit(vW,N,Ng,alb,ro,me,ao,sh,wr)+em+(alb+pow(1.-ro,3.)*.08)*fireL(vW,N)*ao;
 o=vec4(tone(fogIt(c,vW)),0.);}`;

// ---- personnages ----
const FS_SURF=HEAD+LIGHT+`
uniform sampler2DArray uDet;uniform sampler2D uNoise;uniform vec4 uMat[36];
in vec3 vW;in vec3 vN;in vec3 vR;in vec3 vRN;in vec4 vC;in vec4 vI;in vec3 vT;flat in int vM;out vec4 o;
void main(){
 vec4 m0=uMat[vM*2],m1=uMat[vM*2+1];float tm=floor(vI.y*.1+.01),fl=vI.y-tm*10.;
 vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 V=normalize(uCam.xyz-vW);
 if(vM==1||vM==2){float q=dot(N,V);if(q<0.)N=normalize(N-2.*q*V);}
 vec3 Ng=N;
 vec3 an=abs(vRN),q=vR*m0.y,dx=dFdx(q),dy=dFdy(q);vec2 uv,ux,uy;
 if(an.y>max(an.x,an.z)*1.25){uv=q.xz;ux=dx.xz;uy=dy.xz;}else if(an.x>an.z){uv=q.zy;ux=dx.zy;uy=dy.zy;}else{uv=q.xy;ux=dx.xy;uy=dy.xy;}
 vec4 t=textureGrad(uDet,vec3(uv,m0.x),ux,uy);
 float ao=vC.a*mix(1.,.45+.55*t.z,min(m1.x,1.)*.7),ro=m0.z,me=m0.w;
#ifndef LOWQ
 vec3 p1=dFdx(vW),p2=dFdy(vW),b=cross(p2,N),a=cross(N,p1);vec3 T=b*ux.x+a*uy.x,B=b*ux.y+a*uy.y;float iv=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));
 vec2 tn=(t.xy*2.-1.)*m1.x;N=normalize(N+(T*tn.x+B*tn.y)*iv);
#endif
 vec3 alb=vC.rgb*vC.rgb*mix(vec3(1),vT,m1.y)*(.32+1.02*t.w);
 if(vM==6)alb*=vI.z<.4?vec3(.16,.105,.07):vI.z<.7?vec3(.075,.055,.045):vI.z<.88?vec3(.30,.20,.11):vec3(.34,.33,.32);
 if(vM==10){float d=length(vec2(abs(vR.x)-.0305,vR.y-1.7115));alb=mix(vec3(.06,.055,.04),vec3(.52,.48,.44),smoothstep(.0052,.0066,d));if(d<.0026)alb=vec3(.005);}
 vec4 nz=texture(uNoise,vR.xy*.9+vR.zz*.7+vI.z),nf=texture(uNoise,vR.zy*2.3+vR.xx*1.7+vI.z*3.);
 if(vI.w>.5&&vM!=10){float gr=smoothstep(.15,.85,nf.g*.35+nz.g*.35+nf.r*.30);alb*=mix(.84,1.06,gr);ro=clamp(ro+(.5-gr)*.12,.05,1.);
  if(vM==0){alb=mix(alb,alb*vec3(1.08,.90,.85),smoothstep(.4,.8,nz.r)*.35);wr0:;}
  float mud=smoothstep(.55,.02,vR.y+(nz.r-.5)*.35)*.55;alb=mix(alb,vec3(.10,.082,.062),mud);ro=mix(ro,.85,mud);me*=1.-mud*.8;}
 float we=uGnd.w;alb*=1.-.30*we*(1.-me);ro=mix(ro,ro*.55,we);
 // sang
 float bn=nz.r*.45+nf.g*.35+nf.r*.20,bm=smoothstep(.0,.075,vI.x-bn*.92+.03),bw=smoothstep(.0,.30,vI.x-bn*.92+.16);
 alb*=mix(vec3(1),vec3(.62,.30,.27),bw*.8);alb=mix(alb,mix(vec3(.075,.0045,.003),vec3(.030,.0035,.0025),nf.b),bm*.93);ro=mix(ro,.30,bm*.8);me*=1.-bm;
 float sh=shadow(vW,Ng);
 vec3 c=lit(vW,N,Ng,alb,ro,me,ao,sh,m1.z)+(alb*(1.-me*.45)+me*.18)*fireL(vW,N)*ao;
 if(vM==0)c+=alb*uSunC.rgb*sh*vec3(.16,.045,.025)*smoothstep(-.35,.15,dot(N,uSun.xyz))*smoothstep(.45,.05,dot(N,uSun.xyz)); // peau : lumière qui traverse
 float nv=max(dot(N,V),0.);c+=alb*(uSky.rgb*.42+uSunC.rgb*.035)*ao*(.35+.65*nv); // lisibilité à l'ombre
 c+=uSunC.rgb*pow(1.-nv,3.5)*max(dot(-V,uSun.xyz)*.5+.5,0.)*.22*sh*(.3+alb);
 if(tm>.5)c+=vec3(.9,.10,.05)*pow(1.-nv,2.8)*.10*smoothstep(3.,8.,distance(uCam.xyz,vW))*uStorm.w*(1.-me);
 c+=fl*vec3(1.,.62,.38)*pow(1.-nv,2.4)*1.1;
 o=vec4(tone(fogIt(c,vW)),0.);}`.replace('wr0:;','');
const SKIN_FN=`
layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aC;layout(location=3) in uvec4 aB;layout(location=4) in vec4 aWt;
layout(location=5) in vec4 i0;layout(location=6) in vec4 i1;layout(location=7) in vec4 i2;uniform highp sampler2D uBones;
void skin(vec3 p,vec3 n,out vec3 wp,out vec3 wn){int row=int(i1.x+.5);vec4 r0=vec4(0),r1=vec4(0),r2=vec4(0);
 for(int k=0;k<3;k++){float w=aWt[k];int b=int(aB[k])*3;r0+=texelFetch(uBones,ivec2(b,row),0)*w;r1+=texelFetch(uBones,ivec2(b+1,row),0)*w;r2+=texelFetch(uBones,ivec2(b+2,row),0)*w;}
 vec4 q=vec4(p,1.);vec3 l=vec3(dot(r0,q),dot(r1,q),dot(r2,q))*i1.y,m=vec3(dot(r0.xyz,n),dot(r1.xyz,n),dot(r2.xyz,n));float c=cos(i0.w),s=sin(i0.w);
 wp=vec3(l.x*c+l.z*s,l.y,l.z*c-l.x*s)+i0.xyz;wn=vec3(m.x*c+m.z*s,m.y,m.z*c-m.x*s);}
`;
const VS_SKIN=HEAD+SKIN_FN+`out vec3 vW,vN,vR,vRN,vT;out vec4 vC,vI;flat out int vM;
void main(){vM=int(aB.w);vec3 w,n;skin(aP,aN.xyz,w,n);vW=w;vN=n;vR=aP;vRN=aN.xyz;vC=vec4(aC.rgb,aN.w);vT=i2.rgb;vI=vec4(i1.z,i1.w,i2.w,1.);gl_Position=uVP*vec4(w,1.);}`;
const VS_SKIN_SH=HEAD+SKIN_FN+`void main(){vec3 w,n;skin(aP,aN.xyz,w,n);gl_Position=uSVP*vec4(w,1.);}`;
const RIGID_IN=`
layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aC;layout(location=3) in uvec4 aB;
layout(location=5) in vec4 i0;layout(location=6) in vec4 i1;layout(location=7) in vec4 i2;layout(location=8) in vec4 i3;layout(location=9) in vec4 i4;
vec3 wpos(vec3 p){vec4 q=vec4(p,1.);return vec3(dot(i0,q),dot(i1,q),dot(i2,q));}
`;
const VS_RIGID=HEAD+RIGID_IN+`out vec3 vW,vN,vR,vRN,vT;out vec4 vC,vI;flat out int vM;
void main(){vec3 w=wpos(aP);vM=int(aB.w);vec3 n=aN.xyz;vW=w;vN=vec3(dot(i0.xyz,n),dot(i1.xyz,n),dot(i2.xyz,n));vR=aP;vRN=n;vC=vec4(aC.rgb,aN.w);vT=i3.rgb;vI=vec4(i3.a,i4.x,i4.y,0.);gl_Position=uVP*vec4(w,1.);}`;
const VS_RIGID_SH=HEAD+RIGID_IN+`void main(){gl_Position=uSVP*vec4(wpos(aP),1.);}`;

// ---- ciel, mer, côte lointaine ----
const VS_FULL=HEAD+`out vec2 vU;out vec3 vD;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vU=p;vec4 q=vec4(p*2.-1.,1.,1.);vec4 a=uIVP*vec4(q.xy,1.,1.);vD=a.xyz/a.w-uCam.xyz;gl_Position=vec4(q.xy,1.,1.);}`;
const FS_SKY=HEAD+LIGHT+`uniform sampler2D uNoise;in vec2 vU;in vec3 vD;out vec4 o;
float dens(vec2 u,float t){return texture(uNoise,u*.050+t).r*.56+texture(uNoise,u*.15-t*1.7+.3).g*.29+texture(uNoise,u*.47+t*2.).g*.15+texture(uNoise,u*1.3).r*.06;}
void main(){vec3 d=normalize(vD);vec3 c=skyCol(d);float s=max(dot(d,uSun.xyz),0.);float y=max(d.y,0.)+.16;vec2 u=d.xz/y;float t=uCam.w*.0013;
 float n=dens(u,t),cv=uZen.w,k=smoothstep(cv,cv+.26,n)*smoothstep(-.01,.10,d.y);
 vec2 sd=normalize(uSun.xz+1e-3)*.55;float n2=dens(u+sd*.45,t),sh=clamp((n2-n)*2.6+.45,0.,1.); // relief des nuages : densité vers le soleil
 vec3 li=mix(uFogC.rgb*1.1,uSky.rgb*1.15,.45)+uSunC.rgb*(.10+.30*pow(s,3.)+.55*pow(s,18.))+vec3(.75,.85,1.1)*uStorm.x*smoothstep(.35,.75,texture(uNoise,u*.03+uStorm.x*.1).g)*1.7;
 vec3 da=mix(uZen.rgb,uFogC.rgb,.5)*.70;vec3 cl=mix(li,da,sh*(1.-.45*pow(s,4.)));c=mix(c,cl,k*.94);
 float night=uGO.w;float disc=night>.5?smoothstep(.99972,.99982,s):smoothstep(.99935,.9997,s);
 if(night>.5){c+=vec3(.9,1.,1.25)*disc*(1.-k*.7)*(1.6+texture(uNoise,d.xy*40.).r);vec2 q=floor(d.xz/y*90.);float st=fract(sin(dot(q,vec2(12.9,78.2)))*43758.5);c+=vec3(.55,.65,.9)*step(.9968,st)*(1.-k)*smoothstep(.06,.4,d.y)*(.4+.9*fract(st*917.));}
 else c+=uSunC.rgb*disc*(1.-k*.75)*5.;
 vec3 q=tone(c);o=vec4(q,clamp(dot(q,vec3(.33))*1.2-.15,0.,1.));}`;
const VS_COTE=HEAD+`layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;out vec3 vW,vN;void main(){vW=aP;vN=aN;gl_Position=uVP*vec4(aP,1.);}`;
const FS_COTE=HEAD+LIGHT+`uniform sampler2D uNoise;in vec3 vW;in vec3 vN;out vec4 o;
void main(){vec4 a=texture(uNoise,vW.xz*.004),b=texture(uNoise,vW.xz*.021),e=texture(uNoise,vW.xz*.09);vec3 N=normalize(normalize(vN)+vec3(b.r-.5,0.,b.g-.5)*.6+vec3(e.r-.5,0.,e.g-.5)*.5);
 vec3 alb=mix(vec3(.20,.165,.085),vec3(.055,.072,.028),smoothstep(.42,.62,a.r*.5+b.g*.5));alb=mix(alb,vec3(.30,.26,.21),smoothstep(.30,.55,1.-normalize(vN).y+(b.b-.5)*.3));alb*=.7+.6*e.g;
 // hameaux au loin
 float h=step(.905,texture(uNoise,floor(vW.xz*.12)*.137).a)*smoothstep(.55,.7,a.g)*step(vW.y,60.);alb=mix(alb,vec3(.55,.42,.30),h);
 vec3 em=vec3(1.4,.75,.25)*h*uGO.w*step(.5,fract(e.a*7.));
 vec3 c=alb*(uSunC.rgb*max(dot(N,uSun.xyz),0.)+mix(uGnd.rgb,uSky.rgb,N.y*.5+.5))+em;o=vec4(tone(fogIt(c,vW)),0.);}`;
const VS_EAU=HEAD+`layout(location=0) in vec2 aP;out vec3 vW;void main(){vW=vec3(aP.x,uGS.w,aP.y);gl_Position=uVP*vec4(vW,1.);}`;
const FS_EAU=HEAD+LIGHT+`uniform sampler2D uNoise;in vec3 vW;out vec4 o;
void main(){vec2 p=vW.xz;float t=uCam.w;float L=length(uCam.xyz-vW);
 vec2 n=(texture(uNoise,p*.040+vec2(t*.010,t*.006)).rg+texture(uNoise,p*.12-vec2(t*.019,-t*.012)).gr+(texture(uNoise,p*.41+vec2(t*.03,-t*.02)).rg-.5)*.6-1.)*mix(.34,.06,smoothstep(20.,320.,L));
 vec3 N=normalize(vec3(n.x,1.,n.y)),V=normalize(uCam.xyz-vW),R=reflect(-V,N);R.y=abs(R.y);
 float f=.03+.97*pow(1.-max(dot(N,V),0.),5.);
 vec3 c=vec3(.012,.042,.046)*(uSky.rgb*1.4+uSunC.rgb*.25);float sh=shVille(vW+vec3(0.,.1,0.));
 float vis=mix(.55,1.,sh);c=mix(c,skyCol(R)*vis,f);float s=max(dot(R,uSun.xyz),0.);c+=uSunC.rgb*(pow(s,420.)*8.+pow(s,70.)*.30)*sh;
 float q=smoothstep(-53.5,-51.2,p.y)*step(abs(p.x),92.);c+=(uSky.rgb+uSunC.rgb*.3)*.35*q*smoothstep(.55,.8,texture(uNoise,p*.3+t*.03).r);
 c+=fireL(vW,N)*.05;o=vec4(tone(fogIt(c,vW)),0.);}`;

// ---- particules : sang, poussière, étincelles, éclats, fumée, éclaboussures, plumes ----
const VS_PART=HEAD+`layout(location=5) in vec4 i0;layout(location=6) in vec4 i1;out vec2 vU;flat out vec2 vK;out vec3 vW;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float ty=floor(i1.w),life=fract(i1.w);vK=vec2(ty,life);vU=q;
 vec3 V=normalize(uCam.xyz-i0.xyz);vec3 vel=i1.xyz;float sp=length(vel);vec3 R,U;
 if(ty<.5||ty==3.||ty==4.){vec3 d=sp>.01?vel/sp:vec3(0,1,0);R=normalize(cross(d,V)+1e-4);U=d*(1.+min(sp*(ty<.5?.62:.40),8.));}
 else if(ty==1.){vec3 d=sp>.01?vel/sp:vec3(0,1,0);R=normalize(cross(d,V)+1e-4)*.62;U=d*(.9+min(sp*.62,2.6));}
 else if(ty==8.){vec3 d=normalize(vec3(sin(vel.x*7.+life*9.),cos(vel.z*5.+life*7.),sin(vel.y*6.+1.)));R=normalize(cross(d,V)+1e-4)*.10;U=d;}
 else if(ty==7.){vec3 d=normalize(vel+1e-4);R=normalize(cross(vec3(0,1,0),d));U=d*.55;R.y+=sin(uCam.w*11.+i0.x)*.55*step(.1,abs(q.x));}
 else{R=normalize(cross(vec3(0,1,0),V));U=cross(V,R);float a=i1.x*9.;vec3 r=R*cos(a)+U*sin(a);U=U*cos(a)-R*sin(a);R=r;}
 vW=i0.xyz+(R*q.x+U*q.y)*i0.w;gl_Position=uVP*vec4(vW,1.);}`;
const FS_PART=HEAD+LIGHT+`uniform sampler2D uNoise;in vec2 vU;flat in vec2 vK;in vec3 vW;out vec4 o;
void main(){float r=length(vU),l=vK.y;int t=int(vK.x+.5);vec4 c=vec4(0);vec3 amb=mix(uGnd.rgb,uSky.rgb,.7)*giAt(vW,vec3(0,1,0)).a+uSunC.rgb*.30*shVille(vW)+fireL(vW,vec3(0,1,0))*.4;
 vec4 n=texture(uNoise,vU*.21+vK.y*.12+vW.xz*.02);
 if(t==0){float a=smoothstep(1.,.45,r+(n.g-.5)*.35)*.95;float hl=smoothstep(.4,.05,length(vU-vec2(-.2,.3)));c=vec4((vec3(.105,.0045,.003)*amb*1.5+uSunC.rgb*hl*.035)*a,a);}
 else if(t==1){vec4 fi=texture(uNoise,vU*.95+vK.y*.06+vW.xz*.1);float a=smoothstep(.50,.74,fi.g*.62+fi.r*.22+n.r*.36+(1.-r)*.26-.26*l)*smoothstep(1.,.30,r)*(1.-l)*.66;c=vec4(vec3(.125,.007,.0045)*amb*1.35*a,a);}
 else if(t==2){float a=smoothstep(1.,.0,r+(n.r-.5)*.9)*(1.-l)*.30;c=vec4(vec3(.42,.35,.27)*amb*a,a);}
 else if(t==8){float a=1.-smoothstep(.85,1.,l);c=vec4(vec3(.62,.44,.15)*(.6+.5*fract(vK.x+vU.y))*amb*a,a);}
 else if(t==9){float a=smoothstep(1.,.1,r+(n.r-.5)*1.1)*smoothstep(1.,.45,l)*smoothstep(0.,.06,l)*.40*smoothstep(1.2,3.4,distance(uCam.xyz,vW));c=vec4(vec3(.56,.53,.50)*(amb*.80+.10)*a,a);}
 else if(t==3){float a=smoothstep(1.,.2,r)*(1.-l);c=vec4(vec3(3.4,1.9,.6)*a,0.);}
 else if(t==4){float a=step(abs(vU.x),.55)*step(r,.95);c=vec4(vec3(.34,.15,.08)*amb*a,a);}
 else if(t==5){float a=smoothstep(1.,.0,r+(n.r-.5)*.8)*(1.-l)*l*1.1;c=vec4(amb*.55*a,a*.6);}
 else if(t==6){float w=smoothstep(1.,.3,r)*(1.-l);c=vec4((uSky.rgb*1.2+uSunC.rgb*.25)*w*.6,w*.4);}
 else if(t==7){float w=abs(vU.x);float a=step(abs(vU.y+w*.35-.05),.30*(1.-w)+.04)+step(w,.12)*step(abs(vU.y),.8);c=vec4(mix(vec3(.03),vec3(.55),step(.5,fract(vK.x)))*amb+vec3(.06),1.)*min(a,1.);}
 if(c.a<.003&&c.r<.003)discard;
 vec3 q=c.rgb;if(t!=3)q=fogIt(q/max(c.a,.02),vW)*c.a;vec3 tq=tone(q/max(c.a,.02));o=t==3?vec4(tone(q),0.):vec4(tq*c.a,c.a);}`;
// flammes, fumées des cheminées, nappes de brume
const VS_FEU=HEAD+`layout(location=5) in vec4 i0;layout(location=6) in vec4 i1;out vec2 vU;flat out vec3 vK;out vec3 vW;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;bool sm=i1.x>.5;float sp=sm?.075:1.05,l=fract(uCam.w*sp+i1.y);vec3 p=i0.xyz;float s=i0.w;
 if(sm){p.y+=l*7.5;p.xz+=uWind.xz*uWind.y*l*l*6.+vec2(sin(i1.y*40.+uCam.w*.2),cos(i1.y*31.))*l*.5;s*=.35+l*2.6;}
 else{p.y+=l*1.1*i1.z;p.x+=sin(uCam.w*5.+i1.y*30.)*.06*l;s*=1.05-l*.6;}
 vec3 V=normalize(uCam.xyz-p);V.y=0.;V=normalize(V);vec3 R=normalize(cross(vec3(0,1,0),V));vU=q;vK=vec3(sm?1.:0.,l,i1.y);vW=p+(R*q.x+vec3(0,1,0)*q.y*(sm?1.:1.6))*s;gl_Position=uVP*vec4(vW,1.);}`;
const FS_FEU=HEAD+LIGHT+`uniform sampler2D uNoise;in vec2 vU;flat in vec3 vK;in vec3 vW;out vec4 o;
void main(){float r=length(vU),l=vK.y;vec2 u=vU*.16+vK.z*7.;
 if(vK.x>.5){vec4 n=texture(uNoise,u+vec2(0.,-uCam.w*.012));float a=smoothstep(1.,.1,r+(n.r-.5)*1.1)*smoothstep(0.,.10,l)*pow(1.-l,1.4)*.30;if(a<.004)discard;vec3 c=mix(uSky.rgb*.8,uFogC.rgb,.5)*(.7+.5*n.g)+uSunC.rgb*.16*shVille(vW);o=vec4(tone(fogIt(c,vW))*a,a);}
 else{vec4 n=texture(uNoise,u*1.3+vec2(vK.z,-uCam.w*.75));float f=smoothstep(.95,.1,length(vU*vec2(1.25,.85)+vec2((n.r-.5)*.8,.18))+(n.g-.5)*.9)*smoothstep(0.,.12,l)*(1.-l);vec3 c=mix(vec3(1.5,.26,.02),vec3(2.0,1.05,.28),f*f)*f*.85;if(f<.01)discard;o=vec4(tone(c)*min(f*1.5,1.),0.);}}`;
// pluie et poussières dorées
const VS_MET=HEAD+`uniform vec4 uWea;out float vA;flat out int vT;
float h1(float n){return fract(sin(n*91.7)*4375.5);}
void main(){
 if(uWea.x>1.5){float i=float(gl_VertexID>>1),e=float(gl_VertexID&1);vec3 s=vec3(h1(i),h1(i+.37),h1(i+.71)),b=vec3(22.,14.,22.);vec3 v=vec3(uWind.x*uWind.y*3.2,-(15.+5.*s.x),uWind.z*uWind.y*3.2);
  vec3 p=s*b+v*uCam.w,c=uCam.xyz+vec3(0,2.,0);p=c+mod(p-c+b*.5,b)-b*.5;p+=v*e*.030;gl_Position=uVP*vec4(p,1.);gl_PointSize=1.;float d=length(p-uCam.xyz);vA=smoothstep(12.,3.,d)*smoothstep(.5,1.6,d)*(.36+.38*s.y)*(1.-e*.55);vT=2;return;}
 float i=float(gl_VertexID);vec3 s=vec3(h1(i),h1(i+.37),h1(i+.71));float t=uCam.w;vec3 b=vec3(18.,9.,18.);
 vec3 p=s*b;p.y+=t*(.05+s.x*.08);p.xz+=uWind.xz*uWind.y*t*(.25+s.z*.2)+vec2(sin(t*.5+i),cos(t*.4+i*1.3))*.4;vec3 c=uCam.xyz;p=c+mod(p-c+b*.5,b)-b*.5;gl_Position=uVP*vec4(p,1.);
 float d=max(gl_Position.w,.2);gl_PointSize=clamp(uWea.z*.007*(.5+s.y)/d,1.,5.);vA=smoothstep(9.,4.,d)*smoothstep(.4,1.6,d)*(.35+.35*sin(t*2.+i*3.));vT=1;}`;
const FS_MET=HEAD+`in float vA;flat in int vT;out vec4 o;void main(){if(vT==2){vec3 c=uSky.rgb*1.2+uSunC.rgb*.25+vec3(.05);o=vec4(sqrt(c*uSunC.w)*.55*vA*2.2,vA*.22);return;}float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.2,r)*vA;if(a<.01)discard;o=vec4(sqrt(min(uSunC.rgb*uSunC.w*.5,vec3(1.)))*a*.55,0.);}`;
const VS_TRAIL=HEAD+`layout(location=0) in vec4 aP;layout(location=1) in vec4 aC;out vec4 vC;void main(){vC=aC;gl_Position=uVP*vec4(aP.xyz,1.);}`;
const FS_TRAIL=`#version 300 es
precision highp float;in vec4 vC;out vec4 o;void main(){o=vec4(vC.rgb*vC.a,vC.a*.35);}`;
// traces de sang posées sur les toits et les pavés
const VS_TACHE=HEAD+`layout(location=5) in vec4 i0;layout(location=6) in vec4 i1;out vec2 vU;flat out vec2 vS;out vec3 vW;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vU=q;vec3 n=normalize(i1.xyz),a=normalize(cross(n,abs(n.x)>.9?vec3(0,0,1):vec3(1,0,0))),b=cross(n,a);vS=vec2(fract(i1.w),floor(i1.w)*.01);
 vW=i0.xyz+(a*q.x+b*q.y)*i0.w+n*.022;gl_Position=uVP*vec4(vW,1.);gl_Position.z-=.0006*gl_Position.w;}`;
const FS_TACHE=HEAD+LIGHT+`uniform sampler2D uNoise;in vec2 vU;flat in vec2 vS;in vec3 vW;out vec4 o;void main(){float r=length(vU);vec4 n=texture(uNoise,vU*.17+vS.x*7.);float k=smoothstep(.62,.50,r+(n.g-.5)*.95+(n.r-.5)*.4);if(k<.02)discard;
 vec3 N=normalize(vec3(n.r-.5,3.,n.g-.5));vec3 c=lit(vW,N,vec3(0,1,0),mix(vec3(.10,.005,.0035),vec3(.045,.004,.003),n.b),.22,0.,1.,shadow(vW,vec3(0,1,0)),0.);float a=k*.93*vS.y;o=vec4(tone(fogIt(c,vW))*a,a);}`;
// repères : vie, coup imminent, détection, objectif, prise
const VS_MARK=HEAD+`layout(location=5) in vec4 i0;layout(location=6) in vec4 i1;uniform vec4 uRes;out vec2 vU;flat out vec4 vK;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vU=q;vK=i1;int t=int(i1.x+.5);vec4 c=uVP*vec4(i0.xyz,1.);vec2 s=i0.w*uRes.w/uRes.xy*2.;if(t==0)s.y*=.13;
 if(t==5){vec2 e=c.xy/max(abs(c.w),.001);if(c.w<0.)e=-e*9.;vec2 l=vec2(.90,.80);float k=max(abs(e.x)/l.x,abs(e.y)/l.y);if(k>1.)e/=k;gl_Position=vec4(e+q*s,0.,1.);return;}
 c.xy+=q*s*c.w;c.z-=.01*c.w;gl_Position=c;}`;
const FS_MARK=`#version 300 es
precision highp float;in vec2 vU;flat in vec4 vK;out vec4 o;
void main(){int t=int(vK.x+.5);vec4 c=vec4(0);float r=length(vU);
 if(t==0){float x=vU.x*.5+.5;vec3 k=x<vK.y?vec3(.88,.30,.16):x<vK.z?vec3(.95,.8,.55):vec3(.04,.05,.06);float e=step(abs(vU.x),.985)*step(abs(vU.y),.70);c=vec4(mix(vec3(0),k,e),.85);}
 else if(t==2){float R=mix(.95,.52,vK.z);float ring=smoothstep(.10,.0,abs(r-R));float dot_=smoothstep(.34,.26,r);vec3 k=vK.w>1.5?vec3(1.,.05,.03):vK.w>.5?vec3(.90,.98,1.):vec3(1.,.50,.14);if(vK.w>1.5)dot_=max(dot_,smoothstep(.10,.04,abs(vU.x))*step(abs(vU.y-.1),.5));c=vec4(k,max(ring*(.6+.4*vK.w),dot_)*vK.y);}
 else if(t==3){ // jauge de détection : un œil qui se remplit
  float a=abs(vU.x);float lid=.62*(1.-a*a);float e=smoothstep(.10,.0,abs(abs(vU.y)-lid))*step(a,.98);float ins=step(abs(vU.y),lid);float f=step(vU.y*.5+.5,vK.z*.68+.16);float pu=smoothstep(.30,.24,r);vec3 k=mix(vec3(1.,.92,.75),vec3(1.,.30,.10),vK.z);c=vec4(k,max(e,max(ins*f*.55,pu))*vK.y);}
 else if(t==5){float d=abs(vU.x)+abs(vU.y);float e=smoothstep(.09,.0,abs(d-.78))+smoothstep(.40,.32,d);c=vec4(mix(vec3(.98,.78,.42),vec3(1.),smoothstep(.40,.3,d)),min(e,1.)*vK.y);}
 else if(t==6){float s=smoothstep(.16,.0,abs(r-.7))+smoothstep(.35,.1,r);c=vec4(vec3(.85,.95,1.),s*vK.y);}
 if(c.a<.01)discard;o=vec4(c.rgb*c.a,c.a);}`;

// ---- lumière indirecte : lancer de rayons dans la carte des hauteurs, une tranche à la fois ----
const FS_GI=HEAD+`uniform sampler2D uHM;uniform float uYL;uniform vec4 uLp[64];uniform vec4 uGB;in vec2 vU;out vec4 o;
vec4 hm(vec2 p){return texelFetch(uHM,ivec2(clamp((p-uGO.xz)*uGS.xz,vec2(0.),vec2(.9999))*float(textureSize(uHM,0).x)),0);} // rgb teinte, a hauteur
float vu(vec3 p,vec3 d,float n,float st){for(float i=1.;i<=n;i++){vec3 q=p+d*st*i*(1.+i*.05);if(q.y>32.)return 1.;if(hm(q.xz).a>q.y)return 0.;}return 1.;}
void main(){vec3 p=uGO.xyz+vec3(vU.x/uGS.x,uYL,vU.y/uGS.z);vec4 h0=hm(p.xz);
 if(h0.a>p.y+.2){ // dans un mur : on remonte vers la surface la plus proche
  float bd=9.;vec3 bp=p;for(int i=0;i<8;i++){float a=float(i)*.7854;for(float r=1.;r<5.;r+=1.){vec2 q=p.xz+vec2(cos(a),sin(a))*r*.9;if(hm(q).a<p.y){if(r<bd){bd=r;bp=vec3(q.x,p.y,q.y);}break;}}}if(bd<9.)p=bp;else p.y=h0.a+.3;}
 float sky=0.,ws=0.;vec3 bo=vec3(0);
 for(int i=0;i<22;i++){float f=(float(i)+.5)/22.,y=1.-1.35*f,r=sqrt(max(0.,1.-y*y)),a=float(i)*2.39996+vU.x*0.;vec3 d=vec3(cos(a)*r,y,sin(a)*r);float w=.35+.65*max(y,0.);bool hit=false;vec3 q=p;float s=.5;
  for(int k=0;k<18;k++){q+=d*s;s*=1.16;if(q.y>32.)break;vec4 h=hm(q.xz);if(h.a>q.y){hit=true;bo+=w*h.rgb*h.rgb*(max(uSun.y,.35)*vu(vec3(q.x,q.y,q.z)-d*s*.5+vec3(0.,.4,0.),uSun.xyz,10.,1.1))*uSunC.rgb*.34;break;}}
  if(!hit)sky+=w*max(y+.25,0.)*1.25;ws+=w;}
 vec3 la=vec3(0);for(int i=0;i<64;i++){if(uLp[i].w<=0.)continue;vec3 d=uLp[i].xyz-p;float L=length(d);if(L>16.)continue;float v=vu(p,d/max(L,.01),min(7.,floor(L/1.0)),.9);la+=vec3(1.,.50,.19)*uLp[i].w*mix(.12,1.,v)/(1.+L*L*.22)*smoothstep(16.,9.,L);}
 float A=pow(clamp(sky/ws*1.32,0.,1.),.9);o=vec4(clamp((bo/ws+la*uGO.w)/2.2,0.,1.),max(A,.045));}`;

// ---- post-traitement ----
const POST=`#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uTex,uTexB,uTexC;uniform vec4 uP,uQ,uR,uS,uT;uniform sampler2D uNoise;
`;
const VS_POST=`#version 300 es
out vec2 vU;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vU=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const FS_DOWN=POST+`void main(){vec2 u=vU*uP.xy,t=uP.zw;vec4 c=texture(uTex,u+t*vec2(-1,-1))+texture(uTex,u+t*vec2(1,-1))+texture(uTex,u+t*vec2(-1,1))+texture(uTex,u+t*vec2(1,1));c*=.25;vec3 b=max(c.rgb-.70,0.)*1.7;o=vec4(b,c.a);}`;
const FS_BLUR=POST+`void main(){vec2 t=uP.xy;vec4 c=texture(uTex,vU)*.227;c+=(texture(uTex,vU+t*1.385)+texture(uTex,vU-t*1.385))*.316;c+=(texture(uTex,vU+t*3.231)+texture(uTex,vU-t*3.231))*.0703;o=c;}`;
const FS_RAYS=POST+`void main(){vec2 d=(uP.xy-vU)*.052;vec2 u=vU;float s=0.,w=1.,a=0.;u+=d*fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5);for(int i=0;i<16;i++){s+=texture(uTex,u).a*w;a+=w;w*=.93;u+=d;}o=vec4(s/a*uP.z);}`;
const FS_FINAL=POST+`
void main(){vec2 c=vU-.5;float r2=dot(c,c);vec2 u=vU;vec3 s;float ch=uQ.x*.010+uQ.y*.012;
 if(ch>.0005){vec2 k=c*r2*ch*4.;s=vec3(texture(uTex,(u-k)*uP.xy).r,texture(uTex,u*uP.xy).g,texture(uTex,(u+k)*uP.xy).b);
  if(uQ.x>.05){vec3 b=vec3(0);for(int i=1;i<5;i++)b+=texture(uTex,(u-c*r2*float(i)*.035*uQ.x)*uP.xy).rgb;s=mix(s,b*.25,smoothstep(.04,.22,r2)*uQ.x);}}
 else s=texture(uTex,u*uP.xy).rgb;
#ifdef BLOOM
 s+=texture(uTexB,u).rgb*.62;s+=uR.rgb*texture(uTexC,u).r;
#endif
 float l=dot(s,vec3(.3,.59,.11));
 s=mix(vec3(l),s,mix(1.05,.60,uQ.x));s=s*s*(3.-2.*s)*.36+s*.64;
 s=mix(s,s*uT.rgb+uS.xyz,uT.w); // étalonnage de l'ambiance : teintes claires, teintes sombres
 s*=1.-smoothstep(.16,.62,r2)*(.52+.25*uQ.x);
 s=mix(s,vec3(.22,.010,.006)*(.25+l),smoothstep(.16,.50,r2)*uQ.y*.85);
 s+=(fract(sin(dot(gl_FragCoord.xy+uQ.w,vec2(12.98,78.23)))*43758.5)-.5)*.018;
 s*=uQ.z;o=vec4(s,1.);}`;
