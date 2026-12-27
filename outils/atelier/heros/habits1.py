"""première couche : pourpoint, manches, chausses, basques. -> tmp/h1.npz"""
from outil import *
import time
R={}
dom=CP.argmax(1);FT=tri(CF)
TORSE=[BN[k] for k in('hip','spi','che','clL','clR','nec')]
tor=(CV,FT[np.all(np.isin(dom[FT],TORSE),1)]);aT=arbre(tor);aC=arbre((CV,CF))
def rayon(a,o,d,m=.6):
    q=a.ray_cast(Vector(o),Vector(d),m);return q[3] if q[0] is not None else np.nan
def comble(r): # bouche les trous (anneaux) puis adoucit
    for j in range(len(r)):
        k=np.isnan(r[j])
        if k.all(): r[j]=r[j-1];k=np.isnan(r[j])
        if k.any():
            n=len(r[j]);i=np.arange(n);x=np.concatenate([i[~k]-n,i[~k],i[~k]+n]);r[j,k]=np.interp(i[k],x,np.tile(r[j,~k],3))
    return r
def flou(r,n=2):
    for _ in range(n):
        r=(np.roll(r,1,1)+2*r+np.roll(r,-1,1))/4;s=r.copy();s[1:-1]=(r[:-2]+2*r[1:-1]+r[2:])/4;r=s
    return r
def tube(A,B,ts,nu,ref,arb,jeu): # tube autour d'un membre ; u=0 du côté ref
    A,B=np.array(A,float),np.array(B,float);y=(B-A)/np.linalg.norm(B-A);x=np.array(ref,float);x-=y*(x@y);x/=np.linalg.norm(x);z=np.cross(x,y);an=np.arange(nu)/nu*2*np.pi;D=np.cos(an)[:,None]*x+np.sin(an)[:,None]*z
    r=np.array([[rayon(arb,A+(B-A)*t,d,.25) for d in D] for t in ts]);r=flou(np.minimum(comble(r),.080 if A[1]>1.2 else 9));return np.array([[A+(B-A)*t+D[i]*(r[j,i]+jeu(t)) for i in range(nu)] for j,t in enumerate(ts)]).reshape(-1,3)
t0=time.time()
# --- pourpoint de cuir : tube du bassin au cou ---
nu,nv=128,84;an=np.arange(nu)/nu*2*np.pi;an=an+np.pi # couture au milieu du dos
O=np.array([0,1.30,-.012]);P=[]
for j in range(nv):
    v=j/(nv-1)
    if v<.55: y=.985+(1.30-.985)*v/.55;o=np.array([0,y,-.012+.012*lisse(1.30,1.0,y)]);el=0
    else: o=O;el=(v-.55)/.45*1.32
    P.append((o,el))
r=np.array([[rayon(aT,o,(np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)),.5) for a in an] for o,e in P])
r=flou(comble(r),5);v=np.linspace(0,1,nv);cap=np.interp(v,[0,.45,.60,.75,.9,1],[.5,.5,.205,.215,.26,.26]);r=np.minimum(r,cap[:,None])
r=r+.012;V=np.array([[P[j][0]+r[j,i]*np.array([np.sin(an[i])*np.cos(P[j][1]),np.sin(P[j][1]),np.cos(an[i])*np.cos(P[j][1])]) for i in range(nu)] for j in range(nv)]).reshape(-1,3);F=grille(nu,nv,True)
pin=np.zeros((nv,nu));pin[:5]=1;pin[int(.60*nv):]=1;pin[5:9]=.5;pin[int(.54*nv):int(.60*nv)]=.6
V=etoffe(V,F,pin.ravel(),[tor],45,.006,(25,25,8),2.2,.35,-.045,qual=5);R['pourpoint']=(V,F,nu,nv);print('pourpoint',time.time()-t0)
# --- chemise : manche trop longue, remontée le long du bras : elle plisse comme une vraie ---
S,E,Wr=np.array([.185,1.45,-.01]),np.array([.185+.77*.29,1.45-.638*.29,-.01]),np.array([.185+.77*.61,1.45-.638*.61,-.01])
nu,nv=56,84;L=.60;ts=np.linspace(-.04,L,nv)
V=tube(S,Wr,ts,nu,(0,0,-1),aC,lambda t:.004+.026*np.sin(np.pi*np.clip((t+.04)/(L+.04),0,1))**.6+.004*np.sin(t*9));F=grille(nu,nv,True)
dv=(Wr-S)/np.linalg.norm(Wr-S);G=np.random.default_rng(4);X=V.copy();t_=np.repeat((ts+.04)/(L+.04),nu);ext=1.11;X+=np.outer(t_*(ext-1)*(L+.04)*np.linalg.norm(Wr-S),dv) # longue
q=np.zeros((nv,nu))
for k in range(26): q+=np.sin(np.arange(nv)[:,None]*G.uniform(.12,.5)+np.arange(nu)[None]*2*np.pi/nu*G.integers(-3,4)+G.uniform(0,6.3))/26
X+=normales(V,F)*(q.ravel()*.016*np.sin(np.pi*t_))[:,None]
pin=np.zeros((nv,nu));pin[:4]=1;pin[-4:]=1;m=dom[tri(CF)];bras=(CV,tri(CF)[np.all(np.isin(m,[BN[k] for k in('che','clL','uaL','faL','spi')]),1)])
V=etoffe(X,F,pin.ravel(),[bras],80,.004,(14,14,3.5),3.2,.2,0.,auto=True,cls=.005,qual=7,cible=V);V=lisse_mesh(V,F,3,.45,pin.ravel()>.5);R['manche']=(V,F,nu,nv);print('manche',time.time()-t0)
# --- chausses ---
H,K,A=np.array([.095,.92,0]),np.array([.1,.49,.012]),np.array([.105,.075,-.008])
nu,nv=52,72;V=tube([.103,.90,.0],[.103,.26,.0],np.linspace(0,1,nv),nu,(-1,0,-.6),aC,lambda t:.010+.006*np.sin(np.pi*t));V[:,0]=np.maximum(V[:,0],.004);F=grille(nu,nv,True);pin=np.zeros((nv,nu));pin[:4]=1;pin[-12:]=1
V=etoffe(V,F,pin.ravel(),[(CV,CF)],60,.004,(15,15,4),.3,.22,-.10,qual=6);R['chausse']=(V,F,nu,nv);print('chausse',time.time()-t0)
np.savez('tmp/h1.npz',**{k+'_'+n:v for k,q in R.items() for n,v in zip(('V','F','nu','nv'),q)})
