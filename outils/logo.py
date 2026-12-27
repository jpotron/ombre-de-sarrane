"""Icônes du jeu à partir des deux photos de icone() (outils/planche.js) : python3 outils/logo.py heros.png fond.png [catalogue/icones/sarrane.webp]
Détache le héros, adoucit et réchauffe le fond, puis écrit icones/ et l'image de l'appli Android."""
import sys,os,numpy as np,cv2
from PIL import Image,ImageEnhance
def compose(A,B,cx=.5,cy=.36,ton=(1.,.62,.36),fond=(.10,.13,.17),lum=.86,sat=1.):
    n=A.shape[0];z=np.zeros(A.shape[:2],bool);z[:int(n*.30),:int(n*.30)]=z[int(n*.42):int(n*.58),:int(n*.10)]=True;c=[np.polyfit(B[z][:,i],A[z][:,i],1) for i in range(3)];Bc=np.stack([B[...,i]*c[i][0]+c[i][1] for i in range(3)],-1);d=np.abs(cv2.GaussianBlur(A,(0,0),1.)-cv2.GaussianBlur(Bc,(0,0),1.)).max(2) # même exposition pour les deux photos, réglée sur les bords
    m=(d>.045).astype(np.uint8);m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8));k,l,s,_=cv2.connectedComponentsWithStats(m);i=1+np.argmax(s[1:,4]);m=(l==i).astype(np.uint8)
    ff=np.zeros((n+2,n+2),np.uint8);inv=m.copy();cv2.floodFill(inv,ff,(2,2),1);t=(inv==0);k,l,s,_=cv2.connectedComponentsWithStats(t.astype(np.uint8)) # petits trous seulement
    for j in range(1,k):
        if s[j,4]<900: m[l==j]=1
    M=cv2.GaussianBlur(cv2.erode(m,np.ones((3,3),np.uint8)).astype(np.float32),(0,0),1.1)[...,None]
    y,x=np.mgrid[0:n,0:n]/n;r=np.hypot(x-cx,(y-cy));F=cv2.GaussianBlur(B,(0,0),n*.006);g=np.exp(-(r/.30)**2)[...,None];lu=F.mean(2,keepdims=True);F=F*(.55+.0*g)*(1-.55*np.clip((r-.30)/.45,0,1)**1.2)[...,None]+np.asarray(ton)*g*.62*(.55+.45*lu)+np.asarray(fond)*.35
    gr=A.mean(2,keepdims=True);H=np.clip(gr+(A-gr)*sat,0,1)**lum;H=H*H*(3-2*H)*.55+H*.45
    bord=np.clip(cv2.GaussianBlur(m.astype(np.float32),(0,0),n*.012)[...,None],0,1);H=H*1.12+np.asarray(ton)*(1-bord)*.55*g # liseré de lumière venu du fond
    R=H*M+F*(1-M);R=R*(1-.35*np.clip((np.hypot(x-.5,y-.5)-.42)/.3,0,1))[...,None];I=Image.fromarray((np.clip(R,0,1)*255).astype(np.uint8));return ImageEnhance.Color(I).enhance(1.08)
A,B=[np.asarray(Image.open(f).convert('RGB')).astype(np.float32)/255 for f in sys.argv[1:3]];D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
I=compose(A,B,cx=.505,cy=.33,ton=(1.,.64,.38),fond=(.05,.09,.13),lum=.78,sat=.86);k=I.width/600;C=I.crop([int(v*k) for v in(100,112,520,532)])
for i,n,f in((C,512,'icones/icone-512.png'),(C,192,'icones/icone-192.png'),(I,512,'icones/icone-masque-512.png'),(I,432,'android/res/drawable-nodpi/scene.png')): i.resize((n,n),Image.LANCZOS).save(os.path.join(D,f))
if len(sys.argv)>3: C.resize((384,384),Image.LANCZOS).save(sys.argv[3],quality=88,method=6)
