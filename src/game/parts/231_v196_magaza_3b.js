/* ================= v196: 3B krampon mağazası — gez, rafa yaklaş, eline al, renk seç, dene (küçük kale), satın al ================= */
/* Kendi küçük WebGL2 sahnesi: oda kodla kurulur (veri dosyası yok); futbolcu ve satıcı Ado3D.figur, kramponlar AdoKrampon ile çizilir.
   Deneme vuruşu oyunun kendi top fiziğini (fzCoz + fzAdim) ve şut formülünü (229 heroShoot) kullanır. Mağaza kapanınca ekran kartı belleği bırakılır.
   Oda: x −7…8, z −5,5 (arka duvar) … 5,5 (kapı), y yukarı. Yaw 0 = +z'ye bakar. */
const MZ={ac:false};
const MZ_K={X0:-7,X1:8,Z0:-5.5,Z1:5.5,H:3.4,top:[5.2,0.3],kz:-4.6,kw:1.2,kh:1.5};
const MZ_RAF=[
  {ad:'HIZ',duv:'a',x:[-6.05,-4.95,-3.85,-2.75],id:['kr2','kr_neon','kr_buz','kr_elite','kr_batim','kr_akis','kr_geo']},
  {ad:'KONTROL',duv:'a',x:[-1.15,-0.05,1.05],id:['kr3','kr_knit','kr_ikiyuz','kr_deri','kr_elitek']},
  {ad:'GÜÇ',duv:'s',x:[-3.3,-2.2],id:['kr_kamu','kr_guc','kr_alev','kr1']},
  {ad:'ZEMİN',duv:'s',x:[-0.3,0.8],id:['kr_sg','kr_ag','kr_tf']}];
const MZ_KAIDE=[['kr_krom',-3.3,-0.9],['kr_altin',-1.6,-0.9],['kr4',0.1,-0.9]];
const MZ_CAT=['ekipman','toparlanma','ekip','stil','arac','ev','lux'];
const MZ_IMZA=['#ffffff','#101114','#c9ced6','#8a1f2d','#e5202e','#ff5a1f','#ffb52b','#ffe14a','#4fd24a','#0f7a4a','#28d3c9','#2f9bff','#1f3fd1','#6a35d9','#ff5fa8','#d9b45a'];
function mzVar(){if(MZ.sup!=null)return MZ.sup;let ok=false;try{ok=!!(window.AdoKrampon&&window.Ado3D&&Ado3D.figur&&Ado3D.supported()&&document.createElement('canvas').getContext('webgl2'));}catch(e){}return MZ.sup=ok;}
const mzRgb=h=>{const n=parseInt(String(h||'#888888').slice(1),16)||0;return [(n>>16)/255,((n>>8)&255)/255,(n&255)/255];};

/* ---------- oda geometrisi: köşe = konum3 normal3 uv2 renk3 malzeme1 ---------- */
function mzOrgu(){const V=[],I=[];return {V,I,
  dort(p,u,v,n,c,m,r){const b=V.length/12;r=r||[0,0,1,1];for(const [s,t] of [[0,0],[1,0],[1,1],[0,1]])V.push(p[0]+u[0]*s+v[0]*t,p[1]+u[1]*s+v[1]*t,p[2]+u[2]*s+v[2]*t,n[0],n[1],n[2],r[0]+(r[2]-r[0])*s,r[3]+(r[1]-r[3])*t,c[0],c[1],c[2],m);I.push(b,b+1,b+2,b,b+2,b+3);},
  kutu(x,y,z,w,h,d,c,m){const a=x-w/2,b=x+w/2,e=y-h/2,f=y+h/2,g=z-d/2,k=z+d/2;m=m||0;
    this.dort([a,e,k],[w,0,0],[0,h,0],[0,0,1],c,m);this.dort([b,e,g],[-w,0,0],[0,h,0],[0,0,-1],c,m);this.dort([b,e,k],[0,0,-d],[0,h,0],[1,0,0],c,m);this.dort([a,e,g],[0,0,d],[0,h,0],[-1,0,0],c,m);this.dort([a,f,k],[w,0,0],[0,0,-d],[0,1,0],c,m);this.dort([a,e,g],[w,0,0],[0,0,d],[0,-1,0],c,m);},
  silin(x,y,z,r,h,c,m,n){n=n||28;const b=V.length/12;for(let i=0;i<=n;i++){const a=i/n*6.28319,s=Math.sin(a),k=Math.cos(a);V.push(x+s*r,y,z+k*r,s,0,k,i/n,0,...c,m,x+s*r,y+h,z+k*r,s,0,k,i/n,1,...c,m,x+s*r,y+h,z+k*r,0,1,0,.5+s*.5,.5+k*.5,...c,m);if(i<n){const q=b+i*3;I.push(q,q+3,q+4,q,q+4,q+1);}}
    const o=V.length/12;V.push(x,y+h,z,0,1,0,.5,.5,...c,m);for(let i=0;i<n;i++)I.push(o,b+i*3+2,b+i*3+5);}};}
const MZ_VS='#version 300 es\nlayout(location=0) in vec3 a;layout(location=1) in vec3 n;layout(location=2) in vec2 u;layout(location=3) in vec3 c;layout(location=4) in float m;uniform mat4 uVP,uM;out vec3 vW,vN,vC,vL;out vec2 vU;flat out int vm;void main(){vec4 w=uM*vec4(a,1.);vW=w.xyz;vL=a;vN=mat3(uM)*n;vU=u;vC=c;vm=int(m+.5);gl_Position=uVP*w;}';
const MZ_FS=`#version 300 es
precision highp float;in vec3 vW,vN,vC,vL;in vec2 vU;flat in int vm;uniform sampler2D uT;uniform vec3 uCam;uniform float uS;out vec4 o;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 n=normalize(vN),b=vC,v=normalize(uCam-vW);float al=1.,gl=0.;
 if(vm==2){o=vec4(b,1.);return;}
 if(vm==5){float d=length(vU-.5)*2.;o=vec4(0.,0.,0.,.42*pow(1.-min(d,1.),1.5)*vC.r);return;}
 if(vm==6){vec4 t=texture(uT,vU);o=vec4(t.rgb*1.05,1.);return;}
 if(vm==7){vec2 g=abs(fract(vU)-.5);vec2 w=fwidth(vU),k=clamp((.05+w-(.5-g))/max(w,1e-4),0.,1.)*clamp(.09/max(w,vec2(.09)),.35,1.);float l=max(k.x,k.y);if(l<.04)discard;o=vec4(vec3(.93),l*.72);return;}
 if(vm==8){vec2 g=vec2(vU.x*14.,vU.y*9.);vec2 c=floor(g),f=fract(g);float w=step(.2,f.x)*step(f.x,.8)*step(.25,f.y)*step(f.y,.75)*step(.45,h2(c))*step(vU.y,.35+.5*h2(vec2(floor(vU.x*5.),3.)));vec3 s=mix(vec3(.10,.09,.19),vec3(.03,.05,.12),vU.y);o=vec4(s+w*mix(vec3(1.,.75,.4),vec3(.6,.8,1.),h2(c+7.))*.55,1.);return;}
 if(vm==11){float d=length((vU-vec2(.5,.55))*vec2(1.3,1.));o=vec4(mix(vec3(.23,.27,.34),vec3(.035,.045,.065),smoothstep(0.,.62,d)),1.);return;}
 if(vm==12){o=vec4(vC,uS);return;}
 if(vm==1){vec2 p=vW.xz;float r=floor(p.x/.16);float k=p.y+h2(vec2(r,1.))*3.;vec2 id=vec2(r,floor(k/1.4));vec2 f=vec2(fract(p.x/.16),fract(k/1.4));float e=smoothstep(0.,.03,f.x)*smoothstep(1.,.97,f.x)*smoothstep(0.,.004,f.y);b*=(.78+.3*h2(id)+.16*(ns(vec2(p.x*46.,k*3.))-.5))*mix(.6,1.,e);gl=.35;}
 if(vm==4){float t=ns(vW.xz*42.)*.5+ns(vW.xz*130.)*.5;b*=.62+.7*t;float ln=step(abs(vW.z+4.6),.03);b=mix(b,vec3(.93),ln);}
 if(vm==9){float f=fract((abs(vN.x)>.5?vW.z:vW.x)/.11);b*=mix(.34,1.,smoothstep(0.,.14,f)*smoothstep(1.,.86,f))*(.86+.2*ns(vec2(floor((vW.x+vW.z)/.11)*3.,vW.y*5.)));}
 float led=0.;if(vm==13)led=max(exp(-(1.495-vW.y)*3.2)*step(vW.y,1.5),exp(-(2.115-vW.y)*3.2)*step(vW.y,2.12)*step(1.56,vW.y));
 if(vm==3)b=texture(uT,vU).rgb;
 if(vm==10){vec3 q=normalize(vL);float t=1.618034,d=0.;for(int i=0;i<3;i++){vec3 s=i==0?q.xyz:i==1?q.yzx:q.zxy;s=abs(s);d=max(d,dot(s,normalize(vec3(0.,1.,t))));}b=mix(vec3(.95),vec3(.09,.10,.13),smoothstep(.945,.955,d));gl=.3;}
 vec3 L=mix(vec3(.30,.31,.35),vec3(.47,.49,.55),n.y*.5+.5);
 for(int i=0;i<6;i++){vec3 p=vec3(-5.+float(i%3)*4.9,3.3,i<3?-2.6:2.6),d=p-vW;float l2=dot(d,d);d/=sqrt(l2);float s=max(dot(n,d),0.)*2.35/(1.+l2*.55);L+=s*vec3(1.,.965,.90);if(gl>0.){vec3 r=reflect(-v,n);L+=pow(max(dot(r,d),0.),60.)*gl*4.;}}
 float ao=vm==1||vm==4?smoothstep(-.05,.55,min(min(vW.x+7.,8.-vW.x),min(vW.z+5.5,5.5-vW.z)))*.35+.65:smoothstep(-.1,.4,vW.y)*.25+.75;
 L+=led*vec3(1.15,1.1,1.);vec3 c=b*L*ao;c=c/(1.+max(max(c.r,c.g),c.b)*.12);o=vec4(c,al);}`;

/* ---------- tabela, etiket ve pano dokusu ---------- */
function mzAtlas(){
  const cv=document.createElement('canvas');cv.width=cv.height=2048;const c=cv.getContext('2d'),R={},p=G.p;c.fillStyle='#10151d';c.fillRect(0,0,2048,2048);
  const yaz=(t,x,y,w,px,wt,al)=>{c.font=`${wt||800} ${px}px Barlow,"Segoe UI",system-ui,sans-serif`;c.textAlign=al||'left';while(px>12&&c.measureText(t).width>w){px-=2;c.font=`${wt||800} ${px}px Barlow,"Segoe UI",system-ui,sans-serif`;}c.fillText(t,x,y);};
  const yer=(k,x,y,w,h)=>{R[k]=[x/2048,y/2048,(x+w)/2048,(y+h)/2048];};
  /* fiyat etiketleri: 8 sütun 256×96 */
  SHOP.krampon.items.forEach((it,i)=>{const x=(i%8)*256,y=(i>>3)*96,id=it[0],own=!!p.up[id],st=own?0:krStok(id),ind=!own&&krInd()===id;yer('t_'+id,x,y,256,96);
    c.fillStyle=ind?'#e5202e':own?'#17442c':'#f4f5f7';c.fillRect(x,y,256,96);c.fillStyle=ind||own?'#ffffff':'#151a22';yaz(it[1].replace(/^(Bağcıksız|Halı saha|Islak zemin|Hız serisi|Güç serisi|Kontrol serisi|Yüksek bilek|Suni çim|Sınırlı) · /,''),x+12,y+38,232,28);
    c.font='700 30px Barlow,system-ui';yaz(own?(krOf().id===id?'Ayağında':'Senin'):st?`${st} hafta sonra`:(ind?'%20 · ':'')+money(krFiyat(id)),x+12,y+78,232,32,700);});
  /* tabelalar */
  [['HIZ','#ff5a1f'],['KONTROL','#2f9bff'],['GÜÇ','#e5202e'],['ZEMİN','#4fd24a'],['DENEME SAHASI','#4fd24a'],['KASA','#ffb52b']].forEach(([t,r],i)=>{const x=(i%4)*512,y=300+(i>>2)*132;yer('s_'+t,x,y,512,128);c.fillStyle='#0d1117';c.fillRect(x,y,512,128);c.fillStyle=r;c.fillRect(x,y,12,128);c.fillStyle='#fff';yaz(t,x+40,y+88,456,76,900);});
  yer('logo',0,570,1024,150);c.fillStyle='#0d1117';c.fillRect(0,570,1024,150);c.fillStyle='#fff';yaz('KRAMPON EVİ',512,672,980,112,900,'center');c.fillStyle='#ffb52b';c.fillRect(262,694,500,8);
  /* ürün panoları */
  MZ.pano.forEach((k,i)=>{const x=(i%4)*512,y=740+(i>>2)*652,cat=MZ.sh[k];yer('p_'+k,x,y,508,640);const g=c.createLinearGradient(x,y,x,y+640);g.addColorStop(0,'#26303e');g.addColorStop(1,'#121820');c.fillStyle=g;c.fillRect(x,y,508,640);c.fillStyle='#fff';yaz(cat.n,x+28,y+70,450,54,900);c.fillStyle='#ffb52b';c.fillRect(x+28,y+88,90,7);
    cat.items.filter(v160Vis).slice(-3).forEach((it,j)=>{const yy=y+118+j*172;c.fillStyle='rgba(255,255,255,.93)';c.beginPath();c.roundRect?c.roundRect(x+24,yy,460,160,14):c.rect(x+24,yy,460,160);c.fill();
      try{let s=itemIll(k,it[6]||{});const a=s.indexOf('<svg');if(a>=0){s=s.slice(a,s.lastIndexOf('</svg>')+6);if(!/xmlns=/.test(s.slice(0,300)))s=s.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"');const vb=/viewBox="([\d.\- ]+)"/.exec(s),q=vb?vb[1].split(' ').map(Number):[0,0,164,80];s=s.replace('<svg',`<svg width="${q[2]*3}" height="${q[3]*3}"`);
        const im=new Image();im.onload=()=>{const f=Math.min(220/q[2],146/q[3]),w=q[2]*f,h=q[3]*f;c.drawImage(im,x+34+(220-w)/2,yy+7+(146-h)/2,w,h);MZ.atYeni=1;};im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);}}catch(e){}
      c.fillStyle='#1b222c';const ws=it[1].split(' ');let l='',n=0;for(const wd of ws){if((l+wd).length>15&&l){yaz(l.trim(),x+268,yy+48+n*32,206,27,700);l='';if(++n>2)break;}l+=wd+' ';}if(n<3)yaz(l.trim(),x+268,yy+48+n*32,206,27,700);});});
  return {cv,R};}

/* ---------- sahne ---------- */
function mzKur(){
  const K=MZ_K,gl=MZ.gl,A=MZ.at,R=A.R,m=mzOrgu(),t=mzOrgu(),koyu=[.10,.115,.14],ahsap=[.50,.36,.25],beyaz=[.86,.87,.88],gri=[.30,.33,.38],isik=[1.25,1.2,1.08];
  MZ.dur=[];MZ.eng=[];const D=MZ.dur,E=MZ.eng,golge=(x,y,z,w,d,k)=>t.dort([x-w/2,y,z+d/2],[w,0,0],[0,0,-d],[0,1,0],[k||1,0,0],5);
  /* zemin, tavan, duvarlar */
  m.dort([K.X0,0,K.Z1],[15,0,0],[0,0,-11],[0,1,0],[.55,.42,.31],1);m.dort([K.X0,K.H,K.Z0],[15,0,0],[0,0,11],[0,-1,0],[.16,.17,.2],0);
  m.dort([K.X0,0,K.Z0],[15,0,0],[0,K.H,0],[0,0,1],[.30,.24,.2],9);m.dort([K.X0,0,K.Z1],[0,0,-11],[0,K.H,0],[1,0,0],[.30,.24,.2],9);
  m.dort([K.X1,0,K.Z0],[0,0,11],[0,K.H,0],[-1,0,0],[.62,.64,.67],0);
  m.dort([K.X1,0,K.Z1],[-6,0,0],[0,K.H,0],[0,0,-1],[.62,.64,.67],0);m.dort([-2.2,0,K.Z1],[-4.8,0,0],[0,K.H,0],[0,0,-1],[.62,.64,.67],0);m.dort([2,2.5,K.Z1],[-4.2,0,0],[0,.9,0],[0,0,-1],koyu,0);
  m.dort([2,0,K.Z1+.02],[-4.2,0,0],[0,2.5,0],[0,0,-1],beyaz,8);for(const x of [2,.62,-.82,-2.2])m.kutu(x,1.25,K.Z1,.07,2.5,.08,koyu);m.kutu(-.1,1.05,K.Z1-.06,.03,.5,.05,beyaz);m.kutu(-.1,.02,K.Z1-.6,1.6,.03,.8,[.13,.14,.16]);
  for(const z of [-2.6,2.6])for(let i=0;i<3;i++)m.kutu(-5+i*4.9,K.H-.03,z,2.6,.05,.16,isik,2);
  m.dort([-3.1,2.62,K.Z0+.03],[4.1,0,0],[0,.6,0],[0,0,1],beyaz,6,R.logo);
  /* raflar */
  for(const S of MZ_RAF){const a=S.duv==='a',n=S.x.length,b=S.x[0]-.55,u=S.x[n-1]+.55,g=u-b,o=(b+u)/2;
    if(a)m.kutu(o,1.27,K.Z0+.04,g,2.0,.06,[.52,.55,.6],13);else m.kutu(K.X0+.04,1.27,o,.06,2.0,g,[.52,.55,.6],13);
    [.94,1.56].forEach((y,si)=>{if(a){m.kutu(o,y-.02,K.Z0+.26,g,.04,.44,beyaz);m.kutu(o,y+.555,K.Z0+.1,g-.1,.025,.03,isik,2);m.kutu(o,y-.05,K.Z0+.485,g,.1,.015,[.2,.22,.26]);}else{m.kutu(K.X0+.26,y-.02,o,.44,.04,g,beyaz);m.kutu(K.X0+.1,y+.555,o,.03,.025,g-.1,isik,2);m.kutu(K.X0+.485,y-.05,o,.015,.1,g,[.2,.22,.26]);}
      S.x.forEach((q,i)=>{const id=S.id[si*n+i];if(!id)return;const x=a?q:K.X0+.27,z=a?K.Z0+.27:q;D.push({tur:'kr',id,x,y,z,yaw:a?1.95:1.95+Math.PI/2,dx:a?0:1,dz:a?1:0});golge(x,y+.004,z,a?.5:.32,a?.32:.5,1);
        if(a)m.dort([q-.17,y-.112,K.Z0+.495],[.34,0,0],[0,.127,0],[0,0,1],beyaz,6,R['t_'+id]);else m.dort([K.X0+.495,y-.112,q+.17],[0,0,-.34],[0,.127,0],[1,0,0],beyaz,6,R['t_'+id]);});});
    if(a){m.dort([b,2.2,K.Z0+.09],[1,0,0],[0,.25,0],[0,0,1],beyaz,6,R['s_'+S.ad]);m.kutu(o,.42,K.Z0+.24,g,.84,.42,[.16,.18,.21]);E.push([b-.05,u+.05,K.Z0,K.Z0+.55]);}
    else{m.dort([K.X0+.09,2.2,u],[0,0,-1],[0,.25,0],[1,0,0],beyaz,6,R['s_'+S.ad]);m.kutu(K.X0+.24,.42,o,.42,.84,g,[.16,.18,.21]);E.push([K.X0,K.X0+.55,b-.05,u+.05]);}}
  /* vitrin kaideleri */
  for(const [id,x,z] of MZ_KAIDE){m.silin(x,0,z,.34,.92,[.15,.17,.2],0);m.silin(x,.92,z,.37,.035,isik,2);m.silin(x,.955,z,.36,.02,beyaz,0);golge(x,.98,z,.55,.55,1);golge(x,.006,z,1.3,1.3,.9);m.dort([x-.2,.62,z+.345],[.4,0,0],[0,.15,0],[0,0,1],beyaz,6,R['t_'+id]);D.push({tur:'kr',id,x,y:.976,z,yaw:0,don:1,dx:0,dz:1});E.push([x-.36,x+.36,z-.36,z+.36]);}
  /* deneme sahası: halı, kale, file, yastıklı duvar */
  const kx=K.top[0];m.dort([2.5,.012,1.5],[5.48,0,0],[0,0,-6.98],[0,1,0],[.16,.42,.17],4);m.kutu(2.47,.05,-2,.06,.1,7,beyaz);m.kutu(5.24,.05,1.53,5.5,.1,.06,beyaz);m.kutu(5.24,1.1,K.Z0+.05,5.5,2.2,.08,[.10,.23,.16]);m.dort([4.2,2.35,K.Z0+.1],[2,0,0],[0,.5,0],[0,0,1],beyaz,6,R['s_DENEME SAHASI']);
  const kz=K.kz,ks=(x,z,h)=>m.silin(x,0,z,.04,h,[.95,.95,.96],0,10);ks(kx-K.kw-.04,kz,K.kh+.08);ks(kx+K.kw+.04,kz,K.kh+.08);m.kutu(kx,K.kh+.04,kz,K.kw*2+.16,.08,.08,[.95,.95,.96]);for(const s of [-1,1]){m.kutu(kx+s*(K.kw+.04),.03,kz-.36,.05,.05,.72,beyaz);}m.kutu(kx,.03,kz-.72,K.kw*2+.12,.05,.05,beyaz);
  t.dort([kx-K.kw,0,kz-.72],[K.kw*2,0,0],[0,K.kh,.35],[0,0,1],beyaz,7,[0,0,24,15]);for(const s of [-1,1])t.dort([kx+s*K.kw,0,kz-.72],[0,0,.72],[0,K.kh,0],[1,0,0],beyaz,7,[0,0,7,15]);t.dort([kx-K.kw,K.kh,kz-.37],[K.kw*2,0,0],[0,0,.37],[0,1,0],beyaz,7,[0,0,24,4]);
  E.push([kx-K.kw-.2,kx+K.kw+.2,K.Z0,kz+.15]);D.push({tur:'sut',ad:'Deneme sahası',x:kx,y:.9,z:.6,r:1.7});
  /* kasa ve satıcı */
  m.kutu(-5.1,.5,3.6,2.4,1,.55,ahsap,9);m.kutu(-5.1,1.02,3.6,2.5,.05,.65,beyaz);m.kutu(-5.75,1.17,3.62,.34,.24,.05,koyu);m.kutu(-5.75,1.17,3.592,.3,.2,.01,[.35,.6,.95],2);m.dort([-4.6,.6,3.315],[-1,0,0],[0,.25,0],[0,0,-1],beyaz,6,R['s_KASA']);E.push([-6.4,-3.8,3.2,4.0]);golge(-5.1,.006,3.6,3.2,1.3,.9);
  D.push({tur:'satici',ad:'Satıcı',x:-5.1,y:1.3,z:3.3,r:1.6});
  /* oturma bankı */
  m.kutu(.6,.42,2.1,1.5,.1,.42,[.42,.12,.14]);for(const x of [-.05,1.25])m.kutu(x,.19,2.1,.06,.38,.36,gri);E.push([-.2,1.4,1.85,2.35]);golge(.6,.006,2.1,1.9,.9,.9);
  /* ürün panoları */
  const P=[[K.X1,2.35,1],[K.X1,3.5,1],[K.X1,4.65,1],[6.9,K.Z1,0],[5.7,K.Z1,0],[4.5,K.Z1,0],[3.3,K.Z1,0]];
  MZ.pano.forEach((k,i)=>{const [x,z,y]=P[i];if(y){m.kutu(x-.03,1.5,z,.05,1.36,1.08,koyu);m.dort([x-.06,.85,z-.5],[0,0,1],[0,1.3,0],[-1,0,0],beyaz,6,R['p_'+k]);}else{m.kutu(x,1.5,z-.03,1.08,1.36,.05,koyu);m.dort([x+.5,.85,z-.06],[-1,0,0],[0,1.3,0],[0,0,-1],beyaz,6,R['p_'+k]);}
    D.push({tur:'pano',k,ad:MZ.sh[k].n,x:y?x-.1:x,y:1.4,z:y?z:z-.1,r:1.6});});
  D.push({tur:'kapi',ad:'Kapı',x:-.1,y:1.2,z:K.Z1-.1,r:1.1});
  const yuk=(q)=>{const va=gl.createVertexArray();gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(q.V),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(q.I),gl.STATIC_DRAW);[[0,3,0],[1,3,12],[2,2,24],[3,3,32],[4,1,44]].forEach(a=>{gl.enableVertexAttribArray(a[0]);gl.vertexAttribPointer(a[0],a[1],gl.FLOAT,false,48,a[2]);});gl.bindVertexArray(null);return {va,n:q.I.length};};
  MZ.oda=yuk(m);MZ.say=yuk(t);
  /* hareketli küçük parçalar: top, yer gölgesi, nişan halkası, inceleme altlığı */
  {const q=mzOrgu(),N=14,M=20;for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){const a=i/N*Math.PI,b=j/M*6.28319,x=Math.sin(a)*Math.cos(b),y=Math.cos(a),z=Math.sin(a)*Math.sin(b);q.V.push(x*.11,y*.11,z*.11,x,y,z,0,0,1,1,1,10);if(i<N&&j<M){const k=i*(M+1)+j;q.I.push(k,k+1,k+M+2,k,k+M+2,k+M+1);}}MZ.top3=yuk(q);}
  {const q=mzOrgu();q.dort([-.5,0,.5],[1,0,0],[0,0,-1],[0,1,0],[1,0,0],5);MZ.glg=yuk(q);}
  {const q=mzOrgu(),N=36;for(let i=0;i<=N;i++){const a=i/N*6.28319,c=Math.cos(a),s=Math.sin(a);q.V.push(c*.1,s*.1,0,0,0,1,0,0,1,.85,.2,12,c*.135,s*.135,0,0,0,1,0,0,1,.85,.2,12);if(i<N)q.I.push(i*2,i*2+1,i*2+3,i*2,i*2+3,i*2+2);}MZ.halka=yuk(q);}
  {const q=mzOrgu();q.silin(0,-.05,0,.24,.05,[.2,.22,.26],0,40);q.dort([-.24,.002,.2],[.48,0,0],[0,0,-.4],[0,1,0],[1.3,0,0],5);MZ.altlik=yuk(q);}
  {const q=mzOrgu();q.dort([-1,-1,0],[2,0,0],[0,2,0],[0,0,1],[1,1,1],11);MZ.arka=yuk(q);}}
function mzDoku(){const gl=MZ.gl;if(!MZ.tex)MZ.tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,MZ.tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,MZ.at.cv);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  const x=gl.getExtension('EXT_texture_filter_anisotropic');if(x)gl.texParameterf(gl.TEXTURE_2D,x.TEXTURE_MAX_ANISOTROPY_EXT,4);}
function mzEtiket(){MZ.at=mzAtlas();MZ.atYeni=1;}

/* ---------- açılış / kapanış ---------- */
function mzPal(f){const L=f.L||{},c=mzRgb(f.c),sk=L.sk?hex01(L.sk):[.85,.66,.52],hr=L.hc?hex01(L.hc):[.1,.08,.06],mx=(a,b,t)=>a.map((q,i)=>q+(b[i]-q)*t);
  return new Float32Array([].concat(c,f.s,f.t,sk,hr,[.1,.1,.1],sk,f.y,[.07,.07,.08],mx(c,[0,0,0],.3),[.22,.13,.06],mx(sk,[.62,.28,.27],.3)));}
function mzAc(){
  if(MZ.ac||!isPl())return;if(!mzVar()){toast('Bu cihazda 3B mağaza açılamıyor; liste görünümünü kullan');return;}
  const w=document.createElement('div');w.id='mgz';w.className='mgz';w.innerHTML=`<canvas class="mgz-c"></canvas>
   <div class="mgz-ust"><button class="mgz-x" data-m="geri" aria-label="Mağazadan çık">✕</button><b class="mgz-ad">Krampon Evi</b><span class="mgz-par"></span></div>
   <div class="mgz-joy" hidden><i></i></div><div class="mgz-ip"></div><div class="mgz-dug"></div><div class="mgz-pan" hidden></div><div class="mgz-guc" hidden><i></i></div><div class="mgz-yuk">Mağaza hazırlanıyor…</div>`;
  document.body.appendChild(w);const cv=w.querySelector('canvas'),gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!gl){w.remove();MZ.sup=false;toast('Bu cihazda 3B mağaza açılamıyor; liste görünümünü kullan');return;}
  const p=G.p,L=lookNow(p.age)||{},cl=CLUBS[G.club]||{c1:'#30508a'},K=krOf();
  Object.assign(MZ,{ac:true,w,cv,gl,sh:shopFor(),x:-1.5,z:2.6,yaw:Math.PI,cyaw:Math.PI-.08,cp:.13,hiz:0,mw:0,rw:0,ta:0,tb:0,tr:0,vx:0,vz:0,tus:{},joy:null,bak:null,mod:'gez',giy:null,t0:performance.now(),t:0,oy:null,lookT:0,dpr:Math.min(window.devicePixelRatio||1,window.innerWidth<900?1.6:1.75),ort:16,kare:0,son:0,top:null,ns:null,sum:[],sec:null});
  MZ.pano=MZ_CAT.filter(k=>MZ.sh[k]&&MZ.sh[k].items.some(v160Vis)).slice(0,7);
  MZ.ben={L,pal:mzPal({L,c:cl.c1||'#30508a',s:[.08,.09,.11],t:[.93,.93,.95],y:[.95,.95,.95]}),hs:L.hs!=null&&F3_HS[L.hs]!=null?F3_HS[L.hs]:1,h:clamp(L.cm||PL().cm||181,160,205)};
  MZ.sat={pal:mzPal({L:{sk:'#c99b77',hc:'#2a1d14'},c:'#1b1f27',s:[.12,.13,.16],t:[.08,.08,.09],y:[1,.7,.17]}),hs:1,h:178};
  try{
    MZ.prg=AdoKrampon.prg(gl,MZ_VS,MZ_FS);MZ.kr=AdoKrampon.cizici(gl);MZ.fig=Ado3D.figur(gl);
    MZ.fig.isik({sun:[.95,.92,.86],as:[.52,.54,.60],ag:[.30,.28,.26],dir:[.30,.86,.41],l2:[-.6,.5,.62],c2:[.30,.30,.32],l3:[.2,.45,-.87],c3:[.34,.34,.38]});
    MZ.at=mzAtlas();mzKur();mzDoku();
  }catch(e){console.warn('mağaza',e);mzKapat();MZ.sup=false;toast('3B mağaza açılamadı; liste görünümünü kullan');return;}
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();if(MZ.ac){mzKapat();toast('3B mağaza kapandı; yeniden açabilirsin');}});
  mzOlay();mzBoy();mzArayuz();try{document.activeElement&&document.activeElement.blur();}catch(e){}
  document.documentElement.classList.add('mgz-on');MZ.raf=requestAnimationFrame(mzKare);
  try{if(typeof fkUyanik==='function')fkUyanik(true);}catch(e){}}
function mzKapat(){if(!MZ.ac)return;MZ.ac=false;cancelAnimationFrame(MZ.raf);for(const [o,e,f,c] of MZ.din||[])o.removeEventListener(e,f,c);MZ.din=[];
  try{const x=MZ.gl.getExtension('WEBGL_lose_context');if(x)x.loseContext();}catch(e){}if(MZ.w)MZ.w.remove();for(const k of ['w','cv','gl','fig','kr','prg','at','oda','say','top3','glg','halka','altlik','arka','tex','dur','eng','sh','ben','sat'])MZ[k]=null;
  document.documentElement.classList.remove('mgz-on');try{render();}catch(e){}}
function mzBoy(){const w=MZ.w.clientWidth||innerWidth,h=MZ.w.clientHeight||innerHeight;MZ.gw=w;MZ.gh=h;const W=Math.round(w*MZ.dpr),H=Math.round(h*MZ.dpr);if(MZ.cv.width!==W||MZ.cv.height!==H){MZ.cv.width=W;MZ.cv.height=H;}}

/* ---------- girdi ---------- */
function mzOlay(){const on=(o,e,f,c)=>{o.addEventListener(e,f,c);MZ.din.push([o,e,f,c]);};MZ.din=[];const cv=MZ.cv,P=new Map();let cim=0;
  on(cv,'pointerdown',e=>{if(!MZ.ac)return;e.preventDefault();try{cv.setPointerCapture(e.pointerId);}catch(_){}const q={x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:performance.now(),d:0,k:'bak'};P.set(e.pointerId,q);
    if(MZ.mod==='sut'){if(!MZ.top.v&&!MZ.vur){q.k='nisan';MZ.ns={g:0};mzNisan(q.x,q.y);}return;}
    if(MZ.mod==='gez'&&e.pointerType!=='mouse'&&q.x<MZ.gw*.5&&q.y>MZ.gh*.35&&!MZ.joy){q.k='joy';MZ.joy={x:0,y:0,x0:q.x,y0:q.y};const j=MZ.w.querySelector('.mgz-joy');j.hidden=false;j.style.left=q.x+'px';j.style.top=q.y+'px';j.firstChild.style.transform='';}
    if(P.size===2){const a=[...P.values()];cim=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);}});
  on(cv,'pointermove',e=>{const q=P.get(e.pointerId);if(!q)return;const dx=e.clientX-q.x,dy=e.clientY-q.y;q.x=e.clientX;q.y=e.clientY;q.d+=Math.abs(dx)+Math.abs(dy);
    if(q.k==='nisan'){mzNisan(q.x,q.y);return;}
    if(q.k==='joy'){let x=(q.x-q.x0)/52,y=(q.y-q.y0)/52;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}MZ.joy.x=x;MZ.joy.y=y;MZ.w.querySelector('.mgz-joy').firstChild.style.transform=`translate(${x*36}px,${y*36}px)`;return;}
    if(MZ.mod==='incele'){if(P.size===2){const a=[...P.values()],m=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(cim)MZ.ie.u=clamp(MZ.ie.u*cim/(m||1),.42,1.15);cim=m;return;}MZ.ie.yaw+=dx*.011;MZ.ie.el=clamp(MZ.ie.el+dy*.009,-1.25,1.35);MZ.ie.oto=0;return;}
    if(MZ.mod==='gez'){MZ.cyaw-=dx*.0062;MZ.cp=clamp(MZ.cp+dy*.0045,-.12,.72);MZ.lookT=MZ.t;}});
  const bit=e=>{const q=P.get(e.pointerId);if(!q)return;P.delete(e.pointerId);cim=0;if(q.k==='joy'){MZ.joy=null;MZ.w.querySelector('.mgz-joy').hidden=true;}
    if(q.k==='nisan'){if(e.type==='pointercancel'){MZ.ns=null;return;}mzVur();return;}
    if(MZ.mod==='gez'&&e.type==='pointerup'&&q.d<10&&performance.now()-q.t<350)mzDokun(q.x,q.y);};
  on(cv,'pointerup',bit);on(cv,'pointercancel',bit);on(cv,'wheel',e=>{e.preventDefault();if(MZ.mod==='incele')MZ.ie.u=clamp(MZ.ie.u*(1+e.deltaY*.001),.42,1.15);},{passive:false});on(cv,'contextmenu',e=>e.preventDefault());
  on(window,'resize',()=>{if(MZ.ac)mzBoy();});
  const yon={ArrowUp:'i',KeyW:'i',ArrowDown:'g',KeyS:'g',ArrowLeft:'s',KeyA:'s',ArrowRight:'r',KeyD:'r',ShiftLeft:'k',ShiftRight:'k'};
  on(window,'keydown',e=>{if(!MZ.ac||e.ctrlKey||e.metaKey||e.altKey)return;if(!$('#modal').hidden)return;if(e.key==='Tab'||(e.key==='Enter'&&document.activeElement&&document.activeElement.closest&&document.activeElement.closest('.mgz')))return;e.stopImmediatePropagation();
    if(e.key==='Escape'){e.preventDefault();mzGeri();return;}const y=yon[e.code];if(y){e.preventDefault();MZ.tus[y]=1;return;}
    if((e.key==='Enter'||e.key===' '||e.code==='KeyE')&&!e.repeat){e.preventDefault();if(MZ.mod==='gez'&&MZ.yakin&&MZ.yakin[0])mzEtkiles(MZ.yakin[0]);}},true);
  on(window,'keyup',e=>{const y=yon[e.code];if(y)MZ.tus[y]=0;},true);on(window,'blur',()=>{MZ.tus={};});
  on(MZ.w,'click',e=>{const b=e.target.closest('[data-m]');if(b){e.stopPropagation();mzTik(b);return;}if(MZ.mod==='liste'&&e.target.closest('[data-act]'))setTimeout(()=>{if(MZ.ac&&MZ.mod==='liste'){mzListe(MZ.lk,true);mzPara();}},40);});}
function mzGeri(){if(MZ.mod==='gez')mzKapat();else if(MZ.mod==='sut'&&MZ.dnId)mzIncele(MZ.dnId);else mzMod('gez');}
function mzMod(m){MZ.mod=m;MZ.joy=null;MZ.tus={};MZ.w.querySelector('.mgz-joy').hidden=true;MZ.w.querySelector('.mgz-guc').hidden=true;if(m!=='sut'){MZ.top=null;MZ.vur=null;MZ.ns=null;}if(m==='gez')MZ.dnId=null;mzArayuz();}

/* ---------- arayüz ---------- */
const mzPara=()=>{const e=MZ.w&&MZ.w.querySelector('.mgz-par');if(e)e.textContent=money(G.p.money);};
function mzTas(){return MZ.giy?krTasId(MZ.giy.id,MZ.giy.r):krTas();}
function mzArayuz(){const w=MZ.w,pan=w.querySelector('.mgz-pan'),ip=w.querySelector('.mgz-ip');mzPara();w.dataset.mod=MZ.mod;MZ.yk='';
  w.querySelector('.mgz-ad').textContent=MZ.mod==='sut'?'Deneme sahası':'Krampon Evi';if(MZ.mod==='gez'||MZ.mod==='sut')pan.hidden=true;
  if(MZ.mod==='gez')ip.textContent=MZ.gezdi?'':matchMedia('(pointer:coarse)').matches?'Solda sürükle: yürü · Sağda sürükle: bak · Ürüne dokun: incele':'W A S D: yürü · Shift: koş · Fareyle sürükle: bak · Ürüne tıkla: incele';
  else if(MZ.mod==='sut')ip.textContent='Kaleye bas, basılı tut: güç dolar. Nişanı ayarla ve bırak.';else ip.textContent='';
  if(MZ.mod==='sut')mzSutUI();else if(MZ.mod!=='gez')w.querySelector('.mgz-dug').innerHTML='';}
function mzEtkiles(d){MZ.gezdi=1;if(d.tur==='kr')mzIncele(d.id);else if(d.tur==='pano')mzListe(d.k);else if(d.tur==='satici')mzSatici();else if(d.tur==='sut')mzDene(null);else if(d.tur==='kapi')mzKapat();}
const MZ_SIRA=()=>MZ_RAF.flatMap(r=>r.id).concat(MZ_KAIDE.map(k=>k[0]));
function mzIncele(id){MZ.sec=id;MZ.ie={yaw:MZ.ie&&MZ.mod==='incele'?MZ.ie.yaw:1.95,el:.16,u:.62,oto:1};mzMod('incele');mzPanel();}
function mzPanel(){const id=MZ.sec,p=G.p,K=krOf(),own=!!p.up[id],on=K.id===id&&!MZ.giy,E=KR_E[id],cur=K.id&&K.id!==id?KR_E[K.id]:null,it=krIt(id),r=krSec(id),st=own?0:krStok(id),fy=krFiyat(id),pan=MZ.w.querySelector('.mgz-pan'),om=krOm(id),sc=pan.querySelector('.mgz-ic'),y0=sc&&MZ.panK===id?sc.scrollTop:0;MZ.panK=id;
  const oz=K.oz||{},ozl=AdoKrampon.KAT[id].ozel&&!!K.oz,imza=AdoKrampon.KAT[id].ozel&&own?`<div class="mgz-imza">${[['c','Üst yüzey'],['a','Vurgu'],['p','Taban']].map(([k,t])=>`<div><span>${t}</span>${MZ_IMZA.map(h=>`<button data-m="imza" data-k="${k}" data-h="${h}" aria-pressed="${oz[k]===h}" aria-label="${t} rengi ${h}" style="background:${h}"></button>`).join('')}</div>`).join('')}</div>`:'';
  pan.innerHTML=`<div class="mgz-ic"><div class="mgz-bas"><button data-m="onc" aria-label="Önceki krampon">‹</button><h3>${esc(it[1])}</h3><button data-m="snr" aria-label="Sonraki krampon">›</button></div>
    <p>${esc(it[2])}</p>${krBar(E,cur)}<small>${krEk(E)}${own?` · Kalan ömür %${Math.round(om*100)}`:''}</small>${cur?`<small class="mgz-kr">Parantez içi: ayağındaki ${esc(krIt(K.id)[1])} ile farkı.</small>`:''}
    <div class="kr-rnk">${AdoKrampon.KAT[id].renk.map((R,i)=>`<button data-m="renk" data-i="${i}" aria-pressed="${i===r&&!ozl}" aria-label="${esc(R[0])}" style="background:linear-gradient(135deg,${R[1]} 0 50%,${R[2]} 50% 76%,${R[3]} 76%)"></button>`).join('')}<small>${ozl?'Kendi tasarımın':esc((AdoKrampon.KAT[id].renk[r]||[''])[0])}</small></div>${imza}</div>
    <div class="mgz-alt">${own?(on?'<span class="mgz-et">Ayağında</span>':'<button class="mgz-b ana" data-m="giy">Giy</button>'):st?`<span class="mgz-et">Yeni parti ${st} hafta sonra</span>`:`<button class="mgz-b ana" data-m="al" ${p.money<fy?'disabled':''}>${p.money<fy?'Paran yetmiyor · ':'Satın al · '}${money(fy)}</button>`}
    ${own&&om<0.7?`<button class="mgz-b" data-m="yeni" ${p.money<krYenF(id)?'disabled':''}>Yeni çift · ${money(krYenF(id))}</button>`:''}<button class="mgz-b" data-m="dene">Giy ve dene</button></div>`;pan.hidden=false;const q=pan.querySelector('.mgz-ic');if(q)q.scrollTop=y0;}
function mzTik(b){const m=b.dataset.m,id=MZ.sec;
  if(m==='geri')mzGeri();else if(m==='et'){const d=MZ.yakin&&MZ.yakin[+b.dataset.i];if(d)mzEtkiles(d);}
  else if(m==='renk'){const i=+b.dataset.i;if(G.p.up[id]){krOf().r[id]=i;if(AdoKrampon.KAT[id].ozel)krOf().oz=null;if(krOf().id===id)krGiy(id,i);else save();}else KRV[id]=i;mzPanel();}
  else if(m==='imza'){const K=krOf(),t=krTasId(id);K.oz=K.oz||{c:t.c[0],a:t.c[1],p:t.c[2]};K.oz[b.dataset.k]=b.dataset.h;if(K.id===id)krGiy(id);else save();mzPanel();}
  else if(m==='onc'||m==='snr'){const S=MZ_SIRA(),i=S.indexOf(id);mzIncele(S[(i+(m==='snr'?1:S.length-1))%S.length]);}
  else if(m==='al'){buyItem('krampon',id);MZ.giy=null;mzPara();mzEtiket();mzPanel();}
  else if(m==='giy'){if(krGiy(id)){MZ.giy=null;toast(`${krIt(id)[1]} ayağında`);mzEtiket();mzPanel();}}
  else if(m==='yeni'){if(krYenile(id)){mzPara();mzPanel();}}
  else if(m==='dene')mzDene(id);else if(m==='inc')mzIncele(b.dataset.k);else if(m==='rafa')mzMod('gez');else if(m==='kbak')mzIncele(MZ.dnId||krOf().id||'kr1');}
function mzListe(k,yen){MZ.lk=k;SHOPC=k;if(!yen)mzMod('liste');const pan=MZ.w.querySelector('.mgz-pan'),o=pan.querySelector('.mgz-ic'),y=yen&&o?o.scrollTop:0;pan.innerHTML=`<div class="mgz-ic"><div class="mgz-bas"><h3>${esc(MZ.sh[k].n)}</h3></div>${v160List(MZ.sh)||''}</div><div class="mgz-alt"><button class="mgz-b" data-m="rafa">Mağazaya dön</button></div>`;pan.hidden=false;pan.querySelector('.mgz-ic').scrollTop=y;}
/* satıcı: mevkiye ve eksik yana göre öneri */
const MZ_AGR={FW:{s:3,g:2.2,h:2,k:1,p:.6},KN:{h:3,k:2,p:1.4,s:1,g:.6},OS:{p:3,k:2.2,s:1,h:1,g:1},DF:{h:2,p:2,g:1.4,k:1,s:.4},KL:{p:2.4,g:2.4,k:1.4,h:.6,s:.2}};
function mzOneri(){const p=G.p,W0=MZ_AGR[p.pos]||MZ_AGR.OS,W=Object.assign({},W0),a=p.a||{},E0={s:'sut',p:'pas',h:'hiz',k:'dri'};let zay=null,mn=999;for(const k in E0){const v=a[E0[k]];if(v!=null&&W0[k]>=1&&v<mn){mn=v;zay=k;}}if(zay)W[zay]*=1.5;
  const K=krOf(),puan=id=>Object.keys(W).reduce((t,k)=>t+W[k]*(KR_E[id][k]||0),0),cp=K.id?puan(K.id):0,L=MZ_SIRA().filter(id=>!p.up[id]&&!krStok(id)).map(id=>({id,f:krFiyat(id),n:puan(id)})).filter(x=>x.n>cp),en=x=>Object.keys(W).sort((q,r)=>W[r]*KR_E[x][r]-W[q]*KR_E[x][q])[0];
  const al=L.filter(x=>x.f<=p.money*.6).sort((q,r)=>r.n-q.n)[0],hd=L.filter(x=>!al||x.n>al.n).sort((q,r)=>r.n/Math.sqrt(r.f)-q.n/Math.sqrt(q.f))[0],o=[];
  if(al)o.push([al.id,`Bütçeni zorlamaz. ${KR_AD[en(al.id)]} tarafında ayağındakinden iyi.`]);if(hd)o.push([hd.id,hd.f<=p.money?'Biraz pahalı ama farkını sahada görürsün.':'Bunun için biraz para biriktirmen gerek.']);
  if(al&&!hd){const ik=L.filter(x=>x.id!==al.id&&x.f<=p.money&&x.f<al.f*.6).sort((q,r)=>r.n-q.n)[0];if(ik)o.push([ik.id,`Daha uygun fiyatlı seçenek: ${KR_AD[en(ik.id)].toLowerCase()} için iyi.`]);}
  const ind=krInd();if(!p.up[ind]&&!o.some(x=>x[0]===ind))o.push([ind,'Bu hafta %20 indirimde.']);
  if(!MZ_SIRA().some(id=>p.up[id]&&KR_E[id].z))o.push(['kr_sg','Yağmurda kayıyorsan çantanda bir çelik çivi bulunsun.']);return {o:o.filter((x,i)=>o.findIndex(q=>q[0]===x[0])===i).slice(0,4),zay};}
function mzSatici(){mzMod('satici');const {o,zay}=mzOneri(),K=krOf(),om=K.id?krOm(K.id):1,pan=MZ.w.querySelector('.mgz-pan'),br=SHOP.krampon.items.filter(x=>AdoKrampon.KAT[x[0]].sinirli&&!G.p.up[x[0]]).map(x=>{const s=krStok(x[0]);return `${x[1]}: ${s?`yeni parti ${s} hafta sonra`:'şu an satışta, bitmeden bak'}`;});
  pan.innerHTML=`<div class="mgz-ic"><div class="mgz-bas"><h3>Satıcı</h3></div><p>“Hoş geldin ${esc(G.p.fn||meN())}. ${zay?`${KR_AD[zay]} tarafını güçlendirmek istersin diye bunları ayırdım.`:'Senin için şunları ayırdım.'}${K.id&&om<.3?` Bu arada ayağındakinin ömrü %${Math.round(om*100)} kalmış, yenilesek iyi olur.`:''}”</p>
    <ul class="mgz-on">${o.map(([id,t])=>{const s=krResim(id,krSec(id),240,150);return `<li><button data-m="inc" data-k="${id}">${s?`<img src="${s}" alt="">`:''}<span><b>${esc(krIt(id)[1])}</b><small>${esc(t)}</small><em>${money(krFiyat(id))}</em></span></button></li>`;}).join('')||'<li><p>Ayağındakinden iyisi şu an rafta yok.</p></li>'}</ul>${br.length?`<small class="mgz-kr">Sınırlı üretimler. ${br.map(esc).join('. ')}.</small>`:''}</div><div class="mgz-alt"><button class="mgz-b" data-m="rafa">Mağazaya dön</button></div>`;pan.hidden=false;}

/* ---------- deneme vuruşu ---------- */
function mzDene(id){MZ.dnId=id;if(id)MZ.giy=G.p.up[id]&&krOf().id===id?null:{id,r:krSec(id)};MZ.sum=[];mzMod('sut');MZ.top={x:MZ_K.top[0],y:0,z:MZ_K.top[1],v:null,q:0,r:0};}
const mzE=()=>{const id=MZ.giy?MZ.giy.id:krOf().id;if(!id)return {s:0,g:0};if(MZ.giy)return KR_E[id];const e=krEtki();return e||{s:0,g:0};};
function mzNisan(x,y){const K=MZ_K,r=mzIsin(x,y);if(r.d[2]>-.01)return;const t=(K.kz-r.o[2])/r.d[2];MZ.ns.x=clamp(r.o[0]+r.d[0]*t,K.top[0]-K.kw+.12,K.top[0]+K.kw-.12);MZ.ns.y=clamp(r.o[1]+r.d[1]*t,.14,K.kh-.12);}
const MZ_TC=0.62;/* vuruş klibinde ayağın topa değdiği an (sn) */
function mzVur(){const n=MZ.ns;if(!n||n.x==null||MZ.vur){MZ.ns=null;return;}MZ.vur={t:MZ_TC-.42,p:clamp(n.g,.12,1),n};MZ.w.querySelector('.mgz-guc').hidden=true;}
/* heroShoot'taki (229) hız ve dağılım; dikey dağılım mesafeyle ölçeklenir */
function mzSutHes(p,E){const a=G.p.a.sut;return {v:(12.9+p*(11.6+a*.13))*(1+.0035*(E.g||0))*(p>.7?1.03:1),sA:(.018+(100-a)*.00095)*(1+p*.35)*(1-.022*(E.s||0)),sZ:(.24+(100-a)/190+p*p*p*.4)};}
function mzCik(){const V=MZ.vur,K=MZ_K,t=MZ.top,H=mzSutHes(V.p,mzE()),d=t.z-K.kz,sp=V.p,bs=sp>.7?2:sp<.35?-12:10,o=fzCoz(t.x,d,.02,V.n.x,0,Math.max(.12,V.n.y-.11+gauss()*H.sZ*d/16),H.v,0,bs),a=gauss()*H.sA,c=Math.cos(a),s=Math.sin(a);
  t.v={x:t.x,y:d,z:.02,vx:o.vx*c-o.vy*s,vy:o.vx*s+o.vy*c,vz:o.vz,wx:o.wx,wy:o.wy,om:0};t.t=0;t.gec=null;t.kmh=Math.hypot(t.v.vx,t.v.vy,t.v.vz)*3.6;vib(20);}
function mzTopAdim(dt){const t=MZ.top;if(!t||!t.v)return;const b=t.v,K=MZ_K,E=fzOrt(null);let n=Math.max(1,Math.ceil(dt*240)),h=dt/n;t.t+=dt;while(n--){const y0=b.y,x0=b.x,z0=b.z;fzAdim(b,h,E);
    if(!t.gec&&b.y<=0){const f=y0/((y0-b.y)||1);t.gec={x:x0+(b.x-x0)*f,z:z0+(b.z-z0)*f+.11};const g=t.gec;g.ic=Math.abs(g.x-K.top[0])<K.kw&&g.z<K.kh;g.sp=Math.hypot(g.x-MZ.vur0.x,g.z-MZ.vur0.y);mzSonuc();}
    const ic=t.gec&&t.gec.ic;if(ic){if(b.y<-.55){b.y=-.55;b.vy*=-.12;b.vx*=.3;b.vz*=.4;}if(Math.abs(b.x-K.top[0])>K.kw-.1){b.x=K.top[0]+Math.sign(b.x-K.top[0])*(K.kw-.1);b.vx*=-.15;}if(b.y>-.12&&t.t>.4){b.y=-.12;b.vy=-Math.abs(b.vy)*.2;}}
    else if(b.y<-.75){b.y=-.75;b.vy*=-.42;b.vx*=.7;b.vz*=.6;}
    if(b.x>7.85){b.x=7.85;b.vx*=-.4;}if(b.x<2.6&&b.z<.3){b.x=2.6;b.vx*=-.4;}if(b.z>3.2)b.vz=-Math.abs(b.vz)*.4;}
  const s=Math.hypot(b.vx,b.vy);t.x=b.x;t.y=b.z;t.z=b.y+K.kz;t.r+=s*dt/.11;if(s>.05)t.q=Math.atan2(b.vx,b.vy);if(t.t>1.9){MZ.top={x:K.top[0],y:0,z:K.top[1],v:null,q:0,r:0};}}
function mzSonuc(){const t=MZ.top,g=t.gec;MZ.sum.push({k:t.kmh,s:g.sp*100,i:g.ic&&g.sp<.25});mzSutUI();}
function mzSutUI(){const L=MZ.sum,n=L.length,son=L[n-1],o=f=>L.reduce((t,x)=>t+x[f],0)/(n||1),id=MZ.giy?MZ.giy.id:krOf().id,E=mzE();let h='';
  if(son)h=`<div class="mgz-son"><b>${Math.round(son.k)} km/sa</b><span>nişana ${Math.round(son.s)} cm${son.i?' · İSABET':''}</span></div>`;
  h+=`<div class="mgz-ort">${id?`<b>${esc(krIt(id)[1])}</b>`:'<b>Eski antrenman kramponun</b>'}${n?`<span>${n} vuruş · ortalama ${Math.round(o('k'))} km/sa · ${Math.round(o('s'))} cm · isabet ${L.filter(x=>x.i).length}/${n}</span>`:''}<small>${E.s||E.g?`Kramponsuz haline göre: sapma −%${(2.2*(E.s||0)).toFixed(0)}, şut hızı +%${(.35*(E.g||0)).toFixed(1).replace('.',',')}`:'Şut isabetine ve hızına ek katkısı yok'}</small></div>`;
  MZ.w.querySelector('.mgz-dug').innerHTML=`${h}<div class="mgz-ikili"><button class="mgz-b" data-m="rafa">Rafa dön</button>${id?'<button class="mgz-b ana" data-m="kbak">Kramponu incele</button>':''}</div>`;}

/* ---------- adım ---------- */
const mzAci=a=>{while(a>Math.PI)a-=6.28319;while(a<-Math.PI)a+=6.28319;return a;};
function mzAdim(dt){MZ.t+=dt;MZ.ta+=dt;
  if(MZ.mod==='sut'){if(MZ.ns&&!MZ.vur){MZ.ns.g=Math.min(1,MZ.ns.g+dt/.95);const g=MZ.w.querySelector('.mgz-guc');g.hidden=false;g.firstChild.style.width=(MZ.ns.g*100)+'%';}
    if(MZ.vur){const a=MZ.vur.t;MZ.vur.t+=dt;if(a<MZ_TC&&MZ.vur.t>=MZ_TC){MZ.vur0=MZ.vur.n;mzCik();}if(MZ.vur.t>1.5){MZ.vur=null;MZ.ns=null;}}
    if(MZ.top)mzTopAdim(dt);return;}
  if(MZ.mod==='incele'){if(MZ.ie.oto)MZ.ie.yaw+=dt*.45;return;}
  if(MZ.mod!=='gez')return;
  let jx=0,jy=0,kos=0;const T=MZ.tus;if(MZ.joy){jx=MZ.joy.x;jy=-MZ.joy.y;kos=Math.hypot(jx,jy)>.93;}else{jx=(T.r?1:0)-(T.s?1:0);jy=(T.i?1:0)-(T.g?1:0);kos=T.k;}
  let l=Math.hypot(jx,jy);if(l<.12)l=0;const E=mzE();let hd=0;if(l){const sy=Math.sin(MZ.cyaw),cy=Math.cos(MZ.cyaw),q=Math.min(1,l);jx/=l;jy/=l;const wx=sy*jy-cy*jx,wz=cy*jy+sy*jx,ya=Math.atan2(wx,wz);
    hd=(kos?3.9*(1+.003*(E.h||0)):.7+q*1.25);MZ.yaw+=clamp(mzAci(ya-MZ.yaw),-9*dt,9*dt);if(!MZ.gezdi&&MZ.t>4){MZ.gezdi=1;MZ.w.querySelector('.mgz-ip').textContent='';}
    if(MZ.t-MZ.lookT>.8&&jy>-.3)MZ.cyaw+=mzAci(ya-MZ.cyaw)*Math.min(1,dt*1.15);}
  MZ.hiz+=(hd-MZ.hiz)*Math.min(1,dt*(hd?7:10));const v=MZ.hiz;let x=MZ.x+Math.sin(MZ.yaw)*v*dt,z=MZ.z+Math.cos(MZ.yaw)*v*dt;const r=.28;
  for(const [a,b,c,d] of MZ.eng){if(x>a-r&&x<b+r&&z>c-r&&z<d+r){const L=[x-(a-r),b+r-x,z-(c-r),d+r-z],m=Math.min(...L);if(m===L[0])x=a-r;else if(m===L[1])x=b+r;else if(m===L[2])z=c-r;else z=d+r;}}
  MZ.x=clamp(x,MZ_K.X0+r,MZ_K.X1-r);MZ.z=clamp(z,MZ_K.Z0+r,MZ_K.Z1-r);
  MZ.mw+=((v>.15?1:0)-MZ.mw)*Math.min(1,dt*9);MZ.rw+=((v>2.5?1:0)-MZ.rw)*Math.min(1,dt*7);MZ.tb+=dt*Math.max(.5,v/1.45);MZ.tr+=dt*Math.max(.6,v/3.7);
  /* en yakın ürün: iki raflı sütunda ikisi birden önerilir */
  const fx=Math.sin(MZ.cyaw),fz=Math.cos(MZ.cyaw),A=[];for(const d of MZ.dur){const dx=d.x-MZ.x,dz=d.z-MZ.z,u=Math.hypot(dx,dz);if(u>(d.r||1.55))continue;const c=(dx*fx+dz*fz)/(u||1);if(c<.15&&u>.5)continue;A.push([u*(1.6-c*.6),d]);}
  A.sort((a,b)=>a[0]-b[0]||b[1].y-a[1].y);const o=A.length?[A[0][1]]:[];if(o[0]&&o[0].tur==='kr')for(const [,d] of A)if(d!==o[0]&&d.tur==='kr'&&Math.abs(d.x-o[0].x)<.05&&Math.abs(d.z-o[0].z)<.05)o.push(d);o.sort((a,b)=>b.y-a.y);
  const k=o.map(d=>d.id||d.k||d.tur).join();MZ.yakin=o;if(k!==MZ.yk){MZ.yk=k;MZ.w.querySelector('.mgz-dug').innerHTML=o.map((d,i)=>`<button class="mgz-b ana" data-m="et" data-i="${i}">${d.tur==='kr'?`${esc(krIt(d.id)[1])}<small>${G.p.up[d.id]?(krOf().id===d.id?'Ayağında':'Senin'):krStok(d.id)?'Satışta değil':money(krFiyat(d.id))}</small>`:d.tur==='satici'?'Satıcıyla konuş':d.tur==='sut'?'Vuruş dene':d.tur==='kapi'?'Mağazadan çık':`${esc(d.ad)} ürünlerine bak`}</button>`).join('');}}
function mzDokun(x,y){let en=null,b=64;for(const d of MZ.dur){if(d.tur==='kapi')continue;const u=Math.hypot(d.x-MZ.x,d.z-MZ.z);if(u>6.5)continue;const s=mzEkran(d.x,d.y+(d.tur==='kr'?.07:0),d.z);if(!s)continue;const e=Math.hypot(s[0]-x,s[1]-y),l=d.tur==='pano'?Math.max(64,260/u):Math.max(40,190/u);if(e<l&&e<b+(d.tur==='pano'?60:0)&&(!en||e<b)){b=e;en=d;}}if(en)mzEtkiles(en);}
function mzEkran(x,y,z){const m=MZ.vp,w=m[3]*x+m[7]*y+m[11]*z+m[15];if(w<.1)return null;return [((m[0]*x+m[4]*y+m[8]*z+m[12])/w*.5+.5)*MZ.gw,(.5-(m[1]*x+m[5]*y+m[9]*z+m[13])/w*.5)*MZ.gh];}
function mzIsin(px,py){const C=MZ.kam,e=C.e,t=C.t,f=Math.tan(C.fov/2),a=MZ.gw/MZ.gh,z=[t[0]-e[0],t[1]-e[1],t[2]-e[2]],l=Math.hypot(...z),d=z.map(q=>q/l),r0=Math.hypot(d[0],d[2])||1,r=[-d[2]/r0,0,d[0]/r0],u=[r[1]*d[2]-r[2]*d[1],r[2]*d[0]-r[0]*d[2],r[0]*d[1]-r[1]*d[0]],nx=(px/MZ.gw*2-1)*f*a,ny=(1-py/MZ.gh*2)*f;return {o:e,d:[0,1,2].map(i=>d[i]+r[i]*nx+u[i]*ny)};}

/* ---------- çizim ---------- */
const MZ_BIR=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),mzYer=(x,y,z,s,sz)=>new Float32Array([s||1,0,0,0,0,1,0,0,0,0,sz||s||1,0,x,y,z,1]);
const MZ_KI={k:[.30,.86,.41],kc:[1.05,1.02,.96],as:[.66,.69,.76],ag:[.36,.35,.35]};
function mzCiz(){const gl=MZ.gl,W=MZ.cv.width,H=MZ.cv.height,asp=MZ.gw/MZ.gh,K=AdoKrampon,P=MZ.prg;
  if(MZ.atYeni){MZ.atYeni=0;mzDoku();}
  gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.depthMask(true);gl.viewport(0,0,W,H);gl.clearColor(.035,.045,.065,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const oda=(vp,cam)=>{gl.useProgram(P.p);gl.uniformMatrix4fv(P.u.uVP,false,vp);gl.uniform3fv(P.u.uCam,cam);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,MZ.tex);gl.uniform1i(P.u.uT,0);gl.uniform1f(P.u.uS,1);},par=(b,M)=>{gl.uniformMatrix4fv(P.u.uM,false,M||MZ_BIR);gl.bindVertexArray(b.va);gl.drawElements(gl.TRIANGLES,b.n,gl.UNSIGNED_SHORT,0);gl.bindVertexArray(null);};
  if(MZ.mod==='incele'){const pt=asp<1,x=0,y=pt?Math.round(H*.5):0,w=pt?W:Math.round(W*.56),h=pt?H-y:H,e=MZ.ie,u=e.u*(w/h<1.25?1.25/(w/h):1),ce=Math.cos(e.el),cam=[0,.05+Math.sin(e.el)*u,ce*u],vp=K.bakis(cam,[0,.05,0],.62,w/h,.05,8),y0=Math.cos(e.yaw),z0=-Math.sin(e.yaw),d=krTasId(MZ.sec,krSec(MZ.sec));
    oda(MZ_BIR,cam);par(MZ.arka);gl.clear(gl.DEPTH_BUFFER_BIT);gl.viewport(x,y,w,h);oda(vp,cam);if(e.el>-.05){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);par(MZ.altlik);gl.disable(gl.BLEND);}
    MZ.kr.basla(Object.assign({vp,cam},MZ_KI));for(const s of [1,-1])MZ.kr.ciz(d,K.yer(y0*.068*s,.055,z0*.068*s,e.yaw,0,1,s<0),0);MZ.vp=vp;return;}
  let e,t,fov=.95;
  if(MZ.mod==='sut'){const q=MZ_K.top;fov=asp<1?1.2:.78;e=asp<1?[q[0]+.55,2.05,q[1]+3.5]:[q[0]+.75,1.75,q[1]+3.1];t=asp<1?[q[0]-.05,-.75,MZ_K.kz]:[q[0]+.1,.62,MZ_K.kz];}
  else{const b=MZ.cyaw,cp=Math.cos(MZ.cp),sy=Math.sin(b),cy=Math.cos(b);t=[MZ.x-cy*(asp<1?.3:.62),1.34,MZ.z+sy*(asp<1?.3:.62)];let u=asp<1?2.9:2.75;const g=.22,K0=MZ_K;for(const [o,d,a,c] of [[t[0],-sy*cp,K0.X0+g,K0.X1-g],[t[2],-cy*cp,K0.Z0+g,K0.Z1-g]]){if(d<-1e-4)u=Math.min(u,(a-o)/d);else if(d>1e-4)u=Math.min(u,(c-o)/d);}u=Math.max(.35,u);e=[t[0]-sy*cp*u,clamp(1.3+Math.sin(MZ.cp)*u+.12,.35,3.1),t[2]-cy*cp*u];MZ.ku=u;fov=asp<1?1.12:.92;}
  const vp=K.bakis(e,t,fov,asp,.08,40);MZ.vp=vp;MZ.kam={e,t,fov};oda(vp,e);par(MZ.oda);const T=MZ.top;
  if(T)par(MZ.top3,K.carp(mzYer(T.x,T.y+.11,T.z),mzDon(T.q,-T.r)));else par(MZ.top3,mzYer(MZ_K.top[0],.12,MZ_K.top[1]));
  /* kramponlar */
  MZ.kr.basla(Object.assign({vp,cam:e},MZ_KI));for(const d of MZ.dur){if(d.tur!=='kr')continue;const s=mzEkran(d.x,d.y,d.z);if(!s||s[0]<-120||s[0]>MZ.gw+120)continue;const u=Math.hypot(d.x-e[0],d.y-e[1],d.z-e[2]),yk=MZ.mod==='gez'&&MZ.yakin&&MZ.yakin.includes(d);MZ.kr.ciz(krTasId(d.id,krSec(d.id)),K.yer(d.x,d.y+.055*1.35+(yk?.025:0),d.z,d.don?MZ.t*.5+d.x:d.yaw,0,1.35),u<2.1?0:1,yk?.16:0);}
  /* futbolcu ve satıcı */
  gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);const F=MZ.fig,B=MZ.ben,bt=mzTas(),I='gasp G_M_Neutral_Stand_Idle_Loop',Y='gasp G_M_Neutral_Walk_Loop_F',S='gasp G_M_Neutral_Run_Loop_F';
  if(MZ.mod==='sut'){const q=MZ_K.top,V=MZ.vur;F.ciz({vp,cam:e,x:q[0]-.32,z:q[1]+.42,yaw:Math.PI-.12,h:B.h,klip:V?'mx strike':I,t:V?V.t:MZ.ta,dongu:!V,pal:B.pal,bt,hs:B.hs,yakin:1});}
  else if((MZ.ku||9)>.75)F.ciz(Object.assign({vp,cam:e,x:MZ.x,z:MZ.z,yaw:MZ.yaw,h:B.h,pal:B.pal,bt,hs:B.hs,yakin:1},MZ.rw>.01&&MZ.mw>.9?{klip:Y,t:MZ.tb,klip2:S,t2:MZ.tr,k:MZ.rw}:{klip:I,t:MZ.ta,klip2:Y,t2:MZ.tb,k:MZ.mw}));
  F.ciz({vp,cam:e,x:-5.1,z:4.45,yaw:Math.PI+clamp(mzAci(Math.atan2(MZ.x+5.1,MZ.z-4.45)-Math.PI),-.7,.7),h:MZ.sat.h,klip:I,t:MZ.ta+3,pal:MZ.sat.pal,bt:K.tasarim('kr1',0),hs:1});
  gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);oda(vp,e);par(MZ.say);
  if(MZ.mod==='sut'){par(MZ.glg,mzYer(MZ_K.top[0]-.32,.02,MZ_K.top[1]+.42,.9));}else par(MZ.glg,mzYer(MZ.x,MZ.x>2.5&&MZ.z<1.5?.02:.008,MZ.z,.85));par(MZ.glg,mzYer(-5.1,.008,4.45,.85));const tx=T||{x:MZ_K.top[0],y:0,z:MZ_K.top[1]};par(MZ.glg,mzYer(tx.x,.022,tx.z,.34));
  if(MZ.mod==='sut'&&MZ.ns&&MZ.ns.x!=null){gl.disable(gl.DEPTH_TEST);par(MZ.halka,mzYer(MZ.ns.x,MZ.ns.y,MZ_K.kz+.02));gl.enable(gl.DEPTH_TEST);}gl.depthMask(true);gl.disable(gl.BLEND);}
function mzDon(yaw,p){const c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(p),b=Math.sin(p);return new Float32Array([c,0,-s,0,s*b,a,c*b,0,s*a,-b,c*a,0,0,0,0,1]);}
function mzKare(t){if(!MZ.ac)return;MZ.raf=requestAnimationFrame(mzKare);const g=t-(MZ.son||t);MZ.son=t;const dt=clamp(g/1000,0,.05);
  try{if(!MZ.fig.hazir(9)){return;}if(MZ.w.querySelector('.mgz-yuk')){MZ.w.querySelector('.mgz-yuk').remove();MZ.kare=0;}
    if(MZ.mod==='liste'||MZ.mod==='satici'){if(MZ.cz===MZ.mod&&!MZ.atYeni)return;MZ.cz=MZ.mod;}else MZ.cz='';
    mzAdim(dt);if(!MZ.ac)return;mzCiz();
    /* yavaş cihaz: çözünürlük kademeli düşer */
    if(++MZ.kare>40&&g>0&&g<200){MZ.ort+=(g-MZ.ort)*.05;if(MZ.ort>27&&MZ.dpr>.75&&MZ.kare%45===0){MZ.dpr=Math.max(.75,MZ.dpr*.84);mzBoy();}}
  }catch(e){console.warn('mağaza',e);mzKapat();toast('3B mağaza kapandı; liste görünümünü kullan');}}

/* ---------- giriş düğmesi, tuş kilidi ---------- */
ACTX.mzAc=()=>mzAc();
viewLife2=(old=>function(){const h=old.apply(this,arguments);try{if(typeof h==='string'&&TAB==='life'&&isPl()&&mzVar()){const i=h.indexOf('</h2>');if(i>0)return h.slice(0,i+5)+`<button class="mgz-gir" data-act="mzAc"><span><b>Krampon Evi</b><small>Mağazaya gir: raflar arasında gez, kramponu eline al, küçük kalede dene.</small></span><em>3B mağazayı gez</em></button>`+h.slice(i+5);}}catch(e){}return h;})(viewLife2);
kbBusy=(old=>function(){return MZ.ac||old.apply(this,arguments);})(kbBusy);
