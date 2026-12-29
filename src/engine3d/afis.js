/* ================= v198: AdoAfis — futbolcu anlarının kendi 3B sahnesi =================
   Hazır model, doku ya da kütüphane yok. Figürler tools/heykel/heykel.py ile yontulur (ADO_HEYKEL); saha, tribün, gökyüzü ve top gölgelendiricide çizilir.
   Görünüm: eski futbol afişi / serigrafi baskı. Üç ton boya, mürekkep çizgi, gölge sınırında noktalama, kâğıt dokusu.
   Koordinat: oyun (x sağa, y kaleden uzağa, z yukarı) → sahne (X=x, Y=z, Z=y). İzdüşüm 169 toCam/proj ile birebir aynıdır; üstteki 2B tuval (nişan, ad, parçacık) yerine oturur.
   Çağıran: 233_v198 (mgDraw). Fizik okunur, hiç değiştirilmez. */
window.AdoAfis=(function(){
'use strict';
const PI=Math.PI,cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);};
let gl=null,cv=null,H=null,prg={},vao={},buf={},tex={},uni=null,olu=false,neden='';
/* ---------------------------------------------------------------- gölgelendiriciler */
const ORT=`#version 300 es
precision highp float;precision highp int;
uniform highp sampler2D uGr;uniform vec4 uEk;/* genişlik, yükseklik (px), dpr, süre */
uniform vec3 uKagit,uMurek,uGolge;
vec3 kagit(vec3 c){float n=texelFetch(uGr,ivec2(mod(gl_FragCoord.xy,256.)),0).r;return c*(.93+.12*n);}
float nokta(float s){vec2 p=gl_FragCoord.xy/uEk.z;p=mat2(.927,.375,-.375,.927)*p/s;p=fract(p)-.5;return length(p)*1.41;}
float gur(vec2 p){return texture(uGr,p/256.).r;}
`;
const FIG_V=`#version 300 es
precision highp float;
layout(location=0) in vec3 aP;layout(location=1) in vec4 aM;layout(location=2) in vec4 aW;
uniform vec4 uB[39];uniform mat4 uVP;uniform vec4 uKok;/* konum, ölçek */uniform vec4 uOl;/* mod (0 boya, 1 çizgi, 2 gölge), çizgi kalınlığı, gövde kalınlığı, dalga */uniform vec3 uGun;uniform vec3 uKum;uniform vec4 uDz;/* derinlik düzlemi */
out vec3 vP;out vec3 vN;out vec3 vW;flat out float vB;
vec3 kem(int b,vec3 p){return vec3(dot(uB[b*3].xyz,p)+uB[b*3].w,dot(uB[b*3+1].xyz,p)+uB[b*3+1].w,dot(uB[b*3+2].xyz,p)+uB[b*3+2].w);}
vec3 don(int b,vec3 p){return vec3(dot(uB[b*3].xyz,p),dot(uB[b*3+1].xyz,p),dot(uB[b*3+2].xyz,p));}
void main(){vec3 p=aP*1e-4,n=normalize(aM.xyz);float r=aM.w;vP=p;vB=r;
  float etek=r==1.?smoothstep(1.2,.97,p.y):r==2.?smoothstep(.84,.68,p.y):0.;
  if(r<4.)p+=n*(uOl.z-1.)*.09;
  if(etek>0.)p+=vec3(n.x,0.,n.z)*etek*(r==1.?.014:.010);
  int a=int(aW.x+.5),b=int(aW.y+.5);float w=aW.z/255.;vec3 q=kem(a,p)*w+kem(b,p)*(1.-w);vec3 m=normalize(don(a,n)*w+don(b,n)*(1.-w));
  if(etek>0.)q+=(uKum+m*sin(uOl.w+p.y*17.+p.x*23.)*.012*length(uKum)*8.)*etek;
  if(r==5.)q+=uKum*smoothstep(1.62,1.45,p.y)*1.1;
  q=uKok.xyz+q*uKok.w;vW=q;vN=m;
  if(uOl.x==1.){float d=dot(uDz,vec4(q,1.));q+=m*uOl.y*max(d,1.);}
  if(uOl.x==2.){q-=uGun*(max(q.y,0.)/uGun.y);q.y=.012;}
  gl_Position=uVP*vec4(q,1.);}`;
const FIG_F=ORT+`in vec3 vP;in vec3 vN;in vec3 vW;flat in float vB;out vec4 o;
uniform vec4 uOl;uniform vec3 uGun,uGoz,uKenar;uniform vec3 uR[14];uniform vec4 uD;/* forma deseni, no basamak 1, 2, basamak sayısı */uniform vec4 uD2;/* krampon deseni, uzun kol, yakınlık (px), kirli sakal */
uniform sampler2D uNo;
/* uR: 0 ten 1 forma 2 şort 3 çorap 4 krampon 5 saç 6 sakal 7 taban 8 eldiven 9 forma ikinci renk 10 no rengi 11 krampon ikinci 12 krampon bilek 13 bağcık */
float bas(float a,float b){return texture(uNo,vec2((a+clamp(b,0.02,.98))/10.,0.)).r;}
void main(){
  if(uOl.x==2.){o=vec4(uGolge,1.);return;}
  int r=int(vB+.5);vec3 c=uR[r];vec3 N=normalize(vN);float parlak=0.;float ax=abs(vP.x);
  if(r==1){int p=int(uD.x+.5);bool g=ax<.192+max(0.,1.30-vP.y)*.6;
    if(p==1&&g&&vP.x<0.)c=uR[9];if(p==2&&g&&fract(vP.x/.105+.25)<.5)c=uR[9];
    if(p==3&&g&&abs(vP.y-1.24-vP.x*1.25)<.062)c=uR[9];if(p==4&&g&&vP.y<1.29&&vP.y>1.17)c=uR[9];
    float u=dot(vec2(ax-.2,vP.y-1.402),vec2(.48,-.877));if(!g&&u>.150)c=uR[9];/* kol ağzı */
    if(vP.y>1.455&&ax<.115)c=uR[9];
    if(uD.w>0.&&vP.z<-.02&&g){float n=uD.w,h=.205,w=.112;vec2 q=vec2(-vP.x/w+n*.5,(1.385-vP.y)/h);if(q.x>0.&&q.x<n&&q.y>0.&&q.y<1.){float i=floor(q.x),dg=i<.5?uD.y:uD.z;float t=texture(uNo,vec2((dg+.06+fract(q.x)*.88)/10.,q.y)).r;c=mix(c,uR[10],smoothstep(.45,.55,t));}}
    if(vP.z>.05&&length(vec2(vP.x-.075,vP.y-1.35))<.021)c=uR[10];}
  else if(r==2){if(ax>.0&&vP.y<1.&&abs(vP.z)<.018&&ax>.14)c=uR[9];}
  else if(r==3){if(vP.y>.426)c=uR[9];else if(vP.y>.385&&vP.y<.402)c=uR[9];}
  else if(r==4){int p=int(uD2.x+.5);float f=(vP.z-.02)+vP.y*1.2;if(p>0){if(p==6||p==8){if(vP.z>.06)c=uR[11];}else if(p==10||p==5||p==7||p==9||p==11){if(fract((vP.z*1.1+vP.y*1.7+ax*.6)*13.)<.42&&vP.y<.09)c=uR[11];}else if(abs(f-.10)<.022)c=uR[11];}
    if(vP.y>.1)c=uR[12];else if(vP.z>.01&&vP.z<.09&&vP.y>.07&&abs(ax-.118)<.026&&fract(vP.z*52.)<.42)c=uR[13];parlak=.35;}
  else if(r==8){if(vP.z>.05+.0*ax)c=uR[9];}
  else if(r==0){
    if(vP.y<1.3&&ax>.2&&uD2.y>.5&&!(vP.y<.97))c=uR[1];
    if(vP.y>1.5){float x=ax,y=vP.y;
      if(uD2.z>26.&&vP.z>.05){
        float e=length((vec2(x-.0345,y-1.6665))/vec2(.0165,.0085));if(e<1.)c=vec3(.97,.94,.88);if(length(vec2(x-.0335,y-1.6665))<.0072)c=uMurek;if(abs(y-1.6665-.0082)<.0026&&abs(x-.035)<.0185)c=uMurek;
        float k=1.6885+ (x-.012)*.10-max(0.,x-.042)*.45;if(abs(y-k)<.0042&&x>.013&&x<.060)c=mix(uR[5],uMurek,.35);
        if(vP.z>.075&&abs(y-1.5985-x*x*3.)<.0024&&x<.025)c=mix(c,uMurek,.75);}
      if(uD2.w>.5&&vP.z>-.01&&y<1.612+.05*smoothstep(.045,.082,x))c=mix(c,uR[6],.35);}
  }
  if(uOl.x==1.){o=vec4(kagit(mix(uMurek,c*uMurek*1.6,.22)),1.);return;}
  float nl=dot(N,uGun);vec3 V=normalize(uGoz-vW);
  if(r==0&&vP.y>1.5)nl+=.10;if(vP.y<1.52&&vP.y>1.44&&ax<.07&&r==0)nl-=.5;/* çene altı */
  float uz=smoothstep(22.,60.,uD2.z),d=nokta(mix(2.2,3.6,uz));float t=nl-.10+(0.5-d)*.34*uz;float aa=fwidth(t)*.7+.004;float ay=smoothstep(-aa,aa,t);
  vec3 go=c*uGolge*mix(1.,.86,step(nl,-.55));go=mix(go,uGolge*.55,.10);
  vec3 is=c*vec3(1.05,1.02,.95);if(nl>.80)is=min(is*1.13+.03,vec3(1.));
  vec3 q=mix(go,is,ay);
  float fr=1.-max(dot(N,V),0.);if(nl<.05&&fr>.60&&N.y>-.35)q=mix(q,uKenar*mix(vec3(1.),c,.45),.75);
  if(parlak>0.||r==5){vec3 h=normalize(V+uGun);float s=pow(max(dot(N,h),0.),r==5?26.:40.);if(s>.45)q=mix(q,vec3(1.,.97,.88),r==5?.28:.7);}
  o=vec4(kagit(q),1.);}`;
/* saha */
const YER_V=`#version 300 es
precision highp float;layout(location=0) in vec3 aP;uniform mat4 uVP;out vec2 v;void main(){v=aP.xz;gl_Position=uVP*vec4(aP,1.);}`;
const YER_F=ORT+`in vec2 v;out vec4 o;uniform vec3 uC1,uC2,uCizgi,uTop,uUfuk,uGoz;uniform vec4 uHv;/* kar, yağmur, yön, 0 */
float kt(vec2 p,vec2 a,vec2 b){vec2 q=p-a,r=b-a;return length(q-r*clamp(dot(q,r)/dot(r,r),0.,1.));}
float dik(vec2 p,vec2 a,vec2 b){vec2 c=(a+b)*.5,h=(b-a)*.5;vec2 q=abs(p-c)-h;return abs(length(max(q,0.))+min(max(q.x,q.y),0.));}
void main(){vec2 p=v;float uz=length(vec3(p.x,0.,p.y)-uGoz);vec2 fw=fwidth(p);float px=max(fw.x,fw.y*.6);
  float n1=gur(p*vec2(9.,26.)),n2=gur(p*vec2(2.3,3.1)+40.),n3=gur(p*vec2(31.,60.));
  float s=mod(floor(p.y/5.5),2.);vec3 c=s<.5?uC1:uC2;
  /* fırça izi: biçme yönüne göre açık/koyu kuru boya */
  float yk=smoothstep(60.,14.,uz);float f=s<.5?n1:1.-n1;c=mix(c,s<.5?uC2:uC1,step(.70,f*.65+n2*.35)*.55*yk);c*=1.-.10*step(.72,n3)*yk;
  /* ot tutamı: küçük mürekkep çentikleri */
  vec2 g=p*vec2(1.6,1.1),k=floor(g),q=fract(g)-.5;float h=fract(sin(dot(k,vec2(12.98,78.23)))*43758.5);if(h>.72&&uz<30.){q+=vec2(h-.86,.5-fract(h*7.))*.6;q.y*=-uHv.z;float a=min(kt(q,vec2(0.),vec2(-.13,.13)),min(kt(q,vec2(0.),vec2(.015,.17)),kt(q,vec2(.03,0.),vec2(.15,.10))));c=mix(c,c*uGolge,smoothstep(.028,.010,a)*.75*smoothstep(30.,20.,uz));}
  /* aşınmış toprak: kale ağzı, penaltı noktası, orta yuvarlak */
  float y=min(p.y,105.-p.y);float asi=max(max(1.-length((vec2(p.x-34.,y-.9))/vec2(5.2,2.6)),(1.-length((vec2(p.x-34.,y-10.4))/vec2(1.9,1.7)))*.8),(1.-length(vec2(p.x-34.,p.y-52.5)/vec2(2.6,2.)))*.7);
  if(asi>0.){float a=asi+(n2-.5)*.7+(n1-.5)*.5;c=mix(c,uTop,smoothstep(.34,.40,a)*.85);}
  /* çizgiler: elle çekilmiş, hafif titrek, yer yer kuru */
  vec2 w=p+(vec2(gur(p*3.+7.),gur(p*3.+90.))-.5)*.09;float yy=min(w.y,105.-w.y);vec2 z=vec2(w.x,yy);
  float d=dik(w,vec2(0.),vec2(68.,105.));d=min(d,abs(w.y-52.5)+max(0.,abs(w.x-34.)-34.));d=min(d,abs(length(w-vec2(34.,52.5))-9.15));
  d=min(d,dik(z,vec2(13.84,-9.),vec2(54.16,16.5))+step(yy,-.12)*9.);d=min(d,dik(z,vec2(24.84,-9.),vec2(43.16,5.5))+step(yy,-.12)*9.);
  if(yy>16.5)d=min(d,abs(length(z-vec2(34.,11.))-9.15));d=min(d,min(length(z-vec2(34.,11.)),length(w-vec2(34.,52.5)))-.10);
  if(w.x>0.&&w.x<68.&&yy>0.)d=min(d,min(abs(length(z)-1.),abs(length(z-vec2(68.,0.))-1.)));
  float kal=max(.072,px*.55),L=smoothstep(kal+px*.6,kal-px*.6,d);L*=mix(1.,smoothstep(.16,.24,n3*.6+n1*.4),smoothstep(36.,14.,uz));
  if(uHv.x>.5){float k2=n2*.55+n1*.3+gur(p*.7)*.35;c=mix(c,vec3(.90,.93,.97),smoothstep(.42,.52,k2)*.88);c=mix(c,uHv.x>1.5?uCizgi:vec3(.86,.36,.16),L);}else c=mix(c,uCizgi,L);
  if(uHv.y>.5){float su=gur(p*1.1+20.)*.6+gur(p*.35)*.5;c=mix(c,uUfuk*.72,smoothstep(.66,.72,su)*.38);}
  /* saha dışı */
  vec2 ds=max(vec2(-p.x,-p.y),p-vec2(68.,105.));float dd=max(ds.x,ds.y);if(dd>0.)c*=mix(.93,.78,smoothstep(2.6,2.7,dd));if(dd>3.2)c=mix(c,uGolge*.45,.7);
  /* uzakta noktalı sis */
  float si=smoothstep(34.,120.,uz)*.75;c=mix(c,uUfuk,step(nokta(3.4),si*1.05)*.55*step(.02,si));
  o=vec4(kagit(c),1.);}`;
/* tribün: eğimli düzlem; sıra ve koltuk hücresinde seyirci */
const TRI_V=`#version 300 es
precision highp float;layout(location=0) in vec3 aP;layout(location=1) in vec3 aT;uniform mat4 uVP;out vec2 v;out float vk;out vec3 vW;void main(){v=aT.xy;vk=aT.z;vW=aP;gl_Position=uVP*vec4(aP,1.);}`;
const TRI_F=ORT+`in vec2 v;in float vk;in vec3 vW;out vec4 o;uniform vec3 uT[6];uniform vec3 uZemin,uUfuk;uniform float uCos;uniform sampler2D uPa;uniform float uPk;
float h1(vec2 k){return fract(sin(dot(k,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  if(vk>.5&&vk<1.5){vec3 c=texture(uPa,vec2(v.x,v.y)).rgb;o=vec4(kagit(c),1.);return;}/* reklam panosu */
  if(vk>1.5&&vk<2.5){o=vec4(kagit(uMurek*1.05),1.);return;}
  if(vk>2.5){float d=length(v-.5);if(d>.5)discard;o=vec4(kagit(mix(vec3(1.,.96,.82),vec3(1.,.8,.42),smoothstep(.2,.45,d))),1.);return;}
  vec3 c=uZemin;vec2 fw=fwidth(v);float px=max(fw.x,fw.y);float t=uEk.w;
  vec3 ort=mix(uZemin,(uT[0]+uT[2])*.5,.42);
  for(int s=1;s>=0;s--){/* arkadaki sıra önce */
    vec2 g=v;g.y+=float(s)*1.0;float sr=floor(g.y);float kay=mod(sr,2.)*.5;float kx=floor(g.x+kay);vec2 q=vec2(fract(g.x+kay)-.5,fract(g.y)+(s==1?-1.:0.));vec2 k=vec2(kx,sr);float h=h1(k),h2=h1(k+7.3);
    if(h<.06)continue;
    float zp=(sin(t*(2.+h*1.5)+h*40.)*.5+.5)*.05+uCos*abs(sin(t*7.+h*6.+kx*.22))*.42;q.y-=zp+(h2-.5)*.10;
    /* tribün grubu: x’e göre bloklar takım renginde */
    float bl=floor((kx+sr*.6)/17.);int i=int(floor(h2*3.));vec3 f=h1(vec2(bl,3.))<.74?uT[i]:uT[3+i];if(h>.86)f=uT[5];
    float om=length(max(abs(q-vec2(0.,.22))-vec2(.20,.26),0.))-.14;float ba=length((q-vec2(0.,.80))/vec2(.17,.21))-1.;
    float kl=9.;if(uCos>.01||h2>.90){float a=uCos>.01?1.:.6;vec2 e=vec2(abs(q.x),q.y);vec2 A=vec2(.27,.45),B=vec2(.36+.1*h,1.05*a+.1);vec2 r=B-A;kl=length(e-A-r*clamp(dot(e-A,r)/dot(r,r),0.,1.))-.065;}
    vec3 tn=h<.4?vec3(.93,.72,.54):h<.75?vec3(.74,.51,.36):vec3(.42,.27,.2);
    float a=px*.8;c=mix(c,uMurek,smoothstep(a,-a,min(om,min(ba*.18,kl))-.05)*smoothstep(.30,.12,px));
    c=mix(c,f*(q.x<-.06?1.:.80),smoothstep(a,-a,om));c=mix(c,tn,smoothstep(a,-a,min(ba*.18,kl)));if(q.y>.86)c=mix(c,h2<.5?uMurek:f,smoothstep(a,-a,ba*.18));}
  c=mix(c,ort,smoothstep(.34,.8,px));
  float de=clamp(v.y/26.,0.,1.);c*=mix(vec3(1.),uGolge,step(nokta(3.6),de*.95)*.75);
  o=vec4(kagit(c),1.);}`;
/* gökyüzü: güneş ışınları */
const GOK_V=`#version 300 es
precision highp float;layout(location=0) in vec3 aP;void main(){gl_Position=vec4(aP.xy,.99999,1.);}`;
const GOK_F=ORT+`out vec4 o;uniform vec3 uS1,uS2,uS3;uniform vec2 uGs;/* güneşin yeri, px (alttan) */
void main(){vec2 p=(gl_FragCoord.xy-uGs)/uEk.z;float a=atan(p.y,p.x),r=length(p);float y=clamp((gl_FragCoord.y-uGs.y)/(uEk.y-uGs.y+1.),0.,1.);
  vec3 c=mix(uS2,uS1,step(nokta(4.),smoothstep(.0,1.,y)*1.2));float is=step(.5,fract(a*14./6.2832+uEk.w*.004));c=mix(c,uS3,is*.55*(1.-y*.6));
  if(r<34.)c=vec3(1.,.95,.80);else if(r<38.)c=uS2;
  o=vec4(kagit(c),1.);}`;
/* yer damgaları: “sen” halkası, pas halkası, nişan, düşüş yeri */
const DAM_V=`#version 300 es
precision highp float;layout(location=0) in vec3 aP;uniform mat4 uVP;uniform vec4 uY;/* x,z,yarıçap,açı */out vec2 v;void main(){v=aP.xz;float c=cos(uY.w),s=sin(uY.w);vec2 q=vec2(v.x*c+v.y*s,-v.x*s+v.y*c)*uY.z;gl_Position=uVP*vec4(uY.x+q.x,.015,uY.y+q.y,1.);}`;
const DAM_F=ORT+`in vec2 v;out vec4 o;uniform vec4 uK;/* tür, doluluk, 0, 0 */uniform vec4 uRn,uRn2;
void main(){float r=length(v),a=atan(v.x,v.y),aa=fwidth(r);float n=gur(vec2(a*20.,r*60.)+30.);vec4 c=vec4(0.);
  if(uK.x<.5){/* sen: fırça halkası + dayanıklılık yayı + yön ucu */
    float k=.055+.03*sin(a*2.+1.3)+(n-.5)*.035;float d=abs(r-.62)-k;c=vec4(uRn.rgb,smoothstep(aa,-aa,d)*step(.18,n));
    float u=(a+3.14159)/6.28318;float e=abs(r-.80)-.022;if(e<aa&&u<uK.y)c=vec4(uRn2.rgb,smoothstep(aa,-aa,e));
    vec2 q=v-vec2(0.,.90);float t=max(abs(q.x)*1.25+q.y*.75,-q.y)-.075;if(t<aa)c=vec4(uRn.rgb,smoothstep(aa,-aa,t));}
  else if(uK.x<1.5){float d=abs(r-.75)-.06;c=vec4(uRn.rgb,uRn.a*smoothstep(aa,-aa,d)*step(.35,fract(a*8./6.28318+uK.y)));}
  else{float d=min(abs(r-.8)-.05,min(max(abs(v.x)-.04,abs(r-.8)-.18),max(abs(v.y)-.04,abs(r-.8)-.18)));c=vec4(uRn.rgb,uRn.a*smoothstep(aa,-aa,d));}
  if(c.a<.01)discard;o=vec4(kagit(c.rgb),c.a);}`;
/* düz renkli nesneler (direk, top izi, bayrak) */
const DUZ_V=`#version 300 es
precision highp float;layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;uniform mat4 uVP;uniform vec4 uOl;uniform vec4 uDz;out vec3 vN;out vec3 vW;void main(){vec3 q=aP;if(uOl.x==1.)q+=aN*uOl.y*max(dot(uDz,vec4(q,1.)),1.);if(uOl.x==2.){q.x-=uOl.z*aP.y;q.z-=uOl.w*aP.y;q.y=.012;}vN=aN;vW=q;gl_Position=uVP*vec4(q,1.);}`;
const DUZ_F=ORT+`in vec3 vN;in vec3 vW;out vec4 o;uniform vec4 uOl;uniform vec3 uGun;uniform vec4 uRn;void main(){if(uOl.x==2.){o=vec4(uGolge,1.);return;}if(uOl.x==1.){o=vec4(kagit(uMurek),1.);return;}if(uOl.x==3.){o=vec4(kagit(uRn.rgb),uRn.a*smoothstep(.05,.4,vN.x)*step(gur(vN.yz*vec2(8.,160.)),.30+vN.x*.7));return;}
  float t=dot(normalize(vN),uGun)-.05+(.5-nokta(3.))*.3;o=vec4(kagit(uRn.rgb*mix(uGolge,vec3(1.),step(0.,t))),uRn.a);}`;
/* ağ */
const AG_V=`#version 300 es
precision highp float;layout(location=0) in vec3 aP;layout(location=1) in vec2 aT;uniform mat4 uVP;out vec2 v;void main(){v=aT;gl_Position=uVP*vec4(aP,1.);}`;
const AG_F=ORT+`in vec2 v;out vec4 o;uniform vec4 uRn;void main(){vec2 w=fwidth(v),q=abs(fract(v)-.5);vec2 l=smoothstep(.5-.045-w*.9,.5-.045+w*.3,q);float a=max(l.x,l.y),u=max(w.x,w.y);a=mix(a,.30,smoothstep(.35,.9,u));if(a<.03)discard;o=vec4(uRn.rgb,uRn.a*a);}`;
/* top: 12 beşgen + 20 altıgen, dikişli */
const TOP_V=`#version 300 es
precision highp float;layout(location=0) in vec3 aP;uniform mat4 uVP;uniform vec4 uKok;uniform mat3 uDn;uniform vec4 uOl;uniform vec3 uGun;out vec3 vL;out vec3 vN;out vec3 vW;void main(){vec3 n=uDn*aP;vL=aP;vN=n;vec3 q=uKok.xyz+n*uKok.w*(uOl.x==1.?uOl.y:1.);if(uOl.x==2.){q-=uGun*(max(q.y,0.)/uGun.y);q.y=.012;}vW=q;gl_Position=uVP*vec4(q,1.);}`;
const TOP_F=ORT+`in vec3 vL;in vec3 vN;in vec3 vW;out vec4 o;uniform vec4 uOl;uniform vec3 uGun;uniform vec3 uBs[12];
void main(){if(uOl.x==2.){o=vec4(uGolge,1.);return;}if(uOl.x==1.){o=vec4(kagit(uMurek),1.);return;}
  vec3 p=normalize(vL);float a=-1.,b=-1.,c3=-1.;for(int i=0;i<12;i++){float d=dot(p,uBs[i]);if(d>a){c3=b;b=a;a=d;}else if(d>b){c3=b;b=d;}else if(d>c3)c3=d;}
  vec3 c=vec3(.99,.96,.90);if(a>.9366+.012*(a-b-.42))c=uMurek;else if(a-b<.022)c=vec3(.55,.50,.52);
  float t=dot(normalize(vN),uGun)+.12+(.5-nokta(2.2))*.25;c*=mix(uGolge*1.05,vec3(1.),step(0.,t));o=vec4(kagit(c),1.);}`;
/* ---------------------------------------------------------------- kurulum */
function prog(v,f){const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error('afiş gölgelendirici: '+gl.getShaderInfoLog(h));gl.attachShader(p,h);}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw new Error('afiş bağlama: '+gl.getProgramInfoLog(p));
  const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0;for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a.replace('[0]','')]=gl.getUniformLocation(p,a);}return {p,u};}
const b64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;};
function dizi(ozel,ind){/* [[konum,veri,boyut,tür,adım,kayma]] */const v=gl.createVertexArray();gl.bindVertexArray(v);const B=[];for(const [l,d,n,t,din] of ozel){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,din?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,t||gl.FLOAT,false,0,0);B.push(b);}
  let e=null;if(ind){e=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ind,gl.STATIC_DRAW);}gl.bindVertexArray(null);return {v,B,e,n:ind?ind.length:0};}
function kur(kanvas){cv=kanvas;gl=cv.getContext('webgl2',{antialias:true,alpha:false,stencil:true,depth:true,powerPreference:'high-performance'});if(!gl){olu=true;neden='WebGL2 yok';return false;}
  if(typeof ADO_HEYKEL==='undefined'){olu=true;neden='model yok';return false;}
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();olu=true;neden='bağlam kayboldu';});
  cv.addEventListener('webglcontextrestored',()=>{try{olu=false;kur2();}catch(e){olu=true;}});
  kur2();return !olu;}
function kur2(){H=ADO_HEYKEL;prg={fig:prog(FIG_V,FIG_F),yer:prog(YER_V,YER_F),tri:prog(TRI_V,TRI_F),gok:prog(GOK_V,GOK_F),dam:prog(DAM_V,DAM_F),duz:prog(DUZ_V,DUZ_F),ag:prog(AG_V,AG_F),top:prog(TOP_V,TOP_F)};
  const g=n=>{const u=b64(H[n]);return u.buffer;};
  /* figür */
  {const m=new Int8Array(g('m')),w=new Uint8Array(g('w'));vao.fig=dizi([[0,new Int16Array(g('p')),3,gl.SHORT],[1,m,4,gl.BYTE],[2,w,4,gl.UNSIGNED_BYTE]],new Uint16Array(g('i')));}
  /* gürültü */
  {const n=256,a=new Float32Array(n*n),d=new Uint8Array(n*n);let s=7;const R=()=>{s=s*16807%2147483647;return s/2147483647;};
    for(const [k,w] of [[128,.34],[64,.28],[32,.22],[16,.16]]){const q=new Float32Array(k*k).map(R);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x*k/n,v=y*k/n,i=u|0,j=v|0,f=u-i,g=v-j,F=f*f*(3-2*f),G=g*g*(3-2*g),at=(a,b)=>q[(b%k)*k+a%k];a[y*n+x]+=w*mix(mix(at(i,j),at(i+1,j),F),mix(at(i,j+1),at(i+1,j+1),F),G);}}
    let lo=9,hi=-9;for(const v of a){if(v<lo)lo=v;if(v>hi)hi=v;}for(let i=0;i<a.length;i++)d[i]=cl(((a[i]-lo)/(hi-lo)-.5)*1.25+.5,0,1)*255;
    tex.gr=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex.gr);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,n,n,0,gl.RED,gl.UNSIGNED_BYTE,d);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);}
  noDoku();tex.pa=gl.createTexture();tex.paK='';
  const Y=-.0;vao.yer=dizi([[0,new Float32Array([-16,Y,-14,-16,Y,119,84,Y,-14,84,Y,-14,-16,Y,119,84,Y,119]),3]]);
  vao.tam=dizi([[0,new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3]]);vao.kare=dizi([[0,new Float32Array([-1,0,-1,-1,0,1,1,0,-1,1,0,-1,-1,0,1,1,0,1]),3]]);
  tribun();kale();top();
  vao.iz=dizi([[0,new Float32Array(40*3),3,0,1],[1,new Float32Array(40*3),3,0,1]]);}
/* forma numarası: rakam şeridi */
function noDoku(){const c=document.createElement('canvas');c.width=640;c.height=112;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,640,112);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.font='800 112px "Saira Extra Condensed","Oswald","Arial Narrow",Impact,sans-serif';for(let i=0;i<10;i++){x.save();x.translate(i*64+32,60);const w=x.measureText(String(i)).width;x.scale(Math.min(1.25,54/w),1.12);x.fillText(String(i),0,0);x.restore();}
  tex.no=tex.no||gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex.no);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);}
/* tribün, çatı, pano */
function tribun(){const P=[],T=[],q=(a,b,c,d,ta,tb,tc,td,k)=>{for(const [p,t] of [[a,ta],[b,tb],[c,tc],[a,ta],[c,tc],[d,td]]){P.push(...p);T.push(t[0],t[1],k);}};
  const egim=(x0,z0,x1,z1,dx,dz,y0,y1,n)=>{/* (x0,z0)-(x1,z1) taban kenarı, (dx,dz) geriye */const L=Math.hypot(x1-x0,z1-z0)/.62,d=Math.hypot(Math.hypot(dx,dz),y1-y0)/.86;
    q([x0,y0,z0],[x1,y0,z1],[x1+dx,y1,z1+dz],[x0+dx,y1,z0+dz],[0,n],[L,n],[L,n+d],[0,n+d],0);};
  const duz=(x0,z0,x1,z1,y0,y1,k,u0,u1)=>q([x0,y0,z0],[x1,y0,z1],[x1,y1,z1],[x0,y1,z0],[u0||0,1],[u1||1,1],[u1||1,0],[u0||0,0],k);
  for(const [z,s] of [[-6.5,-1],[111.5,1]]){duz(-16,z,84,z,0,1.3,2);egim(-16,z,84,z,0,9.4*s,1.3,7.2,0);duz(-16,z+9.4*s,84,z+9.4*s,7.2,9.6,2);egim(-16,z+9.4*s,84,z+9.4*s,0,13*s,9.6,19.5,30);
    q([-16,21.5,z+23*s],[84,21.5,z+23*s],[84,23.2,z+9*s],[-16,23.2,z+9*s],[0,0],[1,0],[1,1],[0,1],2);for(let i=0;i<11;i++){const x=-11+i*9;q([x,22.0,z+9*s],[x+2.2,22.0,z+9*s],[x+2.2,24.2,z+9*s],[x,24.2,z+9*s],[0,0],[1,0],[1,1],[0,1],3);}}
  for(const [x,s] of [[-5.5,-1],[73.5,1]]){duz(x,-6.5,x,111.5,0,1.3,2);egim(x,-6.5,x,111.5,9.4*s,0,1.3,7.2,60);duz(x+9.4*s,-6.5,x+9.4*s,111.5,7.2,9.4,2);egim(x+9.4*s,-6.5,x+9.4*s,111.5,12*s,0,9.4,17.5,90);}
  /* köşe dolguları */
  const n0=P.length/3;for(let i=0;i<8;i++){const u=i/8;duz(-2+i*9,-4.2,7+i*9,-4.2,0,.92,1,u,u+.125);}
  const n1=P.length/3;for(let i=0;i<8;i++){const u=i/8;duz(7+i*9,109.2,-2+i*9,109.2,0,.92,1,u,u+.125);}
  const n2=P.length/3;for(let i=0;i<12;i++){const u=(i%8)/8,z=-3+i*9;duz(-3.2,z+9,-3.2,z,0,.92,1,u,u+.125);duz(71.2,z,71.2,z+9,0,.92,1,u,u+.125);}
  vao.tri=dizi([[0,new Float32Array(P),3],[1,new Float32Array(T),3]]);vao.tri.pn=[0,n0,n1,n2,P.length/3];}
/* direkler (yakın kale y=0, uzak kale y=105) */
const GX0=30.34,GX1=37.66,GH=2.44,AD=-2,AY=2.1;
function kale(){const P=[],N=[];const boru=(a,b,r)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d),u=Math.abs(d[1])>l*.9?[1,0,0]:[0,1,0],e1=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]],m=Math.hypot(...e1);e1.forEach((v,i)=>e1[i]=v/m);const e2=[(d[1]*e1[2]-d[2]*e1[1])/l,(d[2]*e1[0]-d[0]*e1[2])/l,(d[0]*e1[1]-d[1]*e1[0])/l];
    const K=10,nk=i=>{const t=i/K*2*PI,c=Math.cos(t),s=Math.sin(t);return [e1[0]*c+e2[0]*s,e1[1]*c+e2[1]*s,e1[2]*c+e2[2]*s];};
    for(let i=0;i<K;i++){const n=nk(i),k=nk(i+1),p=(q,n)=>[q[0]+n[0]*r,q[1]+n[1]*r,q[2]+n[2]*r];for(const [v,w] of [[p(a,n),n],[p(a,k),k],[p(b,k),k],[p(a,n),n],[p(b,k),k],[p(b,n),n]]){P.push(...v);N.push(...w);}}};
  const parca=(z,s)=>{boru([GX0,0,z],[GX0,GH+.06,z],.07);boru([GX1,0,z],[GX1,GH+.06,z],.07);boru([GX0-.07,GH,z],[GX1+.07,GH,z],.07);for(const x of [GX0,GX1]){boru([x,GH,z],[x,AY,z+AD*s],.025);boru([x,AY,z+AD*s],[x,0,z+(AD-.35)*s],.025);}};
  parca(0,1);const n=P.length/3;parca(105,-1);vao.kale=dizi([[0,new Float32Array(P),3],[1,new Float32Array(N),3]]);vao.kale.pn=[0,n,P.length/3];
  /* ağ kumaşı: üst (çatı) 5 + arka 9 sıra; yan ağlar ayrı */
  const nx=26,ny=15,yn=7,yh=8;const A=ag;A.nx=nx;A.ny=ny;A.yn=yn;A.yh=yh;A.n=nx*ny+2*yn*yh;A.p=new Float32Array(A.n*3);A.o=new Float32Array(A.n*3);A.r=new Float32Array(A.n*3);A.w=new Float32Array(A.n);A.t=new Float32Array(A.n*2);A.b=[];const I=[];
  const kon=(i,x,y,z,u,v,w)=>{A.r[i*3]=x;A.r[i*3+1]=y;A.r[i*3+2]=z;A.t[i*2]=u;A.t[i*2+1]=v;A.w[i]=w;};
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=mix(GX0,GX1,i/(nx-1));let y,z,v;if(j<=5){const k=j/5;y=mix(GH,AY,k)-Math.sin(k*PI)*.07;z=AD*k;v=k*2.03;}else{const k=(j-5)/(ny-6);y=AY*(1-k);z=AD-.35*k-Math.sin(k*PI)*.05;v=2.03+k*2.13;}
    const w=j===0||j===ny-1||i===0||i===nx-1?0:1;kon(j*nx+i,x,y,z,(x-GX0)/.17,v/.17,w);
    if(i)A.b.push(j*nx+i-1,j*nx+i);if(j)A.b.push((j-1)*nx+i,j*nx+i);if(i&&j){const a=(j-1)*nx+i-1;I.push(a,a+1,a+nx+1,a,a+nx+1,a+nx);}}
  for(const s of [0,1]){const o=nx*ny+s*yn*yh,x=s?GX1:GX0;for(let j=0;j<yh;j++)for(let i=0;i<yn;i++){const k=i/(yn-1),h=j/(yh-1),ust=mix(GH,AY,k),y=ust*(1-h),z=(AD-.35*h)*k,w=i===0||i===yn-1||j===0||j===yh-1?0:1;kon(o+j*yn+i,x,y,z,z/.17,y/.17,w);
    if(i)A.b.push(o+j*yn+i-1,o+j*yn+i);if(j)A.b.push(o+(j-1)*yn+i,o+j*yn+i);if(i&&j){const a=o+(j-1)*yn+i-1;I.push(a,a+1,a+yn+1,a,a+yn+1,a+yn);}}}
  A.b=new Uint16Array(A.b);A.L=new Float32Array(A.b.length/2);for(let k=0;k<A.L.length;k++){const a=A.b[k*2]*3,b=A.b[k*2+1]*3;A.L[k]=Math.hypot(A.r[a]-A.r[b],A.r[a+1]-A.r[b+1],A.r[a+2]-A.r[b+2])*1.06;}
  A.p.set(A.r);A.o.set(A.r);vao.ag=dizi([[0,A.p,3,0,1],[1,A.t,2]],new Uint16Array(I));
  const U=new Float32Array(A.r);for(let i=0;i<A.n;i++)U[i*3+2]=105-U[i*3+2];vao.agU=dizi([[0,U,3],[1,A.t,2]],new Uint16Array(I));}
const ag={en:0,ac:0};
/* ağın fiziği: Verlet noktaları, uzama kısıtı, top küresiyle itişme */
function agAdim(b,dt){const A=ag;if(!A.p)return;const yk=b&&b.y<.5&&b.y>-4&&Math.abs(b.x-34)<5.2&&b.z<3.2;if(yk)A.en=1.4;else if(A.en<=0)return;A.en-=dt;A.ac+=Math.min(dt,.05);let n=0;
  while(A.ac>=1/120&&n++<6){A.ac-=1/120;const P=A.p,O=A.o,h2=1/14400;
    for(let i=0;i<A.n;i++){if(!A.w[i])continue;for(let k=0;k<3;k++){const j=i*3+k,v=(P[j]-O[j])*.972;O[j]=P[j];P[j]+=v+(k===1?-5.5*h2:0)+(A.r[j]-P[j])*.0035;}}
    for(let it=0;it<5;it++){for(let k=0;k<A.L.length;k++){const a=A.b[k*2],c=A.b[k*2+1],wa=A.w[a],wc=A.w[c];if(!(wa+wc))continue;const x=P[c*3]-P[a*3],y=P[c*3+1]-P[a*3+1],z=P[c*3+2]-P[a*3+2],d=Math.sqrt(x*x+y*y+z*z)||1e-6;if(d<=A.L[k])continue;const f=(d-A.L[k])/d/(wa+wc);P[a*3]+=x*f*wa;P[a*3+1]+=y*f*wa;P[a*3+2]+=z*f*wa;P[c*3]-=x*f*wc;P[c*3+1]-=y*f*wc;P[c*3+2]-=z*f*wc;}
      if(yk){const R=.23,bx=b.x,by=b.z+.11,bz=b.y,ic=bx>GX0&&bx<GX1&&by<GH;for(let i=0;i<A.n;i++){if(!A.w[i])continue;const x=P[i*3]-bx,y=P[i*3+1]-by,z=P[i*3+2]-bz;if(x*x+y*y>.32&&x*x+z*z>.32)continue;const d=Math.sqrt(x*x+y*y+z*z);
          if(ic&&i<A.nx*A.ny&&i>=A.nx*6&&x*x+y*y<R*R&&z>-R){P[i*3+2]=bz-Math.sqrt(Math.max(0,R*R-x*x-y*y));continue;}/* arka ağ hep topun arkasında kalır */
          if(d<R&&d>1e-4){const f=(R-d)/d;P[i*3]+=x*f;P[i*3+1]+=y*f;P[i*3+2]+=z*f;}}}}}
  if(A.en<=0){A.o.set(P0(A));}}
const P0=A=>A.p;
/* top: küre + dönüş */
function top(){const P=[],F=[],t=(1+Math.sqrt(5))/2;let V=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(v=>{const l=Math.hypot(...v);return v.map(x=>x/l);});buf.bes=new Float32Array(V.flat());
  let I=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]].map(f=>f.map(i=>V[i]));
  for(let k=0;k<3;k++){const J=[];for(const [a,b,c] of I){const m=(p,q)=>{const v=[p[0]+q[0],p[1]+q[1],p[2]+q[2]],l=Math.hypot(...v);return v.map(x=>x/l);},d=m(a,b),e=m(b,c),f=m(c,a);J.push([a,d,f],[d,b,e],[f,e,c],[d,e,f]);}I=J;}
  vao.top=dizi([[0,new Float32Array(I.flat(2)),3]]);vao.top.n=I.length*3;}
/* ---------------------------------------------------------------- iskelet */
const EK=()=>H.ek;const m3=(a,b)=>{const o=new Array(9);for(let i=0;i<3;i++)for(let j=0;j<3;j++)o[i*3+j]=a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j];return o;};
const RX=a=>{const c=Math.cos(a),s=Math.sin(a);return [1,0,0,0,c,-s,0,s,c];},RY=a=>{const c=Math.cos(a),s=Math.sin(a);return [c,0,s,0,1,0,-s,0,c];},RZ=a=>{const c=Math.cos(a),s=Math.sin(a);return [c,-s,0,s,c,0,0,0,1];};
const mv=(m,v)=>[m[0]*v[0]+m[1]*v[1]+m[2]*v[2],m[3]*v[0]+m[4]*v[1]+m[5]*v[2],m[6]*v[0]+m[7]*v[1]+m[8]*v[2]];
const sb=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],ad=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],nr=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l];},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dt3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
/* taban: y ekseni kemik yönü, z ekseni öne en yakın dik */
function tabn(d,f){const y=nr(d),k=dt3(f,y),z=nr([f[0]-y[0]*k,f[1]-y[1]*k,f[2]-y[2]*k]),x=cr(y,z);return [x[0],y[0],z[0],x[1],y[1],z[1],x[2],y[2],z[2]];}
const tr=m=>[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]];
/* duruş dizisi:
 0-2 leğen kayması · 3 öne eğim · 4 yana eğim · 5 leğen dönüşü · 6 göğüs öne · 7 göğüs yana · 8 göğüs dönüşü · 9 baş öne · 10 baş dönüşü
 11-14 ayak0 (x,y,z,burun) · 15-18 ayak1 · 19-22 kol0 (öne savurma, yana açma, dirsek, içe) · 23-26 kol1 · 27 tüm gövde öne · 28 tüm gövde yana · 29 leğen yüksekliği · 30-31 diz açıklığı */
const N=32;
function kat(P,Q,w){if(w<=0)return;if(w>=1){for(let i=0;i<N;i++)if(Q[i]!=null)P[i]=Q[i];return;}for(let i=0;i<N;i++)if(Q[i]!=null)P[i]+=(Q[i]-P[i])*w;}
const pay=(u,du)=>{u-=Math.floor(u);const w=1-du;return u<w?[-Math.cos(PI*u/w),Math.sin(PI*u/w),u/w,1]:[1-2*(u-w)/du,0,(u-w)/du,0];};
const adim=v=>v<.05?0:.55*Math.min(1,v/.6)+.25*Math.min(8,v);
function durum(e){return e._f||(e._f={B:new Float32Array(39*4),w:{},ax:0,ay:0,vx:0,vy:0,kum:[0,0,0],kv:[0,0,0],kt:9,k0:0,hy:0,P:new Float32Array(N),ilk:1});}
function ag1(st,ad_,h,dt,tau){const v=st.w[ad_]||0,k=st.ilk?1:1-Math.exp(-dt/(tau||.06));return st.w[ad_]=v+(h-v)*k;}
/* duruşu kur: oyun durumundan (e, e._g) iskelet açılarına */
function durus(S,e,dt,olc){const st=durum(e),g=e._g||{sp:0,mx:0,my:1,a:Math.atan2(e.fy,e.fx),u:0,dn:0,rv:0,rz:0,st:0,sy:1},b=S.ball,ben=e===S.hero;
  const yaw=Math.PI/2-g.a,cy=Math.cos(yaw),sy=Math.sin(yaw),yerel=(x,z)=>[x*cy-z*sy,x*sy+z*cy];
  const sp=g.sp,mvv=Math.min(1,sp/5.5),dep=ss(5.4,7.6,sp),wx=g.mx*sp,wy=g.my*sp;
  /* ivme: gövde hızlanmaya ve dönüşe yatar */
  if(dt>0){const k=1-Math.exp(-dt/.10);const px=st.vx,py=st.vy;st.vx+=(wx-st.vx)*k;st.vy+=(wy-st.vy)*k;const ax=cl((st.vx-px)/dt,-14,14),ay=cl((st.vy-py)/dt,-14,14),q=1-Math.exp(-dt/.09);st.ax+=(ax-st.ax)*q;st.ay+=(ay-st.ay)*q;}
  const iv=yerel(st.ax,st.ay),yo=yerel(g.mx,g.my),t=S.t+(e.num||0)*1.7,P=new Array(N).fill(0);
  /* ---- yürüyüş / koşu ---- */
  const A=(.302+.0212*Math.min(8,sp))*Math.min(1,sp/.6)/olc,du=cl(adim(sp)*2*(.302+.0212*Math.min(8,sp))/Math.max(.6,sp),.22,.6),F=[pay(g.u,du),pay(g.u+.5,du)];
  const yan=Math.abs(yo[0]),geri=yo[1]<-.2;
  P[29]=.905-.018-.055*mvv+.034*mvv*Math.cos(4*PI*(g.u-(1-du)*.5))+.004*Math.sin(t*2.1)*(1-mvv);
  P[3]=.05+.13*mvv*(geri?-.4:1)+.10*dep+cl(iv[1]*.020,-.24,.26);P[4]=cl(-iv[0]*.026,-.30,.30);
  const lf=(F[1][0]-F[0][0])*.5;P[5]=cl(Math.atan2(yo[0],Math.abs(yo[1])+.25),-.8,.8)*mvv*(geri?-.6:.75)-lf*.20*mvv;P[8]=lf*.30*mvv+P[5]*.2;P[6]=.03;P[7]=-P[4]*.35;P[9]=-P[3]*.45;
  for(const i of [0,1]){const [s,l,q,hv]=F[i],o=11+i*4,yn=i?1:-1;P[o]=yn*(.125-.055*mvv*(1-yan)+.05*yan*mvv)+yo[0]*s*A;P[o+2]=yo[1]*s*A-.018;
    const ks=l*mvv*(.12+.21*dep),top_=hv?mix(.95*mvv,-.30*mvv,ss(.15,.95,q)):q>.62?(q-.62)/.38*.62*mvv:0;P[o+3]=top_*(geri?-.2:1);
    const arka=hv&&!geri?Math.sin(PI*Math.min(1,q*1.6))*(1-q)*.36*dep:0;P[o+1]=.092+ks+arka+Math.max(0,top_)*.10;
    /* karşı kol */
    const k=19+i*4,ks2=F[1-i][0];P[k]=(ks2*(.22+.62*mvv)+.10)*(1-.5*yan)+.05;P[k+1]=.17+.13*mvv+.10*yan;P[k+2]=.34+1.12*mvv+Math.max(0,ks2)*.35*mvv;P[k+3]=.10+.28*mvv;}
  P[19]+=Math.sin(t*1.7)*.03*(1-mvv);P[23]+=Math.sin(t*1.7+1)*.03*(1-mvv);
  if(sp<.35){P[11]-=.02;P[15]+=.03;P[17]+=.06;P[18]=0;}
  /* baş topa bakar */
  {const d=yerel(b.x-e.x,b.y-e.y),u=Math.hypot(d[0],d[1]);let a=u>.3?Math.atan2(d[0],d[1]):0;if(Math.abs(a)>1.9)a=0;st.ba=(st.ba||0)+(cl(a,-1.15,1.15)-(st.ba||0))*(1-Math.exp(-dt/.10));P[10]=st.ba;const de=cl(Math.atan2(1.6-(b.z||0),Math.max(.6,u))*.62,-.55,.62);st.bd=(st.bd||0)+(de-(st.bd||0))*(1-Math.exp(-dt/.10));P[9]+=st.bd*(ben&&b.owner===e?.45:.8);}
  /* ---- eylemler ---- */
  const Q=()=>new Array(N).fill(null);let q;
  if(e.stag>0||g.st>.02){const w=g.st,z=Math.sin(S.t*13)*.2*w;P[4]+=(g.sy*.30+z)*w;P[3]+=.28*w;P[20]+=.9*w;P[24]+=.9*w;P[29]-=.07*w;}
  /* kaleci hazır: diz kırık, eller açık */
  {const d=Math.hypot(b.x-e.x,b.y-e.y),w=ag1(st,'hz',e.isGK&&!e.diving&&!b.held&&d<24&&e.down<=0?1:0,dt,.12);if(w>.01){q=Q();q[29]=.775;q[3]=.34;q[11]=-.235+P[11]*.3+.04;q[15]=.235+P[15]*.3-.04;q[19]=.62;q[20]=.72;q[21]=.95;q[22]=-.1;q[23]=.62;q[24]=.72;q[25]=.95;q[26]=-.1;q[30]=q[31]=.35;kat(P,q,w*(1-.45*mvv));}}
  if(e.wall){q=Q();q[19]=.42;q[20]=.02;q[21]=.55;q[22]=.75;q[23]=.42;q[24]=.02;q[25]=.55;q[26]=.75;q[11]=-.07;q[15]=.07;q[3]=-.02;q[9]=.05;kat(P,q,1);}
  {const w=ag1(st,'tut',b.held===e||(S.pzHands&&b.owner===e)?1:0,dt,.05);if(w>.01){q=Q();for(const k of [19,23]){q[k]=.72;q[k+1]=.10;q[k+2]=1.0;q[k+3]=.55;}q[3]=.16;kat(P,q,w);}}
  {const w=ag1(st,'tac',S.tac&&b.owner===e?1:0,dt,.08);if(w>.01){q=Q();for(const k of [19,23]){q[k]=2.75;q[k+1]=.16;q[k+2]=.75;q[k+3]=.2;}q[3]=-.12;q[6]=-.12;kat(P,q,w);}}
  /* vuruşa hazırlık: parmak geri çekildikçe / güç doldukça bacak kurulur (0 = sağ ayak) */
  const kr=ben&&S.phase==='play'&&S.mode!=='def'&&S.mode!=='cp'&&S.mode!=='air'?(S.salla>0?S.salla:S.charge>=0?.35+S.charge*.65:0):0,kw=ag1(st,'kur',kr>0?1:0,dt,.05);st.kg=(st.kg||0)+((kr||st.kg||0)-(st.kg||0))*(1-Math.exp(-dt/.06));
  if(kw>.01){const c=st.kg;q=Q();q[11]=-.135;q[12]=.30+.26*c;q[13]=-.34-.26*c;q[14]=1.15;q[15]=.085;q[16]=.092;q[17]=.06;q[18]=0;q[5]=-.30-.25*c;q[8]=-.42-.30*c;q[3]=.10-.04*c;q[4]=-.08-.10*c;q[29]=.865-.03*c;q[23]=.55;q[24]=.95+.45*c;q[25]=.35;q[19]=-.55;q[20]=.5;q[21]=.6;kat(P,q,kw*(1-.35*mvv));}
  /* vuruş: temas → savuruş → toparlanma. Yeni vuruş kickT’nin yükselmesinden anlaşılır */
  if(e.kickT>0&&(st.k0||0)<e.kickT-1e-6){st.kt=0;st.kz=b.last===e?cl(b.z||0,0,1.15):0;st.kaf=(b.last===e&&(b.hdr||(b.z||0)>1.2))?1:0;st.ks=ben?(S.vurGuc||.6):.55;}st.k0=e.kickT||0;st.kt+=dt/.52;
  if(st.kt<1){const k=st.kt,w=(1-ss(.62,1,k));q=Q();
    if(st.kaf){const h=k<.22?mix(-.45,.55,k/.22):mix(.55,.1,(k-.22)/.78);q[3]=h*.5;q[6]=h;q[9]=h*.5;q[19]=-.5;q[20]=1.1;q[21]=1.0;q[23]=-.5;q[24]=1.1;q[25]=1.0;}
    else{const c=ss(0,.34,k),gg=st.ks,z=st.kz*.9;q[11]=mix(-.09,.10,c);q[12]=mix(.13+z,.34+.46*gg+z*.4,c);q[13]=mix(.34,.60-.06*gg,c);q[14]=mix(.75,.10,c);q[15]=.10;q[16]=.092+.05*c*gg;q[17]=mix(-.06,-.16,c);q[18]=.35*c;q[5]=mix(-.1,.42,c);q[8]=mix(.05,-.38,c);q[3]=mix(-.02,-.10-.10*gg,c);q[4]=-.12;q[29]=.885;q[23]=mix(.2,1.0,c);q[24]=mix(1.2,.8,c);q[25]=.45;q[19]=mix(-.3,-.95,c);q[20]=.55;q[21]=.45;q[9]=.30;}
    kat(P,q,w);}
  /* havada */
  {const w=ag1(st,'hv',(e.z||0)>.04&&!e.diving?1:0,dt,.05);if(w>.01){q=Q();q[11]=-.10;q[12]=.30;q[13]=-.26;q[14]=.8;q[15]=.11;q[16]=.20;q[17]=-.10;q[18]=.7;q[29]=.93;if(e.isGK){for(const k of [19,23]){q[k]=2.75;q[k+1]=.14;q[k+2]=.2;q[k+3]=.1;}}else{q[19]=.35;q[20]=1.15;q[21]=1.1;q[23]=.35;q[24]=1.15;q[25]=1.1;}kat(P,q,w);}}
  /* top sürerken kollar açık, gövde alçak */
  if(b.owner===e&&!e.isGK&&sp>.8&&!S.tac){P[20]+=.16;P[24]+=.16;P[29]-=.02;}
  if(e.dash>0){P[4]+=cl(-yerel(e.vx,e.vy)[0]*.05,-.4,.4);P[29]-=.07;P[20]+=.5;P[24]+=.5;}
  /* yerde: kayma ya da düşme */
  const dn=g.dn*g.dn*(3-2*g.dn);if(e.slide>0)st.kay=1;else if(!(e.down>0)&&g.dn<=0)st.kay=0;
  if(dn>0){q=Q();if(st.kay){q[27]=-1.12;q[29]=.27;q[3]=.38;q[6]=.42;q[5]=.35;q[8]=-.1;q[11]=-.06;q[12]=.13;q[13]=.17;q[14]=-.25;q[15]=.16;q[16]=.52;q[17]=-.02;q[18]=.5;q[31]=1.0;q[19]=-1.05;q[20]=.55;q[21]=.35;q[23]=.5;q[24]=1.25;q[25]=.5;q[9]=.35;}
    else if(g.sy>0){q[27]=-1.42;q[29]=.17;q[11]=-.12;q[12]=.14;q[13]=.04;q[14]=.4;q[15]=.13;q[16]=.40;q[17]=.16;q[18]=.4;q[31]=.2;q[3]=.12;q[6]=.18;q[9]=.3;q[19]=.35;q[20]=.75;q[21]=.5;q[23]=.9;q[24]=.3;q[25]=1.2;}
    else{q[27]=1.40;q[29]=.17;q[11]=-.12;q[12]=.12;q[13]=-.02;q[14]=1.1;q[15]=.14;q[16]=.30;q[17]=-.24;q[18]=1.2;q[3]=-.10;q[6]=-.22;q[9]=-.45;for(const k of [19,23]){q[k]=2.3;q[k+1]=.55;q[k+2]=1.2;q[k+3]=.4;}}
    kat(P,q,dn);}
  /* kaleci uçuşu */
  {const r=Math.abs(g.rv)/1.25;if(r>.01){const yn=Math.sign(g.rv)*(cy>=0?1:-1),i=yn>0?1:0;q=Q();q[28]=-yn*1.36;q[29]=.30+(g.rz||0)*.62;q[3]=.05;q[4]=0;q[7]=yn*-.12;q[8]=0;q[5]=0;q[9]=-.05;const kol=e.dive?cl(((e.dive.tz||1)-.2)/2,0,1):.5;
      for(const k of [19,23]){q[k]=2.55+.3*kol;q[k+1]=.10;q[k+2]=.12;q[k+3]=.12;}const a=11+i*4,c=11+(1-i)*4;q[a]=(i?1:-1)*.10;q[a+1]=.34;q[a+2]=-.12;q[a+3]=.8;q[c]=(i?-1:1)*.22;q[c+1]=.12;q[c+2]=-.10;q[c+3]=.9;kat(P,q,Math.min(1,r*1.6));}}
  /* sevinç */
  if(e.cel>0||(S.phase==='end'&&S.res&&/goal|assist/i.test(S.res.code||'')&&e.side==='us'&&!/conc/.test(S.res.code)&&g.dn<=0)){const K=e.cel>0?(e.celK||'kos'):(e.num||0)%2?'yumruk':'kos',w=ag1(st,'sev',1,dt,.14);q=Q();
    if(K==='ucak'){q[19]=.1;q[23]=.1;q[20]=q[24]=1.52;q[21]=q[25]=.08;q[4]=Math.sin(S.t*3)*.30;q[3]=.24;}
    else if(K==='diz'&&e.cel<1.1){q[27]=-.12;q[29]=.50;q[11]=-.17;q[12]=.10;q[13]=-.40;q[14]=1.45;q[15]=.17;q[16]=.10;q[17]=-.40;q[18]=1.45;q[3]=-.22;q[6]=-.25;q[9]=-.35;q[19]=q[23]=.5;q[20]=q[24]=2.0;q[21]=q[25]=.35;}
    else if(K==='yumruk'){const z=Math.abs(Math.sin(S.t*6.5+(e.num||0)));q[19]=2.7;q[20]=.22;q[21]=.35+z*.8;q[23]=.5;q[24]=.35;q[25]=1.5;q[29]=.90+z*.08;q[9]=-.25;}
    else{q[19]=q[23]=.35;q[20]=q[24]=2.35+Math.sin(S.t*8+(e.num||0))*.16;q[21]=q[25]=.30;q[9]=-.28;q[6]=-.12;}
    kat(P,q,w);}else st.w.sev=0;
  /* küçük yay: ani durum değişiminde poz yumuşar */
  if(st.ilk){st.P.set(P);st.ilk=0;}else{const k=1-Math.exp(-dt/(st.kt<.3?.018:.034));for(let i=0;i<N;i++)st.P[i]+=(P[i]-st.P[i])*k;}
  /* kumaş ve saç yayı: hıza ters savrulur */
  if(dt>0){const hx=-wx*.0085,hz=-wy*.0085,K=95,D=9;for(const [i,h] of [[0,hx],[2,hz]]){const n=Math.max(1,Math.ceil(dt/.012)),d=dt/n;for(let s=0;s<n;s++){st.kv[i]+=((h-st.kum[i])*K-st.kv[i]*D)*d;st.kum[i]+=st.kv[i]*d;}st.kum[i]=cl(st.kum[i],-.10,.10);}st.kum[1]=Math.min(.05,Math.hypot(st.kum[0],st.kum[2])*.35);}
  iskelet(st,yaw);st.faz=S.t*9+(e.num||0);return st;}
/* açılar → 13 kemiğin 3x4 matrisi */
const KUR=[0,.95,0];let DS=null;
function sabit(){const E=EK();DS={L1:[0,0],L2:0,uy:[],ba:[],ka:.4821};for(const i of [0,1]){const a=E[7+i*3],b=E[8+i*3],c=E[9+i*3];DS.uy[i]=tr(tabn(sb(b,a),[0,0,1]));DS.ba[i]=tr(tabn(sb(c,b),[0,0,1]));DS.L1[i]=Math.hypot(...sb(b,a));DS.L2=Math.hypot(...sb(c,b));}}
function iskelet(st,yaw){if(!DS)sabit();const P=st.P,E=EK(),B=st.B,G=m3(RY(yaw),m3(RX(P[27]),RZ(P[28]))),h0=.905;
  const yaz=(i,R,j,p,bk)=>{/* p: eklemin kök uzayındaki yeri */const q=mv(G,[p[0],p[1]-h0,p[2]]);q[1]+=P[29];const M=m3(G,R);if(bk)for(let k=0;k<9;k++)M[k]*=bk;const t=sb(q,mv(M,j)),o=i*12;for(let r=0;r<3;r++){B[o+r*4]=M[r*3];B[o+r*4+1]=M[r*3+1];B[o+r*4+2]=M[r*3+2];B[o+r*4+3]=t[r];}};
  const yer=[P[0],P[1]+h0+.045+.006,P[2]],Rp=m3(RY(P[5]),m3(RX(P[3]*.35),RZ(P[4]*.55))),Rc=m3(RY(P[8]),m3(RX(P[3]+P[6]),RZ(P[4]+P[7])));
  const top_=(R,j,p,q)=>ad(p,mv(R,sb(q,j)));/* p’deki eklem j’ye göre q noktası */
  yaz(0,Rp,E[0],yer);const gp=top_(Rp,E[0],yer,E[1]);yaz(1,Rc,E[1],gp);const bp=top_(Rc,E[1],gp,E[2]),Rh=m3(RY(P[8]*.3+P[10]),m3(RX(P[3]*.45+P[9]),RZ(P[4]*.4)));yaz(2,Rh,E[2],bp,1.12);
  for(const i of [0,1]){const s=i?1:-1,k=19+i*4,o=3+i*2,Ru=m3(Rc,m3(RX(-P[k]),RZ(s*(P[k+1]-DS.ka)))),a=top_(Rc,E[1],gp,E[o]);yaz(o,Ru,E[o],a);const d=top_(Ru,E[o],a,E[o+1]),Rf=m3(Ru,m3(RX(-P[k+2]),RY(-s*P[k+3])));yaz(o+1,Rf,E[o+1],d);}
  for(const i of [0,1]){const s=i?1:-1,f=11+i*4,o=7+i*3,kal=top_(Rp,E[0],yer,E[o]);let hd=[P[f],P[f+1],P[f+2]],v=sb(hd,kal),L=Math.hypot(...v),l1=DS.L1[i],l2=DS.L2,mx=l1+l2-.004;if(L>mx){v=v.map(x=>x*mx/L);L=mx;hd=ad(kal,v);}else if(L<.18){v=[0,-.18,0];L=.18;hd=ad(kal,v);}
    const y=nr(v),on=nr([Math.sin(P[5])+s*(.10+P[30+i]),0,Math.cos(P[5])]),kk=dt3(on,y),pl=nr([on[0]-y[0]*kk,on[1]-y[1]*kk,on[2]-y[2]*kk]),ca=cl((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1),sa=Math.sqrt(1-ca*ca),dz=ad(kal,[(y[0]*ca+pl[0]*sa)*l1,(y[1]*ca+pl[1]*sa)*l1,(y[2]*ca+pl[2]*sa)*l1]);
    const Ru=m3(tabn(sb(dz,kal),pl),DS.uy[i]),b=sb(hd,dz),Rb=m3(tabn(b,pl),DS.ba[i]);yaz(o,Ru,E[o],kal);yaz(o+1,Rb,E[o+1],dz);
    yaz(o+2,m3(RY(P[5]*.6+s*(.08+P[30+i]*.5)),RX(P[f+3])),E[o+2],hd,1.09);}}
/* ---------------------------------------------------------------- renk */
const rkOn={};function rk(h){if(Array.isArray(h))return h;const o=rkOn[h];if(o)return o;let s=String(h||'#888').trim(),r=[.5,.5,.5];let m=s.match(/^#([0-9a-f]{3})$/i);if(m)s='#'+m[1].replace(/./g,'$&$&');m=s.match(/^#([0-9a-f]{6})/i);if(m){const n=parseInt(m[1],16);r=[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];}else{m=s.match(/rgba?\((\d+)[, ]+(\d+)[, ]+(\d+)/);if(m)r=[m[1]/255,m[2]/255,m[3]/255];}return rkOn[h]=r;}
/* baskı boyası: saf siyah/beyaz yerine kâğıt ve mürekkep; doygunluk biraz artar */
const byOn={};function boya(h){const k=String(h),o=byOn[k];if(o)return o;const c=rk(h),l=c[0]*.3+c[1]*.59+c[2]*.11,q=c.map(v=>cl(l+(v-l)*1.14,0,1));return byOn[k]=[mix(.115,.975,q[0]),mix(.10,.945,q[1]),mix(.17,.885,q[2])];}
const PAL={/* gökyüzü 1-2-ışın, çim 1-2, gölge çarpanı, ufuk/kenar, tribün zemini */
  aksam:{s:['#e4573d','#f6a94a','#fbd489'],c:['#2f9168','#227a5b'],g:[.50,.43,.74],u:'#f7b65c',z:'#3a2a5c'},
  gun:{s:['#2f86a8','#8fd0c4','#f4ecc8'],c:['#3f9d5a','#2f864f'],g:[.46,.50,.80],u:'#a9dccb',z:'#2b3a6b'},
  gece:{s:['#141a44','#2c3f86','#4a62ad'],c:['#1f8468','#176b58'],g:[.42,.42,.80],u:'#6f8fe0',z:'#1a1c48'},
  yagmur:{s:['#3c5673','#7f9fae','#a8c0c4'],c:['#2c7d6b','#22695c'],g:[.48,.52,.80],u:'#9db8c4',z:'#27304f'},
  kar:{s:['#8aa6c4','#cfdde6','#eef3f3'],c:['#4d9b86','#418a78'],g:[.55,.60,.88],u:'#dfe9f0',z:'#3c4a72'}};
const SAC={short:'kisa',buzz:'kazik',side:'yan',curly:'kivircik',afro:'afro',long:'uzun',dread:'orgu',bun:'topuz',mohawk:'mohawk',fade:'fon'},SAK={stub:'kirli',goatee:'keci',mus:'biyik',full:'tam'};
/* ---------------------------------------------------------------- çizim */
function pano(TX,cols,key){if(tex.paK===key)return;tex.paK=key;const c=pano.c||(pano.c=document.createElement('canvas'));c.width=2048;c.height=26;const x=c.getContext('2d');x.textAlign='center';x.textBaseline='middle';for(let i=0;i<8;i++){x.fillStyle=cols[i%cols.length];x.fillRect(i*256,0,256,26);x.fillStyle=i%cols.length===2?'#1b1636':'#fbf0d6';x.font='800 23px "Saira Extra Condensed","Arial Narrow",sans-serif';x.fillText(String(TX[i%TX.length]||'').slice(0,20),i*256+128,14,244);x.fillStyle='rgba(27,22,54,.8)';x.fillRect(i*256,0,3,26);}
  gl.bindTexture(gl.TEXTURE_2D,tex.pa);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);}
/* K: {W,H,dpr,cx,cy,f,cy0,h,b,ct,st,s,sx,sy (sarsıntı px), pal, takim:[6 renk], pano:{t,c,k}, dam:[…], iz:[…], sevinc, kalite} */
function ciz(S,K,dt){if(!gl||olu||gl.isContextLost())return false;const W=Math.round(K.W*K.dpr),HH=Math.round(K.H*K.dpr);if(cv.width!==W||cv.height!==HH){cv.width=W;cv.height=HH;cv.style.width=K.W+'px';cv.style.height=K.H+'px';}
  gl.viewport(0,0,W,HH);const p=PAL[K.pal]||PAL.aksam,s=K.s,t=S.t;
  /* izdüşüm */
  const D=[0,-K.st,-s*K.ct,s*K.ct*K.cy+K.ct*K.b+K.st*K.h],U=[0,K.ct,-s*K.st,s*K.st*K.cy+K.st*K.b-K.ct*K.h],n=.6,f=240,a=(f+n)/(f-n),b=-2*f*n/(f-n),kx=2*K.f/K.W,ky=2*K.f/K.H,oy=1-2*K.cy0/K.H-2*(K.sy||0)/K.H,ox=2*(K.sx||0)/K.W;
  const VP=new Float32Array(16);for(let j=0;j<4;j++){const X=j===0?s:j===3?-s*K.cx:0;VP[j*4]=kx*X+ox*D[j];VP[j*4+1]=ky*U[j]+oy*D[j];VP[j*4+2]=a*D[j]+(j===3?b:0);VP[j*4+3]=D[j];}
  const goz=[K.cx,K.h,K.cy+s*K.b],gn=nr([-.60*s,.80,.42*s]),GO=p.g,MU=[.105,.085,.20];
  const kul=(q)=>{const P=prg[q];gl.useProgram(P.p);const u=P.u;if(u.uVP)gl.uniformMatrix4fv(u.uVP,false,VP);if(u.uGr)gl.uniform1i(u.uGr,0);if(u.uEk)gl.uniform4f(u.uEk,W,HH,K.dpr,t);if(u.uKagit)gl.uniform3f(u.uKagit,.97,.93,.84);if(u.uMurek)gl.uniform3fv(u.uMurek,MU);if(u.uGolge)gl.uniform3fv(u.uGolge,GO);if(u.uGun)gl.uniform3fv(u.uGun,gn);if(u.uGoz)gl.uniform3fv(u.uGoz,goz);if(u.uDz)gl.uniform4fv(u.uDz,D);return u;};
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex.gr);gl.clearColor(...rk(p.s[1]),1);gl.clearStencil(0);gl.clearDepth(1);gl.depthMask(true);gl.stencilMask(255);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT|gl.STENCIL_BUFFER_BIT);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  /* gökyüzü */
  let u=kul('gok');const uf=K.cy0-K.f*K.st/K.ct;gl.uniform3fv(u.uS1,rk(p.s[0]));gl.uniform3fv(u.uS2,rk(p.s[1]));gl.uniform3fv(u.uS3,rk(p.s[2]));gl.uniform2f(u.uGs,W*.74,HH-uf*K.dpr-HH*.015);gl.depthMask(false);gl.bindVertexArray(vao.tam.v);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthMask(true);
  /* tribün */
  u=kul('tri');pano(K.pano.t,K.pano.c,K.pano.k);gl.uniform3fv(u.uZemin,rk(p.z));if(u.uUfuk)gl.uniform3fv(u.uUfuk,rk(p.u));gl.uniform1f(u.uCos,K.sevinc||0);gl.uniform3fv(u.uT,new Float32Array(K.takim.map(boya).flat()));gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex.pa);gl.uniform1i(u.uPa,1);gl.bindVertexArray(vao.tri.v);gl.drawArrays(gl.TRIANGLES,0,vao.tri.pn[1]);
  /* saha */
  u=kul('yer');gl.uniform3fv(u.uC1,rk(p.c[0]));gl.uniform3fv(u.uC2,rk(p.c[1]));gl.uniform3f(u.uCizgi,.985,.945,.86);gl.uniform3f(u.uTop,.70,.50,.32);gl.uniform3fv(u.uUfuk,rk(p.u));gl.uniform4f(u.uHv,K.pal==='kar'?1:0,K.pal==='yagmur'?1:0,s,0);gl.bindVertexArray(vao.yer.v);gl.drawArrays(gl.TRIANGLES,0,6);
  /* figürlerin duruşu */
  const L=[];for(const e of S.all){const d=D[1]*(1)+D[2]*e.y+D[3];if(d<1.2)continue;const olc=1.17*(e.hgt||1),pk=K.f/d,sx=K.W/2+s*(e.x-K.cx)*pk;if(sx<-90||sx>K.W+90){if(e._f)e._f.ilk=1;continue;}const st=durus(S,e,dt,olc);L.push({e,st,olc,px:pk*1.8*olc,d});}
  L.sort((x,y)=>x.d-y.d);
  /* gölge + damga */
  gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);
  if(K.dam.length){u=kul('dam');gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(vao.kare.v);for(const m of K.dam){gl.uniform4f(u.uY,m.x,m.y,m.r,m.a||0);gl.uniform4f(u.uK,m.k,m.d||0,0,0);gl.uniform4fv(u.uRn,[...rk(m.c),m.o==null?1:m.o]);gl.uniform4fv(u.uRn2,[...rk(m.c2||'#fff'),1]);gl.drawArrays(gl.TRIANGLES,0,6);}}
  gl.blendFunc(gl.ZERO,gl.SRC_COLOR);gl.enable(gl.STENCIL_TEST);gl.stencilFunc(gl.EQUAL,0,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.INCR);
  const uf_=kul('fig');gl.bindVertexArray(vao.fig.v);for(const q of L)figur(uf_,q,2,K);
  u=kul('duz');gl.uniform4f(u.uOl,2,0,gn[0]/gn[1],gn[2]/gn[1]);gl.bindVertexArray(vao.kale.v);gl.drawArrays(gl.TRIANGLES,0,vao.kale.pn[2]);
  topCiz(S,K,2,dt);
  gl.disable(gl.STENCIL_TEST);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);
  /* pano */
  u=kul('tri');gl.uniform3fv(u.uT,new Float32Array(K.takim.map(boya).flat()));gl.uniform1i(u.uPa,1);gl.bindVertexArray(vao.tri.v);{const q=vao.tri.pn;if(s>0)gl.drawArrays(gl.TRIANGLES,q[1],q[2]-q[1]);else gl.drawArrays(gl.TRIANGLES,q[2],q[3]-q[2]);gl.drawArrays(gl.TRIANGLES,q[3],q[4]-q[3]);}
  /* direkler */
  u=kul('duz');gl.uniform4f(u.uRn,.985,.955,.89,1);gl.bindVertexArray(vao.kale.v);gl.enable(gl.CULL_FACE);gl.cullFace(gl.FRONT);gl.uniform4f(u.uOl,1,.9/K.f,0,0);gl.drawArrays(gl.TRIANGLES,0,vao.kale.pn[2]);gl.cullFace(gl.BACK);gl.uniform4f(u.uOl,0,0,0,0);gl.drawArrays(gl.TRIANGLES,0,vao.kale.pn[2]);
  /* figürler: boya, sonra mürekkep çizgi (ters yüz) */
  kul('fig');gl.bindVertexArray(vao.fig.v);gl.cullFace(gl.BACK);for(const q of L)figur(uf_,q,0,K,p);gl.cullFace(gl.FRONT);for(const q of L)figur(uf_,q,1,K,p);gl.disable(gl.CULL_FACE);
  topCiz(S,K,0,0);
  /* ağ */
  agAdim(S.ball,dt);u=kul('ag');gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.uniform4f(u.uRn,.985,.955,.89,s>0?.92:.62);gl.bindVertexArray(vao.ag.v);if(ag.en>0||!ag.yz){gl.bindBuffer(gl.ARRAY_BUFFER,vao.ag.B[0]);gl.bufferSubData(gl.ARRAY_BUFFER,0,ag.p);ag.yz=1;}gl.drawElements(gl.TRIANGLES,vao.ag.n,gl.UNSIGNED_SHORT,0);gl.bindVertexArray(vao.agU.v);gl.drawElements(gl.TRIANGLES,vao.agU.n,gl.UNSIGNED_SHORT,0);
  /* top izi: kuru fırça şeridi */
  if(K.iz&&K.iz.length>2){const T=K.iz,m=Math.min(18,T.length),P=new Float32Array(m*6),Q=new Float32Array(m*6);let yol=0;for(let i=0;i<m;i++){const q=T[T.length-m+i],r=T[T.length-m+Math.min(m-1,i+1)],o=T[T.length-m+Math.max(0,i-1)],d=[r.wx-o.wx,r.wz-o.wz,r.wy-o.wy],c=nr(cr(d,sb(goz,[q.wx,q.wz,q.wy]))),k=i/(m-1),w=.13*k;yol+=i?Math.hypot(q.wx-o.wx,q.wy-o.wy):0;for(let j=0;j<2;j++){const z=j?1:-1,h=(i*2+j)*3;P[h]=q.wx+c[0]*w*z;P[h+1]=Math.max(.02,q.wz+c[1]*w*z);P[h+2]=q.wy+c[2]*w*z;Q[h]=k;Q[h+1]=yol;Q[h+2]=j;}}
    u=kul('duz');gl.uniform4f(u.uOl,3,0,0,0);gl.uniform4f(u.uRn,1,.96,.86,.85);gl.bindVertexArray(vao.iz.v);gl.bindBuffer(gl.ARRAY_BUFFER,vao.iz.B[0]);gl.bufferSubData(gl.ARRAY_BUFFER,0,P);gl.bindBuffer(gl.ARRAY_BUFFER,vao.iz.B[1]);gl.bufferSubData(gl.ARRAY_BUFFER,0,Q);gl.drawArrays(gl.TRIANGLE_STRIP,0,m*2);}
  gl.depthMask(true);gl.disable(gl.BLEND);gl.bindVertexArray(null);return true;}
/* topun yönelimi: dönüş vektöründen; yerde yuvarlanırken gittiği yoldan */
const TD={q:[0,0,0,1],x:null,y:null};
function topCiz(S,K,mod,dt){const b=S.ball,P=prg.top,u=P.u;gl.useProgram(P.p);const Rr=.11*1.38;
  if(mod===2&&dt>0){let w;if(TD.x!=null&&(b.z||0)<.06&&Math.hypot(b.x-TD.x,b.y-TD.y)<1.5){const vx=(b.x-TD.x)/dt,vy=(b.y-TD.y)/dt;w=[vy/Rr,0,-vx/Rr];}else w=[-(b.wx||0),-(b.om||0),-(b.wy||0)];const l=Math.hypot(...w),a=l*dt/2;if(l>.01){const k=Math.sin(a)/l,q=[w[0]*k,w[1]*k,w[2]*k,Math.cos(a)],r=TD.q,z=[q[3]*r[0]+q[0]*r[3]+q[1]*r[2]-q[2]*r[1],q[3]*r[1]-q[0]*r[2]+q[1]*r[3]+q[2]*r[0],q[3]*r[2]+q[0]*r[1]-q[1]*r[0]+q[2]*r[3],q[3]*r[3]-q[0]*r[0]-q[1]*r[1]-q[2]*r[2]],m=Math.hypot(...z);TD.q=z.map(v=>v/m);}TD.x=b.x;TD.y=b.y;}
  const [x,y,z,w]=TD.q;gl.uniformMatrix3fv(u.uDn,false,[1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w),2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w),2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y)]);
  if(mod===2){/* ortak değişkenler bu karede bir kez */const f=prg.fig;const V=gl.getUniform(f.p,f.u.uVP);gl.uniformMatrix4fv(u.uVP,false,V);gl.uniform1i(u.uGr,0);gl.uniform4f(u.uEk,cv.width,cv.height,K.dpr,S.t);gl.uniform3f(u.uMurek,.105,.085,.20);gl.uniform3fv(u.uGolge,(PAL[K.pal]||PAL.aksam).g);gl.uniform3fv(u.uGun,nr([-.60*K.s,.80,.42*K.s]));gl.uniform3fv(u.uBs,buf.bes);}
  gl.uniform4f(u.uKok,b.x,(b.z||0)+Rr,b.y,Rr);gl.bindVertexArray(vao.top.v);
  if(mod===2){gl.uniform4f(u.uOl,2,0,0,0);gl.drawArrays(gl.TRIANGLES,0,vao.top.n);return;}
  gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.uniform4f(u.uOl,0,0,0,0);gl.drawArrays(gl.TRIANGLES,0,vao.top.n);gl.cullFace(gl.FRONT);gl.uniform4f(u.uOl,1,1.16,0,0);gl.drawArrays(gl.TRIANGLES,0,vao.top.n);gl.disable(gl.CULL_FACE);}
function figur(u,q,mod,K,p){const {e,st,olc}=q,uzak=mod===2||q.px<K.uzak,on=uzak?'u_':'',R=H.par,k=e.kit;
  gl.uniform4fv(u.uB,st.B);gl.uniform4f(u.uKok,e.x,e.z||0,e.y,olc);gl.uniform4f(u.uOl,mod,(q.px<45?.75:1.25)/K.f,e.bld||1,st.faz);gl.uniform3fv(u.uKum,st.kum);
  if(mod!==2){gl.uniform3fv(u.uKenar,rk(p.u));const bt=K.krampon(e),no=Math.abs(e.num|0)%100,C=st.C||(st.C=new Float32Array(42)),ky=(k.shirt||'')+(k.trim||'')+(e.skin||'')+(e.hair||'')+(k.shorts||'');
    if(st.ck!==ky){st.ck=ky;const nr_=k.num||'#fff4dc';[e.skin,k.shirt,k.shorts,k.socks,bt.c[0],e.hair||'#222',e.hair||'#222',bt.c[2],e.isGK?(lum(k.shirt)>.6?'#ef5a3c':'#f7e7c4'):'#fff',k.trim||k.shirt,nr_,bt.c[1],bt.c[3]||bt.c[0],bt.c[5]||'#fff'].forEach((h,i)=>C.set(boya(h),i*3));if(Math.abs(lum(k.trim||k.shirt)-lum(k.shirt))<.02)C.set(boya(lum(k.shirt)>.5?'#2a2350':'#fbeecb'),27);}
    gl.uniform3fv(u.uR,C);gl.uniform4f(u.uD,k.pat||0,no>9?Math.floor(no/10):no,no%10,no?no>9?2:1:0);gl.uniform4f(u.uD2,bt.p||0,e.isGK?1:0,q.px,e.bd==='stub'?1:0);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,tex.no);gl.uniform1i(u.uNo,2);}
  const cz=(a,b)=>{const A=R[on+a],B=R[on+b];gl.drawElements(gl.TRIANGLES,B[0]+B[1]-A[0],gl.UNSIGNED_SHORT,A[0]*2);};
  if(e.isGK){cz('eldiven','kol');cz('bas','bas');}else cz('forma','bas');
  const sc=SAC[e.hs];if(sc)cz('sac_'+sc,'sac_'+sc);if(mod!==2&&!uzak&&SAK[e.bd]&&e.bd!=='stub'){const A=R['sak_'+SAK[e.bd]];gl.drawElements(gl.TRIANGLES,A[1],gl.UNSIGNED_SHORT,A[0]*2);}}
const lum=h=>{const c=rk(h);return c[0]*.3+c[1]*.59+c[2]*.11;},kon=(a,b)=>Math.abs(lum(a||'#888')-lum(b||'#888'));
return {kur,ciz,noDoku:()=>{if(gl&&!olu)try{noDoku();}catch(e){}},hazir:()=>!!gl&&!olu,neden:()=>neden,oldur:n=>{olu=true;neden=n||'kapatıldı';},ag,PAL,SAC,_durus:durus};
})();
