/* ================= v214: saat, mevsim ve şehir şehir hava durumu =================
   Veri: IKL (src/game/data/iklim.js; tools/iklim/uret.js üretir) — 613 şehrin konumu, saat dilimi ve NASA POWER 2014-2023 aylık ortalamaları.
   Hava, şehir + takvim gününden hesaplanır (kayıt tutulmaz): aynı gün aynı şehirde herkes aynı havayı görür, yakın şehirlerin havası birbirine benzer,
   yağış ve sıcak dalgası birkaç gün sürer. Güneşin yeri enlem, boylam ve saatten; 3B statlardaki ışık da (engine_4 setHava) buradan gelir.
   hvGun = bir günün havası · hvSaat = o günün bir saati · hvMac = maç saatindeki hava · gokDurum = motora giden ışık ve yağış. */
const HV_R=(()=>{const A=[];for(let i=35;i<127;i++)if(![39,60,92,96].includes(i))A.push(i);const r=new Uint8Array(128);A.forEach((c,i)=>r[c]=i);return r;})();
let HV_S=null,HV_TZ=null,HV_K=null,HV_U=null;const HV_G=new Map(),HV_O=new Map();
function hvAc(){if(HV_S)return;HV_TZ=IKL.tz.split('|');HV_K=new Map();HV_U=new Map();
  HV_S=IKL.s.split('\n').map((x,i)=>{const a=x.split('|'),k=a[7]?a[7].split(','):[];k.forEach(id=>HV_K.set(id,i));const u=HV_U.get(a[1]);if(!u||k.length>u[1])HV_U.set(a[1],[i,k.length]);return {i,ad:'\u200b'+a[0]+'\u200b',/* görünmez işaret: şehir adı aynı adlı kulüpten (Roma, Napoli, Sevilla) ayrılır, yalnız şehir çevrilir */cc:a[1],lat:a[2]/100,lon:a[3]/100,tz:+a[4],g:+a[5],dt:a[6]/10};});}
/* kulübün şehri; veride yoksa (sonradan türetilen kulüp) ülkesinin en çok kulübü olan şehri */
function hvSehir(id){hvAc();let i=HV_K.get(id);if(i==null&&id)i=HV_K.get(String(id).replace(/_y$/,''));if(i==null){let cc='TR';try{cc=LEAGUES[CLUBS[id].league].cc;}catch(e){}cc=cc==='EN'||cc==='SC'||cc==='WA'?'GB':cc;const u=HV_U.get(cc)||HV_U.get('TR');i=u[0];}return HV_S[i];}
/* oyuncunun yaşadığı şehir */
function hvBen(){return hvSehir(G&&G.club&&CLUBS[G.club]?G.club:null);}

/* ---------- aylık ortalamalar, gün ortalamasına yumuşak geçişle ---------- */
function hvNorm(s,ts){const d=new Date(ts),g=d.getUTCDate()-15.5,m=d.getUTCMonth(),m2=(m+(g<0?11:1))%12,w=Math.abs(g)/30.5,o=s.g*108,T=IKL.g,f=(a,k)=>HV_R[T.charCodeAt(o+a*9+k)],v=k=>f(m,k)*(1-w)+f(m2,k)*w;
  return {mx:v(0)-36+s.dt,mn:v(1)-50+s.dt,sd:v(2)/9,r:v(3)/87,sg:v(4)/87,ac:v(5)/87,bu:v(6)/87,ru:v(7)/87,nem:v(8)/0.87};}

/* ---------- gürültü: zamanda ve haritada sürekli ---------- */
function hvH(a,b,c,d){let h=(a*374761393+b*668265263+c*1274126177+d*987654323)|0;h=Math.imul(h^h>>>13,1274126177);h=Math.imul(h^h>>>16,2246822519);return ((h^h>>>15)>>>0)/4294967296;}
function hvN(a,b,c,d){return (hvH(a,b,c,d)+hvH(a,b,c,d+50)+hvH(a,b,c,d+100)+hvH(a,b,c,d+150)-2)*1.732;}
/* k: hangi büyüklük, sig: kaç güne yayıldığı; yakın şehirler aynı 6°'lik ağı paylaşır */
function hvZ(s,n,k,sig){const x=s.lon/6,y=s.lat/4,x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0,W=[(1-fx)*(1-fy),fx*(1-fy),(1-fx)*fy,fx*fy];let t=0,q=0;
  for(let j=-2;j<=2;j++){const wj=Math.exp(-j*j/(2*sig*sig));let b=0,c=0;for(let i=0;i<4;i++){b+=W[i]*hvN(x0+(i&1),y0+(i>>1),n+j,k);c+=W[i]*W[i];}t+=wj*(0.87*b/Math.sqrt(c)+0.5*hvN(s.i+900,7,n+j,k));q+=wj*wj;}return t/Math.sqrt(q);}
function hvFi(z){const t=1/(1+0.2316419*Math.abs(z)),p=0.3989423*Math.exp(-z*z/2)*t*(0.3193815+t*(-0.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return z>0?1-p:p;}

/* ---------- güneş ---------- */
/* yerel saat farkı (saat): yaz saati de hesaba katılır */
function hvFark(s,ts){const k=s.tz*100000+Math.floor(ts/DAY_MS);let v=HV_O.get(k);if(v!=null)return v;
  try{const p={};new Intl.DateTimeFormat('en-US',{timeZone:HV_TZ[s.tz],hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'}).formatToParts(new Date(ts)).forEach(x=>p[x.type]=+x.value);v=Math.round((Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-Math.floor(ts/60000)*60000)/900000)/4;}catch(e){v=Math.round(s.lon/15);}
  if(!(Math.abs(v)<=14))v=Math.round(s.lon/15);HV_O.set(k,v);return v;}
/* yükseklik ve yön (derece; yön kuzeyden saat yönünde) — ts UTC */
function gunes(s,ts){const R=Math.PI/180,n=ts/DAY_MS-10957.5,L=(280.46+0.9856474*n)*R,g=(357.528+0.9856003*n)*R,l=L+(1.915*Math.sin(g)+0.02*Math.sin(2*g))*R,e=23.439*R,ra=Math.atan2(Math.cos(e)*Math.sin(l),Math.cos(l)),de=Math.asin(Math.sin(e)*Math.sin(l)),
    H=((18.697374558+24.06570982441908*n)*15+s.lon)*R-ra,f=s.lat*R,al=Math.asin(Math.sin(f)*Math.sin(de)+Math.cos(f)*Math.cos(de)*Math.cos(H)),az=Math.atan2(-Math.sin(H),Math.tan(de)*Math.cos(f)-Math.sin(f)*Math.cos(H));return {al:al/R,az:(az/R+360)%360};}
/* gün: {yerel gece yarısının UTC'si, doğuş, batış} — kutup gündüzü/gecesinde doğuş yoktur */
function hvGunes(s,gts){const t0=gts-hvFark(s,gts+12*3600000)*3600000,a=h=>gunes(s,t0+h*3600000).al+0.833;let d=null,b=null;
  for(let h=0;h<24;h++){const u=a(h),v=a(h+1);if(u<0===v<0)continue;let x=h,y=h+1;for(let i=0;i<9;i++){const m=(x+y)/2;if(a(m)<0===u<0)x=m;else y=m;}if(u<0)d=x;else b=x;}return {t0,d,b,hep:d==null&&b==null?(a(12)>0?1:-1):0};}
function hvSa(h){const m=Math.round(h*60);return String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');}

/* ---------- mevsim ---------- */
const MEV={ilk:{n:'İlkbahar',c:'#7fc46a'},yaz:{n:'Yaz',c:'#f0b429'},son:{n:'Sonbahar',c:'#e08438'},kis:{n:'Kış',c:'#8fb7de'},yag:{n:'Yağmur mevsimi',c:'#58a8b8'},kur:{n:'Kurak mevsim',c:'#e0a84a'}};
/* ekvator kuşağında dört mevsim yoktur: o şehirlerde yağmur ve kurak mevsim */
function mevsim(s,ts){const m=new Date(ts).getUTCMonth();if(Math.abs(s.lat)<15){let y=0;const a=hvNorm(s,ts).r;for(let i=0;i<12;i++)y+=hvNorm(s,Date.UTC(2020,i,15)).r/12;return a>y?'yag':'kur';}return ['kis','ilk','yaz','son'][Math.floor(((s.lat<0?m+6:m)+1)%12/3)];}

/* ---------- bir günün havası ---------- */
function hvGun(s,ts){const n=Math.round(ts/DAY_MS),k=s.i+'_'+n;let v=HV_G.get(k);if(v)return v;if(HV_G.size>4000)HV_G.clear();
  const N=hvNorm(s,ts),u=hvFi(hvZ(s,n,1,0.56)),z=hvZ(s,n,2,0.95),y=u<N.r,bu=Math.max(N.bu,N.r),yaz=N.mx>22;
  const bul=y?0.8+0.2*(1-u/Math.max(0.01,N.r)):u<bu?0.72+0.16*(bu-u)/Math.max(0.01,bu-N.r):u<1-N.ac?0.35+0.3*(1-N.ac-u)/Math.max(0.01,1-N.ac-bu):0.08;
  const et=y?(yaz?-5:0.5):bul<0.2?(yaz?1.5:0.5):0,mx=N.mx+N.sd*z*0.95+et,mn=Math.min(mx-1.5,N.mn+N.sd*z*0.8+(bul<0.2?-1.5:y?1:0));
  const sid=y&&hvFi(hvZ(s,n,3,0.5))<N.sg,w=hvFi(hvZ(s,n,4,0.6)),ruz=w<N.ru*0.5?1:w<N.ru*1.4?0.5:0.15;
  v={n,ts,mx,mn,y,sid,bul,ruz,nem:N.nem,u};HV_G.set(k,v);return v;}
/* bir saatin havası: yağış gün boyu değil, bölüm bölüm yağar; yazın öğleden sonra ve akşam daha olası */
function hvSaat(s,ts,h){if(h>=24){ts+=DAY_MS;h-=24;}const D=hvGun(s,ts),E=hvGunes(s,ts),d=E.d==null?6:E.d,tp=14.8,g=h>=d&&h<=tp?(1-Math.cos(Math.PI*(h-d)/(tp-d)))/2:Math.pow((1+Math.cos(Math.PI*((h>tp?h-tp:h+24-tp)/(d+24-tp))))/2,1.35),temp=D.mn+(D.mx-D.mn)*g;
  let yag=0;if(D.y){const b=Math.floor(h/3),f=h/3-b,q=hvH(s.i,b,D.n,31)*(1-f)+hvH(s.i,b+1,D.n,31)*f,bol=(D.sid?0.66:0.47)+(D.mx>22?(h>=14&&h<=22?0.1:-0.14):0);if(q<bol)yag=(D.sid?0.62:0.25)+0.38*(1-q/bol);}
  const kar=yag>0&&temp<=1.3,sis=!yag&&D.ruz<0.4&&D.nem>78&&(h<10||h>=18)&&D.mx<16&&D.mx>-2&&hvH(s.i,5,D.n,41)<0.13,bul=yag?Math.max(0.85,D.bul):D.y?Math.max(0.6,D.bul-0.15):D.bul;
  return {temp,yag,kar,sis,bul,ruz:D.ruz,k:kar?'kar':yag?(yag>=0.72?'saganak':'yagmur'):sis?'sis':temp>=31?'sicak':D.ruz>=1?'ruzgar':bul>0.6?'kapali':bul>0.25?'bulut':'acik'};}
/* yerdeki kar (cm): son iki haftanın yağışı ve erimesi */
function hvKar(s,ts){if(hvNorm(s,ts).mn>6)return 0;let c=0;for(let j=14;j>=0;j--){const D=hvGun(s,ts-j*DAY_MS),o=(D.mx+D.mn)/2;if(D.y&&o<1)c+=D.sid?14:4;c=Math.max(0,c-Math.max(0,D.mx)*0.9-(D.y&&o>=1?3:0));}return Math.min(60,c);}
WX_K.acik.n='Bulutsuz';WX_K.sicak.ic='🌡️';WX_K.kapali={n:'Çok bulutlu',ic:'☁️'};WX_MOD.kapali={};WX_K.bulut.n='Parçalı bulutlu';

/* ---------- maç saati: lig düzeyi, ülke, gün ve mevsime göre (oyunun programıdır; gerçek fikstür saati değildir) ---------- */
const HV_SL={GB:[[12.5,15,15,15,17.5],[14,15,16.5]],ES:[[14,16.25,18.5,21],[16.25,18.5,21]],IT:[[15,18,20.75],[12.5,15,18,20.75]],DE:[[15.5,15.5,15.5,18.5],[15.5,17.5,19.5]],FR:[[17,19,21.0833],[15,17.25,20.75]],TR:[[16,19,20],[16,19,20]],SA:[[18,20,21],[18,20,21]],BR:[[16,18.5,21],[16,18.5,20.5]]};
function macSaati(homeId,day,tur){const c=CLUBS[homeId],s=hvSehir(homeId),d=dateOf(day),ts=d.getTime(),w=d.getUTCDay(),L=c&&LEAGUES[c.league]||{tier:3},r=hvH(hash(String(homeId)),day,G.s.year,61),al=a=>a[Math.floor(r*a.length)%a.length];
  const N=hvNorm(s,ts),sicak=N.mx>=30,kis=hvGunes(s,ts).b!=null&&hvGunes(s,ts).b<17.6;
  if(tur==='milli'||tur==='avrupa')return 21.75;
  if(L.youth||L.tier<=4)return sicak?al([17,18,18.5]):al(kis?[11,12.5,13,13.5]:[13,14,15,16]);
  if(L.tier<=6)return sicak?al([18.5,19,20]):w%6?al([14,15,18]):al(kis?[13,13,14,15]:[14,15,16,19]);
  if(tur==='kupa'||w%6)return sicak?al([20.5,21,21.5]):al([18.5,20,20.5]);
  if(s.cc==='TR'&&L.tier===7)return sicak?al([19,21]):al(kis?[13.5,16,19]:[16,16,19]);
  let S=(HV_SL[s.cc]||[[14,16,18.5,20],[14,16,18.5]])[w===0?1:0];if(s.cc==='TR')S=sicak?[19,21.5,21.5]:kis?[13.5,16,16,19,20]:S;else if(sicak){S=S.filter(x=>x>=18.5);if(!S.length)S=[19,20.5];}return al(S);}
/* maç günündeki hava. Maç iki saate yayılır: ilk yarının ortasına bakılır. wxOf0 (096) bunu kullanır */
function hvMac(homeId,day,tur){const s=hvSehir(homeId),ts=dateOf(day).getTime(),sa=macSaati(homeId,day,tur),H=hvSaat(s,ts,sa+0.4),k=H.k==='kapali'?'bulut':H.k;return {k,ad:WX_K[H.k].n,ic:WX_K[H.k].ic,temp:Math.round(H.temp),saat:sa,sehir:s.ad,si:s.i,ts,yer:hvKar(s,ts)};}

/* ---------- 3B motora giden gök: dk = maçın dakikası (devre arası 15 dk eklenir) ---------- */
function gokAn(s,ts,h,sbt){const E=hvGunes(s,ts),A=gunes(s,E.t0+h*3600000),H=hvSaat(s,ts,h),K=sbt?sbt.k:H.k,yagis=/yagmur|saganak|kar$/.test(K),q=mevsim(s,ts),N=hvNorm(s,ts),kuru=N.mx>33?1:0,
    yag=!yagis?0:K==='saganak'?Math.max(0.8,H.yag):clamp(H.yag||0.35,0.25,0.7);/* maçın türü baştan bellidir, şiddeti saatle dalgalanır */
  return {al:A.al,az:A.az,gy:s.lat<0?1:0,bul:yagis?1:K==='sis'?0.8:clamp(H.yag?0.75:H.bul,0,1),yag:K==='kar'?0:yag,kar:K==='kar'?Math.max(0.35,yag):0,sis:K==='sis'?1:yagis?0.25:0,ruz:K==='ruzgar'?1:H.ruz,
    yer:clamp((sbt?sbt.yer:hvKar(s,ts))/8,0,1),mev:q==='kis'?[1.03,0.96,0.94]:q==='son'?[1.06,0.985,0.92]:q==='ilk'?[0.95,1.01,0.94]:kuru||q==='kur'?[1.10,0.99,0.90]:[1,1,1]};}
function gokDurum(W,dk){try{if(!W||W.si==null){if(!G||!G.s)return null;const s=hvBen(),t=today().getTime();return gokAn(s,t,gzSaat()/60);}hvAc();const d=dk||0;return gokAn(HV_S[W.si],W.ts,W.saat+(d+(d>45.5?17:0))/60,W);}catch(e){console.warn('gök',e);return null;}}
/* milli ve sahası belirsiz maçlar: ülkenin şehrinde, aynı takvimin havası */
buildMatch=(old=>function(us,opp,usHome,role,comp,national){const c=old.apply(this,arguments);try{if(c&&!c.wx&&G.s){const h=hvMac(CLUBS[us&&us.id]?us.id:null,G.s.day,national?'milli':'kupa');c.wx=Object.assign(h,{n:WX_K[h.k].n,pitch:'İyi',att:0,cap:0,atm:0,M:{},tar:1});}}catch(e){}return c;})(buildMatch);
fxStart=(old=>function(o){const r=old.apply(this,arguments);try{if(FX&&!FX.wx&&G.s){const h=hvMac(o&&o.usHome?G.club:o&&o.opp&&o.opp.id,G.s.day,dayType(G.s.day)==='milli'?'milli':'kupa');FX.gok=h;}}catch(e){}return r;})(fxStart);
havaSec=(old=>function(a,b,wx,dk){const g=gokDurum(wx&&wx.si!=null?wx:typeof FX!=='undefined'&&FX&&FX.gok||(typeof MR!=='undefined'&&MR&&MR.wx&&typeof MR.wx==='object'?MR.wx:null),dk);return g||old(a,b,wx);})(havaSec);

/* ---------- oyun saati: gün 08:00'de başlar, ana sayfada akar (1 sn = 4 dk), 23:30'da durur; maç günü maçtan bir saat önce bekler ---------- */
const GZ={k:'',dk:480,t:0};
function gzAnah(){return (G.sid||'')+'|'+G.s.year+'|'+G.phase+'|'+G.s.day;}
function gzTavan(){try{const t=dayType(G.s.day);if(G.phase==='season'&&(t==='mac'||t==='milli'||t==='kupa')){const f=t==='mac'?ourFixture():null,h=macSaati(f?f[0]:G.club,G.s.day,t);return Math.floor((h-1)*60);}}catch(e){}return 1410;}
function gzSaat(){const k=gzAnah();if(GZ.k!==k){GZ.k=k;const z=G.gz;GZ.dk=z&&z.k===k?z.dk:480;GZ.t=performance.now();}return GZ.dk;}
function gzTik(){if(typeof G==='undefined'||!G||!G.s||document.hidden)return;const b=$('.gk-b');const t=performance.now();gzSaat();if(!b||!$('#modal').hidden){GZ.t=t;return;}const g=t-GZ.t;if(g<2400)return;GZ.t=t;const y=Math.min(Math.max(GZ.dk,gzTavan()),GZ.dk+10);if(y===GZ.dk)return;GZ.dk=y;G.gz={k:GZ.k,dk:y};gkGun(b);}
setInterval(()=>{try{gzTik();}catch(e){}},800);

/* ---------- ana sayfadaki gökyüzü ---------- */
function gkKar(a,b,t){return a.map((x,i)=>Math.round(x+(b[i]-x)*t));}
/* güneş yüksekliği ve buluta göre gök renkleri (üst, alt) */
function gkRenk(al,bul){const P=[[-12,[7,13,34],[20,32,62]],[-5,[28,36,84],[150,92,96]],[0,[58,88,146],[246,164,98]],[9,[70,128,192],[240,206,160]],[25,[44,120,204],[166,212,240]]];let i=0;while(i<P.length-2&&al>P[i+1][0])i++;const t=clamp((al-P[i][0])/(P[i+1][0]-P[i][0]),0,1),g=clamp((bul-0.45)/0.5,0,1)*0.85,l=clamp((al+8)/22,0.16,1),B=[[122,134,148],[172,180,188]].map(c=>c.map(x=>x*l));
  return [gkKar(gkKar(P[i][1],P[i+1][1],t),B[0],g),gkKar(gkKar(P[i][2],P[i+1][2],t),B[1],g)];}
const gkC=c=>`rgb(${c.join(',')})`;
/* stat ve ağaçlar: mevsim rengi, yerdeki kar, gece projektör */
function gkYer(s,ts,al,bul){const q=mevsim(s,ts),kar=hvKar(s,ts)>=3,l=clamp((al+7)/20,0.22,1),c=(r,g,b)=>gkC([r,g,b].map(x=>Math.round(x*(l*0.85+0.15)))),yer=kar?c(228,234,242):q==='son'?c(120,132,70):q==='kis'?c(104,122,84):q==='kur'||q==='yaz'&&hvNorm(s,ts).mx>32?c(150,146,84):q==='ilk'?c(92,158,78):c(78,144,74),isik=al<4||bul>0.9,
    yap=kar&&q==='kis'?null:q==='son'?[[206,120,44],[186,88,38],[214,160,60]]:q==='ilk'?[[134,190,96],[232,170,190],[112,176,90]]:q==='kis'?null:[[70,128,66],[58,114,60],[84,140,70]],
    ag=(x,h,i)=>`<path d="M${x} 92v-${h*0.62}" stroke="${c(92,70,54)}" stroke-width="2.200"/>`+(yap?`<ellipse cx="${x}" cy="${92-h*0.74}" rx="${h*0.3}" ry="${h*0.36}" fill="${c(...yap[i%3])}"/>`:`<path d="M${x} ${92-h*0.4}l-${h*0.2}-${h*0.3}M${x} ${92-h*0.5}l${h*0.22}-${h*0.3}M${x} ${92-h*0.6}v-${h*0.34}" stroke="${kar?c(214,222,232):c(104,84,68)}" stroke-width="1.700" fill="none"/>`),
    d=c(58,70,88),d2=c(84,98,118),pr=x=>`<path d="M${x} 82V47" stroke="${d2}" stroke-width="2"/><rect x="${x-6}" y="41" width="12" height="7" rx="1.500" fill="${isik?'#fff6d6':d2}"/>${isik?`<circle cx="${x}" cy="45" r="17" fill="#fff3c4" opacity=".17"/>`:''}`;
  return `<path d="M-1200 84H0Q100 76 200 82T400 80V112H-1200z" fill="${yer}"/>${pr(252)}${pr(352)}<path d="M238 84q4-21 20-23h88q16 2 20 23z" fill="${d}"/><path d="M252 61q50-9 100 0l-6 5h-88z" fill="${kar?c(232,238,246):d2}"/><path d="M250 74h104" stroke="${isik?'#ffe9ae':d2}" stroke-width="2.500" stroke-dasharray="5 4"/>${ag(222,30,0)}${ag(381,34,1)}${ag(394,24,2)}${ag(208,22,1)}`;}
function gkCiz(s,ts,h){const E=hvGunes(s,ts),H=hvSaat(s,ts,h),al=gunes(s,E.t0+h*3600000).al,[a,b]=gkRenk(al,H.bul),d=E.d==null?(E.hep>0?0:12):E.d,bt=E.b==null?(E.hep>0?24:12):E.b,gun=al>-1,t=gun?(h-d)/Math.max(1,bt-d):((h<d?h+24:h)-bt)/Math.max(1,d+24-bt),x=150+230*clamp(t,0,1),y=78-58*Math.sin(Math.PI*clamp(t,0,1)),par=clamp(1-(H.bul-0.5)*2,0.08,1);
  const bl=(X,Y,r,o)=>`<path d="M${X-r*1.6} ${Y+r*0.5}a${r*0.6} ${r*0.6} 0 0 1 ${r*0.5}-${r*1.05}a${r} ${r} 0 0 1 ${r*1.8}-${r*0.3}a${r*0.75} ${r*0.75} 0 0 1 ${r*0.8} ${r*1.35}z" fill="${gkC(gkKar(b,[255,255,255],al>0?0.45:0.12))}" opacity="${o}"/>`,nb=H.bul<0.2?0:H.bul<0.6?2:4;
  const yld=al<-6&&H.bul<0.7?[[172,14],[196,30],[228,12],[262,24],[300,10],[334,22],[366,12],[388,30],[146,34]].map(([X,Y],i)=>`<circle cx="${X}" cy="${Y}" r="${i%3?0.8:1.2}" fill="#fff" opacity="${i%2?0.55:0.85}"/>`).join(''):'';
  const gk=gun?`<circle cx="${x}" cy="${y}" r="19" fill="#ffe7a6" opacity="${0.28*par}"/><circle cx="${x}" cy="${y}" r="10.500" fill="${al<8?'#ffc06a':'#fff0b8'}" opacity="${par}"/>`:`<circle cx="${x}" cy="${y}" r="8.500" fill="#e9edf6" opacity="${0.92*par}"/><circle cx="${x+3.6}" cy="${y-2}" r="7.500" fill="${gkC(a)}" opacity="${0.9*par}"/>`;
  let yg='';if(H.yag){const gen=window.innerWidth>620?900:0,n=Math.round((H.kar?26:H.yag>0.7?40:24)*(1+gen/420));for(let i=0;i<n;i++){const X=Math.round(hvH(i,1,2,3)*(420+gen)-gen),D=(hvH(i,4,5,6)*-3).toFixed(2);yg+=H.kar?`<circle cx="${X}" cy="-4" r="${i%3?1.3:1.9}" fill="#fff" opacity=".85" style="animation:gk-kar 5.5s ${D}s linear infinite"/>`:`<path d="M${X}-12l-3 11" stroke="#d9e8fb" stroke-width="1.200" opacity=".55" style="animation:gk-yag .85s ${D}s linear infinite"/>`;}}
  return {h:`<svg viewBox="0 0 400 100" preserveAspectRatio="xMaxYMax meet" aria-hidden="true"><defs><linearGradient id="gkG" gradientUnits="userSpaceOnUse" x1="0" y1="-6" x2="0" y2="100"><stop offset="0" stop-color="${gkC(a)}"/><stop offset=".85" stop-color="${gkC(b)}"/></linearGradient></defs><rect x="-1200" y="-60" width="1600" height="170" fill="url(#gkG)"/>${yld}${gk}${nb?bl(206,26,13,0.55)+bl(318,20,16,0.6):''}${nb>2?bl(262,34,18,0.75)+bl(376,32,15,0.75)+bl(160,22,15,0.6):''}${gkYer(s,ts,al,H.bul)}${H.sis?'<rect x="-1200" y="-60" width="1600" height="170" fill="#dfe5ea" opacity=".5"/>':''}${yg}</svg>`,H,al};}
function gkTarih(){return G.phase==='off'?Date.UTC(G.s.year+1,5,20):today().getTime();}
/* maç günü satırı: yalnız üç gün içinde maç varsa */
function gkMac(){try{if(G.phase!=='season'||isRef())return '';const X=wxNext();if(!X||!X.W||X.W.saat==null)return '';const W=X.W,b=X.md===G.s.day;return `<span class="gk-m">${b?'Maç bugün':'Maç '+TR_DAYS[wdOf(dateOf(X.md))]} ${hvSa(W.saat)} · ${esc(W.sehir)} ${W.ic} ${W.temp}°</span>`;}catch(e){return '';}}
function gkHTML(){const s=hvBen(),ts=gkTarih(),dk=G.phase==='off'?720:gzSaat(),C=gkCiz(s,ts,dk/60),q=MEV[mevsim(s,ts)];
  return `<button class="gk-b" data-act="gokAc" aria-label="Hava durumu"><span class="gk-s">${C.h}</span><span class="gk-y"><span class="gk-u"><b class="gk-t">${hvSa(dk/60)}</b><span class="gk-d">${Math.round(C.H.temp)}°</span><span class="gk-k">${esc(WX_K[C.H.k].n)}</span></span><span class="gk-a"><i style="background:${q.c}"></i>${esc(s.ad)} · ${q.n}</span>${gkMac()}</span></button>`;}
function gkGun(b){const s=hvBen(),ts=gkTarih(),C=gkCiz(s,ts,GZ.dk/60);b.querySelector('.gk-s').innerHTML=C.h;b.querySelector('.gk-t').textContent=hvSa(GZ.dk/60);b.querySelector('.gk-d').textContent=Math.round(C.H.temp)+'°';b.querySelector('.gk-k').textContent=WX_K[C.H.k].n;}
/* eski "Maç günü" hava bandının yerini alır */
viewHub=(old=>function(){let h=old.apply(this,arguments);try{if(!G||!G.s||G.phase==='tryout')return h;h=h.replace(/<section class="panel wx-band">[^]*?<\/section>/,'');const g=gkHTML();let i=h.indexOf('<section class="week"');if(i<0)i=h.indexOf('<section class="ticket');return i>=0?h.slice(0,i)+g+h.slice(i):g+h;}catch(e){console.warn('gök bandı',e);return h;}})(viewHub);

render=(old=>function(){const r=old.apply(this,arguments);try{const g=$('#view>.hub-top~.gk-b'),L=g&&$('#view .hub-l');if(L)L.prepend(g);}catch(e){}return r;})(render);/* geniş ekranda sol sütunun başına */

/* ---------- hava durumu penceresi ---------- */
function wxEtki(k){return k==='yagmur'||k==='saganak'?'Top zeminde hızlı kayar, ilk dokunuş ve paslar zorlaşır; kaleciler hata yapabilir.':k==='kar'?'Oyuncular yavaşlar, top yerde sekmez; uzun toplar daha etkili olabilir.':k==='sicak'?'Kondisyon hızlı düşer; rotasyon ve değişiklikler önemli.':k==='ruzgar'?'Uzaktan şutlar ve uzun toplar rüzgârdan sapar.':k==='sis'?'Görüş kısıtlı; uzun paslar riskli.':'Hava futbol oynamaya çok uygun.';}
function hvPencere(){const s=hvBen(),ts=gkTarih(),now=G.phase==='off'?12:gzSaat()/60,E=hvGunes(s,ts),q=mevsim(s,ts),D=[];for(let i=1;i<=6;i++){const t=ts+i*DAY_MS,g=hvGun(s,t),H=hvSaat(s,t,15),k=g.y?((g.mx+g.mn)/2<1?'kar':g.sid?'saganak':'yagmur'):g.mx>=33?'sicak':H.k==='sis'?'bulut':H.k;D.push([TR_DAYS[wdOf(new Date(t))],k,g]);}
  const sa=[];for(let h=Math.min(21,Math.ceil(now));h<=23&&sa.length<8;h+=now>15?1:2)sa.push([h,hvSaat(s,ts,h)]);const X=G.phase==='season'&&!isRef()?wxNext():null,W=X&&X.W,kar=hvKar(s,ts),tr=Math.abs(s.lat)<15?['yag','kur']:['ilk','yaz','son','kis'];
  const nrm=tr.map(a=>{let n=0,mx=0,mn=0,r=0;for(let m=0;m<12;m++){const t=Date.UTC(2021,m,15);if(mevsim(s,t)!==a)continue;const N=hvNorm(s,t);n++;mx+=N.mx;mn+=N.mn;r+=N.r*30;}return n?`<div class="${a===q?'on':''}"><i style="background:${MEV[a].c}"></i><b>${MEV[a].n}</b><span>${Math.round(mx/n)}° / ${Math.round(mn/n)}°</span><small>ayda ${Math.round(r/n)} yağışlı gün</small></div>`:'';}).join('');
  openModal(`<section class="hv-p"><span class="kicker">${esc(fmtLong(new Date(ts)))}</span><h3>${esc(s.ad)}</h3><p class="muted">${MEV[q].n} · ${E.hep?(E.hep>0?'güneş bugün batmıyor':'güneş bugün doğmuyor'):`gün doğumu ${hvSa(E.d)} · gün batımı ${hvSa(E.b)}`}${kar>=1?` · yerde ${Math.round(kar)} cm kar`:''}</p>
    <div class="hv-h">${sa.map(([h,H])=>`<div><small>${hvSa(h)}</small><span>${WX_K[H.k].ic}</span><b>${Math.round(H.temp)}°</b></div>`).join('')}</div>
    <p class="sub-h"><span>Önümüzdeki günler</span></p><div class="hv-g">${D.map(([g,k,d])=>`<div><small>${g}</small><span title="${esc(WX_K[k].n)}">${WX_K[k].ic}</span><b>${Math.round(d.mx)}°</b><small>${Math.round(d.mn)}°</small></div>`).join('')}</div>
    ${W&&W.saat!=null?`<p class="sub-h"><span>Maç günü</span><span>${fmtDate(dateOf(X.md))} ${hvSa(W.saat)}</span></p><p class="hv-m"><b>${W.ic} ${esc(W.sehir)}, ${W.temp}°</b><span>Zemin ${esc(trLow(W.pitch))}${W.att?` · ${W.att.toLocaleString('tr-TR')} seyirci bekleniyor`:''}${W.hell?' · rakip için cehennem atmosferi':''}</span><span>${esc(wxEtki(W.k))}</span></p>`:''}
    <p class="sub-h"><span>Mevsim ortalamaları</span></p><div class="hv-n">${nrm}</div><button class="cta sm" data-act="close">Kapat</button></section>`);}
ACTX.gokAc=()=>hvPencere();

/* ---------- maç kartında saat ve hava ---------- */
ticketHTML=(old=>function(label,side,h,a){try{if(h&&a&&G.phase==='season'&&!isRef()&&/^(Bugün|(Pzt|Sal|Çar|Per|Cum|Cmt|Paz) )/.test(side)){const f=ourFixture(),t=dayType(G.s.day);if(f&&f[0]===h.id&&f[1]===a.id&&t!=='kupa'&&t!=='milli'){const md=nextMatchDay(G.s.day);if(md!=null)arguments[1]=side.replace(/ · (?=[^·]*$)/,' '+hvSa(macSaati(h.id,md))+' · ');}}}catch(e){}return old.apply(this,arguments);})(ticketHTML);

/* ---------- mevsim değişince gazeteye haber ---------- */
nextDay=(old=>function(){const a=G&&G.s&&G.phase==='season'?mevsim(hvBen(),today().getTime()):null,r=old.apply(this,arguments);try{if(a&&G.phase==='season'){const s=hvBen(),b=mevsim(s,today().getTime());if(b!==a)hvMevHaber(s,b);}}catch(e){}return r;})(nextDay);
function hvMevHaber(s,q){const N=hvNorm(s,today().getTime()+25*DAY_MS),T={ilk:`Havalar ısınıyor: önümüzdeki ay gündüzleri ${Math.round(N.mx)}° bekleniyor. Günler uzuyor, sahalar yeşeriyor.`,yaz:`Gündüzleri ${Math.round(N.mx)}° bekleniyor; maçlar akşam saatlerine kayıyor.`,son:`Günler kısalıyor, yağışlı gün sayısı artıyor. Ağır zemin hesaba katılmalı.`,kis:`Gündüzleri ${Math.round(N.mx)}°, geceleri ${Math.round(N.mn)}° bekleniyor. Maçların çoğu projektör ışığında oynanacak.`,yag:'Yağmur mevsimi başladı; sahalar sık sık ağırlaşacak.',kur:'Kurak mevsim başladı; zeminler sertleşecek.'};
  msg('gundem',`${s.ad}: ${MEV[q].n} geldi`,T[q]);}
