/* ================= v198: anlarda kendi 3B görünümümüz (afiş sahnesi) =================
   Futbolcu anları artık AdoAfis (src/engine3d/afis.js) ile çizilir: kendi yonttuğumuz figürler, serigrafi baskı boyama, güneş gölgesi, kumaş gibi esneyen ağ.
   Fizik ve yapay zekâ aynen 012/168/172/229'dadır; burası yalnız görüntüdür. #pitch tuvali üstte saydam kalır (nişan, ad, parçacık).
   WebGL2 yoksa, bağlam kaybolursa ya da oyuncu Ayarlar'dan isterse 169'un 2B çizimi sürer. */
const AF_LS='af_gorunum_v198',AF_K={h:7.6,b:11.8,f:1.1};
const AF={cv:null,ok:null,son:0,yav:0,n:0,dpr:0,ses:0};
function afIste(){try{return localStorage.getItem(AF_LS)!=='duz';}catch(e){return true;}}
function afAcik(){if(!afIste()||typeof AdoAfis==='undefined')return false;if(AF.ok===null)afKur();return AF.ok&&AdoAfis.hazir();}
function afKur(){AF.ok=false;try{const p=$('#pitch');if(!p)return;const v=document.createElement('canvas');v.id='afisGL';v.setAttribute('aria-hidden','true');p.parentNode.insertBefore(v,p);AF.cv=v;AF.ok=AdoAfis.kur(v);if(!AF.ok)v.hidden=true;else if(document.fonts&&document.fonts.load)document.fonts.load('800 60px "Saira Extra Condensed"').then(()=>AdoAfis.noDoku()).catch(()=>{});}catch(e){AF.ok=false;console.warn('afiş',e);if(AF.cv)AF.cv.hidden=true;}}
/* maçın havası ve saati: aynı an hep aynı ışıkta */
function afIsik(S){if(S._afP)return S._afP;const w=S.wx;return S._afP=w==='yagmur'?'yagmur':w==='kar'?'kar':['aksam','gun','gece'][hash(String((S.C&&S.C.opp&&S.C.opp.id)||'')+((typeof G!=='undefined'&&G&&G.season)||''))%3];}
function afKrampon(e){return e.bt||(e.bt=e.isC?krTas():AdoKrampon.rast(hash((e.side||'')+(e.num||0)+(e.skin||''))));}
/* yer damgaları: sen halkası, pas alıcısı, düşüş ve pres yeri */
function afDamga(S){const D=[],b=S.ball,h=S.hero;if(S.phase==='replay')return D;
  if(h&&S.phase!=='end')D.push({k:0,x:h.x,y:h.y,r:1.25,a:Math.atan2(h.fx,h.fy),d:S.stam,c:'#ffd24a',c2:S.stam>0.5?'#fff3d6':S.stam>0.25?'#ff9d3c':'#f0433a'});
  if(S.phase==='play'&&S.mode==='atk'&&b.owner===h&&typeof passPick==='function'){const t=MG.salPas||passPick();if(t)D.push({k:1,x:t.x,y:t.y,r:1.2,d:S.t*0.12,c:'#fff6dc',o:0.95});}
  if(S.mode==='air'&&S.kicked&&S.drop&&b.kind==='cross')D.push({k:2,x:S.drop.x,y:S.drop.y,r:1.15,c:'#ffd24a'});
  if(S.pressing&&S.pressT)D.push({k:1,x:S.pressT.x,y:S.pressT.y,r:1.1,d:S.t*0.2,c:'#ffb14a'});return D;}
function afCiz(S,c){if(!afAcik())return false;
  const W=MG.W,H=MG.H,t0=performance.now(),dt=clamp(S.t-(AF.sT===S?AF.st:S.t-1/60),0,0.05);AF.sT=S;AF.st=S.t;if(!AF.dpr)AF.dpr=MG.dpr;
  const cols=['#d5372f','#25478f','#f5b63a','#1f7a53'],sh=Math.floor(S.t/5);if(typeof BOARD_TXT!=='undefined'&&typeof PN==='function')BOARD_TXT[0]=trUp(PN());
  const u=S.C.us,o=S.C.opp,gol=S.res&&['goal','assist','tmGoal'].includes(S.res.code)&&S.phase==='end';AF.sev=(AF.sev||0)+((gol?1:0)-(AF.sev||0))*0.06;trailStep(S.ball);
  const K={W,H,dpr:Math.min(AF.dpr,MG.dpr),cx:MG.cam.x,cy:MG.cam.y,f:MG.f,cy0:MG.cy0,h:CAMV.h,b:CAMV.b,ct:CAMV.ct,st:CAMV.st,s:CAMV.s,sx:MG.shake>0.2?Math.sin(S.t*31)*MG.shake*0.45:0,sy:MG.shake>0.2?Math.sin(S.t*37+1)*MG.shake*0.45:0,
    pal:afIsik(S),takim:[u.c1||'#c8102e',u.c2||'#ffffff',u.c1||'#c8102e',o.c1||'#173a8a',o.c2||'#ffffff','#e8d9bd'],sevinc:AF.sev>0.02?AF.sev:0,pano:{t:BOARD_TXT.slice(sh%BOARD_TXT.length).concat(BOARD_TXT.slice(0,sh%BOARD_TXT.length)),c:cols.slice(sh%4).concat(cols.slice(0,sh%4)),k:sh+BOARD_TXT[0]},
    dam:afDamga(S),iz:MG.trail,uzak:34,krampon:afKrampon};
  let ok=false;try{ok=AdoAfis.ciz(S,K,dt);}catch(e){console.warn('afiş',e);AdoAfis.oldur(String(e&&e.message||e));}
  if(!ok){if(AF.cv)AF.cv.hidden=true;camMode();return false;}if(AF.cv.hidden)AF.cv.hidden=false;
  /* üst katman */
  c.setTransform(MG.dpr,0,0,MG.dpr,0,0);c.clearRect(0,0,W,H);if(MG.shake>0.2)c.translate(K.sx,K.sy);
  if(S.gates)drawGates(c);drawAim(c);drawParts(c);drawWeather(c);if(typeof mgDrawExtra==='function'){try{mgDrawExtra(c);}catch(e){}}
  drawOverlay(c);drawGoalFlash(c);afHiz(performance.now()-t0,S);return true;}
/* cihaz yetişemiyorsa önce çözünürlük iner; oyun hızı görüntüden önemlidir */
function afHiz(){const n=performance.now(),d=n-AF.son;AF.son=n;if(d>250||!AF.dpr)return;AF.yav+=(d-AF.yav)*0.04;if(++AF.n>70&&AF.yav>27&&AF.dpr>1){AF.dpr=Math.max(1,AF.dpr-0.35);AF.n=0;}}
/* 2B'ye dönünce 3B tuval gizlenir */
mgSetup=(old=>function(){const r=old.apply(this,arguments);try{const a=afAcik();if(AF.cv)AF.cv.hidden=!a;if(a){MG.f0=MG.f=MG.f*AF_K.f;}}catch(e){}return r;})(mgSetup);
/* duran topta vuran oyuncu dar ekranda kadrajın dışında kalmasın: kamera, yakın olan (oyuncu) sığana kadar yana kayar; kale uzakta olduğu için görünmeye devam eder */
camTarget=(old=>function(){const t=old.apply(this,arguments),S=MG.S;try{if(S&&CAMV.s>0&&S.mode==='set'&&!S.kicked&&S.type!=='korner'&&S.hero){const P=proj(S.hero.x,S.hero.y,0);if(P&&P.s>1){const u=Math.max(0.5,(MG.W/2-54)/P.s);t.x=clamp(t.x,S.hero.x-u,S.hero.x+u);}}}catch(e){}return t;})(camTarget);
