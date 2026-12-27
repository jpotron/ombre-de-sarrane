"""peint l'atlas du héros : tmp/heros-c.png (couleur, racine carrée du linéaire) et tmp/heros-d.png (normale x,y, rugosité)"""
import numpy as np,cv2,pickle,sys
from numba import njit
S=int(sys.argv[1]) if len(sys.argv)>1 else 2048
P=pickle.load(open('tmp/perso.pkl','rb'));tri=lambda F:F if F.shape[1]==3 else np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]])
@njit(cache=True)
def raster(uv,F,A,w,h,out,ok):
    for f in F:
        a,b,c=uv[f[0]],uv[f[1]],uv[f[2]];d=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
        if abs(d)<1e-12: continue
        x0=max(0,int(min(a[0],b[0],c[0])-1));x1=min(w-1,int(max(a[0],b[0],c[0])+1));y0=max(0,int(min(a[1],b[1],c[1])-1));y1=min(h-1,int(max(a[1],b[1],c[1])+1))
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):
                px,py=x+.5,y+.5;l1=((px-a[0])*(c[1]-a[1])-(py-a[1])*(c[0]-a[0]))/d;l2=((b[0]-a[0])*(py-a[1])-(b[1]-a[1])*(px-a[0]))/d;l0=1-l1-l2
                if l0>-.02 and l1>-.02 and l2>-.02:
                    for k in range(A.shape[1]): out[y,x,k]=A[f[0],k]*l0+A[f[1],k]*l1+A[f[2],k]*l2
                    ok[y,x]=1
# --- taille réelle de chaque rectangle ---
T={}
for p in P:
    V,U,F=p['V'],p['UV'],tri(np.asarray(p['F']));e1,e2=V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]];d1,d2=U[F[:,1]]-U[F[:,0]],U[F[:,2]]-U[F[:,0]];D=d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0];k=abs(D)>1e-9
    du=(e1[k]*d2[k,1:2]-e2[k]*d1[k,1:2])/D[k,None];dv=(e2[k]*d1[k,0:1]-e1[k]*d2[k,0:1])/D[k,None];w=np.linalg.norm(np.cross(e1[k],e2[k]),axis=1)
    md=lambda q:(lambda i:q[i][np.searchsorted(np.cumsum(w[i]),w.sum()/2)])(np.argsort(q));T.setdefault(p['rect'],[]).append((w.sum(),md(np.linalg.norm(du,axis=1)),md(np.linalg.norm(dv,axis=1))))
T={k:(sum(a*b for a,b,_ in l)/sum(a for a,_,_ in l),sum(a*c for a,_,c in l)/sum(a for a,_,_ in l)) for k,l in T.items()}
LIM=dict(galon=.55,galon2=.70,sangle=.60,metal=.05,laiton=.05,corde=.50,gaine=.05) # bandes répétées : longueur réelle peinte
MULT=dict(tete=2.3,main=1.35,plaque=3.2,oeil=5.,plaque_b=1.7,lame=1.35,brassard=1.2,metal=1.5,laiton=1.5,galon2=1.7,galon=1.2,sangle=1.5,baudrier=1.35,ceinture=1.35,pourpoint=.9,chausse=.55,cape=.85,panAr=.85,sacoche=1.1,rabat=1.2,gaine=1.6,revers=1.1,corde=1.3)
K={k:(min(w,LIM.get(k,9)),h) for k,(w,h) in T.items()};K['tete']=(.50,.315);K['sacoche']=(.09,.09);K['galon']=(.55,.0195)
import rectpack
def range_(dens):
    R=[(k,max(8,int(w*dens*MULT.get(k,1)))+6,max(8,int(h*dens*MULT.get(k,1)))+6) for k,(w,h) in K.items()]
    if max(max(r[1:]) for r in R)>S or sum(r[1]*r[2] for r in R)>S*S: return None
    for algo in(rectpack.MaxRectsBssf,rectpack.MaxRectsBl,rectpack.MaxRectsBaf,rectpack.SkylineBlWm,rectpack.GuillotineBssfSas):
        for tri_ in(rectpack.SORT_AREA,rectpack.SORT_LSIDE,rectpack.SORT_SSIDE,rectpack.SORT_PERI):
            p=rectpack.newPacker(rotation=False,pack_algo=algo,sort_algo=tri_);p.add_bin(S,S)
            for k,w,h in R: p.add_rect(w,h,k)
            p.pack()
            if len(p.rect_list())==len(R): return {k:(x+3,y+3,w-6,h-6) for _,x,y,w,h,k in p.rect_list()}
    return None
a,b=100.,6000.
for _ in range(40):
    m=(a+b)/2
    if range_(m): a=m
    else: b=m
POS=range_(a);print('densité',round(a),'px/m');Cc=np.zeros((S,S,3),np.float32);Hh=np.zeros((S,S),np.float32);Ro=np.full((S,S),.8,np.float32);Nx=np.zeros((S,S,2),np.float32);fait=np.zeros((S,S),np.uint8)
# --- outils de peinture ---
G=np.random.default_rng(21)
class Toile:
    def __init__(s,k):
        s.k=k;s.x,s.y,s.w,s.h=POS[k];s.W,s.H=K[k];s.u,s.v=np.meshgrid((np.arange(s.w)+.5)/s.w,(np.arange(s.h)+.5)/s.h);s.X=s.u*s.W;s.Y=s.v*s.H;s.g=np.random.default_rng(abs(sum(ord(c)*(i+7) for i,c in enumerate(k))));s.px=s.W/s.w;s.py=s.H/s.h
    def n(s,t,o=4,boucle=False): # bruit de taille t (mètres), centré, écart-type ~1
        r=np.zeros((s.h,s.w),np.float32);a=1.;q=0
        for i in range(o):
            nx,ny=int(np.ceil(s.W/t))+3,int(np.ceil(s.H/t))+3
            if t<max(s.px,s.py)*1.5: break
            z=s.g.normal(size=(ny,nx)).astype(np.float32);
            if boucle: z[:,-3:]=z[:,:3]
            fx=s.g.uniform(0,1);mx=(s.X/t+fx).astype(np.float32);my=(s.Y/t+fx).astype(np.float32);r+=a*cv2.remap(z,mx,my,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT);q+=a*a;a*=.55;t/=2
        return r/np.sqrt(max(q,1e-6))*1.35
    def bord(s): return np.minimum(np.minimum(s.X,s.W-s.X),np.minimum(s.Y,s.H-s.Y))
    def bordY(s): return np.minimum(s.Y,s.H-s.Y)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
mel=lambda a,b,t:a*(1-t[...,None])+np.asarray(b,np.float32)*t[...,None]
def grain(c,t=.0032): # cuir : cellules
    nx,ny=int(c.W/t)+3,int(c.H/t)+3;px=c.g.uniform(.1,.9,(ny,nx));py=c.g.uniform(.1,.9,(ny,nx));gx,gy=c.X/t+1,c.Y/t+1;ix,iy=gx.astype(int),gy.astype(int);d1=np.full(gx.shape,9.);d2=d1.copy()
    for a in(-1,0,1):
        for b in(-1,0,1):
            jx=np.clip(ix+a,0,nx-1);jy=np.clip(iy+b,0,ny-1);d=np.hypot(jx+px[jy,jx]-gx,jy+py[jy,jx]-gy);m=d<d1;d2=np.where(m,d1,np.minimum(d2,d));d1=np.where(m,d,d1)
    return np.clip((d2-d1)*2.2,0,1)
def rayures(c,n,l=.03,e=1): # éraflures
    M=np.zeros((c.h,c.w),np.float32)
    for _ in range(n):
        x,y=c.g.uniform(0,c.w),c.g.uniform(0,c.h);a=c.g.normal(.4,.7);q=c.g.exponential(l)/c.px;cv2.line(M,(int(x),int(y)),(int(x+np.cos(a)*q),int(y+np.sin(a)*q)),float(c.g.uniform(.3,1)),e,cv2.LINE_AA)
    return M
def points(c,L,le=.0042,ec=.0022,la=.0009,sens='x'): # couture : L = distance signée à la ligne ; rend (fil, sillon)
    s=c.X if sens=='x' else c.Y;t=(s%(le+ec));m=sm(0,.0008,t)*sm(le,le-.0008,t);return m*np.exp(-(L/la)**2),np.exp(-(L/(la*2.1))**2)
CUIR=np.array([.062,.034,.0195],np.float32);CUIR2=np.array([.105,.056,.030],np.float32);CLAIR=np.array([.205,.128,.076],np.float32);FIL=np.array([.30,.215,.125],np.float32);LAINE=np.array([.0270,.0350,.0365],np.float32);LIN=np.array([.235,.198,.148],np.float32);ROUILLE=np.array([.118,.043,.0215],np.float32)
def cuir(c,base=CUIR,use=1.,gr=.0030,ray=60):
    g=grain(c,gr);n1,n2=c.n(.10),c.n(.018);n4=c.n(.30,2);col=base*(1+.10*n1+.06*n2+.10*n4)[...,None]*(.66+.40*g)[...,None];r=rayures(c,int(ray*c.W*c.H*110),.016);u=np.clip(sm(1.2,2.8,n1*.8+n2*.5)*.28*use+r*.42,0,1);col=mel(col,CLAIR*.55,u)
    h=.00026*g+.00016*n2-.00014*r;ro=np.clip(.47+.07*n1+.05*n2-.10*u+.10*(1-g),.28,.9);return col,h,ro
def use_bord(c,col,h,ro,b,l=.004,k=1.):
    e=np.exp(-(b/(l*(1+.45*c.n(.02))).clip(.0008))**2)*k*np.clip(.75+.35*c.n(.012),0,1);return mel(col,CLAIR,e.clip(0,1)),h-.0006*np.exp(-(b/.0014)**2),ro-.08*e
def coud(c,col,h,ro,L,fil=FIL,**k):
    f,s=points(c,L,**k);col=col*(1-.45*s*(1-f))[...,None];return mel(col,fil,f.clip(0,1)),h-.00055*s+.00085*f,ro*(1-f)+.85*f
def etoffe(c,base,dec=.07,froisse=.0005,t=.035,usure=1.,use=(1.9,1.8,1.7)):
    n1,n2,n3=c.n(.16),c.n(.03),c.n(.006,2);ri=1-abs(c.n(t,3)).clip(0,1.5)/1.5;col=np.asarray(base,np.float32)*(1+dec*n1+.045*n2+.10*n3)[...,None];pel=sm(.80,1.,ri)*.12*usure;col=col*(1+pel[...,None]*np.asarray(use));return col,froisse*ri**2+.00010*n3+.00015*n2,np.clip(.88+.04*n1-.03*ri,.6,1)
def cartes(k,noms=None): # position, courbure et occlusion du maillage, rapportées dans la toile
    p=next(q for q in P if q['rect']==k and(noms is None or q['nom'] in noms));c=Toile(k);A=np.concatenate([p['V'],p.get('courbe',np.zeros(len(p['V'])))[:,None]],1);o=np.zeros((c.h,c.w,4),np.float64);ok=np.zeros((c.h,c.w),np.uint8);raster(p['UV']*[c.w,c.h],tri(np.asarray(p['F'])).astype(np.int64),A,c.w,c.h,o,ok);bouche(o,ok);return c,o,ok
def bouche(o,ok,n=40): # étend au-delà des bords
    m=ok.astype(bool)
    if m.all() or not m.any(): return
    d,l=cv2.distanceTransformWithLabels((~m).astype(np.uint8),cv2.DIST_L2,3,labelType=cv2.DIST_LABEL_PIXEL);ys,xs=np.nonzero(m);li=l[ys,xs];ix=np.zeros(l.max()+1,int);ix[li]=np.arange(len(li));q=ix[l];o[~m]=o[ys[q],xs[q]][~m]
# courbure de chaque pièce (plis en relief : plus clairs, creux : plus sombres)
def courbure(p):
    F=tri(np.asarray(p['F']));V=p['V'];_,inv=np.unique(np.round(V,5),axis=0,return_inverse=True);inv=inv.ravel();n=inv.max()+1;Q=np.zeros((n,3));Q[inv]=V;F=inv[F];N=np.zeros((n,3));fn=np.cross(Q[F[:,1]]-Q[F[:,0]],Q[F[:,2]]-Q[F[:,0]])
    for i in range(3): np.add.at(N,F[:,i],fn)
    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12;E=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);d=Q[E[:,1]]-Q[E[:,0]];k=((N[E[:,1]]-N[E[:,0]])*d).sum(1)/((d*d).sum(1)+1e-9);s=np.zeros(n);c=np.zeros(n);np.add.at(s,E[:,0],k);np.add.at(c,E[:,0],1);np.add.at(s,E[:,1],k);np.add.at(c,E[:,1],1);s/=np.maximum(c,1)
    for _ in range(2): t=np.zeros(n);np.add.at(t,E[:,0],s[E[:,1]]);np.add.at(t,E[:,1],s[E[:,0]]);s=.5*s+.5*t/np.maximum(c,1)
    return s[inv]
for p in P: p['courbe']=courbure(p)
def pose(c,col,h,ro,extra=None):
    y,x=slice(c.y,c.y+c.h),slice(c.x,c.x+c.w);Cc[y,x]=col;h=np.asarray(h,np.float32);gx=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=3)/8/c.px;gy=cv2.Sobel(h,cv2.CV_32F,0,1,ksize=3)/8/c.py;Nx[y,x,0]=-gx;Nx[y,x,1]=-gy;Ro[y,x]=ro;fait[y,x]=1
def plis(col,ro,o,f=26.,clair=.55,sombre=.5): # crêtes délavées, creux salis
    k=np.clip(o[...,3]/f,-1,1);return col*(1+clair*np.clip(k,0,1)-sombre*np.clip(-k,0,1))[...,None],ro
def poussiere(c,col,o,y0,y1,k=.6,coul=(.13,.10,.07)):
    t=sm(y1,y0,o[...,1]+.05*c.n(.05))*k*np.clip(.7+.35*c.n(.02),0,1.2);return mel(col,coul,t.clip(0,1))
# --- étoffes ---
def laine(k,bas=None,ourlet=True,**q):
    c,o,_=cartes(k);col,h,ro=etoffe(c,LAINE,**q);col,ro=plis(col,ro,o)
    if ourlet: col,h,ro=coud(c,col,h,ro,c.Y-(c.H-.022),fil=np.array([.05,.09,.105]),le=.005)
    if bas: col=poussiere(c,col,o,*bas)
    return c,o,col,h,ro
for k,b in(('panAv',(.52,.80)),('panAr',(.44,.76)),('cape',(.48,.86)),('mantelet',None),('capuche',None)):
    c,o,col,h,ro=laine(k,b,k not in('capuche',));
    if k=='capuche': # couture du dessus et doublure
        L=c.Y-(c.H-.012);col,h,ro=coud(c,col,h,ro,L,fil=np.array([.05,.09,.105]));
    if k=='cape':
        e=sm(.055,.0,c.H-c.Y+.02*c.n(.012));col=mel(col,(.05,.055,.055),e*.5)
        for _ in range(26): # accrocs reprisés
            x,y=c.g.uniform(0,c.W),c.g.uniform(.2,1)*c.H;q=np.exp(-(((c.X-x)/.004)**2+((c.Y-y)/c.g.uniform(.006,.02))**2));col=mel(col,(.09,.12,.12),q*.6);h=h-.0004*q
    pose(c,col,h,ro)
c,o,_=cartes('manche');col,h,ro=etoffe(c,LIN,dec=.10,froisse=.0009,t=.022,usure=.4,use=(.4,.4,.4));col,ro=plis(col,ro,o,26,.25,.80);ta=sm(.9,2.8,c.n(.12)+.3*c.n(.02));col=mel(col,LIN*[.68,.60,.50],ta*.40);col,h,ro=coud(c,col,h,ro,c.X-.02,fil=LIN*.7,sens='y');pose(c,col,h,ro)
c,o,_=cartes('chausse');col,h,ro=etoffe(c,np.array([.040,.036,.034]),t=.02,froisse=.0006);col,ro=plis(col,ro,o,30,.5,.5);col=poussiere(c,col,o,.40,.70,.5);pose(c,col,h,ro)
for k in('echarpe','etoffe','pan_etoffe'):
    c,o,_=cartes(k);col,h,ro=etoffe(c,ROUILLE,dec=.08,froisse=.0007,t=.018,usure=.8,use=(.9,.8,.7));col,ro=plis(col,ro,o,34,.42,.66)
    s=c.Y if k!='pan_etoffe' else c.X
    for i in range(3): # rayures tissées, ton sur ton
        q=c.H*(.12+.36*i) if k!='pan_etoffe' else c.W*(.2+.3*i);b=np.exp(-((s-q-.002*c.n(.05))/.0032)**4);col=mel(col,(.10,.034,.018),b*.55)
    if k=='pan_etoffe':
        e=sm(.05,.0,c.H-c.Y);col=col*(1-.35*e)[...,None];h=h+.0006*e*np.sin(c.X*2200)
    pose(c,col,h,ro)
# --- cuirs ---
c,o,_=cartes('pourpoint');col,h,ro=cuir(c,CUIR*1.12);col,ro=plis(col,ro,o,30,.8,.45)
for a in np.linspace(0,1,13)[:-1]: # panneaux cousus
    L=((c.u-a+.5)%1-.5)*c.W;col=col*(1-.55*np.exp(-(L/.0011)**2))[...,None];h=h-.0011*np.exp(-(L/.0022)**2)
    for d in(-.0048,.0048): col,h,ro=coud(c,col,h,ro,L+d,sens='y')
pose(c,col,h,ro)
c,o,_=cartes('botte');col,h,ro=cuir(c,CUIR*.95,1.2);col,ro=plis(col,ro,o,34,1.0,.55);L=((c.u-.25+.5)%1-.5)*c.W;m=sm(.62,.55,c.v);col,h,ro=coud(c,col,h-.0009*np.exp(-(L/.002)**2)*m,ro,np.where(c.v<.60,L,9),sens='y');col=poussiere(c,col,o,.02,.30,.62);pose(c,col,h,ro+.10*sm(.30,.05,o[...,1]))
c=Toile('revers');col,h,ro=cuir(c,CUIR2);b=c.H-c.Y;col,h,ro=use_bord(c,col,h,ro,b,.005);col,h,ro=coud(c,col,h,ro,b-.009);pose(c,col,h,ro)
c=Toile('brassard');col,h,ro=cuir(c,CUIR*.95);b=c.bordY();col,h,ro=use_bord(c,col,h,ro,b,.004);col,h,ro=coud(c,col,h,ro,b-.008)
for q in(0,1): L=(c.u-q)*c.W; # lacet à l'intérieur du bras
z=((c.Y%.022)/.022-.5);L=np.minimum(c.X,c.W-c.X);sg=np.where(c.X<c.W/2,1,-1);la=np.exp(-(((L-.011*abs(z*2)))/.0016)**2);col=col*(1-.6*np.exp(-(L/.004)**2))[...,None];col=mel(col,CUIR2*1.5,la);h=h-.001*np.exp(-(L/.004)**2)+.0014*la;pose(c,col,h,ro)
def vagues(c,X,Y,p,a): # frise de vagues enroulées (période p, hauteur a) ; rend un trait 0..1
    x=(X/p)%1;y=Y/a;t=x*2*np.pi;l1=np.exp(-((y-(.12+.42*(np.sin(t)*.5+.5)**1.3))/.10)**2);r=np.hypot((x-.52)*p/a,y-.50);an=np.arctan2(y-.50,(x-.52)*p/a);sp=np.exp(-(((r-.30+.040*(an+np.pi)))/.055)**2)*(r<.42);return np.maximum(l1*(abs(x-.52)>.16),sp)
c=Toile('lame');col,h,ro=cuir(c,CUIR*1.05,1.1);b=c.bord();bb=c.H-c.Y
for q in(.0075,.0215): e=np.exp(-((b-q)/.0008)**2);col=col*(1-.55*e)[...,None];h=h-.0010*e
fr=vagues(c,c.X,bb-.0085,.026,.0115)*((bb>.0082)&(bb<.0208)&(c.X>.022)&(c.X<c.W-.022));col=col*(1-.62*fr)[...,None];h=h-.0011*fr;col,h,ro=coud(c,col,h,ro,b-.0045);col,h,ro=use_bord(c,col,h,ro,b,.0036,1.1);pose(c,col,h,ro)
def bande(k,base,frise=0,trous=0):
    c=Toile(k);col,h,ro=cuir(c,base,1.1,ray=110);b=c.bordY();n=c.n(.03);col=col*(1+.10*n)[...,None]
    if frise: fr=vagues(c,c.X,c.Y-c.H*.27,.030,c.H*.46)*(abs(c.v-.5)<.24);col=col*(1-.55*fr)[...,None];h=h-.0009*fr;e=np.exp(-((b-c.H*.225)/.0007)**2);col=col*(1-.5*e)[...,None];h=h-.0008*e
    if trous:
        t=((c.X%trous)/trous-.5)*trous;q=np.hypot(t,(c.v-.5)*c.H);m=(c.u>.05)&(c.u<.40);e=np.exp(-(q/.0021)**4)*m;col=col*(1-.85*e)[...,None];h=h-.0016*e
    col,h,ro=coud(c,col,h,ro,b-c.H*.135,le=.0040,ec=.0020,la=.0008);col,h,ro=use_bord(c,col,h,ro,b,.0026,1.0);pose(c,col,h,ro)
bande('ceinture',CUIR*.92,1);bande('baudrier',CUIR*.98,1);bande('sangle',CUIR*.90,0,.022)
c=Toile('galon');col,h,ro=cuir(c,CUIR2*.95);b=c.bordY();col,h,ro=coud(c,col,h,ro,b-c.H*.24,le=.0045);col,h,ro=use_bord(c,col,h,ro,b,.0022);pose(c,col,h,ro)
c=Toile('galon2');col,h,ro=etoffe(c,LAINE*1.5,t=.01,froisse=.0002);fr=vagues(c,c.X,c.Y-c.H*.24,.0215,c.H*.52)*(abs(c.v-.5)<.27);tis=.75+.25*np.sin(c.X*5200)*np.sin(c.Y*5200);col=mel(col,np.array([.36,.150,.060])*1.,fr*tis);h=h+.0007*fr*tis;b=c.bordY();col,h,ro=coud(c,col,h,ro,b-c.H*.16,fil=np.array([.33,.14,.06]),le=.003,ec=.0014,la=.0007);pose(c,col,h,ro*(1-.25*fr))
for k,m in(('sacoche',.07),('rabat',.9)):
    c=Toile(k);col,h,ro=cuir(c,CUIR*(.95 if k=='sacoche' else 1.15));b=c.bord();
    if k=='rabat': b=np.minimum(np.minimum(c.X,c.W-c.X),c.H-c.Y);col,h,ro=coud(c,col,h,ro,b-.0055,le=.0035);col,h,ro=use_bord(c,col,h,ro,b,.003)
    pose(c,col,h,ro)
c=Toile('gaine');col,h,ro=cuir(c,CUIR*.8);b=c.bordY();col,h,ro=use_bord(c,col,h,ro,b,.003);pose(c,col,h,ro)
# --- métaux ---
def metal(c,base,ox=.35,ray=260):
    n1,n2,n3=c.n(.03),c.n(.006),c.n(.0025,2);r=rayures(c,int(ray*c.W*c.H*900),.008);col=np.asarray(base,np.float32)*(1+.10*n1+.06*n2)[...,None];t=sm(.6,1.9,n1*.6+n2*.8)*ox;col=mel(col,np.asarray(base)*[.42,.36,.30],t);col=mel(col,np.asarray(base)*1.35,r*.35);return col,.00010*n2+.00006*n3-.00006*r,np.clip(.40+.07*n1+.05*n2+.22*t-.06*r,.24,.85)
c=Toile('metal');col,h,ro=metal(c,(.52,.51,.50));pose(c,col,h,ro)
c=Toile('laiton');col,h,ro=metal(c,(.50,.335,.155),.45);pose(c,col,h,ro)
c=Toile('plaque_b');col,h,ro=metal(c,(.27,.275,.285),.6);b=c.bord();e=np.exp(-((b-.0062)/.0007)**2);dx=(c.u-.5)*c.W;fr=np.zeros_like(col[...,0])
for i,y in enumerate(np.linspace(.22,.86,4)*c.H): fr=np.maximum(fr,vagues(c,dx+.5*i*.024+1.,(c.Y-y+.010),.024,.0145)*(abs(c.Y-y)<.0105)*(b>.010))
lu=((np.hypot(dx,c.Y-c.H*.115)<.0085)&(np.hypot(dx-.0040,c.Y-c.H*.115+.0018)>.0072)).astype(np.float32);lu=cv2.GaussianBlur(lu,(0,0),.9);fr=np.maximum(np.maximum(fr,e),lu);col=mel(col,(.075,.066,.058),fr.clip(0,1)*.85);h=h-.0009*fr;ro=ro+.22*fr;ed=np.exp(-(b/.0022)**2);col=mel(col,(.46,.46,.46),ed*.6);ro=ro-.06*ed;pose(c,col,h,ro)
c=Toile('plaque');x,y=(c.u-.5)*2,(c.v-.5)*2;col,h,ro=metal(c,(.54,.36,.165));r=np.hypot(x,y);lune=((np.hypot(x+.02,y-.20)<.40)&(np.hypot(x-.15,y-.28)>.335)&(r<.72)).astype(np.float32);vag=(np.exp(-((y+.30-.10*np.sin(x*9))/.055)**2)+.8*np.exp(-((y+.50-.08*np.sin(x*9+1.2))/.045)**2))*(r<.70);an=np.exp(-((r-.90)/.05)**2);rel=np.clip(cv2.GaussianBlur(lune,(0,0),1.4)+vag+an,0,1);cr=(1-rel)*sm(.0,.2,.93-r);col=mel(col,(.085,.052,.028),cr*.78);pi=np.exp(-((np.hypot(((np.arctan2(y,x)/(2*np.pi)*36)%1-.5)*.12,(r-.83)))/.022)**2);h=h+.0010*rel+.0008*pi;col=mel(col,(.66,.47,.23),np.clip(rel*.35+pi*.6,0,1));ro=ro+.25*cr;pose(c,col,h,ro)
c=Toile('corde');t=(c.u*c.W/.0115+c.v*1.0)*1.;s=abs(np.sin(t*np.pi));n=c.n(.004,2);col=np.array([.30,.205,.115],np.float32)*(.35+.75*s+.12*n)[...,None]*(1+.12*c.n(.05))[...,None];pose(c,col,.0011*s+.00025*n*np.sin(c.X*3000),np.full(s.shape,.92))
# --- peau : peinte d'après la position en trois dimensions ---
PEAU=np.array([.275,.150,.099],np.float32)
def peau(c,o):
    n1,n2,n3=c.n(.03),c.n(.006),c.n(.0022,2);col=PEAU*(1+.07*n1+.05*n2)[...,None];col=col*(1+np.stack([.05*n3,.02*n3,.0*n3],-1));p=1-grain(c,.0019);return col,-.00005*p+.00004*n2,np.clip(.56+.03*n1+.04*p,.3,.8)
c,o,ok=cartes('tete');col,h,ro=peau(c,o);x,y,z=o[...,0],o[...,1],o[...,2];ax=abs(x);g2=lambda a,b,s,t:np.exp(-(((ax-a)/s)**2+((y-b)/t)**2))*(z>.02)
E0=.0305;Ey=1.6553;Bo=1.6005 # œil, bouche (repérés sur le maillage)
rou=.32*g2(.0,1.627,.013,.014)+.20*g2(.045,1.625,.022,.018)+.5*np.exp(-((ax-.075)/.012)**2)*(z<.03);col=mel(col,PEAU*[1.10,.72,.70],rou.clip(0,1))
cer=g2(E0,Ey-.010,.017,.008)*.55+g2(E0,Ey+.002,.018,.010)*.35;col=mel(col,PEAU*[.55,.46,.50],cer.clip(0,1))
le=np.exp(-((ax/.026)**4))*(np.exp(-((y-Bo-.0045+.0018*np.cos(ax*150))/.0042)**2)+np.exp(-((y-Bo+.0062)/.0052)**2))*(z>.06);col=mel(col,(.285,.110,.085),le.clip(0,1)*.78);li=np.exp(-((y-Bo+.0004)/.0011)**2)*(ax<.027)*(z>.06);col=col*(1-.7*li)[...,None];ro=ro-.10*le.clip(0,1)
# barbe courte et sourcils : poils un par un
def poils(dens,masque,ang,lon,noir,seed,ep=1):
    g=np.random.default_rng(seed);M=np.zeros((c.h,c.w),np.float32);n=int(dens*c.w*c.h);px,py=g.uniform(0,c.w-1,n),g.uniform(0,c.h-1,n);k=masque[py.astype(int),px.astype(int)]>g.uniform(0,1,n)
    for X_,Y_ in zip(px[k],py[k]):
        i,j=int(Y_),int(X_);a=ang[i,j]+g.normal(0,.30);l=lon*g.uniform(.6,1.3);p,q=(X_,Y_),(X_+np.cos(a)*l/c.px,Y_+np.sin(a)*l/c.py);cv2.line(M,(int(p[0]*8),int(p[1]*8)),(int(q[0]*8),int(q[1]*8)),float(g.uniform(.45,1)),ep,cv2.LINE_AA,3)
    return M
ang=np.where(x>0,-1,1)*.35-np.pi/2
nb=.0022*c.n(.010);yl=np.interp(ax,[0,.029,.040,.056,.070,.09],[1.594,1.597,1.609,1.630,1.655,1.665]);joue=sm(yl+.007,yl-.007,y+nb);cou=sm(1.545,1.562,y+nb);mous=np.exp(-((y-1.6135)/.0085)**2)*sm(.036,.027,ax);hors=1-np.exp(-((ax/.0235)**4))*np.exp(-((y-Bo+.0005)/.0095)**4);fav=np.exp(-((ax-.070)/.009)**2)*sm(1.69,1.665,y)*sm(1.60,1.63,y)
B=np.clip(np.maximum(np.maximum(joue*cou*sm(.108,.080,ax-.0*z),mous*.95),fav*.9)*hors,0,1)*(z>-.03)*(.90+.1*np.clip(c.n(.012),-1,1));ro=ro+.10*B
col=mel(col,(.050,.031,.023),B*.84);b1=poils(.16,B,ang,.0034,1,5);col=mel(col,(.030,.019,.014),b1*.70);b2=poils(.03,B,ang,.0040,1,6);col=mel(col,(.12,.076,.050),b2*.40);h=h+.00020*cv2.GaussianBlur(b1,(0,0),.8)+.0004*B;ro=ro+.22*B
ysl=Ey+.0145+.0062*sm(.010,.036,ax)-.0105*((ax-.036).clip(0)/.02)**2;SO=np.exp(-((y-ysl)/(.0042-.0018*sm(.03,.052,ax)))**2)*sm(.007,.013,ax)*sm(.054,.046,ax)*(z>.04);angs=np.where(x>0,.22,np.pi-.22);col=mel(col,(.045,.028,.021),SO*.85);s1=poils(.13,SO,angs,.0065,1,7);col=mel(col,(.018,.011,.008),s1*.95);h=h+.0005*cv2.GaussianBlur(s1,(0,0),.7)
for q,(a,b) in enumerate(((.60,.0),(1.,.0))): pass
pau=np.exp(-((y-Ey-.0065+.35*((ax-E0)**2)/.02)/.0014)**2)*sm(.018,.012,abs(ax-E0))*(z>.05);col=col*(1-.72*pau)[...,None]
sc=np.exp(-(((x-.038)-(y-1.625)*.42)/.0013)**2)*sm(1.598,1.606,y)*sm(1.652,1.640,y)*(z>.03);col=mel(col,(.50,.29,.22),sc*.75);h=h-.0005*sc;B2=sc # cicatrice sur la joue gauche
cr=np.maximum(sm(1.712,1.730,y+.002*c.n(.008)-.10*(ax-.03).clip(0)),sm(.066,.080,ax)*sm(1.665,1.69,y))*1.;cr=np.maximum(cr,(z<-.02)*1.*sm(1.60,1.63,y));col=mel(col,(.040,.026,.020),cr*.75);b3=poils(.10,cr*(z>-.06),np.full(x.shape,-np.pi/2),.007,1,8);col=mel(col,(.018,.011,.008),b3*.9) # cheveux ras sous la capuche
pose(c,col,h,ro)
c=Toile('main');o=np.zeros((c.h,c.w,4));ok=np.zeros((c.h,c.w),np.uint8);sk=np.zeros((c.h,c.w),np.uint8)
for p in P:
    if p['nom'] in('gant','doigts'):
        q=np.zeros((c.h,c.w,4));k=np.zeros((c.h,c.w),np.uint8);raster(p['UV']*[c.w,c.h],tri(np.asarray(p['F'])).astype(np.int64),np.concatenate([p['V'],p['courbe'][:,None]],1),c.w,c.h,q,k);o[k>0]=q[k>0];ok|=k
        if p['nom']=='doigts': sk|=k
bouche(o,ok);d=cv2.distanceTransform(1-sk,cv2.DIST_L2,3)*c.px;m=cv2.GaussianBlur((cv2.dilate(sk,np.ones((3,3)))).astype(np.float32),(0,0),.6);ca,ha,ra=cuir(c,CUIR*.95,1.1,.0022);ca,ra=plis(ca,ra,o,120,.7,.5);ca,ha,ra=coud(c,ca,ha,ra,d-.0042,le=.0026,ec=.0014,la=.0007);cp,hp,rp=peau(c,o);cp,rp=plis(cp,rp,o,160,.12,.5);col=ca*(1-m[...,None])+cp*m[...,None];pose(c,col,ha*(1-m)+hp*m,ra*(1-m)+rp*m)
c=Toile('oeil');x,y=(c.u-.5)*3.9,(c.v-.5)*3.9;r=np.hypot(x,y);a=np.arctan2(y,x);g=c.g;st=sum(np.sin(a*k+g.uniform(0,6.3)+3*np.sin(r*9+k))/3 for k in(17,29,41,53));ir=np.array([.125,.165,.150],np.float32)*(1+.40*st*sm(.15,.3,r))[...,None];ir=mel(ir,(.20,.135,.065),np.exp(-((r-.24)/.07)**2)*.7);ir=ir*(1-.80*sm(.40,.50,r))[...,None];ir=ir*(sm(.165,.200,r))[...,None]
scl=np.array([.34,.30,.275],np.float32)*(1-.25*sm(.7,1.5,r))[...,None];v=np.zeros_like(r)
for k in range(26): q=g.uniform(0,6.3);v+=np.exp(-((np.angle(np.exp(1j*(a-q)))*r-.05*np.sin(r*9+k))/.018)**2)*sm(.7,1.4,r)
scl=mel(scl,(.42,.16,.12),v.clip(0,1)*.45);t=sm(.485,.525,r);om=(1-.62*sm(.08,.42,y)-.25*sm(-.35,-.7,y)-.45*sm(.55,1.1,abs(x)))[...,None];pose(c,(ir*(1-t[...,None])+scl*t[...,None])*om,np.zeros_like(r),np.full(r.shape,.07))
# --- finitions : marges entre pièces, normales, enregistrement ---
m=fait>0;d,l=cv2.distanceTransformWithLabels((~m).astype(np.uint8),cv2.DIST_L2,3,labelType=cv2.DIST_LABEL_PIXEL);ys,xs=np.nonzero(m);ix=np.zeros(l.max()+1,int);ix[l[ys,xs]]=np.arange(len(ys));q=ix[l]
for A in(Cc,Ro,Nx): A[~m]=A[ys[q],xs[q]][~m]
n=np.concatenate([Nx,np.ones((S,S,1),np.float32)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
c8=(np.sqrt(np.clip(Cc,0,1))*255+.5).astype(np.uint8);d8=(np.stack([n[...,0]*.5+.5,n[...,1]*.5+.5,np.clip(Ro,0,1)],-1)*255+.5).astype(np.uint8)
cv2.imwrite('tmp/heros-c.png',c8[...,::-1]);cv2.imwrite('tmp/heros-d.png',d8[...,::-1]);json_=__import__('json');json_.dump(dict(pos=POS,K=K,T=T,S=S),open('tmp/atlas.json','w'),default=float);print('ok',{k:v[2:] for k,v in POS.items()})
