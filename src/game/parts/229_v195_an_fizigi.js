/* ================= v195: futbolcu anlarının fizik tabanı — top aerodinamiği, sekme ve yuvarlanma, vuruş çözücü, top sürme, gövde teması, kaleci ve kale demirleri ================= */
/* 012'deki kontrollü anların (pozisyon modu, "Anlar", bireysel ve takım idmanı) fizik çekirdeği. Buradaki işlevler 012'nin çağırdığı adları taşır
   (ballStep, kick, predictPath, attach, separate, gkAI, checkBall…); 168 ve 172 bunları sarmalar.
   Birimler: metre, saniye, radyan. x sağa, y kaleden uzağa, z yukarı; b.z topun ALT noktası (yerde 0). Dönüş vektörü w=(b.wx,b.wy,b.om), rad/sn;
   b.om yan falsodur: hıza dik ivme om·(−vy,vx) yönündedir. Kural: tek bir adım işlevi (fzAdim) vardır; gerçek uçuş, yapay zekânın öngörüsü,
   vuruş çözücü ve ekrandaki yol çizgisi hep onu kullanır, birbirinden sapamaz.
   Kaynak değerler: FIFA topu 0,43 kg / yarıçap 0,11 m, hava 1,21 kg/m³; sürükleme katsayısı hızla 0,47→0,2 (sürükleme krizi), Magnus katsayısı dönüş oranıyla artar. */
const FZ={R:0.11,K:0.0535,/* ½·ρ·A/m */POST:0.17,/* direk yarıçapı + top yarıçapı */GOVDE:0.41,/* gövde + top */OM:38/* eski falso birimi → rad/sn */};

/* zemin ve hava: kuru, yağmur (top kayar, alçak seker), kar (ağır zemin) */
function fzOrt(S){if(S&&S._fz)return S._fz;const w=S&&S.wx,E=w==='yagmur'?{e:0.56,mu:0.26,r0:0.8,r1:0.035}:w==='kar'?{e:0.4,mu:0.4,r0:2.2,r1:0.12}:{e:0.68,mu:0.48,r0:1.25,r1:0.05};E.wind=S&&S.wind||0;if(S)S._fz=E;return E;}
const fzCd=v=>0.2+0.27/(1+Math.exp((v-14)/1.8));

/* tek adım: b üzerinde yarı-örtük Euler. bos=true → zemin yok (çözücü) */
function fzAdim(b,dt,E,bos){
  if(bos||b.z>0.001||Math.abs(b.vz)>0.05){
    const vx=b.vx,vy=b.vy,vz=b.vz,v=Math.sqrt(vx*vx+vy*vy+vz*vz)||1e-6,wx=b.wx||0,wy=b.wy||0,wz=b.om||0,w=Math.sqrt(wx*wx+wy*wy+wz*wz),sr=w*FZ.R/v,kd=FZ.K*(fzCd(v)+Math.min(0.12,sr*0.25))*v;
    let ax=-kd*vx,ay=-kd*vy,az=-GRAV-kd*vz;
    if(w>0.5){const k=FZ.K*Math.min(0.36,sr*1.05)*v/w;ax+=k*(wy*vz-wz*vy);ay+=k*(wz*vx-wx*vz);az+=k*(wx*vy-wy*vx);}
    if(!bos&&E.wind&&b.z>0.4)ax+=E.wind*Math.min(1,b.z/3);
    b.vx+=ax*dt;b.vy+=ay*dt;b.vz+=az*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
    const f=1-0.12*dt;b.wx=wx*f;b.wy=wy*f;b.om=wz*f;
    if(!bos&&b.z<=0){b.z=0;b.colN=(b.colN||0)+1;const vn=-b.vz;
      /* sekme: dik hız zemin esnekliğiyle döner; temas noktasındaki kayma sürtünmeyle hıza ve dönüşe aktarılır (geri falso yavaşlatır, üst falso hızlandırır) */
      const e=vn>0.6?clamp(E.e-0.014*vn,0.28,0.7):0;b.vz=e*vn;fzKay(b,E.mu*(1+e)*vn);}
  }else{b.z=0;b.vz=0;const s0=Math.hypot(b.vx,b.vy);if(s0<0.02){b.vx=b.vy=b.wx=b.wy=0;return;}
    fzKay(b,E.mu*GRAV*dt);const s=Math.hypot(b.vx,b.vy);if(s>0){const k=Math.max(0,s-(E.r0+E.r1*s+FZ.K*fzCd(s)*s*s)*dt)/s;b.vx*=k;b.vy*=k;b.wx*=k;b.wy*=k;}
    b.om=(b.om||0)*Math.pow(0.3,dt);b.x+=b.vx*dt;b.y+=b.vy*dt;}}
/* zemin teması: kayma hızı u = v + w×r; itki en çok jm, ya da kaymayı bitirecek kadar (içi boş küre: 0,4·|u|) */
function fzKay(b,jm){const ux=b.vx-FZ.R*(b.wy||0),uy=b.vy+FZ.R*(b.wx||0),u=Math.hypot(ux,uy);if(u<0.01)return;const j=Math.min(jm,0.4*u),jx=-ux/u*j,jy=-uy/u*j;b.vx+=jx;b.vy+=jy;b.wx=(b.wx||0)+jy*1.5/FZ.R;b.wy=(b.wy||0)-jx*1.5/FZ.R;}

/* vuruş çözücü: yatay hızı v olan top, verilen falso (wz) ve geri/üst falso (bs>0 geri) ile (tx,ty) noktasından tz yüksekliğinde geçecek
   çıkış yönünü ve dik hızını bulur. Rüzgâr hesaba katılmaz: onu oyuncu düşünür. */
function fzCoz(x,y,z,tx,ty,tz,v,wz,bs){const dx=tx-x,dy=ty-y,d=Math.max(0.5,Math.hypot(dx,dy)),a0=Math.atan2(dy,dx),ux=dx/d,uy=dy/d,E=FZ.E0||(FZ.E0={wind:0});let a=a0,t=d/(v*0.92),vz=(tz-z)/t+0.5*GRAV*t;const dt=1/120;
  for(let i=0;i<9;i++){const c=Math.cos(a),s=Math.sin(a),b={x,y,z,vx:c*v,vy:s*v,vz,wx:s*bs,wy:-c*bs,om:wz};let n=0,p0=0,p=0,l0=0,l=0,z0=z;
    while(n++<420){p0=p;l0=l;z0=b.z;fzAdim(b,dt,E,true);p=(b.x-x)*ux+(b.y-y)*uy;l=-(b.x-x)*uy+(b.y-y)*ux;if(p>=d||(n>20&&p<=p0))break;}
    const f=p>=d?(d-p0)/((p-p0)||1):1,le=l0+(l-l0)*f,ze=z0+(b.z-z0)*f-tz;t=(n-1+f)*dt;
    if(p<d-0.01){v*=1.12;continue;}/* top hedefe varamadan döndü: daha sert vur */
    if(Math.abs(le)<0.01&&Math.abs(ze)<0.01)break;a-=Math.atan2(le,d)*0.95;vz-=ze/t;}
  return {vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz,wx:Math.sin(a)*bs,wy:-Math.cos(a)*bs,om:wz,t};}
/* yerden pas ağırlığı: yapay zekânın öngördüğü varış süresini (eski sürtünmeyle v hızındaki top) yeni zeminde tutturan çıkış hızı */
function fzPas(d,v,E){let s=0,u=v,t=0;while(s<d&&u>0.6&&t<6){u-=(u*0.32+2)*0.02;s+=u*0.02;t+=0.02;}if(s<d)return v;
  let lo=v*0.45,hi=v*1.3;for(let i=0;i<8;i++){const m=(lo+hi)/2,b={x:0,y:0,z:0,vx:m,vy:0,vz:0,wx:0,wy:m*0.85/FZ.R,om:0};let q=0;while(b.x<d&&q<t+0.03&&b.vx>0.2){fzAdim(b,1/50,E);q+=1/50;}if(b.x>=d&&q<=t)hi=m;else lo=m;}return hi;}

/* vuruş: tz>0,05 → havadan, hedef düzleminde tz yüksekliği; değilse yerden. sdA (radyan) yön, sdZ (m) yükseklik hatası.
   o: {bs: geri(+)/üst(−) falso rad/sn, kn: dönüşsüz sert vuruşta yalpalama} */
function kick(by,tx,ty,tz,v,om,sdA,sdZ,kind,o){const S=MG.S,b=S.ball,E=fzOrt(S);o=o||{};b.owner=null;b.held=null;b.hdr=false;b.last=by;b.lastT=S.t;b.kind=kind;b.gkChecked=false;b.ign=null;b.target=null;b.kn=null;S.ofs=null;S.pathAt=-1;S.parmak=0;
  const d=Math.max(0.5,Math.hypot(tx-b.x,ty-b.y)),wz=(om||0)*FZ.OM,gA=gauss();
  if(tz>0.05){const z0=Math.max(b.z,0.02),K=fzCoz(b.x,b.y,z0,tx,ty,Math.max(0.05,tz+gauss()*sdZ),v,wz,o.bs!=null?o.bs:kind==='shot'?9:kind==='cross'||kind==='clear'?20:12);b.z=z0;
    b.vx=K.vx;b.vy=K.vy;b.vz=K.vz;b.wx=K.wx;b.wy=K.wy;
    /* topun kenarına vurulan şut dışa döner: yön hatasıyla aynı yönde küçük falso */
    b.om=wz+(kind==='shot'?gA*Math.min(1,sdA*18)*7:0);
    if(o.kn)b.kn={a:o.kn,f:rnd(4.5,7),p:rnd(0,6.3)};}
  else{const a=Math.atan2(ty-b.y,tx-b.x),u=fzPas(d,v,E)*(1+gauss()*Math.min(0.09,sdA*1.5));b.vx=Math.cos(a)*u;b.vy=Math.sin(a)*u;b.vz=0;if(b.z<0.25)b.z=0;b.wy=b.vx*0.85/FZ.R;b.wx=-b.vy*0.85/FZ.R;b.om=wz;}
  {const a=gA*sdA,c=Math.cos(a),s=Math.sin(a),vx=b.vx,wx=b.wx;b.vx=vx*c-b.vy*s;b.vy=vx*s+b.vy*c;b.wx=wx*c-b.wy*s;b.wy=wx*s+b.wy*c;}
  b.px=b.x;b.py=b.y;b.pz=b.z;if(by)by.kickT=0.3;partsGrass(b.x,b.y,4);}

/* elden ya da kafadan kontrolsüz seken top */
function deflect(b,f){const a=Math.atan2(b.vy,b.vx)+Math.PI+rnd(-1.1,1.1),ns=Math.hypot(b.vx,b.vy)*f;b.vx=Math.cos(a)*ns;b.vy=Math.sin(a)*ns;b.vz=rnd(0.5,2.5);b.om=b.wx=b.wy=0;b.kn=null;b.colN=(b.colN||0)+1;if(MG.S)MG.S.pathAt=-1;}
/* katı cisimden sekme: n birim normal (cisimden topa), e esneklik, tut teğet hızın korunan payı */
function fzSek(b,nx,ny,e,tut){const vn=b.vx*nx+b.vy*ny;if(vn>=0)return false;const tx=b.vx-vn*nx,ty=b.vy-vn*ny;b.vx=tx*tut-e*vn*nx;b.vy=ty*tut-e*vn*ny;b.om*=0.3;b.wx*=0.3;b.wy*=0.3;b.kn=null;b.colN=(b.colN||0)+1;if(MG.S)MG.S.pathAt=-1;return true;}

function ballStep(dt){const S=MG.S,b=S.ball;
  if(b.held){b.px=b.x;b.py=b.y;const k=Math.min(1,dt*16);b.x+=(b.held.x-b.x)*k;b.y+=(b.held.y+0.15-b.y)*k;b.z+=(1.05-b.z)*k;b.vx=b.vy=b.vz=b.wx=b.wy=b.om=0;return;}
  if(b.owner){attach(dt);return;}
  b.px=b.x;b.py=b.y;b.pz=b.z;const E=fzOrt(S),sp=Math.hypot(b.vx,b.vy,b.vz),kale=b.y<1.4&&b.y>-3&&Math.abs(b.x-34)<5.5,n=kale?clamp(Math.ceil(sp*dt/0.05),1,8):1,h=dt/n;
  if(b.kn&&b.z>0.1&&sp>15){const s=Math.sin(S.t*b.kn.f+b.kn.p)*b.kn.a*h*n/sp;b.vx+=-b.vy*s;b.vy+=b.vx*s;}
  for(let i=0;i<n;i++){fzAdim(b,h,E);if(kale)fzKale(S,b,h);}
  b.rot+=(b.z>0.05?Math.max(Math.hypot(b.wx||0,b.wy||0,b.om||0),4):sp/FZ.R)*dt;}

/* kale: direkler (dik silindir), üst direk (yatay silindir) ve ağ. Direkten dönen top oyunda kalır; içeri de girebilir. */
const fzAgY=z=>1.2+(2.34-clamp(z+FZ.R,0.03,2.34))/2.31*0.95-FZ.R;/* arka ağın çizgiden uzaklığı (engine_4 netBack ile aynı), topun merkezine göre */
function fzKale(S,b,dt){const cz=b.z+FZ.R;
  if(b.y>-0.3){if(cz<GH+0.12)for(const gx of [GL,GR]){const dx=b.x-gx,d=Math.hypot(dx,b.y);if(d<FZ.POST&&d>0){const nx=dx/d,ny=b.y/d;if(fzSek(b,nx,ny,0.66,0.94)){b.x=gx+nx*FZ.POST;b.y=ny*FZ.POST;fzDirek(S,b);}}}
    if(b.x>GL&&b.x<GR){const dz=cz-GH,d=Math.hypot(b.y,dz);if(d<FZ.POST&&d>0){const ny=b.y/d,nz=dz/d,vn=b.vy*ny+b.vz*nz;if(vn<0){b.vy-=1.66*vn*ny;b.vz-=1.66*vn*nz;b.vx*=0.94;b.om*=0.3;b.wx*=0.3;b.wy*=0.3;b.kn=null;b.y=ny*FZ.POST;b.z=GH+nz*FZ.POST-FZ.R;b.colN=(b.colN||0)+1;S.pathAt=-1;fzDirek(S,b);}}}}
  if(S.inNet){/* ağ: yaylanıp topu söndürür */
    const ag=-fzAgY(b.z),p=ag-b.y;/* v199: ağ 3B motordakiyle aynı eğik düzlemdedir (yerde 2,1 m, üstte 1,2 m); en çok 45 cm esner */if(p>0){if(!S.agT){S.agT=1;const v=Math.hypot(b.vx,b.vy);if(S.net)S.net={x:b.x,z:b.z,a:clamp(v/19,0.35,1.35)};}b.vy+=(170*p-9*b.vy)*dt;const k=Math.exp(-6*dt);b.vx*=k;b.vz*=k;if(p>0.45){b.y=ag-0.45;b.vy=Math.max(0,b.vy);}}
    else if(S.agT&&b.vy>1.2)b.vy=1.2;
    if(b.y<-0.2){if(b.z>2.05){b.z=2.05;b.vz=-Math.abs(b.vz)*0.2;b.vy*=0.6;}if(b.x<GL+0.16){b.x=GL+0.16;b.vx=Math.abs(b.vx)*0.2;b.vy*=0.6;}if(b.x>GR-0.16){b.x=GR-0.16;b.vx=-Math.abs(b.vx)*0.2;b.vy*=0.6;}}}
  else if(b.y<-0.2&&b.y>-2.1&&b.z<2.2){/* yan ağın dışı */if(b.x>GL-0.14&&b.x<GL+0.4&&b.vx>0){b.x=GL-0.14;b.vx*=-0.15;b.vy*=0.5;b.colN++;}else if(b.x<GR+0.14&&b.x>GR-0.4&&b.vx<0){b.x=GR+0.14;b.vx*=-0.15;b.vy*=0.5;b.colN++;}}}
function fzDirek(S,b){if(S.dirT!=null&&S.t-S.dirT<0.08)return;S.dirT=S.t;S.dirN=(S.dirN||0)+1;vib(40);MG.shake=3;b.gkChecked=false;fzSes();if(S.phase!=='play')return;mgFlash('DİREK!','',500);
  if(S.mode==='atk'&&b.kind==='shot'&&!S.reb&&b.last&&b.last.side==='us'){S.reb=shotRes('post');b.kind='loose';S.limit=S.live+2.6;}}
function fzSes(){const A=typeof v145Snd==='function'?v145Snd():null;if(!A)return;try{const t=A.currentTime+0.005;for(const [f,g,d] of [[410,0.11,0.32],[1130,0.06,0.2],[2350,0.03,0.1]]){const o=A.createOscillator(),k=A.createGain();o.frequency.value=f;k.gain.setValueAtTime(g,t);k.gain.exponentialRampToValueAtTime(0.0001,t+d);o.connect(k);k.connect(A.destination);o.start(t);o.stop(t+d+0.02);}}catch(e){}}

/* yapay zekânın öngörüsü: gerçek uçuşun kendisi (direk, gövde ve yalpalama hariç), 2 sn, 0,05 sn aralık */
function predictPath(){const S=MG.S,b=S.ball;if(S.pathAt===S.t&&S.path)return S.path;const E=fzOrt(S),q={x:b.x,y:b.y,z:b.z,vx:b.vx,vy:b.vy,vz:b.vz,wx:b.wx||0,wy:b.wy||0,om:b.om||0},out=[];
  for(let i=1;i<=40;i++){fzAdim(q,0.025,E);fzAdim(q,0.025,E);out.push({x:q.x,y:q.y,z:q.z,t:i*0.05});}S.path=out;S.pathAt=S.t;return out;}
/* topun y=gy düzleminden geçeceği yer */
function fzGecis(gy){const b=MG.S.ball;let x=b.x,y=b.y,z=b.z,t=0;for(const p of predictPath()){if(p.y<=gy){const f=(y-gy)/((y-p.y)||1);return {x:x+(p.x-x)*f,z:z+(p.z-z)*f,t:t+(p.t-t)*f};}x=p.x;y=p.y;z=p.z;t=p.t;}return null;}

/* ---------- top sürme: top ayağa yapışık değildir; her adımda itilir, aralarda yuvarlanır. Ani dönüşte ve deparda açılır (o an kapılabilir). ---------- */
function attach(dt){const S=MG.S,b=S.ball,o=b.owner;if(!o)return;b.px=b.x;b.py=b.y;b.pz=b.z;const sp=Math.hypot(o.vx,o.vy);
  if(S.tac||S.pzHands){const k=Math.min(1,dt*18);b.x+=(o.x+o.fx*0.42-b.x)*k;b.y+=(o.y+o.fy*0.42-b.y)*k;b.z=0;b.vz=0;b.vx=o.vx;b.vy=o.vy;return;}
  const me=o===S.hero,dri=me?S.C.a.dri:o.q||(o.side==='us'?S.C.us.str:S.C.opp.str),dep=me&&S.sprint&&sp>5.2;
  if(b.z>0.02||b.vz>0.1){b.vz-=GRAV*dt;b.z=Math.max(0,b.z+b.vz*dt);if(b.z===0)b.vz=0;}else{b.z=0;b.vz=0;}
  /* ayağın topu bulduğu an: adım ritmi, durunca ya da top uzaklaşınca daha sık */
  const ah=0.32+Math.min(0.3,sp*0.036)+(dep?0.42-dri*0.0025:0),dx=o.x+o.fx*ah-b.x,dy=o.y+o.fy*ah-b.y,er=Math.hypot(dx,dy);
  if(b._o!==o){b._o=o;b.dkT=0;}b.dkT=(b.dkT||0)-dt;
  if(b.dkT<=0){const tau=sp<1?0.1:dep?0.3:0.17,yk=(dep?0.95:0.9)+dri*0.001;b.dkT=er>0.45?0.05:tau*0.8;
    let vx=o.vx+dx/tau*yk*(er>0.45?0.8:1),vy=o.vy+dy/tau*yk*(er>0.45?0.8:1);const ex=vx-b.vx,ey=vy-b.vy,em=Math.hypot(ex,ey),cap=er>0.45?5.5:4.5+dri*0.03;if(em>cap){vx=b.vx+ex/em*cap;vy=b.vy+ey/em*cap;}
    b.vx=vx;b.vy=vy;}
  else{const s=Math.hypot(b.vx,b.vy);if(s>0.05){const k=Math.max(0,1-(0.5+0.12*s)*dt/s);b.vx*=k;b.vy*=k;}}
  /* top gövdenin içinden geçmez */
  b.x+=b.vx*dt;b.y+=b.vy*dt;const rx=b.x-o.x,ry=b.y-o.y,rd=Math.hypot(rx,ry);if(rd<0.3&&rd>0.001){const k=Math.min(0.3-rd,3*dt);b.x+=rx/rd*k;b.y+=ry/rd*k;}
  else if(rd>1.15){const k=Math.min(rd-1.15,9*dt);b.x-=rx/rd*k;b.y-=ry/rd*k;}
  b.wx=b.wy=b.om=0;b.kn=null;b.rot+=Math.hypot(b.vx,b.vy)*dt/FZ.R;}

/* ---------- gövde teması: itişme ve omuz omuza. Güçlü olan az yer değiştirir; çarpışma hızı paylaşılır. ---------- */
const fzGuc=(S,e)=>e.isC?S.C.a.fiz:e.q||(e.side==='us'?S.C.us.str:S.C.opp.str);
function separate(){const S=MG.S,A=S.all;for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++){const a=A[i],b=A[j];if(a.wall||b.wall||a.isGK||b.isGK||a.down>0||b.down>0||a.slide>0||b.slide>0)continue;
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d<=0.01||d>=0.7)continue;const nx=dx/d,ny=dy/d,ka=clamp(0.5+(fzGuc(S,b)-fzGuc(S,a))/110,0.22,0.78),p=0.7-d;
  a.x-=nx*p*ka;a.y-=ny*p*ka;b.x+=nx*p*(1-ka);b.y+=ny*p*(1-ka);
  if(a.dash>0||b.dash>0)continue;const rv=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;if(rv<=0)continue;a.vx-=nx*rv*ka;a.vy-=ny*rv*ka;b.vx+=nx*rv*(1-ka);b.vy+=ny*rv*(1-ka);
  if(rv>3.4&&a.side!==b.side){const z=ka>0.5?a:b,f=Math.abs(ka-0.5);if(f>0.06)z.stag=Math.max(z.stag,0.1+f*0.6);}}}

/* ---------- şut: türü oyuncu seçer, kendiliğinden plase olmaz ----------
   kısa basış → yerden, orta → düz, tam güç ya da depar → sert; joystick aşağı → kaldırma; ŞUT basılıyken joystick bir yandan öbür yana çevrilirse → plase.
   Vuruş ile ekrandaki nişan halkası (169 drawAim) aynı işlevi kullanır. */
function fzSutTur(p,volley){const S=MG.S,ax=Math.abs(IN.jx)>0.25?clamp(IN.jx,-1,1):(S.gk.x<34?0.5:-0.5);
  const t=!volley&&IN.jy>0.45?'alt':!volley&&S.plase&&Math.abs(IN.jx)>0.4?'fin':S.sprint&&!volley||p>0.7?'drv':p<0.35?'yer':'std';
  return {t,ax,tx:34+ax*(t==='fin'?3.0:t==='drv'||t==='alt'?3.25:3.1),tz:t==='alt'?0.9+p*1.3:t==='fin'?0.35+p*1.2:p<0.35?0.1+p*0.5:0.275+(p-0.35)*2.5};}
/* plase hareketi: ŞUT basılıyken joystick önce bir yana, sonra öbür yana tam yatırılır */
mgStep=(old=>function(dt){const r=old.apply(this,arguments),S=MG.S;if(S&&S.phase==='play'){if(S.charge<0||S.mode!=='atk'){S.plase=false;S.plYon=0;}
  else if(Math.abs(IN.jx)>0.6){const y=Math.sign(IN.jx);if(!S.plYon)S.plYon=y;else if(y!==S.plYon)S.plase=true;}}return r;})(mgStep);
function heroShoot(p,volley){const S=MG.S,C=S.C,ce=S.hero,b=S.ball;p=clamp(p,0.05,1);
  const T=fzSutTur(p,volley),ax=T.ax,press=actOpps().some(d=>d.stag<=0&&dist(d,ce)<1.7);
  /* gövde açısı: vuruş yönüne sırtı dönük şut zayıf ve dağınık olur */
  const sx=34+ax*3.2-b.x,sl=Math.hypot(sx,b.y)||1,don=clamp((0.45-(ce.fx*sx-ce.fy*b.y)/sl)/1.45,0,1);
  const sdA=(0.018+(100-C.a.sut)*0.00095)*(1+p*0.35)*(press?1.35:1)*(volley?1.45:1)*(S.sprint?1.15:1)*(S.cond<40?1+(40-S.cond)/60:1)*(C.morale<35?1.1:1)*(1-0.022*krC(C,'s'))*(C.hurt?1.2:1)*(1+don*0.7);S.cond=Math.max(0,S.cond-0.8);
  if(S.vur){/* v198: çizerek vuruş */const V=S.vur,K=fzVurHes(S,V,volley,don);S.vur=null;S.vurGuc=p;kick(ce,K.tx,0,K.tz,K.v,K.om/FZ.OM,sdA*(1+Math.abs(K.ox)*0.35),(0.2+(100-C.a.sut)/200+p*p*p*0.35)*(K.tz<0.5?0.5:1),'shot',{bs:K.bs,kn:K.kn});S.lastShot=K.tur;
    const ad={fin:'FALSOLU',alt:'KALDIRDI',lob:'AŞIRTMA!',yer:'YERDEN',drv:'SERT ŞUT'}[K.tur];if(ad)mgFlash(ad,'',450);MG.shake=1.2+p*2.4;vib(20+p*25);return;}
  const g=S.gk,dG=Math.hypot(34-ce.x,ce.y),gOut=g.y>2.4&&Math.abs(g.x-ce.x)<5&&g.y<ce.y-1.5;
  if(!volley&&p<0.3&&gOut&&dG<28&&S.mode==='atk'){const v=8.5+dG*0.32+C.a.sut*0.02;kick(ce,34+ax*2.6,0,1.55,v,0,sdA*0.9,0.28+(100-C.a.sut)/300,'shot',{bs:38});S.lastShot='lob';mgFlash('AŞIRTMA!','',600);vib(15);return;}
  const alt=T.t==='alt',fin=T.t==='fin',dr=T.t==='drv',yer=T.t==='yer';
  const gel=volley?clamp(b.vy*-0.12+Math.hypot(b.vx,b.vy)*0.12,0,2.6):0;/* gelen topun hızı ilk vuruşa eklenir */
  const om=fin?-Math.sign(ax)*(1.0+C.a.sut*0.007):0,tam=((12.9+p*(11.6+C.a.sut*0.13))*(1+0.0035*krC(C,'g'))*(volley?0.9:1)*(fin?0.88+C.a.sut*0.0009:dr?(S.sprint?1.08:1.03):1)+gel)*(1-don*0.25),
    /* kaldırma: çıkış açısı güce göre ~34°→22°; hız, topun kaleye o yayla varacağı kadar */
    v=alt?Math.min(tam,Math.sqrt(GRAV*sl/(2*(0.72-p*0.3)))*1.04+0.6):tam;
  kick(ce,T.tx,0,T.tz,v,om,sdA*(fin?1.25-C.a.sut*0.006:dr?1:0.88),(0.24+(100-C.a.sut)/190+p*p*p*0.4)*(fin?0.85:yer?0.35:1),'shot',{bs:alt?16:fin?6:dr?2:yer?-12:10,kn:dr&&p>0.6?0.8+C.a.sut*0.012:0});S.lastShot=T.t;
  if(fin)mgFlash('PLASE','',450);else if(alt)mgFlash('KALDIRDI','',450);else if(yer)mgFlash('YERDEN','',400);else if(dr&&p>0.6)mgFlash('SERT ŞUT','',450);MG.shake=1.5+p*2*(dr?1.3:1);vib(25);}

/* v198: ayak–top teması. V={p: ayağın hızı 0-1, tx,tz: hedef, fal: −1…1 (sağa kavis +)}. Ayak topa merkezin ne kadar yanından/altından değerse (ox, oy: yarıçap payı)
   hızın o kadarı dönüşe gider: falsolu ve kaldırılan vuruş yavaşlar, tam ortadan vurulan sert top dönmeden gider ve yalpalar. */
function fzVurHes(S,V,volley,don){const C=S.C,b=S.ball,p=V.p,d=Math.hypot(V.tx-b.x,b.y)||1,gel=volley?clamp(b.vy*-0.12+Math.hypot(b.vx,b.vy)*0.12,0,2.6):0,ox=V.fal*0.6;
  const ayak=(12.9+p*(11.6+C.a.sut*0.13))*(1+0.0035*krC(C,'g'))*(volley?0.9:1)*(S.sprint?1.05:1)*(1-(don||0)*0.25)+gel;let oy=V.tz>0.5?0.10+Math.min(0.2,V.tz*0.06):-0.10;
  const lob=p<0.42&&V.tz>1.05&&d>7;if(lob)oy=0.55;const kay=ox*ox+oy*oy;let v=ayak*(1-0.34*kay);
  if(lob)v=Math.max(Math.min(v,Math.sqrt(GRAV*d/(2*0.62))*1.04+0.5),7.5);
  const w=3.6*v;return {tx:V.tx,tz:V.tz,v,ox,oy,om:w*ox*(0.62+C.a.sut*0.0042),bs:lob?34:w*oy*0.9,kn:kay<0.035&&p>0.68?0.8+C.a.sut*0.012:0,tur:lob?(S.gk&&S.gk.y>2.4?'lob':'alt'):Math.abs(V.fal)>0.18?'fin':V.tz<0.5?'yer':p>0.7?'drv':'std'};}

/* ---------- duran top: joystick basılıyken yana = falso, yukarı = topun üstüne (dibe düşen vuruş), aşağı = altına (süzülen) ---------- */
function setParams(p){const S=MG.S,C=S.C,pen=S.type==='penalti',T=S.top||0;
  const v=(pen?(15.4+p*(10.4+C.a.sut*0.12)):(14.6+p*(9.5+C.a.sut*0.12)))*(1+0.0035*krC(C,'g'))*(1-Math.max(0,-T)*0.1),tz=S.aim.z+(p>0.82?(p-0.82)*4:0)-(p<0.3?(0.3-p)*1.5:0);
  return {v,tz:Math.max(0.1,tz),om:pen?0:S.spin*(0.85+C.a.sut*0.006),bs:pen?6:8-T*(26+C.a.sut*0.22)};}
function setKick(){const S=MG.S,C=S.C,p=clamp(S.charge,0.05,1),pen=S.type==='penalti',g=S.gk;S.charge=-1;S.kicked=true;S.kickAt=S.live;S.wallT=0;
  if(S.type==='korner'){S.hero.kickT=0.3;cornerKick(S.hero,S.aim.x,S.aim.y,p,S.spin,C.a.pas);S.mode='air';S.live=0;S.limit=7;vib(25);MG.padK=null;return;}
  const {v,tz,om,bs}=setParams(p),sdA=((pen?0.006:0.014)+(100-C.a.sut)*(pen?0.00035:0.0006))*(1+p*0.4)*(1-0.012*krC(C,'s'))*(C.morale<35?1.2:1)*(C.hurt?1.2:1);
  kick(S.hero,S.aim.x,0,tz,v,om,sdA,0.12+(100-C.a.sut)/400,'shot',{bs});MG.shake=2;vib(30);
  if(pen){const side=Math.random()<0.28?Math.sign(S.aim.x-34):wpick([[-1,42],[0,16],[1,42]]);g.dive={tx:34+side*2.7,tz:rnd(0.3,1.5),t:0,x0:g.x,oku:9};}}
/* yol çizgisi: gerçek çözücü ve gerçek adım */
function drawPreview(c){const S=MG.S,b=S.ball,{v,tz,om,bs}=setParams(S.charge>=0?S.charge:0.6),d=Math.hypot(S.aim.x-b.x,b.y),q=Object.assign({x:b.x,y:b.y,z:0.02},fzCoz(b.x,b.y,0.02,S.aim.x,0,tz,v,om*FZ.OM,bs)),E=fzOrt(S);c.fillStyle='#ffffff';
  for(let i=0;i<150;i++){fzAdim(q,1/60,E);const u=Math.hypot(q.x-b.x,q.y-b.y);if(u>d*0.5)break;if(i%3===0){const P=proj(q.x,q.y,Math.max(0,q.z));if(P){c.globalAlpha=Math.max(0,0.95-u/(d*0.56));c.beginPath();c.arc(P.x,P.y,2.3,0,7);c.fill();}}}c.globalAlpha=1;}
/* topa vuruş noktası göstergesi: kırmızı nokta ayağın değdiği yer */
function fzTopCiz(c,x,y,r,kx,ky){c.save();c.globalAlpha=0.96;c.fillStyle='rgba(6,12,20,.55)';c.beginPath();c.arc(x,y,r+5,0,7);c.fill();const g=c.createRadialGradient(x-r*0.35,y-r*0.4,r*0.15,x,y,r);g.addColorStop(0,'#ffffff');g.addColorStop(1,'#c4ccd4');c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill();
  c.fillStyle='#20262e';for(let i=0;i<5;i++){const a=-Math.PI/2+i*1.2566;c.beginPath();c.arc(x+Math.cos(a)*r*0.78,y+Math.sin(a)*r*0.78,r*0.15,0,7);c.fill();}c.beginPath();c.arc(x,y,r*0.2,0,7);c.fill();
  c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=1;c.beginPath();c.arc(x,y,r,0,7);c.stroke();const px=x+clamp(kx,-1,1)*r*0.66,py=y+clamp(ky,-1,1)*r*0.66;c.fillStyle='#ef3b36';c.strokeStyle='#ffffff';c.lineWidth=2;c.beginPath();c.arc(px,py,Math.max(4,r*0.2),0,7);c.fill();c.stroke();c.restore();}
window.mgDrawExtra=(old=>function(c){if(old)try{old(c);}catch(e){}try{const S=MG.S;if(!S||S.phase!=='play'||S.charge<0)return;
    /* falso sağa → ayak topun soluna değer */
    if(S.mode==='set'&&!S.kicked&&S.type==='serbest')fzTopCiz(c,MG.W/2+96,MG.H*0.52+4,19,-S.spin,-(S.top||0));
    else if(S.mode==='set'&&!S.kicked&&S.type==='korner')fzTopCiz(c,MG.W/2+96,MG.H*0.52+4,19,-S.spin,0.45);}catch(e){}})(typeof window.mgDrawExtra==='function'?window.mgDrawExtra:null);

/* ---------- kaleci: zar yok; okuma, tepki, sıçrama ve ellerin topa gerçekten yetişip yetişmediği ---------- */
/* eldiven/gövde teması: gövde kapsülü + omuzdan ele uzanan kol kapsülü; P={dir,uz (kolun yatay uzanması), hz (el yüksekliği), yat (0-1 yatıklık), rE, rG} */
function fzSeg(px,pz,ax,az,bx,bz){const dx=bx-ax,dz=bz-az,L=dx*dx+dz*dz||1,u=clamp(((px-ax)*dx+(pz-az)*dz)/L,0,1);return {d:Math.hypot(px-ax-dx*u,pz-az-dz*u),u};}
function fzEldiven(g,cx,cz,P){const om=1.35-P.yat*0.45,B=P.yat>0.4?fzSeg(cx,cz,g.x-P.dir*0.75,0.35,g.x+P.dir*0.45,om):fzSeg(cx,cz,g.x,0.15,g.x,1.72),K=fzSeg(cx,cz,g.x+P.dir*0.15,om,g.x+P.dir*P.uz,P.hz);
  if(K.d<P.rE&&K.u>0.45)return {el:1,m:K.d/P.rE};if(B.d<P.rG)return {el:0,m:B.d/P.rG};if(K.d<P.rE)return {el:1,m:Math.max(0.5,K.d/P.rE)};return null;}
/* temas sonucu: tut | çel | parmak ucu (top yön değiştirip sürer) */
function fzKurtar(g,cx,T,sp,str,dir){const b=MG.S.ball,yan=Math.abs(cx-g.x)>0.12?Math.sign(cx-g.x):dir||(Math.random()<0.5?-1:1),guc=17+str*0.09;b.colN=(b.colN||0)+1;b.kn=null;MG.S.pathAt=-1;
  if(T.el&&T.m>0.62&&sp*T.m>guc*0.86){b.vx=b.vx*0.86+yan*rnd(1.5,3.6);b.vy*=0.84;b.vz+=rnd(0.4,2.8);b.om*=0.3;return 'parmak';}
  if(T.m<0.62&&sp<(T.el?15.5:13)+str*0.075&&Math.abs(cx-g.x)<1.15&&Math.random()<0.45+str*0.005)return 'tut';
  /* bilek gücü: iyi kaleci topu yana, zayıf kaleci önüne çeler */
  const iyi=clamp(str/100-0.15+gauss()*0.18,0.05,1);b.vy=Math.abs(b.vy)*(0.12+(1-iyi)*0.22)+0.6;b.vx=b.vx*0.25+yan*(2+iyi*5);b.vz=T.el?rnd(0.8,3.4):rnd(0,1.8);b.om=b.wx=b.wy=0;return 'cel';}
function gkAI(g,dt){const S=MG.S,b=S.ball,str=g.str,iq=iqOf(str);
  if(busy(g,dt))return;if(b.held===g){drift(g,dt);return;}
  const sp=Math.hypot(b.vx,b.vy),shotIn=!b.owner&&!b.held&&b.kind==='shot'&&b.vy<-4&&b.last&&b.last.side!==g.side&&b.y>g.y-0.3;
  if(shotIn||(g.dive&&!b.owner)){
    if(!g.dive){if(g.react==null){const kapali=S.all.some(e=>!e.isGK&&e!==b.last&&e.role!=='idle'&&e.y<b.y-0.5&&e.y>g.y+1&&Math.abs(e.x-(g.x+(b.x-g.x)*(e.y-g.y)/((b.y-g.y)||1)))<0.45);
        g.react=Math.max(0.09,0.33-str*0.0016+rnd(-0.03,0.05)-(S.type==='serbest'?0.05:0)+(kapali?0.07:0));}/* önü kapalı kaleci geç görür */
      g.react-=dt;g.vx*=Math.pow(0.05,dt);g.vy*=Math.pow(0.05,dt);g.x+=g.vx*dt;g.y+=g.vy*dt;
      if(g.react<=0){const q=fzGecis(g.y);if(q){/* ilk okuma: falsoyu tam göremez, düz çizgiyle karıştırır */
          const duz=b.x+b.vx*q.t,px=q.x+(duz-q.x)*clamp(0.62-iq*0.4,0.15,0.6)+gauss()*(0.12+(1-iq)*0.36),pz=q.z+gauss()*(0.1+(1-iq)*0.22);
          if(px>GL-1.1&&px<GR+1.1&&pz<GH+0.9)g.dive={tx:clamp(px,GL-0.5,GR+0.5),tz:clamp(pz,0.05,2.5),t:0,x0:g.x,oku:0.12};else g.react=0.12;}else g.react=0.1;}}
    if(g.dive){const D=g.dive;D.t+=dt;D.oku-=dt;
      if(D.oku<=0&&D.t<0.3&&shotIn){D.oku=0.12;const q=fzGecis(g.y);if(q){D.tx+=(clamp(q.x+gauss()*(0.05+(1-iq)*0.16),GL-0.5,GR+0.5)-D.tx)*0.55;D.tz+=(clamp(q.z,0.05,2.5)-D.tz)*0.6;}}
      const dx=D.tx-g.x,ad=Math.abs(dx),vm=(2.7+str*0.024)*(S.type==='penalti'?0.8:1)*Math.min(1,D.t/0.13+0.15),dur=ad>0.55?vm:ad*3;g.vx=Math.sign(dx)*dur;g.x+=g.vx*dt;g.vy=0;g.diving=Math.abs(D.tx-D.x0)>0.9;g.ph+=dt*4;
      if(!shotIn&&D.t>1.1){g.dive=null;g.diving=false;}}
    return;}
  g.react=null;g.dive=null;g.diving=false;
  const o=b.owner,dd=Math.hypot(b.x-34,b.y);
  if(o&&o.side!==g.side&&S.mode!=='set'&&dd<9+4*iq&&b.y<16.5&&Math.abs(b.x-34)<16){
    steer(g,b.x,b.y,4.4+str*0.026,dt);
    /* ayağına kapanma: top ayaktan ne kadar açıksa o kadar kolay */
    if(dist(g,b)<1.0&&S.t>(g.claimT||0)){g.claimT=S.t+1.6;const skill=o.isC?S.C.a.dri:(o.side==='opp'?S.C.opp.str:S.C.us.str),acik=clamp(dist(o,b)-0.6,-0.2,0.5);
      const p=clamp(0.42+str*0.004-skill*0.0035+acik*0.5+(o.isC&&o.dash>0?-0.25:0),0.12,0.85);
      if(Math.random()<p){b.owner=null;b.held=g;return endChance(S.mode==='def'?'gkSave':(o.isC?'saved':'lost'));}
      g.down=0.9;}
    return;}
  if(!o&&!b.held&&b.z<2.3&&dist(g,b)<1.0&&b.y<16.5&&(b.kind!=='shot'||sp<11)&&!(b.last===g&&S.t-b.lastT<0.35)){b.held=g;
    const code=S.mode==='def'?'defOk':S.reb?S.reb:(b.last&&b.last.isC&&(b.kind==='shot'||b.kind==='loose'))?shotRes('saved'):(b.kind==='shot'&&b.last&&b.last.side==='us'?'tmMiss':'lost');return endChance(code);}
  if(!o&&!b.held&&b.y<7&&Math.abs(b.x-34)<10&&sp<9&&b.kind!=='shot'){steer(g,b.x,b.y,5.5,dt);return;}
  const k=clamp(0.7+dd*0.065,0.7,3.6);steer(g,34+(b.x-34)/(dd||1)*k,Math.max(0.4,b.y/(dd||1)*k),4.2,dt);}
/* yapay zekâ kalecinin o anki uzanışı */
function fzGkPoz(g){const D=g.dive,str=g.str;if(!D)g.diving=false;const dir=D?Math.sign(D.tx-g.x)||Math.sign(D.tx-D.x0)||1:1,k=D?Math.min(1,D.t/0.27):0.15,yat=g.diving?Math.min(1,D.t/0.3):0,tx=D?D.tx-g.x:0,mx=g.diving?0.95+str*0.003:0.72;
  return {dir,yat,uz:Math.min(Math.abs(tx)+0.12,mx)*k+0.18,hz:D?1.25+(D.tz+0.11-1.25)*k:1.1,rE:0.27+str*0.0006,rG:0.4};}
function fzGkSut(){const S=MG.S,b=S.ball,g=S.gk;if(b.kind!=='shot'||b.gkChecked||!b.last||b.last.side===g.side||!(b.py>g.y&&b.y<=g.y)||g.down>0||g.stag>0||g.isC)return false;b.gkChecked=true;
  const f=(b.py-g.y)/((b.py-b.y)||1),cx=b.px+(b.x-b.px)*f,cz=b.pz+(b.z-b.pz)*f+FZ.R,sp=Math.hypot(b.vx,b.vy,b.vz),P=fzGkPoz(g),T=fzEldiven(g,cx,cz,P);if(!T)return false;
  b.x=cx;b.y=Math.max(b.y,g.y);vib(30);const r=fzKurtar(g,cx,T,sp,b.hdr?g.str*0.85:g.str,P.dir);
  if(r==='parmak'){S.parmak=1;b.last0=b.last;mgFlash('PARMAK UCUYLA!','',450);return false;}
  const code=shotRes('saved');if(r==='tut'){b.held=g;endChance(code);return true;}
  if(S.mode==='atk'&&!S.reb&&S.type!=='penalti'){S.reb=code;b.kind='loose';b.last=g;b.lastT=S.t;g.stag=0.9;S.limit=S.live+2.6;mgFlash('KURTARIŞ! TOP SEKTİ','ok',650);return true;}
  endChance(code);return true;}
/* kendi kalecimiz (kaleci kariyeri): plonjonun yönü ve zamanı oyuncunun; ellerin yüksekliği topa göre ayarlanır */
function pzGkShot(){const S=MG.S,b=S.ball,h=S.hero,A=S.C.a;if(b.owner||b.held||b.kind!=='shot'||b.gkChecked||!b.last||b.last.side==='us'||!(b.py>h.y&&b.y<=h.y))return;b.gkChecked=true;
  const f=(b.py-h.y)/((b.py-b.y)||1),cx=b.px+(b.x-b.px)*f,cz=b.pz+(b.z-b.pz)*f+FZ.R,sp=Math.hypot(b.vx,b.vy,b.vz),D=h.gkD,dv=!!(D&&D.dir),tt=b.y/Math.max(1,-b.vy),gx=b.x+b.vx*tt;if(!(gx>GL-0.4&&gx<GR+0.4&&cz<GH+0.4)&&!dv)return;
  const uc=S.t-b.lastT,k=dv?Math.min(1,D.t/(D.dur*0.7)):clamp((uc-0.2)/0.25,0.15,1),yer=!dv&&h.down>0,dir=dv?D.dir:Math.sign(cx-h.x)||1,mx=dv?0.55+A.def*0.0058:0.4+A.dri*0.004+A.def*0.0025;
  const P={dir,yat:dv?k:0,uz:clamp(dir*(cx-h.x),-0.5,0.2+(yer?0.2:mx)*k),/* eller topa gider: uçuşta top gövdenin üstünde kalırsa geri uzanır */hz:yer?0.4:clamp(cz,0.2,(dv&&D.t>=D.dur?1.0:2.05)+A.fiz*0.004+(h.jumpT!=null?0.35:0)),rE:0.16+A.def*0.002,rG:0.34+A.def*0.0008};
  const T=fzEldiven(h,cx,cz,P);if(!T)return;b.x=cx;b.y=Math.max(b.y,h.y);vib(30);const r=fzKurtar(h,cx,T,sp,A.def,dir);
  if(r==='parmak'){S.parmak=1;mgFlash('DOKUNDU AMA…','bad',500);return;}if(r==='tut'){b.held=h;b.owner=null;return endChance(S.pzPen?'kPenSave':'kCatch');}
  b.kind='loose';b.last=h;b.lastT=S.t;return endChance(S.pzPen?'kPenSave':'kSave');}

/* plonjonun o anki yatay hızı: itiş ~0,2 sn'de tamamlanır; doğru yöne uçan kaleci topun geçeceği yeri okuyup (özelliği kadar) gövdesini ellerinin yetişeceği yerde durdurur */
function pzUcHiz(S,h,d){const b=S.ball,A=S.C.a,v=d.v*Math.min(1,0.15+d.t/0.22)*(1-d.t/d.dur*0.35);if(b.owner||b.held||b.kind!=='shot'||b.vy>-4)return v;
  const q=fzGecis(h.y);if(!q)return v;if(d.er==null)d.er=gauss()*(105-A.def)*0.0065;const g=d.dir*(q.x-h.x)+d.er;if(g<-0.6)return v;/* ters köşe */
  return Math.min(v,Math.max(0,g-0.5)/Math.max(0.05,q.t));}

/* ---------- topun oyuncularla teması, kale çizgisi, sonuç ---------- */
function shotRes(k){const S=MG.S,sh=S.ball.last;if(k!=='goal'&&k!=='blocked'){if(S.dirN)k='post';else if(S.parmak&&(k==='wide'||k==='over'||k==='out'))k='saved';}
  if(S.mode==='def')return k==='goal'?'conceded':k==='saved'?'gkSave':'oppMiss';
  if(k==='out')return 'lost';
  if(sh&&sh.isC)return k;
  if(sh&&sh.side==='us')return k==='goal'?(sh.fromMe?'assist':'tmGoal'):'tmMiss';
  return k==='goal'?'tmGoal':S.dirN&&S.reb?S.reb:'lost';}
/* top gövdeye çarptı: temas noktasının normaline göre seker */
function fzGovde(e,b,d){const nx=(b.x-e.x)/(d||1),ny=(b.y-e.y)/(d||1);if(!fzSek(b,nx,ny,0.32,0.78))return false;b.x=e.x+nx*(FZ.GOVDE+0.01);b.y=e.y+ny*(FZ.GOVDE+0.01);b.vz=b.vz*0.4+rnd(0,1.6);return true;}
/* uzatılan ayak: hızın çoğunu alır; şutu saptırır, pası yana ya da geri çeler */
function fzAyak(b,sut){const a=(Math.random()<0.5?-1:1)*(sut?rnd(0.1,0.9):rnd(0.8,2.7)),k=sut?0.5:0.36,c=Math.cos(a)*k,s=Math.sin(a)*k,vx=b.vx;b.vx=vx*c-b.vy*s;b.vy=vx*s+b.vy*c;b.vz=rnd(0,2.8);b.om=b.wx=b.wy=0;b.kn=null;b.colN=(b.colN||0)+1;MG.S.pathAt=-1;}
function checkBall(){const S=MG.S,b=S.ball;if(S.mode==='cp')return checkBallCP();if(b.owner||b.held||S.phase!=='play')return;
  if(fzGkSut())return;const sp=Math.hypot(b.vx,b.vy);
  if(b.kind==='shot'&&sp<6&&b.z<0.6&&S.t-b.lastT>0.3&&S.mode!=='set')b.kind='loose';/* yavaşlayan şut artık boşta toptur: oyuncular ona gider */
  for(const e of S.all){
    if(e.isGK||e.down>0||(e.slide>0&&!e.isC))continue;if(b.last===e&&S.t-b.lastT<0.3)continue;
    const rx=b.x-e.x,ry=b.y-e.y,d=Math.hypot(rx,ry);
    if(e.wall){if(d<FZ.GOVDE+0.04&&b.z<1.84+(e.z||0)&&b.z+0.22>(e.z||0)){const code=shotRes('blocked');if(fzGovde(e,b,d)){b.last=e;return endChance(code);}}continue;}
    if(d>0.95||b.z>1.75)continue;
    const uzak=rx*b.vx+ry*b.vy>=0,/* en yakın nokta geçildi */sut=b.kind==='shot';
    if(e.side==='us'){
      if(S.mode==='set')continue;
      if(S.mode==='def'){
        if(sut&&sp>12){if(d<FZ.GOVDE){if(fzGovde(e,b,d)&&b.vy>-5){b.last=e;return endChance(e.isC?'shotBlock':'oppMiss');}}
          else if(uzak&&b.ign!==e&&b.z<1.1){b.ign=e;if(d<(e.isC?0.95:0.72)&&Math.random()<(e.isC?0.62:0.42)){fzAyak(b,1);b.last=e;return endChance(e.isC?'shotBlock':'oppMiss');}}continue;}
        if(d>0.5&&!uzak&&sp>4)continue;return endChance(e.isC?'intercept':'defOk');}
      if(!e.isC&&sut&&sp>14)continue;if(sp>26||b.z>1.5)continue;
      if(d>0.5&&!uzak&&sp>4)continue;/* top ayağa gelsin */
      if(S.ofs===e)return endChance('offside');
      /* ilk dokunuş: topun bağıl hızı, yüksekliği ve baskı zorlaştırır */
      if(e.isC&&b.last!==e){const bv=Math.hypot(b.vx-e.vx,b.vy-e.vy);if(bv>9&&b.kind!=='loose'){const pr=S.opps.some(o=>dist(o,e)<2.2);if(Math.random()<clamp((pr?0.24:0.08)+(bv-13)*0.012+(b.z>0.5?0.05:0)-S.C.a.dri*0.003,0.015,0.32)){b.vx=e.vx*0.5+b.vx*0.32+rnd(-1.4,1.4);b.vy=e.vy*0.5+b.vy*0.32+rnd(-1.1,1.1);b.vz=rnd(0,1.4);b.om=b.wx=b.wy=0;b.colN=(b.colN||0)+1;b.last=e;b.lastT=S.t;b.kind='loose';S.pathAt=-1;mgFlash('İLK DOKUNUŞ KAÇTI','bad',500);return;}}}
      e.fromMe=!e.isC&&b.last===S.hero;fzAl(e,b);if(!e.isC){e.hold=rnd(0.3,0.45);e.think=0;}return;
    }else{
      if(S.mode==='def'){if(b.z>1.5||(d>0.5&&!uzak&&sp>4))continue;if(S.ofs===e)return endChance('oppOff');fzAl(e,b);return;}
      const code=sut?shotRes('blocked'):'lost';
      if(sut&&sp>10){/* blok: gövde her zaman, uzatılan ayak yetişirse */
        if(d<FZ.GOVDE){if(!fzGovde(e,b,d))continue;b.gkChecked=false;if(b.vy<-7){mgFlash('SEKTİ!','',400);if(S.gk){S.gk.react=0.16;S.gk.dive=null;}continue;}b.last=e;b.lastT=S.t;return endChance(code);}
        if(uzak&&b.ign!==e&&b.z<1.0){b.ign=e;const uc=S.t-b.lastT,r=0.41+0.5*clamp((uc-0.08)/0.18,0,1);if(d<r&&Math.random()<0.62+S.iqOpp*0.3){fzAyak(b,1);b.gkChecked=false;if(b.vy<-9){if(S.gk){S.gk.react=0.14;S.gk.dive=null;}mgFlash('SEKTİ!','',400);continue;}b.last=e;b.lastT=S.t;return endChance(code);}}
        continue;}
      if(b.ign===e||b.z>1.5||(d>0.5&&!uzak&&sp>4))continue;
      if(!sut&&b.target&&dist(b.target,b)<1.7&&Math.random()<0.55){b.ign=e;continue;}/* alıcı gövdesiyle koruyor */
      if(sp<11||Math.random()<0.24+S.iqOpp*0.1){b.last=e;b.lastT=S.t;if(code==='lost'){fzAl(e,b);return lostBall(e);}return endChance(code);}
      fzAyak(b,sut);b.last=e;b.lastT=S.t;b.kind='loose';b.gkChecked=false;return;}}
  if(b.y<=-FZ.R&&b.py>-FZ.R){const f=(b.py+FZ.R)/((b.py-b.y)||1),cx=b.px+(b.x-b.px)*f,cz=b.pz+(b.z-b.pz)*f;
    if(cx>GL&&cx<GR&&cz+FZ.R<GH){S.inNet=true;S.net={x:cx,z:cz,a:0};S.agT=0;vib(60);if(S.dirN&&S.phase==='play')S.dirGol=1;return endChance(shotRes('goal'));}
    return outGL(cx,cz);}
  if(b.x<-0.11||b.x>68.11||b.y>70)return outTouch();}
/* topu ayağına al: hızının küçük bir kısmı kalır, ilk adımda toparlar */
function fzAl(e,b){b.owner=e;b.kind=null;b.om=b.wx=b.wy=0;b.kn=null;b.target=null;b.colN=(b.colN||0)+1;MG.S.ofs=null;b.vx=e.vx+(b.vx-e.vx)*0.22;b.vy=e.vy+(b.vy-e.vy)*0.22;b.vz=Math.min(0,b.vz);b._o=e;b.dkT=0.06;}
endChance=(old=>function(code,extra){const S=MG.S,g=S&&S.phase!=='end'&&S.dirGol;const r=old.apply(this,arguments);try{if(g&&S.res&&RES[S.res.code]&&/goal/i.test(S.res.code)){const f=$('#mgFlash');if(f&&f.textContent)f.textContent='DİREKTEN İÇERİ!\n'+f.textContent;}}catch(e){}return r;})(endChance);

/* ---------- fizik sınamaları (tools/an_test.js --fizik) ---------- */
function fzSina(){const out=[],ok=(ad,k,d)=>out.push({ok:k?1:0,ad,d:String(d)}),E=fzOrt(null),S0=MG.S,n2=x=>Math.round(x*100)/100;
  const uc=(o,d,dt)=>{const b=Object.assign({x:0,y:0,z:0.5,vx:0,vy:0,vz:0,wx:0,wy:0,om:0},o);let t=0;while(b.y<d&&t<4){fzAdim(b,dt||1/120,E,true);t+=dt||1/120;}return Object.assign(b,{t});};
  {const a=uc({vy:28,vz:4},22),h=Math.hypot(a.vx,a.vy);ok('hava direnci: 28 m/sn şut 22 m’de %12-30 yavaşlar',h<28*0.88&&h>28*0.7,n2(h)+' m/sn');}
  {const a=uc({vy:26,vz:4,om:55},25);ok('falso: 25 m’de 2-6 m sapma',Math.abs(a.x)>2&&Math.abs(a.x)<6,n2(a.x)+' m');}
  {const u=uc({vy:24,vz:5,wx:45},22),d=uc({vy:24,vz:5,wx:-45},22);ok('geri falso havada tutar, üst falso indirir',Math.abs(u.z-d.z)>1.5,n2(u.z)+' / '+n2(d.z));}
  {let mx=0;for(const v of [16,20,25,30])for(const om of [-1.6,0,1])for(const bs of [-40,8,42])for(const [x,y] of [[34,11],[20,22],[45,16],[34,28]]){const tx=36.6,tz=1.2,K=fzCoz(x,y,0.02,tx,0,tz,v,om*FZ.OM,bs),b=Object.assign({x,y,z:0.02},K);let py=y,px=x,pz=0;while(b.y>0&&b.vy<0){py=b.y;px=b.x;pz=b.z;fzAdim(b,1/120,E,true);}const f=py/((py-b.y)||1),ex=Math.hypot(px+(b.x-px)*f-tx,pz+(b.z-pz)*f-tz);if(ex>mx)mx=ex;}ok('vuruş çözücü her falsoda hedefi bulur (<12 cm)',mx<0.12,'en çok '+n2(mx*100)+' cm');}
  {const b={x:0,y:0,z:2,vx:0,vy:0,vz:0};let up=0,s=0;for(let i=0;i<400;i++){const v0=b.vz;fzAdim(b,1/240,E);if(b.vz>0&&v0<=0)s++;if(s===1)up=Math.max(up,b.z);}ok('2 m’den bırakılan top 0,6-1 m seker (FIFA)',up>0.6&&up<1.0,n2(up)+' m');}
  {const yu=W=>{const b={x:0,y:0,z:0,vx:10,vy:0,vz:0,wx:0,wy:10/FZ.R};let n=0;while(b.vx>0.05&&n++<6000)fzAdim(b,1/120,W);return b.x;},k=yu(E),w=yu(fzOrt({wx:'yagmur'})),s=yu(fzOrt({wx:'kar'}));ok('yuvarlanma: ıslak > kuru > kar',w>k&&k>s&&k>15&&k<45,[w,k,s].map(n2).join(' / ')+' m');}
  {const se=w=>{const b={x:0,y:0,z:0.5,vx:12,vy:0,vz:-5,wx:0,wy:w,om:0};for(let i=0;i<60&&!b.colN;i++)fzAdim(b,1/120,E);return b.vx;},g=se(-50),u=se(150);ok('sekmede geri falso yavaşlatır, üst falso korur',g<u-1,n2(g)+' / '+n2(u));}
  /* kale: direk içine girmez, içe seken gol olur, ortadan vuran geri döner */
  {let ic=0,geri=0,tun=0,n=0,ust=0;for(let i=-24;i<=24;i++)for(const v of [14,24,35]){const S={t:n,ball:{x:GR+i*0.007,y:1.2,z:0.8,vx:0,vy:-v,vz:0,wx:0,wy:0,om:0,rot:0},phase:'end',wx:'acik'};MG.S=S;const b=S.ball;n++;for(let k=0;k<60;k++){ballStep(1/120);if(Math.hypot(b.x-GR,b.y)<FZ.POST-0.03)tun++;}if(b.y<-0.2&&b.x<GR)ic++;if(b.y>0.3)geri++;}
    for(let i=-20;i<=20;i++){const S={t:900+i,ball:{x:34,y:1.0,z:GH-FZ.R+i*0.008,vx:0,vy:-26,vz:0,wx:0,wy:0,om:0,rot:0},phase:'end',wx:'acik'};MG.S=S;const b=S.ball;for(let k=0;k<12;k++){ballStep(1/120);if(Math.hypot(b.y,b.z+FZ.R-GH)<FZ.POST-0.04)tun++;}if(b.y>0)ust++;}
    ok('direkten içeri ve geri sekme, tünelleme yok',ic>5&&geri>20&&ust>8&&!tun,`içeri ${ic} geri ${geri} üst ${ust} tünel ${tun}`);}
  {const S={t:0,ball:{x:36,y:-0.12,z:1,vx:3,vy:-30,vz:1,wx:0,wy:0,om:0,rot:0},phase:'end',inNet:true,net:{x:36,z:1,a:0},wx:'acik'};MG.S=S;let mn=0;for(let i=0;i<240;i++){ballStep(1/120);mn=Math.min(mn,S.ball.y);}const b=S.ball;ok('ağ topu tutar',mn>=-2.76&&b.y<0&&b.x<GR&&Math.hypot(b.vx,b.vy)<3,`en derin ${n2(mn)} son hız ${n2(Math.hypot(b.vx,b.vy))}`);}
  {const S={t:0,ball:{x:30,y:30,z:0.02,vx:3,vy:-20,vz:5,wx:20,wy:0,om:40,rot:0},phase:'play',wx:'yagmur',wind:2};MG.S=S;const p=predictPath().map(q=>Object.assign({},q));let m=0,i=0;for(let k=1;k<=168;k++){ballStep(1/120);if(k%6===0){const q=p[i++];m=Math.max(m,Math.hypot(q.x-S.ball.x,q.y-S.ball.y,q.z-S.ball.z));}}ok('öngörü gerçek uçuşla aynı (1,4 sn’de <35 cm)',m<0.35,n2(m*100)+' cm');}
  MG.S=S0;return out;}
