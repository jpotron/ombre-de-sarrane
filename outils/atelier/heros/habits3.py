"""troisième couche, sans simulation (sauf le pan de ceinture) : tout ce qui est cuir, métal, corde. Assemble tout le personnage -> tmp/perso.pkl"""
from outil import *
import pickle,sys
MAT=dict(SKIN=0,CLOTH=1,CLOTH2=2,LEATHER=4,HAIR=6,IRON=7,EYE=10,GOLD=11)
h1,h2=np.load('tmp/h1.npz'),np.load('tmp/h2.npz')
PIECES=[];aC=arbre((CV,CF))
def os_(**k):
    w=np.zeros(21)
    for a,b in k.items(): w[BN[a]]=b
    return w
def met(nom,V,F,UV,rect,mat,W,miroir=False,ombre=1.):
    V=np.asarray(V,float);UV=np.asarray(UV,float);W=np.asarray(W,float);W=np.tile(W,(len(V),1)) if W.ndim==1 else W
    PIECES.append(dict(nom=nom,V=V,F=np.asarray(F) if not isinstance(F,list) else F,UV=UV,rect=rect,mat=MAT[mat],W=W,ombre=ombre))
    if miroir:
        Q=[0,1,2,3,4,9,10,11,12,5,6,7,8,16,17,18,13,14,15,19,20];PIECES.append(dict(nom=nom+'_m',V=V*[-1,1,1],F=np.asarray(F)[:,::-1],UV=UV,rect=rect,mat=MAT[mat],W=W[:,Q],ombre=ombre))
def boucle(V,nu,nv): # referme une grille en doublant la colonne de couture ; rend V,F,UV
    G=np.asarray(V).reshape(nv,nu,3);G=np.concatenate([G,G[:,:1]],1);u,v=np.meshgrid(np.linspace(0,1,nu+1),np.linspace(0,1,nv));return G.reshape(-1,3),grille(nu+1,nv),np.stack([u,v],-1).reshape(-1,2)
def plan(V,nu,nv):
    u,v=np.meshgrid(np.linspace(0,1,nu),np.linspace(0,1,nv));return np.asarray(V).reshape(-1,3),grille(nu,nv),np.stack([u,v],-1).reshape(-1,2)
def redresse(F,V,ref): # oriente les faces vers l'extérieur (ref : centre)
    F=np.asarray(F);n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);c=V[F].mean(1)-ref;return F if (n*c).sum()>0 else F[:,::-1]
def ruban(P,N,l,e,ferme=False,bombe=.25,larg=None): # bande de cuir le long d'un chemin ; profil arrondi
    P=np.asarray(P,float);N=np.asarray(N,float);n=len(P);T=np.roll(P,-1,0)-np.roll(P,1,0)
    if not ferme: T[0]=P[1]-P[0];T[-1]=P[-1]-P[-2]
    T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-12;N=N-T*(N*T).sum(1,keepdims=True);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12;S=np.cross(N,T);w=np.ones(n) if larg is None else np.asarray(larg)
    pr=[(-.5,-.3,0),(-.5,.55,.03),(-.46,.95,.07),(-.2,1+bombe*.7,.32),(0,1+bombe,.5),(.2,1+bombe*.7,.68),(.46,.95,.93),(.5,.55,.97),(.5,-.3,1)]
    V=np.array([[P[i]+S[i]*a*l*w[i]+N[i]*b*e for a,b,_ in pr] for i in range(n)]);L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))])
    if ferme: V=np.concatenate([V,V[:1]]);L=np.append(L,L[-1]+np.linalg.norm(P[0]-P[-1]));n+=1
    UV=np.array([[(L[i]/L[-1],p[2]) for p in pr] for i in range(n)]).reshape(-1,2);F=grille(len(pr),n);V=V.reshape(-1,3);F=F[:,::-1]
    nn=normales(V,F);k=(nn.reshape(n,len(pr),3)[:-1 if ferme else None,4]*N).sum();return V,(F if k>0 else F[:,::-1]),UV,L[-1]
def tour(arbs,c,n,nb=96,jeu=.004,maxi=.4,dep=0.,flou=3,env=3): # chemin fermé autour du corps, dans le plan passant par c de normale n
    n=np.array(n,float);n/=np.linalg.norm(n);x=np.cross(n,[0,0,1.]) if abs(n[2])<.9 else np.cross(n,[1.,0,0]);x/=np.linalg.norm(x);z=np.cross(x,n);A=np.arange(nb)/nb*2*np.pi+dep;D=np.cos(A)[:,None]*x+np.sin(A)[:,None]*z;r=np.zeros(nb)
    for a in arbs:
        for i,d in enumerate(D):
            o=Vector(c);t=0
            for _ in range(6): # traverse jusqu'à la dernière surface
                q=a.ray_cast(o+Vector(d)*t,Vector(d),maxi-t)
                if q[0] is None: break
                t+=q[3]+1e-4
            r[i]=max(r[i],t)
    r[r<.02]=np.nan;i=np.arange(nb);k=~np.isnan(r);r=np.interp(i,np.concatenate([i[k]-nb,i[k],i[k]+nb]),np.tile(r[k],3))
    for _ in range(env): r=np.maximum(r,np.maximum(np.roll(r,1),np.roll(r,-1))*.995)
    for _ in range(flou): r=(np.roll(r,1)+2*r+np.roll(r,-1))/4
    return np.array(c)+D*(r+jeu)[:,None],D
def tube3(C,r,ns=8,col=None,ferme=False): # tuyau
    C=np.asarray(C,float);n=len(C);r=np.broadcast_to(r,(n,));T=np.roll(C,-1,0)-np.roll(C,1,0)
    if not ferme: T[0]=C[1]-C[0];T[-1]=C[-1]-C[-2]
    T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-12;u=np.cross(T[0],[0,1,.1]);u/=np.linalg.norm(u);V=[];
    for i in range(n):
        u=u-T[i]*(u@T[i]);u/=np.linalg.norm(u);w=np.cross(T[i],u);a=np.arange(ns+1)/ns*2*np.pi;V.append(C[i]+(np.cos(a)[:,None]*u+np.sin(a)[:,None]*w)*r[i])
    V=np.array(V)
    if ferme: V=np.concatenate([V,V[:1]]);n+=1
    F=grille(ns+1,n);V=V.reshape(-1,3);a,b=np.meshgrid(np.linspace(0,1,n),np.linspace(0,1,ns+1),indexing='ij');nn=normales(V,F).reshape(n,ns+1,3)[0,0];s=(V.reshape(n,ns+1,3)[0,0]-C[0])@nn
    return V,(F if s>0 else F[:,::-1]),np.stack([a,b],-1).reshape(-1,2)
def boucle_metal(c,x,y,n,a,b,r=.0026,W=None,nom='boucle'): # boucle rectangulaire arrondie + ardillon
    x,y,n=[np.array(q,float)/np.linalg.norm(q) for q in(x,y,n)];t=np.arange(40)/40*2*np.pi;s=lambda q:np.sign(q)*abs(q)**.42;C=np.array(c)+np.outer(s(np.cos(t))*a,x)+np.outer(s(np.sin(t))*b,y)+n*.0012;V,F,UV=tube3(C,r,7,ferme=True);met(nom,V,F,UV,'laiton','GOLD',W)
    V,F,UV=tube3(np.array([c-y*b*0-x*a*.95+n*.002,np.array(c)+n*.0034,np.array(c)+x*a*1.02+n*.0024]),[r*.62,r*.6,r*.45],6);met(nom+'_a',V,F,UV,'laiton','GOLD',W)
def rivet(c,n,r,W,mat='GOLD'):
    n=np.array(n,float)/np.linalg.norm(n);x=np.cross(n,[.3,.9,.2]);x/=np.linalg.norm(x);y=np.cross(n,x);V=[];a=np.arange(9)/8*2*np.pi
    for q,z in((1,0),(.92,.45),(.55,.85),(.001,1)): V+=[np.array(c)+(np.cos(t)*x+np.sin(t)*y)*r*q+n*r*z*.6 for t in a]
    V=np.array(V);F=grille(9,4);F=redresse(F,V,np.array(c)-n*r);u,v=np.meshgrid(np.linspace(0,1,9),np.linspace(0,1,4));met('rivet',V,F,np.stack([u,v],-1).reshape(-1,2),'laiton' if mat=='GOLD' else 'metal',mat,W)
# ================= peau =================
UV,FU=C['UV'],C['FU'];dom=CP.argmax(1);c=UV[FU].mean(1);m=((c[:,0]>.64)&(c[:,1]>.145)&(c[:,1]<.825))|((c[:,1]>.85)&(c[:,0]<.6)&(c[:,0]>.2));m&=CV[CF][:,:,1].min(1)>1.47;Fh=CF[m]
def compact(F,*A):
    k,i=np.unique(F,return_inverse=True);return(i.reshape(F.shape),)+tuple(a[k] for a in A)
Fh,Vh,Wh=compact(Fh,CV,CP)
def uv_tete(V): a=np.arctan2(V[:,0],V[:,2]-.0);return np.stack([.5+a/(2*np.pi),(V[:,1]-1.47)/(1.785-1.47)],1)
U=uv_tete(Vh);ds=U[Fh][:,:,0].ptp(1)<.5 if hasattr(U,'ptp') else np.ptp(U[Fh][:,:,0],axis=1)<.5;met('tete',Vh,Fh[ds],U,'tete','SKIN',Wh)
for k,E in(('L',C['EL']),('R',C['ER'])):
    ce=(E.min(0)+E.max(0))/2;r=(np.ptp(E,axis=0)[[0,1]].mean())/2;a,b=np.meshgrid(np.linspace(0,2*np.pi,25),np.linspace(0,1.9,15));reg=(0,-.02)
    d=np.stack([np.sin(b)*np.cos(a),np.sin(b)*np.sin(a),np.cos(b)],-1);bos=1+.055*np.exp(-(b/.42)**4);V=ce+d*r*bos[...,None];V=V.reshape(-1,3);UVo=np.stack([.5+np.cos(a)*b/3.9,.5+np.sin(a)*b/3.9],-1).reshape(-1,2);F=redresse(grille(25,15),V,ce);met('oeil'+k,V,F,UVo,'oeil','EYE',os_(hea=1))
# main gauche, puis son reflet
m=np.all(CP[CF][:,:,BN['haL']]>.02,1);k,inv=np.unique(CF[m],return_inverse=True);Fm=inv.reshape(-1,4);Vm=CV[k];Nm=normales(CV,CF)[k];wd=C['Wd'][:5][:,:,k] # doigts x phalanges x points
nu_=wd[1:,2].sum(0)+wd[1:,1].sum(0)*.0+wd[0,2]*1. # peau visible : dernières phalanges
gant=1-lisse(.35,.65,nu_);Vm=Vm+Nm*(.0022*gant)[:,None];fu=FU[m];bu=np.array([.565,.005,.768,.205]);
uvf=(UV[fu]-bu[:2])/(bu[2:]-bu[:2]);ok=np.all((uvf>=0)&(uvf<=1),axis=(1,2));Fm,uvf=Fm[ok],uvf[ok]
cle={};VV,UU,FF,GG,WW=[],[],[],[],[]
for f,u in zip(Fm,uvf):
    q=[]
    for i,t in zip(f,u):
        z=(int(i),round(float(t[0]),5),round(float(t[1]),5))
        if z not in cle: cle[z]=len(VV);VV.append(Vm[i]);UU.append(t);GG.append(gant[i]);WW.append(CP[k[i]])
        q.append(cle[z])
    FF.append(q)
FF=np.array(FF);GG=np.array(GG);peau=GG[FF].mean(1)<.5
for nom,s,mt in(('gant',~peau,'LEATHER'),('doigts',peau,'SKIN')):
    f,v,u,w=compact(FF[s],np.array(VV),np.array(UU),np.array(WW));met(nom,v,f,u,'main',mt,w,True)
# ================= étoffes simulées =================
P=h1['pourpoint_V'];nu,nv=int(h1['pourpoint_nu']),int(h1['pourpoint_nv']);V,F,U=boucle(P,nu,nv);W=poids_corps(V,aC,('hip','spi','che','clL','clR','nec'));met('pourpoint',V,redresse(F,V,np.array([0,1.25,0])),U,'pourpoint','LEATHER',W);aPo=arbre((V,F))
V,F,U=boucle(h1['manche_V'],int(h1['manche_nu']),int(h1['manche_nv']));W=poids_corps(V,aC,('che','clL','uaL','faL'));met('manche',V,redresse(F,V,np.array([.40,1.27,-.01])),U,'manche','CLOTH2',W,True);aMa=arbre((V,F),(V*[-1,1,1],F[:,::-1]))
V,F,U=boucle(h1['chausse_V'],int(h1['chausse_nu']),int(h1['chausse_nv']));W=poids_corps(V,aC,('hip','thL','shL'));F=F[V[F][:,:,1].min(1)>.405];met('chausse',V,redresse(F,V,np.array([.1,.5,0])),U,'chausse','CLOTH2',W,True)
arrP=[]
for n,s,av in(('panAvG',1,1),('panAvD',-1,1),('panArG',1,0),('panArD',-1,0)):
    V,F,U=plan(h2[n+'_V'],int(h2[n+'_nu']),int(h2[n+'_nv']));t=lisse(1.0,.60,V[:,1]);th,sh=('thL','shL') if s>0 else('thR','shR');W=np.zeros((len(V),21));e=lisse(-.05,.05,V[:,0]*s);t=lisse(1.01,.80,V[:,1])*.96 if av else t*.74;W[:,BN[th]]=t*(.5+.5*e);W[:,BN['thR' if s>0 else 'thL']]=t*(.5-.5*e);W[:,BN['hip']]=1-W.sum(1)
    F=redresse(F,V,np.array([0,.8,0]));met(n,V,F,U,'panAv' if av else 'panAr','CLOTH',W);arrP.append((V,F))
    G=V.reshape(int(h2[n+'_nv']),int(h2[n+'_nu']),3);N=normales(V,F).reshape(G.shape);WG=W.reshape(G.shape[0],G.shape[1],21) # galon de cuir au bord
    for bord in((G[:,0],N[:,0],WG[:,0]),(G[-1],N[-1],WG[-1]),(G[:,-1],N[:,-1],WG[:,-1])):
        v,f,u,_=ruban(bord[0]+bord[1]*.0008,bord[1],.017,.0022);met('galon',v,f,u,'galon','LEATHER',np.repeat(bord[2],9,0))
aPan=arbre(*arrP)
# mantelet
nu,nv=int(h2['mantelet_nu']),int(h2['mantelet_nv']);V,F,U=boucle(h2['mantelet_V'],nu,nv);W=poids_corps(V,aC,('che','clL','clR','uaL','uaR'));W[:,[BN['uaL'],BN['uaR']]]*=.7;t=lisse(1.44,1.52,V[:,1])[:,None]*.7;W[W.sum(1)<1e-6,BN['che']]=1;W=W/W.sum(1,keepdims=True)*(1-t)+os_(che=1)*t
F=redresse(F,V,np.array([0,1.38,-.01]));met('mantelet',V,F,U,'mantelet','CLOTH',W);aMt=arbre((V,F));G=V.reshape(nv,nu+1,3);N=normales(V,F).reshape(G.shape);v,f,u,_=ruban(G[-1,:-1]+N[-1,:-1]*.001,N[-1,:-1],.017,.0024,True);wb=W.reshape(nv,nu+1,21)[-1,:-1];met('galon',v,f,u,'galon2','CLOTH2',np.repeat(np.concatenate([wb,wb[:1]]),9,0))
# capuche
nu,nv=int(h2['capuche_nu']),int(h2['capuche_nv']);V,F,U=plan(h2['capuche_V'],nu,nv);F=F[h2['capuche_ok']];t=lisse(1.505,1.60,V[:,1])[:,None];W=os_(hea=1)*t+(1-t)*os_(che=.75,nec=.25)
F=redresse(F,V,np.array([0,1.64,0]));met('capuche',V,F,U,'capuche','CLOTH',W);aCa=arbre((V,F));G=V.reshape(nv,nu,3);N=normales(V,F).reshape(nv,nu,3);WG=W.reshape(nv,nu,21)
b=np.concatenate([G[:-1,0],G[:-1,-1][::-1]]);nb=np.concatenate([N[:-1,0],N[:-1,-1][::-1]]);wb=np.concatenate([WG[:-1,0],WG[:-1,-1][::-1]])
for _ in range(3): b[1:-1]=(b[:-2]+2*b[1:-1]+b[2:])/4;nb[1:-1]=(nb[:-2]+2*nb[1:-1]+nb[2:])/4
v,f,u,_=ruban(b,nb,.019,.0034,bombe=.5);met('ourlet',v,f,u,'galon2','CLOTH2',np.repeat(wb,9,0))
# ================= écharpe nouée, par-dessus la base de la capuche =================
nu,nv=132,44;A=np.arange(nu)/nu*2*np.pi;cy=1.512-.022*np.cos(A);G=np.zeros((nv,nu,3));rr=[]
for a,y in zip(A,cy):
    d=Vector((np.sin(a),0,np.cos(a)));z=[]
    for dy in(-.02,-.005,.01,.03):
        q=[x.ray_cast(Vector((0,y+dy,-.012)),d,.16) for x in(aCa,aMt)];z.append(max([x[3] for x in q if x[0] is not None] or [.095]))
    rr.append(np.median(z))
rr=np.minimum(np.array(rr),.118)
for _ in range(10): rr=(np.roll(rr,1)+2*rr+np.roll(rr,-1))/4
g=np.random.default_rng(12);ph=g.uniform(0,6.3,8)
for i,a in enumerate(A):
    for j in range(nv):
        p=j/nv*2*np.pi;w=.75*np.sin(2*a+ph[0])+.45*np.sin(5*a+ph[1]);f=.62*abs(np.sin(2.5*p+a*1.0+w))**.55+.22*abs(np.sin(5.5*p-2*a+ph[2]+w))**.6+.10*np.sin(13*p+4*a+ph[3]+2*w);k=.66+.46*f
        G[j,i]=[np.sin(a)*(rr[i]+.012+.030*np.cos(p)*k),cy[i]+(.045+.010*np.cos(a))*np.sin(p)*k-.006*np.cos(2*a),-.012+np.cos(a)*(rr[i]+.012+.030*np.cos(p)*k)]
V,F,U=boucle(G,nu,nv);V=np.concatenate([V,V[:nu+1]]);U=np.concatenate([U*[1,(nv-1)/nv],np.stack([np.linspace(0,1,nu+1),np.ones(nu+1)],1)]);F=grille(nu+1,nv+1);cen=np.stack([np.sin(np.append(A,A[0]))*(np.append(rr,rr[0])+.012),np.append(cy,cy[0]),-.012+np.cos(np.append(A,A[0]))*(np.append(rr,rr[0])+.012)],1);nn=normales(V,F);F=F if ((V-np.tile(cen,(nv+1,1)))*nn).sum()>0 else F[:,::-1]
t=lisse(1.50,1.62,V[:,1])[:,None]*.35;met('echarpe',V,F,U,'echarpe','CLOTH2',os_(che=1)*(1-t)+os_(nec=1)*t);aEc=arbre((V,F))
# ================= taille : étoffe enroulée, ceintures =================
nu,nv=150,30;Pc,D=tour([aPo,aPan],[0,1.035,-.004],[0,1,0],nu,.010,flou=8);rc=np.linalg.norm(Pc-[0,1.035,-.004],axis=1);G=np.zeros((nv,nu,3))
for j in range(nv):
    v=j/(nv-1);bo=np.sin(np.pi*v)**.35
    for i in range(nu):
        a=i/nu*2*np.pi;w=.6*np.sin(a+.4)+.35*np.sin(3*a+1)+.2*np.sin(5*a+2);f=abs(np.sin(np.pi*(v*3.3+.42*w)))**.75;f2=.5+.5*np.sin(np.pi*2*(v*6+.7*w+.3*np.sin(4*a)));r=rc[i]+(.006+.011*f+.0035*f2)*bo-.010*(1-bo)
        G[j,i]=[D[i][0]*r,.978+.118*v+.006*np.sin(a*2+1),-.004+D[i][2]*r]
V,F,U=boucle(G,nu,nv);F=redresse(F,V,np.array([0,1.03,0]));met('etoffe',V,F,U,'etoffe','CLOTH2',os_(hip=.9,spi=.1));aEt=arbre((V,F))
# pan de l'étoffe, tombant devant la cuisse droite
nu,nv=20,56;x0=-.105;zf=aEt.ray_cast(Vector((x0,1.0,0)),Vector((0,0,1)),.4)[3];G=np.zeros((nv,nu,3))
for j in range(nv):
    v=j/(nv-1)
    for i in range(nu): u=i/(nu-1)*2-1;G[j,i]=[x0+u*(.020+.052*v**.5)-.02*v,.995-.46*v+.03*u*v,zf+.006+.055*v+.010*np.sin(u*7+v*3)*(1-.3*v)]
F=grille(nu,nv);pin=np.zeros((nv,nu));pin[:4]=1
V=etoffe(G.reshape(-1,3),F,pin.ravel(),[(p['V'],tri(p['F'])) for p in PIECES if p['nom'] in('panAvD','panAvG','panArD','etoffe')],50,.005,(14,14,4),.5,.3,0.,qual=6);V,F,U=plan(V,nu,nv);F=redresse(F,V,np.array([-.1,.8,-.3]))
t=lisse(1.0,.79,V[:,1])*.97;W=np.zeros((len(V),21));W[:,BN['thR']]=t;W[:,BN['hip']]=1-t;met('pan_etoffe',V,F,U,'pan_etoffe','CLOTH2',W);aPE=arbre((V,F))
a,b=np.meshgrid(np.linspace(0,2*np.pi,25),np.linspace(0,np.pi,15));k=1+.13*np.sin(a*3+b*4)+.08*np.sin(a*7-b*3);V=np.stack([x0+.034*np.sin(b)*np.cos(a)*k,1.012+.030*np.cos(b)*k,zf+.010+.024*np.sin(b)*np.sin(a)*k],-1).reshape(-1,3);F=redresse(grille(25,15),V,V.mean(0));met('noeud',V,F,np.stack([a/6.3*.3,b/3.15],-1).reshape(-1,2),'echarpe','CLOTH2',os_(hip=1))
HIP=os_(hip=1);Pc,D=tour([aEt],[0,1.036,-.004],[.03,1,.03],110,.002,flou=6,env=4);v,f,u,_=ruban(Pc,D,.050,.0050,True);met('ceinture',v,f,u,'ceinture','LEATHER',HIP);aCe=arbre((v,f))
# plaque de ceinture : une vague sous un croissant de lune, emblème de Sarrane
q=aCe.ray_cast(Vector((0,1.036,0)),Vector((0,0,1)),.4);z0=q[3];r_,a_=np.meshgrid(np.linspace(0,1,22),np.linspace(0,2*np.pi,57));RM=.037
def relief(x,y): # hauteur en mètres
    r=np.hypot(x,y);h=.0030*(1-lisse(.93,1,r))+.0016*(np.exp(-((r-.90)/.045)**2)+.7*np.exp(-((r-.77)/.02)**2))
    lune=(np.hypot(x+.02,y-.20)<.40)&(np.hypot(x-.15,y-.28)>.335);vag=np.exp(-((y+.30-.10*np.sin(x*9))/.055)**2)+.8*np.exp(-((y+.50-.08*np.sin(x*9+1.2))/.045)**2);return h+.0022*lune*(r<.72)+.0018*vag*(r<.70)
X,Y=r_*np.cos(a_),r_*np.sin(a_);Z=relief(X,Y);V=np.stack([X*RM,1.036+Y*RM,z0+.0035+Z-X*X*.002],-1).reshape(-1,3);F=redresse(grille(22,57),V,np.array([0,1.036,0]));met('plaque',V,F,np.stack([.5+X/2,.5+Y/2],-1).reshape(-1,2),'plaque','GOLD',HIP)
# second ceinturon, incliné vers le sabre
Pc,D=tour([aEt,aCe,aPan],[0,1.000,-.004],[.19,1,-.03],110,.004,flou=8,env=5);v,f,u,_=ruban(Pc,D,.030,.0040,True);met('ceinturon',v,f,u,'sangle','LEATHER',HIP);aCt=arbre((v,f))
i=np.argmin(np.linalg.norm(Pc-[-.06,1.01,.17],axis=1));t=Pc[(i+1)%110]-Pc[i-1];boucle_metal(Pc[i]+D[i]*.006,t,np.cross(D[i],t),D[i],.019,.021,.0028,HIP)
# ================= baudriers croisés =================
TR=[aPo,aEt,aMt];from scipy.spatial import cKDTree;pMt=next(p for p in PIECES if p['nom']=='mantelet');tMt=cKDTree(pMt['V']);SUIT=lambda V,W:(lambda q:np.where((q[0]<.022)[:,None],pMt['W'][q[1]],W))(tMt.query(V));CHE=lambda V:(lambda t:os_(che=1)*t[:,None]+os_(spi=.6,hip=.4)*(1-t)[:,None])(lisse(1.05,1.24,V[:,1]))
for nom,h_,e_,l,s in(('baudrier',(-.135,1.075),(.125,1.47),.046,1),('sangle2',(.135,1.085),(-.125,1.47),.030,.0)):
    d=np.array([e_[0]-h_[0],e_[1]-h_[1],0]);n=np.array([d[1],-d[0],0]);cc=np.array([(e_[0]+h_[0])/2,(e_[1]+h_[1])/2,-.006]);Pc,D=tour(TR,cc,n,120,.003+.005*s,flou=6,env=4);v,f,u,_=ruban(Pc,D,l,.0045,True);met(nom,v,f,u,'baudrier' if s else 'sangle','LEATHER',SUIT(v,CHE(v)))
    av=Pc[:,2]>.05;q=np.nonzero(av)[0]
    if s:
        PB,DB=Pc,D;av_=[k for k in q if 1.13<Pc[k,1]<1.33];av_=sorted(av_,key=lambda k:Pc[k,1])
        for w in np.linspace(.12,.92,3): # trois couteaux de lancer dans leurs fourreaux
            k=av_[int(w*(len(av_)-1))];t=Pc[(k+1)%120]-Pc[k-1];t/=np.linalg.norm(t);n_=D[k]/np.linalg.norm(D[k]);b_=np.cross(n_,t);b_=b_*(-1 if b_[1]>0 else 1);t=t*(1 if t[1]>0 else -1);o=Pc[k]+n_*.0065;Wk=CHE(o[None])[0]
            L=np.linspace(-.030,.052,9);la=np.interp(L,[-.03,.02,.052],[.0115,.0105,.0035]);a=np.arange(13)/12*2*np.pi;V=np.array([o+b_*q_+t*np.cos(a_)*w_+n_*(np.sin(a_)*.0048+.003) for q_,w_ in zip(L,la) for a_ in a]);F=redresse(grille(13,9),V,o);met('gaine',V,F,np.stack([np.tile(a/6.283,9),np.repeat(np.linspace(0,1,9),13)],1),'gaine','LEATHER',Wk)
            v,f,u=tube3([o-b_*.030+n_*.003,o-b_*.036+n_*.003,o-b_*.060+n_*.003,o-b_*.066+n_*.003],[.0058,.0052,.0060,.0035],8);met('manche_c',v,f,u,'metal','IRON',Wk);rivet(o-b_*.067+n_*.003,-b_,.0062,Wk,'IRON')
    k=min(q,key=lambda k:abs(Pc[k,1]-(1.385 if s else 1.355)));t=Pc[(k+1)%120]-Pc[k-1];boucle_metal(Pc[k]+D[k]*.006,t,np.cross(D[k],t),D[k],l*.55,l*.62,.0028,CHE(Pc[k][None])[0])
# ================= épaulière gauche : trois lames de cuir rivetées =================
S=np.array([.185,1.45,-.01]);d=np.array([.77,-.638,0]);d/=np.linalg.norm(d);e=np.array([.638,.77,0]);e/=np.linalg.norm(e);z=np.array([0,0,1.]);aEp=arbre(*[(p['V'],tri(p['F'])) for p in PIECES if p['nom'] in('manche','mantelet')])
def lame(t0,t1,R0,bmax,nom,W,ev=.010,cap=False):
    nu,nv=54,20;G=np.zeros((nv,nu,3));B=np.linspace(-bmax,bmax,nu);T_=np.linspace(0,1,nv);H=np.zeros((nv,nu))
    for j,v in enumerate(T_):
        t=t0+(t1-t0)*v
        for i,b in enumerate(B):
            w=np.cos(b)*e+np.sin(b)*z;o=S+d*t;q=aEp.ray_cast(Vector(o+w*.30),Vector(-w),.30);H[j,i]=.30-q[3] if q[0] is not None else 0
    for _ in range(3): H=np.maximum(H,(np.roll(H,1,1)+np.roll(H,-1,1))/2)
    for _ in range(14): H[:,1:-1]=(H[:,:-2]+2*H[:,1:-1]+H[:,2:])/4;H[1:-1]=(H[:-2]+2*H[1:-1]+H[2:])/4
    for j,v in enumerate(T_):
        t=t0+(t1-t0)*v;R=R0*(np.sqrt(max(.05,1-((v-1)*.92)**2)) if cap else 1)+ev*v**1.5+(.0035*np.exp(-((v-.97)/.03)**2))
        for i,b in enumerate(B):
            w=np.cos(b)*e+np.sin(b)*z;m_=abs(b)/bmax;G[j,i]=S+d*(t-.018*m_**3*(t1-t0)/.06)+w*max(R*(1-.05*m_**4),H[j,i]+.0045)
    V,F,U=plan(G,nu,nv);F=redresse(F,V,S);N=normales(V,F);n=len(V);Vi=V-N*.0045;V2=np.concatenate([V,Vi]);U2=np.concatenate([U,U]);F2=[*F.tolist(),*(F[:,::-1]+n).tolist()];g=np.arange(n).reshape(nv,nu)
    for L in(g[0],g[-1],g[:,0],g[:,-1]):
        for a,b in zip(L[:-1],L[1:]): F2.append([a,b,b+n,a+n])
    met(nom,V2,np.array(F2),U2,'lame','LEATHER',W);G=V.reshape(nv,nu,3);NG=N.reshape(nv,nu,3)
    for i in(3,nu//4,nu//2,nu-1-nu//4,nu-4): rivet(G[3 if not cap else nv-4,i],NG[3 if not cap else nv-4,i],.0050,W)
    return G
lame(.115,.180,.090,1.75,'lame3',os_(uaL=1),.008);lame(.065,.132,.099,1.80,'lame2',os_(uaL=.90,clL=.10),.008);lame(.012,.082,.107,1.85,'lame1',os_(uaL=.68,clL=.32),.008);G=lame(-.085,.030,.114,1.62,'lame0',os_(uaL=.42,clL=.45,che=.13),.007,True)
# ================= brassards : cuir, plaque gravée, sangles =================
E=S+d*.29;WR=S+d*.61;aB=arbre((CV,CF),*[(p['V'],tri(p['F'])) for p in PIECES if p['nom']=='manche'])
def rayB(t,w): 
    q=aB.ray_cast(Vector(E+(WR-E)*t+w*.2),Vector(-w),.2);return .2-q[3] if q[0] is not None else .04
nu,nv=44,26;G=np.zeros((nv,nu,3));Rb=np.zeros((nv,nu));tb=np.linspace(.17,.80,nv);A=np.arange(nu)/nu*2*np.pi+np.pi
for j,t in enumerate(tb):
    for i,a in enumerate(A): Rb[j,i]=rayB(t,np.cos(a)*e+np.sin(a)*z)
for _ in range(8): Rb=(np.roll(Rb,1,1)+2*Rb+np.roll(Rb,-1,1))/4;Rb[1:-1]=(Rb[:-2]+2*Rb[1:-1]+Rb[2:])/4
Rb+=.0055+(.0035*np.exp(-((np.linspace(0,1,nv)-.02)/.03)**2)+.003*np.exp(-((np.linspace(0,1,nv)-.98)/.03)**2))[:,None]
for j,t in enumerate(tb):
    for i,a in enumerate(A): G[j,i]=E+(WR-E)*t+(np.cos(a)*e+np.sin(a)*z)*Rb[j,i]
V,F,U=boucle(G,nu,nv);FA=os_(faL=1);W=np.tile(FA,(len(V),1));met('brassard',V,redresse(F,V,E+(WR-E)*.5),U,'brassard','LEATHER',W,True);aBr=arbre((V,F))
nu,nv=36,28;G=np.zeros((nv,nu,3));B=np.linspace(-1.05,1.05,nu)
for j,v in enumerate(np.linspace(0,1,nv)):
    t=.215+.52*v
    for i,b in enumerate(B):
        b=b*(1-.10*v)*(1-.35*max(0,(v-.86)/.14)**2-.35*max(0,(.14-v)/.14)**2);w=np.cos(b)*e+np.sin(b)*z;q=aBr.ray_cast(Vector(E+(WR-E)*t+w*.2),Vector(-w),.2);r=.2-q[3];G[j,i]=E+(WR-E)*t+w*(r+.0045+.004*np.cos(b)**6)
for _ in range(2): G[1:-1]=(G[:-2]+2*G[1:-1]+G[2:])/4
V,F,U=plan(G,nu,nv);F=redresse(F,V,E+(WR-E)*.5);N=normales(V,F);n=len(V);V2=np.concatenate([V,V-N*.0035]);g=np.arange(n).reshape(nv,nu);F2=[*F.tolist(),*(F[:,::-1]+n).tolist()]
for L in(g[0],g[-1],g[:,0],g[:,-1]):
    for a,b in zip(L[:-1],L[1:]): F2.append([a,b,b+n,a+n])
met('plaque_b',V2,np.array(F2),np.concatenate([U,U]),'plaque_b','IRON',FA,True);aPb=arbre((V,F),(np.array(PIECES[-4]['V']),PIECES[-4]['F']))
for t in(.27,.475,.68):
    Pc,D=tour([aBr,aPb],E+(WR-E)*t,d,44,.0012,.12,flou=2,env=1);v,f,u,_=ruban(Pc,D,.0165,.0030,True);met('sangle_b',v,f,u,'sangle','LEATHER',FA,True)
    k=max(range(44),key=lambda k:D[k]@(-e*.35+z));tt=Pc[(k+1)%44]-Pc[k-1];n0=len(PIECES);boucle_metal(Pc[k]+D[k]*.004,tt,np.cross(D[k],tt),D[k],.0105,.0120,.0020,FA)
    for p in PIECES[n0:]:
        Q=[0,1,2,3,4,9,10,11,12,5,6,7,8,16,17,18,13,14,15,19,20];PIECES.append(dict(p,nom=p['nom']+'_m',V=p['V']*[-1,1,1],F=p['F'][:,::-1],W=p['W'][:,Q]))
# ================= bottes =================
T=[ # avant(z,y), arrière(z,y), demi-largeur, x, exposant
 (.074,.455,-.083,.462,.070,.103),(.072,.43,-.084,.436,.069,.103),(.066,.40,-.086,.404,.067,.103),(.060,.36,-.087,.362,.066,.103),(.055,.32,-.084,.32,.063,.103),(.051,.28,-.078,.28,.059,.103),(.047,.24,-.070,.24,.055,.104),(.045,.20,-.063,.20,.051,.104),(.045,.165,-.058,.165,.048,.105),(.049,.140,-.057,.130,.047,.105),(.056,.124,-.062,.098,.046,.106),(.063,.113,-.071,.066,.045,.107),(.069,.105,-.078,.036,.043,.107),(.076,.099,-.074,.014,.041,.108),(.084,.094,-.045,.010,.041,.109),(.094,.088,-.004,.010,.041,.110),(.106,.080,.044,.010,.043,.111),(.121,.071,.085,.010,.047,.112),(.140,.061,.118,.010,.050,.113),(.160,.052,.147,.010,.050,.113),(.180,.045,.172,.010,.046,.112),(.198,.039,.194,.011,.038,.111),(.211,.033,.209,.013,.026,.110),(.217,.025,.217,.018,.010,.109)]
T=np.array(T);nv=58;q=np.linspace(0,len(T)-1,nv);T=np.stack([np.interp(q,np.arange(len(T)),T[:,k]) for k in range(6)],1)
for _ in range(2): T[1:-1]=(T[:-2]+2*T[1:-1]+T[2:])/4
nu=40;A=np.arange(nu)/nu*2*np.pi;G=np.zeros((nv,nu,3));gg=np.random.default_rng(6);pp=gg.uniform(0,6.3,6)
for j,(z1,y1,z2,y2,w,x) in enumerate(T):
    for i,a in enumerate(A):
        c_,s_=np.cos(a),np.sin(a);ex=.80 if j>30 else .95;cc=np.sign(c_)*abs(c_)**ex;ss=np.sign(s_)*abs(s_)**ex;p=np.array([x-ss*w,(y1+y2)/2+(y1-y2)/2*cc,(z1+z2)/2+(z1-z2)/2*cc]);v=j/nv
        pl=.0042*np.exp(-((v-.40)/.10)**2)*np.sin(j*1.55+1.3*np.sin(a+pp[0]))+.0030*np.exp(-((v-.22)/.10)**2)*np.sin(j*1.1+1.8*np.sin(2*a+pp[1])+pp[2]);o=np.array([x,(y1+y2)/2,(z1+z2)/2]);u=p-o;u/=np.linalg.norm(u)+1e-9;G[j,i]=p+u*pl
G[...,1]=np.maximum(G[...,1],.0095);V,F,U=boucle(G,nu,nv);F=F if (normales(V,F)*(V-np.repeat(np.array([[x,(a+b)/2,(p+q)/2] for p,a,q,b,w,x in T]),nu+1,0))).sum()>0 else F[:,::-1];y=V[:,1];W=np.zeros((len(V),21));t=lisse(.135,.075,y)*lisse(-.2,.05,V[:,2]+.12);W[:,BN['foL']]=t;W[:,BN['shL']]=1-t;met('botte',V,F,U,'botte','LEATHER',W,True);aBo=arbre((V,F))
# revers
nu,nv=52,16;G=np.zeros((nv,nu,3))
for j in range(nv):
    v=j/(nv-1);y=[.455,.470,.468][0]+.014*np.sin(np.pi*min(1,v*4)/1)-.095*max(0,v-.12)/.88;o=.0035+.013*np.sin(np.pi*min(1,v*1.15))**.6+.006*v
    for i in range(nu):
        a=i/nu*2*np.pi;w_=np.array([np.sin(a),0,np.cos(a)]);q=aBo.ray_cast(Vector((.103,min(y,.452),-.006)),Vector(w_),.2);r=q[3] if q[0] is not None else .075;G[j,i]=np.array([.103,y-.012*np.cos(a)*v+.004*np.sin(a*3)*v,-.006])+w_*(r+o+.0018*np.sin(a*5+v*3)*v)
V,F,U=boucle(G,nu,nv);met('revers',V,redresse(F,V,np.array([.103,.40,0])),U,'revers','LEATHER',os_(shL=1),True);aRe=arbre((V,F))
# semelle
nu=46;A=np.arange(nu)/nu*2*np.pi;zz=.070+.150*np.cos(A);wz=np.interp(zz,[-.08,-.06,-.02,.05,.10,.14,.18,.205,.22],[.012,.030,.037,.039,.045,.0475,.043,.030,.010]);xz=np.interp(zz,[-.08,.05,.13,.22],[.107,.110,.113,.109]);sg=np.sign(np.sin(A));O=np.stack([xz+sg*wz*np.minimum(1,abs(np.sin(A))**.45+.0),zz],1);G=np.array([np.stack([xz+(O[:,0]-xz)*k,np.full(nu,y)+(.006*lisse(.02,-.01,O[:,1]) if 0 else 0),.070+(O[:,1]-.070)*k],1) for y,k in((.016,.90),(.015,1.02),(.004,1.02),(.0,.98),(.0,.02))])
V,F,U=boucle(G,nu,5);t=os_(foL=1);met('semelle',V,redresse(F,V,np.array([.11,.008,.07])),U,'galon','LEATHER',t,True)
for y,n in((.335,(0,1,.12)),(.155,(0,1,-.32))):
    Pc,D=tour([aBo],[.104,y,-.012],n,48,.0008,.2,flou=2,env=1);v,f,u,_=ruban(Pc,D,.019,.0034,True);met('sangle_p',v,f,u,'sangle','LEATHER',os_(shL=1) if y>.2 else os_(shL=.7,foL=.3),True);k=max(range(48),key=lambda k:D[k]@np.array([.85,0,.5]));tt=Pc[(k+1)%48]-Pc[k-1];n0=len(PIECES);boucle_metal(Pc[k]+D[k]*.0045,tt,np.cross(D[k],tt),D[k],.0125,.0135,.0022,os_(shL=1))
    for p in PIECES[n0:]:PIECES.append(dict(p,nom=p['nom']+'_m',V=p['V']*[-1,1,1],F=p['F'][:,::-1],W=p['W'][:,[0,1,2,3,4,9,10,11,12,5,6,7,8,16,17,18,13,14,15,19,20]]))
# ================= sacoches, corde du grappin =================
def sacoche(c,x,y,n,a,b,p,W): # boîte arrondie avec rabat
    x,y,n=[np.array(q,float)/np.linalg.norm(q) for q in(x,y,n)];s=lambda q,k:np.sign(q)*abs(q)**k;t,f=np.meshgrid(np.linspace(0,2*np.pi,33),np.linspace(-np.pi/2,np.pi/2,17));X=s(np.cos(f),.35)*s(np.cos(t),.45)*a;Y=s(np.cos(f),.35)*s(np.sin(t),.45)*b;Z=s(np.sin(f),.5)*p
    Y=Y*(1+.08*(Y<0));V=(np.array(c)+X[...,None]*x+Y[...,None]*y+(Z+p)[...,None]*n).reshape(-1,3);U=np.stack([.5+X/a/2.2,.5+Y/b/2.4],-1).reshape(-1,2);met('sacoche',V,redresse(grille(33,17),V,np.array(c)+n*p),U,'sacoche','LEATHER',W)
    G=[]
    for v in np.linspace(0,1,14):
        for u in np.linspace(-1,1,17): h_=b*1.03-v*b*1.25*(1-.22*u*u);zq=p*2+.0035-(p*2.0)*max(0,1-v*7)**2;G.append(np.array(c)+x*u*a*1.05+y*(h_+(.004 if v<.1 else 0))+n*(zq-.4*p*abs(u)**6))
    G=np.array(G);V,F,U=plan(G,17,14);met('rabat',V,redresse(F,V,np.array(c)),U,'rabat','LEATHER',W);rivet(np.array(c)-y*b*.10+n*(p*2+.004),n,.0062,W)
for a,(l_,b_,p_) in((-1.02,(.040,.036,.017)),(2.35,(.044,.040,.019))):
    w=np.array([np.sin(a),0,np.cos(a)]);q=max((x.ray_cast(Vector((0,.985,0)),Vector(w),.4)[3] or 0) for x in(aEt,aPan,aCt));y=np.array([0,1,0]);sacoche(w*(q+.001)+[0,.972,0],np.cross(y,w),y,w+[0,.12,0],l_,b_,p_,os_(hip=.75,thR=.25))
a=-1.78;w=np.array([np.sin(a),0,np.cos(a)]);q=max((x.ray_cast(Vector((0,.92,0)),Vector(w),.4)[3] or 0) for x in(aEt,aPan));o=w*(q+.020)+[0,.905,0];x=np.cross([0,1,0],w);W=os_(hip=.55,thR=.45);t=np.linspace(0,2*np.pi*4.6,240);g=np.random.default_rng(9);r=.064+.004*np.sin(t*.37)+.003*np.sin(t*1.3);C_=o+np.outer(np.cos(t)*r,x)+np.outer(np.sin(t)*r*1.12,[0,1,0])+np.outer((t/t[-1]-.5)*.034+.004*np.sin(t*2.2),w)
v,f,u=tube3(C_,.0056,8);met('corde',v,f,u*[1,1],'corde','CLOTH2',W)
t=np.linspace(0,2*np.pi*3,40);C_=o+np.outer((t/t[-1]-.5)*.026,x)+np.outer(.064*1.12+np.cos(t)*.013,[0,1,0])+np.outer(np.sin(t)*.024,w);v,f,u=tube3(C_,.0050,7);met('corde2',v,f,u*[.25,1],'corde','CLOTH2',W)
# ================= cape, simulée sur tout ce qu'elle recouvre =================
nu,nv=84,96;G=np.zeros((nv,nu,3));dos=[]
for u in np.linspace(-1,1,nu):
    q=aPo.ray_cast(Vector((u*.165,1.445-.020*abs(u)**2,.0)),Vector((0,0,-1)),.3);dos.append(q[3] if q[0] is not None else .10)
dos=np.convolve(np.pad(dos,6,'edge'),np.ones(13)/13,'valid')
for j in range(nv):
    v=j/(nv-1)
    for i in range(nu):
        u=i/(nu-1)*2-1;L=.90-.15*u;G[j,i]=[u*(.168+.17*v**.65),1.450-.020*abs(u)**2-L*v,-dos[i]-.014-.040*np.sin(min(1,v*8)*np.pi/2)-.10*v+(.001+.034*v**.7)*np.sin(u*np.pi*3.6+.6+.5*v)+.010*v*np.sin(u*15+2)]
F=grille(nu,nv)[:,::-1];pin=np.zeros((nv,nu));pin[:3]=1
V=etoffe(G.reshape(-1,3),F,pin.ravel(),[(CV,CF)]+[(p['V'],tri(p['F'])) for p in PIECES if p['nom'] in('pourpoint','etoffe','ceinture','ceinturon','baudrier','sangle2','panArG','panArD','panAvG','panAvD','sacoche','rabat')],60,.006,(18,18,4),.9,.22,.0,qual=6,vent=(0,.0,-.22))
V=V.reshape(nv,nu,3).copy();g=np.random.default_rng(3);x=np.arange(nu);de=sum(np.interp(x,np.linspace(0,nu,n),g.normal(size=n))*a for n,a in((9,.014),(22,.012),(60,.012)));k=np.linspace(0,1,nv)[:,None]**6
V[:,:,1]+=k*de[None,:];V,F,U=plan(V,nu,nv);t=(1.44-V[:,1])/(1.44-.60);w1,w2=lisse(.03,.42,t),lisse(.35,1,t);W=np.zeros((len(V),21));W[:,BN['che']]=1-w1;W[:,BN['ca1']]=w1*(1-w2);W[:,BN['ca2']]=w1*w2;F=redresse(F,V,np.array([0,1.1,.3]));met('cape',V,F,U,'cape','CLOTH',W)
for p in PIECES: # rien de caché ne doit pouvoir dépasser
    if p['nom'] in('pourpoint','manche','manche_m'):
        V,F=p['V'],p['F'];N=normales(V,F);c=np.zeros(len(V),bool)
        for i in range(len(V)):
            q=aMt.ray_cast(Vector(V[i]-N[i]*.004),Vector(N[i]),.09);c[i]=q[0] is not None or (p['nom']=='pourpoint' and V[i,1]>1.47)
        G=np.array([V[:,0]*0]).ravel();ok=np.zeros(len(F),bool);bas=np.array([aMt.find_nearest(Vector(v),.045)[3] or 9 for v in V]);dedans=c.copy()
        # on garde une marge sous l'ourlet : un point n'est supprimé que si ses voisins à 3 cm sont couverts aussi
        from scipy.spatial import cKDTree
        t=cKDTree(V);d=np.array([dedans[q].all() for q in t.query_ball_point(V,.014)]);k=~d[F].all(1);print(p['nom'],'faces retirées',(~k).sum());p['F']=F[k]
for p in PIECES: assert np.isfinite(p['W']).all() and (abs(p['W'].sum(1)-1)<1e-3).all(),(p['nom'],p['W'].sum(1).min())
if __name__=='__main__':
    n=sum(len(p['V']) for p in PIECES);t=sum(len(tri(p['F'])) for p in PIECES);print('pièces',len(PIECES),'points',n,'triangles',t);pickle.dump(PIECES,open('tmp/perso.pkl','wb'))
    import collections;c=collections.Counter()
    for p in PIECES: c[p['nom'].replace('_m','')]+=len(tri(p['F']))
    print(c.most_common(16))
