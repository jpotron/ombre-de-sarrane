"""deuxième couche : pans de manteau, capuche et mantelet, cape. -> tmp/h2.npz   (arguments : pièces à refaire)"""
from outil import *
import sys,time,os
import faulthandler;t0=time.time();h=np.load('tmp/h1.npz');R=dict(np.load('tmp/h2.npz')) if os.path.exists('tmp/h2.npz') else {}
quoi=sys.argv[1:] or['pans','mantelet','capuche']
def met(k,V,F,nu,nv): R.update({k+'_V':V,k+'_F':F,k+'_nu':nu,k+'_nv':nv});np.savez('tmp/h2.npz',**R);print(k,round(time.time()-t0),flush=True)
def mir(V,F): return V*[-1,1,1],F[:,::-1]
PO=(h['pourpoint_V'],h['pourpoint_F']);ML=(h['manche_V'],h['manche_F']);MR=mir(*ML);CL=(h['chausse_V'],h['chausse_F']);CR=mir(*CL)
if 'pans' in quoi:
    aP=arbre(PO,(CV,CF))
    def r0(a): 
        q=aP.ray_cast(Vector((0,1.02,0)),Vector((np.sin(a),0,np.cos(a))),.5);return q[3]
    for nom,s,a0,a1,bas,G in(('panAvG',1,4,93,.545,1),('panAvD',-1,4,93,.545,2),('panArG',1,84,179,.465,3),('panArD',-1,84,179,.465,4)):
        g=np.random.default_rng(G);nu,nv=44,52;V=np.zeros((nv,nu,3));av='Av' in nom;ph=g.uniform(0,6.3,4)
        for j in range(nv):
            v=j/(nv-1);y=1.045+(bas-1.045)*v
            for i in range(nu):
                u=i/(nu-1);d0=a0+(12*v**1.6 if av else 0);d1=a1+(5*v if av else -7*v**1.5);a=np.radians(d0+(d1-d0)*u)
                pli=.020*v*np.sin(u*np.pi*2*3.2+ph[0]+.8*np.sin(v*2.4+ph[1]))+.010*v*np.sin(u*np.pi*2*7+ph[2]);rr=r0(a)+.012+.095*v**.85+pli+(0 if av else .012*v)
                V[j,i]=[s*np.sin(a)*rr,y+(.035*(u-.5)**2*4*v if av else -.02*v*np.sin(u*np.pi)),np.cos(a)*rr*.98]
        V=V.reshape(-1,3);F=grille(nu,nv);F=F if s>0 else F[:,::-1];pin=np.zeros((nv,nu));pin[:3]=1
        V=etoffe(V,F,pin.ravel(),[(CV,CF),PO,CL,CR],55,.005,(20,20,6),1.2,.35,-.01,auto=False,qual=6,vent=(.0,.0,-.35 if av else -.15));met(nom,V,F,nu,nv)
def proxy(jeu): # corps lissé et épaissi : une seule surface, rien ne s'y coince
    dom=CP.argmax(1);T=tri(CF);m=np.all(np.isin(dom[T],[BN[k] for k in('hip','spi','che','clL','clR','uaL','uaR','nec','faL','faR')]),1);F=T[m];V=lisse_mesh(CV,F,14,.6);return V+normales(V,F)*jeu,F
if 'mantelet' in quoi:
    nu,nv=112,34;V=np.zeros((nv,nu,3));pin=np.zeros((nv,nu))
    for j in range(nv):
        t=j/(nv-1) # 0 au cou, 1 à l'ourlet
        for i in range(nu):
            a=i/nu*2*np.pi+np.pi;rx=.092+.262*t;rz=.086+.185*t;k=1+.055*t*np.sin(a*8+1+np.sin(a*3));V[j,i]=[np.sin(a)*rx*k,1.572-.47*t*np.hypot(np.sin(a)*.262,np.cos(a)*.185)/.262*.262+.012*np.cos(a)*0,np.cos(a)*rz*k-.010+.004*t]
    V[...,1]+=.012*0;pin[:2]=1;V=V.reshape(-1,3);F=grille(nu,nv,True)[:,::-1]
    V=etoffe(V,F,pin.ravel(),[proxy(.027)],65,.005,(18,18,5),.9,.28,0.,qual=6);met('mantelet',V,F,nu,nv)
if 'capuche' in quoi:
    nu,nv=92,64;V=np.zeros((nv,nu,3));pin=np.zeros((nv,nu));rng=np.random.default_rng(8)
    for j in range(nv):
        t=j/(nv-1);w=.110*np.sqrt(max(0,1-(max(0,t-.50)/.50)**2.4))*(1-.05*np.cos(t*6));zb=np.interp(t,[0,.12,.35,.65,.88,1],[-.098,-.112,-.150,-.162,-.150,-.105]);zf=np.interp(t,[0,.10,.25,.5,.75,1],[.075,.082,.098,.124,.146,.156]);gap=np.interp(t,[0,.10,.22,.42,.62,.80,.92,1],[.052,.060,.074,.087,.086,.066,.040,0])
        for i in range(nu):
            u=i/(nu-1)*2-1;q=abs(u);k=np.sign(u) if u else 1;x=w*np.sin(min(1,q/.50)*np.pi/2)**.9;z=zb+(zf-zb)*q**1.3
            if q>.55 and gap<x: x+=(gap-x)*((q-.55)/.45)**1.8
            y=1.495+(1.806-1.495)*t-max(0,(t-.42)/.58)*(.080 if z>.02 else .055)*((z-.02)/.15)**2;V[j,i]=[k*x,y,z]
            if q>.985: pin[j,i]=np.interp(t,[0,.15,.45,1],[1.,.45,.60,.80])
            elif q>.93: pin[j,i]=np.interp(t,[0,.4,1],[.3,.15,.35])
    pin[:3]=1;V=V.reshape(-1,3);V+=rng.normal(size=V.shape)*.0006;F=grille(nu,nv);idx=np.arange(nu*nv);top=(nv-1)*nu
    for i in range(nu//2): idx[top+nu-1-i]=top+i;m_=(V[top+i]+V[top+nu-1-i])/2;V[top+i]=V[top+nu-1-i]=m_*[0,1,1]
    u_,inv=np.unique(idx,return_inverse=True);Fs=inv[F];ok=np.array([len(set(f))>2 for f in Fs]);F2=[list(dict.fromkeys(f.tolist())) for f in Fs[ok]];pinw=np.zeros(len(u_));np.maximum.at(pinw,inv,pin.ravel())
    X=etoffe(V[u_],F2,pinw,[(CV,CF)],60,.006,(16,16,4),.7,.28,.012,auto=False,qual=6);met('capuche',X[inv],F,nu,nv);R['capuche_ok']=ok;np.savez('tmp/h2.npz',**R)
if 'cape' in quoi:
    nu,nv=80,92;V=np.zeros((nv,nu,3));g=np.random.default_rng(5)
    pans=[(R[k+'_V'],R[k+'_F']) for k in('panArG','panArD','panAvG','panAvD')];cap=(R['capuche_V'],R['capuche_F'])
    for j in range(nv):
        v=j/(nv-1)
        for i in range(nu):
            u=i/(nu-1)*2-1;L=.93-.16*u;x=u*(.170+.17*v**.8);z=-.118-.030*np.sin(v*np.pi*.5)-.115*v+.050*abs(u)**3*(1-v)+(.014+.030*v)*np.sin(u*np.pi*4.6+.6+.5*v)+.012*v*np.sin(u*17+2)
            y=1.468-.030*abs(u)**2.2-L*v;V[j,i]=[x,y,z]
    V=V.reshape(-1,3);F=grille(nu,nv)[:,::-1];pin=np.zeros((nv,nu));pin[:3]=1
    V=etoffe(V,F,pin.ravel(),[(CV,CF),PO]+pans[:2],70,.007,(18,18,4),.35,.22,.0,auto=False,qual=6,vent=(0,.05,-.5));met('cape',V,F,nu,nv)
