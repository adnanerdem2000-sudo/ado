/* ================= v198: “Topa vur” kontrolü =================
   Dört renkli düğme yerine tek büyük top. Sol başparmak koşturur; sağ başparmak topa vuruşu ÇİZER:
     yön → nereye, hız → ne kadar sert, uzunluk → ne kadar yüksek, eğri → falso. Kısa dokunuş çalım, ayakta müdahale ya da kaleci için ideal açı.
   Kural: ekranda çizilen yön, topun ekranda gittiği yöndür (izdüşümün tersinden). Falso yalnız çizgi belirgin eğriyse vardır; düz çizgi hiçbir zaman plaseye dönmez.
   Vuruşun kendisi 229'daki fzVurHes'tir; önizleme çizgisi de onu ve fzCoz/fzAdim'i kullanır. Klavye ve eski düğmeli düzen (Ayarlar → Kontroller) aynen çalışır. */
const TV={id:null,p:[],t0:0,ctx:null,h:null,plan:null,pres:0,slow:0,yon:null,son:null};
const TV_R={B:'#fbf0d6',M:'#1b1636',S:'#ffd24a',K:'#e8452f',Y:'#7fe0c0'};
ctlCfg=(old=>function(){const o=old.apply(this,arguments);if(o.duzen!=='tus')o.duzen='vur';if(!(o.his>=0&&o.his<=2))o.his=1;return o;})(ctlCfg);
const tvAcik=()=>ctlCfg().duzen==='vur';
function tvKur(){const st=$('#mvStage');if(!st)return;let z=$('#tvZone');
  if(!z){z=document.createElement('div');z.id='tvZone';z.className='tv-zone';z.setAttribute('aria-label','Topa vuruş alanı: çizerek vur');st.querySelector('.pad').appendChild(z);
    z.addEventListener('pointerdown',tvBas);z.addEventListener('pointermove',tvCek);z.addEventListener('pointerup',tvBirak);z.addEventListener('pointercancel',tvIptal);z.addEventListener('contextmenu',e=>e.preventDefault());}
  const S=MG.S;st.classList.toggle('tv-dur',!!(S&&S.mode==='set'&&!S.kicked));const on=tvAcik(),sol=ctlCfg().hand==='L';st.classList.toggle('tv',on);z.style.left=sol?'0':'50%';z.hidden=!on;}
ctlApply=(old=>function(){const r=old.apply(this,arguments);try{tvKur();}catch(e){}return r;})(ctlApply);
/* büyük topun ekrandaki yeri */
function tvTop(){const W=MG.W,H=MG.H,sol=ctlCfg().hand==='L',r=W>H?Math.min(58,H*0.15):Math.min(66,W*0.165),x=W>H?W-r-46:W-r-W*0.085;return {x:sol?W-x:x,y:H-r-(W>H?26:H*0.075),r};}
const tvXY=e=>{const r=$('#mvStage').getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top,t:performance.now()};};
function tvBas(e){const S=MG.S;if(!S||TV.id!==null)return;e.preventDefault();if(S.phase==='replay'){IN.q.push({b:'a',type:'d'});return;}if(S.phase!=='play'||S.paused)return;
  TV.id=e.pointerId;try{e.currentTarget.setPointerCapture(TV.id);}catch(_){}TV.p=[tvXY(e)];TV.t0=performance.now();TV.ctx=mgCtx();TV.h=TV.plan=null;TV.pres=0;TV.uz=0;TV.hava=0;
  if(!S._hintOff){S._hintOff=1;const q=$('#mgHint');if(q)q.classList.add('gone');}/* ipucu kaleyi kapatmasın */
  if(S.mode==='air'&&S.ck!=='take'){/* havadaki top: dokunduğun an sıçrar; çizdiğin yön kafanın yönüdür */TV.hava=1;press('a');release('a');}}
function tvCek(e){if(e.pointerId!==TV.id)return;e.preventDefault();const L=e.getCoalescedEvents?e.getCoalescedEvents():[e];for(const q of L.length?L:[e]){const p=tvXY(q),o=TV.p[TV.p.length-1];if(Math.hypot(p.x-o.x,p.y-o.y)>1.5||p.t-o.t>40)TV.p.push(p);}if(TV.p.length>240)TV.p.splice(1,TV.p.length-240);
  const a=TV.p[0],b=TV.p[TV.p.length-1];TV.uz=Math.max(TV.uz,Math.hypot(b.x-a.x,b.y-a.y));if(TV.uz>12&&TV.pres){TV.pres=0;release('d');}}
function tvIptal(e){if(e&&e.pointerId!==TV.id)return;TV.id=null;if(TV.pres){TV.pres=0;release('d');}const S=MG.S;if(S)S.salla=0;MG.salPas=null;TV.h=TV.plan=null;}
function tvBirak(e){if(e.pointerId!==TV.id)return;e.preventDefault();const S=MG.S,p=tvXY(e),o=TV.p[TV.p.length-1];if(Math.hypot(p.x-o.x,p.y-o.y)>1.5)TV.p.push(p);
  const kisa=TV.uz<14&&performance.now()-TV.t0<260,pres=TV.pres,hava=TV.hava,h=TV.uz>=14?tvCizgi(TV.p):null;try{if(S&&S.phase==='play'&&!S.paused&&S===MG.S){if(hava){if(h)tvYon(h);}else if(kisa)tvDokun(S);else if(h&&!pres)tvUygula(S,h);}}finally{const iz=TV.p;tvIptal();if(h)TV.son={p:iz,t:performance.now()};}}
/* çizginin ölçüsü: başlangıç = bitişe en uzak nokta (önce geri çekip sonra vurmak serbest), hız = son 130 ms, eğri = kirişten sapma */
function tvCizgi(P){const n=P.length;if(n<2)return null;const E=P[n-1];let i0=0,m=0;for(let i=0;i<n;i++){const d=Math.hypot(P[i].x-E.x,P[i].y-E.y);if(d>=m){m=d;i0=i;}}if(m<14)return null;
  const A=P[i0],dx=(E.x-A.x)/m,dy=(E.y-A.y)/m;let sap=0;for(let i=i0;i<n;i++){const q=-(P[i].x-A.x)*dy+(P[i].y-A.y)*dx;if(Math.abs(q)>Math.abs(sap))sap=q;}
  const t1=Math.max(E.t,performance.now()-16);let yol=0,i=n-1;while(i>i0&&t1-P[i-1].t<130){yol+=Math.hypot(P[i].x-P[i-1].x,P[i].y-P[i-1].y);i--;}const sure=Math.max(24,Math.min(130,t1-P[Math.max(i0,i)].t));
  const his=[0.78,1,1.3][ctlCfg().his],v=yol/sure/his,b=sap/m,f=m>46?Math.sign(b)*clamp((Math.abs(b)-0.10)/0.20,0,1):0;
  return {dx,dy,uz:m,v,p:clamp(Math.pow(clamp((v-0.18)/2.0,0,1),0.8),0.1,1),y:clamp((m-46)/Math.min(270,(MG.H||800)*0.34),0,1.3),fal:-f,geri:i0>0};}
/* ekrandaki yönü sahadaki yöne çevir: topun yerindeki izdüşüm türevlerinin tersi */
function tvSaha(b,h){const e=0.25,O=proj(b.x,b.y,0),X=proj(b.x+e,b.y,0),Y=proj(b.x,b.y+e,0);if(!O||!X||!Y)return {x:h.dx*CAMV.s,y:h.dy*CAMV.s};const a=X.x-O.x,c=X.y-O.y,d=Y.x-O.x,g=Y.y-O.y,D=a*g-d*c||1e-6,x=(h.dx*g-d*h.dy)/D,y=(a*h.dy-h.dx*c)/D,l=Math.hypot(x,y)||1;return {x:x/l,y:y/l};}
const tvYuk=y=>0.12+2.15*Math.pow(y,1.2);
/* çizgi ne demek: şut mu, kime pas, nereye */
function tvPlan(S,h){const b=S.ball,w=tvSaha(b,h),P={w,h,p:Math.min(h.p,condPow(S.cond)),fal:h.fal},t=w.y<-0.12?b.y/-w.y:0,gx=t?b.x+w.x*t:null;
  if(S.mode==='set'){if(S.type==='korner'){const d=clamp(10+h.y*30,10,46);P.tur='orta';P.x=clamp(b.x+w.x*d,GL-9,GR+9);P.y=clamp(b.y+w.y*d,2.5,15);return P;}if(gx==null)return null;P.tur='duran';P.tx=clamp(gx,GL-1.8,GR+1.8);P.tz=clamp(tvYuk(h.y),0.12,3.2);return P;}
  const kale=gx!=null&&!S.bu&&Math.abs(gx-34)<6.6&&Math.hypot(gx-b.x,b.y)<40,O=proj(b.x,b.y,0);let es=null,ea=0.34;
  if(O)for(const m of actMates()){const d=dist(m,b),Q=proj(m.x+m.vx*0.3,m.y+m.vy*0.3,0);if(!Q||d<2||d>55)continue;const mx=Q.x-O.x,my=Q.y-O.y,l=Math.hypot(mx,my)||1,a=Math.acos(clamp((mx*h.dx+my*h.dy)/l,-1,1));if(a<ea){ea=a;es=m;}}
  if(kale&&(!es||P.p>0.42||ea>0.12||b.y<13)){const f=gx-34,k=Math.abs(f);P.tur='sut';P.tx=k>3.3&&k<4.5?34+Math.sign(f)*(3.3+(k-3.3)*0.45):gx;/* direk dibine küçük yardım */P.tz=tvYuk(h.y);return P;}
  P.tur='pas';P.es=es;P.hava=h.y>0.62;P.ara=!!es&&!P.hava&&P.p>0.6&&es.y<b.y-3&&!S.bu;P.uz=6+P.p*20+(P.hava?8:0);if(S.bu&&!S.tac&&(P.hava||P.p>0.85&&(!es||dist(es,b)>20)))P.tur='uzun';return P;}
function tvJoy(w,f){const a=IN.jx,b=IN.jy;IN.jx=w.x;IN.jy=w.y;try{return f();}finally{IN.jx=a;IN.jy=b;}}
function tvUygula(S,h){const b=S.ball,ce=S.hero,c=mgCtx();TV.kul=(TV.kul||0)+1;
  if(c==='gk')return tvKaleci(S,h);
  if(S.mode==='def'||S.mode==='cp'){tvJoy(tvSaha(ce,h),slideTackle);return;}
  const P=tvPlan(S,h);if(!P)return;
  if(S.mode==='set'){if(S.kicked||S.run)return;if(P.tur==='orta'){S.aim.x=P.x;S.aim.y=P.y;S.spin=P.fal;S.charge=clamp(0.5+P.p*0.36,0.5,0.86);}else{S.aim.x=P.tx;S.aim.z=P.tz-(P.p>0.82?(P.p-0.82)*4:0)+(P.p<0.3?(0.3-P.p)*1.5:0);S.spin=S.type==='serbest'?P.fal:0;S.top=S.type==='serbest'&&P.p<0.4?-0.5:0;S.charge=P.p;}setKick();return;}
  if(b.owner!==ce){const d=dist(ce,b);if(!b.owner&&!b.held&&d<1.7&&b.z<1.8&&ce.stag<=0&&ce.down<=0&&P.tur==='sut'){S.vur=P;S.charge=-1;heroShoot(P.p,true);S.vur=null;}else if(!b.owner&&d<1.7)S.vurBek={h,t:S.t};else if(!b.owner)S.vurBek={h,t:S.t};return;}
  tvVur(S,P);}
function tvVur(S,P){S.charge=-1;S.vurGuc=P.p;
  if(P.tur==='sut'){S.vur=P;try{heroShoot(P.p,false);}finally{S.vur=null;}return;}
  if(P.tur==='uzun'){tvJoy(P.w,()=>pzLongKick(P.p));return;}
  MG.salPas=P.es||null;S.vurPas={loft:P.hava,uz:P.uz,bos:!P.es};try{tvJoy(P.w,()=>heroPass(P.ara));}finally{S.vurPas=null;MG.salPas=null;}
  if(Math.abs(P.fal)>0.18)S.ball.om+=P.fal*14;}
/* pas alıcısı: çizilen kişi; çizgi boşluğu gösteriyorsa kimse seçilmez */
passPick=(old=>function(){const S=MG.S;if(S&&S.vurPas)return S.vurPas.bos?null:MG.salPas;if(MG.salPas)return MG.salPas;return old.apply(this,arguments);})(passPick);
function tvDokun(S){const c=mgCtx();TV.kul=(TV.kul||0)+1;if(c==='gk'){press('d');release('d');return;}if(S.mode==='def'||S.mode==='cp'){standTackle();return;}if(S.mode==='set'||S.tac||S.pzHands)return;if(S.ball.owner===S.hero)skillMove();}
function tvKaleci(S,h){const w={x:h.dx*CAMV.s,y:h.dy*CAMV.s},yan=Math.abs(h.dx)>0.5;if(S.mode==='air'){press('d');release('d');return;}if(!yan&&h.dy<0){press('b');release('b');return;}tvJoy({x:yan?Math.sign(w.x):0,y:Math.abs(h.dy)>0.5?w.y:0},()=>onDown('a'));S.dn.a=false;}
function tvYon(h){TV.yon={x:h.dx*CAMV.s,y:h.dy*CAMV.s,t:performance.now()};}
/* her adım: kafa yönü, basılı tutunca pres, gelen topa tek dokunuş, çekilen parmakla bacağın kurulması */
mgStep=(old=>function(dt){const S=MG.S;let q=null;
  if(S&&!S.paused&&S.phase==='play'){try{
    if(S.mode==='set'&&!S.nisanJ&&(Math.hypot(IN.jx,IN.jy)>0.3||S.charge>=0&&TV.id===null&&IN.btn.a))S.nisanJ=1;/* klavye/joystick nişanı kullanılırsa eski nişan halkası görünür */
    if(TV.yon){if(performance.now()-TV.yon.t>900)TV.yon=null;else if(S.mode==='air'){q=[IN.jx,IN.jy];IN.jx=TV.yon.x;IN.jy=TV.yon.y;}}
    if(TV.id!==null&&!TV.pres&&!TV.hava&&TV.uz<12&&performance.now()-TV.t0>190&&(S.mode==='def'||S.mode==='cp')&&mgCtx()==='def'){TV.pres=1;press('d');}
    if(S.vurBek){const V=S.vurBek,b=S.ball;if(S.t-V.t>0.75||b.owner&&b.owner!==S.hero||S.mode!=='atk')S.vurBek=null;else if(b.owner===S.hero||(!b.owner&&!b.held&&dist(b,S.hero)<1.15&&b.z<1.6)){S.vurBek=null;const P=tvPlan(S,V.h);if(P){if(b.owner===S.hero)tvVur(S,P);else if(P.tur==='sut'){S.vur=P;heroShoot(P.p,true);S.vur=null;}else{b.owner=S.hero;tvVur(S,P);}}}}
  }catch(e){console.warn('topa vur',e);}}
  try{return old.apply(this,arguments);}finally{if(q){IN.jx=q[0];IN.jy=q[1];}}})(mgStep);
/* çizerken kısa ağır çekim (Ayarlar'daki ağır çekim açıksa) */
slowWant=(old=>function(){const w=old.apply(this,arguments),S=MG.S;if(TV.id===null||!S||S.phase!=='play'||S.mode!=='atk'||S.ball.owner!==S.hero||TV.uz<16||!ctlCfg().slow)return w;return performance.now()-TV.t0<1100?Math.min(w,0.5):w;})(slowWant);
/* joystick sonuna kadar çekilince depar (KOŞ düğmesi yok) */
ctlSetJ=(old=>function(x,y){const r=old.apply(this,arguments),S=MG.S;if(S&&tvAcik()&&S.dn&&MG.joyOn){const m=Math.hypot(x,y),j=$('#joy'),on=MG.joyTam&&m>0.9;if(on!==!!TV.dep){TV.dep=on;IN.btn.c=on;S.dn.c=on;S.cDown=S.t-0.2;if(on)vib(12);if(j)j.classList.toggle('dep',on);}}
  else if(TV.dep&&S&&S.dn){TV.dep=false;IN.btn.c=false;S.dn.c=false;const j=$('#joy');if(j)j.classList.remove('dep');}return r;})(ctlSetJ);
resetInput=(old=>function(){const r=old.apply(this,arguments);TV.dep=false;if(TV.id!==null)tvIptal();TV.yon=null;return r;})(resetInput);

/* ---------- çizim: büyük top, parmak izi, topun gideceği yol ---------- */
function tvFirca(c,P,renk,w0,w1,a){if(P.length<2)return;c.save();c.globalAlpha=a==null?1:a;c.lineCap='round';c.lineJoin='round';for(const [k,r] of [[3.5,TV_R.M],[0,renk]])for(let i=1;i<P.length;i++){const u=i/(P.length-1);c.strokeStyle=r;c.lineWidth=w0+(w1-w0)*u+k;c.beginPath();c.moveTo(P[i-1].x,P[i-1].y);c.lineTo(P[i].x,P[i].y);c.stroke();}c.restore();}
function tvBuyukTop(c,S){const T=tvTop(),x=T.x,y=T.y,k=TV.id!==null?0.94:1,r=T.r*k,ctx=mgCtx(),kap=ctx==='def'&&S.mode!=='air',B=S.ball,ben=B.owner===S.hero;
  const pas=ctx==='atk'&&!ben&&B.owner;c.save();c.globalAlpha=pas?0.5:1;c.translate(x,y);
  c.fillStyle='rgba(27,22,54,.38)';c.beginPath();c.ellipse(r*0.12,r*0.98,r*0.86,r*0.2,0,0,7);c.fill();
  c.fillStyle=TV_R.M;c.beginPath();c.arc(0,0,r+4,0,7);c.fill();c.fillStyle=kap?TV_R.K:TV_R.B;c.beginPath();c.arc(0,0,r,0,7);c.fill();c.save();c.beginPath();c.arc(0,0,r,0,7);c.clip();
  if(kap){/* rakipte: çapraz iki krampon izi */c.strokeStyle=TV_R.B;c.lineWidth=r*0.16;c.lineCap='round';for(const s of [-1,1]){c.beginPath();c.moveTo(-r*0.42*s,-r*0.38);c.quadraticCurveTo(0,0,r*0.44*s,r*0.34);c.stroke();}}
  else{const d=(B.rot||0)*0.12;c.fillStyle=TV_R.M;const bes=(px,py,q,a)=>{c.beginPath();for(let i=0;i<5;i++){const t=a+i*1.2566;c[i?'lineTo':'moveTo'](px+Math.cos(t)*q,py+Math.sin(t)*q);}c.closePath();c.fill();};bes(0,0,r*0.3,-1.5708+d);c.strokeStyle=TV_R.M;c.lineWidth=Math.max(1.6,r*0.035);for(let i=0;i<5;i++){const t=-1.5708+d+i*1.2566,q=r*0.92;bes(Math.cos(t)*q,Math.sin(t)*q,r*0.3,t+3.1416);c.beginPath();c.moveTo(Math.cos(t)*r*0.3,Math.sin(t)*r*0.3);c.lineTo(Math.cos(t)*r*0.62,Math.sin(t)*r*0.62);c.stroke();}}
  c.fillStyle='rgba(74,58,120,.42)';for(let i=0;i<9;i++)for(let j=0;j<9;j++){const u=(i-4)*r*0.24+(j%2)*r*0.12,v=(j-4)*r*0.21,g=(u*0.75+v)/r;if(g<0.12)continue;c.beginPath();c.arc(u,v,Math.min(1,g*1.1)*r*0.098,0,7);c.fill();}
  c.restore();const ad=ctx==='gk'?'UÇ':S.mode==='air'?'KAFA':kap?'KAP':ctx==='set'?'VUR':ben?'VUR':pas?'':'VOLE';if(ad&&(TV.id===null||TV.uz<14||kap)){c.font=`800 italic ${Math.round(r*0.34)}px "Saira Extra Condensed",sans-serif`;c.textAlign='center';c.textBaseline='alphabetic';c.lineWidth=5;c.strokeStyle=TV_R.M;c.fillStyle=TV_R.B;c.strokeText(ad,0,r*1.42);c.fillText(ad,0,r*1.42);}
  c.restore();
  /* ilk anlarda: parmağın yapacağı hareket */
  if(TV.id===null&&(TV.kul||0)<3&&(ctx==='atk'&&ben||ctx==='set'&&!S.kicked)){const u=(S.t*0.75)%1,P=[];for(let i=0;i<=10;i++){const q=i/10*Math.min(1,u*1.6);P.push({x:x-Math.sin(q*2.4)*r*0.16,y:y+r*0.2-q*r*2.1});}tvFirca(c,P,TV_R.S,3,9,u<0.8?0.9:(1-u)*4.5);}}
function tvYol(c,S,P){/* topun gerçek yolu: aynı çözücü, aynı adım */const b=S.ball;let K;if(P.tur==='sut')K=fzVurHes(S,P,b.owner!==S.hero,0);else{const s0=[S.spin,S.top,S.aim.z];S.spin=S.type==='serbest'?P.fal:0;S.top=P.p<0.4&&S.type==='serbest'?-0.5:0;S.aim.z=P.tz;const q=setParams(clamp(P.p,0.3,0.82));[S.spin,S.top,S.aim.z]=s0;K={tx:P.tx,tz:q.tz,v:q.v,om:q.om*FZ.OM,bs:q.bs};}
  const q=Object.assign({x:b.x,y:b.y,z:Math.max(0.02,b.z)},fzCoz(b.x,b.y,Math.max(0.02,b.z),K.tx,0,Math.max(0.05,K.tz),K.v,K.om,K.bs)),E=fzOrt(S),L=[];for(let i=0;i<200&&q.y>0;i++){if(i%2===0){const s=proj(q.x,q.y,Math.max(0,q.z)+0.11);if(s)L.push(s);}fzAdim(q,1/90,E);}
  const ust=K.tz>GH-0.12,dis=Math.abs(K.tx-34)>3.62,R=ust||dis?TV_R.K:TV_R.S;c.save();c.lineCap='round';for(let i=0;i<L.length-1;i++){if(i%4>1)continue;const u=i/L.length;for(const [w,r] of [[4,TV_R.M],[0,R]]){c.strokeStyle=r;c.lineWidth=6.5-3.6*u+w*0.7;c.beginPath();c.moveTo(L[i].x,L[i].y);c.lineTo(L[i+1].x,L[i+1].y);c.stroke();}}
  const T=proj(K.tx,0,Math.min(3.3,K.tz));if(T){const r=Math.max(7,T.s*0.3);for(const [w,k] of [[5,TV_R.M],[2.4,R]]){c.strokeStyle=k;c.lineWidth=w;c.beginPath();c.arc(T.x,T.y,r,0,7);c.stroke();}}c.restore();}
function tvPasYol(c,S,P){const b=S.ball,A=proj(b.x,b.y,0),d=P.es?dist(P.es,b):P.uz,x=P.es?P.es.x+P.es.vx*0.4:b.x+P.w.x*d,y=P.es?P.es.y+P.es.vy*0.4-(P.ara?5:0):b.y+P.w.y*d;if(!A)return;const L=[];for(let i=0;i<=16;i++){const u=i/16,q=proj(b.x+(x-b.x)*u,b.y+(y-b.y)*u,P.hava||P.tur==='uzun'?Math.sin(u*Math.PI)*d*0.16:0.05);if(q)L.push(q);}
  c.save();c.lineCap='round';for(let i=0;i<L.length-1;i+=2)for(const [w,r] of [[7,TV_R.M],[3.6,TV_R.B]]){c.strokeStyle=r;c.lineWidth=w;c.beginPath();c.moveTo(L[i].x,L[i].y);c.lineTo(L[i+1].x,L[i+1].y);c.stroke();}c.restore();}
function tvCiz(c){const S=MG.S;if(!S||!tvAcik())return;{const d=S.mode==='set'&&!S.kicked;if(d!==TV.dur){TV.dur=d;$('#mvStage').classList.toggle('tv-dur',d);}}const el=$('#mgTut');if(el&&!el.hidden)return;
  if(S.phase==='play'){const ctx=mgCtx();if(!(ctx==='set'&&S.kicked))tvBuyukTop(c,S);}
  if(TV.son){const u=(performance.now()-TV.son.t)/260;if(u<1)tvFirca(c,TV.son.p,TV_R.S,4,13,1-u);else TV.son=null;}
  MG.salPas=null;if(TV.id===null||S.phase!=='play'){if(S.salla)S.salla=0;return;}
  const h=TV.uz>=14?tvCizgi(TV.p):null;if(TV.p.length>1)tvFirca(c,TV.p,TV_R.S,4,13);const ctx=mgCtx();
  S.salla=(ctx==='atk'||ctx==='set'&&!S.kicked)&&!S.tac&&TV.uz>8?clamp(0.25+TV.uz/170,0,1):0;
  if(!h||(ctx!=='atk'&&ctx!=='set')||S.mode==='air'||S.kicked)return;if(ctx==='atk'&&S.ball.owner&&S.ball.owner!==S.hero)return;const P=tvPlan(S,h);if(!P)return;let ad='';
  if(P.tur==='sut'||P.tur==='duran'){tvYol(c,S,P);ad=P.tz>GH-0.12?'ÜSTTEN!':Math.abs(P.fal)>0.18?'FALSOLU':P.p<0.42&&P.tz>1.05?'KALDIRMA':P.tz<0.5?'YERDEN':'ŞUT';}
  else if(P.tur==='orta'){const q=proj(P.x,P.y,0);if(q){c.strokeStyle=TV_R.S;c.lineWidth=3;c.beginPath();c.ellipse(q.x,q.y,q.s*1.3,q.s*0.5,0,0,7);c.stroke();}ad='ORTA';}
  else{MG.salPas=P.es||null;tvPasYol(c,S,P);ad=S.tac?'TAÇ':P.tur==='uzun'?'UZUN TOP':P.hava?'HAVADAN':P.ara?'ARA PASI':P.es?'PAS':'BOŞLUĞA';}
  /* güç ve ad: büyük topun çevresinde */const T=tvTop(),r=T.r+13;c.save();c.lineCap='butt';for(const [w,k,g] of [[13,TV_R.M,1],[7,P.p>0.82?TV_R.K:TV_R.S,P.p]]){c.strokeStyle=k;c.lineWidth=w;c.beginPath();c.arc(T.x,T.y,r,-Math.PI/2,-Math.PI/2+Math.PI*2*g);c.stroke();}
  c.font='800 italic 26px "Saira Extra Condensed",sans-serif';c.textAlign='center';c.lineWidth=6;c.strokeStyle=TV_R.M;c.fillStyle=ad==='ÜSTTEN!'?TV_R.K:TV_R.B;const y=T.y-r-14,x=clamp(T.x,60,MG.W-60);c.strokeText(ad,x,y);c.fillText(ad,x,y);c.restore();}
window.mgDrawExtra=(old=>function(c){if(old)try{old(c);}catch(e){}try{tvCiz(c);}catch(e){console.warn('topa vur çizim',e);}})(window.mgDrawExtra);

/* ipuçları: düğmeden söz eden cümleler çıkar, yerine çizerek oynamanın karşılığı gelir */
const TV_DUG=/ŞUT|PAS\b|KOŞ|MÜDAHALE|\bKAY\b|PRES|PLONJON|AÇI|ÇIK\b|KAFA|TUT\b|YUMRUK|UZUN|ORTA\b|TAÇ|[Jj]oystick|basılı|düğme|nişang|Noktalı|Güç çubuğu/;
function tvIpucu(S,t){const c=S.type==='penalti'?'Topun üstünden köşeye doğru çiz. Hızlı çizgi sert, uzun çizgi yüksek gider.':S.type==='korner'&&S.ck==='take'?'Ortanın düşeceği yere doğru çiz; uzun çizgi uzak direğe gider, eğri çizgi falso verir.':S.type==='serbest'?'Topun üstünden çiz: yön köşe, hız güç, uzunluk yükseklik. Duvarı dolanmak için çizgiyi bük.':S.gkm==='save'&&!S.pzPen?'Şut çıkınca o köşeye doğru çiz ve uç. Yukarı çizersen kaleden çıkarsın, dokunursan açını düzeltirsin.':S.pzPen?'Vuruş anında uçacağın köşeye doğru çiz.':S.mode==='air'?'Topun düşeceği yere koş; top gelince dokun ve kafanın yönünü çiz.':S.mode==='def'||S.mode==='cp'?'Dokun: ayakta müdahale. Rakibe doğru çiz: kayarak müdahale. Basılı tut: pres.':S.bu?'Arkadaşına doğru çiz: pas. Uzun ve hızlı çiz: uzun top.':S.ball.owner===S.hero?'Kaleye doğru çiz: şut. Arkadaşına doğru çiz: pas. Dokun: çalım.':'Boşa koş; top gelirken çizersen ilk dokunuşta vurursun.';
  const k=String(t||'').split(/(?<=[.!?])\s+/).filter(q=>q&&!TV_DUG.test(q));return (k.length?k.slice(0,2).join(' ')+' ':'')+c;}
startMoment=(old=>function(){const r=old.apply(this,arguments);try{const S=MG.S,h=$('#mgHint');TV.son=null;if(S&&h&&tvAcik()&&!h.classList.contains('gone')&&!/^tr_/.test(S.type||''))h.textContent=tvIpucu(S,h.textContent);}catch(e){}return r;})(startMoment);

/* ---------- Ayarlar → Kontroller: düzen seçimi ve görünüm ---------- */
openControls=(old=>function(){const r=old.apply(this,arguments);try{const box=document.querySelector('.ctl-box');if(!box||CTLU.pane!=='touch'||box.querySelector('.tv-sec'))return r;const C=ctlCfg(),v=C.duzen==='vur',d=document.createElement('div');d.className='tv-sec';
    const seg=(ad,act,L,cur)=>`<div class="ctl-row"><span>${ad}</span><div class="seg">${L.map(([k,l])=>`<button class="chip" aria-pressed="${String(cur)===String(k)}" data-act="${act}" data-k="${k}">${l}</button>`).join('')}</div></div>`;
    d.innerHTML=seg('Düzen','tvDuzen',[['vur','Topa vur'],['tus','Düğmeler']],C.duzen)+(v?seg('Parmak','tvHis',[[0,'Hafif'],[1,'Normal'],[2,'Sert']],C.his)+seg('Koşu','ctlHand',[['R','Solda'],['L','Sağda']],C.hand)+`<p class="muted ctl-note">Sağdaki büyük topun üstünden parmağını kaydır: <b>yön</b> nereye, <b>hız</b> ne kadar sert, <b>uzunluk</b> ne kadar yüksek, <b>eğri</b> ne kadar falsolu. Arkadaşına doğru çizersen pas olur. Kısa dokunuş çalım ya da müdahale; savunmada basılı tutmak pres. Joystick’i sonuna kadar çekince depar.</p>`:'')+seg('Görüntü','tvGor',[['afis','Afiş (3B)'],['duz','Sade (2B)']],afIste()?'afis':'duz');
    const pane=box.querySelector('.ctl-pane');pane.after(d);if(v)box.classList.add('tv-on');else box.classList.remove('tv-on');}catch(e){console.warn(e);}return r;})(openControls);
ACTX.tvDuzen=el=>{ctlCfg().duzen=el.dataset.k==='tus'?'tus':'vur';ctlSave();tvKur();openControls();};
ACTX.tvHis=el=>{ctlCfg().his=+el.dataset.k;ctlSave();openControls();};
ACTX.tvGor=el=>{try{localStorage.setItem(AF_LS,el.dataset.k==='duz'?'duz':'afis');}catch(e){}openControls();};
/* öğretici kartı yeni kontrolü anlatır */
const TV_TUT=[['KOŞ','Sol yarıda dokun ve sürükle: oyuncun o yöne koşar. Sonuna kadar çekersen depar atar.'],['VUR','Sağdaki büyük topun üstünden kaleye doğru çiz. Ekranda çizdiğin yön, topun gideceği yöndür.'],['HIZ','Hızlı çizgi sert, yavaş çizgi yumuşak vuruş.'],['BOY','Kısa çizgi yerden, uzun çizgi yüksekten. Çok uzun çizersen üstten gider.'],['EĞRİ','Çizgiyi belirgin bükersen top falso alır; düz çizgi düz gider.'],['PAS','Arkadaşına doğru çiz. Uzun çizgi havadan, sert çizgi koşu yoluna.'],['DOKUN','Top sendeyken çalım, rakipteyken ayakta müdahale. Rakibe doğru çizersen kayarsın, basılı tutarsan pres yaparsın.']];
const TV_TUTK=[['YÖN','Sol yarıda sürükle: kalede yan yan kay, açıyı daralt.'],['UÇ','Şut çıkınca sağdaki topun üstünden o köşeye doğru çiz. Erken atlarsan ters köşe yersin.'],['ÇIK','Yukarı çiz: forvetin üstüne çık, açıyı kapat.'],['DOKUN','Topa göre ideal yere geç. Ortada havadaki topu yakala.'],['YUMRUK','Ortada kalabalık varsa çiz: topu yumrukla.'],['DAĞIT','Top sendeyken arkadaşına doğru çiz; uzun çizgi uzun vuruş.']];
v154TutFill=(old=>function(){const r=old.apply(this,arguments);try{if(tvAcik()&&('ontouchstart' in window||matchMedia('(pointer:coarse)').matches)){const card=$('#mgTut .tut-card');if(card){const gk=G&&G.p&&G.p.pos==='KL';card.innerHTML=`<h3>${gk?'Kaleci kontrolleri':'Topa vur'}</h3><ul>${(gk?TV_TUTK:TV_TUT).map(([a,b])=>`<li><b>${a}</b><span>${b}</span></li>`).join('')}</ul><p>Eski düğmeleri istersen: Ayarlar → Kontroller → Düğmeler.</p><button class="cta sm" type="button" data-act="tutGo">Anladım, oyna</button>`;}}}catch(e){}return r;})(v154TutFill);

/* ---------- kontrol sınamaları (tools/an_test.js --fizik) ---------- */
function tvSina(){const out=[],ok=(ad,k,d)=>out.push({ok:k?1:0,ad,d:String(d)}),S0=MG.S,n2=x=>Math.round(x*100)/100,iz=(dx,dy,ms,eg,geri)=>{const T=performance.now(),P=[],n=14,L=Math.hypot(dx,dy);if(geri)for(let i=0;i<6;i++)P.push({x:300,y:600+i*10,t:T-ms-300+i*40});for(let i=0;i<=n;i++){const u=i/n,b=Math.sin(u*Math.PI)*eg;P.push({x:300+dx*u-dy*b,y:(geri?650:600)+dy*u+dx*b,t:T-ms+ms*u});}return P;};
  for(let e=$('#mvStage');e;e=e.parentElement)e.hidden=false;const xs=Object.values(CLUBS).filter(c=>c&&c.c1);const kur=id=>{const sc=PZ_SC[id];PZ.cur={sc};const S=MG.S=makeChance(sc.type,{cond:90,wx:'acik',wind:0,us:xs[3],opp:xs[9],a:Object.assign({},G.p.a),energy:90,morale:60,up:{},pos:'FW',num:9,sub:sc.sub||null});mgSetup();camMode();const t=camTarget();MG.cam.x=t.x;MG.cam.y=t.y;S.phase='play';return S;};
  try{
    {let m=0;for(const a of [-1.2,-.5,0,.4,1.3])for(const L of [60,150,280])m=Math.max(m,Math.abs(tvCizgi(iz(Math.sin(a)*L,-Math.cos(a)*L,150,0)).fal));const e=tvCizgi(iz(4,-180,150,.045)).fal;ok('düz ya da hafif titrek çizgi falso vermez (plase kendiliğinden olmaz)',m===0&&e===0,m+' / '+e);}
    {const s=tvCizgi(iz(0,-200,160,.25)).fal,t=tvCizgi(iz(0,-200,160,-.25)).fal;ok('belirgin eğri falso verir, yönü eğriye göre',s*t<0&&Math.abs(s)>.4,n2(s)+' / '+n2(t));}
    {const h=tvCizgi(iz(0,-160,130,0,1));ok('önce geri çekip sonra vurmak: vuruş son hamledir',h.geri&&h.dy<-.98&&Math.abs(h.uz-160)<4,n2(h.dy)+' '+n2(h.uz));}
    {const v=[600,300,140,70].map(ms=>tvCizgi(iz(0,-200,ms,0)).p),y=[60,150,260].map(L=>tvCizgi(iz(0,-L,150,0)).y);ok('hızlı çizgi sert, uzun çizgi yüksek',v.every((q,i)=>!i||q>v[i-1])&&y.every((q,i)=>!i||q>y[i-1]),v.map(n2).join(' ')+' · '+y.map(n2).join(' '));}
    {/* ekranda çizilen yön = topun ekranda gittiği yön */const S=kur('f_birebir'),b=S.ball;let m=0;for(const a of [-1.4,-.7,-.2,.1,.6,1.2,2.2]){const h={dx:Math.sin(a),dy:-Math.cos(a)},w=tvSaha(b,h),O=proj(b.x,b.y,0),Q=proj(b.x+w.x*3,b.y+w.y*3,0),k=Math.atan2(Q.y-O.y,Q.x-O.x)-Math.atan2(h.dy,h.dx);m=Math.max(m,Math.abs(Math.atan2(Math.sin(k),Math.cos(k))));}ok('çizilen yön topun ekrandaki yönüdür (<1°)',m<.0175,n2(m*57.3)+'°');}
    {const S=kur('serbest'),b=S.ball,O=proj(b.x,b.y,0),T=proj(36,0,0),l=Math.hypot(T.x-O.x,T.y-O.y),P=tvPlan(S,tvCizgi(iz((T.x-O.x)/l*200,(T.y-O.y)/l*200,140,0)));ok('serbest vuruşta nişan çizilen yere gider',P&&P.tur==='duran'&&Math.abs(P.tx-36)<.35,P&&n2(P.tx));}
    {const S=kur('f_ceza'),b=S.ball,m=actMates()[0],O=proj(b.x,b.y,0),T=proj(m.x+m.vx*.3,m.y+m.vy*.3,0),l=Math.hypot(T.x-O.x,T.y-O.y),P=tvPlan(S,tvCizgi(iz((T.x-O.x)/l*90,(T.y-O.y)/l*90,300,0)));ok('arkadaşa doğru çizgi pastır',P&&P.tur==='pas'&&P.es===m,P&&P.tur);}
  }catch(e){ok('sınama hatası',0,e.stack);}MG.S=S0;return out;}
