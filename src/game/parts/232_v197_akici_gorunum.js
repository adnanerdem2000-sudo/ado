/* ================= v197: anlarda akıcı ve doğru görüntü =================
   Fizik 1/120 sn'lik sabit adımlarla yürür; ekran 60 / 90 / 120 Hz ve ağır çekimde adımlar karelere eşit düşmediği için oyuncular ve top titriyordu.
   Bu katman yalnız GÖRÜNTÜYÜ kurar, fiziğin sonucuna dokunmaz:
   - ara değer: son iki adım arasında çizim (oyuncu, top, kamera, tekrar kaydı),
   - gövde ayırma: iki oyuncu iç içe çizilmez; topa sahip olan yerinde kalır, öteki yumuşakça açılır,
   - ani itilme (ikili mücadele, düşenin kalkması) birkaç karede erir, sıçrama olmaz,
   - yön, hız ve adım yumuşatması; düşme, kalkma ve kaleci dalışının ara kareleri.
   Çizimden önce konumlar geçici olarak yazılır, çizim bitince fizikteki değerler geri konur. */
const anAdim=v=>v<0.05?0:0.55*Math.min(1,v/0.6)+0.25*Math.min(8,v);/* saniyede tam adım çifti */
const AN_G={R:0.92,RY:0.8,TAU:0.09,HIZ:2.4};/* gövde aralığı (m), derinlikte pay, yay süresi, en yüksek açılma hızı */
function anG(e){return e._g||(e._g={x:e.x,y:e.y,z:e.z||0,ox:0,oy:0,sp:Math.hypot(e.vx,e.vy),a:Math.atan2(e.fy,e.fx),mx:e.fx,my:e.fy,u:Math.random(),fr:e.fy*CAMV.s>0.25,sd:0,dn:e.slide>0||e.down>0?1:0,rv:0,rz:0,st:0,sy:(e.num||0)%2?1:-1});}
function anTopG(b){return b._g||(b._g={x:b.x,y:b.y,z:b.z,rot:b.rot||0,ox:0,oy:0});}
/* adımdan önceki durum + adımda hızla açıklanamayan sıçramayı görüntü payına al */
function anOnce(S){for(const e of S.all){const g=anG(e);g.x=e.x;g.y=e.y;g.z=e.z||0;}const b=S.ball,g=anTopG(b);g.x=b.x;g.y=b.y;g.z=b.z;g.rot=b.rot||0;const c=MG.cam,q=MG.camQ||(MG.camQ={});q.x=c.x;q.y=c.y;q.f=MG.f;}
function anSonra(S,dt,ph){const yeni=S.phase!==ph&&(S.phase==='replay'||ph==='replay');
  for(const e of S.all){const g=e._g;if(!g)continue;if(yeni||S.phase==='replay'){if(yeni){g.x=e.x;g.y=e.y;g.z=e.z||0;g.ox=g.oy=0;}continue;}
    const dx=e.x-g.x-e.vx*dt,dy=e.y-g.y-e.vy*dt,d=Math.hypot(dx,dy);if(d>1.6){g.x=e.x;g.y=e.y;g.z=e.z||0;g.ox=g.oy=0;}else if(d>0.012){g.ox-=dx;g.oy-=dy;}}
  const b=S.ball,g=b._g;if(g&&(yeni||Math.hypot(b.x-g.x,b.y-g.y)>1.6)){g.x=b.x;g.y=b.y;g.z=b.z;}
  if(yeni){MG.camQ.x=MG.cam.x;MG.camQ.y=MG.cam.y;}}

/* gövde ayırma: her çift için istenen açıklık; topa sahip olan, kullanıcının oyuncusu ve dalan kaleci az, öteki çok yer değiştirir */
function anAyir(S,L,dt){const n=L.length,b=S.ball,P=anAyir.p||(anAyir.p=[]);
  for(let i=0;i<n;i++){const e=L[i],q=P[i]||(P[i]={});q.x=e.vX;q.y=e.vY;q.tx=q.ty=0;q.w=b.owner===e||b.held===e?0.08:e.isC?0.25:e.isGK?(e.diving?0.08:0.3):e.wall?0.05:e.slide>0?0.4:1;}
  if(S.phase!=='replay'||!S.rp||S.rp.ay!==0)for(let t=0;t<4;t++){let var1=false;
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=P[i],c=P[j],ea=L[i],ec=L[j];if(ea.wall&&ec.wall)continue;let dx=c.x+c.tx-a.x-a.tx,dy=(c.y+c.ty-a.y-a.ty)*AN_G.RY;if(dx>1||dx<-1||dy>1||dy<-1)continue;
      const R=(ea.slide>0||ec.slide>0?0.72:AN_G.R)*((ea.bld||1)+(ec.bld||1))/2;let d=Math.hypot(dx,dy);if(d>=R-0.004)continue;var1=true;if(d<0.04){const k=i*2.4+j;dx=Math.cos(k);dy=Math.sin(k)*0.5;d=Math.hypot(dx,dy);dx/=d;dy/=d;d=0;}else{dx/=d;dy/=d;}
      const p=R-d,wa=a.w/(a.w+c.w);a.tx-=dx*p*wa;a.ty-=dy*p*wa;c.tx+=dx*p*(1-wa);c.ty+=dy*p*(1-wa);}
    if(!var1)break;}
  const k=1-Math.exp(-dt/AN_G.TAU),ilk=!S.anIlk;S.anIlk=1;/* ilk karede açıklık hazır gelir */
  for(let i=0;i<n;i++){const e=L[i],g=e._g,q=P[i];let dx=(q.tx-g.ox)*k,dy=(q.ty-g.oy)*k;const d=Math.hypot(dx,dy),mx=Math.max(AN_G.HIZ,Math.hypot(q.tx-g.ox,q.ty-g.oy)*4.5)*dt;if(ilk){dx=q.tx-g.ox;dy=q.ty-g.oy;}else if(d>mx){dx*=mx/d;dy*=mx/d;}g.ox+=dx;g.oy+=dy;}}

/* duruş: hız, yön, adım evresi, düşme / kalkma, dalış dönüşü */
function anDurus(S,e,dt){const g=e._g,b=S.ball,k=1-Math.exp(-dt/0.09);/* hız çizilen konumdan: ayaklar gerçekten gidilen yola basar */
  const hx=g.lx==null?0:clamp((e.vX-g.lx)/dt,-10,10),hy=g.lx==null?0:clamp((e.vY-g.ly)/dt,-10,10),v=Math.hypot(hx,hy);g.lx=e.vX;g.ly=e.vY;
  g.sp+=(v-g.sp)*k;if(v>0.35){const m=1-Math.exp(-dt/0.07);g.mx+=(hx/v-g.mx)*m;g.my+=(hy/v-g.my)*m;}
  g.u+=anAdim(g.sp)*dt;if(g.u>1e3)g.u-=1e3;
  /* baktığı yer: vururken topun gittiği yön; kaleci ve yavaş geri çekilen savunmacı topa bakar; yoksa koştuğu yön */
  let fx=e.fx,fy=e.fy;const dx=b.x-e.x,dy=b.y-e.y,d=Math.hypot(dx,dy);
  if(e.kickT>0&&b.last===e&&!b.owner&&Math.hypot(b.vx,b.vy)>3){fx=b.vx;fy=b.vy;}else if(!e.isC&&b.owner!==e&&d>0.4&&(e.isGK?v<5.2:v<3.2&&d<14)){fx=dx;fy=dy;}
  let da=Math.atan2(fy,fx)-g.a;da-=Math.round(da/(2*Math.PI))*2*Math.PI;const mx=(e.isC?15:11)*dt;g.a+=clamp(da*(1-Math.exp(-dt/(e.isC?0.05:0.08))),-mx,mx);
  const cx=Math.cos(g.a)*CAMV.s,cy=Math.sin(g.a)*CAMV.s;g.fr=g.fr?cy>0.12:cy>0.34;g.sd=g.sd?(cx*g.sd>0.24?g.sd:Math.abs(cx)>0.45?Math.sign(cx):0):Math.abs(cx)>0.45?Math.sign(cx):0;
  const yat=e.slide>0||e.down>0;g.dn=yat?Math.min(1,g.dn+dt/(e.slide>0?0.13:0.2)):Math.max(0,g.dn-dt/0.32);
  if(e.isGK&&e.dive&&e.diving){const dir=Math.sign(e.dive.tx-e.dive.x0)||1,pr=Math.min(1,e.dive.t/0.35);g.rv+=(dir*(1-(1-pr)*(1-pr))*1.25-g.rv)*Math.min(1,dt*22);g.rz=Math.sin(Math.min(1,e.dive.t/0.5)*Math.PI);}
  else{const s=1.25/0.42*dt;g.rv=Math.abs(g.rv)<=s?0:g.rv-Math.sign(g.rv)*s;g.rz=(g.rz||0)*Math.exp(-dt/0.08);}
  g.st+=(clamp((e.stag||0)/0.3,0,1)-g.st)*k;}

/* çizim: konumları geçici yaz → çiz → geri koy */
mgDraw=(old=>function(){const S=MG.S;if(!S||!S.all||!MG.ctx)return old.apply(this,arguments);
  const L=S.all,b=S.ball,sk=[],f=clamp(MG.gK==null?1:MG.gK,0,1),dt=MG.gDt||0,cx=MG.cam.x,cy=MG.cam.y,ff=MG.f,q=MG.camQ,by=[b.x,b.y,b.z,b.rot],T=anTopG(b);MG.gDt=0;if(!S.anIlk&&q)q.x=null;/* yeni an: önceki anın kamerasıyla ara değer alınmaz */
  try{
    if(q&&q.x!=null){MG.cam.x=q.x+(cx-q.x)*f;MG.cam.y=q.y+(cy-q.y)*f;if(q.f)MG.f=q.f+(ff-q.f)*f;}
    for(const e of L){const g=anG(e);sk.push(e.x,e.y,e.z,e.fx,e.fy);e.vX=g.x+(e.x-g.x)*f;e.vY=g.y+(e.y-g.y)*f;}
    if(dt>0||!S.anIlk){const d=dt||1/60;anAyir(S,L,d);for(const e of L)anDurus(S,e,d);}
    const o=b.owner||b.held,ok=o&&o._g?o._g:null,tk=1-Math.exp(-dt/0.05);T.ox+=((ok?ok.ox:0)-T.ox)*tk;T.oy+=((ok?ok.oy:0)-T.oy)*tk;
    b.x=T.x+(b.x-T.x)*f+T.ox;b.y=T.y+(b.y-T.y)*f+T.oy;b.z=T.z+(b.z-T.z)*f;b.rot=T.rot+((b.rot||0)-T.rot)*f;
    if(b.y<0!==by[1]<0)b.y=by[1];/* kale çizgisi: çizim sırası fizikle aynı kalsın */
    for(const e of L){const g=e._g;e.x=e.vX+g.ox;e.y=e.vY+g.oy;e.z=g.z+((e.z||0)-g.z)*f;e.fx=Math.cos(g.a);e.fy=Math.sin(g.a);}
    return old.apply(this,arguments);
  }finally{for(let i=0,k=0;i<L.length&&k<sk.length;i++){const e=L[i];e.x=sk[k++];e.y=sk[k++];e.z=sk[k++];e.fx=sk[k++];e.fy=sk[k++];}b.x=by[0];b.y=by[1];b.z=by[2];b.rot=by[3];MG.cam.x=cx;MG.cam.y=cy;MG.f=ff;}})(mgDraw);

mgLoop=function(ts){if(!MG.S)return;const dt=MG.last?Math.min(0.05,Math.max(0,(ts-MG.last)/1000)):0;MG.last=ts;
  const want=slowWant();MG.ts=MG.ts==null?1:MG.ts+(want-MG.ts)*Math.min(1,dt*9);if(MG.ts<0.9)MG.slowT=(MG.slowT||0)+dt;MG.acc+=dt*MG.ts;
  while(MG.acc>=1/120&&MG.S){const S=MG.S,ph=S.phase;if(!S.paused)anOnce(S);mgStep(1/120);if(MG.S===S&&!S.paused)anSonra(S,1/120,ph);MG.acc-=1/120;}
  MG.gK=MG.acc*120;MG.gDt=MG.S&&MG.S.paused?0:dt*MG.ts;
  if(MG.S){mgDraw();hudUpdate();MG.raf=requestAnimationFrame(mgLoop);}};

/* gol tekrarı: kayıt saniyede 60 kare, ağır çekim 0,45x → saniyede 27 farklı görüntü takılıyordu; iki kayıt karesi arasında ara değer */
rpStep=(old=>function(dt){const r=old.apply(this,arguments),S=MG.S;if(!S||S.phase!=='replay'||!S.rp)return r;
  const k=S.rp.k,i=Math.floor(k),f=k-i,A=S.rp.f[i],B=S.rp.f[i+1];if(!A||!B)return r;const b=S.ball,L=(x,y)=>x+(y-x)*f;
  if(Math.hypot(B.b[0]-A.b[0],B.b[1]-A.b[1])<1.5){b.x=L(A.b[0],B.b[0]);b.y=L(A.b[1],B.b[1]);b.z=L(A.b[2],B.b[2]);b.rot=L(A.b[3],B.b[3]);}
  A.e.forEach((a,n)=>{const e=S.all[n],c=B.e[n];if(!e||!c||Math.hypot(c[0]-a[0],c[1]-a[1])>1)return;e.x=L(a[0],c[0]);e.y=L(a[1],c[1]);e.z=L(a[2],c[2]);e.vx=L(a[3],c[3]);e.vy=L(a[4],c[4]);if(e.dive&&a[11]&&c[11])e.dive.t=L(a[12],c[12]);});return r;})(rpStep);

/* fizikte ayırma: duran topta (baraj hariç) ve gol sevincinde de çalışır; üst üste binen iki oyuncu da ayrılır */
mgStep=(old=>function(dt){const r=old.apply(this,arguments),S=MG.S;try{if(S&&!S.paused&&(S.phase==='end'||S.phase==='play'&&S.mode==='set')&&S.res!==undefined)anSerbestAyir(S,dt);}catch(e){}return r;})(mgStep);
function anSerbestAyir(S,dt){const A=S.all,m=1.6*dt;for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++){const a=A[i],b=A[j];if(a.wall||b.wall||a.down>0||b.down>0||a.slide>0||b.slide>0||a.diving||b.diving)continue;
  let dx=b.x-a.x,dy=b.y-a.y;const d=Math.hypot(dx,dy);if(d>=0.85)continue;if(d<0.02){dx=Math.cos(i*2.4+j);dy=Math.sin(i*2.4+j);}else{dx/=d;dy/=d;}
  const p=Math.min(m,(0.85-d)/2),ka=a.isC||S.ball.owner===a||a.isGK?0.2:1,kb=b.isC||S.ball.owner===b||b.isGK?0.2:1;a.x-=dx*p*ka;a.y-=dy*p*ka;b.x+=dx*p*kb;b.y+=dy*p*kb;}}

/* duran top: vuruşu yapan önce topa koşar, top ayak değince çıkar (önceden 1–2,4 m uzaktan "dokunmadan" vuruluyordu). Güç ve nişan tuş bırakıldığı andaki gibidir. */
setKick=(old=>function(){const S=MG.S,h=S&&S.hero,b=S&&S.ball;if(!S||S.run)return;const kx=S.aim.x-b.x,ky=(S.type==='korner'?S.aim.y:0)-b.y,kl=Math.hypot(kx,ky)||1,ux=kx/kl,uy=ky/kl,
  X=b.x-ux*0.42-uy*0.16,Y=b.y-uy*0.42+ux*0.16,d=Math.hypot(X-h.x,Y-h.y);if(d<0.35)return old.apply(this,arguments);
  S.run={t:0,T:clamp(d/4.6,0.26,0.5),x0:h.x,y0:h.y,X,Y,p:S.charge,ux,uy,go:old};S.charge=-1;})(setKick);
stepSet=(old=>function(dt){const S=MG.S,R=S.run;if(!R||S.kicked)return old.apply(this,arguments);const h=S.hero,q0=Math.pow(R.t/R.T,1.35);R.t=Math.min(R.T,R.t+dt);const q=Math.pow(R.t/R.T,1.35),dx=R.X-R.x0,dy=R.Y-R.y0;
  h.x=R.x0+dx*q;h.y=R.y0+dy*q;h.vx=dx*(q-q0)/dt;h.vy=dy*(q-q0)/dt;h.fx=R.ux;h.fy=R.uy;S.charge=-1;
  if(S.type==='penalti')S.gk.x=34+Math.sin((S.live+R.t)*1.9)*0.45;if(S.type==='korner')for(const e of S.all)if(e!==h&&!e.isGK)airAI(e,dt);
  if(R.t>=R.T){const v=Math.hypot(h.vx,h.vy)||1,m=Math.min(1,2.2/v);h.vx*=m;h.vy*=m;S.charge=R.p;R.go();}})(stepSet);
airAI=(old=>function(e,dt){const S=MG.S,b=S.ball;if(e.role==='taker'&&!S.kicked&&!busy(e,0)){if(S.live>(S.ck==='def'?1.05:1.55))steer(e,b.x+(b.x<34?-0.3:0.3),b.y-0.35,5,dt);else drift(e,dt);return;}return old.apply(this,arguments);})(airAI);
