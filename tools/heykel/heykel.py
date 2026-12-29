#!/usr/bin/env python3
"""v198 — oyunun kendi futbolcu heykeli.
Hazır model paketi kullanılmaz: gövde, baş, saç ve krampon burada uzaklık fonksiyonlarıyla (SDF) yontulur, yüzeye çevrilir, sadeleştirilir ve kemik ağırlıkları yazılır.
Kullanım: pip install numpy scikit-image fast-simplification ; python3 tools/heykel/heykel.py → src/engine3d/data/ado_heykel.js
Eksenler: x sağ, y yukarı, z ileri (metre). Kemikler AdoAfis (src/engine3d/afis.js) ile aynı sırada olmalı."""
import numpy as np, base64, json, os, sys
from skimage.measure import marching_cubes
import fast_simplification as fs
V=lambda *a:np.array(a,float)
KEM=['kalca','gogus','bas','ustkol0','onkol0','ustkol1','onkol1','uyluk0','baldir0','ayak0','uyluk1','baldir1','ayak1']
K={k:i for i,k in enumerate(KEM)}
# bölge numaraları (gölgelendirici aynı numaraları kullanır)
TEN,FORMA,SORT,CORAP,KRAMP,SAC,SAKAL,TABAN,ELDIV=range(9)
def ln(a):return np.sqrt((a*a).sum(-1))
def sm(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def smx(a,b,k):return -sm(-a,-b,k)
def ell(p,c,r,rot=None):
    q=p-c
    if rot is not None:q=q@rot
    k0=ln(q/r);k1=ln(q/(r*r));return k0*(k0-1)/np.maximum(k1,1e-9)
def rx(a):c,s=np.cos(a),np.sin(a);return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def ry(a):c,s=np.cos(a),np.sin(a);return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def rz(a):c,s=np.cos(a),np.sin(a);return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def cone(p,a,b,r1,r2,sq=None):
    """iki yarıçaplı kapsül; sq=(x,z) enine basıklık"""
    if sq is not None:
        s=V(sq[0],1,sq[1]);m=(a+b)/2;p=(p-m)/s+m
    ba=b-a;t=np.clip(((p-a)@ba)/(ba@ba),0,1);return ln(p-a-t[...,None]*ba)-(r1+(r2-r1)*t)
def box(p,c,b,r):q=np.abs(p-c)-b+r;return ln(np.maximum(q,0))+np.minimum(q.max(-1),0)-r
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
OM=[V(-.205,1.405,-.012),V(.205,1.405,-.012)];DR=[V(-.335,1.155,-.02),V(.335,1.155,-.02)];BL=[V(-.435,.925,.03),V(.435,.925,.03)]
KL=[V(-.098,.915,0),V(.098,.915,0)];DZ=[V(-.112,.505,.018),V(.112,.505,.018)];BK=[V(-.118,.092,-.018),V(.118,.092,-.018)]
EKLEM=[V(0,.95,0),V(0,1.09,0),V(0,1.475,-.005),OM[0],DR[0],OM[1],DR[1],KL[0],DZ[0],BK[0],KL[1],DZ[1],BK[1]]
# ---------------------------------------------------------------- parçalar (sağ taraf x>0 yontulur, sol aynalanır)
def govde(p):
    q=p.copy();q[...,0]=np.abs(q[...,0])
    d=ell(p,V(0,1.285,.004),V(.186,.175,.122))                              # göğüs kafesi
    d=sm(d,ell(q,V(.082,1.33,.078),V(.098,.078,.052)),.05)                   # göğüs kası
    d=sm(d,ell(q,V(.095,1.31,-.07),V(.105,.12,.055)),.06)                    # sırt
    d=sm(d,cone(p,V(0,1.16,0),V(0,.985,0),.135,.142,(1.0,.80)),.09)          # bel
    d=sm(d,cone(q,V(.05,1.425,-.02),V(.185,1.408,-.014),.062,.074),.07)      # omuz
    kol=cone(q,V(.2,1.402,-.013),V(.292,1.235,-.017),.076,.083)              # kısa kol: ağzı açılır
    kol=np.maximum(kol,((q-V(.292,1.235,-.017))@V(.48,-.877,0)))             # düz kesim
    d=sm(d,kol,.045)
    d=np.maximum(d,.962-p[...,1])
    # kumaş: belde ve koltuk altında kıvrımlar
    kv=np.sin(p[...,1]*62+q[...,0]*30+np.sin(p[...,0]*21)*1.3)*ss(1.24,1.02,p[...,1])*.0042
    kv+=np.sin((p[...,1]*1.1-q[...,0])*58)*ss(.10,.17,q[...,0])*ss(1.38,1.28,p[...,1])*.0032
    d=d+kv
    d=np.maximum(d,-ell(p,V(0,1.492,.022),V(.078,.052,.078)))                 # yaka oyuğu
    return d*.8
def sort(p):
    q=p.copy();q[...,0]=np.abs(q[...,0])
    d=ell(p,V(0,.945,-.004),V(.158,.085,.122))
    d=sm(d,ell(q,V(.075,.915,-.068),V(.082,.085,.066)),.05)
    b=cone(q,V(.09,.90,0),V(.128,.655,.006),.098,.112,(1.,1.04))
    b=np.maximum(b,.678-p[...,1]+.10*(q[...,0]-.12))
    d=sm(d,b,.03)
    d+=np.sin(q[...,0]*75+p[...,2]*24)*ss(.84,.70,p[...,1])*.0045
    d=np.maximum(d,p[...,1]-1.0)
    return d*.8
def bacak(p):                                                                # uyluk + diz + baldır üstü (ten)
    d=cone(p,V(.095,.84,.004),V(.111,.53,.016),.084,.056)
    d=sm(d,ell(p,V(.128,.70,.034),V(.046,.12,.044)),.05)                     # dış uyluk
    d=sm(d,ell(p,V(.082,.61,.036),V(.034,.055,.032)),.035)
    d=sm(d,ell(p,V(.112,.505,.045),V(.040,.044,.030)),.028)                  # diz kapağı
    d=sm(d,cone(p,V(.112,.50,.012),V(.116,.40,.0),.050,.052),.04)
    return np.maximum(d,p[...,1]-.86)
def corap(p):
    d=cone(p,V(.113,.44,.004),V(.118,.10,-.016),.055,.041)
    d=sm(d,ell(p,V(.116,.335,-.034),V(.053,.105,.046)),.05)                  # baldır kası
    d=sm(d,ell(p,V(.116,.30,.030),V(.032,.115,.022)),.035)                   # tekmelik
    ust=np.maximum(cone(p,V(.1125,.462,.008),V(.1135,.432,.006),.0615,.0605),np.abs(p[...,1]-.447)-.021)   # katlanmış konç
    d=np.minimum(d,ust)
    return np.maximum(d,p[...,1]-.468)
def krampon(p):
    # burun hafif dışa; iri ve okunaklı
    c=V(.118,0,0);q=(p-c)@ry(-.10)
    d=cone(q,V(0,.052,-.045),V(0,.043,.128),.050,.040,(1.0,1.0))
    d=sm(d,ell(q,V(.004,.044,.115),V(.049,.038,.078)),.03)
    d=sm(d,cone(q,V(0,.105,-.022),V(0,.06,-.018),.049,.052),.03)             # bilek
    d=sm(d,ell(q,V(0,.082,.045),V(.034,.032,.065)),.03)                      # dil
    d=np.maximum(d,.018-q[...,1])
    d=np.maximum(d,q[...,1]-.128)
    return d
def taban(p):
    c=V(.118,0,0);q=(p-c)@ry(-.10)
    s=np.maximum(np.maximum(sm(ell(q,V(.004,.02,.105),V(.054,.05,.094)),ell(q,V(0,.02,-.045),V(.049,.05,.062)),.05),.010-q[...,1]),q[...,1]-.026)
    for x,z in((-.028,.15),(.03,.145),(-.034,.09),(.036,.085),(-.026,-.045),(.026,-.045),(-.024,-.08),(.024,-.08)):
        s=np.minimum(s,cone(q,V(x,.016,z),V(x,.004,z),.0105,.0075))
    return s
def kol(p):
    d=cone(p,V(.245,1.32,-.015),DR[1],.052,.041)
    d=sm(d,ell(p,V(.302,1.235,.012),V(.042,.075,.036),rz(-.48)),.04)         # pazu
    d=sm(d,cone(p,DR[1],V(.365,1.085,-.004),.041,.043),.03)
    d=sm(d,cone(p,V(.36,1.09,-.004),BL[1],.043,.027),.035)
    return d
def el(p,eld=False):
    e=.013 if eld else 0
    # avuç + dört parmak yumağı + başparmak
    R=rz(.40);c=V(.452,.885,.040);q=(p-c)@R
    d=box(q,V(0,0,0),V(.021+e*.7,.044+e,.038+e),.018+e*.5)
    for i,z in enumerate((-.027,-.009,.009,.026)):
        u=.034 if i in(1,2) else .026
        d=sm(d,cone(q,V(-.002,-.040,z*(1+e*12)),V(-.016,-.040-u-.018,z*(1.05+e*14)),.0125+e*.75,.0105+e*.75),.010)
    d=sm(d,cone(q,V(-.004,.012,.036+e),V(-.018,-.028,.062+e),.0145+e*.7,.0115+e*.7),.014)
    d=sm(d,cone(p,BL[1],V(.447,.905,.036),.026+e*1.5,.027+e*1.2),.018)
    return d
YUZ=V(0,1.645,.0)
def bas(p):
    q=p.copy();q[...,0]=np.abs(q[...,0])
    d=ell(p,V(0,1.690,-.012),V(.092,.107,.111))                              # kafatası
    d=sm(d,ell(p,V(0,1.622,.024),V(.074,.090,.079)),.045)                    # yüz
    d=sm(d,box(p,V(0,1.571,.050),V(.041,.024,.033),.020),.034)                # çene
    d=sm(d,cone(q,V(.063,1.600,.004),V(.030,1.566,.062),.017,.016),.028)      # çene kemiği
    d=sm(d,ell(q,V(.047,1.640,.066),V(.026,.017,.020)),.020)                  # elmacık
    d=sm(d,cone(q,V(.012,1.692,.098),V(.056,1.690,.074),.013,.012),.018)      # kaş kemeri
    d=smx(d,-ell(q,V(.035,1.668,.108),V(.023,.013,.018)),.014)                # göz çukuru
    d=sm(d,ell(q,V(.034,1.667,.079),V(.0175,.0135,.0135)),.004)               # göz küresi
    d=sm(d,cone(p,V(0,1.683,.098),V(0,1.640,.122),.0105,.0165),.014)          # burun
    d=sm(d,ell(q,V(.013,1.634,.110),V(.0095,.0075,.0095)),.009)
    d=sm(d,cone(q,V(0,1.603,.0985),V(.019,1.601,.089),.0072,.004),.008)       # üst dudak
    d=sm(d,cone(q,V(0,1.592,.0975),V(.015,1.594,.089),.0080,.004),.008)
    k=ell(q,V(.096,1.655,-.012),V(.015,.032,.021),ry(-.35))                   # kulak
    k=smx(k,-ell(q,V(.108,1.657,-.002),V(.010,.020,.012)),.006)
    d=sm(d,k,.008)
    d=sm(d,cone(p,V(0,1.565,-.022),V(0,1.44,-.018),.062,.071),.040)           # boyun
    d=sm(d,cone(q,V(.03,1.50,-.02),V(.12,1.435,-.02),.040,.030),.04)
    return d
_kaf=lambda p,k:ell(p,V(0,1.690,-.012),V(.092,.107,.111))-k
def _hat(p,y0=1.735,yan=1.655,ense=1.585):                                    # saç çizgisi: alın, şakak, ense
    x,y,z=np.abs(p[...,0]),p[...,1],p[...,2]
    h=np.where(z>-.005,yan+(y0-yan)*ss(.02,.088,z)-.018*ss(.05,.09,x)*ss(.0,.06,z),yan+(ense-yan)*ss(-.005,-.07,z))
    return h-y
def sac_kisa(p):
    d=_kaf(p,.012+.012*ss(1.70,1.80,p[...,1]));d+=np.sin(p[...,0]*95+p[...,2]*35)*.0016;return smx(d,_hat(p),.010)
def sac_kazik(p):return smx(_kaf(p,.0045),_hat(p,1.742),.004)
def sac_yan(p):                                                               # yana taranmış perçem
    d=_kaf(p,.010+.010*ss(1.70,1.80,p[...,1]));d=smx(d,_hat(p),.010)
    for i in range(5):
        a=-.055+i*.026;d=sm(d,cone(p,V(a*.9,1.785,.02-i*.004),V(a+.045,1.788-abs(i-2)*.006,.098-i*.007),.030,.017),.016)
    return d
def sac_kivircik(p):
    rng=np.random.RandomState(4);d=smx(_kaf(p,.012),_hat(p,1.74),.012)
    for _ in range(64):
        u=rng.uniform(-.05,1);t=rng.uniform(0,6.283);r=np.sqrt(max(0,1-u*u));c=V(0,1.694,-.014)+V(.099*r*np.cos(t),.114*u,.117*r*np.sin(t))
        if c[2]>.055 and c[1]<1.742:continue
        if c[1]<1.655 and c[2]>-.03:continue
        d=sm(d,ln(p-c)-.0225,.007)
    return d
def sac_afro(p):
    d=ell(p,V(0,1.742,-.022),V(.150,.128,.146));d+=np.sin(p[...,0]*85)*np.sin(p[...,1]*85)*np.sin(p[...,2]*85)*.007
    return smx(d,_hat(p,1.745,1.66,1.60),.02)
def sac_uzun(p):
    q=p.copy();q[...,0]=np.abs(q[...,0]);d=smx(_kaf(p,.018),_hat(p,1.752,1.63,1.55),.012)
    for x0,z0,x1,y1,z1 in((.088,.02,.098,1.515,.006),(.090,-.03,.094,1.475,-.045),(.060,-.09,.066,1.455,-.092),(.02,-.112,.022,1.45,-.108)):
        d=sm(d,cone(q,V(x0,1.70,z0),V(x1,y1,z1),.030,.017),.018)
    return d
def sac_orgu(p):                                                              # arkaya örgüler
    q=p.copy();q[...,0]=np.abs(q[...,0]);d=smx(_kaf(p,.005),_hat(p,1.748),.006)
    for x in(0,.026,.052,.076):
        pts=[V(x*.75,1.772-x*.35,.075-x*.2),V(x,1.806-x*.45,.0),V(x*1.02,1.755-x*.4,-.095+x*.35),V(x*1.0,1.62,-.128+x*.45),V(x*.9,1.50,-.115+x*.3)]
        for a,b in zip(pts,pts[1:]):d=sm(d,cone(q,a,b,.0125,.0125),.006)
    return d+np.sin(p[...,1]*190)*.0014
def sac_topuz(p):
    d=smx(_kaf(p,.009),_hat(p,1.745),.008);return sm(d,ell(p,V(0,1.79,-.085),V(.040,.036,.040)),.02)
def sac_mohawk(p):
    d=smx(_kaf(p,.0035),_hat(p,1.74),.004)
    for i in range(7):
        a=1.05-i*.38;c=V(0,1.69+.108*np.sin(a+.35),-.012+.112*np.cos(a+.35));n=V(0,np.sin(a+.35),np.cos(a+.35));d=sm(d,cone(p,c,c+n*.030,.021,.013),.012)
    return d
def sac_fon(p):                                                               # yanları kısa, üstü dik
    d=smx(_kaf(p,.004),_hat(p,1.742),.004);u=box(p,V(0,1.782,-.004),V(.070,.036,.088),.026)
    return sm(d,u+np.sin(p[...,0]*120)*.0014,.014)
def _sakal(p,k):
    d=bas(p)-k;y,z,x=p[...,1],p[...,2],np.abs(p[...,0]);h=1.612-.0*z+.05*ss(.045,.082,x)
    d=smx(d,y-h,.006);d=smx(d,-(z+.004),.004);return smx(d,1.538-y,.006)
def sak_tam(p):
    q=p.copy();q[...,0]=np.abs(q[...,0]);d=_sakal(p,.0095);b=cone(q,V(0,1.6115,.1065),V(.024,1.602,.092),.0078,.0055);d=np.minimum(d,b)
    return smx(d,-ell(p,V(0,1.5975,.100),V(.021,.0085,.03)),.002)
def sak_kirli(p):return smx(_sakal(p,.0028),-ell(p,V(0,1.598,.100),V(.024,.011,.03)),.002)
def sak_keci(p):
    q=p.copy();q[...,0]=np.abs(q[...,0]);return np.minimum(ell(p,V(0,1.562,.080),V(.022,.026,.020)),cone(q,V(0,1.6115,.1065),V(.022,1.602,.092),.0070,.005))
def sak_biyik(p):
    q=p.copy();q[...,0]=np.abs(q[...,0]);return cone(q,V(0,1.6125,.1075),V(.029,1.600,.089),.0095,.0065)
# ---------------------------------------------------------------- yüzey, sadeleştirme, normal
def yuzey(f,lo,hi,h,hedef,ayna=False):
    lo,hi=V(*lo),V(*hi);n=np.ceil((hi-lo)/h).astype(int)+1;ax=[lo[i]+np.arange(n[i])*h for i in range(3)]
    P=np.stack(np.meshgrid(*ax,indexing='ij'),-1);D=f(P);v,t,_,_=marching_cubes(D,0,spacing=(h,)*3);v=v+lo
    if len(t)>hedef:v,t=fs.simplify(v.astype(np.float32),t.astype(np.int32),target_count=hedef,agg=8)
    v=v.astype(float);e=.0016;N=np.stack([f(v+V(*(e if j==i else 0 for j in range(3))))-f(v-V(*(e if j==i else 0 for j in range(3)))) for i in range(3)],-1);N/=np.maximum(ln(N),1e-9)[:,None]
    fn=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]);
    if (fn*N[t].mean(1)).sum()<0:t=t[:,::-1]
    return v,N,t
PAR=[]
def ekle(ad,vnt,bolge,agr,ayna=False):
    v,N,t=vnt
    def bir(v,N,t,s):
        b=np.zeros((len(v),2),int);w=np.ones(len(v));a=agr(v*V(s,1,1) if s<0 else v,1 if s>0 else 0);b[:,0],b[:,1],w[:]=a
        return v,N,t,b,w
    L=[bir(v,N,t,1)]
    if ayna:L.append(bir(v*V(-1,1,1),N*V(-1,1,1),t[:,::-1],-1))
    PAR.append((ad,bolge,L))
# ağırlıklar: (kemik1, kemik2, kemik1 payı)
A=lambda v,x:np.full(len(v),x)
def w_forma(v,s):
    ks=(v[:,0]>0);x=np.abs(v[:,0]);uk=np.where(ks,K['ustkol1'],K['ustkol0']);u=ss(.165,.245,x+(1.40-v[:,1])*.12)*ss(1.12,1.2,v[:,1]);g=ss(.985,1.17,v[:,1])
    yan=u>.001;return np.where(yan,uk,K['gogus']),np.where(yan,K['gogus'],K['kalca']),np.where(yan,u,g)
def w_sort(v,s):
    ks=v[:,0]>0;u=ss(.955,.80,v[:,1])*ss(.0,.055,np.abs(v[:,0]));return np.where(ks,K['uyluk1'],K['uyluk0']),A(v,K['kalca']),u*.94
def w_bacak(v,s):return A(v,K['uyluk%d'%s]),A(v,K['baldir%d'%s]),ss(.455,.56,v[:,1])
def w_corap(v,s):return A(v,K['baldir%d'%s]),A(v,K['ayak%d'%s]),ss(.07,.15,v[:,1])
def w_ayak(v,s):return A(v,K['ayak%d'%s]),A(v,K['baldir%d'%s]),1-ss(.09,.15,v[:,1])*.6
def w_kol(v,s):
    d=(np.abs(v)-DR[1])@V(.40,-.915,0);return A(v,K['onkol%d'%s]),A(v,K['ustkol%d'%s]),ss(-.035,.045,d)
def w_el(v,s):return A(v,K['onkol%d'%s]),A(v,K['onkol%d'%s]),A(v,1.)
def w_bas(v,s):return A(v,K['bas']),A(v,K['gogus']),ss(1.455,1.545,v[:,1])
def w_sac(v,s):return A(v,K['bas']),A(v,K['bas']),A(v,1.)
def uzak(L,ad):
    """uzaktaki figür ve gölge için ~%30 üçgen; ağırlıklar en yakın noktadan"""
    O=[]
    for v,N,t,b,w in L:
        h=max(40,int(len(t)*(.34 if ad in('forma','sort','bas') else .28)));v2,t2=fs.simplify(v.astype(np.float32),t.astype(np.int32),target_count=h,agg=7)
        j=((v2[:,None]-v[None])**2).sum(-1).argmin(1);O.append((v2.astype(float),N[j],t2,b[j],w[j]))
    return O
if __name__=='__main__':
    c=float(os.environ.get('KAT','1'));H=lambda n:int(n*c)
    ekle('forma',yuzey(govde,(-.36,.94,-.17),(.36,1.52,.18),.0065,H(1300)),FORMA,w_forma)
    ekle('sort',yuzey(sort,(-.26,.64,-.17),(.26,1.02,.17),.0065,H(620)),SORT,w_sort)
    ekle('bacak',yuzey(bacak,(-.03,.36,-.14),(.23,.88,.14),.006,H(330)),TEN,w_bacak,True)
    ekle('corap',yuzey(corap,(.03,.03,-.12),(.21,.49,.10),.005,H(380)),CORAP,w_corap,True)
    ekle('krampon',yuzey(krampon,(0,-.02,-.17),(.24,.17,.27),.0045,H(420)),KRAMP,w_ayak,True)
    ekle('taban',yuzey(taban,(0,-.02,-.17),(.24,.06,.27),.0036,H(260)),TABAN,w_ayak,True)
    ekle('kol',yuzey(kol,(.16,.86,-.1),(.50,1.42,.09),.005,H(300)),TEN,w_kol,True)
    ekle('el',yuzey(el,(.36,.76,-.06),(.54,.98,.14),.0035,H(330)),TEN,w_el,True)
    ekle('eldiven',yuzey(lambda p:el(p,True),(.34,.73,-.08),(.56,1.0,.17),.004,H(300)),ELDIV,w_el,True)
    ekle('bas',yuzey(bas,(-.17,1.40,-.15),(.17,1.82,.16),.0038,H(1500)),TEN,w_bas)
    B=((-.21,1.42,-.21),(.21,1.90,.15))
    for ad,f,n in(('kisa',sac_kisa,380),('kazik',sac_kazik,260),('yan',sac_yan,460),('kivircik',sac_kivircik,820),('afro',sac_afro,620),('uzun',sac_uzun,620),('orgu',sac_orgu,900),('topuz',sac_topuz,420),('mohawk',sac_mohawk,520),('fon',sac_fon,420)):
        ekle('sac_'+ad,yuzey(f,*B,.0055,H(n)),SAC,w_sac)
    B=((-.10,1.52,-.02),(.10,1.68,.14))
    for ad,f,n in(('tam',sak_tam,420),('kirli',sak_kirli,320),('keci',sak_keci,200),('biyik',sak_biyik,120)):ekle('sak_'+ad,yuzey(f,*B,.003,H(n)),SAKAL,w_sac)
    SIRA=['eldiven','forma','sort','bacak','corap','krampon','taban','kol','el','bas'];PAR.sort(key=lambda q:SIRA.index(q[0]) if q[0] in SIRA else 99)
    P,N,BW,I,par=[],[],[],[],{};vo=0;io=0
    for ad,bol,L in PAR+[('u_'+a,b,uzak(l,a)) for a,b,l in PAR if not a.startswith('sak_')]:
        i0=io
        for v,n,t,b,w in L:
            P.append(v);N.append(np.concatenate([np.round(n*127),np.full((len(v),1),bol)],1));BW.append(np.stack([b[:,0],b[:,1],np.round(w*255),0*w],1));I.append(t+vo);vo+=len(v);io+=t.size
        par[ad]=[i0,io-i0]
    P=np.round(np.concatenate(P)*10000).astype('<i2');N=np.concatenate(N).astype('i1');BW=np.concatenate(BW).astype('u1');I=np.concatenate(I).astype('<u2')
    b=lambda a:base64.b64encode(a.tobytes()).decode()
    o={'n':vo,'par':par,'kem':KEM,'ek':[[round(float(x),4) for x in e] for e in EKLEM],'p':b(P),'m':b(N),'w':b(BW),'i':b(I)}
    yol=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../src/engine3d/data/ado_heykel.js')
    s='var ADO_HEYKEL='+json.dumps(o,separators=(',',':'))+';\n';open(yol,'w').write(s)
    print('nokta',vo,'üçgen',io//3,'bayt',len(s),{k:v[1]//3 for k,v in par.items()})
