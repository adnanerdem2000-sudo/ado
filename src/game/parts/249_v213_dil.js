/* ================= v213: dil altyapısı (İngilizce) ================= */
/* Oyun Türkçe metinle çizmeyi sürdürür; başka dil seçiliyse ekrana giren her yazı (yazı düğümleri, title/aria-label/placeholder, tuval yazıları, maç ekranı)
   çizilmeden önce sözlükten çevrilir. Yeni dil: tools/dil/<kod>.json → node tools/dil/sozluk.js → src/game/data/dil_<kod>.js, DILLER'e ad, DIL_AYAR'a biçim. Oyun kodu değişmez.
   Sözlük anahtarı kaynaktaki metindir, değişen yerler {} ile yazılır ("{}. hafta" → "Week {}"); çeviride sıra değişecekse {1}, {2} kullanılır.
   Karşılığı bulunmayan parça Türkçe kalır; ekranda kalanlar tools/dil/eksik.js ile bulunur. */
const DILLER={tr:'Türkçe',en:'English'};
const dilSec=()=>{const v=setsGet().dil;return DILLER[v]?v:'tr';};
function dilMotor(SOZ,AY){
  const TAM=new Map(),KAL=new Map(),SON=new Map(),HARF=/\p{L}/u,KEL=/[\p{L}\d]+/gu;
  const duz=s=>s.replace(/\s+/g,' ').trim(),kac=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const harf=s=>{let n=0;for(const m of s.matchAll(/\p{L}+/gu))n+=m[0].length;return n;};
  for(const k in SOZ){const v=SOZ[k];if(!k.includes('{}')){TAM.set(k,v);continue;}
    const P=k.split('{}'),W=P.join(' ').match(KEL)||[];if(!W.length)continue;let c=W[0];for(const w of W)if(w.length>c.length)c=w;
    /* kelimeye bitişik yer tutucu ("{}ler") sözcük olarak aranamaz: çapa, iki yanı da boş/noktalama olan en uzun kelime */
    let best='';for(let i=0;i<P.length;i++){const L=[...P[i].matchAll(KEL)];for(const m of L){const bas=m.index===0&&i>0,son=m.index+m[0].length===P[i].length&&i<P.length-1;if(!bas&&!son&&m[0].length>best.length)best=m[0];}}
    const o={k,v,re:new RegExp('^'+P.map(kac).join('([\\s\\S]*?)')+'$','u'),n:harf(P.join('')),u:P.join('').length};const a=best||'';if(!KAL.has(a))KAL.set(a,[]);KAL.get(a).push(o);}
  for(const L of KAL.values())L.sort((a,b)=>b.u-a.u);
  const buyuk=s=>s===s.toLocaleUpperCase('tr-TR')&&s!==s.toLocaleLowerCase('tr-TR');
  const KUC=new Map();for(const [k,v] of TAM){const q=k.toLocaleLowerCase('tr-TR');if(!KUC.has(q))KUC.set(q,v);}
  function tam(s){let v=TAM.get(s);if(v!==undefined)return v;const q=s.toLocaleLowerCase('tr-TR');v=KUC.get(q);if(v===undefined)return;
    if(buyuk(s))return v.toLocaleUpperCase('en-US');const c=s[0];return c===c.toLocaleUpperCase('tr-TR')&&HARF.test(c)?v[0].toLocaleUpperCase('en-US')+v.slice(1):v[0].toLocaleLowerCase('en-US')===v[0]||/^[A-Z]{2}|^I\b/.test(v)?v:v[0].toLowerCase()+v.slice(1);}
  /* özel ad: yalnız büyük harfle başlayan kelimeler (kulüp, oyuncu, lig) → çevrilmiş sayılır; Türkçe ek kesilir (Galatasaray’dan) */
  const AD=/^(?:@?\p{L}+_[\p{L}\d_]+|(?:[\p{Lu}\d\uE100-\uE1FF][\p{L}\d.'’&/–-]*|\p{Lu}\.|de|da|do|van|von|der|di|dos|del|della|la|e|y|el|al|of|the|FC|SK|–|-|&)(?: (?:[\p{Lu}\d(@\uE100-\uE1FF][\p{L}\d_.'’&/)–-]*|\p{Lu}\.|de|da|do|van|von|der|di|dos|del|della|la|e|y|el|al|of|the|–|-|&))*)$/u;
  const ek=s=>s.replace(/([\p{L}\d\u2060\uE100-\uE1FF])[’'](?:n?[ıiuü]n?|[yn]?[ae]|[dt][ae]n?|l[ae]r|y?l[ae]|[ys]?[ıiuü]|n[ıiuü]n|[dt][ıiuü]r)$/u,'$1');
  /* sözlük kelimesi olan soyadları: uzun cümlenin içindeki tek kelimelik boşlukta ad sayılır */
  const SOY=/^(?:Yıldız|Uzun|Öner|Usta|Bal|Kay|Kaya|Canlı|Başarılı|Genç|Küçük|Yeşil|May|Paz|Gün|Vuk|Sol|Taş|Bulut|Asker|Başkan|Mutlu|Zengin|Sert)$/;
  /* "İ. Yüksek": baş harfli ad çevrilmez */
  const KISA=/^\s*\p{Lu}\.(?:[ -]?\p{Lu}\.)? ?\p{Lu}[\p{L}’'-]+\s*$/u;
  const sayi=s=>AY.sayi?AY.sayi(s):s;
  /* döner: [çeviri, bilinmeyen harf sayısı] */
  function cev(s,d){if(!HARF.test(s))return [sayi(s),0];const m=SON.get(s);if(m)return m;const r=ara(s,d);if(SON.size>6000)SON.clear();SON.set(s,r);return r;}
  function ara(s,d){if(s.includes('\u200b')){s=s.replace(/\u200b[^\u200b]+\u200b/g,z=>TAM.has(z)?'\u200b'+TAM.get(z)+'\u200b':z);if(/^\s*\u200b[^\u200b]+\u200b\s*$/.test(s))return [s,0];}/* şehir adı (251): yalnız işaretli anahtarla çevrilir */
    if(s.includes('\u2060')&&/^[\p{L}\u2060’'.-]+$/u.test(s.trim()))return [ek(s),0];const L0=s.length-s.trimStart().length,on=s.slice(0,L0),t=s.trim(),son=s.slice(L0+t.length),o=(x,n)=>[on+x+son,n];
    let v=tam(t);if(v!==undefined)return o(sayi(v),0);if(KISA.test(t))return o(ek(t),0);
    if(AY.ozel){v=AY.ozel(t,x=>cev(x,d+1));if(v!=null)return o(v,0);}
    let mk=null,ms=1e9;const dene=(x,n)=>{if(n<ms){ms=n;mk=x;}return n===0;};
    if(d<7){
      /* 1) kalıplar: en çok sabit yazısı olan önce */
      const W=new Set(t.match(KEL)||[]),C=[];W.add('');for(const w of W){const K=KAL.get(w);if(K)for(const k of K)if(k.u<=t.length)C.push(k);}
      C.sort((a,b)=>b.u-a.u);let dn=0;const NOK=t.includes(' · ');for(const k of C){const m=k.re.exec(t);if(!m)continue;if(NOK&&!k.k.includes(' · ')&&m.some((x,i)=>i&&x.includes(' · ')))continue;let n=0,i=0;const P=m.slice(1).map(x=>{const e=ek(x),r=k.u>13&&SOY.test(e.trim())?[e,0]:cev(e,d+1);n+=r[1];return r[0];});
        const y=k.v.replace(/\{(\d|o)?\}/g,(z,j)=>j==='o'?(AY.sira?AY.sira(P[i++]):P[i++]):j?P[+j]:P[i++]);if(dene(y,n)||++dn>9)break;}
      /* 2) ayraçlar ve cümleler */
      if(ms)for(const A of [' · ',' | ',' — ',' – ',' → ','; ',' / ',': ',', ',' (']){if(!t.includes(A))continue;const P=t.split(A);if(P.length>(A===', '?300:24))continue;let n=0;const Y=P.map((x,i)=>{let kap='';if(A===' ('&&i&&x.endsWith(')')){x=x.slice(0,-1);kap=')';}const r=cev(x,d+1);n+=r[1];return r[0]+kap;});if(dene(Y.join(A),n))break;}
      if(ms&&AY.bag)for(const A in AY.bag){if(!t.includes(A))continue;const P=t.split(A);if(P.length>6)continue;let n=0;const Y=P.map(x=>{const r=cev(x,d+1);n+=r[1];return r[0];});dene(Y.join(AY.bag[A]),n);}
      if(ms){const P=t.match(/[^.!?…]+(?:[.!?…]+[”"’')]*(?=\s|$)|$)|[^.!?…]*[.!?…]+/g);if(P&&P.length>1&&P.length<30&&P.join('').length===t.length){let n=0;const Y=P.map(x=>{const r=cev(x,d+1);n+=r[1];return r[0];});dene(Y.join(''),n);}
        const q=t.match(/^([“"'(+✓•▲▼★☆●\-–…\s]*)([\s\S]*?)([”"')!?.:;,…%\s]*)$/u);if(ms&&q&&(q[1]||q[3])&&q[2]){const r=cev(q[2],d+1);dene(q[1]+r[0]+q[3],r[1]);}}
      /* 3) baştaki/sondaki sayı ya da işaret */
      if(ms){const q=t.match(/^((?:[^\p{L}]*\d[^\p{L}]*|[^\p{L}\d]+))(\p{L}[\s\S]*)$/u);if(q){const r=cev(q[2],d+1);dene(sayi(q[1])+r[0],r[1]);}const z=t.match(/^([\s\S]*\p{L})([^\p{L}]*\d[^\p{L}]*|[^\p{L}\d]+)$/u);if(ms&&z){const r=cev(z[1],d+1);dene(r[0]+sayi(z[2]),r[1]);}}}
    /* 4) kod içinde parça parça kurulan cümle ("Ad + uzandı, müthiş kurtarış!"): içindeki en uzun bilinen söz öbeği çevrilir, iki yanı ayrıca bakılır */
    if(ms>0&&d<7&&t.length<400&&!AD.test(t)){const K=[...t.matchAll(KEL)];if(K.length>2&&K.length<60)bul:for(let u=Math.min(K.length-1,24);u>1;u--)for(let i=0;i+u<=K.length;i++){const a=K[i].index,z=K[i+u-1],b=z.index+z[0].length;let c=b;while(c<t.length&&/[.!?…,;:)”"]/.test(t[c]))c++;
      for(const e of c>b?[c,b]:[b]){const v=tam(t.slice(a,e));if(v===undefined)continue;const s=t.slice(0,a),r=t.slice(e),A=s.trim()?cev(s,d+1):[s,0],B=r.trim()?cev(r,d+1):[r,0];dene(A[0]+v+B[0],A[1]+B[1]);break bul;}}}
    if(AD.test(t)){const e=ek(t);if(ms>0)return o(e,0);}
    const n=harf(t);if(mk!=null&&ms<n)return o(mk,ms);return o(sayi(t),n);}
  /* bir satır: yazı parçaları ve aralarındaki öğeler (isim bağlantıları, kalın yazı…). Cümle bütün olarak çevrilebiliyorsa sıra değişebilir:
     p = ['yazı', null, 'yazı'…] (null = öğe) → ['text', 1, …] (sayı = öğenin sırası) ya da null (parçalar ayrı ayrı çevrilir) */
  function satir(p){let j=0,ay=0;const t=p.map(x=>{if(x==null)return String.fromCharCode(0xE100+j++);ay+=cev(x,0)[1];return x;}).join('');if(!j||j>60||!HARF.test(t))return null;
    const r=cev(t,0);if(r[1]>=Math.max(1,ay)&&r[1]>0)return null;const S=[],g=new Set();for(const x of r[0].split(/([\uE100-\uE1FF])/)){const c=x.charCodeAt(0);if(x.length===1&&c>=0xE100&&c<=0xE1FF){if(g.has(c))return null;g.add(c);S.push(c-0xE100);}else if(x)S.push(x);}return g.size===j?S:null;}
  return {satir,son:p=>{let j=0;return cev(p.map(x=>x==null?String.fromCharCode(0xE100+j++):x).join(''),0)[1];},cev:s=>cev(s,0)[0],puan:s=>cev(s,0),n:TAM.size+KAL.size};}
/* biçimler: ondalık virgül → nokta, %45 → 45%, bin/mn/mr */
const DIL_AYAR={en:{yer:'en-GB',
  /* tek harfli tablo başlıkları (yalnız G, B, M yan yanaysa) ve maç ekranındaki sayaç adları */
  harf:{O:'P',G:'W',B:'D',M:'L',A:'GF',Y:'GA',P:'Pts',AV:'GD',Av:'GD'},mac:{'Şut':'Shots','Korner':'Corners','Faul':'Fouls','Ofsayt':'Offsides','Kurtarış':'Saves','Bitir':'End','BİTİR':'END','Anlatım':'Feed'},bag:{' ve ':' and ',' ya da ':' or ',' veya ':' or '},sira:x=>{const n=+x;if(!(n>0)||n%1)return x;const b=n%100;return n+(b>10&&b<14?'th':['th','st','nd','rd'][n%10]||'th');},sayi:s=>/\d/.test(s)?s.replace(/(\d[\d.,]*) (?:(bin|mn|mr) )?([€₺])/g,(z,n,b,p)=>p+n+({bin:'k',mn:'M',mr:'B'}[b]||'')).replace(/%\s?(\d+(?:[.,]\d+)?)(?![\d])/g,'$1%').replace(/(^|[^\d.,])([1-9]\d{0,2})\.(\d{3})(?=\D|$)/g,'$1$2,$3').replace(/(^|[^\d.,])(\d+),(\d{1,2})(?=[^\d,]|$)/g,'$1$2.$3'):s,
  ozel(t){const GN={Pzt:'Mon',Sal:'Tue','Çar':'Wed',Per:'Thu',Cum:'Fri',Cmt:'Sat',Paz:'Sun'},AY={Oca:'Jan','Şub':'Feb',Mar:'Mar',Nis:'Apr',May:'May',Haz:'Jun',Tem:'Jul','Ağu':'Aug',Eyl:'Sep',Eki:'Oct',Kas:'Nov',Ara:'Dec'};
    let g=t.match(/^(?:(Pzt|Sal|Çar|Per|Cum|Cmt|Paz) )?(\d{1,2}) (Oca|Şub|Mar|Nis|May|Haz|Tem|Ağu|Eyl|Eki|Kas|Ara)( \d{4})?$/);if(g)return (g[1]?GN[g[1]]+' ':'')+g[2]+' '+AY[g[3]]+(g[4]||'');
    let m=t.match(/^([−+-]?)([\d.,]+) (bin|mn|mr) ([€₺])$/);if(m)return m[1]+m[4]+DIL_AYAR.en.sayi(m[2])+{bin:'k',mn:'M',mr:'B'}[m[3]];m=t.match(/^([−+-]?)([\d.,]+) ([€₺])$/);if(m)return m[1]+m[3]+DIL_AYAR.en.sayi(m[2]);return null;}}};
/* ==DOM== ekrana uygulama (yukarısı tools/dil araçlarında da çalışır) */
const DIL={m:null,D:new Map(),O:new WeakMap(),S:new Map(),kod:'tr'};
/* gerçek soyadı olabilen sözlük kelimeleri: sahada tek başına yazılırsa çevrilmez */
const DIL_AD=new Set(['genç','uzun','güçlü','usta','kısa','yıldız','güven','kaptan','başkan','asker','taş','bulut','kaya','ağır','sakin','mutlu','kel','çift','tek','olay','miras','zirve','usta','sert','ben']);
const DIL_SOY=new Set([...DIL_AD,'paz','may','kay','moral','vuk','sol','yeşil','canlı','serbest','sağlık','zengin','gün','hazır','pazar','öner','küçük','bal','yüksek','kol','başarılı','cesur','gündem','kar','deniz','çelik']);
/* tek başına yazılan soyadı görünmez bir işaretle (U+2060) ayrılır; motor onu özel ad sayar */
ksur=(old=>function(n){const s=old.apply(this,arguments);return DIL.m&&typeof s==='string'&&DIL_SOY.has(s.toLocaleLowerCase('tr-TR'))?s+'\u2060':s;})(ksur);
const DIL_OZ=['title','aria-label','placeholder','alt'],DIL_ATLA=/^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/;
const dilCev=s=>DIL.m&&s?DIL.m.cev(String(s)):s;
const dilMetin=s=>DIL.m&&/[\p{L}\d]/u.test(s)?DIL.m.cev(s):s;
const DIL_IC=/^(A|SPAN|B|STRONG|EM|I|SMALL|BUTTON|U|MARK|SUP|SUB|IMG|svg)$/;
function dilDugum(n){
  if(n.nodeType===3){dilYazi(n);return;}
  if(n.nodeType!==1||DIL_ATLA.test(n.nodeName)||n.hasAttribute('data-dilsiz'))return;
  for(const a of DIL_OZ)if(n.hasAttribute(a))dilOz(n,a);
  dilSatir(n);for(let x=n.firstChild;x;x=x.nextSibling)if(x.nodeType===1)dilDugum(x);}
/* kısa etiketler yerine göre çevrilir */
function dilKisa(s,q){const A=DIL_AYAR[DIL.kod],t=s.trim();if(!A||!t||t.length>9)return null;if(A.mac&&q.ownerDocument!==document&&A.mac[t])return s.replace(t,A.mac[t]);
  if(!A.harf||!A.harf[t]||t.length>2)return null;const oz=e=>{const f=e.firstChild;if(!f||f.nodeType!==3)return '';const o=DIL.O.get(f);return (o&&o.o!==undefined?o.o:f.data).trim();};
  for(let k=q.parentElement,i=0;k&&i<3;k=k.parentElement,i++){const L=[...k.querySelectorAll('*')];if(L.length>70)return null;const H=new Set(L.filter(e=>!e.childElementCount).map(oz));if(H.has('G')&&H.has('B')&&H.has('M'))return A.harf[t];}
  const K=q.parentElement,F=K?[...K.children].map(oz).filter(Boolean):[];return F.length>1&&F.every(x=>/^[GBM]$/.test(x))?A.harf[t]:null;}
function dilYazi(n){const s=n.data,o=DIL.O.get(n);if(o&&o.c===s)return;const q=n.parentNode;if(!q||DIL_ATLA.test(q.nodeName))return;
  const c=dilKisa(s,q)||dilMetin(s);if(c!==s){if(q.nodeName==='OPTION'&&!q.hasAttribute('value'))q.setAttribute('value',q.text);DIL.O.set(n,{o:s,c});n.data=c;}else if(o)DIL.O.delete(n);}
/* öğenin doğrudan içindeki yazılar: yan yana duran yazı + isim bağlantısı + yazı tek cümle sayılır */
function dilSatir(q){let R=[];const bit=()=>{const Y=R.filter(x=>x.nodeType===3&&x.data.trim());const yeni=Y.filter(x=>{const o=DIL.O.get(x);return !o||o.c!==x.data;});
    if(yeni.length){let S=null;if(R.length>Y.length&&yeni.length===Y.length&&Y.some(x=>/\p{L}{2}/u.test(x.data))&&!/flex|grid/.test(q.ownerDocument.defaultView.getComputedStyle(q).display))S=DIL.m.satir(R.map(x=>x.nodeType===3?x.data:null));
      if(S){const E=R.filter(x=>x.nodeType===1),T=R.filter(x=>x.nodeType===3),son=R[R.length-1].nextSibling;if(!DIL.S.has(q))DIL.S.set(q,[...q.childNodes]);
        for(const x of S){let d;if(typeof x==='number')d=E[x];else{d=T.shift()||q.ownerDocument.createTextNode('');DIL.O.set(d,{o:d.data,c:x});d.data=x;}q.insertBefore(d,son);}
        for(const d of T){DIL.O.set(d,{o:d.data,c:''});d.data='';q.insertBefore(d,son);}}
      else Y.forEach(dilYazi);}R=[];};
  for(let x=q.firstChild;x;){const y=x.nextSibling;if(x.nodeType===3||x.nodeType===1&&DIL_IC.test(x.nodeName))R.push(x);else if(x.nodeType===1){const r=R;bit();}x=y;}bit();}
function dilOz(n,a){const s=n.getAttribute(a);let o=DIL.O.get(n);if(o&&o[a]&&o[a].c===s)return;const c=dilMetin(s);if(c!==s){if(!o)DIL.O.set(n,o={});o[a]={o:s,c};n.setAttribute(a,c);}}
const dilIcinde=n=>{for(let q=n;q;q=q.parentNode)if(q.nodeType===1&&q.hasAttribute('data-dilsiz'))return true;return false;};
/* bir belgeye (ana sayfa ya da maç çerçevesi) bağlanır; gözlemci çizimden önce çalıştığı için Türkçe hâli görünmez */
function dilKur(win){try{if(!DIL.m)return;const d=win.document;if(DIL.D.has(d))return;
  const isle=(L,g)=>{const A=new Set();for(const m of L){try{const t=m.target;if(!t.isConnected||dilIcinde(t))continue;if(m.type==='childList'){let y=0;for(const n of m.addedNodes){if(n.nodeType===1&&n.isConnected)A.add(n);else if(n.nodeType===3)y=1;}if(y||m.removedNodes.length&&m.addedNodes.length)A.add([t]);}else if(m.type==='characterData')A.add([t.parentNode]);else dilOz(t,m.attributeName);}catch(e){}}
    const K=new Set();for(const n of A){try{if(Array.isArray(n)){const q=n[0];if(q&&q.nodeType===1&&!K.has(q)&&!DIL_ATLA.test(q.nodeName)){K.add(q);dilSatir(q);}}else dilDugum(n);}catch(e){}}if(DIL.S.size>400)for(const q of DIL.S.keys())if(!q.isConnected)DIL.S.delete(q);g.takeRecords();};
  const g=new win.MutationObserver(isle);g.observe(d,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:DIL_OZ});DIL.D.set(d,g);d.documentElement.lang=DIL.kod;if(d.body)dilDugum(d.body);g.takeRecords();
  const C=win.CanvasRenderingContext2D&&win.CanvasRenderingContext2D.prototype;if(C&&!C.__dil){C.__dil=1;const ce=t=>{if(!DIL.m||typeof t!=='string'||t.length<3&&t!=='KL'&&t!=='UÇ'||!/\p{L}{2}/u.test(t))return t;return DIL_AD.has(t.trim().toLocaleLowerCase('tr-TR'))?t:DIL.m.cev(t);};for(const f of ['fillText','strokeText','measureText']){const e=C[f];C[f]=function(t){if(!DIL.m)return e.apply(this,arguments);const a=[...arguments];a[0]=ce(t);return e.apply(this,a);};}}
  for(const f of ['confirm','alert','prompt'])if(!win['__dil_'+f]){const e=win['__dil_'+f]=win[f];win[f]=function(t){const a=[...arguments];a[0]=dilCev(t);return e.apply(win,a);};}
  const ss=win.speechSynthesis;if(ss&&!ss.__dil){ss.__dil=1;const e=ss.speak;ss.speak=function(u){try{if(DIL.m){u.text=dilCev(u.text);u.lang=DIL_AYAR[DIL.kod].yer;const v=ss.getVoices().find(v=>v.lang&&v.lang.slice(0,2)===DIL.kod);if(v)u.voice=v;}}catch(x){}return e.call(ss,u);};}
  }catch(e){}}
function dilBirak(){for(const [q,N] of DIL.S)try{const Y=new Set(N);for(const x of N)if(x.parentNode===q)q.appendChild(x);for(const x of [...q.childNodes])if(!Y.has(x))x.remove();}catch(e){}DIL.S.clear();for(const [d,g] of DIL.D){try{g.disconnect();d.documentElement.lang='tr';const w=d.createTreeWalker(d.documentElement,5);let n;while((n=w.nextNode())){const o=DIL.O.get(n);if(!o)continue;if(n.nodeType===3){if(n.data===o.c)n.data=o.o;}else for(const a in o)if(n.getAttribute(a)===o[a].c)n.setAttribute(a,o[a].o);}}catch(e){}}DIL.D.clear();DIL.O=new WeakMap();DIL.m=null;DIL.kod='tr';}
function dilUygula(){const k=dilSec();if(k===DIL.kod)return;const ac=[...DIL.D.keys()].map(d=>d.defaultView).filter(w=>w&&w!==window);if(DIL.m)dilBirak();if(k==='tr')return;
  try{const S=window['DIL_'+k.toUpperCase()];if(!S)return;DIL.m=dilMotor(S,DIL_AYAR[k]);DIL.kod=k;}catch(e){return;}
  dilKur(window);for(const w of ac)dilKur(w);const f=document.querySelector('#abFrame,iframe[srcdoc]');if(f&&f.contentWindow)dilKur(f.contentWindow);}
function dilDegis(v){const s=setsGet();s.dil=v;setsPut(s);dilUygula();}
dilUygula();
