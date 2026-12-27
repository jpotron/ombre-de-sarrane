"""Corps du héros : base MakeHuman (CC0), mise à la pose de repos du jeu. Sortie : tmp/corps.npz"""
import numpy as np, json, os
MH=os.environ.get('MH','makehuman/makehuman/data')
BN=dict(hip=0,spi=1,che=2,nec=3,hea=4,clL=5,uaL=6,faL=7,haL=8,clR=9,uaR=10,faR=11,haR=12,thL=13,shL=14,foL=15,thR=16,shR=17,foR=18,ca1=19,ca2=20)
def lit_obj(f):
    V,T,F,FT,G=[],[],[],[],[];g=''
    for l in open(f,encoding='utf8'):
        p=l.split()
        if not p: continue
        if p[0]=='v': V.append([float(x) for x in p[1:4]])
        elif p[0]=='vt': T.append([float(x) for x in p[1:3]])
        elif p[0]=='g': g=p[1]
        elif p[0]=='f':
            a=[q.split('/') for q in p[1:]];F.append([int(q[0])-1 for q in a]);FT.append([int(q[1])-1 if len(q)>1 and q[1] else 0 for q in a]);G.append(g)
    return np.array(V),np.array(T),F,FT,G
V,T,F,FT,GR=lit_obj(MH+'/3dobjs/base.obj')
def cible(nom,k):
    for l in open(f'{MH}/targets/{nom}.target',encoding='utf8'):
        if l[0] in '#"\n': continue
        p=l.split();V[int(p[0])]+=k*np.array([float(x) for x in p[1:4]])
M='macrodetails/'
cible(M+'caucasian-male-young',.72);cible(M+'caucasian-male-old',.28)
cible(M+'universal-male-young-maxmuscle-averageweight',.50);cible(M+'universal-male-young-averagemuscle-averageweight',.30);cible(M+'universal-male-old-averagemuscle-averageweight',.20)
# visage : anguleux, sévère, marqué
for n,k in[('head/head-rectangular',.12),('head/head-fat-decr',.45),('chin/chin-width-decr',.18),('chin/chin-bones-incr',.12),('chin/chin-prominent-incr',.25),('cheek/l-cheek-bones-incr',.45),('cheek/r-cheek-bones-incr',.45),('cheek/l-cheek-volume-decr',.55),('cheek/r-cheek-volume-decr',.55),
  ('eyebrows/eyebrows-trans-down',.42),('eyebrows/eyebrows-trans-forward',.45),('eyebrows/eyebrows-angle-down',.30),('nose/nose-hump-incr',.38),('nose/nose-scale-vert-incr',.18),('nose/nose-point-width-decr',.35),('mouth/mouth-lowerlip-volume-incr',.25),('mouth/mouth-upperlip-volume-incr',.2),('eyes/l-eye-scale-incr',.10),('eyes/r-eye-scale-incr',.10),('mouth/mouth-angles-down',.22),('mouth/mouth-scale-horiz-incr',.12),
  ('eyes/l-eye-height2-decr',.60),('eyes/r-eye-height2-decr',.60),('eyes/l-eye-height1-decr',.20),('eyes/r-eye-height1-decr',.20),('eyes/l-eye-height3-decr',.25),('eyes/r-eye-height3-decr',.25),('eyes/l-eye-bag-incr',.35),('eyes/r-eye-bag-incr',.35),('forehead/forehead-temple-decr',.25),('neck/neck-scale-horiz-incr',.55),('mouth/mouth-laugh-lines-in',.35)]:
    try: cible(n,k)
    except FileNotFoundError: print('absent',n)
sk=json.load(open(MH+'/rigs/default.mhskel'));W=json.load(open(MH+'/rigs/default_weights.mhw'))['weights']
J={k:V[v].mean(0) for k,v in sk['joints'].items()}
hd=lambda b:J[sk['bones'][b]['head']];tl=lambda b:J[sk['bones'][b]['tail']]
def groupe(b):
    s=b[-1] if b[-2:] in('.L','.R') else '';n=b[:-2] if s else b
    if n.startswith(('finger','metacarpal','wrist')): return 'ha'+s
    if n.startswith('lowerarm'): return 'fa'+s
    if n.startswith('upperarm'): return 'ua'+s
    if n.startswith(('clavicle','shoulder')): return 'cl'+s
    if n.startswith('upperleg'): return 'th'+s
    if n.startswith('lowerleg'): return 'sh'+s
    if n.startswith(('foot','toe')): return 'fo'+s
    if n in('root','spine05') or n=='pelvis': return 'hip'
    if n in('spine04','spine03'): return 'spi'
    if n in('spine02','spine01','breast'): return 'che'
    if n.startswith('neck'): return 'nec'
    return 'hea'
N=len(V);P=np.zeros((N,21))
for b,l in W.items():
    if b not in sk['bones']: print('?',b);continue
    g=BN[groupe(b)]
    for i,w in l: P[i,g]+=w
P/=np.maximum(P.sum(1,keepdims=True),1e-9)
# --- pose de repos du jeu ---
L1,L2=.29,.32;AD=np.array([.77,-.638,0])
R={}
for s,k in(('L',1),('R',-1)):
    S=np.array([k*.185,1.45,-.01]);d=AD*[k,1,1];R['S'+s]=S;R['E'+s]=S+d*L1;R['W'+s]=S+d*(L1+L2);R['H'+s]=np.array([k*.095,.92,0]);R['K'+s]=np.array([k*.1,.49,.012]);R['A'+s]=np.array([k*.105,.075,-.008])
def base(d,p):
    y=d/np.linalg.norm(d);z=p-y*(p@y);z/=np.linalg.norm(z);return np.stack([np.cross(y,z),y,z],1)
def seg(a0,a1,b0,b1,pa,pb,lat): # segment a -> b : tourne, étire en long, met à l'échelle en travers
    A=base(a1-a0,pa);B=base(b1-b0,pb);k=np.linalg.norm(b1-b0)/np.linalg.norm(a1-a0);M=B@np.diag([lat,k,lat])@A.T;return M,b0-M@a0
ech=(1.45-.075)/((hd('upperarm01.L')[1]+hd('upperarm01.R')[1])/2-hd('foot.L')[1]);print('échelle',ech,'taille',(V[:13380,1].max()-V[:13380,1].min())*ech)
TR={};z=np.array([0,0,1.]);I=np.eye(3)
piv=(hd('upperleg01.L')+hd('upperleg01.R'))/2
mid=lambda a,b:(hd(a)+hd(b))/2
# tronc : simple mise à l'échelle, recalée en hauteur
def tronc(pa,pb,k=ech): return I*k,np.array(pb)-k*np.array(pa)
sh=mid('upperarm01.L','upperarm01.R')
TR['hip']=tronc(piv,[0,.92,0]);TR['che']=tronc(sh,[0,1.45,-.012]);TR['spi']=tuple((a+b)/2 for a,b in zip(TR['hip'],TR['che']))
hb=hd('head');TR['nec']=TR['che'];TR['hea']=tronc(hb,[0,1.615+.0,-.002],ech*1.0);TR['nec']=tuple((a+b)/2 for a,b in zip(TR['che'],TR['hea']))
for s in 'LR':
    k=1 if s=='L' else -1
    a,e,w=hd('upperarm01.'+s),hd('lowerarm01.'+s),hd('wrist.'+s)
    TR['cl'+s]=tronc(a,R['S'+s])
    TR['ua'+s]=seg(a,e,R['S'+s],R['E'+s],z,z,ech)
    WR=R['E'+s]+(R['W'+s]-R['E'+s])*.80
    # la paume regarde vers le corps : on tourne l'avant-bras pour que l'axe des phalanges soit l'avant (z)
    kn=hd('finger2-1.'+s)-hd('finger5-1.'+s)  # de l'auriculaire vers l'index
    TR['fa'+s]=seg(e,w,R['E'+s],WR,z,z,ech)
    mc=(hd('finger3-1.'+s)+hd('finger4-1.'+s))/2;dv=(R['W'+s]-R['E'+s])/np.linalg.norm(R['W'+s]-R['E'+s])
    TR['ha'+s]=seg(w,mc,WR,WR+dv*np.linalg.norm(mc-w)*ech,kn,z,ech)
    h,kk,an=hd('upperleg01.'+s),hd('lowerleg01.'+s),hd('foot.'+s)
    TR['th'+s]=seg(h,kk,R['H'+s],R['K'+s],z,z,ech);TR['sh'+s]=seg(kk,an,R['K'+s],R['A'+s],z,z,ech)
    TR['fo'+s]=tronc(an,R['A'+s])
# torsion de l'avant-bras : la rotation main/avant-bras est répartie sur lowerarm02
Pm={g:np.zeros(N) for g in TR}
for b,l in W.items():
    g=groupe(b)
    for i,w in l: Pm[g][i]+=w
def fondu(A,B,t): # interpolation de deux transformations autour du même os
    return A[0]*(1-t)+B[0]*t,A[1]*(1-t)+B[1]*t
from numpy.linalg import svd
def rotq(M):
    U,_,Vt=svd(M);return U@Vt
out=np.zeros((N,3));tot=np.zeros(N)
for g,(A,t) in TR.items(): out+=Pm[g][:,None]*(V@A.T+t);tot+=Pm[g]
out/=np.maximum(tot,1e-9)[:,None]
# torsion progressive de l'avant-bras (sinon le poignet se pince)
for s in 'LR':
    e,WR=R['E'+s],R['E'+s]+(R['W'+s]-R['E'+s])*.80;d=(WR-e)/np.linalg.norm(WR-e)
    A,B=TR['fa'+s][0]/ech,TR['ha'+s][0]/ech;Q=rotq(B)@rotq(A).T;ang=np.arctan2(np.dot(d,np.array([Q[2,1]-Q[1,2],Q[0,2]-Q[2,0],Q[1,0]-Q[0,1]]))/2,(np.trace(Q)-1)/2);print('torsion',s,np.degrees(ang))
    A,t=TR['fa'+s];loc=V@A.T+t;u=np.clip((loc-e)@d/np.linalg.norm(WR-e),0,1);th=ang*(u**1.4);c,si=np.cos(th),np.sin(th);r=loc-e;K=np.cross(np.broadcast_to(d,r.shape),r);rr=e+r*c[:,None]+K*si[:,None]+np.outer(r@d,d)*(1-c)[:,None]
    out+=(Pm['fa'+s]/np.maximum(tot,1e-9))[:,None]*(rr-loc)
# --- doigts refermés autour de la poignée (axe z passant par W) ---
def rot(ax,a):
    ax=ax/np.linalg.norm(ax);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def app(s,p): A,t=TR['ha'+s];return A@p+t
Wd={}
for b,l in W.items():
    if b.startswith(('finger','metacarpal','wrist')):
        w=np.zeros(N)
        for i,x in l:w[i]+=x
        Wd[b]=w
pli={2:(1.12,1.45,.75),3:(1.20,1.50,.80),4:(1.26,1.52,.82),5:(1.30,1.50,.85)}
for s in 'LR':
    k=1 if s=='L' else -1;C={}
    ha=sum(Wd[b] for b in Wd if b.endswith(s));hb_=np.array([V@TR['ha'+s][0].T+TR['ha'+s][1]])[0]
    acc=np.zeros((N,3));
    for f in range(1,6):
        M,t=np.eye(3),np.zeros(3)
        for q in range(1,4):
            b=f'finger{f}-{q}.{s}';p=M@app(s,hd(b))+t;tip=M@app(s,tl(b))+t;d=(tip-p)/np.linalg.norm(tip-p)
            if f>1: ax=np.array([0,0,1.])*-k;a=pli[f][q-1]
            else:
                ax=np.array([.77*k,-.638,0]);a=k*(.62,.55,.45)[q-1]
                if q==1: ax=ax+np.array([-.638*k,-.77,0])*.35
            Q=rot(ax,a);t=p-Q@(p-t);M=Q@M
            acc+=Wd[b][:,None]*(hb_@M.T+t)
    for b in Wd:
        if b.endswith(s) and not b.startswith('finger'): acc+=Wd[b][:,None]*hb_
    out+=(acc-ha[:,None]*hb_)/np.maximum(tot,1e-9)[:,None]
print('main/poignée L :',(lambda q:(q.min(0),q.max(0)))(out[:13380][Pm['haL'][:13380]>.5]-R['WL']))
body=[i for i,g in enumerate(GR) if g=='body'];FQ=np.array([F[i] for i in body]);FU=np.array([FT[i] for i in body])
eye={s:out[sk['joints'][f'eye.{s}____head']].mean(0) for s in 'LR'}
print('yeux',eye,'crâne',out[:13380,1].max())
g_=lambda n:np.array(sorted({i for f,g in zip(F,GR) if g==n for i in f}))
EL,ER=out[g_('helper-l-eye')],out[g_('helper-r-eye')];print('oeil',EL.min(0),EL.max(0),EL.mean(0),P[g_('helper-l-eye')].sum(1).min())
np.savez('tmp/corps.npz',EL=EL,ER=ER,Wd=np.array([[Wd[f'finger{f}-{q}.{s}'][:13380] for q in(1,2,3)] for s in 'LR' for f in(1,2,3,4,5)]),V=out[:13380],F=FQ,UV=T,FU=FU,P=P[:13380],V0=V[:13380]*ech,eL=eye['L'],eR=eye['R'])
