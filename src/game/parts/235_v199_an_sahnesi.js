/* ================= v199: futbolcu anları maçın 3B motorunda =================
   Anlar artık teknik direktör maçıyla aynı stat, ışık ve futbolcularla (Ado3D) çizilir; ayrı bir model ya da el çizimi görünüm yoktur.
   Fizik ve yapay zekâ aynen 012/168/172/229'dadır. Burası yalnız görüntüdür: her karede oyunun durumunu okur ve motora
   "kim nerede, topa ne zaman vuruyor, nereye uçuyor" diye bildirir (vuruş, kafa, kayma, düşme, sendeleme, plonjon, baraj, sevinç).
   Saha: an x (0-68) → motor z, an y (kaleden uzaklık) → motor x = 105 - y. #pitch tuvali üstte saydam kalır (nişan, ad, parçacık).
   WebGL2 yoksa ya da Ayarlar'dan "Sade (2B)" seçilirse 169'un 2B çizimi sürer. */
const AN3_LS='af_gorunum_v198',AN3_K={h:5.6,b:10.8,f:1.3};/* kamera: yükseklik, geriye mesafe, yakınlaştırma */
const AN3={R:null,cv:null,olu:0,S:null,n:0,clk:0,now:0,st:0,boy:'',key:'',dpr:0,yav:0,son:0,kn:0,bekT:0,T:0,ST:null};
function an3Iste(){try{return localStorage.getItem(AN3_LS)!=='duz';}catch(e){return true;}}
function an3Acik(){return !AN3.olu&&an3Iste()&&!!window.Ado3D&&Ado3D.supported();}
/* maçın havası ve saati: aynı maç hep aynı ışıkta; futbolcu anı ve 3B yayın aynı işlevi kullanır */
function havaSec(a,b,wx){if(/yagmur|saganak|kar/.test(String(wx&&wx.k||wx||'')))return 'bulut';const g=typeof G!=='undefined'&&G&&G.s?String(G.season||'')+(G.s.day||''):'';return ['altin','gece','gunduz','gece','bulut','altin'][hash(String(a||'')+'|'+String(b||'')+g)%6];}
function an3Kur(){if(AN3.R&&!AN3.R.lost)return true;const p=$('#pitch');if(!p)return false;an3Kapat();
  try{const v=document.createElement('canvas');v.id='an3GL';v.setAttribute('aria-hidden','true');p.parentNode.insertBefore(v,p);AN3.cv=v;
    const hw=Ado3D.hw(),q=hw?(Math.min(window.innerWidth,window.innerHeight)<700?'mid':'high'):'low';
    AN3.R=Ado3D.create(v,{PW:105,PH:68,C:{PA_Y0:34-20.16,PA_Y1:34+20.16},quality:q});AN3.boy=AN3.key='';AN3.bekT=performance.now();
    if(!AN3.R)throw Error('3B açılamadı');AN3.R.onLost=()=>{an3Kapat();};return true;
  }catch(e){console.warn('an 3B',e);an3Kapat();AN3.olu=1;return false;}}
function an3Kapat(){if(AN3.R)try{AN3.R.onLost=null;AN3.R.dispose();}catch(e){}if(AN3.cv)AN3.cv.remove();AN3.R=AN3.cv=null;AN3.S=null;AN3.key=AN3.boy='';clearTimeout(AN3.T);}
/* oyuncu görünüşü (012 / 016'daki alanlardan) */
function an3Bak(e,i){const h=e.isC&&G&&G.p&&G.p.h?G.p.h*100:180+((e.hgt||1)-1)*83,m=clamp(h,163,203)/100;
  return {team:e.side==='us'?0:1,role:e.isGK?'GK':'MID',name:e.isC?PN():e.pname||'',h:m*100,w:22.4*(e.bld||1)*m*m,skc:f3Hex(e.skin),hcc:f3Hex(e.hs==='bald'?'#2a211c':e.hair),hs:F3_HS[e.hs]!=null?F3_HS[e.hs]:1,bd:e.bd==='full'?2:e.bd?1:0,ft:'R',bt:e.isC?krTas():null,db:{no:e.num}};}
function an3Mac(S){const R=AN3.R,us=S.all.find(e=>e.side==='us'&&!e.isGK)||S.hero,op=S.all.find(e=>e.side==='opp'&&!e.isGK),ku=us.kit,ko=op?op.kit:{shirt:S.C.opp.c1||'#223a7a',trim:S.C.opp.c2,shorts:'#20242c',socks:S.C.opp.c1},kt=k=>({p3:k.p3,shorts:k.shorts,socks:k.socks,trim:k.trim});
  R.setHava(havaSec(S.C.us&&S.C.us.id,S.C.opp&&S.C.opp.id,S.wx));
  R.setMatch({keep:1,cols:[ku.shirt,ko.shirt],names:[S.C.us.short||S.C.us.name,S.C.opp.short||S.C.opp.name],players:S.all.map(an3Bak),kits:[kt(ku),kt(ko)]});
  const n=S.all.length;AN3.S=S;AN3.n=n;AN3.ev=null;AN3.faz=S.phase;AN3.sev=0;AN3.boy='';AN3.clk+=10;S.all.forEach(e=>e._a3=null);
  AN3.V={x:new Float32Array(n),y:new Float32Array(n),fx:new Float32Array(n),fy:new Float32Array(n),bx:0,by:0,bz:0,owner:-1,rx:null,ry:null,rfx:0,rfy:1,ar:null,fo:null};
  AN3.ST={now:0,v:AN3.V,cam:{mode:'bcast',zoom:1,replay:false,vs:false,dead:null,style:'std'},rings:[],hasGround:false,tscale:1,celeb:null,refPose:null,refCard:null,refCardT:-1,varOn:false,crowdPulse:0,crowdSide:0,carry:null,clock:0,ready:new Float32Array(Math.max(22,n)),voff:null,hand:-1,gkIds:[S.all.findIndex(e=>e.isGK&&e.side==='us'),S.all.findIndex(e=>e.isGK&&e.side!=='us')],noAct:false};}

/* ---------- durumdan harekete ---------- */
const an3X=y=>105-y,an3D=(vx,vy)=>{const l=Math.hypot(vx,vy)||1;return [-vy/l,vx/l];};
/* vuruş: (x,y,z) temas noktası, (vx,vy,vz) topun çıkış hızı; t0 hazırlık, tc temas, c0 fizikte topun çıktığı an */
function an3Vur(i,e,x,y,z,vx,vy,vz,t0,tc,c0){const v=Math.hypot(vx,vy),D=an3D(vx,vy),yon=(x-e.x)*-vy+(y-e.y)*vx,sol=yon<-0.12&&!e.isC?-1:1,tur=v>19||AN3.S.ball.kind==='shot'&&v>13?2:vz>4?1:0;
  AN3.R.gkAct(i,18,t0,tc,[an3X(y),x,Math.max(0,z),D[0],D[1],sol,tur,clamp(v/30,0.25,1),-e.vy,e.vx,1,Math.min(c0==null?tc:c0,tc)]);}
/* topun kalecinin hizasından geçeceği yer ve süre; tekrarda kayıttan okunur */
function an3Gecis(S,e){const b=S.ball;if(S.phase!=='replay')return !b.owner&&b.vy<0?fzGecis(e.y):null;const F=S.rp&&S.rp.f;if(!F)return null;for(let k=Math.floor(S.rp.k)+1;k<F.length;k++){const p=F[k-1].b,q=F[k].b;if(p[1]>e.y&&q[1]<=e.y)return {x:q[0],z:q[2],t:(k-S.rp.k)/60};}return null;}
/* kaleci: uçacağı nokta gerçek uzanışını aşmaz (görüntüde yetişip topu geçirmez) */
function an3Dal(S,i,e,s,D){const R=AN3.R,c=AN3.clk,b=S.ball,q=an3Gecis(S,e),tk=clamp(q?q.t:0.36,0.2,0.9),en=1.1+6.2*tk;let X,Z;/* en: bu sürede bir kalecinin elinin gidebileceği en uzak nokta */
  if(e.gkD){const d=e.gkD,m=d.dir*(d.v*d.dur*0.8+0.85),g=q&&Math.sign(q.x-e.x)===d.dir?q.x-e.x:m;X=e.x+(d.dir?d.dir*Math.min(Math.abs(g),Math.abs(m),en):0);Z=q?clamp(q.z+0.1,0.15,2.35):0.9;}
  else{const dir=Math.sign(D.tx-e.x)||1,vm=(2.7+(e.str||60)*0.024)*(S.type==='penalti'?0.8:1),uz=vm*Math.max(0.05,tk-0.07)+1.05+(e.str||60)*0.003;X=e.x+dir*Math.min(Math.abs(D.tx-e.x),uz,en);Z=clamp(D.tz,0.1,2.4);}
  if(s.dal){const a=R.actor(i),k=a&&a.ac;if(k&&k.k===1&&k.init&&k.cpx!=null&&!k.out&&c<k.tc-0.04&&Math.abs(X-s.dal[0])+Math.abs(Z-s.dal[1])>0.08){const dx=an3X(e.y)-k.cpx,dz=X-k.cpz;k.cL=clamp(dx*k.ccy-dz*k.csy,-1,1);k.cF=0;k.cY=clamp(Z-k.cph,-0.6,0.6);if(!k.cT0)k.cT0=c;s.dal=[X,Z];}return;}
  s.dal=[X,Z];R.gkAct(i,1,c,c+tk,[c,an3X(e.y+0.25/* eller topu gövdenin önünde karşılar */),X,Math.max(0.02,Z-0.05),0,0,0,an3X(b.y),b.x,S.type==='penalti'?1:0,1]);}
function an3Olay(S){const R=AN3.R,b=S.ball,c=AN3.clk,L=S.all,rp=S.phase==='replay';
  /* gol tekrarı: kayıt önceden bilindiği için vuruş, temastan önce geriye savurmayla başlar */
  if(rp&&S.rp){if(!AN3.ev){AN3.ev=[];const F=S.rp.f;for(let k=1;k<F.length-2;k++)for(let i=0;i<L.length;i++)if((F[k].e[i]||[])[8]>((F[k-1].e[i]||[])[8]||0)+0.1){const A=F[k].b,B=F[k+2].b;AN3.ev.push({k,i,v:[(B[0]-A[0])*30,(B[1]-A[1])*30,(B[2]-A[2])*30],p:F[Math.max(0,k-1)].b});}}
    for(const v of AN3.ev)if(!v.ok&&v.k-S.rp.k<20){v.ok=1;const e=L[v.i],dt=Math.max(0,(v.k-S.rp.k)/60);if(e&&Math.hypot(v.v[0],v.v[1])>4&&v.p[2]<1.3)an3Vur(v.i,e,v.p[0],v.p[1],v.p[2],v.v[0],v.v[1],v.v[2],c+Math.max(0,dt-0.3),c+dt);}}
  for(let i=0;i<L.length;i++){const e=L[i],s=e._a3||(e._a3={k:e.kickT||0,s:0,d:0,g:0,j:null,z:0,kay:-9,dal:null,vur:-9,bar:0});
    /* duran topa koşu: temas anı bellidir */
    if(e===S.hero&&S.run&&s.run!==S.run){s.run=S.run;const T=S.run.T-S.run.t,D=[S.run.ux,S.run.uy],v=12+(S.run.p||0.5)*16;an3Vur(i,Object.assign({},e,{vx:D[0]*4,vy:D[1]*4}),b.x,b.y,b.z,D[0]*v,D[1]*v,S.type==='korner'?6:2,c+Math.max(0,T-0.3),c+T);s.vur=c+T;}
    const kt=e.kickT||0;if(!rp&&kt>s.k+0.1&&c>s.vur+0.15){const v=Math.hypot(b.vx,b.vy);
      if(S.mode==='air'&&b.last===e&&b.z>1.1){const a=R.actor(i),k=a&&a.ac;if(k&&k.k===11&&k.init&&c<k.te-0.2)Object.assign(k,{out:1,hold:1,prov:0,bnd:0,h0t:c-0.001,h1t:c+0.022,hx:an3X(b.py),hy:0.17+b.pz,hz:b.px,hx0:null,drop:0,tau:0.06});/* sıçrayan oyuncunun alnındaki top o anda çıkar */else{const D=an3D(b.vx,b.vy);R.gkAct(i,11,c-0.04,c+0.03,[an3X(b.y),b.x,b.z,0,0,0.05,3,Math.atan2(D[0],D[1]),0,-e.vy,e.vx]);}}
      else if(b.last===e&&!b.owner&&v>2.5){an3Vur(i,e,b.px!=null?b.px:b.x,b.py!=null?b.py:b.y,b.pz||0,b.vx,b.vy,b.vz,c-0.11,c+0.07,c);s.vur=c;}
      else if(!e.isGK&&!(e.slide>0)){const o=b.owner&&b.owner!==e?b.owner:null,D=an3D(b.x-e.x,b.y-e.y);R.gkAct(i,12,c-0.02,c+0.15,[an3X(b.y),b.x,o?an3X(o.y):an3X(b.y)+D[0],o?o.x:b.x+D[1],0,1,((b.x-e.x)*e.fy-(b.y-e.y)*e.fx)>0?-1:1,0,0.2,-e.vy,e.vx]);}}
    s.k=kt;
    const sl=e.slide||0;if(sl>s.s+0.15&&!e.isGK){const v=Math.hypot(e.vx,e.vy)||1,d=Math.hypot(b.x-e.x,b.y-e.y),y=d<3?[b.x,b.y]:[e.x+e.vx/v*2,e.y+e.vy/v*2];s.kay=c;R.gkAct(i,12,c-0.03,c+0.27,[an3X(y[1]),y[0],an3X(y[1]),y[0],0,3,i%2?1:-1,0,0,-e.vy,e.vx]);}s.s=sl;
    const dn=e.down||0;if(dn>s.d+0.2&&c>s.kay+1.4){const v=Math.hypot(e.vx,e.vy),D=v>0.6?an3D(e.vx,e.vy):[-e.fy,e.fx];
      if(e.isGK)R.gkAct(i,3,c,c+0.3,null);else if(dn>0.75)R.gkAct(i,14,c,c+0.2,[D[0],D[1],v>2.2?1:2,clamp(dn-1.1,0.25,2.4),v]);else R.gkAct(i,13,c,c+0.1,[D[0],D[1],0,clamp(dn+0.15,0.3,1)]);s.g=9;}s.d=dn;
    const g=e.stag||0;if(g>s.g+0.13&&!(dn>0)&&!(e.isGK&&g>0.8)){const D=[-(e.vy||-e.fy),e.vx||e.fx];R.gkAct(i,13,c,c+0.08,[D[0],D[1],0,clamp(g+0.1,0.3,1)]);}s.g=g;
    /* sıçrama: temas, sıçramanın tepesinde */
    const jt=e.jumpT,zz=e.z||0;if((jt!=null&&jt!==s.j&&S.t>=jt)||(rp&&zz>0.02&&s.z<=0.02)){const q=!b.owner&&b.z>0.6?predictPath()[4]:null,yk=q&&Math.hypot(q.x-e.x,q.y-e.y)<2.2;
      if(e.isGK){const u=yk?Math.min(1,0.6/(Math.hypot(q.x-e.x,q.y-e.y)||1)):0;if(!e.gkD)R.gkAct(i,2,c,c+0.32,[an3X(e.y+(yk?(q.y-e.y)*u:0)),e.x+(yk?(q.x-e.x)*u:0),yk?clamp(q.z,1.6,2.75):2.4,0,0,0,0,an3X(b.y),b.x]);}
      else if(!e.wall){const D=an3D(34-e.x,-e.y);R.gkAct(i,11,c-0.04,c+0.24,[an3X(yk?q.y:e.y),yk?q.x:e.x,yk?clamp(q.z+0.11,1.75,2.55):2.15,0,0,0.45,0,Math.atan2(D[0],D[1]),0,-e.vy,e.vx]);}}s.j=jt;s.z=zz;
    /* kafa topu: temas anında topu alan bellidir, öteki boşa sıçramıştır */
    {const a=R.actor(i),k=a&&a.ac;if(k&&k.k===11&&!k.out&&k.mode!==3&&c>k.tc-0.05)R.oaOut(i,3,c);}
    /* baraj */
    if(e.wall){if(!s.bar){s.bar=1;R.gkAct(i,10,c,c+99,[an3X(b.y),b.x,1]);}else if(s.bar===1&&(S.kicked||rp&&zz>0.02)){s.bar=2;R.spUpd(i,10,c+0.04,[0,0,1],c);}}
    /* kaleci */
    if(e.isGK){const D=rp&&!e.diving?null:e.dive;if(D&&(!e.gkD||e.gkD.dir||!s.dal)&&(e.diving||Math.abs(D.tx-e.x)>0.25||!rp))an3Dal(S,i,e,s,D);else if(!D&&!e.gkD)s.dal=null;
      if(b.held===e&&!s.tut){s.tut=1;const a=R.actor(i),k=a&&a.ac;if(!(k&&k.k<3&&c<(k.init?k.te:k.tc+1)))R.gkAct(i,b.z>1.3?2:1,c-0.02,c+0.14,b.z>1.3?[an3X(b.y),b.x,b.z,0,0,0,0,an3X(e.y+5),e.x]:[c,an3X(b.y),b.x,b.z,0,0,0,an3X(e.y+5),e.x,0,1]);R.gkOut(i,1,c,an3X(b.y),b.x,b.z);}else if(b.held!==e)s.tut=0;
      if(s.dal&&!s.cel&&!b.held&&b.last===e&&S.t-b.lastT<0.1){s.cel=1;R.gkOut(i,2,c,an3X(b.y),b.x,b.z);}if(!s.dal)s.cel=0;
      AN3.ST.ready[i]=!e.diving&&b.held!==e&&Math.hypot(b.x-e.x,b.y-e.y)<24?1:0;}}
  if(S.phase==='end'&&AN3.sev!==S.res){AN3.sev=S.res;an3Sevinc(S);}}
/* anın sonu: sevinç ya da hayal kırıklığı (yalnız jest; yürüyüş fiziktedir) */
function an3Sevinc(S){const k=S.res&&S.res.code||'',c=AN3.clk,R=AN3.R,gol=/^(goal|assist|tmGoal)$/.test(k),yedi=/conc/.test(k),kac=/^(wide|over|post|saved|miss|tmMiss|out|blocked)$/.test(k);let n=0;
  S.all.forEach((e,i)=>{if(e.wall&&gol)return;const biz=e.side==='us',sev=gol?biz:yedi?!biz:false;if(!sev&&!(kac&&e===S.hero)&&!((gol||yedi)&&!sev&&(i%2||e.isGK)))return;let m,t0=0.25,d=3;
    if(e===S.hero&&gol&&k==='goal'){m={ucak:13,yumruk:12,kos:6,diz:6}[e.celK]||6;if(e.celK==='diz'){R.gkAct(i,20,c+0.2,c+0.5,[0,0,6,1,0,1]);R.gkAct(i,20,c+1.3,c+1.5,[0,0,14,2.4,4,1]);return;}d=2.8;}
    else if(sev){m=[15,12,1,15,6][n++%5];if(m===1)m=15;t0=0.15+n*0.12;}
    else if(e===S.hero&&kac){m=1;t0=0.35;d=1.8;}else{m=[9,4,1][i%3];t0=0.5+i%4*0.15;}
    R.gkAct(i,20,c+t0,c+t0+0.2,[0,0,m,d,0,i%2?1:-1]);});}

/* ---------- çizim ---------- */
function an3Halka(S){const D=AN3.ST.rings;D.length=0;if(S.phase!=='play'&&S.phase!=='intro')return;const h=S.hero,b=S.ball;
  const hi=h?S.all.indexOf(h):-1,A=hi>=0?AN3.R.actor(hi):null,hx=A&&A.dX===A.dX&&A.dX!=null&&Math.hypot(A.dX-an3X(h.y),A.dZ-h.x)<2.5?A.dX:h&&an3X(h.y),hz=hx!==(h&&an3X(h.y))?A.dZ:h&&h.x;
  if(h)D.push({x:hx,z:hz,r:0.62,col:S.stam>0.28?[1,1,1]:[1,0.42,0.3],a:0.55});
  if(S.phase==='play'&&S.mode==='atk'&&b.owner===h&&typeof passPick==='function'){const t=MG.salPas||passPick();if(t)D.push({x:an3X(t.y),z:t.x,r:0.7,col:[0.45,0.95,1],a:0.6});}
  if(S.mode==='air'&&S.kicked&&S.drop&&b.kind==='cross')D.push({x:an3X(S.drop.y),z:S.drop.x,r:0.9,col:[1,0.85,0.35],a:0.6});
  if(S.pressing&&S.pressT)D.push({x:an3X(S.pressT.y),z:S.pressT.x,r:0.75,col:[1,0.6,0.25],a:0.6});}
function an3Bekle(S,c){/* gölgelendiriciler hazırlanırken an başlamaz */if(S.phase==='intro')S.introT=Math.max(S.introT,0.55);const W=MG.W,H=MG.H;c.setTransform(MG.dpr,0,0,MG.dpr,0,0);c.fillStyle='#0a1210';c.fillRect(0,0,W,H);c.font='600 14px "Barlow Semi Condensed",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='rgba(255,255,255,.72)';c.fillText('Saha hazırlanıyor…',W/2,H*0.5);return true;}
function an3Ciz(S,c){if(!an3Acik()||!an3Kur())return false;const R=AN3.R,W=MG.W,H=MG.H;
  try{
    if(AN3.S!==S||AN3.n!==S.all.length)an3Mac(S);if(!AN3.dpr)AN3.dpr=Math.min(MG.dpr,Ado3D.hw()?W<700?1.6:2:1);
    const bk=W+'x'+H+'@'+AN3.dpr;if(bk!==AN3.boy){AN3.boy=bk;R.setSize(W,H,AN3.dpr);}
    if(S.phase!==AN3.faz){if(S.phase==='replay'||AN3.faz==='replay'){R.gkClear();R.cutActors();R.cutBall();AN3.clk+=1;AN3.ev=null;S.all.forEach(e=>e._a3=null);}AN3.faz=S.phase;}
    if(S.phase==='replay'&&S.rp&&S.rp.k>0&&!S.rp.kes){S.rp.kes=1;R.gkClear();R.cutActors();R.cutBall();S.all.forEach(e=>{if(e._g)e._g.lx=null;});}/* kaydın ilk karesi: önceki yerden süzülme yok */
    const tD=S.t-(1-clamp(MG.gK==null?1:MG.gK,0,1))/120,dt=clamp(tD-(S.a3t==null?tD-1/60:S.a3t),0,0.1)*(S.phase==='replay'?0.45:1);S.a3t=tD;/* görüntünün ara değerli zamanı (232) */AN3.clk+=dt;AN3.now+=Math.max(dt,0.0011)*1000;
    const V=AN3.V,ST=AN3.ST,b=S.ball,L=S.all;
    for(let i=0;i<L.length;i++){const e=L[i];V.x[i]=an3X(e.y);V.y[i]=e.x;const l=Math.hypot(e.fx,e.fy)||1;V.fx[i]=-e.fy/l;V.fy[i]=e.fx/l;}
    V.bx=an3X(b.y);V.by=b.x;V.bz=Math.max(0,b.z);V.owner=b.owner?L.indexOf(b.owner):-1;
    an3Olay(S);an3Halka(S);
    ST.now=AN3.now;ST.clock=AN3.clk;ST.carry=V.owner>=0&&!L[V.owner].isGK?{id:V.owner,type:'carry'}:null;ST.hand=b.held?L.indexOf(b.held):-1;ST.cam.dead=null;
    const gol=S.phase==='end'&&S.res&&/^(goal|assist|tmGoal)$/.test(S.res.code||'');AN3.nab=(AN3.nab||0)+((gol?1:0)-(AN3.nab||0))*0.05;ST.crowdPulse=AN3.nab>0.02?AN3.nab:0;
    const s=CAMV.s,sx=MG.shake>0.2?Math.sin(S.t*31)*MG.shake*0.45:0,sy=MG.shake>0.2?Math.sin(S.t*37+1)*MG.shake*0.45:0,ey=MG.cam.y+s*CAMV.b;
    R.anCam={eye:[an3X(ey),CAMV.h,MG.cam.x],at:[an3X(MG.cam.y),0,MG.cam.x],fov:2*Math.atan(H/2/MG.f)*180/Math.PI,kx:2*sx/W,ky:1-2*(MG.cy0+sy)/H};
    if(R.lost)return false;
    if(!R.render(ST)){if(performance.now()-AN3.bekT>15000)throw Error('3B zaman aşımı');return an3Bekle(S,c);}AN3.bekT=performance.now();
    if(AN3.cv.hidden)AN3.cv.hidden=false;
    c.setTransform(MG.dpr,0,0,MG.dpr,0,0);c.clearRect(0,0,W,H);if(MG.shake>0.2)c.translate(sx,sy);
  }catch(e){console.warn('an 3B',e);an3Kapat();AN3.olu=1;camMode();return false;}
  if(S.gates)drawGates(c);drawAim(c);drawParts(c);drawWeather(c);if(typeof mgDrawExtra==='function'){try{mgDrawExtra(c);}catch(e){}}
  drawOverlay(c);drawGoalFlash(c);an3Hiz();clearTimeout(AN3.T);AN3.T=setTimeout(an3Kapat,75000);return true;}
/* cihaz yetişemiyorsa önce çözünürlük, sonra kalite iner; oyunun hızı görüntüden önemlidir */
function an3Hiz(){const n=performance.now(),d=n-AN3.son;AN3.son=n;if(d>250||!AN3.dpr)return;AN3.yav+=(d-AN3.yav)*0.04;if(++AN3.kn<80||AN3.yav<26)return;AN3.kn=0;const q=AN3.R.quality().name;
  if(AN3.dpr>1.05)AN3.dpr=Math.max(1,AN3.dpr-0.35);else if(q==='high')AN3.R.setQuality('mid');else if(q==='mid')AN3.R.setQuality('low');else if(AN3.dpr>0.6)AN3.dpr-=0.15;}
mgSetup=(old=>function(){const r=old.apply(this,arguments);try{const a=an3Acik();if(AN3.cv)AN3.cv.hidden=!a;if(a){const dik=MG.H>MG.W;AN3_K.h=dik?6.6:5.4;AN3_K.b=dik?11.6:10.6;AN3_K.f=MG.S&&MG.S.ck?1.08:dik?1.26:1.36;MG.f0=MG.f=MG.f*AN3_K.f;MG.cy0=MG.H*(dik?0.4:0.46);Object.assign(GKC,dik?{h:7.4,b:17.5,look:12,f:0.95}:{h:6,b:15.5,look:10.5,f:0.92});if(typeof camMode==='function')camMode();}}catch(e){}return r;})(mgSetup);
/* duran topta vuran oyuncu dar ekranda kadrajın dışında kalmasın: kamera, yakın olan (oyuncu) sığana kadar yana kayar; kale uzakta olduğu için görünmeye devam eder */
camTarget=(old=>function(){const t=old.apply(this,arguments),S=MG.S;try{
  /* golden sonra kamera önce ağdaki topu, sonra sevinen golcüyü izler */
  if(S&&CAMV.s>0&&S.phase==='end'&&S.res&&S.res.code==='goal'&&S.hero&&S.endT<1.75){t.x=S.hero.x;t.y=S.hero.y-2.5;return t;}
  if(S&&CAMV.s>0&&S.mode==='set'&&!S.kicked&&S.type!=='korner'&&S.hero){const P=proj(S.hero.x,S.hero.y,0);if(P&&P.s>1){const u=Math.max(0.5,(MG.W/2-54)/P.s);t.x=clamp(t.x,S.hero.x-u,S.hero.x+u);}}}catch(e){}return t;})(camTarget);
